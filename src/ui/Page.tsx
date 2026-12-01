import { useEffect, useRef, useState, type ReactNode } from 'react';

interface PageProps {
  title: string;
  /** Show an iOS large title that collapses into the bar on scroll. */
  largeTitle?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Content rendered under the large title but above the body (e.g. a search field). */
  accessory?: ReactNode;
  children: ReactNode;
  /** Extra bottom padding for the floating tab bar. */
  withTabBar?: boolean;
  className?: string;
}

/**
 * A full-height screen with its own scroll container, a translucent
 * navigation bar and an iOS-style collapsing large title.
 */
export function Page({
  title,
  largeTitle = true,
  leading,
  trailing,
  accessory,
  children,
  withTabBar = true,
  className = '',
}: PageProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [compact, setCompact] = useState(!largeTitle);

  useEffect(() => {
    if (!largeTitle) return;
    const root = scrollRef.current;
    const target = titleRef.current;
    if (!root || !target) return;
    const io = new IntersectionObserver(
      ([entry]) => setCompact(!entry.isIntersecting),
      { root, threshold: 0, rootMargin: '-60px 0px 0px 0px' },
    );
    io.observe(target);
    return () => io.disconnect();
  }, [largeTitle]);

  return (
    <div className="relative h-full">
      <header className="pt-safe px-safe absolute inset-x-0 top-0 z-20">
        <div
          className={`scroll-edge-top absolute inset-x-0 top-0 -bottom-5 transition-opacity duration-300 ${compact ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden="true"
        />
        <div className="relative mx-auto flex h-[54px] w-full max-w-3xl items-center gap-2 px-4">
          <div className="flex min-w-0 flex-1 basis-0 items-center justify-start overflow-hidden">{leading}</div>
          <div
            className={`max-w-[55%] min-w-0 shrink truncate text-[17px] font-bold tracking-tight transition-opacity duration-200 ${compact ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden={largeTitle ? !compact : undefined}
          >
            {title}
          </div>
          <div className="flex min-w-0 flex-1 basis-0 items-center justify-end gap-1">{trailing}</div>
        </div>
      </header>

      <div ref={scrollRef} className={`scroller px-safe h-full ${className}`} data-page-scroller>
        <div className="mx-auto w-full max-w-3xl" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 54px)' }}>
          {largeTitle && (
            <h1 ref={titleRef} className="px-5 pt-0.5 pb-3 font-display text-[34px] leading-[41px] font-extrabold tracking-[-0.025em]">
              {title}
            </h1>
          )}
          {accessory}
          <div
            style={{
              paddingBottom: withTabBar
                ? 'calc(env(safe-area-inset-bottom) + var(--tabbar-h) + var(--mini-h, 0px) + 28px)'
                : 'calc(env(safe-area-inset-bottom) + 28px)',
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
