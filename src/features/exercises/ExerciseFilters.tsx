import { EQUIPMENT, type Equipment } from '@/domain/types';
import { EQUIPMENT_LABEL, MUSCLE_REGIONS } from '@/domain/labels';
import { Chip, ChipRow, SearchField } from '@/ui/Controls';
import type { ExerciseFilter } from './useExerciseFilter';

export function ExerciseFilters({
  filter,
  onChange,
  autoFocus,
}: {
  filter: ExerciseFilter;
  onChange: (f: ExerciseFilter) => void;
  autoFocus?: boolean;
}) {
  const toggleEquipment = (eq: Equipment) => onChange({ ...filter, equipment: filter.equipment === eq ? null : eq });
  return (
    <div className="pb-1">
      <SearchField value={filter.query} onChange={(query) => onChange({ ...filter, query })} placeholder="Search exercises" autoFocus={autoFocus} />
      <ChipRow label="Muscle group">
        <Chip selected={filter.region === null} onClick={() => onChange({ ...filter, region: null })}>
          All
        </Chip>
        {MUSCLE_REGIONS.map((r) => (
          <Chip key={r.id} selected={filter.region === r.id} onClick={() => onChange({ ...filter, region: filter.region === r.id ? null : r.id })}>
            {r.label}
          </Chip>
        ))}
      </ChipRow>
      <ChipRow label="Equipment">
        {EQUIPMENT.map((eq) => (
          <Chip key={eq} selected={filter.equipment === eq} onClick={() => toggleEquipment(eq)}>
            {EQUIPMENT_LABEL[eq]}
          </Chip>
        ))}
      </ChipRow>
    </div>
  );
}
