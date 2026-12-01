import { Page } from '@/ui/Page';
import { EmptyState } from '@/ui/EmptyState';

export default function StatsScreen() {
  return (
    <Page title="Stats">
      <EmptyState icon="chart" title="No stats yet" message="Log a few workouts to see e1RM trends, PRs and weekly volume per muscle." />
    </Page>
  );
}
