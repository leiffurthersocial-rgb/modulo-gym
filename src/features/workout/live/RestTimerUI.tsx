import { restTimerActions, remainingMs, useRestTimer } from '@/stores/restTimer';
import { formatDuration } from '@/domain/units';
import { useNow } from '@/lib/useNow';
import { Icon } from '@/ui/icons';

/** Slim bar under the header: always visible while resting, tap to expand the big timer. */
export function RestBar() {
  const timer = useRestTimer((s) => s.timer);
  const expanded = useRestTimer((s) => s.expanded);
  const now = useNow(250, Boolean(timer));
  if (!timer) return null;
  const left = remainingMs(timer, now);
  const pct = Math.min(100, Math.max(0, (1 - left / (timer.durationSec * 1000)) * 100));
  const done = timer.dismissed || left <= 0;

  return (
    <button
      type="button"
      onClick={() => restTimerActions.setExpanded(!expanded)}
      aria-label={done ? 'Rest over' : `Rest ${formatDuration(left / 1000)} remaining. ${expanded ? 'Hide' : 'Show'} timer`}
      className={`relative flex h-8 w-full items-center justify-center overflow-hidden text-[14px] font-semibold tabular ${done ? 'bg-accent text-on-accent' : 'bg-surface-2 text-text'}`}
    >
      {!done && <span className="absolute inset-y-0 left-0 bg-accent/30" style={{ width: `${pct}%`, transition: 'width 250ms linear' }} aria-hidden="true" />}
      <span className="relative flex items-center gap-1.5">
        <Icon name="timer" size={15} strokeWidth={2.5} />
        {done ? 'Rest over. Go!' : `Rest ${formatDuration(Math.ceil(left / 1000))}`}
      </span>
    </button>
  );
}

/** Big, glanceable timer docked at the bottom with −15 / +15 / Skip. */
export function RestPanel() {
  const timer = useRestTimer((s) => s.timer);
  const expanded = useRestTimer((s) => s.expanded);
  const now = useNow(250, Boolean(timer));
  if (!timer || !expanded) return null;
  const left = remainingMs(timer, now);
  const done = timer.dismissed || left <= 0;
  const pct = Math.min(1, Math.max(0, left / (timer.durationSec * 1000)));

  const R = 34;
  const C = 2 * Math.PI * R;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 10px)' }}>
      <section
        aria-label="Rest timer"
        className={`animate-slide-up pointer-events-auto flex w-full max-w-[520px] items-center gap-3 rounded-[22px] p-3 shadow-2xl shadow-black/50 ${done ? 'bg-accent text-on-accent' : 'chrome bg-surface-2/90'}`}
      >
        <div className="relative grid size-[84px] shrink-0 place-items-center">
          <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="40" cy="40" r={R} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="6" />
            <circle
              cx="40"
              cy="40"
              r={R}
              fill="none"
              stroke={done ? 'currentColor' : 'var(--accent)'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - pct)}
              style={{ transition: 'stroke-dashoffset 250ms linear' }}
            />
          </svg>
          <Icon name={done ? 'check' : 'timer'} size={26} strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          <div className={`text-[12px] font-semibold tracking-wider uppercase ${done ? '' : 'text-text-2'}`}>{done ? 'Rest over' : 'Rest'}</div>
          <div className="text-[44px] leading-none font-bold tracking-tight tabular" aria-live="off">
            {formatDuration(Math.ceil(left / 1000))}
          </div>
        </div>
        {!done ? (
          <div className="grid grid-cols-2 gap-1.5">
            <TimerBtn label="Subtract 15 seconds" onClick={() => restTimerActions.adjust(-15)}>
              −15
            </TimerBtn>
            <TimerBtn label="Add 15 seconds" onClick={() => restTimerActions.adjust(15)}>
              +15
            </TimerBtn>
            <TimerBtn label="Skip rest" onClick={() => restTimerActions.skip()} accent>
              Skip
            </TimerBtn>
            <TimerBtn label="Minimize timer" onClick={() => restTimerActions.setExpanded(false)}>
              <Icon name="chevronDown" size={20} strokeWidth={2.75} />
            </TimerBtn>
          </div>
        ) : (
          <button type="button" onClick={() => restTimerActions.skip()} className="pressable h-12 rounded-[14px] bg-on-accent px-5 text-[17px] font-bold text-accent">
            OK
          </button>
        )}
      </section>
    </div>
  );
}

function TimerBtn({ children, onClick, label, accent }: { children: React.ReactNode; onClick: () => void; label: string; accent?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`pressable grid h-11 w-[60px] place-items-center rounded-[12px] text-[16px] font-bold tabular ${accent ? 'bg-accent text-on-accent' : 'bg-surface-3 text-text'}`}
    >
      {children}
    </button>
  );
}
