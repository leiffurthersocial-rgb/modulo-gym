import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/EmptyState';

export default function HistoryScreen() {
  return (
    <Page title="History">
      <EmptyState icon="calendar" title="No workouts yet" message="Finished workouts will show up here, on a calendar and as a list." />
    </Page>
  );
}
