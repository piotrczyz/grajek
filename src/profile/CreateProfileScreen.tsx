import { useId, useState, type FormEvent } from 'react';
import { useDesign } from '../design-choice/index.ts';
import { CreateProfileAtlas } from './CreateProfileScreen.atlas.tsx';
import { GREETING, RETRY_MESSAGE } from './copy.ts';
import { INSTRUMENT_PRESETS, OTHER_INSTRUMENT_ICON } from './instruments.ts';
import { NAME_MAX_LENGTH, validateProfileInput, type Profile, type ProfileStore } from './profileStore.ts';
import { useUnsavedWork } from '../pwa/index.ts';

const OTHER = 'Inny';

interface CreateProfileScreenProps {
  store: ProfileStore;
  continueToPlay?: boolean;
  onCreated(profile: Profile): void;
}

export function CreateProfileScreen({ store, onCreated, continueToPlay = false }: CreateProfileScreenProps) {
  const design = useDesign();
  const nameId = useId();
  const otherId = useId();
  const groupLabelId = useId();
  const [name, setName] = useState('');
  const [choice, setChoice] = useState<string | null>(null);
  const [other, setOther] = useState('');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const instrumentName = choice === OTHER ? other : (choice ?? '');
  const valid = validateProfileInput({ name, instrumentName }).ok;
  // A reload onto a new version waits while the student has started filling the form.
  useUnsavedWork(saving || name !== '' || choice !== null || other !== '');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      onCreated(await store.create({ name, instrumentName }));
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  if (design === 'atlas') {
    return (
      <CreateProfileAtlas
        nameId={nameId}
        otherId={otherId}
        groupLabelId={groupLabelId}
        name={name}
        onName={setName}
        maxLength={NAME_MAX_LENGTH}
        choice={choice}
        otherLabel={OTHER}
        onChoice={setChoice}
        other={other}
        onOther={setOther}
        failed={failed}
        disabled={!valid || saving}
        submitLabel={continueToPlay ? 'Graj' : 'Gotowe'}
        onSubmit={handleSubmit}
      />
    );
  }

  return (
    <section className="profile-setup" aria-labelledby={groupLabelId}>
      <header className="profile-setup-header">
        <p className="poster-wordmark">Grajek</p>
        <h1 id={groupLabelId}>Na czym grasz?</h1>
        <p>{GREETING}</p>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="flex flex-col gap-2">
          <label htmlFor={nameId} className="text-xl font-semibold">
            Jak masz na imię? Może być pseudonim.
          </label>
          <input
            id={nameId}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={NAME_MAX_LENGTH}
            autoComplete="off"
            className="min-h-14 rounded-2xl border-2 border-poster-line bg-white px-4 text-xl text-poster-on-paper"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div role="radiogroup" aria-labelledby={groupLabelId} className="profile-options">
            {[...INSTRUMENT_PRESETS, { label: OTHER, icon: OTHER_INSTRUMENT_ICON }].map((preset) => {
              const selected = choice === preset.label;
              return (
                <button
                  key={preset.label}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setChoice(preset.label)}
                  className={preset.label === OTHER ? 'profile-other' : undefined}
                >
                  {preset.label !== OTHER && <span aria-hidden="true" className="profile-instrument-shape" />}
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
          {choice === OTHER && (
            <div className="flex flex-col gap-2">
              <label htmlFor={otherId} className="text-lg font-semibold">
                Jaki to instrument?
              </label>
              <input
                id={otherId}
                type="text"
                value={other}
                onChange={(event) => setOther(event.target.value)}
                maxLength={NAME_MAX_LENGTH}
                autoComplete="off"
                autoFocus
                className="min-h-14 rounded-2xl border-2 border-poster-line bg-white px-4 text-xl text-poster-on-paper"
              />
            </div>
          )}
        </div>

        {failed && (
          <p role="alert" className="text-xl font-semibold text-poster-ink">
            {RETRY_MESSAGE}
          </p>
        )}

        <button
          type="submit"
          disabled={!valid || saving}
          className="poster-action"
        >
          {continueToPlay ? 'Graj' : 'Gotowe'}
        </button>
      </form>
    </section>
  );
}
