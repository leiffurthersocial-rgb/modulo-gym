import { useState } from 'react';
import type { Units } from '@/domain/types';
import { starterRoutines } from '@/domain/routines';
import { formatRest } from '@/domain/rest';
import { useSettings } from '@/stores/settings';
import { useMeta } from '@/stores/meta';
import { useRoutines } from '@/stores/routines';
import { isIOS, isStandalone } from '@/lib/platform';
import { Button } from '@/ui/Button';
import { Icon, type IconName } from '@/ui/icons';
import { ListSection } from '@/ui/List';
import { SwitchRow } from '@/ui/Controls';
import { RoutineEditor } from '@/features/routines/LazyRoutineEditor';
import { createProgram } from '@/features/programs/programActions';

const REST_PRESETS = [60, 90, 120, 150, 180];

/** First-launch setup: units → rest time → first routine. */
export function Onboarding() {
  const [step, setStep] = useState(0);
  const settings = useSettings((s) => s.settings);
  const updateSettings = useSettings((s) => s.update);
  const updateMeta = useMeta((s) => s.update);
  const addRoutine = useRoutines((s) => s.add);
  const [building, setBuilding] = useState(false);
  const showInstallHint = isIOS() && !isStandalone();

  const finish = () => updateMeta({ onboarded: true });

  const [ownProgramId, setOwnProgramId] = useState<string | undefined>();

  const createStarters = () => {
    const program = createProgram('Full Body A/B', 'Two full-body sessions to alternate.', true);
    for (const r of starterRoutines()) addRoutine({ name: r.name, notes: '', exercises: r.exercises, inRotation: true, programId: program.id });
    finish();
  };

  const buildOwn = () => {
    setOwnProgramId((id) => id ?? createProgram('My Program', '', true).id);
    setBuilding(true);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-grouped pt-safe pb-safe px-safe">
      <div className="flex h-12 items-center justify-between px-4">
        <div className="flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of 4`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-accent' : 'w-1.5 bg-surface-3'}`} />
          ))}
        </div>
        {step > 0 && (
          <button type="button" className="glass-flat pressable h-11 rounded-full px-4 text-[16px] font-semibold text-text" onClick={() => setStep((s) => s - 1)}>
            Back
          </button>
        )}
      </div>

      <div key={step} className="animate-push scroller mx-auto flex w-full max-w-lg flex-1 flex-col px-6 pt-6">
        {step === 0 && (
          <>
            <img src="/icon.svg" alt="" className="mb-6 size-20 rounded-[22px]" />
            <h1 className="text-[34px] leading-tight font-bold tracking-tight">Welcome to Modulo Gym</h1>
            <p className="mt-3 text-[17px] text-text-2">
              A fast, focused training log. Everything stays on this device. No account, works offline.
            </p>
            <ul className="mt-8 flex flex-col gap-5">
              <Feature icon="dumbbell" title="Log sets in seconds" text="Last time’s numbers pre-filled, with a rest timer after every set." />
              <Feature icon="trophy" title="See your progress" text="Estimated 1RM, PRs and weekly sets per muscle." />
              <Feature icon="shield" title="Private by design" text="Your data never leaves the device unless you export it." />
            </ul>
            {showInstallHint && (
              <div className="mt-8 rounded-[var(--radius-card)] bg-accent-soft p-4 text-[15px]">
                <p className="font-semibold text-accent-ink">Install it first</p>
                <p className="mt-1 text-text-2">
                  Tap <Icon name="upload" size={16} className="inline -translate-y-0.5" /> Share → <b>Add to Home Screen</b>, then open Modulo
                  from your home screen. Safari and the installed app keep separate data.
                </p>
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="text-[30px] leading-tight font-bold tracking-tight">Which units do you lift in?</h1>
            <p className="mt-2 text-[17px] text-text-2">You can change this any time. Your history converts automatically.</p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {(['kg', 'lb'] as Units[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={settings.units === u}
                  onClick={() => updateSettings({ units: u })}
                  className={`pressable flex h-32 flex-col items-center justify-center rounded-[18px] border-2 ${
                    settings.units === u ? 'border-accent bg-accent-soft' : 'border-transparent bg-surface'
                  }`}
                >
                  <span className="text-[40px] font-bold">{u}</span>
                  <span className="text-[15px] text-text-2">{u === 'kg' ? 'Kilograms' : 'Pounds'}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-[30px] leading-tight font-bold tracking-tight">Default rest time</h1>
            <p className="mt-2 text-[17px] text-text-2">Used unless an exercise or routine sets its own.</p>
            <div className="mt-8 grid grid-cols-5 gap-2">
              {REST_PRESETS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={settings.defaultRestSeconds === s}
                  onClick={() => updateSettings({ defaultRestSeconds: s })}
                  className={`pressable h-16 rounded-[18px] border-2 font-rounded text-[18px] font-semibold tabular ${
                    settings.defaultRestSeconds === s ? 'border-accent bg-accent-soft' : 'border-transparent bg-surface'
                  }`}
                >
                  {formatRest(s)}
                </button>
              ))}
            </div>
            <div className="-mx-4 mt-6">
              <ListSection>
                <SwitchRow
                  title="Start timer automatically"
                  subtitle="When you check off a set"
                  checked={settings.autoStartRest}
                  onChange={(autoStartRest) => updateSettings({ autoStartRest })}
                />
                <SwitchRow title="Sound when rest is over" checked={settings.timerSound} onChange={(timerSound) => updateSettings({ timerSound })} />
              </ListSection>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-[30px] leading-tight font-bold tracking-tight">Your first program</h1>
            <p className="mt-2 text-[17px] text-text-2">
              A program holds the sessions you rotate through. “Start next” picks whichever session you did least recently.
            </p>
            <div className="mt-8 flex flex-col gap-3">
              <ChoiceCard
                icon="sparkle"
                title="Create a Full Body A/B program"
                text="Two full-body sessions to alternate. Edit them any time."
                onClick={createStarters}
              />
              <ChoiceCard icon="pencil" title="Build my own" text="Start a program and add your first session." onClick={buildOwn} />
            </div>
          </>
        )}
      </div>

      <div className="mx-auto w-full max-w-lg px-6 pt-3 pb-4">
        {step < 3 ? (
          <Button size="lg" block onClick={() => setStep((s) => s + 1)}>
            Continue
          </Button>
        ) : (
          <Button size="lg" block variant="secondary" onClick={finish}>
            Skip for now
          </Button>
        )}
      </div>

      <RoutineEditor
        open={building}
        onClose={() => setBuilding(false)}
        defaultProgramId={ownProgramId}
        onSaved={() => {
          setBuilding(false);
          finish();
        }}
      />
    </div>
  );
}

function Feature({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <li className="flex gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-accent-soft text-accent-ink">
        <Icon name={icon} size={24} />
      </span>
      <span>
        <span className="block text-[17px] font-semibold">{title}</span>
        <span className="block text-[15px] text-text-2">{text}</span>
      </span>
    </li>
  );
}

function ChoiceCard({ icon, title, text, onClick }: { icon: IconName; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="pressable flex items-center gap-4 card p-4 text-left">
      <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-accent text-on-accent">
        <Icon name={icon} size={24} strokeWidth={2.25} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold">{title}</span>
        <span className="block text-[14px] text-text-2">{text}</span>
      </span>
      <Icon name="chevronRight" size={18} strokeWidth={2.5} className="text-text-3" />
    </button>
  );
}
