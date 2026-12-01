import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/EmptyState';

export default function ExercisesScreen() {
  return (
    <Page title="Exercises">
      <EmptyState icon="list" title="Exercise library" message="Coming in the next update." />
    </Page>
  );
}
