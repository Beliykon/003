# Project memory

## Product intent & audience

- Interactive 3D “Хроника Укрытия” (Chronicle of Shelter) — a scroll-driven WebGL museum exhibit of architecture across 11 eras: Paleolithic hut, Neolithic, East Asian pagoda (750), Ancient Greek portico, Viking longhouse, Gothic cathedral, pavilion 1889 (Paris), modernist villa (1932), skyscraper, Mars dome, orbital station.
- Audience expects high-end “modern museum” graphics; user repeatedly benchmarks against AAA games and rejects anything looking like “2002/2003 graphics”.
- User wants continuous self-directed improvement, deeper detail, and educational naming/story content per era.

## Brand personality & voice

- Cinematic, educational, celebratory of engineering across time; Russian-language UI with poetic era narration (“Голос эпохи”) written from the era's perspective.
- Assistant updates communicated as concrete feature lists; user is blunt and demands verification and iteration.

## Visual design & UX direction

- Procedural Three.js scenes on a stepped podium with engraved scale; per-era accent colors.
- Lighting: studio softboxes, selective GPU Bloom (fire, stained glass, beacons) — kept light to avoid FPS drops; matte balanced light to avoid “plastic gloss”; matte/low-gloss surfaces preferred.
- Materials: procedural micro-wear maps (moss, patina, wood/metal scuffs), relief stone, volumetric tiles, anisotropic aerospace alloys, carbon; normal maps and chamfered/faceted geometry required — no raw primitives, no overlapping/interpenetrating meshes (recurring bug).
- Environment: gradient sky dome with atmospheric horizon glow, water with caustics and fog, low shrubs, distant mountain ridges, multicolor star field, swaying trees, birds, clouds, flying air taxis; human figures as detailed articulated characters with props (scarf, satchel, surveyor tablet).
- Interactions: scroll-driven assembly (lift — hover over building — vertical landing trajectory), click on callouts to zoom camera to node (Esc/second click exits), [S] scale-compare panorama mode placing all structures in one row, laser scan wave on era switch, kinetic title tilt from scroll speed, sparks/dust at part snap.
- HUD: card on part snap showing “Деталь N / M · <name>” (each era has 5–6 real engineering part names); era stories + “Голос эпохи” quote with accent-colored line in text panel.
- Performance: hardware AA over heavy post-processing; 2048×2048 shadow maps with tight frustum; lightweight terrain geometry; user is sensitive to frame drops and overexposure of final scenes.

## Decisions, constraints & rationale

- Prioritize geometry correctness: repeatedly fixed interpenetrations (mammoth tusk arcs, Viking rafters, Gothic buttresses vs windows, Mars berm opening vs airlock, orbital rings vs spindle). Always verify part alignment/coaxiality after edits.
- Removed heavy bloom/shader passes to fix freezes; moved to direct hardware rendering.
- Assembly pacing deliberately slowed (flight window 0.34→0.44, full build by ~82% of chapter scroll) because user complained assembly was too fast.
- HUD via event-callback pattern (like `onPartSnap`) to avoid extra React re-renders; part-name events fired in animation loop at snap time.
- Replaced primitive cones/piramyds with organic multi-tier crowns and real pitched roofs; scale figure is a sculpted bronze silhouette / articulated model.
- Root vite-react framework; large single-canvas scene (~8.5k lines) with per-chapter data file (assemblySteps, eraVoice).

## Open questions & assumptions

- User still wants: more 3D detail, better rendering/graphics, livelier environment — treat as ongoing mandate each turn.
- Possible further eras (user asked to add 1–2, done once; may request more).
- Performance tuning (periodic stutters) was addressed but user may report regressions; keep an eye on post-processing cost.
- Assumed Russian UI is desired; keep bilingual-free, Russian-first copy.