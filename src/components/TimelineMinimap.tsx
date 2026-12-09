import type { RefObject } from 'react';
import { SHELTER_CHAPTERS } from '../data/shelterData';

interface TimelineMinimapProps {
  playheadRef: RefObject<HTMLDivElement | null>;
  activeChapterIndex: number;
  onSelectChapter: (index: number) => void;
}

const SHORT_YEARS = [
  '−45k',
  '−6000',
  '−450',
  '750',
  '1050',
  'XIII в.',
  '1889',
  '1932',
  '2026',
  '2060',
  '2150',
];

export function TimelineMinimap({
  playheadRef,
  activeChapterIndex,
  onSelectChapter,
}: TimelineMinimapProps) {
  return (
    <aside
      aria-label="Шкала времени"
      className="hidden md:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end pointer-events-none select-none"
    >
      <div className="relative flex flex-col items-end gap-3.5 py-2 pointer-events-auto">
        {/* Vertical hairline track */}
        <div
          aria-hidden="true"
          className="absolute right-[5px] top-3 bottom-3 w-px bg-white/15"
        />
        {/* Live scroll playhead bar driven directly via GPU scaleY */}
        <div
          ref={playheadRef}
          aria-hidden="true"
          className="absolute right-[5px] top-3 w-px bg-[#D4A359] origin-top will-change-transform"
          style={{
            height: 'calc(100% - 24px)',
            transform: 'scaleY(0.02)',
          }}
        />

        {SHELTER_CHAPTERS.map((chapter, idx) => {
          const isActive = idx === activeChapterIndex;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onSelectChapter(idx)}
              className="group relative flex items-center gap-2.5 pr-0.5 text-right focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A359]"
              aria-current={isActive ? 'step' : undefined}
              title={`${chapter.roman} · ${chapter.yearLabel} — ${chapter.eraShort}`}
            >
              <span
                className={`font-mono text-[10px] tracking-wider tabular-nums transition-opacity duration-200 ${
                  isActive
                    ? 'text-[#D4A359] font-semibold opacity-100'
                    : 'text-[#F4F1EA]/55 opacity-0 group-hover:opacity-100'
                }`}
              >
                {SHORT_YEARS[idx]}
              </span>
              <span
                className={`relative z-10 block rounded-full transition-all duration-200 ${
                  isActive
                    ? 'w-[11px] h-[11px] bg-[#D4A359] ring-2 ring-[#0B0D0E]'
                    : 'w-[7px] h-[7px] mr-[2px] bg-[#1D222B] border border-white/35 group-hover:border-[#D4A359] group-hover:bg-[#D4A359]/40'
                }`}
              />
            </button>
          );
        })}
      </div>
    </aside>
  );
}
