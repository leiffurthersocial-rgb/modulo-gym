import { differenceInCalendarDays, format } from 'date-fns';

/** "Today", "Yesterday", "3 days ago", "12 Mar" */
export function relativeDay(ts: number, now = Date.now()): string {
  const d = differenceInCalendarDays(now, ts);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d} days ago`;
  if (new Date(ts).getFullYear() === new Date(now).getFullYear()) return format(ts, 'd MMM');
  return format(ts, 'd MMM yyyy');
}
