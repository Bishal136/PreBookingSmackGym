import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Maximize2 } from 'lucide-react';
import { WEB_VIEW_TABS, type WebViewTab } from '../../data/waitlistContent';
import { cn } from '../../utils/cn';
import { SPRING_SNAPPY, TACTICAL_EASE } from '../motion/motionConfig';
import { BrowserMockupFrame } from './DeviceFrames';
import { ScreenInspectorModal } from './ScreenInspectorModal';

/**
 * Interactive Web Platform view switcher in Section 03 rendering full-width
 * unclipped 1440x844 views with crisp contextual details and lightbox inspection.
 */
export function WebBrowserTabs() {
  const [activeId, setActiveId] = useState<WebViewTab['id']>('coach-home');
  const [isInspecting, setIsInspecting] = useState(false);

  const activeTab =
    WEB_VIEW_TABS.find((tab) => tab.id === activeId) ?? WEB_VIEW_TABS[0];

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl border border-[#232929] bg-[#0e1111] p-4 shadow-xl sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wide text-primary-soft">
              Switch view:
            </span>
            <span className="rounded-full border border-[#233229] bg-[#101c16] px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-live">
              {activeTab.badge}
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Web platform view switcher"
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#252c2c] bg-[#141818] p-1"
          >
            {WEB_VIEW_TABS.map((tab) => {
              const isSelected = tab.id === activeTab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveId(tab.id)}
                  className={cn(
                    'relative min-h-8 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime',
                    isSelected ? 'text-on-lime' : 'text-muted hover:text-primary',
                  )}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="web-showcase-active-tab"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-electric-lime"
                    />
                  ) : null}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab.id}
              initial={{ opacity: 0, y: 10, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.99 }}
              transition={{ duration: 0.18, ease: TACTICAL_EASE }}
            >
              <BrowserMockupFrame
                url={activeTab.url}
                imageSrc={activeTab.image}
                imageAlt={activeTab.alt}
                onExpand={() => setIsInspecting(true)}
                expandLabel={`Inspect ${activeTab.label} full screen`}
                className="w-full shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-4 rounded-2xl border border-[#1f2626] bg-[#131717] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-xl text-xs leading-relaxed text-primary-soft/90 sm:text-[13px]">
              {activeTab.summary}
            </p>

            <button
              type="button"
              onClick={() => setIsInspecting(true)}
              className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#2d3535] bg-[#191f1f] px-3 py-1 text-[11px] font-semibold text-primary-soft transition-colors hover:border-electric-lime/70 hover:text-electric-lime cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              <span>Full view</span>
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {activeTab.highlights.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#252d2d] bg-[#0e1212] px-2.5 py-1 text-[11px] font-medium text-muted"
              >
                <Check
                  className="h-3 w-3 shrink-0 text-electric-lime"
                  aria-hidden="true"
                />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <ScreenInspectorModal
        item={
          isInspecting
            ? {
                title: `${activeTab.label} · ${activeTab.badge}`,
                description: activeTab.summary,
                kind: 'web',
                url: activeTab.url,
                image: activeTab.image,
                alt: activeTab.alt,
                highlights: activeTab.highlights,
              }
            : null
        }
        onClose={() => setIsInspecting(false)}
      />
    </>
  );
}
