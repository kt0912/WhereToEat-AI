import React from 'react';

interface HeaderProps {
  onQuickSpin: () => void;
  isSpinning: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onQuickSpin, isSpinning }) => {
  return (
    <header className="border-b border-[#E7E3DC] bg-[#F8F7F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="text-lg font-extrabold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] rounded-sm"
        >
          今天吃什麼？
        </a>

        <nav
          aria-label="主導覽"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          <a
            href="#preferences"
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            條件設定
          </a>
          <a
            href="#roulette"
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            決策轉盤
          </a>
          <a
            href="#recommendations"
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            顯示店家
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onQuickSpin}
            disabled={isSpinning}
            className="min-h-[44px] rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#342F2C] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] focus-visible:ring-offset-2"
          >
            {isSpinning ? '轉動中...' : '立即開轉'}
          </button>
        </div>
      </div>
    </header>
  );
};
