import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from '@/ui/icons';

const tabs: { to: string; label: string; icon: IconName }[] = [
  { to: '/workout', label: 'Workout', icon: 'dumbbell' },
  { to: '/history', label: 'History', icon: 'clock' },
  { to: '/exercises', label: 'Exercises', icon: 'list' },
  { to: '/stats', label: 'Stats', icon: 'chart' },
  { to: '/settings', label: 'Settings', icon: 'gear' },
];

export function TabBar() {
  return (
    <nav aria-label="Main" className="chrome hairline-t pb-safe px-safe absolute inset-x-0 bottom-0 z-30">
      <ul className="mx-auto flex h-[var(--tabbar-h)] max-w-3xl items-stretch">
        {tabs.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink
              to={t.to}
              className={({ isActive }) =>
                `flex h-full flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium tracking-tight transition-colors md:flex-row md:gap-2 md:text-[13px] ${
                  isActive ? 'text-accent-ink' : 'text-text-2'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={t.icon} size={25} strokeWidth={isActive ? 2.4 : 2} />
                  <span>{t.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
