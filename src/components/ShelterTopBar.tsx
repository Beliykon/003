import type { RefObject } from 'react';

interface ShelterTopBarProps {
  progressBarRef: RefObject<HTMLDivElement | null>;
  onJumpToChapter: (index: number) => void;
}

export function ShelterTopBar({
  progressBarRef,
  onJumpToChapter,
}: ShelterTopBarProps) {
  return (
    <header className="fixed top-0 inset-x-0 z-30 bg-[#0B0D0E]/90 border-b border-white/10">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <a
          href="#chapter-0"
          onClick={(e) => {
            e.preventDefault();
            onJumpToChapter(0);
          }}
          className="text-sm sm:text-base font-bold tracking-[0.14em] text-[#F4F1EA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A359]"
        >
          ХРОНИКА УКРЫТИЯ
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Главы хроники"
          className="hidden md:flex items-center gap-8 text-xs font-medium text-[#F4F1EA]/70"
        >
          <button
            type="button"
            onClick={() => onJumpToChapter(0)}
            className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            I · 45 000 до н.э.
          </button>
          <button
            type="button"
            onClick={() => onJumpToChapter(3)}
            className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            IV · Пагода 750
          </button>
          <button
            type="button"
            onClick={() => onJumpToChapter(7)}
            className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            VIII · Модерн 1932
          </button>
          <button
            type="button"
            onClick={() => onJumpToChapter(10)}
            className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            XI · Орбита 2150
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onJumpToChapter(0)}
            className="px-4 py-2 text-xs font-semibold text-[#0B0D0E] bg-[#D4A359] rounded-md hover:bg-[#E2B46E] transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            К началу пути
          </button>
        </div>
      </div>

      {/* Hair-thin scroll progress bar driven directly via GPU scaleX */}
      <div className="h-[2px] w-full bg-white/5 overflow-hidden">
        <div
          ref={progressBarRef}
          className="h-full w-full bg-[#D4A359] origin-left will-change-transform"
          style={{ transform: 'scaleX(0.01)' }}
        />
      </div>
    </header>
  );
}
