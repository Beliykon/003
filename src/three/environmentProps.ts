import * as THREE from 'three';
import type { EnvironmentMood, WeatherMode } from '../data/shelterData';
import type { ProceduralTextureSet } from './proceduralTextures';
import {
  createEarthLimbMaterial,
  createMoatMistShaderMaterial,
  createSkyDomeMaterial,
  createWaterCausticsMaterial,
} from './proceduralShaders';

export interface EnvironmentSystem {
  root: THREE.Group;
  update: (
    mood: EnvironmentMood,
    weatherMode: WeatherMode,
    waterVisible: boolean,
    terrainColorHex: number,
    skyTopHex: number,
    horizonHex: number,
    delta: number,
    elapsed: number
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _terrainTargetColor = new THREE.Color();
const _weatherColorTarget = new THREE.Color();

export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  if (dist < 6.8) return -0.18;
  const blend = Math.min(1, (dist - 6.8) / 7.5);
  const fbm1 = Math.sin(x * 0.18 + 0.7) * Math.cos(z * 0.19 - 0.4) * 1.45;
  const fbm2 = Math.sin(x * 0.42 - z * 0.34 + 1.2) * 0.52;
  const fbm3 = Math.cos(x * 0.85 + z * 0.78) * 0.16;
  const rise = Math.max(0, (dist - 8.0) * 0.17);
  // Dramatic distant mountain ridge crest framing the far horizon
  const backRidge = z < -10 ? Math.min(5.2, (-10 - z) * 0.24) : 0;
  return -0.18 + blend * (fbm1 + fbm2 + fbm3 + rise + backRidge);
}

/** Procedurally sculpts an organic displaced boulder or foliage cluster without blocky primitives */
function makeOrganicClusterGeo(
  radius: number,
  detail: number,
  seed: number,
  flattenBottom: number,
  jaggedness: number
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 3.8 + seed) * Math.cos(vy * 3.4 - seed * 0.7);
    const n2 = Math.cos(vz * 4.5 + vx * 2.1 + seed * 1.3);
    const disp = 1 + (n1 * 0.6 + n2 * 0.4) * jaggedness;
    let ny = vy * disp;
    if (flattenBottom > 0 && ny < -radius * flattenBottom) {
      ny = -radius * flattenBottom + (ny + radius * flattenBottom) * 0.25;
    }
    pos.setXYZ(i, vx * disp, ny, vz * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createEnvironmentSystem(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): EnvironmentSystem {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const _skyZenithTarget = new THREE.Color();
  const _skyHorizonTarget = new THREE.Color();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 0. Atmospheric Gradient Sky Dome
  const skyDomeGeo = trackGeo(new THREE.SphereGeometry(56, 32, 20));
  const skyDomeMat = trackMat(createSkyDomeMaterial());
  const skyDomeMesh = new THREE.Mesh(skyDomeGeo, skyDomeMat);
  skyDomeMesh.renderOrder = -10;
  root.add(skyDomeMesh);

  // 1. Sculpted 64x64 Multi-Octave Terrain with Vertex AO/Elevation Shading
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(82, 82, 64, 64));
  terrainGeo.rotateX(-Math.PI * 0.5);
  const posAttr = terrainGeo.attributes.position;
  const tColors = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = groundHeightAt(x, z);
    posAttr.setY(i, h);

    // Rich organic slope/elevation & moist shoreline variation
    const dist = Math.hypot(x, z);
    const basinAO = THREE.MathUtils.clamp((dist - 5.2) / 5.5, 0.52, 1.0);
    const shoreWet = dist >= 5.3 && dist <= 7.9 ? 0.74 : 1.0;
    const ridgeHighlight = THREE.MathUtils.clamp(0.88 + h * 0.08, 0.72, 1.26);
    const microVar = 0.93 + Math.sin(x * 0.9 + z * 0.7) * 0.07;
    const shade = basinAO * shoreWet * ridgeHighlight * microVar;
    tColors[i * 3] = shade;
    tColors[i * 3 + 1] = shade * 0.99;
    tColors[i * 3 + 2] = shade * 0.97;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b2129,
      vertexColors: true,
      normalMap: textures.terrainNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.35,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // 1b. Deep Calm Water Moat Channel (matte-calibrated reflection — zero harsh glare!)
  const waterGeo = trackGeo(new THREE.RingGeometry(5.28, 7.65, 64, 1));
  waterGeo.rotateX(-Math.PI * 0.5);
  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c212c,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: isSoftwareGl ? 0 : 0.24,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.48,
      transparent: true,
      opacity: 0,
    })
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.145;
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  const causticsGeo = trackGeo(new THREE.RingGeometry(5.32, 7.55, 64, 1));
  causticsGeo.rotateX(-Math.PI * 0.5);
  const causticsMat = trackMat(createWaterCausticsMaterial());
  const causticsMesh = new THREE.Mesh(causticsGeo, causticsMat);
  causticsMesh.position.y = -0.138;
  root.add(causticsMesh);

  // Subtle hovering shoreline mist sheet over water moat
  const moatMistGeo = trackGeo(new THREE.PlaneGeometry(16.6, 16.6));
  moatMistGeo.rotateX(-Math.PI * 0.5);
  const moatMistMat = trackMat(createMoatMistShaderMaterial());
  const moatMistMesh = new THREE.Mesh(moatMistGeo, moatMistMat);
  moatMistMesh.position.y = -0.075;
  root.add(moatMistMesh);

  // 2. Sculpted Multi-Cluster Organic Foliage Trees (3 overlapping organic canopy clusters + tapered bark trunk — ZERO 90s cones!)
  const treeCount = 64;
  const treeGroup = new THREE.Group();
  root.add(treeGroup);

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.135, 1.25, 8));
  trunkGeo.translate(0, 0.58, 0);
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3e2b1d,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  trunkInst.frustumCulled = false;

  const foliageWindUniform = { value: 0 };
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.35,
    })
  );
  foliageMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = foliageWindUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWindTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float swayAmt = max(0.0, transformed.y - 0.5) * 0.045;
        transformed.x += sin(uWindTime * 1.4 + position.z * 2.0) * swayAmt;
        transformed.z += cos(uWindTime * 1.1 + position.x * 2.0) * swayAmt * 0.7;`
      );
  };

  // Three overlapping organic displaced canopy lobes per tree (detail=1 -> 4x faster GPU draw!)
  const lobeLowerGeo = trackGeo(makeOrganicClusterGeo(0.62, 1, 1.3, 0.35, 0.24));
  lobeLowerGeo.scale(1.12, 0.85, 1.08);
  lobeLowerGeo.translate(0, 1.22, 0);

  const lobeMidGeo = trackGeo(makeOrganicClusterGeo(0.48, 1, 3.7, 0.25, 0.26));
  lobeMidGeo.scale(1.04, 0.92, 1.0);
  lobeMidGeo.translate(0.08, 1.72, -0.05);

  const lobeTopGeo = trackGeo(makeOrganicClusterGeo(0.32, 1, 6.1, 0.2, 0.28));
  lobeTopGeo.scale(0.95, 1.08, 0.95);
  lobeTopGeo.translate(-0.04, 2.15, 0.04);

  const crownLowerInst = new THREE.InstancedMesh(lobeLowerGeo, foliageMat, treeCount);
  const crownMidInst = new THREE.InstancedMesh(lobeMidGeo, foliageMat, treeCount);
  const crownUpperInst = new THREE.InstancedMesh(lobeTopGeo, foliageMat, treeCount);
  [crownLowerInst, crownMidInst, crownUpperInst].forEach((inst) => {
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.frustumCulled = false;
  });

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + ((i * 19) % 10) * 0.04;
    const rad = 8.4 + (((i * 53) % 100) / 100) * 14.5;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = groundHeightAt(x, z) - 0.14; // Embedded cleanly into terrain soil!
    const scale = 0.88 + ((i * 31) % 35) / 100;

    _dummy.position.set(x, y, z);
    _dummy.rotation.set(((i % 3) - 1) * 0.03, angle * 1.7, ((i % 5) - 2) * 0.025);
    _dummy.scale.set(scale, scale * (0.9 + (i % 4) * 0.09), scale);
    _dummy.updateMatrix();
    trunkInst.setMatrixAt(i, _dummy.matrix);
    crownLowerInst.setMatrixAt(i, _dummy.matrix);
    crownMidInst.setMatrixAt(i, _dummy.matrix);
    crownUpperInst.setMatrixAt(i, _dummy.matrix);

    const shade = 0.72 + ((i * 23) % 30) / 100;
    _color.setRGB(0.11 * shade, 0.26 * shade, 0.16 * shade);
    crownLowerInst.setColorAt(i, _color);
    _color.setRGB(0.13 * shade, 0.30 * shade, 0.18 * shade);
    crownMidInst.setColorAt(i, _color);
    _color.setRGB(0.16 * shade, 0.34 * shade, 0.21 * shade);
    crownUpperInst.setColorAt(i, _color);
  }
  // Forest-floor organic undergrowth shrubs & moss bushes around tree line
  const shrubCount = 56;
  const shrubGeo = trackGeo(makeOrganicClusterGeo(0.42, 1, 8.4, 0.48, 0.28));
  shrubGeo.scale(1.3, 0.65, 1.15);
  const shrubInst = new THREE.InstancedMesh(shrubGeo, foliageMat, shrubCount);
  shrubInst.castShadow = false;
  shrubInst.receiveShadow = true;
  shrubInst.frustumCulled = false;

  for (let i = 0; i < shrubCount; i++) {
    const angle = (i / shrubCount) * Math.PI * 2 + 0.14;
    const rad = 7.9 + (((i * 41) % 100) / 100) * 11.5;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = groundHeightAt(x, z) - 0.08;
    const s = 0.65 + ((i * 29) % 45) / 100;

    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, angle * 2.1, 0);
    _dummy.scale.set(s, s, s);
    _dummy.updateMatrix();
    shrubInst.setMatrixAt(i, _dummy.matrix);

    const shade = 0.65 + ((i * 19) % 30) / 100;
    _color.setRGB(0.10 * shade, 0.24 * shade, 0.14 * shade);
    shrubInst.setColorAt(i, _color);
  }
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;

  [trunkInst, crownLowerInst, crownMidInst, crownUpperInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  });
  treeGroup.add(trunkInst, crownLowerInst, crownMidInst, crownUpperInst, shrubInst);

  // 3. Embedded Craggy Granite / Martian Boulders (detail=1 for fast 60fps shadows & draws)
  const rockCount = 46;
  const rockGroup = new THREE.Group();
  root.add(rockGroup);

  const rockGeo = trackGeo(makeOrganicClusterGeo(0.62, 1, 4.9, 0.45, 0.26));
  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.94,
      metalness: 0.02,
      envMapIntensity: 0.35,
    })
  );
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = false;
  rockInst.receiveShadow = true;
  rockInst.frustumCulled = false;

  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2 + 0.25;
    const rad = 7.6 + (((i * 47) % 100) / 100) * 13.0;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = groundHeightAt(x, z);
    const scale = 0.7 + ((i * 37) % 70) / 100;

    // Sink rock firmly into soil so zero hover gap ever appears on slopes!
    _dummy.position.set(x, y - scale * 0.08, z);
    _dummy.rotation.set(0.08 * (i % 3), i * 1.1, 0.06 * (i % 4));
    _dummy.scale.set(scale * 1.35, scale * 0.68, scale * 1.05);
    _dummy.updateMatrix();
    rockInst.setMatrixAt(i, _dummy.matrix);

    const tone = 0.36 + ((i * 19) % 28) / 100;
    _color.setRGB(tone, tone * 0.96, tone * 0.94);
    rockInst.setColorAt(i, _color);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockGroup.add(rockInst);

  // 3b. Shoreline River Pebbles framing the outer water moat bank (grounded at water edge)
  const pebbleCount = 38;
  const pebbleGeo = trackGeo(makeOrganicClusterGeo(0.24, 1, 2.7, 0.5, 0.2));
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, rockMat, pebbleCount);
  pebbleInst.castShadow = false;
  pebbleInst.receiveShadow = true;
  pebbleInst.frustumCulled = false;
  for (let i = 0; i < pebbleCount; i++) {
    const a = (i / pebbleCount) * Math.PI * 2 + 0.09;
    const rad = 7.58 + (i % 3) * 0.22;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;
    const y = groundHeightAt(x, z) - 0.06;
    const s = 0.7 + ((i * 17) % 45) / 100;
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, a * 1.9, 0);
    _dummy.scale.set(s * 1.3, s * 0.55, s);
    _dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, _dummy.matrix);
    _color.setRGB(0.32, 0.34, 0.36);
    pebbleInst.setColorAt(i, _color);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  root.add(pebbleInst);

  // 4. Stepped Architectural Distant City Skyline (grounded deep into earth + penthouse setbacks)
  const towerCount = 38;
  const cityGroup = new THREE.Group();
  root.add(cityGroup);

  const towerBaseGeo = trackGeo(new THREE.BoxGeometry(1.15, 1.0, 1.15));
  towerBaseGeo.translate(0, 0.5, 0);
  const towerTopGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.24, 0.72));
  towerTopGeo.translate(0, 1.12, 0);
  const towerSpireGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.065, 0.34, 6));
  towerSpireGeo.translate(0, 1.4, 0);
  const towerBeaconGeo = trackGeo(new THREE.SphereGeometry(0.035, 8, 6));
  towerBeaconGeo.translate(0, 1.57, 0);

  const towerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x131d2b,
      emissive: 0x1b324c,
      emissiveMap: textures.glassFacadeEmissive,
      emissiveIntensity: 0.52,
      roughness: 0.28,
      metalness: 0.78,
    })
  );
  const spireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b4859,
      roughness: 0.32,
      metalness: 0.85,
    })
  );
  const spireBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a36,
      emissive: 0xff4d29,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    })
  );
  const towerInst = new THREE.InstancedMesh(towerBaseGeo, towerMat, towerCount);
  const towerCrownInst = new THREE.InstancedMesh(towerTopGeo, towerMat, towerCount);
  const towerSpireInst = new THREE.InstancedMesh(towerSpireGeo, spireMat, towerCount);
  const towerBeaconInst = new THREE.InstancedMesh(towerBeaconGeo, spireBeaconMat, towerCount);
  towerInst.frustumCulled = false;
  towerCrownInst.frustumCulled = false;
  towerSpireInst.frustumCulled = false;
  towerBeaconInst.frustumCulled = false;

  for (let i = 0; i < towerCount; i++) {
    const angle = -Math.PI * 0.85 + (i / towerCount) * Math.PI * 1.5;
    const rad = 12.6 + (((i * 61) % 100) / 100) * 11.5;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = groundHeightAt(x, z);
    const h = 3.2 + (((i * 43) % 100) / 100) * 6.8;
    const w = 0.85 + ((i * 17) % 45) / 100;

    // Sink 1.8u deep into sloped terrain so towers sit anchored in the earth, never floating!
    _dummy.position.set(x, y - 1.8, z);
    _dummy.rotation.set(0, angle * 0.5, 0);
    _dummy.scale.set(w, h, w);
    _dummy.updateMatrix();
    towerInst.setMatrixAt(i, _dummy.matrix);
    towerCrownInst.setMatrixAt(i, _dummy.matrix);
    towerSpireInst.setMatrixAt(i, _dummy.matrix);
    towerBeaconInst.setMatrixAt(i, _dummy.matrix);
  }
  towerInst.instanceMatrix.needsUpdate = true;
  towerCrownInst.instanceMatrix.needsUpdate = true;
  towerSpireInst.instanceMatrix.needsUpdate = true;
  towerBeaconInst.instanceMatrix.needsUpdate = true;
  cityGroup.add(towerInst, towerCrownInst, towerSpireInst, towerBeaconInst);

  // 5. Deep-Space Multi-Spectral Starfield + Planetary Earth Horizon Limb
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  const starCols = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = Math.acos(0.12 + ((i * 29) % 88) / 100);
    const r = 28 + (i % 14);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 2;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const spec = i % 7;
    if (spec === 0) {
      // Hot blue-white O/B star
      starCols[i * 3] = 0.68;
      starCols[i * 3 + 1] = 0.86;
      starCols[i * 3 + 2] = 1.0;
    } else if (spec === 1) {
      // Warm amber K-type star
      starCols[i * 3] = 1.0;
      starCols[i * 3 + 1] = 0.84;
      starCols[i * 3 + 2] = 0.62;
    } else {
      const lum = 0.72 + ((i * 19) % 28) / 100;
      starCols[i * 3] = lum;
      starCols[i * 3 + 1] = lum;
      starCols[i * 3 + 2] = lum * 0.98;
    }
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      map: textures.dustParticle,
      size: 0.24,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const starField = new THREE.Points(starGeo, starMat);
  root.add(starField);

  const planetGeo = trackGeo(new THREE.SphereGeometry(24, 56, 36));
  const planetMat = trackMat(createEarthLimbMaterial());
  const planetArc = new THREE.Mesh(planetGeo, planetMat);
  planetArc.position.set(-2, -26.0, -10);
  root.add(planetArc);

  // 5b. Living Wildlife & Distant Atmosphere: Soaring Birds + Horizon Cloud Banks + City Skyway Drones
  const birdCount = 9;
  const birdGroup = new THREE.Group();
  root.add(birdGroup);
  const birdMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a202c,
      roughness: 0.85,
      side: THREE.DoubleSide,
    })
  );
  const wingGeo = trackGeo(new THREE.BufferGeometry());
  wingGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, 0, 0.04, 0.28, 0.03, -0.05, 0, 0, -0.06]), 3)
  );
  wingGeo.computeVertexNormals();
  const birds: { pivot: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh; speed: number; rad: number; baseY: number; phase: number }[] = [];
  for (let b = 0; b < birdCount; b++) {
    const pivot = new THREE.Group();
    const wingL = new THREE.Mesh(wingGeo, birdMat);
    wingL.scale.x = -1;
    const wingR = new THREE.Mesh(wingGeo, birdMat);
    pivot.add(wingL, wingR);
    birdGroup.add(pivot);
    birds.push({
      pivot,
      wingL,
      wingR,
      speed: 0.14 + (b % 3) * 0.035,
      rad: 8.5 + (b % 4) * 2.2,
      baseY: 4.8 + (b % 3) * 0.9,
      phase: b * 0.72,
    });
  }

  // Drifting Atmospheric Cloud Banks along distant horizon ridge
  const cloudCount = 12;
  const cloudGeo = trackGeo(makeOrganicClusterGeo(1.15, 1, 5.2, 0.55, 0.25));
  cloudGeo.scale(2.4, 0.58, 1.2);
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9e2ec,
      roughness: 1.0,
      metalness: 0.0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  cloudInst.frustumCulled = false;
  for (let c = 0; c < cloudCount; c++) {
    const a = (c / cloudCount) * Math.PI * 2;
    const r = 21 + (c % 3) * 3.5;
    _dummy.position.set(Math.cos(a) * r, 5.8 + (c % 3) * 1.1, Math.sin(a) * r);
    _dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
    const s = 0.85 + (c % 4) * 0.22;
    _dummy.scale.set(s, s * 0.7, s);
    _dummy.updateMatrix();
    cloudInst.setMatrixAt(c, _dummy.matrix);
  }
  cloudInst.instanceMatrix.needsUpdate = true;
  root.add(cloudInst);

  // Distant City Dusk Aerial Traffic / Skyway Light Drones
  const droneCount = 16;
  const dronePos = new Float32Array(droneCount * 3);
  const droneGeo = trackGeo(new THREE.BufferGeometry());
  const dronePosAttr = new THREE.BufferAttribute(dronePos, 3);
  droneGeo.setAttribute('position', dronePosAttr);
  const droneMat = trackMat(
    new THREE.PointsMaterial({
      map: textures.dustParticle,
      color: 0xfcd34d,
      size: 0.2,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dronePoints = new THREE.Points(droneGeo, droneMat);
  dronePoints.frustumCulled = false;
  root.add(dronePoints);

  // 6. Procedural Era Weather Particles
  const weatherCount = 110;
  const weatherPositions = new Float32Array(weatherCount * 3);
  const weatherSeeds = new Float32Array(weatherCount);
  for (let i = 0; i < weatherCount; i++) {
    weatherPositions[i * 3] = (((i * 73) % 100) / 100 - 0.5) * 14;
    weatherPositions[i * 3 + 1] = (((i * 41) % 100) / 100) * 6.8 + 0.1;
    weatherPositions[i * 3 + 2] = (((i * 97) % 100) / 100 - 0.5) * 12;
    weatherSeeds[i] = ((i * 59) % 100) / 100;
  }
  const weatherGeo = trackGeo(new THREE.BufferGeometry());
  const weatherPosAttr = new THREE.BufferAttribute(weatherPositions, 3);
  weatherGeo.setAttribute('position', weatherPosAttr);

  const weatherMat = trackMat(
    new THREE.PointsMaterial({
      map: textures.dustParticle,
      color: 0xffffff,
      size: 0.11,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
  root.add(weatherPoints);

  let treeW = 0;
  let rockW = 1;
  let cityW = 0;
  let spaceW = 0;
  let orbitW = 0;
  let waterW = 0;

  return {
    root,
    update: (
      mood,
      weatherMode,
      waterVisible,
      terrainColorHex,
      skyTopHex,
      horizonHex,
      delta,
      elapsed
    ) => {
      _terrainTargetColor.setHex(terrainColorHex);
      terrainMat.color.lerp(_terrainTargetColor, 1 - Math.exp(-3.5 * delta));

      _skyZenithTarget.setHex(skyTopHex);
      _skyHorizonTarget.setHex(horizonHex);
      skyDomeMat.uniforms.uZenithColor.value.lerp(_skyZenithTarget, 1 - Math.exp(-3.5 * delta));
      skyDomeMat.uniforms.uHorizonColor.value.lerp(_skyHorizonTarget, 1 - Math.exp(-3.5 * delta));
      skyDomeMat.uniforms.uTime.value = elapsed;

      const targetTree =
        mood === 'valley' || mood === 'mediterranean' || mood === 'forest' ? 1 : 0;
      const targetRock = mood === 'tundra' || mood === 'mars' ? 1 : 0;
      const targetCity = mood === 'city' ? 1 : 0;
      const targetSpace = mood === 'mars' || mood === 'orbit' ? 1 : 0;
      const targetOrbit = mood === 'orbit' ? 1 : 0;
      const targetWater = waterVisible ? 1 : 0;

      treeW = THREE.MathUtils.damp(treeW, targetTree, 4.5, delta);
      rockW = THREE.MathUtils.damp(rockW, targetRock, 4.5, delta);
      cityW = THREE.MathUtils.damp(cityW, targetCity, 4.5, delta);
      spaceW = THREE.MathUtils.damp(spaceW, targetSpace, 4.5, delta);
      orbitW = THREE.MathUtils.damp(orbitW, targetOrbit, 4.5, delta);
      waterW = THREE.MathUtils.damp(waterW, targetWater, 4.5, delta);

      treeGroup.visible = treeW > 0.01;
      treeGroup.position.y = (1 - treeW) * -3.5;
      foliageWindUniform.value = elapsed;
      foliageMat.color.setHex(
        mood === 'mediterranean' ? 0xd9e3c0 : mood === 'forest' ? 0xb7d4c8 : 0xeef5ea
      );

      birdGroup.visible = treeW > 0.35;
      if (birdGroup.visible) {
        for (let b = 0; b < birds.length; b++) {
          const bd = birds[b];
          const ang = elapsed * bd.speed + bd.phase;
          bd.pivot.position.set(
            Math.cos(ang) * bd.rad,
            bd.baseY + Math.sin(elapsed * 0.9 + bd.phase) * 0.35,
            Math.sin(ang) * bd.rad - 2.0
          );
          bd.pivot.rotation.y = -ang;
          const flap = Math.sin(elapsed * 7.2 + bd.phase * 3.0) * 0.45;
          bd.wingL.rotation.z = -flap;
          bd.wingR.rotation.z = flap;
        }
      }

      cloudInst.visible = spaceW < 0.85;
      if (cloudInst.visible) {
        cloudMat.opacity = (1 - spaceW) * 0.2;
        cloudInst.rotation.y = elapsed * 0.012;
      }

      rockGroup.visible = rockW > 0.01;
      rockGroup.position.y = (1 - rockW) * -2.5;
      rockMat.color.setHex(mood === 'mars' ? 0xb55a40 : 0x6f7885);
      pebbleInst.visible = waterW > 0.05;

      cityGroup.visible = cityW > 0.01;
      cityGroup.position.y = (1 - cityW) * -9.5;
      dronePoints.visible = cityW > 0.3;
      if (cityGroup.visible) {
        spireBeaconMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.8) * 0.7;
        for (let d = 0; d < droneCount; d++) {
          const dir = d % 2 === 0 ? 1 : -1;
          const ang = elapsed * (0.16 + (d % 4) * 0.04) * dir + d * 0.4;
          const rad = 11.5 + (d % 5) * 1.8;
          dronePos[d * 3] = Math.cos(ang) * rad;
          dronePos[d * 3 + 1] = 2.6 + (d % 4) * 1.1;
          dronePos[d * 3 + 2] = Math.sin(ang) * rad;
        }
        dronePosAttr.needsUpdate = true;
      }

      starField.visible = spaceW > 0.01;
      starMat.opacity = spaceW * 0.9;
      starField.rotation.y = elapsed * 0.008;

      planetArc.visible = orbitW > 0.01;
      planetMat.uniforms.uOpacity.value = orbitW * 0.96;
      planetMat.uniforms.uTime.value = elapsed;
      terrainMesh.visible = orbitW < 0.95;

      waterMesh.visible = waterW > 0.01;
      causticsMesh.visible = waterW > 0.01;
      moatMistMesh.visible = waterW > 0.01;
      if (waterMesh.visible) {
        waterMat.opacity = waterW * 0.92;
        textures.waterNormal.offset.x = (elapsed * 0.018) % 1;
        textures.waterNormal.offset.y = (elapsed * 0.014) % 1;
        causticsMat.uniforms.uTime.value = elapsed;
        causticsMat.uniforms.uOpacity.value = waterW * 0.055;
        moatMistMat.uniforms.uTime.value = elapsed;
        moatMistMat.uniforms.uOpacity.value = waterW * 0.12;
      }

      let vx = 0;
      let vy = -0.6;
      let targetSize = 0.11;
      let targetOpacity = 0.42;
      if (weatherMode === 'snow') {
        _weatherColorTarget.setHex(0xeaf4ff);
        vx = 0.25;
        vy = -0.65;
        targetSize = 0.12;
        targetOpacity = 0.5;
      } else if (weatherMode === 'rain') {
        _weatherColorTarget.setHex(0x9ec5e8);
        vx = -0.45;
        vy = -4.2;
        targetSize = 0.08;
        targetOpacity = 0.36;
      } else if (weatherMode === 'embers') {
        _weatherColorTarget.setHex(0xff9b3d);
        vx = 0.15;
        vy = 0.85;
        targetSize = 0.11;
        targetOpacity = 0.55;
      } else if (weatherMode === 'dust') {
        _weatherColorTarget.setHex(mood === 'mars' ? 0xfb923c : 0xfde68a);
        vx = 0.75;
        vy = 0.05;
        targetSize = 0.1;
        targetOpacity = 0.36;
      } else {
        _weatherColorTarget.setHex(0xc4b5fd);
        vx = 1.15;
        vy = 0.12;
        targetSize = 0.09;
        targetOpacity = 0.34;
      }

      weatherMat.color.lerp(_weatherColorTarget, 1 - Math.exp(-4 * delta));
      weatherMat.size = THREE.MathUtils.damp(weatherMat.size, targetSize, 5, delta);
      weatherMat.opacity = THREE.MathUtils.damp(weatherMat.opacity, targetOpacity, 5, delta);

      for (let i = 0; i < weatherCount; i++) {
        const idx = i * 3;
        const speedMul = 0.75 + weatherSeeds[i] * 0.55;
        let px = weatherPositions[idx] + vx * speedMul * delta;
        let py = weatherPositions[idx + 1] + vy * speedMul * delta;
        let pz = weatherPositions[idx + 2];

        if (weatherMode === 'snow' || weatherMode === 'embers') {
          px += Math.sin(elapsed * 1.4 + i) * 0.2 * delta;
        }

        if (py < 0.05) py = 6.7;
        if (py > 6.8) py = 0.1;
        if (px > 7) px = -7;
        if (px < -7) px = 7;
        if (pz > 6) pz = -6;
        if (pz < -6) pz = 6;

        weatherPositions[idx] = px;
        weatherPositions[idx + 1] = py;
        weatherPositions[idx + 2] = pz;
      }
      weatherPosAttr.needsUpdate = true;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
