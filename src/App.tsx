import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, Camera, Hammer, Quote, X } from 'lucide-react';
import { SHELTER_CHAPTERS, type EnvironmentMood } from './data/shelterData';
import {
  ShelterSceneCanvas,
  type ShelterSceneHandle,
} from './components/ShelterSceneCanvas';
import { ShelterTopBar } from './components/ShelterTopBar';
import { ShelterControlDock } from './components/ShelterControlDock';
import { TimelineMinimap } from './components/TimelineMinimap';
import { AnnotationOverlay } from './components/AnnotationOverlay';
import {
  ProceduralAudioEngine,
  type SnapMaterialCategory,
} from './audio/proceduralAudio';
import type { OrbitalFinish } from './three/shelterBuilders';

export default function App() {
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const titleRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const sceneRef = useRef<ShelterSceneHandle>(null);
  const annotationSlotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const audioRef = useRef<ProceduralAudioEngine | null>(null);
  const scrollProgressRef = useRef(0);
  const topProgressBarRef = useRef<HTMLDivElement>(null);
  const minimapPlayheadRef = useRef<HTMLDivElement>(null);

  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [forceScatter, setForceScatter] = useState(false);
  const [cutawayMode, setCutawayMode] = useState(false);
  const [scaleLineupMode, setScaleLineupMode] = useState(false);
  const [inspectedAnnotationId, setInspectedAnnotationId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [orbitalFinish, setOrbitalFinish] = useState<OrbitalFinish>('titanium');
  const [orbitalSpin, setOrbitalSpin] = useState(true);
  const [namedPart, setNamedPart] = useState<{
    name: string;
    step: number;
    total: number;
    key: number;
  } | null>(null);

  useEffect(() => {
    const engine = new ProceduralAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Clear inspected node when switching chapters or entering scale lineup
  useEffect(() => {
    setInspectedAnnotationId(null);
  }, [activeChapterIndex, scaleLineupMode]);

  // Keyboard shortcuts: X (Cutaway), S (Scale Lineup), M (Sound), C (Cinema), Esc (Reset focus / Cinema / Lineup)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'x' || k === 'ч') {
        setCutawayMode((prev) => !prev);
      } else if (k === 's' || k === 'ы') {
        setScaleLineupMode((prev) => !prev);
      } else if (k === 'm' || k === 'ь') {
        setSoundEnabled((prev) => !prev);
      } else if (k === 'c' || k === 'с') {
        setCinemaMode((prev) => !prev);
      } else if (k === 'escape') {
        setCinemaMode(false);
        setInspectedAnnotationId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Zero-re-render scroll listener with kinetic scroll-velocity typography
  useEffect(() => {
    let lastY = window.scrollY;
    let kineticTimer = 0;

    const resetKinetic = () => {
      titleRefs.current.forEach((h) => {
        if (h) {
          h.style.transform = 'skewY(0deg)';
          h.style.letterSpacing = '0em';
        }
      });
    };

    const updateScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const currentY = window.scrollY;
      const deltaY = currentY - lastY;
      lastY = currentY;

      const ratio = Math.max(0, Math.min(1, currentY / maxScroll));
      scrollProgressRef.current = ratio;

      if (topProgressBarRef.current) {
        topProgressBarRef.current.style.transform = `scaleX(${Math.max(0.01, ratio)})`;
      }
      if (minimapPlayheadRef.current) {
        minimapPlayheadRef.current.style.transform = `scaleY(${Math.max(0.02, ratio)})`;
      }

      const nextChapter = Math.min(
        SHELTER_CHAPTERS.length - 1,
        Math.floor(Math.min(0.9999, ratio) * SHELTER_CHAPTERS.length)
      );
      setActiveChapterIndex((prev) => (prev === nextChapter ? prev : nextChapter));

      // Apply subtle kinetic velocity skew & tracking to active display headline
      const activeHeading = titleRefs.current[nextChapter];
      if (activeHeading && Math.abs(deltaY) > 1) {
        const clampedSkew = Math.max(-2.2, Math.min(2.2, deltaY * 0.032));
        const track = Math.min(0.045, Math.abs(deltaY) * 0.0005);
        activeHeading.style.transform = `skewY(${clampedSkew.toFixed(2)}deg)`;
        activeHeading.style.letterSpacing = `${track.toFixed(4)}em`;
        window.clearTimeout(kineticTimer);
        kineticTimer = window.setTimeout(resetKinetic, 110);
      }
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.clearTimeout(kineticTimer);
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  // Autoplay documentary scroll tour
  useEffect(() => {
    if (!isAutoScrolling) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (window.scrollY >= maxScroll - 4) {
        setIsAutoScrolling(false);
        return;
      }

      window.scrollBy({ top: dt * 155, behavior: 'auto' });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const stopManual = () => setIsAutoScrolling(false);
    window.addEventListener('wheel', stopManual, { passive: true });
    window.addEventListener('touchstart', stopManual, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', stopManual);
      window.removeEventListener('touchstart', stopManual);
    };
  }, [isAutoScrolling]);

  const activeChapter = SHELTER_CHAPTERS[activeChapterIndex];

  const handleJumpToChapter = useCallback((idx: number) => {
    setIsAutoScrolling(false);
    setForceScatter(false);
    setInspectedAnnotationId(null);
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const sliceCenter = (idx + 0.62) / SHELTER_CHAPTERS.length;
    window.scrollTo({
      top: Math.round(sliceCenter * maxScroll),
      behavior: 'smooth',
    });
  }, []);

  const handlePartSnap = useCallback((cat: SnapMaterialCategory) => {
    audioRef.current?.playPartSnap(cat);
  }, []);

  const handleNamedPartSnap = useCallback(
    (name: string, step: number, total: number) => {
      setNamedPart((prev) => ({ name, step, total, key: (prev?.key ?? 0) + 1 }));
    },
    []
  );

  // Auto-hide the assembly-step card a few seconds after the last snap
  useEffect(() => {
    if (!namedPart) return;
    const t = window.setTimeout(() => setNamedPart(null), 4200);
    return () => window.clearTimeout(t);
  }, [namedPart]);

  const handleAudioMoodTick = useCallback((mood: EnvironmentMood, elapsed: number) => {
    audioRef.current?.setMood(mood, elapsed);
  }, []);

  const handleCaptureSnapshot = useCallback(() => {
    sceneRef.current?.captureSnapshot(
      scaleLineupMode ? 'scale-evolution' : activeChapter.id
    );
  }, [activeChapter.id, scaleLineupMode]);

  return (
    <div className="relative min-h-screen bg-[#0B0D0E] text-[#F4F1EA]">
      {/* Fixed Full-Viewport 3D Documentary Stage */}
      <ShelterSceneCanvas
        ref={sceneRef}
        scrollProgressRef={scrollProgressRef}
        forceScatter={forceScatter}
        cutawayMode={cutawayMode}
        cinemaMode={cinemaMode}
        scaleLineupMode={scaleLineupMode}
        inspectedAnnotationId={inspectedAnnotationId}
        orbitalFinish={orbitalFinish}
        orbitalSpin={orbitalSpin}
        annotationSlotRefs={annotationSlotRefs}
        onPartSnap={handlePartSnap}
        onNamedPartSnap={handleNamedPartSnap}
        onAudioMoodTick={handleAudioMoodTick}
      />

      {/* 3D-to-2D Projected Engineering Callout Annotations (Click to inspect!) */}
      {!cinemaMode && !scaleLineupMode && (
        <AnnotationOverlay
          annotations={activeChapter.annotations}
          accentHex={activeChapter.accentHex}
          inspectedId={inspectedAnnotationId}
          onToggleInspect={setInspectedAnnotationId}
          slotRefs={annotationSlotRefs}
        />
      )}

      {/* Zero-cost CSS radial cinema vignette (replaces fullscreen GPU shader pass) */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-10 pointer-events-none transition-opacity duration-500 ${
          cinemaMode ? 'opacity-95' : 'opacity-55'
        }`}
        style={{
          background:
            'radial-gradient(circle at 58% 48%, rgba(9,11,14,0) 42%, rgba(9,11,14,0.72) 100%)',
        }}
      />

      {/* Left-edge measured contrast scrim (hidden during Scale Lineup & Cinema Mode) */}
      {!cinemaMode && !scaleLineupMode && (
        <div
          aria-hidden="true"
          className="fixed inset-y-0 left-0 w-full md:w-[54%] lg:w-[46%] z-10 pointer-events-none bg-gradient-to-r from-[#090B0E]/92 via-[#090B0E]/68 to-transparent"
        />
      )}

      {/* Live assembly-step card: names each part as it locks into the model */}
      {!cinemaMode && !scaleLineupMode && namedPart && (
        <div
          key={namedPart.key}
          className="fixed bottom-24 left-4 sm:left-8 z-30 pointer-events-none animate-[partsnap_0.45s_cubic-bezier(0.22,1,0.36,1)]"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#D4A359] text-[#0B0D0E] font-mono text-[10px] font-bold tracking-wider uppercase">
              <Hammer className="w-3 h-3" aria-hidden="true" />
              Деталь {namedPart.step} / {namedPart.total}
            </span>
          </div>
          <div className="bg-[#0E1115]/92 border border-[#D4A359]/40 rounded-lg px-4 py-2.5 shadow-xl">
            <p className="font-display font-semibold text-base text-[#F4F1EA] leading-tight">
              {namedPart.name}
            </p>
            <p className="text-[11px] text-[#F4F1EA]/65 mt-0.5">
              {activeChapter.title} · {activeChapter.yearLabel}
            </p>
          </div>
        </div>
      )}

      {/* Panoramic Scale Evolution Lineup Banner */}
      {!cinemaMode && scaleLineupMode && (
        <div className="fixed top-20 left-4 sm:left-8 z-30 max-w-md bg-[#0E1115]/92 border border-[#D4A359]/40 rounded-lg px-4 py-3 shadow-xl pointer-events-auto">
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#D4A359] font-semibold">
              Панорама масштаба · 11 эпох
            </span>
            <button
              type="button"
              onClick={() => setScaleLineupMode(false)}
              className="text-xs text-[#F4F1EA]/75 hover:text-[#F4F1EA] underline underline-offset-4"
            >
              Вернуться к сборке
            </button>
          </div>
          <p className="mt-1.5 text-xs text-[#F4F1EA]/85 leading-relaxed">
            Все одиннадцать сооружений от 4,2 м хижины палеолита и азиатской
            пагоды до виллы модернизма и орбитального тора стоят рядом на одной
            линии. Прокручивайте страницу вниз для панорамного пролёта камеры.
          </p>
        </div>
      )}

      {/* BBC 21:9 Cinema Mode Letterbox Matte & Minimal Controls */}
      {cinemaMode && (
        <>
          <div
            aria-hidden="true"
            className="fixed top-0 inset-x-0 h-[10vh] bg-black z-30 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="fixed bottom-0 inset-x-0 h-[10vh] bg-black z-30 pointer-events-none"
          />
          <div className="fixed bottom-4 right-6 z-40 flex items-center gap-2">
            <span className="hidden sm:inline font-mono text-xs text-[#F4F1EA]/75 mr-2">
              {activeChapter.roman} · {activeChapter.yearLabel}
            </span>
            <button
              type="button"
              onClick={handleCaptureSnapshot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#D4A359] text-[#0B0D0E] hover:bg-[#E2B46E] transition-colors"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Сохранить PNG</span>
            </button>
            <button
              type="button"
              onClick={() => setCinemaMode(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white/15 text-[#F4F1EA] hover:bg-white/25 transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Выйти [Esc]</span>
            </button>
          </div>
        </>
      )}

      {!cinemaMode && (
        <ShelterTopBar
          progressBarRef={topProgressBarRef}
          onJumpToChapter={handleJumpToChapter}
        />
      )}

      {!cinemaMode && (
        <TimelineMinimap
          playheadRef={minimapPlayheadRef}
          activeChapterIndex={activeChapterIndex}
          onSelectChapter={handleJumpToChapter}
        />
      )}

      {/* Continuous Scroll Documentary Track */}
      <main
        ref={scrollTrackRef}
        className={`relative z-20 pt-14 transition-opacity duration-300 ${
          cinemaMode || scaleLineupMode
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100'
        }`}
      >
        {SHELTER_CHAPTERS.map((chapter, idx) => {
          const isActive = idx === activeChapterIndex;
          return (
            <section
              key={chapter.id}
              id={`chapter-${idx}`}
              className="min-h-[195vh] max-w-[1400px] mx-auto px-4 sm:px-8 flex flex-col justify-center py-24 pointer-events-none"
            >
              <div
                className={`max-w-md pointer-events-auto transition-opacity duration-300 ${
                  isActive ? 'opacity-100' : 'opacity-45'
                }`}
              >
                {idx === 0 && (
                  <div className="mb-8 pb-6 border-b border-white/15">
                    <p className="text-xs text-[#D4A359] font-semibold tracking-[0.04em] mb-2">
                      Документальный интерактив · 11 эпох · 45 000 до н.э. — 2150 год
                    </p>
                    <p className="text-sm text-[#F4F1EA]/80 leading-relaxed">
                      Детали лежат на геологическом срезе рядом с масштабной
                      фигурой человека (1,75 м). Листайте вниз для сборки,
                      нажмите на любую выноску на макете для детального приближения
                      или откройте панораму масштаба [S].
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-xs text-[#F4F1EA]/65 mb-3">
                  <span
                    className="font-mono font-semibold"
                    style={{ color: chapter.accentHex }}
                  >
                    Глава {chapter.roman}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#F4F1EA]/90">
                    {chapter.yearLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{chapter.locationLabel}</span>
                </div>

                <h1
                  ref={(el) => {
                    titleRefs.current[idx] = el;
                  }}
                  className="font-display font-semibold text-3xl sm:text-4xl lg:text-[2.75rem] text-[#F4F1EA] leading-[1.08] [text-wrap:balance] mb-3 transition-[transform,letter-spacing] duration-150 ease-out will-change-transform"
                >
                  {chapter.title}
                </h1>

                <p className="text-sm sm:text-base font-medium text-[#D4A359] mb-4">
                  {chapter.subtitle}
                </p>

                <p className="text-sm sm:text-[15px] text-[#F4F1EA]/85 leading-[1.68] tracking-[0.01em] mb-6">
                  {chapter.narrative}
                </p>

                <p className="text-xs sm:text-sm text-[#F4F1EA]/70 leading-[1.55] pt-4 border-t border-white/15 mb-6">
                  {chapter.engineeringNote}
                </p>

                <div
                  className={`mb-6 pl-4 border-l-2 transition-colors duration-500 ${
                    isActive ? 'opacity-100' : 'opacity-40'
                  }`}
                  style={{ borderColor: chapter.accentHex }}
                >
                  <p className="text-[13px] sm:text-sm text-[#F4F1EA]/90 leading-[1.6] italic">
                    <Quote className="inline w-3.5 h-3.5 mr-1 -mt-0.5 opacity-60" aria-hidden="true" />
                    {chapter.eraVoice.text}
                  </p>
                  <p
                    className="mt-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider"
                    style={{ color: chapter.accentHex }}
                  >
                    {chapter.eraVoice.source}
                  </p>
                </div>

                <dl className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15">
                  {chapter.stats.map((stat) => (
                    <div key={stat.label}>
                      <dt className="text-[11px] text-[#F4F1EA]/55 mb-1">
                        {stat.label}
                      </dt>
                      <dd className="font-mono text-xs sm:text-sm font-medium text-[#F4F1EA] tabular-nums">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {idx === 0 && (
                  <div className="mt-8 flex items-center gap-2 text-xs text-[#F4F1EA]/60">
                    <ArrowDown className="w-3.5 h-3.5 text-[#D4A359]" aria-hidden="true" />
                    <span>Листайте вниз колёсиком мыши для сборки макета</span>
                  </div>
                )}
              </div>
            </section>
          );
        })}

        <footer className="relative z-20 max-w-[1400px] mx-auto px-4 sm:px-8 pb-28 pt-10 pointer-events-auto">
          <div className="max-w-md border-t border-white/15 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#F4F1EA]/55">
            <span>Хроника Укрытия · Интерактивный 3D-макет</span>
            <button
              type="button"
              onClick={() => handleJumpToChapter(0)}
              className="text-[#D4A359] hover:underline font-medium"
            >
              Вернуться к первому очагу
            </button>
          </div>
        </footer>
      </main>

      <ShelterControlDock
        activeChapterIndex={activeChapterIndex}
        isAutoScrolling={isAutoScrolling}
        forceScatter={forceScatter}
        cutawayMode={cutawayMode}
        scaleLineupMode={scaleLineupMode}
        soundEnabled={soundEnabled}
        cinemaMode={cinemaMode}
        orbitalFinish={orbitalFinish}
        orbitalSpin={orbitalSpin}
        onToggleAutoScroll={() => setIsAutoScrolling((prev) => !prev)}
        onToggleScatter={() => setForceScatter((prev) => !prev)}
        onToggleCutaway={() => setCutawayMode((prev) => !prev)}
        onToggleScaleLineup={() => setScaleLineupMode((prev) => !prev)}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        onToggleCinema={() => setCinemaMode((prev) => !prev)}
        onCaptureSnapshot={handleCaptureSnapshot}
        onChangeOrbitalFinish={setOrbitalFinish}
        onToggleOrbitalSpin={() => setOrbitalSpin((prev) => !prev)}
        onSelectChapter={handleJumpToChapter}
      />
    </div>
  );
}
