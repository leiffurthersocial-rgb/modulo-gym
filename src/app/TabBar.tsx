import { NavLink, useLocation } from 'react-router-dom';
import { Icon, type IconName } from '@/ui/icons';

const tabs: { to: string; label: string; icon: IconName }[] = [
  { to: '/workout', label: 'Workout', icon: 'dumbbell' },
  { to: '/history', label: 'History', icon: 'clock' },
  { to: '/exercises', label: 'Exercises', icon: 'list' },
  { to: '/stats', label: 'Stats', icon: 'chart' },
  { to: '/settings', label: 'Settings', icon: 'gear' },
];

/** Floating glass tab bar with a sliding selection lens. */
export function TabBar() {
  const { pathname } = useLocation();
  const active = Math.max(
    0,
    tabs.findIndex((t) => pathname === t.to || pathname.startsWith(`${t.to}/`)),
  );

  return (
    <nav
      aria-label="Main"
      className="px-safe pointer-events-none absolute inset-x-0 z-30 flex justify-center px-4"
      style={{ bottom: 'max(calc(env(safe-area-inset-bottom) - 10px), 10px)' }}
    >
      <ul className="glass pointer-events-auto relative flex h-[60px] w-full max-w-[460px] items-stretch rounded-full p-[5px]">
        <li
          aria-hidden="true"
          className="pointer-events-none absolute top-[5px] bottom-[5px] left-[5px] rounded-full bg-[color-mix(in_srgb,var(--text)_9%,transparent)] transition-transform duration-500 ease-[var(--ease-spring)]"
          style={{ width: `calc((100% - 10px) / ${tabs.length})`, transform: `translateX(${active * 100}%)` }}
        />
        {tabs.map((t, i) => (
          <li key={t.to} className="relative flex-1">
            <NavLink
              to={t.to}
              aria-current={i === active ? 'page' : undefined}
              className={`flex h-full flex-col items-center justify-center gap-[1px] rounded-full text-[10.5px] font-semibold tracking-tight transition-colors duration-300 ${
                i === active ? 'text-accent-ink' : 'text-text-2'
              }`}
            >
              <Icon name={t.icon} size={24} strokeWidth={i === active ? 2.4 : 2} />
              <span>{t.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
