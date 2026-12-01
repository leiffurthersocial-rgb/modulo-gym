import { useState } from 'react';
import { formatRest, restOptions } from '@/domain/rest';
import { useExercises } from '@/stores/exercises';
import { useRoutines } from '@/stores/routines';
import { useSettings } from '@/stores/settings';
import { Sheet } from '@/ui/Sheet';
import { ListSection } from '@/ui/List';
import { SelectRow, SwitchRow } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { undoToast } from '@/ui/toast';

/** Bulk-set (or clear) the rest time on every exercise, optionally routines too. */
export function ApplyRestSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const settings = useSettings((s) => s.settings);
  const [value, setValue] = useState(-1);
  const [routinesToo, setRoutinesToo] = useState(true);

  const apply = () => {
    const prevExercises = useExercises.getState().items;
    const prevRoutines = useRoutines.getState().items;
    const now = Date.now();
    const rest = value < 0 ? undefined : value;
    hydrateExercisesWithWrite(prevExercises.map((e) => (e.defaultRestSeconds === rest ? e : { ...e, defaultRestSeconds: rest, updatedAt: now })));
    if (routinesToo) {
      useRoutines.setState({
        items: prevRoutines.map((r) =>
          r.exercises.some((x) => x.restSeconds !== undefined) ? { ...r, updatedAt: now, exercises: r.exercises.map((x) => ({ ...x, restSeconds: undefined })) } : r,
        ),
      });
    }
    onClose();
    undoToast(rest === undefined ? 'Rest times reset to defaults' : `All exercises now rest ${formatRest(rest)}`, () => {
      hydrateExercisesWithWrite(prevExercises);
      useRoutines.setState({ items: prevRoutines });
    });
  };

  const defaultLabel = settings.restByMechanic.enabled
    ? `App default (${formatRest(settings.restByMechanic.compound)} / ${formatRest(settings.restByMechanic.isolation)})`
    : `App default (${formatRest(settings.defaultRestSeconds)})`;

  return (
    <Sheet open={open} onClose={onClose} title="Apply Rest Time" size="auto">
      <div className="pt-3 pb-4">
        <ListSection footer="“App default” removes custom rest times so every exercise follows your defaults above.">
          <SelectRow title="Rest for every exercise" value={value} options={restOptions(defaultLabel)} onChange={setValue} display={value < 0 ? 'App default' : formatRest(value)} />
        </ListSection>
        <ListSection>
          <SwitchRow title="Also clear routine overrides" subtitle="Rest times set inside routines" checked={routinesToo} onChange={setRoutinesToo} />
        </ListSection>
        <div className="px-4">
          <Button size="lg" block onClick={apply}>
            Apply to all exercises
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

/** Replace the exercise list through the store so the sync layer persists it. */
function hydrateExercisesWithWrite(items: ReturnType<typeof useExercises.getState>['items']) {
  const byId = Object.fromEntries(items.map((e) => [e.id, e]));
  useExercises.setState({ items, byId });
}
