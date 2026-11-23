import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

export interface Tab {
  id: string;
  label: string;
}

export interface SpringTabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  /** aria-label for the tablist */
  ariaLabel?: string;
  className?: string;
}

/**
 * SpringTabs – pill tab-switcher with an animated spring thumb pill.
 *
 * The thumb slides smoothly between tabs using CSS transitions driven by
 * --spring-glide (overridden by RK4 solver from springs.ts at runtime).
 */
export function SpringTabs({
  tabs,
  activeTab,
  onTabChange,
  ariaLabel = 'Разделы рекламной карточки',
  className = '',
}: SpringTabsProps) {
  const tabsRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);

  /** Position thumb over the currently active button */
  const positionThumb = useCallback((activeBtn: HTMLButtonElement | null) => {
    if (!thumbRef.current || !activeBtn || !tabsRef.current) return;
    const x = activeBtn.offsetLeft - 4;
    const y = activeBtn.offsetTop - 4;
    thumbRef.current.style.width = activeBtn.offsetWidth + 'px';
    thumbRef.current.style.height = activeBtn.offsetHeight + 'px';
    thumbRef.current.style.transform = `translate3d(${x}px,${y}px,0)`;
  }, []);

  /** Scroll tabs container so active button is centered in view */
  const scrollToActive = useCallback((activeBtn: HTMLButtonElement | null) => {
    const container = tabsRef.current;
    if (!container || !activeBtn) return;
    if (container.scrollWidth <= container.clientWidth) return;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollTarget = Math.max(
      0,
      activeBtn.offsetLeft - (container.clientWidth - activeBtn.offsetWidth) / 2
    );
    try {
      container.scrollTo({ left: scrollTarget, behavior: prefersReduced ? 'auto' : 'smooth' });
    } catch (_) {
      container.scrollLeft = scrollTarget;
    }
  }, []);

  /** Update thumb whenever activeTab or tabs array changes */
  useLayoutEffect(() => {
    if (!tabsRef.current) return;
    const activeBtn = tabsRef.current.querySelector<HTMLButtonElement>(
      `[data-facet="${activeTab}"]`
    );
    positionThumb(activeBtn);
    scrollToActive(activeBtn);
  }, [activeTab, tabs, positionThumb, scrollToActive]);

  /** Reposition on resize */
  useEffect(() => {
    if (!tabsRef.current) return;
    const observer = new ResizeObserver(() => {
      const activeBtn = tabsRef.current?.querySelector<HTMLButtonElement>(
        `[data-facet="${activeTab}"]`
      );
      if (activeBtn) {
        positionThumb(activeBtn);
      }
    });
    observer.observe(tabsRef.current);
    return () => observer.disconnect();
  }, [activeTab, positionThumb]);

  const handleTabClick = useCallback(
    (id: string) => () => {
      onTabChange(id);
    },
    [onTabChange]
  );

  const handleKeyDown = useCallback(
    (idx: number) => (e: React.KeyboardEvent<HTMLButtonElement>) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx !== -1) {
        e.preventDefault();
        onTabChange(tabs[nextIdx].id);
        const btn = tabsRef.current?.querySelectorAll<HTMLButtonElement>('.facet-btn')[nextIdx];
        btn?.focus({ preventScroll: true });
      }
    },
    [tabs, onTabChange]
  );

  return (
    <div
      className={`facet-tabs ${className}`.trim()}
      id="facet-tabs"
      role="tablist"
      aria-label={ariaLabel}
      ref={tabsRef}
    >
      <span className="facet-thumb" id="facet-thumb" aria-hidden="true" ref={thumbRef} />
      {tabs.map((tab, idx) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            className="facet-btn"
            role="tab"
            id={`tab-${tab.id}`}
            aria-controls={`panel-${tab.id}`}
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            data-facet={tab.id}
            onClick={handleTabClick(tab.id)}
            onKeyDown={handleKeyDown(idx)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export default SpringTabs;
