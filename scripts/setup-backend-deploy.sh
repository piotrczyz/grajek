#!/usr/bin/env bash
# One-time setup, run by the project owner in Google Cloud Shell: prepares the
# grajek-app project for .github/workflows/deploy-backend.yml. Deploys nothing.
# Safe to run again: it creates only what is missing.
#
# The workflow signs in as grajek-deploy@… without any key: Google accepts only
# that one workflow file, on main, of this repository.
set -euo pipefail

PROJECT=grajek-app
REGION=europe-central2
REPO_ID=1414500881 # piotrczyz/grajek
WORKFLOW_REF=piotrczyz/grajek/.github/workflows/deploy-backend.yml@refs/heads/main
DEPLOYER=grajek-deploy@$PROJECT.iam.gserviceaccount.com
POOL=grajek-deploy
PROVIDER=github-main

export CLOUDSDK_CORE_PROJECT=$PROJECT CLOUDSDK_CORE_DISABLE_PROMPTS=1
die() { echo "$*" >&2; exit 1; }
step() { printf '\n== %s\n' "$*"; }
# A new account or role can take a moment to be visible everywhere.
retry() { local n; for n in 1 2 3 4 5; do "$@" && return 0; sleep $((n * 5)); done; return 1; }

NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
RUNTIME=$NUMBER-compute@developer.gserviceaccount.com
PUBSUB_AGENT=service-$NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com

step 'Usługi Google Cloud'
gcloud services enable \
  artifactregistry.googleapis.com cloudbuild.googleapis.com cloudfunctions.googleapis.com \
  cloudscheduler.googleapis.com compute.googleapis.com eventarc.googleapis.com \
  firebaserules.googleapis.com firebasestorage.googleapis.com firestore.googleapis.com \
  iamcredentials.googleapis.com pubsub.googleapis.com run.googleapis.com \
  secretmanager.googleapis.com storage.googleapis.com sts.googleapis.com
gcloud beta services identity create --service=pubsub.googleapis.com > /dev/null
gcloud beta services identity create --service=eventarc.googleapis.com > /dev/null

step 'Baza Firestore'
gcloud firestore databases describe --database='(default)' > /dev/null 2>&1 ||
  gcloud firestore databases create --database='(default)' --location="$REGION" --type=firestore-native

step 'Storage i kasowanie zdjęć po 1 dniu'
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
bucket_api() {
  curl -sS "https://firebasestorage.googleapis.com/v1alpha/projects/$PROJECT/defaultBucket" \
    -H "Authorization: Bearer $(gcloud auth print-access-token)" \
    -H "x-goog-user-project: $PROJECT" "$@"
}
bucket_name() { bucket_api | python3 -c 'import json,sys; print(json.load(sys.stdin).get("bucket",{}).get("name","").split("/")[-1])'; }
BUCKET=$(bucket_name)
if [ -z "$BUCKET" ]; then
  bucket_api -X POST -H 'Content-Type: application/json' -d "{\"location\":\"$REGION\"}"
  BUCKET=$(bucket_name)
fi
[ -n "$BUCKET" ] || die 'Nie udało się utworzyć Storage. Skopiuj powyższy komunikat.'
# Adds the rule for photos and keeps every other rule of the bucket.
gcloud storage buckets describe "gs://$BUCKET" --format=json > "$TMP/bucket.json"
python3 - "$TMP/bucket.json" "$TMP/lifecycle.json" << 'PY'
import json, sys
bucket = json.load(open(sys.argv[1]))
rules = (bucket.get("lifecycle_config") or bucket.get("lifecycle") or {}).get("rule", [])
photos = {"action": {"type": "Delete"}, "condition": {"age": 1, "matchesPrefix": ["nuty/"]}}
if photos not in rules:
    json.dump({"rule": rules + [photos]}, open(sys.argv[2], "w"))
PY
if [ -f "$TMP/lifecycle.json" ]; then
  gcloud storage buckets update "gs://$BUCKET" --lifecycle-file="$TMP/lifecycle.json"
fi

step 'Sekrety'
SECRETS=$(gcloud secrets list --format='value(name.basename())')
# A failed read stops the script: a working key must never be replaced.
has_secret() {
  grep -qx "$1" <<< "$SECRETS" || return 1
  local enabled
  enabled=$(gcloud secrets versions list "$1" --filter='state=ENABLED' --limit=1 --format='value(name)') ||
    die "Nie udało się odczytać sekretu $1. Uruchom skrypt jeszcze raz."
  [ -n "$enabled" ]
}
put_secret() { # value on stdin
  grep -qx "$1" <<< "$SECRETS" || gcloud secrets create "$1" --replication-policy=automatic
  gcloud secrets versions add "$1" --data-file=- > /dev/null
}
has_secret SPIKE_NUTY_ADMIN_KEY || openssl rand -hex 32 | tr -d '\n' | put_secret SPIKE_NUTY_ADMIN_KEY
has_secret VAPID_PRIVATE_KEY || node -e '
  const e = require("crypto").createECDH("prime256v1"); e.generateKeys();
  process.stdout.write(Buffer.concat([Buffer.alloc(32), e.getPrivateKey()]).subarray(-32).toString("base64url"))' | put_secret VAPID_PRIVATE_KEY
# The public key follows from the private one; the workflow reads it from here.
has_secret VAPID_PUBLIC_KEY || gcloud secrets versions access latest --secret=VAPID_PRIVATE_KEY | node -e '
  const e = require("crypto").createECDH("prime256v1");
  e.setPrivateKey(Buffer.from(require("fs").readFileSync(0, "utf8").trim(), "base64url"));
  process.stdout.write(e.getPublicKey().toString("base64url"))' | put_secret VAPID_PUBLIC_KEY

step "Konto $DEPLOYER"
gcloud iam service-accounts describe "$DEPLOYER" > /dev/null 2>&1 ||
  gcloud iam service-accounts create grajek-deploy --display-name='Grajek: wdrażanie backendu z GitHuba'
grant() { retry gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$1" --role="$2" --condition=None > /dev/null; echo "$1 ← $2"; }
for role in \
  cloudfunctions.admin run.admin cloudbuild.builds.editor artifactregistry.admin \
  eventarc.admin cloudscheduler.admin iam.serviceAccountUser storage.admin \
  datastore.owner firebaserules.admin firebasestorage.viewer firebase.viewer \
  serviceusage.serviceUsageAdmin browser logging.viewer; do
  grant "$DEPLOYER" "roles/$role"
done
for secret in VAPID_PRIVATE_KEY SPIKE_NUTY_ADMIN_KEY VAPID_PUBLIC_KEY; do
  retry gcloud secrets add-iam-policy-binding "$secret" --member="serviceAccount:$DEPLOYER" --role=roles/secretmanager.admin > /dev/null
done

step 'Konto, na którym działają funkcje'
for role in datastore.user run.invoker eventarc.eventReceiver cloudbuild.builds.builder logging.logWriter; do
  grant "$RUNTIME" "roles/$role"
done
retry gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --member="serviceAccount:$RUNTIME" --role=roles/storage.objectUser > /dev/null
grant "$PUBSUB_AGENT" roles/iam.serviceAccountTokenCreator

step 'Logowanie z GitHuba bez klucza'
gcloud iam workload-identity-pools describe "$POOL" --location=global > /dev/null 2>&1 ||
  gcloud iam workload-identity-pools create "$POOL" --location=global --display-name="Grajek deploy"
# The pool may hold this one provider only, always with this exact condition.
PROVIDERS=$(gcloud iam workload-identity-pools providers list --workload-identity-pool="$POOL" --location=global --format='value(name.basename())')
case "$PROVIDERS" in
  '') VERB=create-oidc ;;
  "$PROVIDER") VERB=update-oidc ;;
  *) die "Pula $POOL ma innych dostawców: $PROVIDERS. Usuń ich i uruchom skrypt jeszcze raz." ;;
esac
retry gcloud iam workload-identity-pools providers "$VERB" "$PROVIDER" \
  --workload-identity-pool="$POOL" --location=global \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id' \
  --attribute-condition="assertion.repository_id == '$REPO_ID' && assertion.workflow_ref == '$WORKFLOW_REF'"
retry gcloud iam service-accounts add-iam-policy-binding "$DEPLOYER" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/attribute.repository_id/$REPO_ID" > /dev/null

printf '\nGotowe. Numer projektu do przekazania: %s\n' "$NUMBER"
