import { useState, type MutableRefObject } from 'react';
import { Focus, X } from 'lucide-react';
import type { ShelterAnnotation } from '../data/shelterData';

interface AnnotationOverlayProps {
  annotations: ShelterAnnotation[];
  accentHex: string;
  inspectedId: string | null;
  onToggleInspect: (id: string | null) => void;
  slotRefs: MutableRefObject<(HTMLDivElement | null)[]>;
}

export function AnnotationOverlay({
  annotations,
  accentHex,
  inspectedId,
  onToggleInspect,
  slotRefs,
}: AnnotationOverlayProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div
      aria-label="Инженерные выноски макета"
      className="fixed inset-0 z-20 pointer-events-none overflow-hidden hidden sm:block"
    >
      {annotations.map((ann, idx) => {
        const isInspected = inspectedId === ann.id;
        const isHovered = hoveredId === ann.id || isInspected;
        const activeTarget = inspectedId ?? hoveredId;
        const dimmed = activeTarget !== null && activeTarget !== ann.id;

        return (
          <div
            key={ann.id}
            ref={(el) => {
              slotRefs.current[idx] = el;
            }}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute will-change-transform transition-opacity duration-200"
          >
            <div
              onMouseEnter={() => setHoveredId(ann.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onToggleInspect(isInspected ? null : ann.id)}
              className={`relative -translate-x-2 -translate-y-2 flex items-start gap-2 cursor-pointer transition-opacity duration-200 ${
                dimmed ? 'opacity-40' : 'opacity-100'
              }`}
            >
              {/* Crisp static architectural drafting reticle */}
              <span
                className={`relative mt-1 w-4 h-4 rounded-full border bg-[#0B0D0E]/95 flex items-center justify-center shrink-0 transition-transform duration-200 ${
                  isInspected ? 'scale-115' : ''
                }`}
                style={{ borderColor: accentHex }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: accentHex }}
                />
                <span
                  aria-hidden="true"
                  className="absolute -top-1 w-px h-1 bg-white/40"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 w-px h-1 bg-white/40"
                />
              </span>

              {/* Leader line + interactive inspect card */}
              <div className="flex items-start">
                <span
                  aria-hidden="true"
                  className="mt-2.5 w-5 h-px shrink-0"
                  style={{ backgroundColor: `${accentHex}88` }}
                />
                <div
                  className={`bg-[#0B0E13]/95 border rounded-md px-2.5 py-1.5 max-w-[250px] shadow-xl transition-colors ${
                    isInspected ? 'border-[#D4A359]' : 'border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#F4F1EA] leading-tight whitespace-nowrap">
                      {ann.label}
                    </span>
                    {isInspected ? (
                      <X className="w-3 h-3 text-[#D4A359] shrink-0" aria-hidden="true" />
                    ) : (
                      <Focus
                        className="w-3 h-3 text-[#F4F1EA]/45 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  {isHovered && (
                    <p className="mt-1 text-[11px] text-[#F4F1EA]/80 leading-snug">
                      {ann.detail}
                    </p>
                  )}
                  {isInspected && (
                    <p className="mt-1 text-[10px] font-mono text-[#D4A359]">
                      Режим осмотра · Клик или Esc для выхода
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
