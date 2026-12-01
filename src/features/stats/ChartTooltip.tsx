import type { ReactNode } from 'react';

/** Tooltip body for Recharts: surface card, text tokens only. */
export function TooltipCard({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="glass rounded-[14px] px-3 py-2 text-[13px]">
      <div className="text-text-2">{title}</div>
      <div className="font-semibold text-text tabular">{children}</div>
    </div>
  );
}
