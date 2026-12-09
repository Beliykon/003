import * as THREE from 'three';

export interface ProceduralTextureSet {
  plinthColor: THREE.CanvasTexture;
  plinthNormal: THREE.CanvasTexture;
  plinthStrataColor: THREE.CanvasTexture;
  blueprintGrid: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  leatherNormal: THREE.CanvasTexture;
  stoneColor: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  terracottaColor: THREE.CanvasTexture;
  terracottaNormal: THREE.CanvasTexture;
  slateColor: THREE.CanvasTexture;
  slateNormal: THREE.CanvasTexture;
  terrainNormal: THREE.CanvasTexture;
  glassFacadeEmissive: THREE.CanvasTexture;
  solarGridColor: THREE.CanvasTexture;
  carbonColor: THREE.CanvasTexture;
  metalNormal: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dustParticle: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createNormalFromHeight(
  size: number,
  strength: number,
  heightFn: (x: number, y: number) => number,
  repeat = 1
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = heightFn((x - 1 + size) % size, y);
      const hR = heightFn((x + 1) % size, y);
      const hD = heightFn(x, (y - 1 + size) % size);
      const hU = heightFn(x, (y + 1) % size);

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) tex.repeat.set(repeat, repeat);
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Matte Architectural Museum Basalt Plinth (Smithsonian-grade calibrated drafting dial)
  const [plinthC, plinthCtx] = makeCanvas(512);
  const plinthRadGrad = plinthCtx.createRadialGradient(256, 256, 22, 256, 256, 256);
  plinthRadGrad.addColorStop(0.0, '#1C2129');
  plinthRadGrad.addColorStop(0.58, '#14181F');
  plinthRadGrad.addColorStop(0.88, '#0F1318');
  plinthRadGrad.addColorStop(1.0, '#0A0D11');
  plinthCtx.fillStyle = plinthRadGrad;
  plinthCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 11000; i++) {
    const x = (i * 197) % 512;
    const y = (i * 313) % 512;
    const shade = 15 + (i % 18);
    plinthCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.36)`;
    plinthCtx.fillRect(x, y, 2, 2);
  }
  // Engraved concentric architectural reference rings & compass crosshairs
  [124, 186, 228, 241].forEach((radius, idx) => {
    plinthCtx.strokeStyle =
      idx === 3 ? 'rgba(212, 163, 89, 0.24)' : 'rgba(212, 163, 89, 0.09)';
    plinthCtx.lineWidth = idx === 3 ? 1.25 : 0.85;
    plinthCtx.beginPath();
    plinthCtx.arc(256, 256, radius, 0, Math.PI * 2);
    plinthCtx.stroke();
  });
  plinthCtx.strokeStyle = 'rgba(212, 163, 89, 0.07)';
  plinthCtx.lineWidth = 0.8;
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI;
    plinthCtx.beginPath();
    plinthCtx.moveTo(256 + Math.cos(a) * 124, 256 + Math.sin(a) * 124);
    plinthCtx.lineTo(256 - Math.cos(a) * 124, 256 - Math.sin(a) * 124);
    plinthCtx.stroke();
  }
  plinthCtx.strokeStyle = 'rgba(212, 163, 89, 0.2)';
  for (let d = 0; d < 72; d++) {
    const a = (d / 72) * Math.PI * 2;
    const isMajor = d % 6 === 0;
    const r0 = isMajor ? 228 : d % 2 === 0 ? 234 : 237;
    plinthCtx.lineWidth = isMajor ? 1.25 : 0.8;
    plinthCtx.beginPath();
    plinthCtx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    plinthCtx.lineTo(256 + Math.cos(a) * 244, 256 + Math.sin(a) * 244);
    plinthCtx.stroke();
  }

  const plinthColor = new THREE.CanvasTexture(plinthC);
  plinthColor.colorSpace = THREE.SRGBColorSpace;
  plinthColor.anisotropy = maxAnisotropy;

  const plinthNormal = createNormalFromHeight(256, 0.9, (x, y) => {
    return (
      Math.sin(x * 0.25) * Math.cos(y * 0.25) * 0.08 +
      (((x * 73 + y * 139) % 29) / 29) * 0.1
    );
  }, 4);

  // 1b. Geological Strata Skirt
  const [strataC, strataCtx] = makeCanvas(512);
  const strataGrad = strataCtx.createLinearGradient(0, 0, 0, 512);
  strataGrad.addColorStop(0.0, '#22262E');
  strataGrad.addColorStop(0.32, '#34281F');
  strataGrad.addColorStop(0.68, '#1E222A');
  strataGrad.addColorStop(1.0, '#101318');
  strataCtx.fillStyle = strataGrad;
  strataCtx.fillRect(0, 0, 512, 512);
  for (let band = 0; band < 6; band++) {
    const baseY = 64 + band * 72;
    strataCtx.strokeStyle =
      band % 2 === 0 ? 'rgba(212, 163, 89, 0.16)' : 'rgba(148, 163, 184, 0.12)';
    strataCtx.lineWidth = 2;
    strataCtx.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = baseY + Math.sin((x / 512) * Math.PI * 4 + band) * 8;
      if (x === 0) strataCtx.moveTo(x, y);
      else strataCtx.lineTo(x, y);
    }
    strataCtx.stroke();
  }
  const plinthStrataColor = new THREE.CanvasTexture(strataC);
  plinthStrataColor.colorSpace = THREE.SRGBColorSpace;
  plinthStrataColor.wrapS = THREE.RepeatWrapping;
  plinthStrataColor.repeat.set(4, 1);
  plinthStrataColor.anisotropy = maxAnisotropy;

  // 1c. Blueprint Calibration Grid (shown subtly only on transitions/scatter)
  const [bpC, bpCtx] = makeCanvas(512);
  bpCtx.clearRect(0, 0, 512, 512);
  bpCtx.strokeStyle = 'rgba(229, 195, 132, 0.28)';
  bpCtx.lineWidth = 1;
  [110, 175, 240].forEach((r) => {
    bpCtx.beginPath();
    bpCtx.arc(256, 256, r, 0, Math.PI * 2);
    bpCtx.stroke();
  });
  const blueprintGrid = new THREE.CanvasTexture(bpC);
  blueprintGrid.colorSpace = THREE.SRGBColorSpace;
  blueprintGrid.anisotropy = maxAnisotropy;

  // 2. Fine Realistic Straight Timber Grain (NO wavy cartoon stripes!)
  const [woodC, woodCtx] = makeCanvas(512);
  const [woodRC, woodRCtx] = makeCanvas(256);
  woodCtx.fillStyle = '#6A4A31';
  woodCtx.fillRect(0, 0, 512, 512);
  woodRCtx.fillStyle = '#C8C8C8';
  woodRCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 512; x += 2) {
    const fiber = Math.sin(x * 0.45) * 6 + ((x * 23) % 14) - 7;
    const tone = 82 + fiber;
    woodCtx.fillStyle = `rgb(${Math.round(tone + 18)}, ${Math.round(tone - 2)}, ${Math.round(
      tone - 24
    )})`;
    woodCtx.fillRect(x, 0, 2, 512);
    if (x % 4 === 0) {
      const rTone = 178 + ((x * 17) % 45);
      woodRCtx.fillStyle = `rgb(${rTone},${rTone},${rTone})`;
      woodRCtx.fillRect(x / 2, 0, 2, 256);
    }
  }
  // Subtle plank seams
  woodCtx.fillStyle = 'rgba(28, 16, 9, 0.35)';
  for (let px = 0; px < 512; px += 128) {
    woodCtx.fillRect(px, 0, 2, 512);
  }
  const woodColor = new THREE.CanvasTexture(woodC);
  woodColor.colorSpace = THREE.SRGBColorSpace;
  woodColor.wrapS = THREE.RepeatWrapping;
  woodColor.wrapT = THREE.RepeatWrapping;
  woodColor.anisotropy = maxAnisotropy;

  const woodNormal = createNormalFromHeight(256, 1.35, (x, y) => {
    const plank = x % 64 < 2 ? -0.42 : 0;
    const fineGrain = Math.sin(x * 1.1 + Math.sin(y * 0.08) * 0.35) * 0.12;
    return plank + fineGrain;
  });

  const woodRoughness = new THREE.CanvasTexture(woodRC);
  woodRoughness.wrapS = THREE.RepeatWrapping;
  woodRoughness.wrapT = THREE.RepeatWrapping;

  // 2b. Pebbled Organic Rawhide / Leather Normal (for Paleolithic Hides)
  const leatherNormal = createNormalFromHeight(256, 1.5, (x, y) => {
    const cellA = Math.sin(x * 0.55 + Math.cos(y * 0.45)) * 0.16;
    const cellB = Math.cos(y * 0.62 - Math.sin(x * 0.48)) * 0.16;
    const speckle = (((x * 41 + y * 97) % 17) / 17) * 0.1;
    return cellA + cellB + speckle;
  }, 3);

  // 3. Natural Ashlar Stone (veined travertine highlights + beveled block mortar shadows)
  const [stoneC, stoneCtx] = makeCanvas(512);
  stoneCtx.fillStyle = '#9D9586';
  stoneCtx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = ((r * 19 + (c + 2) * 31) % 24) - 12;
      const bx = c * colW + offset + 2;
      const by = r * rowH + 2;
      const bw = colW - 4;
      const bh = rowH - 4;
      const bGrad = stoneCtx.createLinearGradient(bx, by, bx, by + bh);
      bGrad.addColorStop(0.0, `rgb(${198 + shade}, ${190 + shade}, ${175 + shade})`);
      bGrad.addColorStop(0.85, `rgb(${184 + shade}, ${176 + shade}, ${161 + shade})`);
      bGrad.addColorStop(1.0, `rgb(${164 + shade}, ${156 + shade}, ${142 + shade})`);
      stoneCtx.fillStyle = bGrad;
      stoneCtx.fillRect(bx, by, bw, bh);
      // Subtle top bevel highlight
      stoneCtx.fillStyle = 'rgba(255, 250, 238, 0.14)';
      stoneCtx.fillRect(bx, by, bw, 2);
    }
  }
  // Subtle mineral veins & pitting
  for (let v = 0; v < 24; v++) {
    const vy = (v * 23) % 512;
    stoneCtx.strokeStyle = 'rgba(128, 118, 102, 0.12)';
    stoneCtx.lineWidth = 1.2;
    stoneCtx.beginPath();
    stoneCtx.moveTo(0, vy);
    for (let vx = 0; vx <= 512; vx += 32) {
      stoneCtx.lineTo(vx, vy + Math.sin(vx * 0.04 + v) * 3);
    }
    stoneCtx.stroke();
  }
  for (let i = 0; i < 3800; i++) {
    const v = 132 + (i % 54);
    stoneCtx.fillStyle = `rgba(${v}, ${v - 6}, ${v - 14}, 0.2)`;
    stoneCtx.fillRect((i * 113) % 512, (i * 197) % 512, 3, 2);
  }
  const stoneColor = new THREE.CanvasTexture(stoneC);
  stoneColor.colorSpace = THREE.SRGBColorSpace;
  stoneColor.wrapS = THREE.RepeatWrapping;
  stoneColor.wrapT = THREE.RepeatWrapping;
  stoneColor.anisotropy = maxAnisotropy;

  const stoneNormal = createNormalFromHeight(256, 1.85, (x, y) => {
    const r = Math.floor(y / 32);
    const localY = y % 32;
    const offset = (r % 2) * 32;
    const localX = (x + offset) % 64;
    const isMortar = localY < 2 || localX < 2;
    const grain = (((x * 53 + y * 89) % 23) / 23) * 0.14;
    return (isMortar ? -0.45 : 0.0) + grain;
  });

  const [stoneRC, stoneRCtx] = makeCanvas(256);
  stoneRCtx.fillStyle = '#C4C4C4';
  stoneRCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const r = 155 + (i % 75);
    stoneRCtx.fillStyle = `rgb(${r},${r},${r})`;
    stoneRCtx.fillRect((i * 71) % 256, (i * 149) % 256, 3, 2);
  }
  const stoneRoughness = new THREE.CanvasTexture(stoneRC);
  stoneRoughness.wrapS = THREE.RepeatWrapping;
  stoneRoughness.wrapT = THREE.RepeatWrapping;

  // 4. Staggered Clay Terracotta Barrel-Tile Roof (curved cylinder lighting + shadow lip)
  const [terraC, terraCtx] = makeCanvas(512);
  terraCtx.fillStyle = '#6B2F1E';
  terraCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const xOff = (row % 2) * 16;
    for (let col = -1; col < 16; col++) {
      const shade = ((row * 11 + (col + 2) * 17) % 26) - 13;
      const tx = col * 32 + xOff + 1;
      const ty = row * 32 + 1;
      const tGrad = terraCtx.createLinearGradient(tx, ty, tx + 30, ty);
      tGrad.addColorStop(0.0, `rgb(${124 + shade}, ${58 + shade}, ${38 + Math.round(shade * 0.5)})`);
      tGrad.addColorStop(0.45, `rgb(${168 + shade}, ${86 + shade}, ${56 + Math.round(shade * 0.5)})`);
      tGrad.addColorStop(1.0, `rgb(${112 + shade}, ${52 + shade}, ${34 + Math.round(shade * 0.5)})`);
      terraCtx.fillStyle = tGrad;
      terraCtx.fillRect(tx, ty, 30, 29);
      terraCtx.fillStyle = 'rgba(26, 10, 6, 0.35)';
      terraCtx.fillRect(tx, ty + 27, 30, 3);
    }
  }
  const terracottaColor = new THREE.CanvasTexture(terraC);
  terracottaColor.colorSpace = THREE.SRGBColorSpace;
  terracottaColor.wrapS = THREE.RepeatWrapping;
  terracottaColor.wrapT = THREE.RepeatWrapping;
  terracottaColor.anisotropy = maxAnisotropy;

  const terracottaNormal = createNormalFromHeight(256, 2.2, (x, y) => {
    const r = Math.floor(y / 16);
    const localY = (y % 16) / 16;
    const xOff = (r % 2) * 8;
    const localX = ((x + xOff) % 16) / 16;
    return localY * 0.4 + Math.sin(localX * Math.PI) * 0.45;
  });

  // 4b. Natural Staggered Dark Slate Roof Shingles (replaces uniform grid!)
  const [slateC, slateCtx] = makeCanvas(512);
  slateCtx.fillStyle = '#252C36';
  slateCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const xOff = (row % 2) * 24;
    for (let col = -1; col < 12; col++) {
      const shade = ((row * 13 + (col + 2) * 29) % 16) - 8;
      slateCtx.fillStyle = `rgb(${38 + shade}, ${45 + shade}, ${55 + shade})`;
      slateCtx.fillRect(col * 48 + xOff + 1, row * 32 + 1, 46, 30);
    }
  }
  const slateColor = new THREE.CanvasTexture(slateC);
  slateColor.colorSpace = THREE.SRGBColorSpace;
  slateColor.wrapS = THREE.RepeatWrapping;
  slateColor.wrapT = THREE.RepeatWrapping;
  slateColor.anisotropy = maxAnisotropy;

  const slateNormal = createNormalFromHeight(256, 1.85, (x, y) => {
    const r = Math.floor(y / 16);
    const localY = y % 16;
    const xOff = (r % 2) * 12;
    const localX = (x + xOff) % 24;
    const seam = localY < 2 ? -0.45 : localX < 2 ? -0.25 : 0;
    const rock = (((x * 37 + y * 73) % 19) / 19) * 0.1;
    return (localY / 16) * 0.2 + seam + rock;
  });

  // 4c. Macro Organic Terrain Normal (seamless fBm geological grain — zero tile artifacts!)
  const terrainNormal = createNormalFromHeight(256, 1.6, (x, y) => {
    const u = (x / 256) * Math.PI * 2;
    const v = (y / 256) * Math.PI * 2;
    return (
      Math.sin(u * 3 + Math.cos(v * 2)) * 0.22 +
      Math.cos(v * 5 - Math.sin(u * 4)) * 0.14 +
      (((x * 61 + y * 103) % 23) / 23) * 0.08
    );
  }, 6);

  // 5. Skyscraper Architectural Curtain-Wall Interior Illumination Grid
  const [glassC, glassCtx] = makeCanvas(512);
  glassCtx.fillStyle = '#070E17';
  glassCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 24; r++) {
    // Dark structural spandrel floor band every 3rd row
    const isSpandrel = r % 3 === 2;
    for (let c = 0; c < 16; c++) {
      const wx = c * 32 + 4;
      const wy = r * 21 + 3;
      if (isSpandrel) {
        glassCtx.fillStyle = '#0B1420';
        glassCtx.fillRect(wx, wy, 24, 15);
        continue;
      }
      const seed = (r * 11 + c * 17) % 10;
      if (seed < 2) {
        glassCtx.fillStyle = '#0E1927';
        glassCtx.fillRect(wx, wy, 24, 15);
      } else {
        const wGrad = glassCtx.createLinearGradient(wx, wy, wx, wy + 15);
        if (seed < 6) {
          wGrad.addColorStop(0.0, '#F5D692');
          wGrad.addColorStop(0.45, '#B58D4A');
          wGrad.addColorStop(1.0, '#362A1B');
        } else {
          wGrad.addColorStop(0.0, '#9AD0FA');
          wGrad.addColorStop(0.5, '#4A7BA8');
          wGrad.addColorStop(1.0, '#16283D');
        }
        glassCtx.fillStyle = wGrad;
        glassCtx.fillRect(wx, wy, 24, 15);
        // Subtle vertical office mullion divider inside pane
        glassCtx.fillStyle = 'rgba(7, 14, 23, 0.55)';
        glassCtx.fillRect(wx + 11, wy, 2, 15);
      }
    }
  }
  const glassFacadeEmissive = new THREE.CanvasTexture(glassC);
  glassFacadeEmissive.colorSpace = THREE.SRGBColorSpace;
  glassFacadeEmissive.anisotropy = maxAnisotropy;

  // 6. Solar Array Photovoltaic Cells
  const [solarC, solarCtx] = makeCanvas(256);
  solarCtx.fillStyle = '#0D1930';
  solarCtx.fillRect(0, 0, 256, 256);
  solarCtx.strokeStyle = '#C9984D';
  solarCtx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    solarCtx.beginPath();
    solarCtx.moveTo(i, 0);
    solarCtx.lineTo(i, 256);
    solarCtx.stroke();
    solarCtx.beginPath();
    solarCtx.moveTo(0, i);
    solarCtx.lineTo(256, i);
    solarCtx.stroke();
  }
  const solarGridColor = new THREE.CanvasTexture(solarC);
  solarGridColor.colorSpace = THREE.SRGBColorSpace;
  solarGridColor.anisotropy = maxAnisotropy;

  // 7. Carbon Composite & Metal Panel Seams
  const [carbC, carbCtx] = makeCanvas(256);
  carbCtx.fillStyle = '#181B22';
  carbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const even = ((x + y) / 8) % 2 === 0;
      carbCtx.fillStyle = even ? '#262C36' : '#13161C';
      carbCtx.fillRect(x, y, 7, 7);
    }
  }
  const carbonColor = new THREE.CanvasTexture(carbC);
  carbonColor.colorSpace = THREE.SRGBColorSpace;
  carbonColor.wrapS = THREE.RepeatWrapping;
  carbonColor.wrapT = THREE.RepeatWrapping;
  carbonColor.repeat.set(6, 6);
  carbonColor.anisotropy = maxAnisotropy;

  const metalNormal = createNormalFromHeight(256, 1.7, (x, y) => {
    const seam = x % 64 < 2 || y % 64 < 2 ? -0.45 : 0;
    const brush = Math.sin(y * 1.4) * 0.04;
    return seam + brush;
  }, 2);

  const [metRC, metRCtx] = makeCanvas(256);
  metRCtx.fillStyle = '#555555';
  metRCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const tone = 68 + ((y * 19) % 42);
    metRCtx.fillStyle = `rgb(${tone},${tone},${tone})`;
    metRCtx.fillRect(0, y, 256, 1);
  }
  const metalRoughness = new THREE.CanvasTexture(metRC);
  metalRoughness.wrapS = THREE.RepeatWrapping;
  metalRoughness.wrapT = THREE.RepeatWrapping;

  // 8. Water Normal Map
  const waterNormal = createNormalFromHeight(256, 1.8, (x, y) => {
    const u = (x / 256) * Math.PI * 2;
    const v = (y / 256) * Math.PI * 2;
    return Math.sin(u * 4 + v * 2) * 0.22 + Math.cos(v * 5 - u * 3) * 0.2;
  }, 4);

  // 9. Contact Shadow & Dust Particle
  const [shadC, shadCtx] = makeCanvas(256);
  const shadGrad = shadCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  shadGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  shadGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  shadGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shadCtx.fillStyle = shadGrad;
  shadCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadC);

  const [dustC, dustCtx] = makeCanvas(64);
  const dGrad = dustCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  dGrad.addColorStop(0, 'rgba(255, 248, 232, 1)');
  dGrad.addColorStop(0.35, 'rgba(255, 224, 170, 0.45)');
  dGrad.addColorStop(1, 'rgba(255, 224, 170, 0)');
  dustCtx.fillStyle = dGrad;
  dustCtx.fillRect(0, 0, 64, 64);
  const dustParticle = new THREE.CanvasTexture(dustC);

  return {
    plinthColor,
    plinthNormal,
    plinthStrataColor,
    blueprintGrid,
    woodColor,
    woodNormal,
    woodRoughness,
    leatherNormal,
    stoneColor,
    stoneNormal,
    stoneRoughness,
    terracottaColor,
    terracottaNormal,
    slateColor,
    slateNormal,
    terrainNormal,
    glassFacadeEmissive,
    solarGridColor,
    carbonColor,
    metalNormal,
    metalRoughness,
    waterNormal,
    contactShadow,
    dustParticle,
    dispose: () => {
      plinthColor.dispose();
      plinthNormal.dispose();
      plinthStrataColor.dispose();
      blueprintGrid.dispose();
      woodColor.dispose();
      woodNormal.dispose();
      woodRoughness.dispose();
      leatherNormal.dispose();
      stoneColor.dispose();
      stoneNormal.dispose();
      stoneRoughness.dispose();
      terracottaColor.dispose();
      terracottaNormal.dispose();
      slateColor.dispose();
      slateNormal.dispose();
      terrainNormal.dispose();
      glassFacadeEmissive.dispose();
      solarGridColor.dispose();
      carbonColor.dispose();
      metalNormal.dispose();
      metalRoughness.dispose();
      waterNormal.dispose();
      contactShadow.dispose();
      dustParticle.dispose();
    },
  };
}
