import { useState } from 'react';
import { calcPlates } from '@/domain/plates';
import { formatNumber } from '@/domain/units';
import { useSettings } from '@/stores/settings';
import { Sheet } from '@/ui/Sheet';
import { Chip } from '@/ui/Controls';
import { NumberField } from '@/features/workout/live/NumberField';

const ALL_PLATES = { kg: [50, 25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5], lb: [55, 45, 35, 25, 10, 5, 2.5, 1.25] } as const;

export function PlateCalculator({ open, onClose }: { open: boolean; onClose: () => void }) {
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);
  const u = settings.units;
  const bar = settings.barWeight[u];
  const plates = settings.plates[u];
  const [target, setTarget] = useState<number | undefined>(u === 'kg' ? 100 : 225);
  const r = calcPlates(target ?? 0, bar, plates);
  const maxPlate = Math.max(...ALL_PLATES[u]);

  const togglePlate = (p: number) => {
    const next = plates.includes(p) ? plates.filter((x) => x !== p) : [...plates, p].sort((a, b) => b - a);
    if (next.length) update({ plates: { ...settings.plates, [u]: next } });
  };

  return (
    <Sheet open={open} onClose={onClose} title="Plate Calculator" leading={null} trailing={<button type="button" onClick={onClose} className="pressable min-h-11 px-2 text-[17px] font-semibold text-accent-ink">Done</button>}>
      <div className="px-4 pt-4 pb-6">
        <label className="block text-center text-[13px] font-semibold tracking-wide text-text-2 uppercase" htmlFor="plate-target">
          Target weight ({u})
        </label>
        <div className="mx-auto mt-2 w-40">
          <NumberField label={`Target weight in ${u}`} value={target} onChange={setTarget} className="h-14 text-[28px]" />
        </div>

        <div className="mt-6 flex h-40 items-center justify-center rounded-[18px] bg-surface" role="img" aria-label={`Per side: ${r.perSide.length ? r.perSide.map((p) => formatNumber(p)).join(', ') : 'no plates'}`}>
          <div className="h-3 max-w-24 flex-1 rounded-l-full bg-surface-3" />
          <div className="h-6 w-2.5 rounded-[2px] bg-text-3" />
          {r.perSide.map((p, i) => (
            <div
              key={i}
              className="mx-[1px] grid w-6 place-items-center rounded-[4px] bg-accent text-[10px] font-bold text-on-accent [writing-mode:vertical-rl]"
              style={{ height: `${30 + (p / maxPlate) * 100}px` }}
            >
              {formatNumber(p)}
            </div>
          ))}
          <div className="h-4 w-8 rounded-r-[3px] bg-surface-3" />
        </div>

        <p className="mt-4 text-center text-[17px]">
          {r.perSide.length ? (
            <>
              Each side: <b className="tabular">{r.perSide.map((p) => formatNumber(p)).join(' + ')}</b>
            </>
          ) : (
            'Just the bar'
          )}
        </p>
        <p className="mt-1 text-center text-[14px] text-text-2 tabular">
          Bar {formatNumber(bar)} {u} · Total {formatNumber(r.achieved)} {u}
          {r.remainder > 0 && <span className="text-warning"> · {formatNumber(r.remainder)} {u} short</span>}
        </p>

        <h3 className="mt-8 mb-2 px-1 text-[13px] tracking-wide text-text-2 uppercase">Available plates</h3>
        <div className="flex flex-wrap gap-2">
          {ALL_PLATES[u].map((p) => (
            <Chip key={p} selected={plates.includes(p)} onClick={() => togglePlate(p)}>
              {formatNumber(p)}
            </Chip>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
