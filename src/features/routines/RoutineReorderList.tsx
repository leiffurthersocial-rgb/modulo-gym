import type { Routine } from '@/domain/types';
import { useRoutines } from '@/stores/routines';
import { SortableList } from '@/ui/SortableList';

/** Drag-to-reorder routine list (split out so drag-and-drop code loads on demand). */
export default function RoutineReorderList({ routines }: { routines: Routine[] }) {
  const reorder = useRoutines((s) => s.reorder);
  return (
    <SortableList
      items={routines}
      onReorder={(list) => reorder(list.map((r) => r.id))}
      className="flex flex-col gap-2"
      renderItem={(r, handle) => (
        <div className="flex items-center rounded-[var(--radius-card)] bg-surface pr-4">
          {handle}
          <span className="flex-1 truncate py-3.5 text-[17px] font-semibold">{r.name}</span>
        </div>
      )}
    />
  );
}
