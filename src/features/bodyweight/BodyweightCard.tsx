import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBodyweight } from '@/stores/bodyweight';
import { useSettings } from '@/stores/settings';
import { displayWeight, formatNumber } from '@/domain/units';
import { relativeDay } from '@/lib/dates';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { BodyweightChart } from './BodyweightChart';
import { BodyweightSheet } from './BodyweightSheet';
import { bodyweightChange } from './trend';

export function BodyweightCard({ className = '' }: { className?: string }) {
  const items = useBodyweight((s) => s.items);
  const units = useSettings((s) => s.settings.units);
  const [logging, setLogging] = useState(false);
  const navigate = useNavigate();
  const latest = items[0];
  const change = bodyweightChange(items, 30);
  const recent = items.filter((e) => e.date >= Date.now() - 90 * 86_400_000);

  return (
    <section className={`card p-5 ${className}`} aria-label="Bodyweight">
      <div className="mb-2 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] font-bold tracking-tight">Bodyweight</h2>
          {latest ? (
            <p className="text-[13px] text-text-2">Last weigh-in {relativeDay(latest.date).toLowerCase()}</p>
          ) : (
            <p className="text-[13px] text-text-2">Track your weight over time</p>
          )}
        </div>
        <Button size="sm" variant="tinted" icon="plus" onClick={() => setLogging(true)}>
          Log
        </Button>
      </div>
      {latest ? (
        <>
          <div className="mb-2 flex items-baseline gap-3">
            <span className="font-rounded text-[34px] font-semibold tabular">
              {formatNumber(displayWeight(latest.weightKg, units), 1)}
              <span className="ml-1 text-[17px] font-semibold text-text-2">{units}</span>
            </span>
            {change !== undefined && (
              <span className="text-[14px] text-text-2 tabular">
                {change > 0 ? '+' : change < 0 ? '−' : '±'}
                {formatNumber(Math.abs(displayWeight(change, units)), 1)} {units} · 30 days
              </span>
            )}
          </div>
          {recent.length >= 2 && <BodyweightChart entries={recent} units={units} height={140} compact />}
          <button type="button" onClick={() => navigate('/stats/bodyweight')} className="pressable mt-2 flex min-h-11 w-full items-center justify-between text-[15px] font-medium text-accent-ink">
            All weigh-ins ({items.length})
            <Icon name="chevronRight" size={16} strokeWidth={2.5} />
          </button>
        </>
      ) : (
        <p className="py-4 text-center text-[15px] text-text-2">No weigh-ins yet. Tap Log to add your first.</p>
      )}
      <BodyweightSheet open={logging} onClose={() => setLogging(false)} />
    </section>
  );
}
