import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SHELTER_CHAPTERS, type EnvironmentMood } from '../data/shelterData';
import { createProceduralTextures } from '../three/proceduralTextures';
import { createEnvironmentSystem } from '../three/environmentProps';
import {
  buildAllShelterEpochs,
  type OrbitalFinish,
  type ShelterCollection,
  type SnapMaterialCategory,
} from '../three/shelterBuilders';

export interface ShelterSceneHandle {
  captureSnapshot: (eraId: string) => void;
}

interface ShelterSceneCanvasProps {
  /** Ref tracking normalized page scroll [0..1] with zero React re-renders */
  scrollProgressRef: MutableRefObject<number>;
  /** When true, scatters current epoch parts back onto the plinth for inspection */
  forceScatter: boolean;
  /** When true, reveals interior structural cores by turning exterior shells into blueprint wireframes */
  cutawayMode: boolean;
  /** When true, activates 21:9 BBC cinema framing vignette */
  cinemaMode: boolean;
  /** When true, places all 11 assembled monuments side-by-side along a panoramic scale gallery */
  scaleLineupMode: boolean;
  /** Selected callout ID for click-to-inspect detail camera focus */
  inspectedAnnotationId: string | null;
  /** Era XI orbital hull finish */
  orbitalFinish: OrbitalFinish;
  /** Era XI orbital counter-rotation toggle */
  orbitalSpin: boolean;
  /** Imperative DOM refs for 60fps 3D-to-2D projected callout pins */
  annotationSlotRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  /** Fires when a part locks into assembled position */
  onPartSnap?: (category: SnapMaterialCategory) => void;
  /** Fires with the human-readable name of the part that just locked into place */
  onNamedPartSnap?: (partName: string, stepIndex: number, stepTotal: number) => void;
  /** Fires on active mood/time tick for procedural audio bed */
  onAudioMoodTick?: (mood: EnvironmentMood, elapsed: number) => void;
}

const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3(-1.15, 0.78, 0);
const _skyColorTarget = new THREE.Color();
const _fogColorTarget = new THREE.Color();
const _keyColorTarget = new THREE.Color();
const _sunPosTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();

const MAX_GUIDE_SEGMENTS = 32;

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeOutQuint = (x: number) => 1 - Math.pow(1 - clamp(x), 5);

export const ShelterSceneCanvas = forwardRef<ShelterSceneHandle, ShelterSceneCanvasProps>(
  function ShelterSceneCanvas(
    {
      scrollProgressRef,
      forceScatter,
      cutawayMode,
      cinemaMode,
      scaleLineupMode,
      inspectedAnnotationId,
      orbitalFinish,
      orbitalSpin,
      annotationSlotRefs,
      onPartSnap,
      onNamedPartSnap,
      onAudioMoodTick,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement>(null);
    const scatterRef = useRef(forceScatter);
    const cutawayRef = useRef(cutawayMode);
    const cinemaRef = useRef(cinemaMode);
    const lineupRef = useRef(scaleLineupMode);
    const inspectIdRef = useRef(inspectedAnnotationId);
    const onPartSnapRef = useRef(onPartSnap);
    const onNamedPartSnapRef = useRef(onNamedPartSnap);
    const onAudioMoodRef = useRef(onAudioMoodTick);

    const shelterCollectionRef = useRef<ShelterCollection | null>(null);
    const snapshotTriggerRef = useRef<((eraId: string) => void) | null>(null);

    const [webglUnavailable, setWebglUnavailable] = useState(false);

    scatterRef.current = forceScatter;
    cutawayRef.current = cutawayMode;
    cinemaRef.current = cinemaMode;
    lineupRef.current = scaleLineupMode;
    inspectIdRef.current = inspectedAnnotationId;
    onPartSnapRef.current = onPartSnap;
    onNamedPartSnapRef.current = onNamedPartSnap;
    onAudioMoodRef.current = onAudioMoodTick;

    useImperativeHandle(
      ref,
      () => ({
        captureSnapshot: (eraId: string) => {
          snapshotTriggerRef.current?.(eraId);
        },
      }),
      []
    );

    // Sync Cutaway / X-Ray state immediately onto meshes
    useEffect(() => {
      shelterCollectionRef.current?.setCutaway(cutawayMode);
    }, [cutawayMode]);

    // Sync Era IX Orbital Configurator state
    useEffect(() => {
      shelterCollectionRef.current?.setOrbitalConfig(orbitalFinish, orbitalSpin);
    }, [orbitalFinish, orbitalSpin]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      // 1. Software WebGL probe
      let isSoftwareGl = false;
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) {
          isSoftwareGl = true;
        } else {
          const ext = probe.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
          const gpu = String(probe.getParameter(param));
          probe.getExtension('WEBGL_lose_context')?.loseContext();
          isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        }
      } catch {
        isSoftwareGl = true;
      }

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglUnavailable(true);
        return;
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.98;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.appendChild(renderer.domElement);

      const onContextLost = (e: Event) => {
        e.preventDefault();
      };
      const onContextRestored = () => {};
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      // 2. Scene, Camera, Fog & RoomEnvironment Reflections
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(SHELTER_CHAPTERS[0].skyTopHex);
      scene.fog = new THREE.FogExp2(SHELTER_CHAPTERS[0].fogHex, 0.036);

      const camera = new THREE.PerspectiveCamera(
        38,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.1,
        100
      );
      camera.position.set(...SHELTER_CHAPTERS[0].cameraPos);
      camera.lookAt(_camLookCurrent);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      // PNG Snapshot Export (direct crisp hardware MSAA render)
      snapshotTriggerRef.current = (eraId: string) => {
        try {
          renderer.render(scene, camera);
          const dataUrl = renderer.domElement.toDataURL('image/png');
          const link = document.createElement('a');
          link.download = `khronika-ukrytiya-${eraId}.png`;
          link.href = dataUrl;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } catch {
          // Ignore snapshot capture error
        }
      };

      // 4. Procedural PBR Textures, Sculpted Surroundings & Museum Plinth
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const textures = createProceduralTextures(maxAniso);

      const envSystem = createEnvironmentSystem(textures, isSoftwareGl);
      scene.add(envSystem.root);

      // Circular Museum Geological Cutaway Plinth (top drafting face + stratified earth rim)
      const plinthGeo = new THREE.CylinderGeometry(5.1, 5.45, 0.56, 64);
      const plinthMat = new THREE.MeshStandardMaterial({
        map: textures.plinthColor,
        normalMap: textures.plinthNormal,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.88,
        metalness: 0.06,
        envMapIntensity: 0.35,
      });
      const plinthStrataMat = new THREE.MeshStandardMaterial({
        map: textures.plinthStrataColor,
        normalMap: textures.stoneNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.92,
        metalness: 0.03,
        envMapIntensity: 0.35,
      });
      const plinthMesh = new THREE.Mesh(plinthGeo, [
        plinthStrataMat,
        plinthMat,
        plinthMat,
      ]);
      plinthMesh.position.y = -0.28; // Top sits flush at y = 0.00, showing 0.56u geological slice
      plinthMesh.receiveShadow = true;
      scene.add(plinthMesh);

      // Extended Museum Catwalk Runway (visible only in Scale Evolution Lineup mode for 11 epochs)
      const runwayGeo = new THREE.BoxGeometry(46.0, 0.24, 5.6);
      const runwayMat = new THREE.MeshStandardMaterial({
        map: textures.plinthColor,
        roughness: 0.88,
        metalness: 0.06,
        envMapIntensity: 0.35,
      });
      const runwayMesh = new THREE.Mesh(runwayGeo, runwayMat);
      runwayMesh.position.set(0, -0.125, 0);
      runwayMesh.receiveShadow = true;
      runwayMesh.visible = false;
      scene.add(runwayMesh);

      // Luminous Blueprint Calibration Grid Plane (flashes during era transitions)
      const blueprintGeo = new THREE.CircleGeometry(5.05, 64);
      blueprintGeo.rotateX(-Math.PI * 0.5);
      const blueprintMat = new THREE.MeshBasicMaterial({
        map: textures.blueprintGrid,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const blueprintMesh = new THREE.Mesh(blueprintGeo, blueprintMat);
      blueprintMesh.position.y = 0.006;
      scene.add(blueprintMesh);

      const rimGeo = new THREE.TorusGeometry(5.12, 0.038, 12, 72);
      const rimMat = new THREE.MeshStandardMaterial({
        color: 0xd4a359,
        metalness: 0.84,
        roughness: 0.36,
        envMapIntensity: 0.65,
      });
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      rimMesh.rotation.x = Math.PI * 0.5;
      rimMesh.position.y = -0.008;
      scene.add(rimMesh);

      const outerStepGeo = new THREE.CylinderGeometry(5.58, 5.76, 0.24, 64);
      const outerStepMesh = new THREE.Mesh(outerStepGeo, plinthStrataMat);
      outerStepMesh.position.y = -0.44;
      outerStepMesh.receiveShadow = true;
      scene.add(outerStepMesh);

      const innerBrassGeo = new THREE.TorusGeometry(3.76, 0.012, 8, 72);
      const innerBrassMesh = new THREE.Mesh(innerBrassGeo, rimMat);
      innerBrassMesh.rotation.x = Math.PI * 0.5;
      innerBrassMesh.position.y = 0.003;
      scene.add(innerBrassMesh);

      const contactGeo = new THREE.PlaneGeometry(5.6, 5.6);
      const contactMat = new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const contactMesh = new THREE.Mesh(contactGeo, contactMat);
      contactMesh.rotation.x = -Math.PI * 0.5;
      contactMesh.position.y = 0.005;
      scene.add(contactMesh);

      // Subtle BBC Volumetric Overhead Beam Cone
      const beamGeo = new THREE.ConeGeometry(5.2, 11.5, 36, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffe4b5,
        transparent: true,
        opacity: 0.022,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.set(0.35, 5.6, 0);
      scene.add(beamMesh);

      // 4b. Sculpted Articulated 1.75m Architectural Maquette Human Figures
      const humanGeos: THREE.BufferGeometry[] = [];
      const humanMats: THREE.Material[] = [];
      const trackHGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        humanGeos.push(g);
        return g;
      };
      const trackHMat = <T extends THREE.Material>(m: T): T => {
        humanMats.push(m);
        return m;
      };

      const skinMat = trackHMat(
        new THREE.MeshStandardMaterial({ color: 0xdfb995, roughness: 0.68, envMapIntensity: 0.42 })
      );
      const surveyorCoatMat = trackHMat(
        new THREE.MeshStandardMaterial({ color: 0xc27c38, roughness: 0.78, envMapIntensity: 0.42 })
      );
      const visitorCoatMat = trackHMat(
        new THREE.MeshStandardMaterial({ color: 0x456b7a, roughness: 0.8, envMapIntensity: 0.42 })
      );
      const trouserMat = trackHMat(
        new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.86, envMapIntensity: 0.35 })
      );
      const bootMat = trackHMat(
        new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 0.72, envMapIntensity: 0.38 })
      );
      const humanCollarMat = trackHMat(
        new THREE.MeshStandardMaterial({
          color: 0x3a3228,
          metalness: 0.55,
          roughness: 0.48,
          envMapIntensity: 0.5,
        })
      );
      const staffBrassMat = trackHMat(
        new THREE.MeshStandardMaterial({
          color: 0xd4a359,
          metalness: 0.78,
          roughness: 0.36,
          envMapIntensity: 0.65,
        })
      );

      const humanBaseGeo = trackHGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.22, 0.0),
            new THREE.Vector2(0.21, 0.025),
            new THREE.Vector2(0.17, 0.045),
            new THREE.Vector2(0.0, 0.045),
          ],
          20
        )
      );
      const thighGeo = trackHGeo(new THREE.CapsuleGeometry(0.048, 0.24, 5, 8));
      const calfGeo = trackHGeo(new THREE.CapsuleGeometry(0.038, 0.24, 5, 8));
      const bootGeo = trackHGeo(new THREE.BoxGeometry(0.082, 0.055, 0.14));
      const jacketGeo = trackHGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.115, 0.02),
            new THREE.Vector2(0.098, 0.2),
            new THREE.Vector2(0.145, 0.42),
            new THREE.Vector2(0.12, 0.5),
            new THREE.Vector2(0.048, 0.53),
            new THREE.Vector2(0.0, 0.54),
          ],
          16
        )
      );
      jacketGeo.computeVertexNormals();
      const beltGeo = trackHGeo(new THREE.TorusGeometry(0.102, 0.018, 6, 16));
      beltGeo.rotateX(Math.PI * 0.5);
      const armSegGeo = trackHGeo(new THREE.CapsuleGeometry(0.033, 0.28, 4, 8));
      const handGeo = trackHGeo(new THREE.SphereGeometry(0.032, 8, 8));
      const humanHeadGeo = trackHGeo(new THREE.SphereGeometry(0.084, 14, 12));
      humanHeadGeo.scale(0.92, 1.12, 0.96);
      const hairCapGeo = trackHGeo(
        new THREE.SphereGeometry(0.088, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)
      );
      const hatBrimGeo = trackHGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.016, 14));
      const staffGeo = trackHGeo(new THREE.CylinderGeometry(0.014, 0.016, 1.56, 8));

      // Character-rich accessories: satchel, rolled scarf, surveyor clipboard
      const satchelGeo = trackHGeo(new RoundedBoxGeometry(0.13, 0.16, 0.06, 2, 0.024));
      const scarfGeo = trackHGeo(new THREE.TorusGeometry(0.092, 0.026, 8, 16));
      scarfGeo.rotateX(Math.PI * 0.5);
      const clipboardGeo = trackHGeo(new RoundedBoxGeometry(0.17, 0.12, 0.012, 1, 0.008));
      const strapGeo = trackHGeo(new THREE.TorusGeometry(0.128, 0.008, 6, 18));
      strapGeo.rotateX(Math.PI * 0.5);
      strapGeo.rotateZ(0.22);

      interface ArticulatedHuman {
        root: THREE.Group;
        legLPivot: THREE.Group;
        legRPivot: THREE.Group;
        armLPivot: THREE.Group;
        armRPivot: THREE.Group;
        headPivot: THREE.Group;
      }

      const createSculptedHuman = (role: 'surveyor' | 'visitor'): ArticulatedHuman => {
        const root = new THREE.Group();
        const coatMat = role === 'surveyor' ? surveyorCoatMat : visitorCoatMat;
      const scarfMat = role === 'surveyor' ? visitorCoatMat : surveyorCoatMat;

      // Warm knit scarf around the neck for both figures
      const scarf = new THREE.Mesh(scarfGeo, scarfMat);
      scarf.position.y = 1.19;

      // Cross-body leather satchel on the visitor, drafting clipboard on surveyor
      const satchel = new THREE.Mesh(satchelGeo, bootMat);
      satchel.position.set(-0.125, 0.72, -0.045);
      const satchelStrap = new THREE.Mesh(strapGeo, bootMat);
      satchelStrap.position.y = 0.88;
      satchelStrap.rotation.z = 0.28;

        if (role === 'surveyor') {
          const baseDisc = new THREE.Mesh(humanBaseGeo, humanCollarMat);
          root.add(baseDisc);
        }

        const buildLeg = (xOff: number) => {
          const hip = new THREE.Group();
          hip.position.set(xOff, 0.62, 0);
          const thigh = new THREE.Mesh(thighGeo, trouserMat);
          thigh.position.y = -0.15;
          const calf = new THREE.Mesh(calfGeo, trouserMat);
          calf.position.y = -0.42;
          const boot = new THREE.Mesh(bootGeo, bootMat);
          boot.position.set(0, -0.57, 0.03);
          hip.add(thigh, calf, boot);
          return hip;
        };
        const legLPivot = buildLeg(-0.062);
        const legRPivot = buildLeg(0.062);

        const torso = new THREE.Mesh(jacketGeo, coatMat);
        torso.position.y = 0.6;
        const belt = new THREE.Mesh(beltGeo, bootMat);
        belt.position.y = 0.78;

        const buildArm = (xOff: number) => {
          const shoulder = new THREE.Group();
          shoulder.position.set(xOff, 1.05, 0);
          const sleeve = new THREE.Mesh(armSegGeo, coatMat);
          sleeve.position.y = -0.17;
          const hand = new THREE.Mesh(handGeo, skinMat);
          hand.position.y = -0.35;
          shoulder.add(sleeve, hand);
          return shoulder;
        };
        const armLPivot = buildArm(-0.165);
        const armRPivot = buildArm(0.165);

        if (role === 'surveyor') {
          const staff = new THREE.Mesh(staffGeo, staffBrassMat);
          staff.position.set(0.02, -0.16, 0.1);
          staff.rotation.x = 0.14;
          armRPivot.add(staff);

          const clipboard = new THREE.Mesh(clipboardGeo, humanCollarMat);
          clipboard.position.set(0.02, -0.34, 0.09);
          clipboard.rotation.x = -0.55;
          armLPivot.add(clipboard);
          armLPivot.rotation.x = -0.42;
        } else {
          root.add(satchel, satchelStrap);
        }
        root.add(scarf);

        const headPivot = new THREE.Group();
        headPivot.position.set(0, 1.24, 0);
        const head = new THREE.Mesh(humanHeadGeo, skinMat);
        const hair = new THREE.Mesh(hairCapGeo, bootMat);
        hair.position.y = 0.012;
        headPivot.add(head, hair);
        if (role === 'surveyor') {
          const brim = new THREE.Mesh(hatBrimGeo, humanCollarMat);
          brim.position.y = 0.055;
          headPivot.add(brim);
        }

        root.add(legLPivot, legRPivot, torso, belt, armLPivot, armRPivot, headPivot);
        if (role === 'surveyor') {
          armLPivot.rotation.x = -0.42;
        }
        root.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
          }
        });
        return { root, legLPivot, legRPivot, armLPivot, armRPivot, headPivot };
      };

      const surveyorHuman = createSculptedHuman('surveyor');
      const humanGroup = surveyorHuman.root;
      humanGroup.position.set(-2.05, 0.0, 1.95);
      humanGroup.rotation.y = 0.62;
      scene.add(humanGroup);

      const visitorHuman = createSculptedHuman('visitor');
      const visitorGroup = visitorHuman.root;
      visitorGroup.position.set(4.35, 0.0, 0);
      scene.add(visitorGroup);

      // 4c. Luminous Assembly Guide Trajectories (LineSegments pool)
      const guidePosBuffer = new Float32Array(MAX_GUIDE_SEGMENTS * 2 * 3);
      const guideGeo = new THREE.BufferGeometry();
      const guidePosAttr = new THREE.BufferAttribute(guidePosBuffer, 3);
      guidePosAttr.setUsage(THREE.DynamicDrawUsage);
      guideGeo.setAttribute('position', guidePosAttr);
      const guideMat = new THREE.LineBasicMaterial({
        color: 0xe5c384,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      });
      const guideLines = new THREE.LineSegments(guideGeo, guideMat);
      guideLines.frustumCulled = false;
      scene.add(guideLines);

      // 4d. Snap Impulse Rings Pool (6 expanding golden ground rings when parts lock)
      const snapRingGeo = new THREE.RingGeometry(0.18, 0.25, 28);
      snapRingGeo.rotateX(-Math.PI * 0.5);
      const snapRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; age: number; active: boolean }[] = [];
      for (let i = 0; i < 6; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const mesh = new THREE.Mesh(snapRingGeo, mat);
        mesh.visible = false;
        scene.add(mesh);
        snapRings.push({ mesh, mat, age: 0, active: false });
      }
      let nextRingSlot = 0;
      const triggerSnapRing = (x: number, z: number) => {
        const ring = snapRings[nextRingSlot];
        nextRingSlot = (nextRingSlot + 1) % snapRings.length;
        ring.active = true;
        ring.age = 0;
        ring.mesh.position.set(x, 0.022, z);
        ring.mesh.scale.setScalar(0.35);
        ring.mesh.visible = true;
        ring.mat.opacity = 0.85;
      };

      // 4e. Laser Scan Transition Wave Ring + Era-Specific Snap Burst Sparks Pool (48 particles)
      const scanGeo = new THREE.TorusGeometry(2.55, 0.022, 10, 64);
      scanGeo.rotateX(Math.PI * 0.5);
      const scanMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const scanRingMesh = new THREE.Mesh(scanGeo, scanMat);
      scanRingMesh.visible = false;
      scene.add(scanRingMesh);

      const SPARK_COUNT = 48;
      const sparkPos = new Float32Array(SPARK_COUNT * 3);
      const sparkVel = new Float32Array(SPARK_COUNT * 3);
      const sparkAge = new Float32Array(SPARK_COUNT);
      for (let i = 0; i < SPARK_COUNT; i++) {
        sparkAge[i] = 99;
      }
      const sparkGeo = new THREE.BufferGeometry();
      const sparkPosAttr = new THREE.BufferAttribute(sparkPos, 3);
      sparkPosAttr.setUsage(THREE.DynamicDrawUsage);
      sparkGeo.setAttribute('position', sparkPosAttr);
      const sparkMat = new THREE.PointsMaterial({
        map: textures.dustParticle,
        color: 0xffd166,
        size: 0.14,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
      sparkPoints.frustumCulled = false;
      scene.add(sparkPoints);

      let nextSparkIdx = 0;
      const triggerSnapSparks = (
        x: number,
        y: number,
        z: number,
        category: SnapMaterialCategory
      ) => {
        if (category === 'glass' || category === 'metal') {
          sparkMat.color.setHex(0x93c5fd);
        } else {
          sparkMat.color.setHex(0xfbbf24);
        }
        for (let k = 0; k < 6; k++) {
          const i = nextSparkIdx;
          nextSparkIdx = (nextSparkIdx + 1) % SPARK_COUNT;
          const a = (k / 6) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 0.7 + Math.random() * 1.1;
          sparkPos[i * 3] = x;
          sparkPos[i * 3 + 1] = Math.max(0.06, y);
          sparkPos[i * 3 + 2] = z;
          sparkVel[i * 3] = Math.cos(a) * spd;
          sparkVel[i * 3 + 1] = 0.7 + Math.random() * 0.9;
          sparkVel[i * 3 + 2] = Math.sin(a) * spd;
          sparkAge[i] = 0;
        }
      };

      // 5. Crisp Three-Point Museum Studio Lighting Rig (60fps, Zero RectAreaLight Stalls)
      const hemiLight = new THREE.HemisphereLight(0xa3c8eb, 0x2b2019, 0.72);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(SHELTER_CHAPTERS[0].keyLightHex, 2.2);
      keyLight.position.set(6.5, 9.8, 5.6);
      keyLight.castShadow = !isSoftwareGl;
      const shadowRes = 1024;
      keyLight.shadow.mapSize.set(shadowRes, shadowRes);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      const d = 4.6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.018;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x8bb8ed, 1.05);
      rimLight.position.set(-6.5, 5.2, -5.8);
      scene.add(rimLight);

      const bounceFillLight = new THREE.DirectionalLight(0xffe4bc, 0.65);
      bounceFillLight.position.set(4.2, 3.8, 5.6);
      scene.add(bounceFillLight);

      // 6. Atmospheric Floating Dust Motes
      const moteCount = 110;
      const motePos = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        motePos[i * 3] = (((i * 73) % 100) / 100 - 0.5) * 12;
        motePos[i * 3 + 1] = (((i * 41) % 100) / 100) * 5.6 + 0.25;
        motePos[i * 3 + 2] = (((i * 97) % 100) / 100 - 0.5) * 10;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteMat = new THREE.PointsMaterial({
        map: textures.dustParticle,
        size: 0.1,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const motes = new THREE.Points(moteGeo, moteMat);
      scene.add(motes);

      // 7. Build All 9 Architectural Epochs & Pre-Warm Shaders (eliminates era-switch hitching)
      const shelterCollection = buildAllShelterEpochs(textures, isSoftwareGl);
      shelterCollectionRef.current = shelterCollection;
      shelterCollection.setCutaway(cutawayRef.current);
      shelterCollection.setOrbitalConfig(orbitalFinish, orbitalSpin);

      const prevPartProgress: number[][] = shelterCollection.epochs.map((ep) =>
        ep.parts.map(() => 0)
      );
      const lastAnnouncedStepRef: number[] = shelterCollection.epochs.map(() => -1);
      shelterCollection.epochs.forEach((epoch) => {
        epoch.group.visible = true;
        scene.add(epoch.group);
      });

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      shelterCollection.epochs.forEach((epoch, idx) => {
        epoch.group.visible = idx === 0;
      });

      // Locked documentary mouse parallax (±2.5 deg max, NO 360° orbit)
      const pointer = { x: 0, y: 0 };
      const handlePointerMove = (e: PointerEvent) => {
        pointer.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        pointer.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      };
      window.addEventListener('pointermove', handlePointerMove, { passive: true });

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth;
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      // 8. Animation Loop
      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;
      let smoothedScroll = scrollProgressRef.current;
      let prevRawScroll = scrollProgressRef.current;
      let scrollVelocity = 0;
      let smoothedAssembly = 0;
      let smoothedCutaway = cutawayRef.current ? 1 : 0;
      let smoothedHumanScale = SHELTER_CHAPTERS[0].humanScaleHeight;
      let lastActiveIdx = 0;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed) return;

        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = prefersReduced ? 0 : clock.getElapsedTime();

        const targetScroll = scrollProgressRef.current;
        const rawDelta = Math.abs(targetScroll - prevRawScroll) / Math.max(0.004, delta);
        prevRawScroll = targetScroll;
        scrollVelocity = THREE.MathUtils.damp(scrollVelocity, Math.min(1.4, rawDelta * 3.2), 6, delta);

        smoothedScroll = THREE.MathUtils.damp(smoothedScroll, targetScroll, 6.0, delta);
        smoothedCutaway = THREE.MathUtils.damp(
          smoothedCutaway,
          cutawayRef.current ? 1 : 0,
          7.0,
          delta
        );

        const isLineup = lineupRef.current;
        const numEpochs = SHELTER_CHAPTERS.length; // 9
        const scaled = clamp(smoothedScroll, 0, 0.9999) * numEpochs;
        const activeIdx = Math.min(numEpochs - 1, Math.floor(scaled));
        const localT = scaled - activeIdx;
        const chapterChanged = activeIdx !== lastActiveIdx;
        lastActiveIdx = activeIdx;

        let targetAssembly = 0;
        if (isLineup) {
          targetAssembly = 1;
        } else if (!scatterRef.current) {
          if (localT < 0.82) {
            targetAssembly = smoothstep(0.06, 0.82, localT);
          } else if (localT < 0.90) {
            targetAssembly = 1;
          } else {
            targetAssembly = activeIdx === numEpochs - 1 ? 1 : 1 - smoothstep(0.90, 0.99, localT);
          }
        }

        smoothedAssembly = THREE.MathUtils.damp(smoothedAssembly, targetAssembly, 5.2, delta);

        let guideSegCount = 0;
        const chapter = SHELTER_CHAPTERS[activeIdx];

        shelterCollection.epochs.forEach((epoch, idx) => {
          const isCurrent = isLineup || idx === activeIdx;
          epoch.group.visible = isCurrent;
          if (!isCurrent) return;

          if (isLineup) {
            // Position all 11 assembled eras side-by-side for scale comparison
            epoch.group.position.x = (idx - 5) * 4.0;
            epoch.group.position.z = 0;
            epoch.group.rotation.y = 0;
            epoch.group.scale.setScalar(1);

            epoch.parts.forEach((part) => {
              part.obj.position.copy(part.assembledPos);
              if (part.isExteriorShell && part.cutawayOffset && smoothedCutaway > 0.005) {
                part.obj.position.x += part.cutawayOffset.x * smoothedCutaway;
                part.obj.position.y += part.cutawayOffset.y * smoothedCutaway;
                part.obj.position.z += part.cutawayOffset.z * smoothedCutaway;
              }
              part.obj.rotation.copy(part.assembledRot);
            });
            epoch.group.updateMatrixWorld();
            epoch.updateAnimation(elapsed, 1);
            return;
          }

          epoch.group.position.set(0, 0, 0);
          epoch.group.rotation.y = Math.sin(elapsed * 0.22) * 0.06;
          const eraEntry = activeIdx === 0 ? 1 : 0.94 + 0.06 * easeOutQuint(localT / 0.09);
          epoch.group.scale.setScalar(eraEntry);

          epoch.parts.forEach((part, pIdx) => {
            const stageWindow = 0.44;
            const startT = Math.min(0.66, part.delay * 0.88);
            const partT = clamp((smoothedAssembly - startT) / stageWindow, 0, 1);

            // Detect snap lock-in event
            const prevT = prevPartProgress[idx][pIdx];
            if (!chapterChanged && prevT <= 0.96 && partT > 0.96 && !scatterRef.current) {
              const cat = part.materialCategory ?? 'stone';
              triggerSnapRing(part.assembledPos.x, part.assembledPos.z);
              triggerSnapSparks(
                part.assembledPos.x,
                part.assembledPos.y,
                part.assembledPos.z,
                cat
              );
              onPartSnapRef.current?.(cat);
              const stepNames = chapter.assemblySteps;
              if (stepNames.length > 0) {
                // Map part order (by delay) to the era's named assembly steps
                const stepIdx = Math.min(
                  stepNames.length - 1,
                  Math.floor((pIdx / epoch.parts.length) * stepNames.length)
                );
                if (stepIdx !== lastAnnouncedStepRef.current[activeIdx]) {
                  lastAnnouncedStepRef.current[activeIdx] = stepIdx;
                  onNamedPartSnapRef.current?.(stepNames[stepIdx], stepIdx + 1, stepNames.length);
                }
              }
            }
            prevPartProgress[idx][pIdx] = partT;

            // Non-clipping 3-phase Architectural Crane-Drop Kinematics:
            // 1. Lift vertically off table (0..0.36)
            // 2. Orient upright & glide horizontally strictly ABOVE walls/columns (0.18..0.68)
            // 3. Descend strictly vertically into architectural socket (0.68..1.0)
            const risePhase = smoothstep(0.0, 0.36, partT);
            const horizPhase = smoothstep(0.18, 0.68, partT);
            const settlePhase = smoothstep(0.68, 1.0, partT);
            const rotPhase = smoothstep(0.2, 0.82, partT);

            part.obj.position.x = THREE.MathUtils.lerp(
              part.scatteredPos.x,
              part.assembledPos.x,
              horizPhase
            );
            part.obj.position.z = THREE.MathUtils.lerp(
              part.scatteredPos.z,
              part.assembledPos.z,
              horizPhase
            );

            const clearY = Math.max(part.scatteredPos.y, part.assembledPos.y) + part.arcLift;
            if (partT <= 0.68) {
              part.obj.position.y = THREE.MathUtils.lerp(
                part.scatteredPos.y,
                clearY,
                risePhase
              );
            } else {
              part.obj.position.y = THREE.MathUtils.lerp(
                clearY,
                part.assembledPos.y,
                settlePhase
              );
            }

            // Subtle X-Ray cutaway outward lift on exterior shells
            if (part.isExteriorShell && part.cutawayOffset && smoothedCutaway > 0.005) {
              part.obj.position.x += part.cutawayOffset.x * smoothedCutaway * settlePhase;
              part.obj.position.y += part.cutawayOffset.y * smoothedCutaway * settlePhase;
              part.obj.position.z += part.cutawayOffset.z * smoothedCutaway * settlePhase;
            }

            part.obj.rotation.set(
              THREE.MathUtils.lerp(part.scatteredRot.x, part.assembledRot.x, rotPhase),
              THREE.MathUtils.lerp(part.scatteredRot.y, part.assembledRot.y, rotPhase),
              THREE.MathUtils.lerp(part.scatteredRot.z, part.assembledRot.z, rotPhase)
            );

            // Populate luminous trajectory line while part is in flight
            if (partT > 0.03 && partT < 0.96 && guideSegCount < MAX_GUIDE_SEGMENTS) {
              const base = guideSegCount * 6;
              guidePosBuffer[base] = part.scatteredPos.x;
              guidePosBuffer[base + 1] = part.scatteredPos.y + 0.08;
              guidePosBuffer[base + 2] = part.scatteredPos.z;
              guidePosBuffer[base + 3] = part.assembledPos.x;
              guidePosBuffer[base + 4] = part.assembledPos.y + 0.05;
              guidePosBuffer[base + 5] = part.assembledPos.z;
              guideSegCount++;
            }
          });

          epoch.group.updateMatrixWorld();
          epoch.updateAnimation(elapsed, smoothedAssembly);
        });

        guideGeo.setDrawRange(0, guideSegCount * 2);
        if (guideSegCount > 0) {
          guidePosAttr.needsUpdate = true;
        }
        guideLines.visible = !isLineup && guideSegCount > 0;

        // Update Snap Impulse Rings
        for (let i = 0; i < snapRings.length; i++) {
          const ring = snapRings[i];
          if (!ring.active) continue;
          ring.age += delta;
          const p = ring.age / 0.55;
          if (p >= 1) {
            ring.active = false;
            ring.mesh.visible = false;
          } else {
            ring.mesh.scale.setScalar(0.35 + p * 2.1);
            ring.mat.opacity = (1 - p) * (1 - p) * 0.78;
          }
        }

        // Update Era-Specific Snap Burst Sparks / Dust Puffs
        let anySparkActive = false;
        for (let i = 0; i < SPARK_COUNT; i++) {
          if (sparkAge[i] > 0.65) {
            sparkPos[i * 3 + 1] = -99;
            continue;
          }
          anySparkActive = true;
          sparkAge[i] += delta;
          sparkPos[i * 3] += sparkVel[i * 3] * delta;
          sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * delta;
          sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * delta;
          sparkVel[i * 3 + 1] -= 3.2 * delta;
        }
        sparkPoints.visible = anySparkActive;
        if (anySparkActive) {
          sparkPosAttr.needsUpdate = true;
        }

        // Laser Scan Transition Wave sweeping vertically during era entry/exit
        const isScanning = !isLineup && (localT < 0.14 || localT > 0.86);
        scanRingMesh.visible = isScanning;
        if (isScanning) {
          const scanT = localT < 0.14 ? localT / 0.14 : 1 - (localT - 0.86) / 0.14;
          scanRingMesh.position.y = scanT * 4.2;
          scanMat.opacity = Math.sin(scanT * Math.PI) * 0.65;
        }

        const envMood = chapter.envMood;
        envSystem.update(
          envMood,
          chapter.weatherMode,
          !isLineup && chapter.waterVisible,
          chapter.terrainHex,
          chapter.skyTopHex,
          chapter.fogHex,
          delta,
          elapsed
        );
        onAudioMoodRef.current?.(chapter.envMood, elapsed);

        // Plinth, Geological Strata, & Blueprint grid transition pulse
        const isOrbit = chapter.envMood === 'orbit';
        plinthMesh.visible = !isLineup && !isOrbit;
        outerStepMesh.visible = !isLineup && !isOrbit;
        innerBrassMesh.visible = !isLineup && !isOrbit;
        runwayMesh.visible = isLineup;
        rimMesh.visible = !isLineup && !isOrbit;
        blueprintMesh.visible = !isLineup && !isOrbit;
        const transitionPulse =
          localT < 0.16 || localT > 0.85 || scatterRef.current ? 0.52 : 0.09;
        blueprintMat.opacity = THREE.MathUtils.damp(blueprintMat.opacity, transitionPulse, 5.5, delta);
        contactMat.opacity = isLineup ? 0.12 : isOrbit ? 0.08 : 0.22 + smoothedAssembly * 0.36;

        // Tint geological strata rim slightly by biome (icy slate / clay / Mars iron-oxide)
        plinthStrataMat.color.setHex(
          chapter.envMood === 'mars'
            ? 0x994a36
            : chapter.envMood === 'tundra'
            ? 0x7e94a8
            : chapter.envMood === 'city'
            ? 0x6b7c93
            : 0xffffff
        );

        // 1.75m Articulated Scale Figures: standing surveyor + strolling outer visitor
        smoothedHumanScale = THREE.MathUtils.damp(
          smoothedHumanScale,
          isLineup ? 0.45 : chapter.humanScaleHeight,
          6,
          delta
        );
        humanGroup.visible = smoothedHumanScale > 0.03;
        if (humanGroup.visible) {
          humanGroup.scale.setScalar(smoothedHumanScale);
          if (isLineup) {
            humanGroup.position.set(
              THREE.MathUtils.lerp(-21.0, 21.0, clamp(smoothedScroll, 0, 1)),
              0,
              2.1
            );
            humanGroup.rotation.y = 0;
          } else {
            humanGroup.position.set(-2.05, 0.0, 1.95);
            humanGroup.rotation.y = 0.62 + Math.sin(elapsed * 0.45) * 0.08;
          }
          if (!prefersReduced) {
            surveyorHuman.headPivot.rotation.y = Math.sin(elapsed * 0.85) * 0.24;
            surveyorHuman.armRPivot.rotation.x = -0.18 + Math.sin(elapsed * 0.9) * 0.06;
            surveyorHuman.armLPivot.rotation.z = -0.08;
          }
        }

        visitorGroup.visible = !isLineup && smoothedHumanScale > 0.03;
        if (visitorGroup.visible) {
          visitorGroup.scale.setScalar(smoothedHumanScale);
          const walkAngle = elapsed * 0.22;
          const walkRadius = 4.46;
          visitorGroup.position.set(
            Math.cos(walkAngle) * walkRadius,
            0.0,
            Math.sin(walkAngle) * walkRadius
          );
          // Tangent heading along counter-clockwise perimeter circle
          visitorGroup.rotation.y = -walkAngle;
          if (!prefersReduced) {
            const stride = Math.sin(elapsed * 3.4);
            visitorHuman.legLPivot.rotation.x = stride * 0.38;
            visitorHuman.legRPivot.rotation.x = -stride * 0.38;
            visitorHuman.armLPivot.rotation.x = -stride * 0.32;
            visitorHuman.armRPivot.rotation.x = stride * 0.32;
            visitorHuman.headPivot.rotation.y = Math.sin(elapsed * 0.65) * 0.22;
          }
        }

        // Time-of-Day Sun Arc across each chapter's localT
        const sunAngle = isLineup
          ? 0.25
          : THREE.MathUtils.lerp(-0.45, 0.85, clamp(localT / 0.9, 0, 1));
        _sunPosTarget.set(
          Math.sin(sunAngle) * 7.5 + 3.2,
          5.8 + Math.cos(sunAngle) * 4.4,
          Math.cos(sunAngle) * 5.8
        );
        keyLight.position.lerp(_sunPosTarget, 1 - Math.exp(-3.5 * delta));

        _skyColorTarget.setHex(chapter.skyTopHex);
        _fogColorTarget.setHex(chapter.fogHex);
        _keyColorTarget.setHex(chapter.keyLightHex);

        (scene.background as THREE.Color).lerp(_skyColorTarget, 1 - Math.exp(-3.5 * delta));
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.lerp(_fogColorTarget, 1 - Math.exp(-3.5 * delta));
          scene.fog.density = THREE.MathUtils.damp(
            scene.fog.density,
            isLineup ? 0.014 : 0.032,
            4.5,
            delta
          );
        }
        keyLight.color.lerp(_keyColorTarget, 1 - Math.exp(-3.5 * delta));
        keyLight.intensity = THREE.MathUtils.damp(
          keyLight.intensity,
          chapter.keyLightIntensity,
          3.5,
          delta
        );

        // Camera Modes: Scale Evolution Lineup Sweep / Click-to-Inspect Detail Focus / Standard Documentary Framing
        const steadicamX = Math.sin(elapsed * 0.42) * 0.032;
        const steadicamY = Math.cos(elapsed * 0.58) * 0.02;

        const inspectedAnn =
          !isLineup && inspectIdRef.current && smoothedAssembly > 0.75
            ? chapter.annotations.find((a) => a.id === inspectIdRef.current) ?? null
            : null;

        if (isLineup) {
          const panX = THREE.MathUtils.lerp(-20.0, 20.0, clamp(smoothedScroll, 0, 1));
          _camPosTarget.set(panX + pointer.x * 0.8, 4.4 - pointer.y * 0.3, 13.5);
          _camLookTarget.set(panX, 1.45, 0);
        } else if (inspectedAnn) {
          const [ax, ay, az] = inspectedAnn.localPos;
          _camPosTarget.set(
            ax + 1.85 + pointer.x * 0.22,
            Math.max(0.95, ay + 0.85 - pointer.y * 0.14),
            az + 3.45
          );
          _camLookTarget.set(ax - 0.25, ay, az);
        } else {
          const zoomPush = smoothedAssembly * 0.52 - scrollVelocity * 0.65;
          _camPosTarget.set(
            chapter.cameraPos[0] + pointer.x * 0.44 - zoomPush * 0.25 + steadicamX,
            chapter.cameraPos[1] - pointer.y * 0.22 - zoomPush * 0.14 + steadicamY,
            chapter.cameraPos[2] - zoomPush
          );
          _camLookTarget.set(...chapter.cameraTarget);
        }

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosTarget.x, 4.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosTarget.y, 4.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosTarget.z, 4.5, delta);

        _camLookCurrent.x = THREE.MathUtils.damp(_camLookCurrent.x, _camLookTarget.x, 4.5, delta);
        _camLookCurrent.y = THREE.MathUtils.damp(_camLookCurrent.y, _camLookTarget.y, 4.5, delta);
        _camLookCurrent.z = THREE.MathUtils.damp(_camLookCurrent.z, _camLookTarget.z, 4.5, delta);
        camera.lookAt(_camLookCurrent);
        camera.updateMatrixWorld();

        // Project 3D Callout Annotations directly into DOM slot refs (zero React re-renders!)
        const activeEpoch = shelterCollection.epochs[activeIdx];
        const showPins =
          !isLineup && smoothedAssembly > 0.78 && !scatterRef.current && !cinemaRef.current;
        const w = container.clientWidth;
        const h = container.clientHeight;
        for (let i = 0; i < annotationSlotRefs.current.length; i++) {
          const el = annotationSlotRefs.current[i];
          if (!el) continue;
          const ann = chapter.annotations[i];
          if (!ann || !showPins) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            continue;
          }
          _projVec.set(ann.localPos[0], ann.localPos[1], ann.localPos[2]);
          _projVec.applyMatrix4(activeEpoch.group.matrixWorld);
          _projVec.project(camera);

          if (_projVec.z >= 1 || _projVec.z < -1) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            continue;
          }
          const sx = (_projVec.x * 0.5 + 0.5) * w;
          const sy = (-_projVec.y * 0.5 + 0.5) * h;
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
          el.style.opacity = String(clamp((smoothedAssembly - 0.78) / 0.16, 0, 1));
          el.style.pointerEvents = 'auto';
        }

        if (!prefersReduced) {
          motes.rotation.y = elapsed * 0.025;
        }

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        snapshotTriggerRef.current = null;
        shelterCollectionRef.current = null;
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pointermove', handlePointerMove);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

        shelterCollection.dispose();
        envSystem.dispose();
        textures.dispose();
        plinthGeo.dispose();
        plinthMat.dispose();
        plinthStrataMat.dispose();
        runwayGeo.dispose();
        runwayMat.dispose();
        blueprintGeo.dispose();
        blueprintMat.dispose();
        rimGeo.dispose();
        outerStepGeo.dispose();
        innerBrassGeo.dispose();
        rimMat.dispose();
        contactGeo.dispose();
        contactMat.dispose();
        beamGeo.dispose();
        beamMat.dispose();
        humanGeos.forEach((g) => g.dispose());
        humanMats.forEach((m) => m.dispose());
        guideGeo.dispose();
        guideMat.dispose();
        snapRingGeo.dispose();
        snapRings.forEach((r) => r.mat.dispose());
        scanGeo.dispose();
        scanMat.dispose();
        sparkGeo.dispose();
        sparkMat.dispose();
        moteGeo.dispose();
        moteMat.dispose();
        envTex.dispose();
        renderer.dispose();

        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    if (webglUnavailable) {
      return (
        <div className="fixed inset-0 z-0 bg-[#0B0D0E] flex items-center justify-end p-12">
          <img
            src="/src/assets/images/evo_eon_fire_1796805989404.jpg"
            alt="Архитектура укрытия человека"
            referrerPolicy="no-referrer"
            className="max-w-2xl rounded-lg opacity-50 object-cover"
          />
        </div>
      );
    }

    return <div ref={mountRef} className="fixed inset-0 z-0 pointer-events-none" />;
  }
);
