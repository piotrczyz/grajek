import { Art, Button, Disclosure, Notice, Panel } from '../atlas/index.ts';
import { badgeById } from './catalog.ts';
import type { EarnedBadge } from './badgeStore.ts';
import { COLLECTION_LABEL, COLLECTION_TOGGLE, DISMISS, NEW_BADGE, NEW_BADGES, retroSummary } from './copy.ts';

export type BadgeMessage = { kind: 'summary'; count: number } | { kind: 'announcement'; badges: EarnedBadge[] };

interface BadgesAtlasProps {
  message: BadgeMessage | null;
  earned: readonly EarnedBadge[];
  open: boolean;
  onToggle: (open: boolean) => void;
  onDismiss: () => void;
}

/** Atlas `badges`: the announcement, the one-time summary and the collection of earned badges. Stateless. */
export function BadgesAtlas({ message, earned, open, onToggle, onDismiss }: BadgesAtlasProps) {
  return (
    <section>
      <div role="status">
        {message?.kind === 'summary' ? <Notice>{retroSummary(message.count)}</Notice> : null}
        {message?.kind === 'announcement'
          ? message.badges.map((badge) => {
              const definition = badgeById(badge.id);
              if (!definition) return null;
              return (
                <Art key={badge.id} kicker={message.badges.length === 1 ? NEW_BADGE : NEW_BADGES} value={<span aria-hidden="true">{definition.icon}</span>}>
                  <strong>{definition.name}</strong> {definition.praise}
                </Art>
              );
            })
          : null}
      </div>
      {message ? <Button onClick={onDismiss}>{DISMISS}</Button> : null}
      {earned.length > 0 ? (
        <Disclosure summary={COLLECTION_TOGGLE} open={open} onToggle={onToggle}>
          <ul aria-label={COLLECTION_LABEL}>
            {earned.map((badge) => {
              const definition = badgeById(badge.id);
              if (!definition) return null;
              return (
                <li key={badge.id}>
                  <Panel tone="plain">
                    <span aria-hidden="true">{definition.icon}</span> <strong>{definition.name}</strong> {definition.praise}
                  </Panel>
                </li>
              );
            })}
          </ul>
        </Disclosure>
      ) : null}
    </section>
  );
}
