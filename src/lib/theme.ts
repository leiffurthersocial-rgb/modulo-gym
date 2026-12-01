import { useEffect } from 'react';
import type { Theme } from '@/domain/types';

const THEME_COLOR = { dark: '#0A0A0B', light: '#F2F2F7' } as const;

function apply(theme: Theme) {
  const resolved = theme === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : theme;
  document.documentElement.dataset.theme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[resolved]);
}

/** Keeps <html data-theme> in sync with the setting (and the OS when "system"). */
export function useApplyTheme(theme: Theme) {
  useEffect(() => {
    apply(theme);
    if (theme !== 'system') return;
    const mq = matchMedia('(prefers-color-scheme: light)');
    const onChange = () => apply('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);
}
