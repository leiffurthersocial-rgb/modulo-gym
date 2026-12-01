import { useEffect, useState } from 'react';
import type { Exercise, ID } from '@/domain/types';
import { useExercises } from '@/stores/exercises';
import { BarButton, Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/Button';
import { ExerciseFilters } from './ExerciseFilters';
import { ExerciseRows } from './ExerciseRows';
import { useExerciseFilter } from './useExerciseFilter';
import { ExerciseEditor } from './ExerciseEditor';

/**
 * Pick one (replace) or several (add) exercises. Selection order is kept,
 * so tapping Bench then Row adds them in that order.
 */
export function ExercisePicker({
  open,
  onClose,
  onPick,
  multiple = true,
  title,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (exercises: Exercise[]) => void;
  multiple?: boolean;
  title?: string;
}) {
  const items = useExercises((s) => s.items);
  const byId = useExercises((s) => s.byId);
  const { filter, setFilter, results } = useExerciseFilter(items);
  const [selected, setSelected] = useState<ID[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (open) {
      setSelected([]);
      setFilter({ query: '', region: null, equipment: null });
    }
  }, [open, setFilter]);

  const done = (ids: ID[]) => {
    const list = ids.map((id) => byId[id]).filter((e): e is Exercise => Boolean(e));
    if (list.length) onPick(list);
    onClose();
  };

  const onSelect = (e: Exercise) => {
    if (!multiple) return done([e.id]);
    setSelected((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id]));
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title ?? (multiple ? 'Add Exercises' : 'Replace Exercise')}
      trailing={
        multiple ? (
          <BarButton onClick={() => done(selected)} disabled={!selected.length}>
            {selected.length ? `Add (${selected.length})` : 'Add'}
          </BarButton>
        ) : undefined
      }
    >
      <div className="sticky top-0 z-[2] bg-grouped pt-1">
        <ExerciseFilters filter={filter} onChange={setFilter} />
      </div>
      <div className="pt-2 pb-4">
        <ExerciseRows items={results} onSelect={onSelect} selected={multiple ? selected : undefined} />
        <div className="flex justify-center px-4 py-3">
          <Button variant="tinted" icon="plus" onClick={() => setCreating(true)}>
            {filter.query ? `Create “${filter.query.trim()}”` : 'Create custom exercise'}
          </Button>
        </div>
      </div>
      <ExerciseEditor
        open={creating}
        onClose={() => setCreating(false)}
        initialName={filter.query.trim()}
        onCreated={(e) => {
          if (multiple) setSelected((s) => [...s, e.id]);
          else done([e.id]);
        }}
      />
    </Sheet>
  );
}
