import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { Theme, Units } from '@/domain/types';
import { restOptions } from '@/domain/rest';
import { formatNumber } from '@/domain/units';
import { useSettings } from '@/stores/settings';
import { playRestDoneBeep } from '@/lib/audio';
import { canVibrate, vibrate } from '@/lib/haptics';
import { wakeLockSupported } from '@/lib/wakeLock';
import { isStandalone } from '@/lib/platform';
import { Page } from '@/ui/Page';
import { ListRow, ListSection } from '@/ui/List';
import { SegmentedControl, SelectRow, SwitchRow } from '@/ui/Controls';
import { toast } from '@/ui/toast';
import { PlateCalculator } from './PlateCalculator';
import { ApplyRestSheet } from './ApplyRestSheet';
import { DataSection } from './DataSection';
import { SyncSection } from './SyncSection';

const INCREMENT_OPTIONS: Record<Units, number[]> = { kg: [0.25, 0.5, 1, 1.25, 2, 2.5, 5, 10], lb: [0.5, 1, 2.5, 5, 10, 20] };
const BAR_OPTIONS: Record<Units, number[]> = { kg: [0, 5, 7, 10, 15, 20, 25], lb: [0, 10, 15, 25, 35, 45, 55] };

export default function SettingsScreen() {
  const s = useSettings((st) => st.settings);
  const update = useSettings((st) => st.update);
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === '#sync') window.setTimeout(() => document.getElementById('sync')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
  }, [hash]);
  const [plates, setPlates] = useState(false);
  const [applyRest, setApplyRest] = useState(false);
  const u = s.units;
  const opts = (list: number[]) => list.map((v) => ({ value: v, label: `${formatNumber(v)} ${u}` }));
  const setIncrement = (k: 'barbell' | 'dumbbell' | 'other', v: number) => update({ increments: { ...s.increments, [u]: { ...s.increments[u], [k]: v } } });

  return (
    <Page title="Settings">
      <div className="pt-2">
        <ListSection header="Units" footer="Your data is stored in kilograms and converted for display, so switching is lossless.">
          <div className="p-3">
            <SegmentedControl<Units>
              label="Units"
              value={u}
              onChange={(units) => update({ units })}
              options={[
                { value: 'kg', label: 'Kilograms (kg)' },
                { value: 'lb', label: 'Pounds (lb)' },
              ]}
            />
          </div>
        </ListSection>

        <ListSection header="Rest timer">
          <SelectRow title="Default rest" value={s.defaultRestSeconds} options={restOptions().filter((o) => o.value > 0)} onChange={(defaultRestSeconds) => update({ defaultRestSeconds })} />
          <SwitchRow title="Start automatically" subtitle="When you check off a set" checked={s.autoStartRest} onChange={(autoStartRest) => update({ autoStartRest })} />
          <SwitchRow title="Sound" checked={s.timerSound} onChange={(timerSound) => update({ timerSound })} />
          <ListRow title="Test sound" icon="timer" iconTone="muted" onClick={() => playRestDoneBeep()} />
          <SwitchRow
            title="Vibration"
            subtitle={canVibrate() ? undefined : 'Not supported in this browser (iOS Safari can’t vibrate)'}
            checked={s.timerVibrate}
            onChange={(timerVibrate) => {
              update({ timerVibrate });
              if (timerVibrate) vibrate(150);
            }}
          />
        </ListSection>

        <ListSection
          header="Rest by exercise type"
          footer="Precedence: a routine’s rest for an exercise → the exercise’s own default → these defaults."
        >
          <SwitchRow
            title="Separate compound / isolation"
            checked={s.restByMechanic.enabled}
            onChange={(enabled) => update({ restByMechanic: { ...s.restByMechanic, enabled } })}
          />
          {s.restByMechanic.enabled && (
            <>
              <SelectRow
                title="Compound"
                value={s.restByMechanic.compound}
                options={restOptions().filter((o) => o.value > 0)}
                onChange={(compound) => update({ restByMechanic: { ...s.restByMechanic, compound } })}
              />
              <SelectRow
                title="Isolation"
                value={s.restByMechanic.isolation}
                options={restOptions().filter((o) => o.value > 0)}
                onChange={(isolation) => update({ restByMechanic: { ...s.restByMechanic, isolation } })}
              />
            </>
          )}
          <ListRow title="Apply rest time to all exercises…" icon="copy" iconTone="muted" chevron onClick={() => setApplyRest(true)} />
        </ListSection>

        <ListSection header="Workout">
          <SwitchRow
            title="Keep screen awake"
            subtitle={wakeLockSupported() ? 'During workouts' : 'During workouts (fallback mode on this device)'}
            checked={s.keepAwake}
            onChange={(keepAwake) => update({ keepAwake })}
          />
          <SwitchRow title="Show RIR column" subtitle="Reps in reserve per set" checked={s.showRir} onChange={(showRir) => update({ showRir })} />
          <SwitchRow title="Progression hints" subtitle="Suggest more weight after hitting the top of the rep range" checked={s.progressionHints} onChange={(progressionHints) => update({ progressionHints })} />
        </ListSection>

        <ListSection header={`Weight increments (${u})`} footer="Used by the ± keypad buttons and progression hints.">
          <SelectRow title="Barbell" value={s.increments[u].barbell} options={opts(INCREMENT_OPTIONS[u])} onChange={(v) => setIncrement('barbell', v)} />
          <SelectRow title="Dumbbell" value={s.increments[u].dumbbell} options={opts(INCREMENT_OPTIONS[u])} onChange={(v) => setIncrement('dumbbell', v)} />
          <SelectRow title="Machine, cable & other" value={s.increments[u].other} options={opts(INCREMENT_OPTIONS[u])} onChange={(v) => setIncrement('other', v)} />
        </ListSection>

        <ListSection header="Barbell">
          <SelectRow title="Bar weight" value={s.barWeight[u]} options={opts(BAR_OPTIONS[u])} onChange={(v) => update({ barWeight: { ...s.barWeight, [u]: v } })} />
          <ListRow title="Plate calculator" icon="dumbbell" chevron onClick={() => setPlates(true)} />
        </ListSection>

        <ListSection header="Appearance" footer="On iPhone and iPad the status bar picks up a theme change the next time you open the app.">
          <div className="p-3">
            <SegmentedControl<Theme>
              label="Theme"
              value={s.theme}
              onChange={(theme) => update({ theme })}
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'Light' },
                { value: 'system', label: 'System' },
              ]}
            />
          </div>
          <div className="flex min-h-[52px] items-center gap-3 px-4">
            <span className="flex-1 text-[17px]">First day of week</span>
            <div className="w-40">
              <SegmentedControl<0 | 1>
                label="First day of week"
                value={s.weekStartsOn}
                onChange={(weekStartsOn) => update({ weekStartsOn })}
                options={[
                  { value: 1, label: 'Mon' },
                  { value: 0, label: 'Sun' },
                ]}
              />
            </div>
          </div>
        </ListSection>

        <div id="sync" style={{ scrollMarginTop: 'calc(env(safe-area-inset-top) + 56px)' }}>
          <SyncSection />
        </div>

        <DataSection />

        <ListSection header="About">
          <ListRow title="Version" detail={__APP_VERSION__} />
          <ListRow title="Built" detail={new Date(__BUILD_TIME__).toLocaleDateString()} />
          <ListRow title="Installed as app" detail={isStandalone() ? 'Yes' : 'No (browser)'} />
          <ListRow
            title="Check for updates"
            icon="arrowUp"
            iconTone="muted"
            onClick={() => {
              void navigator.serviceWorker?.getRegistration().then((r) => r?.update());
              toast('Checking for updates…');
            }}
          />
        </ListSection>
        <p className="pb-4 text-center text-[13px] text-text-2">
          Modulo Gym · Your data stays on this device
        </p>
      </div>

      <PlateCalculator open={plates} onClose={() => setPlates(false)} />
      <ApplyRestSheet open={applyRest} onClose={() => setApplyRest(false)} />
    </Page>
  );
}
