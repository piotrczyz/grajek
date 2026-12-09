import type { ReactNode } from 'react';
import { ActionList, Button, Lead, Notice, ScreenHeader } from '../atlas/index.ts';
import { TEXT } from './panel-text.ts';

interface NotificationsAtlasProps {
  support: 'supported' | 'needs-install' | 'denied';
  registered: boolean | null;
  busy: boolean;
  message: string | null;
  onEnable: () => void;
  onTest: () => void;
  onDisable: () => void;
  /** The reminder days block, shown once reminders are on. */
  reminderDays: ReactNode;
}

/** Atlas `notify`: turn reminders on, send a test, turn them off. Stateless. */
export function NotificationsAtlas({ support, registered, busy, message, onEnable, onTest, onDisable, reminderDays }: NotificationsAtlasProps) {
  return (
    <section aria-labelledby="notifications-heading">
      <ScreenHeader id="notifications-heading" level={2} kicker="" title={TEXT.heading} />
      {support === 'needs-install' ? <Lead>{TEXT.needsInstall}</Lead> : null}
      {support === 'denied' ? <Lead>{TEXT.denied}</Lead> : null}
      {support === 'supported' && registered === false ? (
        <ActionList>
          <Button disabled={busy} onClick={onEnable}>
            {TEXT.enable}
          </Button>
        </ActionList>
      ) : null}
      {support === 'supported' && registered === true ? (
        <>
          {reminderDays}
          <ActionList>
            <Button disabled={busy} onClick={onTest}>
              {TEXT.test}
            </Button>
            <Button variant="outline" disabled={busy} onClick={onDisable}>
              {TEXT.disable}
            </Button>
          </ActionList>
        </>
      ) : null}
      <Notice live>{message}</Notice>
    </section>
  );
}
