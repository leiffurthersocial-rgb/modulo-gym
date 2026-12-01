import { useState } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { isSyncConfigured } from '@/sync/supabase';
import { syncActions, syncNow, useSync } from '@/sync/controller';
import { ListRow, ListSection } from '@/ui/List';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Icon } from '@/ui/icons';
import { toast } from '@/ui/toast';

export function SyncSection() {
  const { status, email, lastSyncAt, pending, error, needsUpdate } = useSync();
  const [emailInput, setEmailInput] = useState('');
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!isSyncConfigured()) {
    return (
      <ListSection header="Cloud sync" footer="Sync isn’t set up for this build. Follow “Cloud sync (Supabase)” in the README to enable it.">
        <ListRow title="Status" icon="link" iconTone="muted" detail="Not set up" />
      </ListSection>
    );
  }

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setFormError(null);
    try {
      await fn();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!email) {
    const validEmail = /^\S+@\S+\.\S+$/.test(emailInput.trim());
    return (
      <ListSection
        header="Cloud sync"
        footer="Sign in with your email to back up to the cloud and sync between your iPad and iPhone. Your data stays on the device too and keeps working offline."
      >
        {!codeSentTo ? (
          <div className="flex flex-col gap-3 p-4">
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="you@example.com"
              aria-label="Email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="h-12 rounded-[12px] bg-surface-2 px-4 text-[17px] text-text outline-none placeholder:text-text-3 focus:ring-2 focus:ring-accent"
            />
            <Button
              disabled={!validEmail || busy}
              onClick={() =>
                void run(async () => {
                  await syncActions.sendCode(emailInput);
                  setCodeSentTo(emailInput.trim().toLowerCase());
                  setCode('');
                })
              }
            >
              {busy ? 'Sending…' : 'Email me a sign-in code'}
            </Button>
            {formError && <p className="text-[14px] text-danger">{formError}</p>}
          </div>
        ) : (
          <div className="flex flex-col gap-3 p-4">
            <p className="text-[15px] text-text-2">
              Enter the code we sent to <b className="text-text">{codeSentTo}</b>.
            </p>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              placeholder="123456"
              aria-label="Sign-in code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className="h-14 rounded-[12px] bg-surface-2 text-center text-[26px] font-bold tracking-[0.3em] text-text tabular outline-none placeholder:text-text-3 focus:ring-2 focus:ring-accent"
            />
            <Button
              disabled={code.length < 6 || busy}
              onClick={() =>
                void run(async () => {
                  await syncActions.verify(codeSentTo, code);
                  setCodeSentTo(null);
                  toast('Signed in. Syncing…');
                })
              }
            >
              {busy ? 'Checking…' : 'Sign in'}
            </Button>
            {formError && <p className="text-[14px] text-danger">{formError}</p>}
            <button type="button" className="min-h-11 text-[15px] text-accent-ink" onClick={() => setCodeSentTo(null)}>
              Use a different email
            </button>
          </div>
        )}
      </ListSection>
    );
  }

  const statusText =
    status === 'syncing'
      ? 'Syncing…'
      : status === 'error'
        ? 'Error'
        : pending > 0
          ? `${pending} change${pending === 1 ? '' : 's'} waiting`
          : lastSyncAt
            ? Date.now() - lastSyncAt < 60_000
              ? 'Synced just now'
              : `Synced ${formatDistanceToNowStrict(lastSyncAt, { addSuffix: true })}`
            : 'Not synced yet';

  return (
    <>
      <ListSection
        header="Cloud sync"
        footer={
          <>
            {error && <span className="block text-danger">{error}</span>}
            {needsUpdate && <span className="block text-warning">Some data was saved by a newer version of Modulo. Update this app to see it.</span>}
            Syncs automatically after changes and when you open the app. Conflicts keep the most recent edit.
          </>
        }
      >
        <ListRow title="Account" icon="link" detail={<span className="block max-w-[180px] truncate">{email}</span>} />
        <ListRow
          title="Status"
          icon={status === 'error' ? 'info' : 'check'}
          iconTone={status === 'error' ? 'danger' : 'accent'}
          detail={<span className={status === 'error' ? 'text-danger' : ''}>{statusText}</span>}
        />
        <ListRow title="Sync now" icon="swap" iconTone="muted" onClick={() => void syncNow()} />
        <ListRow
          title="Sign out"
          icon="x"
          iconTone="muted"
          onClick={() =>
            void syncActions.signOut().then(() => toast('Signed out. Your data stays on this device.'))
          }
        />
        <ListRow title="Delete cloud copy…" destructive onClick={() => setConfirmDelete(true)} />
      </ListSection>

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} size="auto" leading={null}>
        <div className="px-4 pt-2 pb-4 text-center">
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
            <Icon name="trash" size={28} />
          </div>
          <h2 className="text-[20px] font-bold">Delete your cloud copy?</h2>
          <p className="mt-1 text-[15px] text-text-2">
            Everything stored in the cloud for {email} is deleted and you’re signed out. Data on this device is kept. Other devices keep their local copies.
          </p>
          <Button
            size="lg"
            block
            className="mt-5 !bg-danger !text-white"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await syncActions.deleteCloudCopy();
                setConfirmDelete(false);
                toast('Cloud copy deleted');
              })
            }
          >
            Delete cloud copy
          </Button>
          {formError && <p className="mt-2 text-[14px] text-danger">{formError}</p>}
          <Button size="lg" block variant="plain" className="mt-1" onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>
        </div>
      </Sheet>
    </>
  );
}
