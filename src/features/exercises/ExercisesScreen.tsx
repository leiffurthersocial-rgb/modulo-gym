import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page } from '@/ui/Page';
import { IconButton, Button } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { useExercises } from '@/stores/exercises';
import { ExerciseFilters } from './ExerciseFilters';
import { ExerciseRows } from './ExerciseRows';
import { useExerciseFilter } from './useExerciseFilter';
import { ExerciseEditor } from './ExerciseEditor';

export default function ExercisesScreen() {
  const items = useExercises((s) => s.items);
  const [showArchived, setShowArchived] = useState(false);
  const { filter, setFilter, results } = useExerciseFilter(items, showArchived);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const archivedCount = items.filter((e) => e.archived).length;

  return (
    <Page
      title="Exercises"
      trailing={<IconButton icon="plus" label="New exercise" onClick={() => setCreating(true)} />}
      accessory={<ExerciseFilters filter={filter} onChange={setFilter} />}
    >
      <div className="pt-2">
        {results.length ? (
          <ExerciseRows items={results} onSelect={(e) => navigate(`/exercises/${e.id}`)} />
        ) : (
          <EmptyState
            icon="search"
            title="No matches"
            message={filter.query ? `Nothing matches “${filter.query}”. Create it as a custom exercise?` : 'Try a different filter.'}
            action={
              <Button icon="plus" onClick={() => setCreating(true)}>
                New exercise
              </Button>
            }
          />
        )}
        {archivedCount > 0 && (
          <div className="flex justify-center py-2">
            <Button variant="plain" size="sm" onClick={() => setShowArchived((v) => !v)}>
              {showArchived ? 'Hide archived' : `Show archived (${archivedCount})`}
            </Button>
          </div>
        )}
      </div>
      <ExerciseEditor
        open={creating}
        onClose={() => setCreating(false)}
        initialName={filter.query}
        onCreated={(e) => navigate(`/exercises/${e.id}`)}
      />
    </Page>
  );
}
