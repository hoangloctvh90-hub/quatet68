import { useEffect } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronsUp,
  ChevronsDown,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { SLIDES, type SlideMeta } from '../data/slides';
import { MediaFrame } from './MediaFrame';

interface SlideNavigatorProps {
  activeSlide: number;
  onJumpToSlide: (index: number) => void;
  onOpenIndex: () => void;
}

export function SlideNavigator({
  activeSlide,
  onJumpToSlide,
  onOpenIndex,
}: SlideNavigatorProps) {
  const current = SLIDES[activeSlide] ?? SLIDES[0];

  const canGoPrev = activeSlide > 0;
  const canGoNext = activeSlide < SLIDES.length - 1;

  return (
    <>
      {/* Desktop Vertical Rail (01 -> 18 from top to bottom) */}
      <aside
        aria-label="Điều hướng 18 trang từ trên xuống dưới"
        className="hidden lg:flex fixed right-4 top-1/2 -translate-y-1/2 z-30 flex-col items-center py-2 px-1.5 rounded-xl border bg-[#FFFDF9]/94 border-[#E5D8C3] text-[#4A2526] shadow-sm backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => onJumpToSlide(0)}
          disabled={!canGoPrev}
          title="Về trang đầu (01)"
          aria-label="Về trang đầu (01)"
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#781214] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors duration-150 cursor-pointer"
        >
          <ChevronsUp className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => canGoPrev && onJumpToSlide(activeSlide - 1)}
          disabled={!canGoPrev}
          title="Lên trang trước"
          aria-label="Lên trang trước"
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#781214] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors duration-150 mb-1 cursor-pointer"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>

        <div className="flex flex-col items-center gap-0.5 py-1 border-y border-[#E5D8C3]">
          {SLIDES.map((slide) => {
            const isActive = slide.index === activeSlide;
            return (
              <div key={slide.id} className="relative group flex items-center">
                <button
                  type="button"
                  onClick={() => onJumpToSlide(slide.index)}
                  aria-label={`Đi tới trang ${slide.number}: ${slide.shortLabel}`}
                  aria-current={isActive ? 'step' : undefined}
                  className={`w-7 h-5 flex items-center justify-center text-[10px] font-mono tabular-nums rounded transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#781214] text-[#FFFDF9] font-semibold ring-1 ring-[#D4A24C]/60'
                      : 'text-[#6E494A] hover:text-[#781214] hover:bg-[#F3E9D8]'
                  }`}
                >
                  {slide.number}
                </button>

                {/* Hover label popover on the left */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute right-9 whitespace-nowrap px-2.5 py-1 rounded-md text-xs font-medium shadow-md border bg-[#FFFDF9] text-[#2A0A0B] border-[#E5D8C3]"
                >
                  <span className="font-mono tabular-nums text-[#C9963B] mr-1.5">
                    {slide.number}
                  </span>
                  {slide.shortLabel}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => canGoNext && onJumpToSlide(activeSlide + 1)}
          disabled={!canGoNext}
          title="Xuống trang tiếp theo"
          aria-label="Xuống trang tiếp theo"
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#781214] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors duration-150 mt-1 cursor-pointer"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onJumpToSlide(SLIDES.length - 1)}
          disabled={!canGoNext}
          title="Xuống trang cuối (18)"
          aria-label="Xuống trang cuối (18)"
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#781214] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors duration-150 cursor-pointer"
        >
          <ChevronsDown className="w-3.5 h-3.5" />
        </button>
      </aside>

      {/* Mobile Compact Bottom Control (< 15% mobile viewport height together with TopBar) */}
      <div className="lg:hidden fixed bottom-4 right-4 z-30 flex items-center gap-1 p-1 rounded-lg bg-[#2A0708]/94 text-[#FAF5EC] border border-[#5D1A1C] shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => canGoPrev && onJumpToSlide(activeSlide - 1)}
          disabled={!canGoPrev}
          aria-label="Lên trang trước"
          className="w-10 h-10 flex items-center justify-center rounded-md hover:bg-[#4A1214] disabled:opacity-35 cursor-pointer"
        >
          <ChevronUp className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenIndex}
          className="px-3 h-10 flex items-center gap-2 text-xs font-medium rounded-md hover:bg-[#4A1214] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="font-mono tabular-nums text-[#E5B869]">
            {current.number} / 18
          </span>
          <span className="text-[#F5E6D0]">Mục lục</span>
        </button>

        <button
          type="button"
          onClick={() => canGoNext && onJumpToSlide(activeSlide + 1)}
          disabled={!canGoNext}
          aria-label="Xuống trang tiếp theo"
          className="w-10 h-10 flex items-center justify-center rounded-md hover:bg-[#4A1214] disabled:opacity-35 cursor-pointer"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    </>
  );
}

interface SlideIndexModalProps {
  isOpen: boolean;
  activeSlide: number;
  onClose: () => void;
  onSelectSlide: (index: number) => void;
}

export function SlideIndexModal({
  isOpen,
  activeSlide,
  onClose,
  onSelectSlide,
}: SlideIndexModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const grouped: Record<string, SlideMeta[]> = {};
  for (const slide of SLIDES) {
    if (!grouped[slide.chapter]) grouped[slide.chapter] = [];
    grouped[slide.chapter].push(slide);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0405]/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mục lục 18 trang"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] overflow-y-auto bg-[#FFFDF9] text-[#2A0A0B] rounded-xl border border-[#E5D8C3] shadow-2xl p-6 md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E5D8C3]">
          <div>
            <p className="text-xs font-medium text-[#7C595A] mb-1">
              Catalogue Quà Tết 2027 · Điều hướng nhanh
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-[#781214]">
              Mục lục toàn bộ 18 trang Trân Giao
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng mục lục"
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#E5D8C3] text-[#5A3A3B] hover:text-[#781214] hover:bg-[#FAF5EC] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {Object.entries(grouped).map(([chapter, items]) => (
            <div key={chapter}>
              <h3 className="text-xs font-semibold text-[#781214] mb-3">
                {chapter}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items.map((slide) => {
                  const isActive = slide.index === activeSlide;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => {
                        onSelectSlide(slide.index);
                        onClose();
                      }}
                      className={`group flex items-center justify-between gap-3 p-2.5 rounded-lg border text-left transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-[#781214] text-[#FFFDF9] border-[#781214]'
                          : 'bg-[#FAF5EC] text-[#2A0A0B] border-[#E5D8C3] hover:border-[#781214] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MediaFrame
                          src={slide.imageSrc}
                          alt={slide.shortLabel}
                          title={slide.shortLabel}
                          className="w-16 aspect-[16/9] object-cover rounded border border-black/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums">
                            <span
                              className={
                                isActive ? 'text-[#E5B869]' : 'text-[#8B1A1A] font-semibold'
                              }
                            >
                              Trang {slide.number}
                            </span>
                            {slide.priceLabel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className={isActive ? 'text-white/80' : 'text-[#6E494A]'}>
                                  {slide.priceLabel}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-sm font-medium truncate mt-0.5">
                            {slide.shortLabel}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight
                        className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                          isActive ? 'text-[#E5B869]' : 'text-[#8C6869]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
