import { useCallback, useEffect, useMemo, useState } from 'react';
import { SLIDES } from './data/slides';
import type { AdvisorPageContext } from './data/consultantPrompt';
import { TopBar, type MainTab } from './components/TopBar';
import { SlideIndexModal, SlideNavigator } from './components/SlideNavigator';
import { CatalogueSlides } from './components/CatalogueSlides';
import { GiftBoxBuilder } from './components/GiftBoxBuilder';
import { GiftAdvisorChat } from './components/GiftAdvisorChat';

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('catalogue');
  const [activeSlide, setActiveSlide] = useState(0);
  const [indexOpen, setIndexOpen] = useState(false);
  const [builderCtx, setBuilderCtx] = useState<Partial<AdvisorPageContext>>({});

  const handleBuilderContextChange = useCallback((ctx: Partial<AdvisorPageContext>) => {
    setBuilderCtx(ctx);
  }, []);

  const advisorContext = useMemo<AdvisorPageContext>(() => {
    const currentSlide = SLIDES[activeSlide];
    return {
      activeTab,
      activeSlideNumber: currentSlide?.number,
      activeSlideTitle: currentSlide?.title,
      ...builderCtx,
    };
  }, [activeSlide, activeTab, builderCtx]);

  const scrollToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, index));
    setActiveTab('catalogue');
    setActiveSlide(clamped);

    window.requestAnimationFrame(() => {
      const target = document.getElementById(SLIDES[clamped].id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }, []);

  const handleSelectTab = useCallback((tab: MainTab) => {
    setActiveTab(tab);
    if (tab === 'builder') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Track which of the 18 slides is currently visible when in catalogue view
  useEffect(() => {
    if (activeTab !== 'catalogue') return;

    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('section[data-slide-index]')
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestIndex = -1;
        let bestRatio = 0;

        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            const idx = Number(entry.target.getAttribute('data-slide-index'));
            if (!Number.isNaN(idx)) {
              bestRatio = entry.intersectionRatio;
              bestIndex = idx;
            }
          }
        }

        if (bestIndex !== -1) {
          setActiveSlide(bestIndex);
        }
      },
      {
        rootMargin: '-15% 0px -30% 0px',
        threshold: [0.15, 0.35, 0.6],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [activeTab]);

  // Support keyboard PageUp/PageDown slide navigation in catalogue view
  useEffect(() => {
    if (activeTab !== 'catalogue') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (indexOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'PageDown') {
        e.preventDefault();
        scrollToSlide(activeSlide + 1);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        scrollToSlide(activeSlide - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSlide, activeTab, indexOpen, scrollToSlide]);

  return (
    <div className="min-h-screen bg-[#FAF5EC] text-[#2A0A0B]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onJumpToSlide={scrollToSlide}
        onOpenIndex={() => setIndexOpen(true)}
      />

      {/* Non-sticky mobile tab bar so phone visitors switch easily between Catalogue & Builder */}
      <div className="md:hidden px-4 pt-3 pb-1 bg-[#FAF5EC] border-b border-[#E5D8C3]">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#EFE5D4]">
          <button
            type="button"
            onClick={() => handleSelectTab('catalogue')}
            className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'catalogue'
                ? 'bg-[#FFFDF9] text-[#781214] shadow-sm'
                : 'text-[#5A3A3B]'
            }`}
          >
            Catalogue 18 trang
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab('builder')}
            className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'builder'
                ? 'bg-[#FFFDF9] text-[#781214] shadow-sm'
                : 'text-[#5A3A3B]'
            }`}
          >
            Tự thiết kế
          </button>
        </div>
      </div>

      {activeTab === 'catalogue' && (
        <SlideNavigator
          activeSlide={activeSlide}
          onJumpToSlide={scrollToSlide}
          onOpenIndex={() => setIndexOpen(true)}
        />
      )}

      <SlideIndexModal
        isOpen={indexOpen}
        activeSlide={activeSlide}
        onClose={() => setIndexOpen(false)}
        onSelectSlide={scrollToSlide}
      />

      <main>
        {activeTab === 'catalogue' ? (
          <CatalogueSlides
            onJumpToSlide={scrollToSlide}
            onOpenBuilder={() => handleSelectTab('builder')}
          />
        ) : (
          <GiftBoxBuilder
            onBackToCatalogue={() => handleSelectTab('catalogue')}
            onContextChange={handleBuilderContextChange}
          />
        )}
      </main>

      <GiftAdvisorChat context={advisorContext} />
    </div>
  );
}
