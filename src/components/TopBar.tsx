export type MainTab = 'catalogue' | 'builder';

interface TopBarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onJumpToSlide: (index: number) => void;
  onOpenIndex: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onJumpToSlide,
  onOpenIndex,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#FAF5EC]/94 backdrop-blur-md border-b border-[#E5D8C3]">
      <div className="max-w-[1280px] mx-auto px-5 h-14 flex items-center justify-between gap-8">
        <a
          href="#slide-01"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('catalogue');
            onJumpToSlide(0);
          }}
          className="font-editorial text-lg font-semibold tracking-tight text-[#781214] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1A1A] rounded"
        >
          Trân Giao
        </a>

        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A3A3B]"
        >
          <button
            type="button"
            onClick={() => {
              onSelectTab('catalogue');
              onJumpToSlide(0);
            }}
            className="hover:text-[#781214] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#781214] cursor-pointer"
          >
            Giới thiệu
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('catalogue');
              onJumpToSlide(2);
            }}
            className="hover:text-[#781214] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#781214] cursor-pointer"
          >
            Set quà 1–2
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('catalogue');
              onJumpToSlide(8);
            }}
            className="hover:text-[#781214] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#781214] cursor-pointer"
          >
            Set quà 3–4
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('builder')}
            className={`transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b cursor-pointer ${
              activeTab === 'builder'
                ? 'text-[#781214] font-semibold border-[#781214]'
                : 'border-transparent hover:text-[#781214] hover:border-[#781214]'
            }`}
          >
            Tự thiết kế
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTab('catalogue');
              onJumpToSlide(17);
            }}
            className="hover:text-[#781214] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#781214] cursor-pointer"
          >
            Đặt hàng
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenIndex}
            className="px-4 py-2 text-xs font-semibold text-[#FFFDF9] bg-[#781214] hover:bg-[#5A0D0E] transition-colors duration-150 rounded-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#781214] focus-visible:ring-offset-2"
          >
            Mục lục 18 trang
          </button>
        </div>
      </div>
    </header>
  );
}
