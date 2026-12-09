import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ProceduralTextureSet } from './proceduralTextures';
import {
  createFlameShaderMaterial,
  createGodRayMaterial,
  createSmokePlumeShaderMaterial,
} from './proceduralShaders';

export type SnapMaterialCategory = 'stone' | 'wood' | 'glass' | 'metal';
export type OrbitalFinish = 'titanium' | 'gold' | 'carbon';
export type AssemblyStage = 0 | 1 | 2 | 3;

export interface AssemblyPart {
  obj: THREE.Object3D;
  assembledPos: THREE.Vector3;
  assembledRot: THREE.Euler;
  scatteredPos: THREE.Vector3;
  scatteredRot: THREE.Euler;
  stage: AssemblyStage;
  delay: number; // 0..0.72 sequential order
  arcLift: number;
  materialCategory?: SnapMaterialCategory;
  isExteriorShell?: boolean;
  cutawayOffset?: THREE.Vector3;
}

export interface EpochGroup {
  group: THREE.Group;
  parts: AssemblyPart[];
  updateAnimation: (elapsed: number, assemblyFactor: number) => void;
}

export interface ShelterCollection {
  epochs: EpochGroup[];
  setCutaway: (enabled: boolean) => void;
  setOrbitalConfig: (finish: OrbitalFinish, spinEnabled: boolean) => void;
  dispose: () => void;
}

export function buildAllShelterEpochs(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): ShelterCollection {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // =========================================================================
  // Calibrated Matte-Balanced PBR Materials (Zero Unhealthy Glare)
  // =========================================================================
  const basaltStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c6068,
      map: textures.stoneColor,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.stoneRoughness,
      roughness: 0.92,
      metalness: 0.03,
      envMapIntensity: 0.42,
    })
  );

  const travertineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6decb,
      map: textures.stoneColor,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: textures.stoneRoughness,
      roughness: 0.8,
      metalness: 0.02,
      envMapIntensity: 0.48,
    })
  );

  const gothicLimestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbdb6a7,
      map: textures.stoneColor,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: textures.stoneRoughness,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.45,
    })
  );

  const slateRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.slateColor,
      normalMap: textures.slateNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.stoneRoughness,
      roughness: 0.86,
      metalness: 0.08,
      envMapIntensity: 0.46,
    })
  );

  const timberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8c5f3c,
      map: textures.woodColor,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.woodRoughness,
      roughness: 0.86,
      metalness: 0.01,
      envMapIntensity: 0.44,
    })
  );

  const tarredPineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b291c,
      map: textures.woodColor,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: textures.woodRoughness,
      roughness: 0.8,
      metalness: 0.02,
      envMapIntensity: 0.46,
    })
  );

  const boneArchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe3d5be,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughnessMap: textures.stoneRoughness,
      roughness: 0.74,
      metalness: 0.02,
      envMapIntensity: 0.48,
    })
  );

  const rawhideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x875c3c,
      normalMap: textures.leatherNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.38,
      side: THREE.DoubleSide,
    })
  );

  const terracottaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc85f40,
      map: textures.terracottaColor,
      normalMap: textures.terracottaNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.stoneRoughness,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );

  const mudbrickMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc69f76,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.stoneRoughness,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.4,
    })
  );

  const vermilionLacquerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9e2a22,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.62,
      metalness: 0.04,
      envMapIntensity: 0.5,
    })
  );

  const shojiPaperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde6c4,
      emissive: 0xd99b48,
      emissiveIntensity: 0.38,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.38,
    })
  );

  const architecturalConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xebe6dc,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughness: 0.84,
      metalness: 0.02,
      envMapIntensity: 0.45,
    })
  );

  const reflectingPoolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b4c57,
      roughness: 0.26,
      metalness: 0.14,
      envMapIntensity: 0.55,
    })
  );

  const wroughtIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2c333d,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: textures.metalRoughness,
      metalness: 0.82,
      roughness: 0.42,
      envMapIntensity: 0.72,
    })
  );

  const steelBrushedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aaec2,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: textures.metalRoughness,
      metalness: 0.82,
      roughness: 0.36,
      envMapIntensity: 0.74,
    })
  );

  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2cbd6,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.metalRoughness,
      metalness: 0.82,
      roughness: 0.34,
      envMapIntensity: 0.74,
    })
  );

  const darkAlloyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222934,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: textures.metalRoughness,
      metalness: 0.78,
      roughness: 0.42,
      envMapIntensity: 0.68,
    })
  );

  const goldFoilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9a44e,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: textures.metalRoughness,
      metalness: 0.86,
      roughness: 0.32,
      envMapIntensity: 0.78,
    })
  );

  const carbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2e3542,
      map: textures.carbonColor,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      metalness: 0.48,
      roughness: 0.42,
      envMapIntensity: 0.68,
    })
  );

  const xrayBlueprintMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );

  const regolithMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9c4e38,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.95,
      metalness: 0.02,
      envMapIntensity: 0.38,
    })
  );

  const curtainGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x78b2d8,
      emissive: 0x1e3a56,
      emissiveMap: textures.glassFacadeEmissive,
      emissiveIntensity: 0.52,
      metalness: 0.2,
      roughness: 0.16,
      envMapIntensity: 0.62,
      transparent: true,
      opacity: isSoftwareGl ? 0.62 : 0.78,
    })
  );

  const domeMembraneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbe4fa,
      metalness: 0.12,
      roughness: 0.18,
      envMapIntensity: 0.65,
      transparent: true,
      opacity: isSoftwareGl ? 0.32 : 0.38,
      depthWrite: false,
    })
  );

  const pavilionGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbde0f2,
      metalness: 0.15,
      roughness: 0.18,
      envMapIntensity: 0.6,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const solarPanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162b4d,
      map: textures.solarGridColor,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      metalness: 0.72,
      roughness: 0.3,
      envMapIntensity: 0.7,
    })
  );

  const enableShadows = (obj: THREE.Object3D) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  };

  /** Concentric non-overlapping plinth staging slots per assembly stage */
  const scatterInRing = (
    idx: number,
    totalInRing: number,
    stage: AssemblyStage,
    restY: number,
    phaseOffset = 0.25
  ): { pos: THREE.Vector3; rot: THREE.Euler } => {
    const rMin = stage === 0 ? 2.1 : stage === 1 ? 2.55 : stage === 2 ? 3.15 : 3.7;
    const rMax = stage === 0 ? 2.45 : stage === 1 ? 3.0 : stage === 2 ? 3.6 : 4.25;
    const angle = (idx / Math.max(1, totalInRing)) * Math.PI * 2 + phaseOffset + stage * 0.42;
    const rad = rMin + (((idx * 37) % 100) / 100) * (rMax - rMin);
    return {
      pos: new THREE.Vector3(Math.cos(angle) * rad, restY, Math.sin(angle) * rad),
      rot: new THREE.Euler(0, angle + 0.65, 0),
    };
  };

  // =========================================================================
  // EPOCH 0: 45,000 BC — Hearth & Mammoth-Bone / Timber Shelter
  // =========================================================================
  const buildEpoch0 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    const emberMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b1808,
        emissive: 0xff5a1f,
        emissiveIntensity: 1.4,
        roughness: 0.85,
      })
    );
    const hearthGroup = new THREE.Group();
    const soilFloor = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.36, 1.44, 0.025, 28)),
      mudbrickMat
    );
    soilFloor.position.y = 0.012;
    const emberMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.46, 0.56, 0.09, 20)),
      emberMat
    );
    emberMesh.position.y = 0.048;
    hearthGroup.add(soilFloor, emberMesh);
    const logGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.52, 8));
    for (let l = 0; l < 3; l++) {
      const log = new THREE.Mesh(logGeo, tarredPineMat);
      log.position.set(Math.cos(l * 2.1) * 0.14, 0.11, Math.sin(l * 2.1) * 0.14);
      log.rotation.set(Math.PI * 0.44, l * 2.1, 0.2);
      hearthGroup.add(log);
    }
    enableShadows(hearthGroup);
    group.add(hearthGroup);
    parts.push({
      obj: hearthGroup,
      assembledPos: new THREE.Vector3(0, 0.0, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.3, 0.0, 1.3),
      scatteredRot: new THREE.Euler(0, 0.4, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.65,
    });

    const fireLight = new THREE.PointLight(0xff7722, 0, 6.2, 1.8);
    fireLight.position.set(0, 0.55, 0);
    group.add(fireLight);

    // Sculpted irregular river-stone hearth ring seated flush in earth
    const stoneGeo = trackGeo(new THREE.DodecahedronGeometry(0.16, 1));
    const sPos = stoneGeo.attributes.position;
    for (let v = 0; v < sPos.count; v++) {
      const vx = sPos.getX(v);
      const vy = sPos.getY(v);
      const vz = sPos.getZ(v);
      const n = 1 + Math.sin(vx * 11 + vz * 7) * 0.14 + Math.cos(vy * 9) * 0.08;
      sPos.setXYZ(v, vx * n, vy * (0.72 + (vy > 0 ? 0.05 : -0.15)), vz * n);
    }
    stoneGeo.computeVertexNormals();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.18;
      const stone = new THREE.Mesh(stoneGeo, basaltStoneMat);
      stone.scale.set(1.15 + (i % 3) * 0.14, 0.62 + (i % 2) * 0.12, 0.95 + ((i + 1) % 3) * 0.1);
      enableShadows(stone);
      group.add(stone);

      const sc = scatterInRing(i, 9, 0, 0.06, 0.15);
      parts.push({
        obj: stone,
        assembledPos: new THREE.Vector3(Math.cos(a) * 0.62, 0.06, Math.sin(a) * 0.62),
        assembledRot: new THREE.Euler(0.05 * (i % 3), a + i * 0.4, 0),
        scatteredPos: sc.pos,
        scatteredRot: sc.rot,
        stage: 0,
        delay: 0.04 + i * 0.015,
        arcLift: 0.75,
      });
    }

    // Ribs and rawhide panels share the EXACT same parametric trigonometric curve:
    // r(t) = R * cos(t), y(t) = 1.80 * sin(t) for t in [0..1.34]
    // Ribs use R = 1.38 (max outer radius 1.425*cos(t)), hides use R = 1.51 (> 1.425 everywhere -> ZERO clipping!)
    const poleCurvePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const t = (s / 12) * 1.34;
      poleCurvePts.push(new THREE.Vector3(1.38 * (Math.cos(t) - 1), 1.8 * Math.sin(t), 0));
    }
    const poleCurve = new THREE.CatmullRomCurve3(poleCurvePts);
    const poleGeo = trackGeo(new THREE.TubeGeometry(poleCurve, 22, 0.044, 8, false));

    const socketGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 0.09, 10));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      const r = 1.38;
      const ribUnit = new THREE.Group();
      const pole = new THREE.Mesh(poleGeo, i % 2 === 0 ? boneArchMat : timberMat);
      const collar = new THREE.Mesh(socketGeo, basaltStoneMat);
      collar.position.set(0, 0.04, 0);
      ribUnit.add(pole, collar);
      enableShadows(ribUnit);
      group.add(ribUnit);

      const sc = scatterInRing(i, 8, 1, 0.07, 0.3);
      parts.push({
        obj: ribUnit,
        assembledPos: new THREE.Vector3(Math.cos(a) * r, 0.02, Math.sin(a) * r),
        assembledRot: new THREE.Euler(0, -a, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0.15),
        stage: 1,
        delay: 0.16 + i * 0.028,
        arcLift: 1.55,
      });
    }

    // Smoke crown collar ring + rawhide lashing binding all 8 rib tips cleanly at apex
    const smokeCrownGroup = new THREE.Group();
    const smokeRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.31, 0.042, 10, 24)),
      timberMat
    );
    smokeRing.rotation.x = Math.PI * 0.5;
    const lashBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.34, 0.022, 8, 24)),
      rawhideMat
    );
    lashBand.rotation.x = Math.PI * 0.5;
    lashBand.position.y = -0.04;
    smokeCrownGroup.add(smokeRing, lashBand);
    enableShadows(smokeCrownGroup);
    group.add(smokeCrownGroup);
    parts.push({
      obj: smokeCrownGroup,
      assembledPos: new THREE.Vector3(0, 1.77, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.8, 0.05, 1.9),
      scatteredRot: new THREE.Euler(0, 0, 0),
      stage: 3,
      delay: 0.64,
      arcLift: 2.35,
    });

    // Horizontal timber purlin collar tying bone ribs together (open at +Z entrance)
    const purlinCollarGroup = new THREE.Group();
    const midPurlin = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.06, 0.024, 8, 28, Math.PI * 1.56)),
      timberMat
    );
    midPurlin.rotation.set(Math.PI * 0.5, 0, -Math.PI * 0.28);
    midPurlin.position.y = 1.02;
    const lowPurlin = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.31, 0.022, 8, 28, Math.PI * 1.56)),
      timberMat
    );
    lowPurlin.rotation.set(Math.PI * 0.5, 0, -Math.PI * 0.28);
    lowPurlin.position.y = 0.54;
    purlinCollarGroup.add(midPurlin, lowPurlin);
    enableShadows(purlinCollarGroup);
    group.add(purlinCollarGroup);
    parts.push({
      obj: purlinCollarGroup,
      assembledPos: new THREE.Vector3(0, 0, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.6, 0.06, -1.75),
      scatteredRot: new THREE.Euler(0, 0.4, 0),
      stage: 1,
      delay: 0.36,
      arcLift: 1.7,
    });

    // Exterior timber tripod drying rack + stacked firewood pile
    const rackGroup = new THREE.Group();
    const rackPoleGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.028, 0.92, 6));
    [0, 2.1, 4.2].forEach((a) => {
      const rp = new THREE.Mesh(rackPoleGeo, tarredPineMat);
      rp.position.set(Math.cos(a) * 0.14, 0.4, Math.sin(a) * 0.14);
      rp.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
      rackGroup.add(rp);
    });
    const fuelLogGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.42, 7));
    for (let fl = 0; fl < 4; fl++) {
      const fLog = new THREE.Mesh(fuelLogGeo, timberMat);
      fLog.rotation.z = Math.PI * 0.5;
      fLog.position.set(0.32, 0.045 + (fl === 3 ? 0.065 : 0), (fl === 3 ? 0 : (fl - 1) * 0.085));
      rackGroup.add(fLog);
    }
    enableShadows(rackGroup);
    group.add(rackGroup);
    parts.push({
      obj: rackGroup,
      assembledPos: new THREE.Vector3(-1.72, 0.0, 0.95),
      assembledRot: new THREE.Euler(0, 0.45, 0),
      scatteredPos: new THREE.Vector3(-2.95, 0.0, 0.95),
      scatteredRot: new THREE.Euler(0, 1.1, 0),
      stage: 3,
      delay: 0.7,
      arcLift: 1.25,
    });

    // Draped Rawhide Lathe Panels strictly outside ribs (R = 1.51 vs ribs 1.38) with clean +Z doorway
    const hideProfile: THREE.Vector2[] = [];
    for (let s = 0; s <= 12; s++) {
      const t = 0.03 + (s / 12) * 1.1;
      const drape = Math.sin((s / 12) * Math.PI) * 0.025;
      hideProfile.push(new THREE.Vector2(1.51 * Math.cos(t) + drape, 0.02 + 1.8 * Math.sin(t)));
    }
    const hideSectors: [number, number][] = [
      [0.42, 1.34],
      [1.72, 1.34],
      [3.02, 1.34],
      [4.32, 1.52],
    ];
    hideSectors.forEach(([phiStart, phiLen], i) => {
      const hideGeo = trackGeo(new THREE.LatheGeometry(hideProfile, 14, phiStart, phiLen));
      hideGeo.computeVertexNormals();
      const hide = new THREE.Mesh(hideGeo, rawhideMat);
      enableShadows(hide);
      group.add(hide);

      const sc = scatterInRing(i, 4, 2, 0.14, 0.5);
      parts.push({
        obj: hide,
        assembledPos: new THREE.Vector3(0, 0, 0),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0.18, i * 0.9 + 0.5, 0.12),
        stage: 2,
        delay: 0.42 + i * 0.045,
        arcLift: 1.9,
      });
    });

    const flameMat0 = trackMat(createFlameShaderMaterial());
    const flamePlaneGeo = trackGeo(new THREE.PlaneGeometry(0.62, 0.86, 6, 10));
    flamePlaneGeo.translate(0, 0.43, 0);
    const flameA = new THREE.Mesh(flamePlaneGeo, flameMat0);
    const flameB = new THREE.Mesh(flamePlaneGeo, flameMat0);
    flameB.rotation.y = Math.PI * 0.5;
    flameA.position.y = 0.07;
    flameB.position.y = 0.07;
    group.add(flameA, flameB);

    // Subtle rising curling hearth smoke plume through apex smoke hole
    const smokeMat0 = trackMat(createSmokePlumeShaderMaterial());
    const smokeGeo0 = trackGeo(new THREE.PlaneGeometry(0.44, 1.35, 6, 12));
    smokeGeo0.translate(0, 0.68, 0);
    const smokeA0 = new THREE.Mesh(smokeGeo0, smokeMat0);
    const smokeB0 = new THREE.Mesh(smokeGeo0, smokeMat0);
    smokeB0.rotation.y = Math.PI * 0.5;
    smokeA0.position.y = 1.72;
    smokeB0.position.y = 1.72;
    group.add(smokeA0, smokeB0);

    return {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        const glow = Math.max(0, (assemblyFactor - 0.25) / 0.75);
        const flicker = 0.88 + Math.sin(elapsed * 9.5) * 0.12 + Math.cos(elapsed * 15) * 0.06;
        emberMat.emissiveIntensity = (0.45 + glow * 1.45) * flicker;
        fireLight.intensity = glow * 3.2 * flicker;
        flameMat0.uniforms.uTime.value = elapsed;
        flameMat0.uniforms.uIntensity.value = 0.2 + glow * 0.92;
        smokeMat0.uniforms.uTime.value = elapsed;
        smokeMat0.uniforms.uOpacity.value = Math.max(0, (assemblyFactor - 0.6) / 0.4) * 0.24;
      },
    };
  };

  // =========================================================================
  // EPOCH 1: 6,000 BC — Neolithic Beveled Timber & Mudbrick Dwelling
  // =========================================================================
  const buildEpoch1 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    // Beveled stone foundation plinth
    const base = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.86, 0.24, 2.36, 3, 0.045)),
      basaltStoneMat
    );
    enableShadows(base);
    group.add(base);
    parts.push({
      obj: base,
      assembledPos: new THREE.Vector3(0, 0.12, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.4, 0.12, 1.5),
      scatteredRot: new THREE.Euler(0, 0.35, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.8,
    });

    // 4 Corner Timber Posts (strictly at corners, height 0.24 -> 1.66)
    const postGeo = trackGeo(new RoundedBoxGeometry(0.22, 1.42, 0.22, 2, 0.035));
    const corners: [number, number][] = [
      [-1.18, -0.95],
      [1.18, -0.95],
      [-1.18, 0.95],
      [1.18, 0.95],
    ];
    corners.forEach(([x, z], i) => {
      const post = new THREE.Mesh(postGeo, timberMat);
      enableShadows(post);
      group.add(post);
      const sc = scatterInRing(i, 4, 1, 0.12, 0.2);
      parts.push({
        obj: post,
        assembledPos: new THREE.Vector3(x, 0.95, z),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 1,
        delay: 0.16 + i * 0.035,
        arcLift: 1.75,
      });
    });

    // Mudbrick walls trimmed strictly BETWEEN posts (zero overlap!)
    const wallSpecs: { size: [number, number, number]; pos: [number, number, number] }[] = [
      { size: [2.12, 1.38, 0.2], pos: [0, 0.93, -0.95] }, // back wall strictly between ±1.07
      { size: [0.2, 1.38, 1.66], pos: [-1.18, 0.93, 0] }, // left wall strictly between ±0.84
      { size: [0.2, 1.38, 1.66], pos: [1.18, 0.93, 0] }, // right wall
      { size: [0.68, 1.38, 0.2], pos: [-0.72, 0.93, 0.95] }, // front-left jamb
      { size: [0.68, 1.38, 0.2], pos: [0.72, 0.93, 0.95] }, // front-right jamb
      { size: [0.84, 0.28, 0.24], pos: [0, 1.48, 0.95] }, // chamfered timber doorway lintel
    ];
    wallSpecs.forEach((w, i) => {
      const wallGroup = new THREE.Group();
      const wallMesh = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w.size[0], w.size[1], w.size[2], 2, 0.025)),
        i === 5 ? timberMat : mudbrickMat
      );
      wallGroup.add(wallMesh);
      // Add timber window frames & sills on side walls
      if (i === 1 || i === 2) {
        const sideSign = i === 1 ? -1 : 1;
        const winFrame = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.06, 0.48, 0.48, 2, 0.01)),
          timberMat
        );
        winFrame.position.set(sideSign * 0.09, 0.08, 0);
        const winShutter = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.04, 0.36, 0.36, 1, 0.01)),
          tarredPineMat
        );
        winShutter.position.set(sideSign * 0.11, 0.08, 0);
        wallGroup.add(winFrame, winShutter);
      }
      enableShadows(wallGroup);
      group.add(wallGroup);
      const sc = scatterInRing(i, wallSpecs.length, 2, w.size[1] * 0.5, 0.4);
      parts.push({
        obj: wallGroup,
        assembledPos: new THREE.Vector3(...w.pos),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 2,
        delay: 0.4 + i * 0.03,
        arcLift: 1.9,
      });
    });

    // Timber Doorway Jambs + Slightly Ajar Plank Door + Stone Threshold
    const portalGroup = new THREE.Group();
    const jambGeo = trackGeo(new RoundedBoxGeometry(0.09, 1.16, 0.24, 2, 0.015));
    [-0.35, 0.35].forEach((jx) => {
      const jamb = new THREE.Mesh(jambGeo, timberMat);
      jamb.position.set(jx, 0.58, 0);
      portalGroup.add(jamb);
    });
    const threshold = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.82, 0.08, 0.32, 2, 0.02)),
      basaltStoneMat
    );
    threshold.position.set(0, 0.02, 0.04);
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.29, 0.58, -0.02);
    doorPivot.rotation.y = 0.48;
    const doorLeaf = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.58, 1.08, 0.055, 2, 0.015)),
      tarredPineMat
    );
    doorLeaf.position.x = 0.29;
    doorPivot.add(doorLeaf);
    portalGroup.add(threshold, doorPivot);
    enableShadows(portalGroup);
    group.add(portalGroup);
    parts.push({
      obj: portalGroup,
      assembledPos: new THREE.Vector3(0, 0.24, 0.95),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(1.85, 0.12, 2.95),
      scatteredRot: new THREE.Euler(0, 0.5, 0),
      stage: 2,
      delay: 0.54,
      arcLift: 1.85,
    });

    // Beveled Triangular Gable Infill Walls closing front & back roof triangles
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.24, 0);
    gableShape.lineTo(1.24, 0);
    gableShape.lineTo(0, 0.74);
    gableShape.closePath();
    const gableGeo = trackGeo(
      new THREE.ExtrudeGeometry(gableShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    gableGeo.translate(0, 0, -0.08);
    [-0.95, 0.95].forEach((gz, i) => {
      const gable = new THREE.Mesh(gableGeo, mudbrickMat);
      enableShadows(gable);
      group.add(gable);
      const sc = scatterInRing(i, 4, 2, 0.1, 1.2);
      parts.push({
        obj: gable,
        assembledPos: new THREE.Vector3(0, 1.66, gz),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 2,
        delay: 0.56 + i * 0.03,
        arcLift: 2.15,
      });
    });

    // Beveled Overlapping Terracotta Shingle Roof Slopes + Exposed Eave Rafters
    const slopeGeo = trackGeo(new RoundedBoxGeometry(1.76, 0.11, 2.74, 2, 0.025));
    const rafterGeo = trackGeo(new RoundedBoxGeometry(1.66, 0.06, 0.08, 2, 0.015));
    [-1, 1].forEach((side, i) => {
      const slopeGroup = new THREE.Group();
      const slopeMesh = new THREE.Mesh(slopeGeo, terracottaMat);
      slopeGroup.add(slopeMesh);
      for (let r = -2; r <= 2; r++) {
        const rafter = new THREE.Mesh(rafterGeo, timberMat);
        rafter.position.set(0, -0.075, r * 0.56);
        slopeGroup.add(rafter);
      }
      enableShadows(slopeGroup);
      group.add(slopeGroup);
      const sc = scatterInRing(i, 3, 3, 0.08, 0.6);
      parts.push({
        obj: slopeGroup,
        assembledPos: new THREE.Vector3(side * 0.72, 2.04, 0),
        assembledRot: new THREE.Euler(0, 0, -side * 0.54),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 3,
        delay: 0.66 + i * 0.04,
        arcLift: 2.6,
      });
    });

    // Chamfered Timber Ridge Beam + Overlapping Terracotta Ridge Cap Tiles + Amphora Vessel
    const ridgeGroup = new THREE.Group();
    const ridgeBeam = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.18, 0.16, 2.86, 2, 0.03)),
      timberMat
    );
    const ridgeCapGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 2.82, 10, 1, false, -Math.PI * 0.5, Math.PI));
    ridgeCapGeo.rotateX(Math.PI * 0.5);
    const ridgeCap = new THREE.Mesh(ridgeCapGeo, terracottaMat);
    ridgeCap.position.y = 0.07;
    ridgeGroup.add(ridgeBeam, ridgeCap);
    enableShadows(ridgeGroup);
    group.add(ridgeGroup);
    parts.push({
      obj: ridgeGroup,
      assembledPos: new THREE.Vector3(0, 2.48, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(3.4, 0.09, -1.9),
      scatteredRot: new THREE.Euler(0, 0.7, 0),
      stage: 3,
      delay: 0.74,
      arcLift: 2.85,
    });

    const amphoraGeo = trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.08, 0),
          new THREE.Vector2(0.15, 0.16),
          new THREE.Vector2(0.14, 0.28),
          new THREE.Vector2(0.06, 0.36),
          new THREE.Vector2(0.09, 0.42),
          new THREE.Vector2(0.07, 0.42),
        ],
        16
      )
    );
    amphoraGeo.computeVertexNormals();
    const amphora = new THREE.Mesh(amphoraGeo, terracottaMat);
    enableShadows(amphora);
    group.add(amphora);
    parts.push({
      obj: amphora,
      assembledPos: new THREE.Vector3(0.68, 0.24, 1.2),
      assembledRot: new THREE.Euler(0, 0.4, 0),
      scatteredPos: new THREE.Vector3(2.3, 0.0, 2.1),
      scatteredRot: new THREE.Euler(0, 0.2, 0),
      stage: 3,
      delay: 0.78,
      arcLift: 1.15,
    });

    // Twin left storage jar + leaning wooden roof access ladder
    const jarLeft = new THREE.Mesh(amphoraGeo, mudbrickMat);
    jarLeft.scale.setScalar(0.84);
    enableShadows(jarLeft);
    group.add(jarLeft);
    parts.push({
      obj: jarLeft,
      assembledPos: new THREE.Vector3(-0.74, 0.24, 1.18),
      assembledRot: new THREE.Euler(0, -0.3, 0),
      scatteredPos: new THREE.Vector3(-2.1, 0.0, 2.2),
      scatteredRot: new THREE.Euler(0, 0.5, 0),
      stage: 3,
      delay: 0.79,
      arcLift: 1.1,
    });

    const ladderGroup = new THREE.Group();
    const railGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 1.65, 6));
    const rungGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6));
    [-0.16, 0.16].forEach((rx) => {
      const rail = new THREE.Mesh(railGeo, timberMat);
      rail.position.set(rx, 0.82, 0);
      ladderGroup.add(rail);
    });
    for (let r = 0; r < 6; r++) {
      const rung = new THREE.Mesh(rungGeo, tarredPineMat);
      rung.rotation.z = Math.PI * 0.5;
      rung.position.set(0, 0.22 + r * 0.24, 0);
      ladderGroup.add(rung);
    }
    enableShadows(ladderGroup);
    group.add(ladderGroup);
    parts.push({
      obj: ladderGroup,
      assembledPos: new THREE.Vector3(1.56, 0.02, 0.42),
      assembledRot: new THREE.Euler(0, Math.PI * 0.5, 0.22),
      scatteredPos: new THREE.Vector3(3.15, 0.04, 1.1),
      scatteredRot: new THREE.Euler(Math.PI * 0.5, 0.3, 0),
      stage: 3,
      delay: 0.8,
      arcLift: 1.35,
    });

    // Clay Hearth Chimney Flue on Back-Right Roof Slope + Curling Smoke Plume
    const chimneyGroup = new THREE.Group();
    const chimneyStack = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.32, 0.72, 0.32, 2, 0.03)),
      mudbrickMat
    );
    const chimneyCrown = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.38, 0.09, 0.38, 2, 0.02)),
      terracottaMat
    );
    chimneyCrown.position.y = 0.38;
    chimneyGroup.add(chimneyStack, chimneyCrown);
    enableShadows(chimneyGroup);
    group.add(chimneyGroup);
    parts.push({
      obj: chimneyGroup,
      assembledPos: new THREE.Vector3(0.64, 2.38, -0.56),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.1, 0.36, -2.5),
      scatteredRot: new THREE.Euler(0, 0.4, 0),
      stage: 3,
      delay: 0.76,
      arcLift: 2.95,
    });

    const smokeMat1 = trackMat(createSmokePlumeShaderMaterial());
    const smokeGeo1 = trackGeo(new THREE.PlaneGeometry(0.34, 1.15, 6, 10));
    smokeGeo1.translate(0, 0.58, 0);
    const smokeA1 = new THREE.Mesh(smokeGeo1, smokeMat1);
    const smokeB1 = new THREE.Mesh(smokeGeo1, smokeMat1);
    smokeB1.rotation.y = Math.PI * 0.5;
    smokeA1.position.set(0.64, 2.78, -0.56);
    smokeB1.position.set(0.64, 2.78, -0.56);
    group.add(smokeA1, smokeB1);

    const doorLight = new THREE.PointLight(0xffaa55, 0, 4.8, 2);
    doorLight.position.set(0, 0.78, 0.25);
    group.add(doorLight);

    return {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        const glow = Math.max(0, (assemblyFactor - 0.55) / 0.45);
        const flicker = 0.9 + Math.sin(elapsed * 7.5) * 0.1;
        doorLight.intensity = glow * 2.15 * flicker;
        smokeMat1.uniforms.uTime.value = elapsed + 1.4;
        smokeMat1.uniforms.uOpacity.value = glow * 0.22;
      },
    };
  };

  // =========================================================================
  // EPOCH 2: 450 BC — Classical Marble Portico (Fluted Doric Columns & Triglyphs)
  // =========================================================================
  const buildEpoch2 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    // 3-step beveled travertine crepidoma
    [
      { w: 3.45, d: 2.85, h: 0.16, y: 0.08 },
      { w: 3.15, d: 2.55, h: 0.16, y: 0.24 },
      { w: 2.85, d: 2.25, h: 0.16, y: 0.4 },
    ].forEach((step, i) => {
      const slab = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(step.w, step.h, step.d, 2, 0.03)),
        travertineMat
      );
      enableShadows(slab);
      group.add(slab);
      const sc = scatterInRing(i, 3, 0, step.h * 0.5, 0.25);
      parts.push({
        obj: slab,
        assembledPos: new THREE.Vector3(0, step.y, 0),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 0,
        delay: i * 0.035,
        arcLift: 0.9 + i * 0.15,
      });
    });

    // 20-Flute Carved Doric Column Shaft + Torus Echinus + Beveled Abacus Capital
    const radialSegs = 40;
    const shaftGeo = trackGeo(new THREE.CylinderGeometry(0.125, 0.155, 1.54, radialSegs, 1));
    const sPos = shaftGeo.attributes.position;
    for (let v = 0; v < sPos.count; v++) {
      const vx = sPos.getX(v);
      const vz = sPos.getZ(v);
      const ringIdx = v % (radialSegs + 1);
      if (ringIdx % 2 === 1 && (vx !== 0 || vz !== 0)) {
        sPos.setX(v, vx * 0.92);
        sPos.setZ(v, vz * 0.92);
      }
    }
    shaftGeo.computeVertexNormals();
    const echinusGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.042, 10, 18));
    echinusGeo.rotateX(Math.PI * 0.5);
    const abacusGeo = trackGeo(new RoundedBoxGeometry(0.38, 0.1, 0.38, 2, 0.02));
    const colBaseGeo = trackGeo(new RoundedBoxGeometry(0.36, 0.08, 0.36, 2, 0.02));

    const colCoords: [number, number][] = [
      [-1.08, 0.84],
      [-0.36, 0.84],
      [0.36, 0.84],
      [1.08, 0.84],
      [-1.08, 0.0],
      [1.08, 0.0],
      [-1.08, -0.84],
      [1.08, -0.84],
    ];
    colCoords.forEach(([x, z], i) => {
      const colGroup = new THREE.Group();
      const cBase = new THREE.Mesh(colBaseGeo, travertineMat);
      cBase.position.y = 0.04;
      const shaft = new THREE.Mesh(shaftGeo, travertineMat);
      shaft.position.y = 0.85;
      const echinus = new THREE.Mesh(echinusGeo, travertineMat);
      echinus.position.y = 1.63;
      const abacus = new THREE.Mesh(abacusGeo, travertineMat);
      abacus.position.y = 1.71;
      colGroup.add(cBase, shaft, echinus, abacus);
      enableShadows(colGroup);
      group.add(colGroup);

      const sc = scatterInRing(i, 8, 1, 0.18, 0.2);
      parts.push({
        obj: colGroup,
        assembledPos: new THREE.Vector3(x, 0.48, z),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 1,
        delay: 0.18 + i * 0.025,
        arcLift: 1.95,
      });
    });

    // Recessed Cella Sanctuary strictly behind front colonnade + Bronze Portico Brazier
    const cellaGroup = new THREE.Group();
    const cellaBody = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(1.48, 1.74, 1.04, 2, 0.03)),
      gothicLimestoneMat
    );
    const doorPortal = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.56, 1.18, 0.08, 2, 0.015)),
      tarredPineMat
    );
    doorPortal.position.set(0, -0.26, 0.51);
    const altarBowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.07, 0.12, 14)),
      goldFoilMat
    );
    altarBowl.position.set(0, -0.58, 0.72);
    const altarLegGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.014, 0.26, 6));
    for (let al = 0; al < 3; al++) {
      const aa = (al / 3) * Math.PI * 2;
      const aLeg = new THREE.Mesh(altarLegGeo, goldFoilMat);
      aLeg.position.set(Math.cos(aa) * 0.08, -0.74, 0.72 + Math.sin(aa) * 0.08);
      aLeg.rotation.set(-Math.sin(aa) * 0.18, 0, Math.cos(aa) * 0.18);
      cellaGroup.add(aLeg);
    }
    cellaGroup.add(cellaBody, doorPortal, altarBowl);
    enableShadows(cellaGroup);
    group.add(cellaGroup);
    parts.push({
      obj: cellaGroup,
      assembledPos: new THREE.Vector3(0, 1.35, -0.22),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-3.1, 0.55, -1.6),
      scatteredRot: new THREE.Euler(0, 0.6, 0),
      stage: 2,
      delay: 0.44,
      arcLift: 2.1,
    });

    // Beveled Architrave + Carved Triglyph Frieze Blocks + Cornice
    const entablatureGroup = new THREE.Group();
    const architrave = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.78, 0.28, 2.14, 2, 0.03)),
      travertineMat
    );
    const cornice = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.94, 0.09, 2.28, 2, 0.025)),
      travertineMat
    );
    cornice.position.y = 0.16;
    const triglyphGeo = trackGeo(new RoundedBoxGeometry(0.11, 0.14, 0.05, 1, 0.01));
    const metopeGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 14));
    metopeGeo.rotateX(Math.PI * 0.5);
    for (let t = -3; t <= 3; t++) {
      const trig = new THREE.Mesh(triglyphGeo, travertineMat);
      trig.position.set(t * 0.4, 0.04, 1.08);
      entablatureGroup.add(trig);
      if (t < 3) {
        const metope = new THREE.Mesh(metopeGeo, goldFoilMat);
        metope.position.set(t * 0.4 + 0.2, 0.04, 1.075);
        entablatureGroup.add(metope);
      }
    }
    entablatureGroup.add(architrave, cornice);
    enableShadows(entablatureGroup);
    group.add(entablatureGroup);
    parts.push({
      obj: entablatureGroup,
      assembledPos: new THREE.Vector3(0, 2.38, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(3.5, 0.14, 1.5),
      scatteredRot: new THREE.Euler(0, -0.4, 0),
      stage: 3,
      delay: 0.6,
      arcLift: 2.75,
    });

    // Beveled Triangular Pediment with Recessed Tympanum & Relief Sculptures + Bronze Acroterion
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-1.46, 0);
    pedShape.lineTo(1.46, 0);
    pedShape.lineTo(0, 0.68);
    pedShape.closePath();

    const pedGeo = trackGeo(
      new THREE.ExtrudeGeometry(pedShape, {
        depth: 2.18,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.035,
        bevelSegments: 2,
      })
    );
    pedGeo.translate(0, 0, -1.09);

    const tympShape = new THREE.Shape();
    tympShape.moveTo(-1.12, 0.08);
    tympShape.lineTo(1.12, 0.08);
    tympShape.lineTo(0, 0.55);
    tympShape.closePath();
    const tympGeo = trackGeo(
      new THREE.ExtrudeGeometry(tympShape, {
        depth: 0.04,
        bevelEnabled: false,
      })
    );
    tympGeo.translate(0, 0, 1.09);

    const pedGroup = new THREE.Group();
    const pediment = new THREE.Mesh(pedGeo, travertineMat);
    const tympanum = new THREE.Mesh(tympGeo, gothicLimestoneMat);
    // Classical relief figures inside tympanum
    [-0.54, -0.27, 0, 0.27, 0.54].forEach((rx, ri) => {
      const hScale = 1 - Math.abs(ri - 2) * 0.24;
      const fig = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.038, 0.18 * hScale, 4, 8)),
        travertineMat
      );
      fig.position.set(rx, 0.19 + hScale * 0.06, 1.13);
      pedGroup.add(fig);
    });
    const templeTileGeo = trackGeo(new RoundedBoxGeometry(1.66, 0.06, 2.34, 2, 0.015));
    [-1, 1].forEach((side) => {
      const tSlope = new THREE.Mesh(templeTileGeo, terracottaMat);
      tSlope.position.set(side * 0.74, 0.36, 0);
      tSlope.rotation.z = -side * 0.43;
      pedGroup.add(tSlope);
    });
    const acroterion = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.11, 0)),
      goldFoilMat
    );
    acroterion.position.set(0, 0.82, 1.06);
    pedGroup.add(pediment, tympanum, acroterion);
    enableShadows(pedGroup);
    group.add(pedGroup);
    parts.push({
      obj: pedGroup,
      assembledPos: new THREE.Vector3(0, 2.58, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(0.3, 0.25, 3.8),
      scatteredRot: new THREE.Euler(0, 0.85, 0),
      stage: 3,
      delay: 0.7,
      arcLift: 3.1,
    });

    const altarFlameMat = trackMat(createFlameShaderMaterial());
    const altarFlameGeo = trackGeo(new THREE.PlaneGeometry(0.24, 0.34, 4, 8));
    altarFlameGeo.translate(0, 0.17, 0);
    const altarFlameA = new THREE.Mesh(altarFlameGeo, altarFlameMat);
    const altarFlameB = new THREE.Mesh(altarFlameGeo, altarFlameMat);
    altarFlameB.rotation.y = Math.PI * 0.5;
    altarFlameA.position.set(0, 0.81, 0.5);
    altarFlameB.position.set(0, 0.81, 0.5);
    const altarLight = new THREE.PointLight(0xffaa44, 0, 3.6, 2);
    altarLight.position.set(0, 1.0, 0.5);
    group.add(altarFlameA, altarFlameB, altarLight);

    const greekRayMat = trackMat(createGodRayMaterial(0xffe8b5, 0.0));
    const greekRayGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.92, 3.4, 16, 1, true));
    const greekRays: THREE.Mesh[] = [];
    [-0.72, 0.72].forEach((rx) => {
      const ray = new THREE.Mesh(greekRayGeo, greekRayMat);
      ray.position.set(rx, 1.55, 0.96);
      ray.rotation.set(0.32, 0, -0.26);
      group.add(ray);
      greekRays.push(ray);
    });

    return {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        const rayVis = Math.max(0, (assemblyFactor - 0.75) / 0.25);
        greekRayMat.uniforms.uOpacity.value = rayVis * 0.15;
        greekRays.forEach((r, idx) => {
          r.rotation.z = -0.26 + Math.sin(elapsed * 0.35 + idx) * 0.03;
        });
        const brazierGlow = Math.max(0, (assemblyFactor - 0.65) / 0.35);
        altarFlameMat.uniforms.uTime.value = elapsed + 0.9;
        altarFlameMat.uniforms.uIntensity.value = brazierGlow * 0.95;
        altarLight.intensity = brazierGlow * (1.2 + Math.sin(elapsed * 9) * 0.18);
      },
    };
  };

  // =========================================================================
  // NEW EPOCH 3 (IV): 750 AD — East Asian Pagoda (Dougong & Seismic Pillar)
  // =========================================================================
  const buildEpochPagoda = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    // Stage 0: Stepped stone terrace + front stairs + twin stone lanterns (tōrō)
    const baseGroup = new THREE.Group();
    const lowerTerrace = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.86, 0.22, 2.86, 3, 0.035)),
      basaltStoneMat
    );
    lowerTerrace.position.y = 0.11;
    const upperTerrace = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.34, 0.14, 2.34, 2, 0.025)),
      gothicLimestoneMat
    );
    upperTerrace.position.y = 0.29;
    for (let st = 0; st < 3; st++) {
      const step = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.84, 0.09, 0.26, 2, 0.015)),
        gothicLimestoneMat
      );
      step.position.set(0, 0.045 + st * 0.09, 1.48 - st * 0.16);
      baseGroup.add(step);
    }
    const lanternGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.4,
      })
    );
    [-1.12, 1.12].forEach((lx) => {
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.34, 8)),
        gothicLimestoneMat
      );
      post.position.set(lx, 0.39, 1.24);
      const fireBox = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.14)),
        lanternGlowMat
      );
      fireBox.position.set(lx, 0.61, 1.24);
      const cap = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.16, 0.12, 4)),
        slateRoofMat
      );
      cap.rotation.y = Math.PI * 0.25;
      cap.position.set(lx, 0.74, 1.24);
      baseGroup.add(post, fireBox, cap);
    });
    enableShadows(baseGroup);
    group.add(baseGroup);
    parts.push({
      obj: baseGroup,
      assembledPos: new THREE.Vector3(0, 0, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.45, 0.0, 1.45),
      scatteredRot: new THREE.Euler(0, 0.35, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.85,
    });

    // Stage 1: Central octagonal cedar Shinbashira seismic core + vermilion frame & dougong brackets
    const shinbashira = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.16, 3.05, 8)),
      timberMat
    );
    enableShadows(shinbashira);
    group.add(shinbashira);
    parts.push({
      obj: shinbashira,
      assembledPos: new THREE.Vector3(0, 1.88, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.4, 0.2, -1.6),
      scatteredRot: new THREE.Euler(Math.PI * 0.5, 0.4, 0),
      stage: 1,
      delay: 0.14,
      arcLift: 2.0,
    });

    const tierConfigs = [
      { half: 0.72, h: 0.68, y: 0.7, roofSpan: 2.38, eaveY: 1.06 },
      { half: 0.58, h: 0.62, y: 1.44, roofSpan: 1.98, eaveY: 1.78 },
      { half: 0.45, h: 0.54, y: 2.12, roofSpan: 1.56, eaveY: 2.44 },
    ];

    tierConfigs.forEach((tc, tIdx) => {
      const frameGroup = new THREE.Group();
      const colGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.055, tc.h, 10));
      const bktLow = trackGeo(new RoundedBoxGeometry(0.16, 0.06, 0.16, 1, 0.01));
      const bktHigh = trackGeo(new RoundedBoxGeometry(0.26, 0.06, 0.26, 1, 0.01));
      [
        [-tc.half, -tc.half],
        [tc.half, -tc.half],
        [-tc.half, tc.half],
        [tc.half, tc.half],
      ].forEach(([cx, cz]) => {
        const col = new THREE.Mesh(colGeo, vermilionLacquerMat);
        col.position.set(cx, 0, cz);
        const bl = new THREE.Mesh(bktLow, timberMat);
        bl.position.set(cx, tc.h * 0.5 + 0.03, cz);
        const bh = new THREE.Mesh(bktHigh, vermilionLacquerMat);
        bh.position.set(cx, tc.h * 0.5 + 0.09, cz);
        frameGroup.add(col, bl, bh);
      });
      enableShadows(frameGroup);
      group.add(frameGroup);
      const sc = scatterInRing(tIdx, 3, 1, 0.16, 0.25);
      parts.push({
        obj: frameGroup,
        assembledPos: new THREE.Vector3(0, tc.y, 0),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 1,
        delay: 0.2 + tIdx * 0.05,
        arcLift: 1.95 + tIdx * 0.25,
      });

      // Stage 2: Shoji lattice screen walls strictly inset inside columns
      const wallGroup = new THREE.Group();
      const innerW = tc.half * 1.84;
      const shojiBox = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(innerW, tc.h * 0.92, innerW, 1, 0.015)),
        shojiPaperMat
      );
      wallGroup.add(shojiBox);
      const mullionGeo = trackGeo(new THREE.BoxGeometry(0.025, tc.h * 0.94, innerW + 0.02));
      [-innerW * 0.26, 0, innerW * 0.26].forEach((mx) => {
        const mZ = new THREE.Mesh(mullionGeo, tarredPineMat);
        mZ.position.x = mx;
        const mX = new THREE.Mesh(mullionGeo, tarredPineMat);
        mX.rotation.y = Math.PI * 0.5;
        mX.position.z = mx;
        wallGroup.add(mZ, mX);
      });
      if (tIdx === 0) {
        const doorFrame = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.42, 0.52, 0.06, 1, 0.01)),
          tarredPineMat
        );
        doorFrame.position.set(0, -0.06, innerW * 0.5 + 0.02);
        wallGroup.add(doorFrame);
      }
      enableShadows(wallGroup);
      group.add(wallGroup);
      const scW = scatterInRing(tIdx, 3, 2, 0.26, 0.55);
      parts.push({
        obj: wallGroup,
        assembledPos: new THREE.Vector3(0, tc.y, 0),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: scW.pos,
        scatteredRot: new THREE.Euler(0, scW.rot.y, 0),
        stage: 2,
        delay: 0.42 + tIdx * 0.045,
        arcLift: 2.15 + tIdx * 0.2,
      });

      // Stage 3: Sweeping curved Pagoda Roof with upturned corner eaves + rafters
      const roofGroup = new THREE.Group();
      const s = tc.roofSpan;
      const lowerEave = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(s * 0.78, 0.28, 4)),
        slateRoofMat
      );
      lowerEave.rotation.y = Math.PI * 0.25;
      lowerEave.position.y = 0.14;
      const upperPitch = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(s * 0.52, 0.34, 4)),
        slateRoofMat
      );
      upperPitch.rotation.y = Math.PI * 0.25;
      upperPitch.position.y = 0.28;
      roofGroup.add(lowerEave, upperPitch);

      // 4 upturned curved corner ridge spars
      const cornerSparGeo = trackGeo(new RoundedBoxGeometry(0.05, 0.055, s * 0.78, 1, 0.01));
      const tipGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.16, 6));
      for (let c = 0; c < 4; c++) {
        const ca = (c * Math.PI) / 2 + Math.PI * 0.25;
        const spar = new THREE.Mesh(cornerSparGeo, tarredPineMat);
        spar.position.set(Math.cos(ca) * s * 0.22, 0.19, Math.sin(ca) * s * 0.22);
        spar.rotation.y = -ca + Math.PI * 0.5;
        spar.rotation.x = 0.24;
        const tip = new THREE.Mesh(tipGeo, goldFoilMat);
        tip.position.set(Math.cos(ca) * s * 0.52, 0.1, Math.sin(ca) * s * 0.52);
        tip.rotation.set(Math.sin(ca) * 0.5, 0, -Math.cos(ca) * 0.5);
        roofGroup.add(spar, tip);
      }
      enableShadows(roofGroup);
      group.add(roofGroup);
      const scR = scatterInRing(tIdx, 4, 3, 0.08, 0.7);
      parts.push({
        obj: roofGroup,
        assembledPos: new THREE.Vector3(0, tc.eaveY, 0),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: scR.pos,
        scatteredRot: new THREE.Euler(0, scR.rot.y, 0),
        stage: 3,
        delay: 0.62 + tIdx * 0.04,
        arcLift: 2.55 + tIdx * 0.25,
      });
    });

    // Bronze 9-ring Sōrin finial spire
    const sorinGroup = new THREE.Group();
    const dewBasin = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.28, 0.08, 0.28, 2, 0.015)),
      goldFoilMat
    );
    const mast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.025, 0.055, 0.92, 10)),
      goldFoilMat
    );
    mast.position.y = 0.46;
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.085, 0.016, 6, 16));
    ringGeo.rotateX(Math.PI * 0.5);
    for (let r = 0; r < 6; r++) {
      const ring = new THREE.Mesh(ringGeo, goldFoilMat);
      ring.position.y = 0.22 + r * 0.085;
      ring.scale.setScalar(1 - r * 0.07);
      sorinGroup.add(ring);
    }
    const sacredJewel = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.06, 1)),
      goldFoilMat
    );
    sacredJewel.position.y = 0.94;
    sorinGroup.add(dewBasin, mast, sacredJewel);
    enableShadows(sorinGroup);
    group.add(sorinGroup);
    parts.push({
      obj: sorinGroup,
      assembledPos: new THREE.Vector3(0, 2.86, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(0.45, 0.06, 3.85),
      scatteredRot: new THREE.Euler(Math.PI * 0.5, 0.3, 0),
      stage: 3,
      delay: 0.76,
      arcLift: 3.35,
    });

    const pagodaWarmLight = new THREE.PointLight(0xffb454, 0, 5.2, 2);
    pagodaWarmLight.position.set(0, 1.3, 1.2);
    group.add(pagodaWarmLight);

    return {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        const glow = Math.max(0, (assemblyFactor - 0.5) / 0.5);
        shojiPaperMat.emissiveIntensity = 0.18 + glow * 0.32;
        lanternGlowMat.emissiveIntensity = 0.45 + glow * (0.65 + Math.sin(elapsed * 4) * 0.08);
        pagodaWarmLight.intensity = glow * 1.45;
      },
    };
  };

  // =========================================================================
  // EPOCH 4 (V): 1050 AD — Nordic Viking Longhouse (Stave Ribs & Dragon Finials)
  // =========================================================================
  const buildEpoch3 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    const plinth = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.38, 0.22, 3.66, 3, 0.04)),
      basaltStoneMat
    );
    enableShadows(plinth);
    group.add(plinth);
    parts.push({
      obj: plinth,
      assembledPos: new THREE.Vector3(0, 0.11, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.3, 0.11, 1.4),
      scatteredRot: new THREE.Euler(0, 0.35, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.85,
    });

    // Ribs calibrated strictly INSIDE side walls (±0.94) and strictly BELOW slate roof slopes (apex 1.95 vs roof 2.24)
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.94, 0, 0),
      new THREE.Vector3(-0.88, 0.68, 0),
      new THREE.Vector3(-0.46, 1.24, 0),
      new THREE.Vector3(0, 1.74, 0),
      new THREE.Vector3(0.46, 1.24, 0),
      new THREE.Vector3(0.88, 0.68, 0),
      new THREE.Vector3(0.94, 0, 0),
    ]);
    const ribGeo = trackGeo(new THREE.TubeGeometry(ribCurve, 24, 0.058, 8, false));

    for (let i = 0; i < 5; i++) {
      const zPos = -1.3 + i * 0.65;
      const rib = new THREE.Mesh(ribGeo, tarredPineMat);
      enableShadows(rib);
      group.add(rib);
      const sc = scatterInRing(i, 5, 1, 0.1, 0.1);
      parts.push({
        obj: rib,
        assembledPos: new THREE.Vector3(0, 0.21, zPos),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0.15),
        stage: 1,
        delay: 0.16 + i * 0.036,
        arcLift: 2.0,
      });
    }

    // Side hull plank walls sitting cleanly OUTSIDE arch legs (x = ±1.06) + Mounted Viking Shields
    const sideGeo = trackGeo(new RoundedBoxGeometry(0.14, 0.86, 3.32, 2, 0.025));
    const shieldRimGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18));
    shieldRimGeo.rotateZ(Math.PI * 0.5);
    const shieldBossGeo = trackGeo(new THREE.SphereGeometry(0.065, 10, 8));
    [-1, 1].forEach((side, i) => {
      const wallGroup = new THREE.Group();
      const wall = new THREE.Mesh(sideGeo, timberMat);
      wallGroup.add(wall);
      [-0.78, 0.0, 0.78].forEach((sz) => {
        const shield = new THREE.Mesh(shieldRimGeo, i === 0 ? terracottaMat : slateRoofMat);
        shield.position.set(side * 0.088, 0.06, sz);
        const boss = new THREE.Mesh(shieldBossGeo, goldFoilMat);
        boss.position.set(side * 0.105, 0.06, sz);
        wallGroup.add(shield, boss);
      });
      enableShadows(wallGroup);
      group.add(wallGroup);
      const sc = scatterInRing(i, 4, 2, 0.12, 0.4);
      parts.push({
        obj: wallGroup,
        assembledPos: new THREE.Vector3(side * 1.06, 0.63, 0),
        assembledRot: new THREE.Euler(0, 0, -side * 0.05),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 2,
        delay: 0.4 + i * 0.05,
        arcLift: 1.9,
      });
    });

    // Carved Front & Back Stave-Plank Gable End Walls + Framed Viking Portal
    const vikingGableShape = new THREE.Shape();
    vikingGableShape.moveTo(-1.02, 0);
    vikingGableShape.lineTo(1.02, 0);
    vikingGableShape.lineTo(0, 1.18);
    vikingGableShape.closePath();
    const vikingGableGeo = trackGeo(
      new THREE.ExtrudeGeometry(vikingGableShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      })
    );
    vikingGableGeo.translate(0, 0, -0.06);

    [-1, 1].forEach((endSign, i) => {
      const endGroup = new THREE.Group();
      const upperGable = new THREE.Mesh(vikingGableGeo, timberMat);
      upperGable.position.y = 0.82;
      if (endSign === -1) {
        const lowerWall = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(2.04, 0.84, 0.12, 2, 0.02)),
          timberMat
        );
        lowerWall.position.y = 0.42;
        endGroup.add(lowerWall);
      } else {
        const jambL = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.68, 0.84, 0.12, 2, 0.02)),
          timberMat
        );
        jambL.position.set(-0.68, 0.42, 0);
        const jambR = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.68, 0.84, 0.12, 2, 0.02)),
          timberMat
        );
        jambR.position.set(0.68, 0.42, 0);
        const portalBeam = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.76, 0.14, 0.18, 2, 0.02)),
          tarredPineMat
        );
        portalBeam.position.set(0, 0.78, 0.02);
        endGroup.add(jambL, jambR, portalBeam);
      }
      endGroup.add(upperGable);
      enableShadows(endGroup);
      group.add(endGroup);

      const sc = scatterInRing(i + 2, 4, 2, 0.12, 0.85);
      parts.push({
        obj: endGroup,
        assembledPos: new THREE.Vector3(0, 0.21, endSign * 1.62),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 2,
        delay: 0.48 + i * 0.04,
        arcLift: 2.05,
      });
    });

    // Beveled Staggered Slate Keel Roof Slopes seated cleanly ABOVE ribs
    const roofGeo = trackGeo(new RoundedBoxGeometry(1.62, 0.11, 3.64, 2, 0.025));
    [-1, 1].forEach((side, i) => {
      const roof = new THREE.Mesh(roofGeo, slateRoofMat);
      enableShadows(roof);
      group.add(roof);
      const sc = scatterInRing(i, 4, 3, 0.08, 0.8);
      parts.push({
        obj: roof,
        assembledPos: new THREE.Vector3(side * 0.58, 1.64, 0),
        assembledRot: new THREE.Euler(0, 0, -side * 0.86),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 3,
        delay: 0.6 + i * 0.045,
        arcLift: 2.55,
      });
    });

    // Chamfered Dragon-Prow Ridge Beam & Crossed Gable Finials
    const ridge = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.16, 0.18, 3.92, 2, 0.025)),
      tarredPineMat
    );
    enableShadows(ridge);
    group.add(ridge);
    parts.push({
      obj: ridge,
      assembledPos: new THREE.Vector3(0, 2.26, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(3.4, 0.09, -2.0),
      scatteredRot: new THREE.Euler(0, 0.55, 0),
      stage: 3,
      delay: 0.7,
      arcLift: 2.8,
    });

    // Sculpted Curved Norse Dragon-Prow Ridge Finials
    const dragonShape = new THREE.Shape();
    dragonShape.moveTo(-0.06, 0);
    dragonShape.lineTo(0.08, 0);
    dragonShape.quadraticCurveTo(0.24, 0.28, 0.16, 0.56);
    dragonShape.lineTo(0.26, 0.62);
    dragonShape.lineTo(0.05, 0.68);
    dragonShape.quadraticCurveTo(-0.04, 0.42, -0.06, 0);
    const dragonGeo = trackGeo(
      new THREE.ExtrudeGeometry(dragonShape, {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      })
    );
    dragonGeo.translate(0, 0, -0.03);
    [-1, 1].forEach((side, i) => {
      const finial = new THREE.Mesh(dragonGeo, goldFoilMat);
      enableShadows(finial);
      group.add(finial);
      const sc = scatterInRing(i + 2, 4, 3, 0.12, 0.2);
      parts.push({
        obj: finial,
        assembledPos: new THREE.Vector3(0, 2.24, side * 1.84),
        assembledRot: new THREE.Euler(0, side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 3,
        delay: 0.75 + i * 0.02,
        arcLift: 2.95,
      });
    });

    const hallLight = new THREE.PointLight(0xff9838, 0, 5.2, 2);
    hallLight.position.set(0, 0.9, 0.4);
    group.add(hallLight);

    const flameMat3 = trackMat(createFlameShaderMaterial());
    const hallFlameGeo = trackGeo(new THREE.PlaneGeometry(0.55, 0.74, 4, 8));
    hallFlameGeo.translate(0, 0.37, 0);
    const hallFlameA = new THREE.Mesh(hallFlameGeo, flameMat3);
    const hallFlameB = new THREE.Mesh(hallFlameGeo, flameMat3);
    hallFlameB.rotation.y = Math.PI * 0.5;
    hallFlameA.position.set(0, 0.22, 0.2);
    hallFlameB.position.set(0, 0.22, 0.2);
    group.add(hallFlameA, hallFlameB);

    // Ridge Smoke Vent Hood + Curling Longhouse Hearth Smoke Plume
    const ventHood = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.32, 0.16, 0.42, 2, 0.025)),
      tarredPineMat
    );
    ventHood.position.set(0, 2.38, -0.25);
    enableShadows(ventHood);
    group.add(ventHood);
    const smokeMat3 = trackMat(createSmokePlumeShaderMaterial());
    const smokeGeo3 = trackGeo(new THREE.PlaneGeometry(0.42, 1.32, 6, 10));
    smokeGeo3.translate(0, 0.66, 0);
    const smokeA3 = new THREE.Mesh(smokeGeo3, smokeMat3);
    const smokeB3 = new THREE.Mesh(smokeGeo3, smokeMat3);
    smokeB3.rotation.y = Math.PI * 0.5;
    smokeA3.position.set(0, 2.42, -0.25);
    smokeB3.position.set(0, 2.42, -0.25);
    group.add(smokeA3, smokeB3);

    // Timber porch step + side wooden bench & bound oak provision barrel
    const vikingDeckProp = new THREE.Group();
    const porchStep = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.95, 0.12, 0.34, 2, 0.02)),
      timberMat
    );
    porchStep.position.set(0, 0.06, 1.98);
    const barrelBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.13, 0.36, 12)),
      timberMat
    );
    barrelBody.position.set(1.36, 0.18, 1.12);
    const hoopGeo = trackGeo(new THREE.TorusGeometry(0.142, 0.012, 6, 14));
    hoopGeo.rotateX(Math.PI * 0.5);
    [-0.1, 0.1].forEach((hy) => {
      const hoop = new THREE.Mesh(hoopGeo, wroughtIronMat);
      hoop.position.set(1.36, 0.18 + hy, 1.12);
      vikingDeckProp.add(hoop);
    });
    vikingDeckProp.add(porchStep, barrelBody);
    enableShadows(vikingDeckProp);
    group.add(vikingDeckProp);
    parts.push({
      obj: vikingDeckProp,
      assembledPos: new THREE.Vector3(0, 0, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.2, 0.0, 2.35),
      scatteredRot: new THREE.Euler(0, 0.5, 0),
      stage: 3,
      delay: 0.77,
      arcLift: 1.15,
    });

    return {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        const glow = Math.max(0, (assemblyFactor - 0.5) / 0.5);
        hallLight.intensity = glow * (2.35 + Math.sin(elapsed * 8) * 0.25);
        flameMat3.uniforms.uTime.value = elapsed + 2.5;
        flameMat3.uniforms.uIntensity.value = glow * 0.95;
        smokeMat3.uniforms.uTime.value = elapsed + 3.1;
        smokeMat3.uniforms.uOpacity.value = glow * 0.24;
      },
    };
  };

  // =========================================================================
  // EPOCH 4: XIII c. — Gothic Stone Vault, Flying Buttresses & Tracery Rose
  // =========================================================================
  const buildEpoch4 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    const plinth = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.92, 0.24, 3.16, 3, 0.04)),
      gothicLimestoneMat
    );
    enableShadows(plinth);
    group.add(plinth);
    parts.push({
      obj: plinth,
      assembledPos: new THREE.Vector3(0, 0.12, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.35, 0.12, -1.35),
      scatteredRot: new THREE.Euler(0, 0.3, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.85,
    });

    // Sculpted Gothic Nave with Side Aisle Shoulders, Framed Clerestory Lancets & Stepped Oak Portal
    const naveGroup = new THREE.Group();
    const naveCore = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(1.42, 2.38, 2.42, 3, 0.04)),
      gothicLimestoneMat
    );
    const aisleBase = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(1.94, 0.88, 2.26, 2, 0.03)),
      gothicLimestoneMat
    );
    aisleBase.position.y = -0.74;

    // Stepped Limestone Portal Surround + Recessed Oak Double Doors
    const portalArch = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.74, 1.02, 0.14, 2, 0.03)),
      gothicLimestoneMat
    );
    portalArch.position.set(0, -0.7, 1.21);
    const portalDoors = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.48, 0.84, 0.06, 2, 0.015)),
      tarredPineMat
    );
    portalDoors.position.set(0, -0.78, 1.27);

    // Framed Pointed-Arch Stained Glass Lancets centered strictly BETWEEN buttress bays (z = ±0.43, never overlapping z = ±0.86!)
    const lancetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f2557,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.15,
      })
    );
    const lancetFrameGeo = trackGeo(new RoundedBoxGeometry(0.08, 0.82, 0.28, 2, 0.015));
    const lancetGlassGeo = trackGeo(new RoundedBoxGeometry(0.095, 0.7, 0.18, 1, 0.01));
    const lancetMullionGeo = trackGeo(new THREE.BoxGeometry(0.105, 0.72, 0.022));
    [-0.71, 0.71].forEach((lx) => {
      [-0.43, 0.43].forEach((lz) => {
        const frame = new THREE.Mesh(lancetFrameGeo, gothicLimestoneMat);
        frame.position.set(lx, 0.44, lz);
        const glass = new THREE.Mesh(lancetGlassGeo, lancetMat);
        glass.position.set(lx, 0.44, lz);
        const mullion = new THREE.Mesh(lancetMullionGeo, gothicLimestoneMat);
        mullion.position.set(lx, 0.44, lz);
        naveGroup.add(frame, glass, mullion);
      });
    });

    naveGroup.add(naveCore, aisleBase, portalArch, portalDoors);
    enableShadows(naveGroup);
    group.add(naveGroup);
    parts.push({
      obj: naveGroup,
      assembledPos: new THREE.Vector3(0, 1.42, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.8, 0.72, -1.65),
      scatteredRot: new THREE.Euler(0, 0.7, 0),
      stage: 2,
      delay: 0.4,
      arcLift: 2.2,
    });

    // Exterior Flying Buttress Piers & Arches positioned at z = ±0.86 (cleanly clear of lancets at ±0.43!)
    const pierBodyGeo = trackGeo(new RoundedBoxGeometry(0.28, 1.92, 0.32, 2, 0.03));
    const pinnacleGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.48, 4));
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.1, 0, 0),
      new THREE.Vector3(-0.34, 0.36, 0),
      new THREE.Vector3(-0.62, 0.56, 0),
    ]);
    const archGeo = trackGeo(new THREE.TubeGeometry(archCurve, 16, 0.068, 8, false));

    const buttressCoords: [number, number][] = [
      [1.34, 0.86],
      [1.34, -0.86],
      [-1.34, 0.86],
      [-1.34, -0.86],
    ];
    buttressCoords.forEach(([x, z], i) => {
      const pierGroup = new THREE.Group();
      const pier = new THREE.Mesh(pierBodyGeo, gothicLimestoneMat);
      const pinnacle = new THREE.Mesh(pinnacleGeo, gothicLimestoneMat);
      pinnacle.position.y = 1.18;
      pinnacle.rotation.y = Math.PI * 0.25;
      // Projecting stone gargoyle waterspout
      const gargoyle = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.24, 0.09, 0.09, 1, 0.015)),
        gothicLimestoneMat
      );
      const sideSign = x > 0 ? 1 : -1;
      gargoyle.position.set(sideSign * 0.2, 0.88, 0);
      pierGroup.add(pier, pinnacle, gargoyle);
      enableShadows(pierGroup);
      group.add(pierGroup);

      const sc1 = scatterInRing(i, 4, 1, 0.16, 0.15);
      parts.push({
        obj: pierGroup,
        assembledPos: new THREE.Vector3(x, 1.18, z),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc1.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc1.rot.y, 0),
        stage: 1,
        delay: 0.16 + i * 0.035,
        arcLift: 2.0,
      });

      const arch = new THREE.Mesh(archGeo, gothicLimestoneMat);
      enableShadows(arch);
      group.add(arch);
      const sc2 = scatterInRing(i, 4, 2, 0.1, 0.85);
      parts.push({
        obj: arch,
        assembledPos: new THREE.Vector3(x, 1.72, z),
        assembledRot: new THREE.Euler(0, x < 0 ? Math.PI : 0, 0),
        scatteredPos: sc2.pos,
        scatteredRot: new THREE.Euler(0, sc2.rot.y, 0),
        stage: 2,
        delay: 0.48 + i * 0.03,
        arcLift: 2.35,
      });
    });

    // Detailed 12-Spoke Tracery Stained-Glass Rose Window
    const roseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x16388c,
        emissive: 0x2563eb,
        emissiveIntensity: 0.48,
        roughness: 0.2,
        metalness: 0.15,
      })
    );
    const roseInnerMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.2,
      })
    );
    const roseGroup = new THREE.Group();
    const roseGlass = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24)),
      roseMat
    );
    roseGlass.rotation.x = Math.PI * 0.5;
    const roseJewelCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.072, 16)),
      roseInnerMat
    );
    roseJewelCore.rotation.x = Math.PI * 0.5;
    const roseRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.43, 0.045, 10, 28)),
      gothicLimestoneMat
    );
    const roseSpokeGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.82, 0.08));
    roseGroup.add(roseGlass, roseJewelCore, roseRim);
    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(roseSpokeGeo, gothicLimestoneMat);
      sp.rotation.z = (s / 6) * Math.PI;
      roseGroup.add(sp);
    }
    enableShadows(roseGroup);
    group.add(roseGroup);
    parts.push({
      obj: roseGroup,
      assembledPos: new THREE.Vector3(0, 1.98, 1.24),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-1.6, 0.1, 3.35),
      scatteredRot: new THREE.Euler(Math.PI * 0.5, 0.4, 0),
      stage: 2,
      delay: 0.58,
      arcLift: 2.35,
    });

    // Matching Limestone Gable Pediment Walls + Two Beveled Staggered-Slate Roof Slopes (clean UVs, zero stretching!)
    const gableWallShape = new THREE.Shape();
    gableWallShape.moveTo(-0.7, 0);
    gableWallShape.lineTo(0.7, 0);
    gableWallShape.lineTo(0, 1.02);
    gableWallShape.closePath();
    const gableWallGeo = trackGeo(
      new THREE.ExtrudeGeometry(gableWallShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    gableWallGeo.translate(0, 0, -0.07);

    const roofUnitGroup = new THREE.Group();
    [-1.13, 1.13].forEach((gz) => {
      const gableWall = new THREE.Mesh(gableWallGeo, gothicLimestoneMat);
      gableWall.position.set(0, 0, gz);
      roofUnitGroup.add(gableWall);
    });
    const gothicSlopeGeo = trackGeo(new RoundedBoxGeometry(1.38, 0.09, 2.58, 2, 0.02));
    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(gothicSlopeGeo, slateRoofMat);
      slope.position.set(side * 0.4, 0.54, 0);
      slope.rotation.z = -side * 0.94;
      roofUnitGroup.add(slope);
    });
    const gothicRidge = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.12, 0.12, 2.66, 2, 0.02)),
      gothicLimestoneMat
    );
    gothicRidge.position.set(0, 1.07, 0);
    roofUnitGroup.add(gothicRidge);

    const parapetGeo = trackGeo(new RoundedBoxGeometry(0.08, 0.14, 2.44, 2, 0.015));
    [-0.69, 0.69].forEach((px) => {
      const rail = new THREE.Mesh(parapetGeo, gothicLimestoneMat);
      rail.position.set(px, 0.06, 0);
      roofUnitGroup.add(rail);
    });

    enableShadows(roofUnitGroup);
    group.add(roofUnitGroup);
    parts.push({
      obj: roofUnitGroup,
      assembledPos: new THREE.Vector3(0, 2.6, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(3.1, 0.2, 2.4),
      scatteredRot: new THREE.Euler(0, 0.6, 0),
      stage: 3,
      delay: 0.66,
      arcLift: 3.15,
    });

    const spireGroup = new THREE.Group();
    const lanternBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.28, 8)),
      gothicLimestoneMat
    );
    lanternBase.position.y = -0.62;
    const spireCone = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.2, 1.52, 8)),
      slateRoofMat
    );
    const crossVert = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.24, 0.03)),
      goldFoilMat
    );
    crossVert.position.y = 0.86;
    const crossHoriz = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.028, 0.03)),
      goldFoilMat
    );
    crossHoriz.position.y = 0.89;
    spireGroup.add(lanternBase, spireCone, crossVert, crossHoriz);
    enableShadows(spireGroup);
    group.add(spireGroup);
    parts.push({
      obj: spireGroup,
      assembledPos: new THREE.Vector3(0, 4.26, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(0.4, 0.25, -3.75),
      scatteredRot: new THREE.Euler(Math.PI * 0.5, 0.5, 0),
      stage: 3,
      delay: 0.74,
      arcLift: 3.55,
    });

    const roseLight = new THREE.PointLight(0x60a5fa, 0, 4.8, 2);
    roseLight.position.set(0, 1.95, 1.6);
    group.add(roseLight);

    const roseBlueRayMat = trackMat(createGodRayMaterial(0x60a5fa, 0.0));
    const roseGoldRayMat = trackMat(createGodRayMaterial(0xfbbf24, 0.0));
    const roseRayGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.98, 3.2, 16, 1, true));
    const roseRayBlue = new THREE.Mesh(roseRayGeo, roseBlueRayMat);
    roseRayBlue.position.set(-0.22, 1.15, 2.02);
    roseRayBlue.rotation.set(0.65, 0, 0.14);
    const roseRayGold = new THREE.Mesh(roseRayGeo, roseGoldRayMat);
    roseRayGold.position.set(0.22, 1.15, 2.02);
    roseRayGold.rotation.set(0.65, 0, -0.14);
    group.add(roseRayBlue, roseRayGold);

    return {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        const glow = Math.max(0, (assemblyFactor - 0.5) / 0.5);
        roseMat.emissiveIntensity = 0.25 + glow * (0.48 + Math.sin(elapsed * 2) * 0.12);
        roseLight.intensity = glow * 1.4;
        const rayVis = Math.max(0, (assemblyFactor - 0.74) / 0.26);
        roseBlueRayMat.uniforms.uOpacity.value = rayVis * 0.16;
        roseGoldRayMat.uniforms.uOpacity.value = rayVis * 0.14;
      },
    };
  };

  // =========================================================================
  // EPOCH 5: 1889 AD — Industrial Double-Chord Lattice Truss & Glass Vault
  // =========================================================================
  const buildEpoch5 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    const masonryBaseGroup = new THREE.Group();
    const masonryFloor = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.96, 0.24, 3.36, 3, 0.035)),
      basaltStoneMat
    );
    const masonryTrim = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(3.04, 0.07, 3.44, 2, 0.02)),
      gothicLimestoneMat
    );
    masonryTrim.position.y = 0.11;
    const tileInlay = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.38, 0.03, 2.76, 1, 0.01)),
      terracottaMat
    );
    tileInlay.position.y = 0.145;
    masonryBaseGroup.add(masonryFloor, masonryTrim, tileInlay);
    enableShadows(masonryBaseGroup);
    group.add(masonryBaseGroup);
    parts.push({
      obj: masonryBaseGroup,
      assembledPos: new THREE.Vector3(0, 0.14, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.35, 0.14, 1.5),
      scatteredRot: new THREE.Euler(0, 0.3, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.85,
    });

    // Double-chord riveted parabolic wrought-iron lattice arch
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.35, 0, 0),
      new THREE.Vector3(-1.28, 1.28, 0),
      new THREE.Vector3(-0.78, 2.2, 0),
      new THREE.Vector3(0, 2.54, 0),
      new THREE.Vector3(0.78, 2.2, 0),
      new THREE.Vector3(1.28, 1.28, 0),
      new THREE.Vector3(1.35, 0, 0),
    ]);
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.2, 0, 0),
      new THREE.Vector3(-1.14, 1.2, 0),
      new THREE.Vector3(-0.68, 2.02, 0),
      new THREE.Vector3(0, 2.34, 0),
      new THREE.Vector3(0.68, 2.02, 0),
      new THREE.Vector3(1.14, 1.2, 0),
      new THREE.Vector3(1.2, 0, 0),
    ]);
    const outerGeo = trackGeo(new THREE.TubeGeometry(outerCurve, 28, 0.042, 8, false));
    const innerGeo = trackGeo(new THREE.TubeGeometry(innerCurve, 28, 0.036, 8, false));
    const strutGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6));
    const shoeGeo = trackGeo(new RoundedBoxGeometry(0.24, 0.14, 0.22, 2, 0.02));

    for (let i = 0; i < 5; i++) {
      const z = -1.3 + i * 0.65;
      const trussGroup = new THREE.Group();
      trussGroup.add(new THREE.Mesh(outerGeo, wroughtIronMat));
      trussGroup.add(new THREE.Mesh(innerGeo, wroughtIronMat));
      [-1.27, 1.27].forEach((sx) => {
        const shoe = new THREE.Mesh(shoeGeo, wroughtIronMat);
        shoe.position.set(sx, 0.06, 0);
        trussGroup.add(shoe);
      });
      for (let k = 1; k < 10; k++) {
        const u = k / 10;
        const pO = outerCurve.getPoint(u);
        const pI = innerCurve.getPoint(u);
        const strut = new THREE.Mesh(strutGeo, wroughtIronMat);
        strut.position.copy(pO).lerp(pI, 0.5);
        strut.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          pO.clone().sub(pI).normalize()
        );
        trussGroup.add(strut);
      }
      enableShadows(trussGroup);
      group.add(trussGroup);

      const sc = scatterInRing(i, 5, 1, 0.1, 0.2);
      parts.push({
        obj: trussGroup,
        assembledPos: new THREE.Vector3(0, 0.26, z),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 1,
        delay: 0.16 + i * 0.036,
        arcLift: 2.1,
      });
    }

    // 3 Longitudinal Purlin Girders seated strictly ON TOP of outer chord + Glazed Apex Skylight Monitor
    const purlinGeo = trackGeo(new RoundedBoxGeometry(0.08, 0.08, 2.86, 2, 0.015));
    [
      [0, 2.84],
      [-0.86, 2.42],
      [0.86, 2.42],
    ].forEach(([px, py], i) => {
      const purlinObj = new THREE.Group();
      const purlin = new THREE.Mesh(purlinGeo, wroughtIronMat);
      purlinObj.add(purlin);
      if (i === 0) {
        const monitorCap = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.32, 0.12, 2.24, 2, 0.02)),
          pavilionGlassMat
        );
        monitorCap.position.y = 0.09;
        const monitorCrown = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.06, 0.04, 2.32, 1, 0.01)),
          wroughtIronMat
        );
        monitorCrown.position.y = 0.16;
        purlinObj.add(monitorCap, monitorCrown);
      }
      enableShadows(purlinObj);
      group.add(purlinObj);
      const sc = scatterInRing(i, 3, 2, 0.06, 0.45);
      parts.push({
        obj: purlinObj,
        assembledPos: new THREE.Vector3(px, py, 0),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 2,
        delay: 0.42 + i * 0.04,
        arcLift: 2.35,
      });
    });

    // Vaulted Glass Canopy Barrel Shell + Side Glazing + Upper Arched End Lunette Fanlights
    const glassVaultGroup = new THREE.Group();
    const glassVaultGeo = trackGeo(
      new THREE.CylinderGeometry(1.38, 1.38, 2.74, 24, 1, true, -Math.PI * 0.48, Math.PI * 0.96)
    );
    glassVaultGeo.rotateZ(Math.PI * 0.5);
    glassVaultGeo.rotateY(Math.PI * 0.5);
    const glassVault = new THREE.Mesh(glassVaultGeo, pavilionGlassMat);
    glassVault.renderOrder = 2;
    glassVaultGroup.add(glassVault);

    // Side glazed infill bays between lower truss legs (y = -1.16..0.0 relative to 1.44 -> world 0.28..1.44)
    const sideGlassGeo = trackGeo(new THREE.PlaneGeometry(2.68, 1.12));
    [-1.29, 1.29].forEach((sx) => {
      const sideGlass = new THREE.Mesh(sideGlassGeo, pavilionGlassMat);
      sideGlass.position.set(sx, -0.58, 0);
      sideGlass.rotation.y = Math.PI * 0.5;
      sideGlass.renderOrder = 2;
      glassVaultGroup.add(sideGlass);
    });

    // Upper Lunette Fanlights + Lower Glazed Exhibition Entry Portal Framing
    const fanGlassGeo = trackGeo(new THREE.CircleGeometry(1.24, 24, 0, Math.PI));
    const fanRimGeo = trackGeo(new THREE.TorusGeometry(1.25, 0.028, 8, 28, Math.PI));
    const fanSpokeGeo = trackGeo(new THREE.BoxGeometry(0.026, 1.24, 0.026));
    const fanTransomGeo = trackGeo(new THREE.BoxGeometry(2.54, 0.04, 0.04));
    const portalMullionGeo = trackGeo(new THREE.BoxGeometry(0.045, 1.14, 0.045));
    const portalSidePaneGeo = trackGeo(new THREE.PlaneGeometry(0.74, 1.12));
    [-1.32, 1.32].forEach((fz) => {
      const lunette = new THREE.Mesh(fanGlassGeo, pavilionGlassMat);
      lunette.position.set(0, 0.0, fz);
      lunette.renderOrder = 2;
      const fanRim = new THREE.Mesh(fanRimGeo, wroughtIronMat);
      fanRim.position.set(0, 0.0, fz);
      const transom = new THREE.Mesh(fanTransomGeo, wroughtIronMat);
      transom.position.set(0, 0.0, fz);
      glassVaultGroup.add(lunette, fanRim, transom);
      [-0.48, 0.48].forEach((mx) => {
        const mullion = new THREE.Mesh(portalMullionGeo, wroughtIronMat);
        mullion.position.set(mx, -0.58, fz);
        glassVaultGroup.add(mullion);
      });
      [-0.86, 0.86].forEach((px) => {
        const pane = new THREE.Mesh(portalSidePaneGeo, pavilionGlassMat);
        pane.position.set(px, -0.58, fz);
        pane.renderOrder = 2;
        glassVaultGroup.add(pane);
      });
      for (let s = 0; s <= 4; s++) {
        const angle = -Math.PI * 0.4 + (s / 4) * Math.PI * 0.8;
        const spoke = new THREE.Mesh(fanSpokeGeo, wroughtIronMat);
        spoke.position.set(Math.sin(angle) * 0.62, Math.cos(angle) * 0.62, fz);
        spoke.rotation.z = -angle;
        glassVaultGroup.add(spoke);
      }
    });

    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.28,
      })
    );

    // Exhibition Station Clock Medallion on front lunette + Twin Promenade Lamps
    const clockGroup = new THREE.Group();
    const clockRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.18, 0.022, 8, 20)),
      goldFoilMat
    );
    const clockDial = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 18)),
      bulbMat
    );
    clockDial.rotation.x = Math.PI * 0.5;
    clockGroup.add(clockRim, clockDial);
    clockGroup.position.set(0, 0.42, 1.35);
    glassVaultGroup.add(clockGroup);

    group.add(glassVaultGroup);
    parts.push({
      obj: glassVaultGroup,
      assembledPos: new THREE.Vector3(0, 1.44, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(3.2, 0.15, 2.1),
      scatteredRot: new THREE.Euler(0, 0.65, 0),
      stage: 3,
      delay: 0.62,
      arcLift: 2.75,
    });

    // Twin cast-iron promenade entrance lamps outside front portal
    const streetLampPostGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.045, 0.96, 8));
    const streetLampGlobeGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 8));
    [-1.24, 1.24].forEach((lx, li) => {
      const sLamp = new THREE.Group();
      const post = new THREE.Mesh(streetLampPostGeo, wroughtIronMat);
      post.position.y = 0.48;
      const globe = new THREE.Mesh(streetLampGlobeGeo, bulbMat);
      globe.position.y = 1.02;
      sLamp.add(post, globe);
      enableShadows(sLamp);
      group.add(sLamp);
      const sc = scatterInRing(li, 3, 3, 0.04, 1.1);
      parts.push({
        obj: sLamp,
        assembledPos: new THREE.Vector3(lx, 0.24, 1.56),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 3,
        delay: 0.72 + li * 0.03,
        arcLift: 1.4,
      });
    });

    // Suspended Edison Chandeliers with Wrought-Iron Suspension Rods anchored to Ridge Purlin
    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.11, 14, 12));
    const rodGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.78, 8));
    const shadeGeo = trackGeo(new THREE.ConeGeometry(0.19, 0.11, 14, 1, true));
    [-0.7, 0.7].forEach((bz, i) => {
      const lampGroup = new THREE.Group();
      const rod = new THREE.Mesh(rodGeo, wroughtIronMat);
      rod.position.y = 0.43; // reaches cleanly from 2.02 + 0.43 + 0.39 = 2.84 ridge purlin!
      const shade = new THREE.Mesh(shadeGeo, wroughtIronMat);
      shade.position.y = 0.06;
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      lampGroup.add(rod, shade, bulb);
      enableShadows(lampGroup);
      group.add(lampGroup);

      const sc = scatterInRing(i + 1, 3, 2, 0.14, 1.5);
      parts.push({
        obj: lampGroup,
        assembledPos: new THREE.Vector3(0, 2.02, bz),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: sc.rot,
        stage: 2,
        delay: 0.54 + i * 0.04,
        arcLift: 2.1,
      });
    });

    const hallGlow = new THREE.PointLight(0xffcc66, 0, 5.8, 1.8);
    hallGlow.position.set(0, 1.75, 0);
    group.add(hallGlow);

    const pavRayMat = trackMat(createGodRayMaterial(0xffdfa8, 0.0));
    const pavRayGeo = trackGeo(new THREE.CylinderGeometry(0.28, 1.1, 3.1, 16, 1, true));
    const pavRay1 = new THREE.Mesh(pavRayGeo, pavRayMat);
    pavRay1.position.set(0.15, 1.5, -0.4);
    pavRay1.rotation.set(0.12, 0, -0.25);
    const pavRay2 = new THREE.Mesh(pavRayGeo, pavRayMat);
    pavRay2.position.set(-0.15, 1.5, 0.55);
    pavRay2.rotation.set(0.12, 0, -0.22);
    group.add(pavRay1, pavRay2);

    return {
      group,
      parts,
      updateAnimation: (_elapsed, assemblyFactor) => {
        const glow = Math.max(0, (assemblyFactor - 0.5) / 0.5);
        bulbMat.emissiveIntensity = 0.4 + glow * 0.85;
        hallGlow.intensity = glow * 2.1;
        const rayVis = Math.max(0, (assemblyFactor - 0.74) / 0.26);
        pavRayMat.uniforms.uOpacity.value = rayVis * 0.13;
      },
    };
  };

  // =========================================================================
  // NEW EPOCH 7 (VIII): 1932 AD — Modernism Cantilever Villa & Pilotis
  // =========================================================================
  const buildEpochModernism = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    // Stage 0: Travertine terrace deck + inlaid teal reflecting pool
    const terraceGroup = new THREE.Group();
    const plinth = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(3.42, 0.18, 2.68, 3, 0.03)),
      travertineMat
    );
    plinth.position.y = 0.09;
    const pool = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(1.36, 0.04, 0.92, 1, 0.01)),
      reflectingPoolMat
    );
    pool.position.set(0.76, 0.175, 0.58);
    const lawnBed = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.92, 0.04, 1.84, 1, 0.01)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x2f6346,
          roughness: 0.92,
          envMapIntensity: 0.35,
        })
      )
    );
    lawnBed.position.set(-1.05, 0.175, 0.18);
    terraceGroup.add(plinth, pool, lawnBed);
    enableShadows(terraceGroup);
    group.add(terraceGroup);
    parts.push({
      obj: terraceGroup,
      assembledPos: new THREE.Vector3(0, 0, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.45, 0.0, 1.5),
      scatteredRot: new THREE.Euler(0, 0.35, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.8,
    });

    // Stage 1: 6 cylindrical Pilotis columns + glazed spiral stair drum
    const pilotisCoords: [number, number][] = [
      [-1.12, -0.78],
      [0.0, -0.78],
      [1.12, -0.78],
      [-1.12, 0.78],
      [0.0, 0.78],
      [1.12, 0.78],
    ];
    const pilotGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.88, 12));
    pilotisCoords.forEach(([px, pz], i) => {
      const col = new THREE.Mesh(pilotGeo, architecturalConcreteMat);
      enableShadows(col);
      group.add(col);
      const sc = scatterInRing(i, 6, 1, 0.08, 0.25);
      parts.push({
        obj: col,
        assembledPos: new THREE.Vector3(px, 0.61, pz),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 1,
        delay: 0.16 + i * 0.025,
        arcLift: 1.7,
      });
    });

    const stairCore = new THREE.Group();
    const stairDrum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.88, 18, 1, true)),
      pavilionGlassMat
    );
    const stairPole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.92, 10)),
      steelBrushedMat
    );
    const treadGeo = trackGeo(new RoundedBoxGeometry(0.32, 0.035, 0.14, 1, 0.008));
    for (let t = 0; t < 7; t++) {
      const ta = t * 0.65;
      const tread = new THREE.Mesh(treadGeo, timberMat);
      tread.position.set(Math.cos(ta) * 0.18, -0.34 + t * 0.11, Math.sin(ta) * 0.18);
      tread.rotation.y = -ta;
      stairCore.add(tread);
    }
    stairCore.add(stairDrum, stairPole);
    enableShadows(stairCore);
    group.add(stairCore);
    parts.push({
      obj: stairCore,
      assembledPos: new THREE.Vector3(-0.32, 0.61, -0.25),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.3, 0.44, -1.7),
      scatteredRot: new THREE.Euler(0, 0.4, 0),
      stage: 1,
      delay: 0.34,
      arcLift: 1.9,
    });

    // Stage 2: Cantilevered reinforced-concrete piano nobile + continuous ribbon windows
    const pianoGroup = new THREE.Group();
    const lowerSlab = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(3.02, 0.12, 2.02, 2, 0.02)),
      architecturalConcreteMat
    );
    lowerSlab.position.y = -0.36;
    const upperSlab = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(3.06, 0.12, 2.06, 2, 0.02)),
      architecturalConcreteMat
    );
    upperSlab.position.y = 0.42;
    const interiorGlowWall = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.16, 0.66, 1.24, 1, 0.02)),
      shojiPaperMat
    );
    interiorGlowWall.position.y = 0.03;
    const ribbonGlass = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.86, 0.68, 1.88, 1, 0.01)),
      pavilionGlassMat
    );
    ribbonGlass.position.y = 0.03;
    const mullionGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.7, 0.03));
    [-1.2, -0.6, 0, 0.6, 1.2].forEach((mx) => {
      [-0.95, 0.95].forEach((mz) => {
        const m = new THREE.Mesh(mullionGeo, wroughtIronMat);
        m.position.set(mx, 0.03, mz);
        pianoGroup.add(m);
      });
    });
    // Protruding cantilevered side balcony + glass rail
    const balconyFloor = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.76, 0.08, 1.22, 2, 0.015)),
      architecturalConcreteMat
    );
    balconyFloor.position.set(1.74, -0.34, -0.15);
    const balconyRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.24, 1.2)),
      pavilionGlassMat
    );
    balconyRail.position.set(2.1, -0.18, -0.15);
    pianoGroup.add(lowerSlab, upperSlab, interiorGlowWall, ribbonGlass, balconyFloor, balconyRail);
    enableShadows(pianoGroup);
    group.add(pianoGroup);
    parts.push({
      obj: pianoGroup,
      assembledPos: new THREE.Vector3(0.08, 1.44, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.95, 0.44, 1.65),
      scatteredRot: new THREE.Euler(0, 0.45, 0),
      stage: 2,
      delay: 0.46,
      arcLift: 2.35,
    });

    // Stage 3: Rooftop solarium curved windbreak wall + timber pergola + rooftop planters
    const roofGardenGroup = new THREE.Group();
    const curveWallShape = new THREE.Shape();
    curveWallShape.moveTo(-0.85, 0);
    curveWallShape.quadraticCurveTo(-0.35, -0.45, 0.35, -0.35);
    curveWallShape.quadraticCurveTo(0.85, -0.25, 0.95, 0.15);
    curveWallShape.lineTo(0.85, 0.22);
    curveWallShape.quadraticCurveTo(0.76, -0.15, 0.32, -0.24);
    curveWallShape.quadraticCurveTo(-0.32, -0.34, -0.78, 0.08);
    curveWallShape.closePath();
    const windbreak = new THREE.Mesh(
      trackGeo(
        new THREE.ExtrudeGeometry(curveWallShape, {
          depth: 0.48,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 2,
        })
      ),
      architecturalConcreteMat
    );
    windbreak.rotation.x = -Math.PI * 0.5;
    windbreak.position.set(-0.22, 0.02, -0.35);
    const pergolaBeamGeo = trackGeo(new RoundedBoxGeometry(1.56, 0.05, 0.06, 1, 0.01));
    for (let p = 0; p < 5; p++) {
      const beam = new THREE.Mesh(pergolaBeamGeo, timberMat);
      beam.position.set(0.32, 0.48, -0.42 + p * 0.24);
      roofGardenGroup.add(beam);
    }
    const postPergolaGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8));
    [
      [-0.4, -0.42],
      [1.04, -0.42],
      [-0.4, 0.54],
      [1.04, 0.54],
    ].forEach(([px, pz]) => {
      const pp = new THREE.Mesh(postPergolaGeo, steelBrushedMat);
      pp.position.set(px, 0.24, pz);
      roofGardenGroup.add(pp);
    });
    const planterBox = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.95, 0.12, 0.36, 1, 0.015)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6346, roughness: 0.92 }))
    );
    planterBox.position.set(0.45, 0.06, 0.68);
    roofGardenGroup.add(windbreak, planterBox);
    enableShadows(roofGardenGroup);
    group.add(roofGardenGroup);
    parts.push({
      obj: roofGardenGroup,
      assembledPos: new THREE.Vector3(0.08, 1.92, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.6, 0.05, -2.0),
      scatteredRot: new THREE.Euler(0, -0.5, 0),
      stage: 3,
      delay: 0.66,
      arcLift: 2.75,
    });

    const villaLight = new THREE.PointLight(0xffdfb0, 0, 5.4, 1.9);
    villaLight.position.set(0.1, 1.45, 0.2);
    group.add(villaLight);

    return {
      group,
      parts,
      updateAnimation: (_elapsed, assemblyFactor) => {
        const glow = Math.max(0, (assemblyFactor - 0.5) / 0.5);
        villaLight.intensity = glow * 1.45;
      },
    };
  };

  // =========================================================================
  // EPOCH 8 (IX): 2026 AD — Hollow-Core Floor Slabs + Steel Diagrid Skyscraper
  // =========================================================================
  const buildEpoch6 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    const podium = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(2.68, 0.3, 2.68, 3, 0.05)),
      basaltStoneMat
    );
    enableShadows(podium);
    group.add(podium);
    parts.push({
      obj: podium,
      assembledPos: new THREE.Vector3(0, 0.15, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.35, 0.15, 1.45),
      scatteredRot: new THREE.Euler(0, 0.35, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.85,
    });

    // Central elevator core (0.76 x 4.28 x 0.76) passing cleanly through hollow floor-plate holes!
    const core = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.76, 4.28, 0.76, 2, 0.03)),
      gothicLimestoneMat
    );
    enableShadows(core);
    group.add(core);
    parts.push({
      obj: core,
      assembledPos: new THREE.Vector3(0, 2.42, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.4, 0.4, -1.6),
      scatteredRot: new THREE.Euler(Math.PI * 0.5, 0.5, 0),
      stage: 0,
      delay: 0.06,
      arcLift: 1.9,
    });

    // Helper generating a beveled hollow-core floor plate with central 0.80x0.80 cutout
    const makeHollowSlabGeo = (halfW: number) => {
      const outer = new THREE.Shape();
      outer.moveTo(-halfW, -halfW);
      outer.lineTo(halfW, -halfW);
      outer.lineTo(halfW, halfW);
      outer.lineTo(-halfW, halfW);
      outer.closePath();

      const hole = new THREE.Path();
      const h = 0.41; // strictly > 0.38 core half-width so ZERO Z-fighting or clipping!
      hole.moveTo(-h, -h);
      hole.lineTo(h, -h);
      hole.lineTo(h, h);
      hole.lineTo(-h, h);
      hole.closePath();
      outer.holes.push(hole);

      const geo = trackGeo(
        new THREE.ExtrudeGeometry(outer, {
          depth: 0.08,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 2,
        })
      );
      geo.rotateX(Math.PI * 0.5);
      geo.translate(0, 0.04, 0);
      return geo;
    };

    const officeCeilingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe4b0,
        emissive: 0xffcf7a,
        emissiveIntensity: 0.72,
        roughness: 0.3,
        side: THREE.DoubleSide,
      })
    );
    for (let f = 0; f < 7; f++) {
      const taper = 1 - Math.max(0, f - 4) * 0.06;
      const plateUnit = new THREE.Group();
      const plate = new THREE.Mesh(makeHollowSlabGeo(0.95 * taper), steelBrushedMat);
      const lightRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.46, 0.84 * taper, 4)),
        officeCeilingMat
      );
      lightRing.rotation.z = Math.PI * 0.25;
      lightRing.rotation.x = Math.PI * 0.5;
      lightRing.position.y = -0.046;
      plateUnit.add(plate, lightRing);
      enableShadows(plateUnit);
      group.add(plateUnit);

      const sc = scatterInRing(f, 7, 1, 0.06, 0.25);
      parts.push({
        obj: plateUnit,
        assembledPos: new THREE.Vector3(0, 0.65 + f * 0.56, 0),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: sc.rot,
        stage: 1,
        delay: 0.16 + f * 0.026,
        arcLift: 2.2 + f * 0.18,
      });
    }

    // 4 Corner Steel Mega-Columns strictly outside floor slab corners (±0.98)
    const colGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.072, 4.18, 10));
    const colPos: [number, number][] = [
      [-0.98, 0.98],
      [0.98, 0.98],
      [-0.98, -0.98],
      [0.98, -0.98],
    ];
    colPos.forEach(([x, z], i) => {
      const col = new THREE.Mesh(colGeo, steelBrushedMat);
      enableShadows(col);
      group.add(col);
      const sc = scatterInRing(i, 4, 1, 0.08, 0.6);
      parts.push({
        obj: col,
        assembledPos: new THREE.Vector3(x, 2.38, z),
        assembledRot: new THREE.Euler(0, 0, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 1,
        delay: 0.34 + i * 0.022,
        arcLift: 2.4,
      });
    });

    // Mullioned Curtain-Wall Glass Panels with Horizontal Spandrels & 2-Tier Diamond Diagrid
    const facadeGeo = trackGeo(new THREE.BoxGeometry(1.76, 3.82, 0.04));
    const spandrelGeo = trackGeo(new RoundedBoxGeometry(1.78, 0.055, 0.07, 1, 0.01));
    const tierBraceGeo = trackGeo(new THREE.BoxGeometry(0.036, 2.24, 0.03));
    const louverFinGeo = trackGeo(new THREE.BoxGeometry(0.022, 3.76, 0.055));
    const faces: { pos: [number, number, number]; rotY: number }[] = [
      { pos: [0, 2.35, 0.91], rotY: 0 },
      { pos: [0, 2.35, -0.91], rotY: Math.PI },
      { pos: [0.91, 2.35, 0], rotY: Math.PI * 0.5 },
      { pos: [-0.91, 2.35, 0], rotY: -Math.PI * 0.5 },
    ];
    faces.forEach((face, i) => {
      const facadeUnit = new THREE.Group();
      const glass = new THREE.Mesh(facadeGeo, curtainGlassMat);
      glass.castShadow = false;
      glass.receiveShadow = true;
      facadeUnit.add(glass);

      [-1.15, 0, 1.15].forEach((sy) => {
        const spandrel = new THREE.Mesh(spandrelGeo, steelBrushedMat);
        spandrel.position.set(0, sy, 0.045);
        facadeUnit.add(spandrel);
      });

      // Vertical architectural shading louver fins
      [-0.72, -0.44, -0.16, 0.16, 0.44, 0.72].forEach((fx) => {
        const fin = new THREE.Mesh(louverFinGeo, steelBrushedMat);
        fin.position.set(fx, 0, 0.048);
        facadeUnit.add(fin);
      });

      [-0.95, 0.95].forEach((ty) => {
        const bA = new THREE.Mesh(tierBraceGeo, steelBrushedMat);
        bA.position.set(0, ty, 0.06);
        bA.rotation.z = 0.68;
        const bB = new THREE.Mesh(tierBraceGeo, steelBrushedMat);
        bB.position.set(0, ty, 0.06);
        bB.rotation.z = -0.68;
        facadeUnit.add(bA, bB);
      });
      if (i === 0) {
        const entryCanopy = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(1.18, 0.045, 0.52, 2, 0.01)),
          pavilionGlassMat
        );
        entryCanopy.position.set(0, -1.68, 0.28);
        facadeUnit.add(entryCanopy);
      }
      group.add(facadeUnit);

      const sc = scatterInRing(i, 4, 2, 0.08, 0.4);
      parts.push({
        obj: facadeUnit,
        assembledPos: new THREE.Vector3(...face.pos),
        assembledRot: new THREE.Euler(0, face.rotY, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0),
        stage: 2,
        delay: 0.44 + i * 0.04,
        arcLift: 2.5,
      });
    });

    // Cantilevered Crown + Sky-Garden Terrace Trees + Wind Turbine with Nacelle Housing
    const turbineGroup = new THREE.Group();
    const crownCap = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(1.75, 0.14, 1.75, 2, 0.03)),
      darkAlloyMat
    );
    crownCap.position.set(-0.35, -0.04, 0.25);
    const skyGardenMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a5a3f,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    const skyGardenBed = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.95, 0.06, 1.12, 2, 0.015)),
      skyGardenMat
    );
    skyGardenBed.position.set(-0.62, 0.05, 0.36);
    [
      [-0.82, 0.62],
      [-0.45, 0.52],
      [-0.75, 0.16],
    ].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 0.18, 6)),
        timberMat
      );
      trunk.position.set(tx, 0.16, tz);
      const crown = new THREE.Mesh(
        trackGeo(new THREE.IcosahedronGeometry(0.11, 1)),
        skyGardenMat
      );
      crown.position.set(tx, 0.28, tz);
      turbineGroup.add(trunk, crown);
    });
    const spireBeacon = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.01, 0.035, 0.92, 8)),
      steelBrushedMat
    );
    spireBeacon.position.set(-0.82, 0.46, -0.25);
    const mast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.035, 0.055, 0.68, 10)),
      titaniumMat
    );
    mast.position.y = 0.34;
    const nacelle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.055, 0.22, 12)),
      darkAlloyMat
    );
    nacelle.rotation.x = Math.PI * 0.5;
    nacelle.position.y = 0.66;
    turbineGroup.add(crownCap, skyGardenBed, spireBeacon, mast, nacelle);

    const rotor = new THREE.Group();
    rotor.position.set(0, 0.66, 0.11);
    const bladeGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.44, 0.015));
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, titaniumMat);
      const piv = new THREE.Group();
      piv.rotation.z = (b / 3) * Math.PI * 2;
      blade.position.y = 0.22;
      piv.add(blade);
      rotor.add(piv);
    }
    turbineGroup.add(rotor);
    enableShadows(turbineGroup);
    group.add(turbineGroup);

    parts.push({
      obj: turbineGroup,
      assembledPos: new THREE.Vector3(0.35, 4.46, -0.25),
      assembledRot: new THREE.Euler(0, 0.4, 0),
      scatteredPos: new THREE.Vector3(0.5, 0.14, 3.85),
      scatteredRot: new THREE.Euler(0, 0.2, 0),
      stage: 3,
      delay: 0.66,
      arcLift: 3.4,
    });

    return {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        rotor.rotation.z = elapsed * 3.0 * Math.max(0.15, assemblyFactor);
      },
    };
  };

  // =========================================================================
  // EPOCH 7: 2060 AD — Mars Autonomous Bio-Dome (Zero-Clip External Airlock)
  // =========================================================================
  const buildEpoch7 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    // Regolith berm with clean doorway gap strictly facing +Z (phi = 0 in LatheGeometry!)
    const shieldGroup = new THREE.Group();
    const shieldPts = [
      new THREE.Vector2(1.46, 0),
      new THREE.Vector2(1.84, 0),
      new THREE.Vector2(1.7, 0.4),
      new THREE.Vector2(1.44, 0.48),
      new THREE.Vector2(1.4, 0),
    ];
    const shieldGeo = trackGeo(
      new THREE.LatheGeometry(shieldPts, 32, 0.34, Math.PI * 2 - 0.68)
    );
    shieldGeo.computeVertexNormals();
    const shieldMesh = new THREE.Mesh(shieldGeo, regolithMat);
    shieldGroup.add(shieldMesh);

    const cheekGeo = trackGeo(new RoundedBoxGeometry(0.14, 0.46, 0.46, 2, 0.03));
    [-0.52, 0.52].forEach((cx) => {
      const cheek = new THREE.Mesh(cheekGeo, regolithMat);
      cheek.position.set(cx, 0.23, 1.54);
      shieldGroup.add(cheek);
    });

    enableShadows(shieldGroup);
    group.add(shieldGroup);
    parts.push({
      obj: shieldGroup,
      assembledPos: new THREE.Vector3(0, 0.02, 0),
      assembledRot: new THREE.Euler(0, 0, 0), // phi = 0 notch faces +Z cleanly!
      scatteredPos: new THREE.Vector3(-2.3, 0.04, 1.5),
      scatteredRot: new THREE.Euler(0, 0.6, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 0.85,
    });

    const floorDeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.36, 1.4, 0.14, 32)),
      darkAlloyMat
    );
    enableShadows(floorDeck);
    group.add(floorDeck);
    parts.push({
      obj: floorDeck,
      assembledPos: new THREE.Vector3(0, 0.08, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.4, 0.08, -1.6),
      scatteredRot: new THREE.Euler(0, 0.4, 0),
      stage: 0,
      delay: 0.07,
      arcLift: 1.0,
    });

    const hydroMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.85,
        roughness: 0.65,
      })
    );
    const hydroCore = new THREE.Group();
    const hydroRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.68, 0.15, 12, 32)),
      hydroMat
    );
    hydroRing.rotation.x = Math.PI * 0.5;
    const hydroUpper = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.42, 0.09, 10, 24)),
      hydroMat
    );
    hydroUpper.rotation.x = Math.PI * 0.5;
    hydroUpper.position.y = 0.24;
    const hydroCenterTower = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.65, 12)),
      titaniumMat
    );
    hydroCenterTower.position.y = 0.32;
    hydroCore.add(hydroRing, hydroUpper, hydroCenterTower);
    enableShadows(hydroCore);
    group.add(hydroCore);
    parts.push({
      obj: hydroCore,
      assembledPos: new THREE.Vector3(0, 0.22, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-1.4, 0.18, -2.8),
      scatteredRot: new THREE.Euler(0, 0.4, 0),
      stage: 1,
      delay: 0.18,
      arcLift: 1.35,
    });

    // External Airlock Chamber starting strictly OUTSIDE dome rim (z = 1.42..2.22, clean bulkhead flange)
    const airlockGroup = new THREE.Group();
    const lockTube = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.78, 18)),
      titaniumMat
    );
    lockTube.rotation.x = Math.PI * 0.5;
    const flangeRear = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.35, 0.045, 10, 20)),
      darkAlloyMat
    );
    flangeRear.position.z = -0.38;
    const hatchFront = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.56, 0.56, 0.08, 2, 0.025)),
      darkAlloyMat
    );
    hatchFront.position.z = 0.4;
    airlockGroup.add(lockTube, flangeRear, hatchFront);
    enableShadows(airlockGroup);
    group.add(airlockGroup);
    parts.push({
      obj: airlockGroup,
      assembledPos: new THREE.Vector3(0, 0.42, 1.82),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(1.5, 0.34, 3.2),
      scatteredRot: new THREE.Euler(0, 0.75, 0),
      stage: 1,
      delay: 0.25,
      arcLift: 1.5,
    });

    const hydroGrowRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xd946ef,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      })
    );
    const growRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.56, 0.022, 8, 28)),
      hydroGrowRingMat
    );
    growRing.rotation.x = Math.PI * 0.5;
    growRing.position.y = 0.52;
    hydroCore.add(growRing);

    // Geodesic Titanium Structural Ribs at r = 1.40 (strictly outside 1.36 dome membrane)
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.4, 0, 0),
      new THREE.Vector3(-1.0, 1.08, 0),
      new THREE.Vector3(0, 1.5, 0),
      new THREE.Vector3(1.0, 1.08, 0),
      new THREE.Vector3(1.4, 0, 0),
    ]);
    const ribGeo = trackGeo(new THREE.TubeGeometry(ribCurve, 26, 0.042, 8, false));
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(ribGeo, titaniumMat);
      enableShadows(rib);
      group.add(rib);
      const sc = scatterInRing(i, 4, 1, 0.08, 0.4);
      parts.push({
        obj: rib,
        assembledPos: new THREE.Vector3(0, 0.2, 0),
        assembledRot: new THREE.Euler(0, (i / 4) * Math.PI, 0),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(Math.PI * 0.5, sc.rot.y, 0.15),
        stage: 1,
        delay: 0.3 + i * 0.032,
        arcLift: 1.95,
      });
    }

    // Precision Horizontal Tension Purlin Ring anchored strictly along ribCurve mid-elevation
    const ribMidPt = ribCurve.getPoint(0.24);
    const tensionRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(Math.abs(ribMidPt.x), 0.024, 8, 36)),
      titaniumMat
    );
    tensionRing.rotation.x = Math.PI * 0.5;
    enableShadows(tensionRing);
    group.add(tensionRing);
    parts.push({
      obj: tensionRing,
      assembledPos: new THREE.Vector3(0, 0.2 + ribMidPt.y, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.9, 0.08, 2.2),
      scatteredRot: new THREE.Euler(0, 0, 0),
      stage: 1,
      delay: 0.42,
      arcLift: 2.1,
    });

    // Translucent Polymer Membrane Dome at r = 1.36 + Titanium Apex Pressure Collar + External Cryo Tanks
    const domeGroup = new THREE.Group();
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.36, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      domeMembraneMat
    );
    dome.renderOrder = 3;
    const apexCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 0.08, 16)),
      titaniumMat
    );
    apexCap.position.y = 1.36;
    const tankGeo = trackGeo(new THREE.CapsuleGeometry(0.14, 0.34, 6, 12));
    [-0.22, 0.14].forEach((tz) => {
      const tank = new THREE.Mesh(tankGeo, steelBrushedMat);
      tank.position.set(-1.96, 0.28, 0.85 + tz);
      domeGroup.add(tank);
    });
    domeGroup.add(dome, apexCap);
    group.add(domeGroup);
    parts.push({
      obj: domeGroup,
      assembledPos: new THREE.Vector3(0, 0.2, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-3.3, 0.08, -1.6),
      scatteredRot: new THREE.Euler(0, 0.6, 0),
      stage: 2,
      delay: 0.48,
      arcLift: 2.35,
    });

    // Twin Framed Multi-Cell Solar Wings on Articulated Ground Pylon Masts
    const wingFrameGeo = trackGeo(new RoundedBoxGeometry(1.48, 0.05, 0.76, 2, 0.015));
    const wingCellGeo = trackGeo(new THREE.BoxGeometry(1.38, 0.02, 0.68));
    const wingMastGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.56, 8));
    [-1, 1].forEach((side, i) => {
      const wingGroup = new THREE.Group();
      const frame = new THREE.Mesh(wingFrameGeo, darkAlloyMat);
      const cells = new THREE.Mesh(wingCellGeo, solarPanelMat);
      cells.position.y = 0.025;
      const pylon = new THREE.Mesh(wingMastGeo, titaniumMat);
      pylon.position.set(0, -0.28, 0);
      wingGroup.add(frame, cells, pylon);
      enableShadows(wingGroup);
      group.add(wingGroup);
      const sc = scatterInRing(i, 3, 3, 0.28, 0.65);
      parts.push({
        obj: wingGroup,
        assembledPos: new THREE.Vector3(side * 2.32, 0.58, -0.35),
        assembledRot: new THREE.Euler(0.42, 0, -side * 0.14),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 3,
        delay: 0.62 + i * 0.045,
        arcLift: 1.9,
      });
    });

    // Articulated 6-wheel Mars exploration rover parked near airlock
    const roverGroup = new THREE.Group();
    const chassis = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.42, 0.14, 0.56, 2, 0.02)),
      titaniumMat
    );
    chassis.position.y = 0.16;
    const deckPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 0.02, 0.38)),
      solarPanelMat
    );
    deckPanel.position.set(0, 0.24, -0.04);
    const camMast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.025, 0.24, 8)),
      darkAlloyMat
    );
    camMast.position.set(0, 0.34, 0.18);
    const camHead = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.14, 0.07, 0.09, 1, 0.015)),
      titaniumMat
    );
    camHead.position.set(0, 0.46, 0.19);
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.055, 12));
    wheelGeo.rotateZ(Math.PI * 0.5);
    [-0.24, 0.24].forEach((wx) => {
      [-0.2, 0, 0.2].forEach((wz) => {
        const w = new THREE.Mesh(wheelGeo, darkAlloyMat);
        w.position.set(wx, 0.075, wz);
        roverGroup.add(w);
      });
    });
    roverGroup.add(chassis, deckPanel, camMast, camHead);
    enableShadows(roverGroup);
    group.add(roverGroup);
    parts.push({
      obj: roverGroup,
      assembledPos: new THREE.Vector3(1.42, 0.02, 1.62),
      assembledRot: new THREE.Euler(0, -0.58, 0),
      scatteredPos: new THREE.Vector3(2.9, 0.02, 2.3),
      scatteredRot: new THREE.Euler(0, 0.9, 0),
      stage: 3,
      delay: 0.75,
      arcLift: 1.15,
    });

    // High-gain parabolic comms dish mounted on regolith berm
    const dishGroup = new THREE.Group();
    const dishMast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.46, 8)),
      titaniumMat
    );
    dishMast.position.y = 0.23;
    const dishBowl = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42)),
      steelBrushedMat
    );
    dishBowl.position.set(0, 0.46, 0.05);
    dishBowl.rotation.x = Math.PI * 0.65;
    dishGroup.add(dishMast, dishBowl);
    enableShadows(dishGroup);
    group.add(dishGroup);
    parts.push({
      obj: dishGroup,
      assembledPos: new THREE.Vector3(1.56, 0.42, -0.78),
      assembledRot: new THREE.Euler(0, 0.4, 0),
      scatteredPos: new THREE.Vector3(3.1, 0.05, -2.1),
      scatteredRot: new THREE.Euler(Math.PI * 0.5, 0.2, 0),
      stage: 3,
      delay: 0.78,
      arcLift: 1.6,
    });

    const bioLight = new THREE.PointLight(0x34d399, 0, 5.0, 1.8);
    bioLight.position.set(0, 0.72, 0);
    group.add(bioLight);

    return {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        const glow = Math.max(0, (assemblyFactor - 0.4) / 0.6);
        hydroMat.emissiveIntensity = 0.35 + glow * (0.75 + Math.sin(elapsed * 1.8) * 0.15);
        bioLight.intensity = glow * 2.1;
      },
    };
  };

  // =========================================================================
  // EPOCH 8: 2150 AD — Calibrated Orbital Gravity Torus (Zero Overexposure, Zero Clipping)
  // =========================================================================
  const buildEpoch8 = (): EpochGroup => {
    const group = new THREE.Group();
    const parts: AssemblyPart[] = [];

    // Segmented Zero-G Docking Hub Core (max collar radius 0.36)
    const hubPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.28, 0),
      new THREE.Vector2(0.36, 0.42),
      new THREE.Vector2(0.24, 1.0), // y = 1.0 (lower torus bearing seat)
      new THREE.Vector2(0.32, 1.05),
      new THREE.Vector2(0.24, 1.9), // y = 1.9 (upper torus bearing seat)
      new THREE.Vector2(0.32, 1.95),
      new THREE.Vector2(0.26, 2.65),
      new THREE.Vector2(0, 2.75),
    ];
    const hubGeo = trackGeo(new THREE.LatheGeometry(hubPts, 28));
    hubGeo.computeVertexNormals();
    const hubGroup = new THREE.Group();
    const hub = new THREE.Mesh(hubGeo, titaniumMat);
    const probeMast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.06, 0.42, 10)),
      steelBrushedMat
    );
    probeMast.position.y = 2.94;
    const probeRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.14, 0.025, 8, 18)),
      darkAlloyMat
    );
    probeRing.rotation.x = Math.PI * 0.5;
    probeRing.position.y = 2.75;
    const shuttleBody = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.12, 0.34, 12)),
      steelBrushedMat
    );
    shuttleBody.rotation.x = Math.PI;
    shuttleBody.position.y = -0.18;
    const shuttleWing = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.36, 0.02, 0.14, 1, 0.005)),
      darkAlloyMat
    );
    shuttleWing.position.y = -0.1;
    const ionPlumeMat = trackMat(createFlameShaderMaterial());
    ionPlumeMat.uniforms.uTint.value.setHex(0x38bdf8);
    const ionPlumeGeo = trackGeo(new THREE.PlaneGeometry(0.18, 0.44, 4, 8));
    ionPlumeGeo.translate(0, 0.22, 0);
    const ionA = new THREE.Mesh(ionPlumeGeo, ionPlumeMat);
    ionA.rotation.x = Math.PI;
    ionA.position.y = -0.34;
    const ionB = new THREE.Mesh(ionPlumeGeo, ionPlumeMat);
    ionB.rotation.set(Math.PI, Math.PI * 0.5, 0);
    ionB.position.y = -0.34;

    const beaconCyanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.6,
      })
    );
    const mastBeacon = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.038, 10, 8)),
      beaconCyanMat
    );
    mastBeacon.position.y = 3.16;

    hubGroup.add(hub, probeMast, probeRing, shuttleBody, shuttleWing, ionA, ionB, mastBeacon);
    enableShadows(hubGroup);
    group.add(hubGroup);
    parts.push({
      obj: hubGroup,
      assembledPos: new THREE.Vector3(0, 0.25, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.35, 0.25, 1.45),
      scatteredRot: new THREE.Euler(Math.PI * 0.5, 0.6, 0),
      stage: 0,
      delay: 0.0,
      arcLift: 1.5,
    });

    // Balanced Viewport Emissive Band (dark slate base + crisp cyan glow <= 0.48, NO blowout!)
    const torusWindowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.48,
        roughness: 0.28,
        metalness: 0.65,
      })
    );

    // Helper building a non-clipping torus + bearing collar + 4 radial spokes (starting OUTSIDE spindle!)
    const buildRingAssembly = (
      majorR: number,
      tubeR: number,
      hubCollarR: number,
      radialSegs: number
    ) => {
      const asm = new THREE.Group();
      const torus = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(majorR, tubeR, 18, radialSegs)),
        titaniumMat
      );
      torus.rotation.x = Math.PI * 0.5;

      const winBand = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(majorR - tubeR * 0.85, tubeR * 0.22, 10, radialSegs)),
        torusWindowMat
      );
      winBand.rotation.x = Math.PI * 0.5;

      // Dark structural collar rings framing the torus & hub
      const hubCollar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(hubCollarR, hubCollarR, tubeR * 1.1, 20)),
        darkAlloyMat
      );
      asm.add(torus, winBand, hubCollar);

      // 4 radial spokes spanning strictly from hubCollarR to (majorR - tubeR * 0.9)
      const spokeLen = majorR - tubeR * 0.9 - hubCollarR;
      const spokeMid = hubCollarR + spokeLen * 0.5;
      const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.042, spokeLen, 8));
      for (let s = 0; s < 4; s++) {
        const a = (s * Math.PI) / 2;
        const spoke = new THREE.Mesh(spokeGeo, steelBrushedMat);
        spoke.position.set(Math.cos(a) * spokeMid, 0, Math.sin(a) * spokeMid);
        spoke.rotation.z = Math.PI * 0.5;
        spoke.rotation.y = -a;
        asm.add(spoke);
      }

      // 8 structural bulkhead rib rings around the torus
      const ribRingGeo = trackGeo(new THREE.TorusGeometry(tubeR + 0.015, 0.018, 8, 16));
      for (let b = 0; b < 8; b++) {
        const a = (b / 8) * Math.PI * 2;
        const rib = new THREE.Mesh(ribRingGeo, darkAlloyMat);
        rib.position.set(Math.cos(a) * majorR, 0, Math.sin(a) * majorR);
        rib.rotation.y = -a;
        asm.add(rib);
      }

      enableShadows(asm);
      return { asm, torus };
    };

    const lowerBuilt = buildRingAssembly(1.56, 0.22, 0.34, 48);
    // Add 4 docked pressurized cargo modules cleanly to outer lower torus perimeter
    const cargoGeo = trackGeo(new RoundedBoxGeometry(0.32, 0.22, 0.44, 2, 0.04));
    for (let c = 0; c < 4; c++) {
      const ca = (c * Math.PI) / 2 + Math.PI * 0.25;
      const cargo = new THREE.Mesh(cargoGeo, darkAlloyMat);
      cargo.position.set(Math.cos(ca) * 1.88, 0, Math.sin(ca) * 1.88);
      cargo.rotation.y = -ca + Math.PI * 0.5;
      lowerBuilt.asm.add(cargo);
    }
    const lowerPivot = new THREE.Group();
    lowerPivot.add(lowerBuilt.asm);
    group.add(lowerPivot);
    parts.push({
      obj: lowerPivot,
      assembledPos: new THREE.Vector3(0, 1.25, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(2.8, 0.22, -1.8),
      scatteredRot: new THREE.Euler(0, 0.7, 0),
      stage: 1,
      delay: 0.2,
      arcLift: 2.1,
    });

    const upperBuilt = buildRingAssembly(1.18, 0.17, 0.34, 44);
    const upperPivot = new THREE.Group();
    upperPivot.add(upperBuilt.asm);
    group.add(upperPivot);
    parts.push({
      obj: upperPivot,
      assembledPos: new THREE.Vector3(0, 2.15, 0),
      assembledRot: new THREE.Euler(0, 0, 0),
      scatteredPos: new THREE.Vector3(-2.75, 0.18, -2.2),
      scatteredRot: new THREE.Euler(0, -0.5, 0),
      stage: 2,
      delay: 0.42,
      arcLift: 2.65,
    });

    // 4 Framed Solar-Sail Radiator Wings anchored strictly outside upper hub radius (r = 0.40..1.72)
    const sailFrameGeo = trackGeo(new RoundedBoxGeometry(1.26, 0.035, 0.62, 2, 0.01));
    const sailCellGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.018, 0.54));
    const sailBoomGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 8));
    sailBoomGeo.rotateZ(Math.PI * 0.5);

    const sailAngles = [0.32, Math.PI * 0.5 + 0.32, Math.PI + 0.32, Math.PI * 1.5 + 0.32];
    sailAngles.forEach((a, i) => {
      const sailGroup = new THREE.Group();
      const boom = new THREE.Mesh(sailBoomGeo, steelBrushedMat);
      boom.position.x = -0.78;
      const frame = new THREE.Mesh(sailFrameGeo, darkAlloyMat);
      const foil = new THREE.Mesh(sailCellGeo, i % 2 === 0 ? goldFoilMat : solarPanelMat);
      foil.position.y = 0.015;
      sailGroup.add(boom, frame, foil);
      enableShadows(sailGroup);
      group.add(sailGroup);

      const sc = scatterInRing(i, 4, 3, 0.06, 0.4);
      const rCenter = 1.24;
      parts.push({
        obj: sailGroup,
        assembledPos: new THREE.Vector3(Math.cos(a) * rCenter, 2.74, Math.sin(a) * rCenter),
        assembledRot: new THREE.Euler(0.24, -a, 0.12),
        scatteredPos: sc.pos,
        scatteredRot: new THREE.Euler(0, sc.rot.y, 0),
        stage: 3,
        delay: 0.62 + i * 0.04,
        arcLift: 3.1,
      });
    });

    // 2 autonomous orbiting inspection drones around the gravity rings
    const droneOrbitGroup = new THREE.Group();
    const droneBodyGeo = trackGeo(new THREE.OctahedronGeometry(0.075, 1));
    const droneEyeGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 8));
    const dronePods: THREE.Group[] = [];
    for (let d = 0; d < 2; d++) {
      const pod = new THREE.Group();
      const dBody = new THREE.Mesh(droneBodyGeo, titaniumMat);
      const dEye = new THREE.Mesh(droneEyeGeo, beaconCyanMat);
      dEye.position.z = 0.065;
      pod.add(dBody, dEye);
      droneOrbitGroup.add(pod);
      dronePods.push(pod);
    }
    group.add(droneOrbitGroup);

    let orbitalSpinEnabled = true;
    const orbitalHullMeshes: THREE.Mesh[] = [hub, lowerBuilt.torus, upperBuilt.torus];

    const coreBeacon = new THREE.PointLight(0x60a5fa, 0, 5.2, 1.8);
    coreBeacon.position.set(0, 1.7, 0);
    group.add(coreBeacon);

    const applyOrbitalFinish = (finish: OrbitalFinish) => {
      const targetMat: THREE.Material =
        finish === 'gold'
          ? goldFoilMat
          : finish === 'carbon'
          ? carbonMat
          : titaniumMat;
      orbitalHullMeshes.forEach((m) => {
        m.material = targetMat;
      });
    };

    const epoch8Group: EpochGroup & {
      _applyOrbitalFinish?: (f: OrbitalFinish) => void;
      _setSpin?: (s: boolean) => void;
    } = {
      group,
      parts,
      updateAnimation: (elapsed, assemblyFactor) => {
        if (orbitalSpinEnabled) {
          const spin = Math.max(0.08, assemblyFactor);
          lowerBuilt.asm.rotation.y = elapsed * 0.42 * spin;
          upperBuilt.asm.rotation.y = -elapsed * 0.52 * spin;
        }
        dronePods.forEach((pod, idx) => {
          const a = elapsed * (0.65 + idx * 0.25) + idx * Math.PI;
          const r = 2.15 + idx * 0.35;
          pod.position.set(Math.cos(a) * r, 1.55 + Math.sin(elapsed * 1.4 + idx) * 0.42, Math.sin(a) * r);
          pod.rotation.y = -a;
        });
        const glow = Math.max(0, (assemblyFactor - 0.35) / 0.65);
        torusWindowMat.emissiveIntensity = 0.2 + glow * 0.45;
        coreBeacon.intensity = glow * 1.0;
        ionPlumeMat.uniforms.uTime.value = elapsed * 1.4;
        ionPlumeMat.uniforms.uIntensity.value = glow * 0.92;
        beaconCyanMat.emissiveIntensity = 0.75 + Math.sin(elapsed * 3.5) * 0.55;
      },
      _applyOrbitalFinish: applyOrbitalFinish,
      _setSpin: (s: boolean) => {
        orbitalSpinEnabled = s;
      },
    };
    return epoch8Group;
  };

  const epoch8Built = buildEpoch8() as EpochGroup & {
    _applyOrbitalFinish?: (f: OrbitalFinish) => void;
    _setSpin?: (s: boolean) => void;
  };

  const epochs = [
    buildEpoch0(),
    buildEpoch1(),
    buildEpoch2(),
    buildEpochPagoda(),
    buildEpoch3(),
    buildEpoch4(),
    buildEpoch5(),
    buildEpochModernism(),
    buildEpoch6(),
    buildEpoch7(),
    epoch8Built,
  ];

  // Auto-classify material categories for procedural audio snaps & exterior cutaway X-Ray shells
  const glassSet = new Set<THREE.Material>([
    curtainGlassMat,
    domeMembraneMat,
    pavilionGlassMat,
  ]);
  const metalSet = new Set<THREE.Material>([
    wroughtIronMat,
    steelBrushedMat,
    titaniumMat,
    darkAlloyMat,
    goldFoilMat,
    solarPanelMat,
    carbonMat,
  ]);
  const woodSet = new Set<THREE.Material>([
    timberMat,
    tarredPineMat,
    rawhideMat,
    boneArchMat,
    vermilionLacquerMat,
  ]);
  const exteriorShellMats = new Set<THREE.Material>([
    rawhideMat,
    terracottaMat,
    slateRoofMat,
    curtainGlassMat,
    domeMembraneMat,
    pavilionGlassMat,
  ]);

  const shellMeshRecords: { mesh: THREE.Mesh; origMat: THREE.Material | THREE.Material[] }[] = [];
  let cutawayActive = false;

  epochs.forEach((epoch, eIdx) => {
    epoch.parts.forEach((part) => {
      let detectedCat: SnapMaterialCategory = 'stone';
      let isShell = false;

      part.obj.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (glassSet.has(mat)) {
          detectedCat = 'glass';
        } else if (metalSet.has(mat)) {
          detectedCat = 'metal';
        } else if (woodSet.has(mat)) {
          detectedCat = 'wood';
        }

        const isShellMat = exteriorShellMats.has(mat);
        const isEpochOrbitalTorus = eIdx === 10 && (part.stage === 1 || part.stage === 2);
        const isEpochGothicNave = eIdx === 5 && part.stage === 2 && part.delay === 0.4;
        if (isShellMat || isEpochOrbitalTorus || isEpochGothicNave) {
          isShell = true;
          if (eIdx === 10 && mat !== titaniumMat && mat !== goldFoilMat && mat !== carbonMat) {
            return;
          }
          shellMeshRecords.push({ mesh, origMat: mesh.material });
        }
      });

      part.materialCategory = detectedCat;
      part.isExteriorShell = isShell;
      if (isShell) {
        const dir = part.assembledPos.clone();
        dir.y = 0;
        if (dir.lengthSq() < 0.01) {
          dir.set(0, 0.35, 0);
        } else {
          dir.normalize().multiplyScalar(0.28);
          dir.y = 0.22;
        }
        part.cutawayOffset = dir;
      }
    });
  });

  const setCutaway = (enabled: boolean) => {
    if (cutawayActive === enabled) return;
    cutawayActive = enabled;
    shellMeshRecords.forEach((rec) => {
      rec.mesh.material = enabled ? xrayBlueprintMat : rec.origMat;
    });
  };

  const setOrbitalConfig = (finish: OrbitalFinish, spinEnabled: boolean) => {
    epoch8Built._applyOrbitalFinish?.(finish);
    epoch8Built._setSpin?.(spinEnabled);
    const targetMat =
      finish === 'gold'
        ? goldFoilMat
        : finish === 'carbon'
        ? carbonMat
        : titaniumMat;
    shellMeshRecords.forEach((rec) => {
      if (
        rec.origMat === titaniumMat ||
        rec.origMat === goldFoilMat ||
        rec.origMat === carbonMat
      ) {
        rec.origMat = targetMat;
        if (!cutawayActive) {
          rec.mesh.material = targetMat;
        }
      }
    });
  };

  return {
    epochs,
    setCutaway,
    setOrbitalConfig,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
