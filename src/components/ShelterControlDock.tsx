import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Film,
  Layers,
  Pause,
  Play,
  RotateCw,
  Ruler,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SHELTER_CHAPTERS } from '../data/shelterData';
import type { OrbitalFinish } from '../three/shelterBuilders';

interface ShelterControlDockProps {
  activeChapterIndex: number;
  isAutoScrolling: boolean;
  forceScatter: boolean;
  cutawayMode: boolean;
  scaleLineupMode: boolean;
  soundEnabled: boolean;
  cinemaMode: boolean;
  orbitalFinish: OrbitalFinish;
  orbitalSpin: boolean;
  onToggleAutoScroll: () => void;
  onToggleScatter: () => void;
  onToggleCutaway: () => void;
  onToggleScaleLineup: () => void;
  onToggleSound: () => void;
  onToggleCinema: () => void;
  onCaptureSnapshot: () => void;
  onChangeOrbitalFinish: (finish: OrbitalFinish) => void;
  onToggleOrbitalSpin: () => void;
  onSelectChapter: (index: number) => void;
}

export function ShelterControlDock({
  activeChapterIndex,
  isAutoScrolling,
  forceScatter,
  cutawayMode,
  scaleLineupMode,
  soundEnabled,
  cinemaMode,
  orbitalFinish,
  orbitalSpin,
  onToggleAutoScroll,
  onToggleScatter,
  onToggleCutaway,
  onToggleScaleLineup,
  onToggleSound,
  onToggleCinema,
  onCaptureSnapshot,
  onChangeOrbitalFinish,
  onToggleOrbitalSpin,
  onSelectChapter,
}: ShelterControlDockProps) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H' || e.key === 'р' || e.key === 'Р') {
        setCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (cinemaMode) {
    return null;
  }

  const isOrbitalEra = activeChapterIndex === SHELTER_CHAPTERS.length - 1;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center w-[min(1380px,97vw)] pointer-events-none">
      {/* Contextual 2150 Orbital Module Configurator */}
      {!collapsed && !scaleLineupMode && isOrbitalEra && (
        <div className="pointer-events-auto mb-1.5 bg-[#101317]/95 border border-[#A78BFA]/40 rounded-lg px-3 py-1.5 flex flex-wrap items-center gap-2 text-[11px] shadow-xl">
          <span className="text-[#A78BFA] font-semibold tracking-wide mr-1">
            Модуль 2150:
          </span>
          {(
            [
              { id: 'titanium', label: 'Титан' },
              { id: 'gold', label: 'Золото' },
              { id: 'carbon', label: 'Карбон' },
            ] as { id: OrbitalFinish; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeOrbitalFinish(opt.id)}
              className={`px-2.5 py-1 rounded border transition-colors ${
                orbitalFinish === opt.id
                  ? 'bg-[#A78BFA] text-[#0B0D0E] border-[#A78BFA] font-semibold'
                  : 'border-white/15 text-[#F4F1EA]/80 hover:bg-white/10'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onToggleOrbitalSpin}
            aria-pressed={orbitalSpin}
            className={`ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded border transition-colors ${
              orbitalSpin
                ? 'border-[#A78BFA]/60 text-[#E9D5FF] bg-[#A78BFA]/15'
                : 'border-white/15 text-[#F4F1EA]/65 hover:bg-white/10'
            }`}
          >
            <RotateCw className="w-3 h-3" aria-hidden="true" />
            <span>{orbitalSpin ? 'Вращение: Вкл' : 'Пауза колец'}</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-0.5 text-[11px] font-medium text-[#F4F1EA]/80 bg-[#101317]/95 border border-white/15 border-b-0 rounded-t-md hover:text-[#F4F1EA] transition-colors"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Показать панель</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Скрыть панель [H]</span>
          </>
        )}
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full bg-[#101317]/95 border border-white/15 rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2 flex flex-wrap items-center justify-between gap-2 shadow-xl">
          {/* 11 Era Jump Controls */}
          <div
            role="navigation"
            aria-label="Переход между эпохами"
            className="hidden xl:flex items-center gap-0.5"
          >
            {SHELTER_CHAPTERS.map((chapter, idx) => {
              const active = idx === activeChapterIndex;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => onSelectChapter(idx)}
                  className={`px-1.5 py-1.5 text-[10.5px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                    active
                      ? 'bg-[#D4A359] text-[#0B0D0E] font-semibold'
                      : 'text-[#F4F1EA]/70 hover:text-[#F4F1EA] hover:bg-white/10'
                  }`}
                >
                  {chapter.roman} · {chapter.eraShort}
                </button>
              );
            })}
          </div>

          {/* Compact active era indicator on smaller viewports */}
          <div className="xl:hidden flex items-center gap-2 text-xs text-[#F4F1EA]">
            <span className="font-mono text-[#D4A359]">
              {SHELTER_CHAPTERS[activeChapterIndex].roman} / XI
            </span>
            <span className="font-semibold">
              {SHELTER_CHAPTERS[activeChapterIndex].eraShort}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={onToggleScaleLineup}
              aria-pressed={scaleLineupMode}
              title="Сравнить все 11 эпох рядом на одной панораме [S]"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                scaleLineupMode
                  ? 'bg-[#D4A359]/20 border-[#D4A359] text-[#FCD34D]'
                  : 'bg-transparent border-white/15 text-[#F4F1EA]/85 hover:bg-white/10'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Масштаб</span>
            </button>

            <button
              type="button"
              onClick={onToggleCutaway}
              aria-pressed={cutawayMode}
              title="Разрез и рентген-чертёж [X]"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                cutawayMode
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#7DD3FC]'
                  : 'bg-transparent border-white/15 text-[#F4F1EA]/85 hover:bg-white/10'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Разрез</span>
            </button>

            <button
              type="button"
              onClick={onToggleScatter}
              aria-pressed={forceScatter}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                forceScatter
                  ? 'bg-white/15 border-[#D4A359] text-[#FCD34D]'
                  : 'bg-transparent border-white/15 text-[#F4F1EA]/85 hover:bg-white/10'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {forceScatter ? 'Собрать' : 'Детали'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              title="Процедурный звук эпохи [M]"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                soundEnabled
                  ? 'bg-[#D4A359]/20 border-[#D4A359] text-[#FCD34D]'
                  : 'bg-transparent border-white/15 text-[#F4F1EA]/85 hover:bg-white/10'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden md:inline">Звук</span>
            </button>

            <button
              type="button"
              onClick={onToggleCinema}
              aria-pressed={cinemaMode}
              title="Кинорежим 21:9 без интерфейса [C]"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/15 text-[#F4F1EA]/85 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 min-h-[32px]"
            >
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Кино 21:9</span>
            </button>

            <button
              type="button"
              onClick={onCaptureSnapshot}
              title="Сохранить снимок PNG"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/15 text-[#F4F1EA]/85 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 min-h-[32px]"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">PNG</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoScroll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#D4A359] text-[#0B0D0E] hover:bg-[#E2B46E] transition-colors whitespace-nowrap shrink-0 min-h-[32px]"
            >
              {isAutoScrolling ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Автопросмотр</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
