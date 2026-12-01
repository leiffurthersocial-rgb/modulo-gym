import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/EmptyState';
import { Button } from '@/ui/Button';

export default function WorkoutHome() {
  return (
    <Page title="Workout">
      <EmptyState
        icon="dumbbell"
        title="No routines yet"
        message="Create a routine like “Session A” to get one-tap starts, or jump into an empty workout."
        action={
          <div className="flex flex-col gap-3">
            <Button size="lg" icon="plus">Create routine</Button>
            <Button size="lg" variant="secondary">Start empty workout</Button>
          </div>
        }
      />
    </Page>
  );
}
