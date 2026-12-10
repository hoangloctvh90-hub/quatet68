import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import {
  SLIDES,
  TOP_NAV_GROUPS,
  ZALO_CONTACTS,
  type SlideMeta,
  type SlideTheme,
} from '../data/slides';
import { MediaFrame } from './MediaFrame';

interface CatalogueSlidesProps {
  onJumpToSlide: (index: number) => void;
  onOpenBuilder: () => void;
}

const THEME_STYLES: Record<SlideTheme, string> = {
  ivory: 'bg-[#FAF5EC] text-[#2A0A0B] border-[#E5D8C3]',
};

export function CatalogueSlides({ onJumpToSlide, onOpenBuilder }: CatalogueSlidesProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  return (
    <>
      {SLIDES.map((slide, idx) => {
        const isDark = false;
        const isFirst = idx === 0;
        const isLast = idx === SLIDES.length - 1;
        const prevSlide = idx > 0 ? SLIDES[idx - 1] : null;
        const nextSlide = idx < SLIDES.length - 1 ? SLIDES[idx + 1] : null;

        return (
          <section
            key={slide.id}
            id={slide.id}
            data-slide-index={idx}
            aria-label={`Trang ${slide.number}: ${slide.title}`}
            className={`relative border-b transition-colors ${THEME_STYLES[slide.theme]}`}
          >
            <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:pr-16 py-8 md:py-12">
              {/* Header Strip above Slide Image */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div
                  className={`flex flex-wrap items-center gap-2 text-xs font-medium ${
                    isDark ? 'text-[#E5C9A8]' : 'text-[#6E494A]'
                  }`}
                >
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      isDark ? 'text-[#E5B869]' : 'text-[#781214]'
                    }`}
                  >
                    {slide.number} / 18
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{slide.chapter}</span>
                  <span aria-hidden="true">·</span>
                  <span className={isDark ? 'text-white' : 'text-[#2A0A0B]'}>
                    {slide.shortLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {slide.giftSetOption && (
                    <a
                      href={ZALO_CONTACTS.primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Tư vấn ${slide.shortLabel} qua Zalo`}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        isDark
                          ? 'bg-[#D4A24C] text-[#2A0708] hover:bg-[#E5B869]'
                          : 'bg-[#781214] text-white hover:bg-[#5A0D0E]'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Tư vấn set này qua Zalo</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Phóng to trang ${slide.number}`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isDark
                        ? 'border-[#5D1A1C] text-[#F5E6D0] hover:bg-[#3F0E10]'
                        : 'border-[#DFCFAF] text-[#5A3A3B] hover:bg-[#F3E9D8]'
                    }`}
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Phóng to</span>
                  </button>
                </div>
              </div>

              {/* Main 16:9 Slide Artwork — Zero Cropping, Zero Overlay Obstruction */}
              <div
                className={`overflow-hidden rounded-xl border shadow-sm ${
                  isDark
                    ? 'border-[#5D1A1C] bg-[#1D0506]'
                    : 'border-[#E5D8C3] bg-[#FFFDF9]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Xem phóng to ${slide.title}`}
                  className="block w-full text-left cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A24C]"
                >
                  <MediaFrame
                    src={slide.imageSrc}
                    alt={slide.alt}
                    title={slide.title}
                    className="w-full aspect-[16/9] object-contain block"
                  />
                </button>
              </div>

              {/* Slide 01 Quick Landing Navigation Strip */}
              {isFirst && (
                <div className="mt-6 p-5 rounded-xl border border-[#E5D8C3] bg-[#FFFDF9]">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h1 className="font-editorial text-xl md:text-2xl font-semibold text-[#781214]">
                        Catalogue Quà Tết 2027 — Điều hướng nhanh các nhóm quà
                      </h1>
                      <p className="text-sm text-[#6E494A] mt-1">
                        Chọn trực tiếp nhóm quà bạn quan tâm hoặc lướt từ trên xuống dưới qua 18
                        trang.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
                      <button
                        type="button"
                        onClick={onOpenBuilder}
                        className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#781214] text-[#781214] hover:bg-[#781214] hover:text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Calculator className="w-4 h-4" />
                        <span>Tự thiết kế</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onJumpToSlide(1)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#781214] hover:bg-[#5A0D0E] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Xem từ trên xuống</span>
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#EFE5D4] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {TOP_NAV_GROUPS.map((grp) => (
                      <button
                        key={grp.label}
                        type="button"
                        onClick={() => onJumpToSlide(grp.targetSlide)}
                        className="px-3 py-2 text-xs font-semibold text-[#5A3A3B] hover:text-[#781214] bg-[#FAF5EC] hover:bg-[#F3E9D8] border border-[#E5D8C3] rounded-lg transition-colors text-center whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {grp.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Slide 18 Direct 1-1 Zalo Consultation & Contact Card (Zero data storage) */}
              {isLast && (
                <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  <div className="lg:col-span-7 p-6 md:p-8 rounded-xl border border-[#E5D8C3] bg-[#FFFDF9] flex flex-col justify-between">
                    <div>
                      <h2 className="font-editorial text-2xl font-semibold text-[#781214]">
                        Tư vấn đặt quà Tết 1-1 trực tiếp qua Zalo
                      </h2>
                      <p className="mt-2 text-sm text-[#5A3A3B] leading-relaxed">
                        Nhắn tin trực tiếp cho đội ngũ Trân Giao để nhận báo giá chiết khấu theo số
                        lượng, hỗ trợ phối set theo ngân sách và in logo doanh nghiệp.
                      </p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <a
                        href={ZALO_CONTACTS.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 bg-[#781214] hover:bg-[#5A0D0E] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Nhắn Zalo {ZALO_CONTACTS.primaryLabel}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>

                      <a
                        href={ZALO_CONTACTS.secondaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 border border-[#781214] text-[#781214] hover:bg-[#781214] hover:text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Nhắn Zalo {ZALO_CONTACTS.secondaryLabel}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>

                  <div className="lg:col-span-5 p-6 md:p-8 rounded-xl border border-[#E5D8C3] bg-[#FFFDF9] flex flex-col justify-between space-y-4 text-sm">
                    <div className="space-y-3.5">
                      <div className="flex items-start gap-3">
                        <Phone className="w-4 h-4 text-[#781214] shrink-0 mt-0.5" />
                        <div className="font-mono tabular-nums font-semibold text-[#2A0A0B]">
                          <a href="tel:0909401496" className="hover:text-[#781214] block">
                            {ZALO_CONTACTS.primaryLabel}
                          </a>
                          <a href="tel:0938535812" className="hover:text-[#781214] block mt-0.5">
                            {ZALO_CONTACTS.secondaryLabel}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Mail className="w-4 h-4 text-[#781214] shrink-0 mt-0.5" />
                        <a
                          href={`mailto:${ZALO_CONTACTS.email}`}
                          className="font-mono text-xs sm:text-sm text-[#2A0A0B] hover:text-[#781214] break-all"
                        >
                          {ZALO_CONTACTS.email}
                        </a>
                      </div>

                      <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-[#781214] shrink-0 mt-0.5" />
                        <span className="text-[#4A2526]">
                          Kho giao hàng: {ZALO_CONTACTS.address}
                        </span>
                      </div>
                    </div>

                    <p className="pt-4 border-t border-[#EFE5D4] text-xs text-[#7C595A]">
                      © 2027 Trân Giao · Quà Tặng Tinh Hoa Việt
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Top-to-Bottom Continuity Controls */}
              <div
                className={`mt-5 pt-4 border-t flex items-center justify-between gap-4 text-xs ${
                  isDark
                    ? 'border-[#4A1214] text-[#E5C9A8]'
                    : 'border-[#E5D8C3] text-[#6E494A]'
                }`}
              >
                {prevSlide ? (
                  <button
                    type="button"
                    onClick={() => onJumpToSlide(prevSlide.index)}
                    className={`inline-flex items-center gap-1.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isDark ? 'hover:text-white' : 'hover:text-[#781214]'
                    }`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>
                      Trang <span className="font-mono tabular-nums">{prevSlide.number}</span>
                    </span>
                  </button>
                ) : (
                  <span className="opacity-75">Trang bìa · 01 / 18</span>
                )}

                {nextSlide ? (
                  <button
                    type="button"
                    onClick={() => onJumpToSlide(nextSlide.index)}
                    className={`inline-flex items-center gap-2 py-1.5 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isDark
                        ? 'text-[#E5B869] hover:text-white'
                        : 'text-[#781214] hover:text-[#4A0B0C]'
                    }`}
                  >
                    <span>
                      Tiếp theo · {nextSlide.number}. {nextSlide.shortLabel}
                    </span>
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onJumpToSlide(0)}
                    className="inline-flex items-center gap-1.5 py-1.5 font-semibold text-[#781214] hover:text-[#4A0B0C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Quay lại đầu trang (01)</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        );
      })}

      {/* Fullscreen Lightbox Modal for inspecting slide details */}
      {lightboxIndex !== null && (
        <SlideLightbox
          slide={SLIDES[lightboxIndex]}
          onClose={() => setLightboxIndex(null)}
          onPrev={() =>
            setLightboxIndex((prev) =>
              prev !== null && prev > 0 ? prev - 1 : prev
            )
          }
          onNext={() =>
            setLightboxIndex((prev) =>
              prev !== null && prev < SLIDES.length - 1 ? prev + 1 : prev
            )
          }
          canPrev={lightboxIndex > 0}
          canNext={lightboxIndex < SLIDES.length - 1}
        />
      )}
    </>
  );
}

interface SlideLightboxProps {
  slide: SlideMeta;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  canPrev: boolean;
  canNext: boolean;
}

function SlideLightbox({
  slide,
  onClose,
  onPrev,
  onNext,
  canPrev,
  canNext,
}: SlideLightboxProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && canPrev) onPrev();
      if (e.key === 'ArrowRight' && canNext) onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canNext, canPrev, onClose, onNext, onPrev]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#140304]/92 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Phóng to ${slide.title}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl flex items-center justify-between gap-4 text-[#FAF5EC] mb-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-xs sm:text-sm font-medium">
          <span className="font-mono tabular-nums text-[#E5B869] mr-2">
            {slide.number} / 18
          </span>
          <span>{slide.title}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chế độ phóng to"
          className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#5D1A1C] bg-[#2A0708] hover:bg-[#4A1214] cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        className="relative w-full max-w-6xl flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <MediaFrame
          src={slide.imageSrc}
          alt={slide.alt}
          title={slide.title}
          className="max-h-[82vh] w-auto max-w-full rounded-lg border border-[#5D1A1C] shadow-2xl object-contain"
        />
      </div>

      <div
        className="mt-4 flex flex-wrap items-center justify-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onPrev}
          disabled={!canPrev}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2A0708] border border-[#5D1A1C] text-xs font-semibold text-[#FAF5EC] hover:bg-[#4A1214] disabled:opacity-35 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Trang trước</span>
        </button>

        {slide.giftSetOption && (
          <a
            href={ZALO_CONTACTS.primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4A24C] text-[#2A0708] hover:bg-[#E5B869] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Tư vấn set này qua Zalo</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        )}

        <button
          type="button"
          onClick={onNext}
          disabled={!canNext}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#781214] text-xs font-semibold text-white hover:bg-[#5A0D0E] disabled:opacity-35 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Trang sau</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
