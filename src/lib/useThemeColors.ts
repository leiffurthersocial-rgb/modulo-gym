import { useSyncExternalStore } from 'react';

export interface ThemeColors {
  mark: string;
  markSoft: string;
  text2: string;
  text3: string;
  grid: string;
  surface: string;
  surface2: string;
}

function read(): ThemeColors {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return {
    mark: v('--accent-ink'),
    markSoft: v('--accent-soft'),
    text2: v('--text-2'),
    text3: v('--text-3'),
    grid: v('--separator'),
    surface: v('--surface'),
    surface2: v('--surface-2'),
  };
}

let cache: { theme: string; colors: ThemeColors } | null = null;
function snapshot(): ThemeColors {
  const theme = document.documentElement.dataset.theme ?? 'dark';
  if (!cache || cache.theme !== theme) cache = { theme, colors: read() };
  return cache.colors;
}

/** Resolved token colours for SVG charts; updates when the theme changes. */
export function useThemeColors(): ThemeColors {
  return useSyncExternalStore(
    (cb) => {
      const mo = new MutationObserver(cb);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      return () => mo.disconnect();
    },
    snapshot,
    snapshot,
  );
}
