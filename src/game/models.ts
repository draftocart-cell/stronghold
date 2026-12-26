import * as THREE from 'three';
import {
  BiomeId,
  BuildingKind,
  CharacterAppearance,
  FloatingIslandPlacement,
  SeasonId,
  StructurePlacement,
} from './types';

// Shared procedural canvas textures (zero 404 external files)
export interface ProceduralTextureSet {
  terrainAlbedo: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  leafClusterTex: THREE.CanvasTexture;
  pineBoughTex: THREE.CanvasTexture;
  roofShingleTex: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  rockAlbedo: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  metalAlbedo: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  leatherAlbedo: THREE.CanvasTexture;
  furAlbedo: THREE.CanvasTexture;
  woolAlbedo: THREE.CanvasTexture;
  chitinAlbedo: THREE.CanvasTexture;
  armorPlateAlbedo: THREE.CanvasTexture;
  waterAlbedo: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  balloonStripe: THREE.CanvasTexture;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createProceduralTextures(maxAniso: number): ProceduralTextureSet {
  // Painterly high-frequency terrain micro-detail albedo (multiplied by biome vertex colors)
  const [taC, taCtx] = makeCanvas(512);
  taCtx.fillStyle = '#e6e8e3';
  taCtx.fillRect(0, 0, 512, 512);
  // Soft organic mottled patches (light sunlit turf vs deeper mossy hollows)
  for (let i = 0; i < 480; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 28;
    const light = Math.random() > 0.48;
    const g = taCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, light ? 'rgba(255,255,245,0.22)' : 'rgba(130,138,125,0.24)');
    g.addColorStop(1, 'rgba(225,228,220,0)');
    taCtx.fillStyle = g;
    taCtx.beginPath();
    taCtx.arc(x, y, r, 0, Math.PI * 2);
    taCtx.fill();
  }
  // Tiny grass blade / soil grain strokes
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 3 + Math.random() * 6;
    const bright = Math.random() > 0.5;
    taCtx.strokeStyle = bright ? 'rgba(255,255,242,0.24)' : 'rgba(105,112,102,0.26)';
    taCtx.lineWidth = 1 + Math.random() * 0.9;
    taCtx.beginPath();
    taCtx.moveTo(x, y);
    taCtx.lineTo(x + (Math.random() - 0.5) * 3, y - len);
    taCtx.stroke();
  }
  // Subtle pebble flecks
  for (let i = 0; i < 900; i++) {
    const v = 135 + Math.floor(Math.random() * 115);
    taCtx.fillStyle = `rgba(${v},${v},${v - 4},0.32)`;
    taCtx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 2.5, 1.5 + Math.random() * 2);
  }
  const terrainAlbedo = new THREE.CanvasTexture(taC);
  terrainAlbedo.colorSpace = THREE.SRGBColorSpace;
  terrainAlbedo.wrapS = terrainAlbedo.wrapT = THREE.RepeatWrapping;
  terrainAlbedo.repeat.set(5, 5);
  terrainAlbedo.anisotropy = maxAniso;

  // Rich organic terrain micro-relief bump (grass turf + pebbles + rock grain)
  const [tbC, tbCtx] = makeCanvas(256);
  tbCtx.fillStyle = '#7e7e7e';
  tbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7200; i++) {
    const v = 58 + Math.floor(Math.random() * 140);
    tbCtx.fillStyle = `rgba(${v},${v},${v},0.52)`;
    tbCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  for (let i = 0; i < 520; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 3 + Math.random() * 8;
    const g = tbCtx.createRadialGradient(x, y, 0, x, y, r);
    const bright = Math.random() > 0.5 ? 215 : 42;
    g.addColorStop(0, `rgba(${bright},${bright},${bright},0.42)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    tbCtx.fillStyle = g;
    tbCtx.beginPath();
    tbCtx.arc(x, y, r, 0, Math.PI * 2);
    tbCtx.fill();
  }
  const terrainBump = new THREE.CanvasTexture(tbC);
  terrainBump.wrapS = terrainBump.wrapT = THREE.RepeatWrapping;
  terrainBump.repeat.set(6, 6);
  terrainBump.anisotropy = maxAniso;

  // Hand-painted chunky stylized tree bark albedo (warm walnut plates + deep espresso crevices + subtle moss base)
  const [baC, baCtx] = makeCanvas(256);
  baCtx.fillStyle = '#331d11';
  baCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      const cx = col * 52 + (row % 2) * 26 + (Math.random() - 0.5) * 14;
      const cy = row * 44 + (Math.random() - 0.5) * 12;
      const w = 18 + Math.random() * 14;
      const h = 28 + Math.random() * 18;
      // Draw rounded chiseled bark plate
      const shade = 0.78 + Math.random() * 0.4;
      const rCol = Math.min(255, Math.round(118 * shade));
      const gCol = Math.min(255, Math.round(76 * shade));
      const bCol = Math.min(255, Math.round(48 * shade));
      baCtx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      baCtx.beginPath();
      baCtx.moveTo(cx, cy - h);
      baCtx.quadraticCurveTo(cx + w, cy - h * 0.3, cx + w * 0.85, cy + h * 0.65);
      baCtx.quadraticCurveTo(cx, cy + h, cx - w * 0.8, cy + h * 0.55);
      baCtx.quadraticCurveTo(cx - w, cy - h * 0.2, cx, cy - h);
      baCtx.fill();
      // Warm sunlit ridge highlight on one side of plate
      baCtx.strokeStyle = `rgba(210,152,102,0.34)`;
      baCtx.lineWidth = 2.4;
      baCtx.beginPath();
      baCtx.moveTo(cx - w * 0.15, cy - h * 0.72);
      baCtx.quadraticCurveTo(cx + w * 0.55, cy - h * 0.1, cx + w * 0.35, cy + h * 0.55);
      baCtx.stroke();
      // Deep carved shadow bevel
      baCtx.strokeStyle = `rgba(26,12,5,0.62)`;
      baCtx.lineWidth = 2.2;
      baCtx.beginPath();
      baCtx.moveTo(cx - w * 0.75, cy - h * 0.1);
      baCtx.quadraticCurveTo(cx - w * 0.6, cy + h * 0.7, cx + w * 0.15, cy + h * 0.85);
      baCtx.stroke();
    }
  }
  // Subtle wood knots & moss streaks near base
  for (let i = 0; i < 6; i++) {
    const kx = 20 + Math.random() * 216;
    const ky = 20 + Math.random() * 216;
    baCtx.strokeStyle = 'rgba(28,14,6,0.55)';
    baCtx.lineWidth = 2;
    baCtx.beginPath();
    baCtx.ellipse(kx, ky, 7, 13, (Math.random() - 0.5) * 0.4, 0, Math.PI * 2);
    baCtx.stroke();
  }
  const barkAlbedo = new THREE.CanvasTexture(baC);
  barkAlbedo.colorSpace = THREE.SRGBColorSpace;
  barkAlbedo.wrapS = barkAlbedo.wrapT = THREE.RepeatWrapping;
  barkAlbedo.anisotropy = maxAniso;

  // Vertical fissured chunky tree bark bump
  const [bbC, bbCtx] = makeCanvas(256);
  bbCtx.fillStyle = '#383838';
  bbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 4 + Math.random() * 14;
    const h = 24 + Math.random() * 52;
    const v = 130 + Math.floor(Math.random() * 105);
    bbCtx.fillStyle = `rgba(${v},${v},${v},0.65)`;
    bbCtx.beginPath();
    bbCtx.ellipse(x, y, w * 0.6, h * 0.5, (Math.random() - 0.5) * 0.25, 0, Math.PI * 2);
    bbCtx.fill();
  }
  const barkBump = new THREE.CanvasTexture(bbC);
  barkBump.wrapS = barkBump.wrapT = THREE.RepeatWrapping;
  barkBump.anisotropy = maxAniso;

  // Painted Ghibli-style alpha-cutout leaf cluster sprig card (96 soft overlapping rounded leaves)
  const [lcC, lcCtx] = makeCanvas(256);
  lcCtx.clearRect(0, 0, 256, 256);
  // Soft inner cushion so clusters look lush & velvety with lacy leaf edges around the perimeter
  const cGrad = lcCtx.createRadialGradient(128, 128, 14, 128, 128, 74);
  cGrad.addColorStop(0, 'rgba(138,158,148,0.92)');
  cGrad.addColorStop(0.65, 'rgba(155,172,160,0.75)');
  cGrad.addColorStop(1, 'rgba(155,172,160,0)');
  lcCtx.fillStyle = cGrad;
  lcCtx.beginPath();
  lcCtx.arc(128, 128, 74, 0, Math.PI * 2);
  lcCtx.fill();
  for (let i = 0; i < 96; i++) {
    const ring = i < 28 ? 0.24 : i < 62 ? 0.56 : 0.85;
    const a = (i * 2.39996) + (Math.random() - 0.5) * 0.36;
    const dist = ring * 78 * (0.7 + Math.random() * 0.34);
    const lx = 128 + Math.cos(a) * dist;
    const ly = 128 + Math.sin(a) * dist * 0.9;
    const leafLen = (ring < 0.45 ? 29 : 23) + Math.random() * 11;
    const leafWid = (ring < 0.45 ? 20 : 16) + Math.random() * 7;
    const lum = Math.min(255, Math.round(135 + ring * 112 + (Math.random() - 0.5) * 26));
    const cool = ring < 0.5 ? 16 : 0;
    lcCtx.save();
    lcCtx.translate(lx, ly);
    lcCtx.rotate(a + (Math.random() - 0.5) * 0.9);
    lcCtx.fillStyle = `rgb(${Math.max(0, lum - cool)},${lum},${Math.min(255, lum + Math.round(cool * 0.55))})`;
    lcCtx.beginPath();
    lcCtx.ellipse(0, 0, leafLen * 0.56, leafWid * 0.56, 0, 0, Math.PI * 2);
    lcCtx.fill();
    if (ring > 0.52) {
      lcCtx.fillStyle = 'rgba(255,255,235,0.16)';
      lcCtx.beginPath();
      lcCtx.ellipse(leafLen * 0.14, -leafWid * 0.08, leafLen * 0.28, leafWid * 0.2, 0, 0, Math.PI * 2);
      lcCtx.fill();
    }
    lcCtx.restore();
  }
  const leafClusterTex = new THREE.CanvasTexture(lcC);
  leafClusterTex.colorSpace = THREE.SRGBColorSpace;
  leafClusterTex.anisotropy = maxAniso;

  // Lush, full feathery evergreen pine/spruce bough spray (alpha-cutout, zero skeletal gaps!)
  const [pbC, pbCtx] = makeCanvas(256);
  pbCtx.clearRect(0, 0, 256, 256);
  // Central lush pine silhouette wedge so tiers read rich and full
  pbCtx.fillStyle = 'rgb(142,158,150)';
  pbCtx.beginPath();
  pbCtx.moveTo(128, 10);
  pbCtx.quadraticCurveTo(212, 85, 224, 185);
  pbCtx.quadraticCurveTo(175, 238, 128, 246);
  pbCtx.quadraticCurveTo(81, 238, 32, 185);
  pbCtx.quadraticCurveTo(44, 85, 128, 10);
  pbCtx.fill();
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const sx = 128 + side * (1 - t * 0.4) * 14;
      const sy = 18 + t * 208;
      const len = (Math.sin(t * Math.PI * 0.85) * 88 + 26) + (Math.random() - 0.5) * 14;
      const wid = 24 + (1 - t * 0.4) * 14;
      const lum = Math.round(138 + (1 - t * 0.5) * 95 + (Math.random() - 0.5) * 24);
      pbCtx.save();
      pbCtx.translate(sx, sy);
      pbCtx.rotate(side * (0.42 + t * 0.25));
      pbCtx.fillStyle = `rgb(${lum - 14},${lum},${lum - 4})`;
      pbCtx.beginPath();
      pbCtx.ellipse(side * len * 0.42, 0, len * 0.58, wid * 0.48, 0, 0, Math.PI * 2);
      pbCtx.fill();
      pbCtx.restore();
    }
  }
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const y = 16 + t * 218;
    const lum = Math.round(150 + (1 - t * 0.5) * 85 + (Math.random() - 0.5) * 20);
    pbCtx.fillStyle = `rgb(${lum - 10},${lum},${lum - 6})`;
    pbCtx.beginPath();
    pbCtx.ellipse(128 + (Math.random() - 0.5) * 22, y, 36 * (1 - t * 0.35), 20, 0, 0, Math.PI * 2);
    pbCtx.fill();
  }
  const pineBoughTex = new THREE.CanvasTexture(pbC);
  pineBoughTex.colorSpace = THREE.SRGBColorSpace;
  pineBoughTex.anisotropy = maxAniso;

  // Overlapping hand-painted terracotta roof shingle texture
  const [rsC, rsCtx] = makeCanvas(256);
  rsCtx.fillStyle = '#5c311f';
  rsCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const off = (row % 2) * 20;
    for (let col = -1; col < 8; col++) {
      const x = col * 40 + off;
      const v = 0.85 + Math.random() * 0.32;
      rsCtx.fillStyle = `rgb(${Math.round(166 * v)},${Math.round(92 * v)},${Math.round(62 * v)})`;
      rsCtx.fillRect(x + 2, y + 1, 36, 29);
      rsCtx.fillStyle = 'rgba(0,0,0,0.28)';
      rsCtx.fillRect(x + 2, y + 27, 36, 4);
      rsCtx.fillStyle = 'rgba(255,222,185,0.22)';
      rsCtx.fillRect(x + 2, y + 2, 36, 4);
    }
  }
  const roofShingleTex = new THREE.CanvasTexture(rsC);
  roofShingleTex.colorSpace = THREE.SRGBColorSpace;
  roofShingleTex.wrapS = roofShingleTex.wrapT = THREE.RepeatWrapping;
  roofShingleTex.repeat.set(3, 2);
  roofShingleTex.anisotropy = maxAniso;

  // Wood plank albedo & bump (rich warm timber with grain & knots)
  const [waC, waCtx] = makeCanvas(256);
  waCtx.fillStyle = '#8b5c34';
  waCtx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 4; p++) {
    const y = p * 64;
    const tone = 128 + ((p * 23) % 34);
    waCtx.fillStyle = `rgb(${tone},${Math.floor(tone * 0.65)},${Math.floor(tone * 0.37)})`;
    waCtx.fillRect(0, y + 2, 256, 60);
    for (let g = 0; g < 26; g++) {
      waCtx.strokeStyle = `rgba(52,28,12,${0.08 + Math.random() * 0.16})`;
      waCtx.lineWidth = 1 + Math.random();
      waCtx.beginPath();
      const gy = y + 4 + Math.random() * 54;
      waCtx.moveTo(0, gy);
      waCtx.bezierCurveTo(85, gy + (Math.random() - 0.5) * 7, 170, gy + (Math.random() - 0.5) * 7, 256, gy);
      waCtx.stroke();
    }
    // Wood knot detail
    const kx = 40 + ((p * 79) % 180);
    const ky = y + 22 + ((p * 13) % 20);
    waCtx.strokeStyle = 'rgba(42,22,9,0.45)';
    waCtx.beginPath();
    waCtx.ellipse(kx, ky, 9, 4.5, 0.1, 0, Math.PI * 2);
    waCtx.stroke();
    // Nails
    waCtx.fillStyle = '#2d2824';
    waCtx.fillRect(10, y + 10, 3, 3);
    waCtx.fillRect(10, y + 50, 3, 3);
    waCtx.fillRect(243, y + 10, 3, 3);
    waCtx.fillRect(243, y + 50, 3, 3);
    // Plank bevel groove
    waCtx.fillStyle = '#331d0e';
    waCtx.fillRect(0, y, 256, 3);
    waCtx.fillStyle = 'rgba(255,215,170,0.12)';
    waCtx.fillRect(0, y + 3, 256, 2);
  }
  const woodAlbedo = new THREE.CanvasTexture(waC);
  woodAlbedo.colorSpace = THREE.SRGBColorSpace;
  woodAlbedo.wrapS = woodAlbedo.wrapT = THREE.RepeatWrapping;
  woodAlbedo.anisotropy = maxAniso;

  const [wbC, wbCtx] = makeCanvas(256);
  wbCtx.fillStyle = '#8e8e8e';
  wbCtx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 4; p++) {
    wbCtx.fillStyle = '#262626';
    wbCtx.fillRect(0, p * 64, 256, 4);
    for (let g = 0; g < 16; g++) {
      wbCtx.fillStyle = `rgba(60,60,60,0.22)`;
      wbCtx.fillRect(0, p * 64 + 6 + Math.random() * 52, 256, 1.5);
    }
  }
  const woodBump = new THREE.CanvasTexture(wbC);
  woodBump.wrapS = woodBump.wrapT = THREE.RepeatWrapping;
  woodBump.anisotropy = maxAniso;

  // Chiseled stone masonry with subtle mossy mortar
  const [saC, saCtx] = makeCanvas(256);
  saCtx.fillStyle = '#3f4742';
  saCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) {
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const shade = 104 + Math.floor(Math.random() * 44);
      const warm = Math.floor(Math.random() * 10);
      saCtx.fillStyle = `rgb(${shade + warm},${shade + 2},${shade + 4})`;
      saCtx.fillRect(col * 64 + offset + 3, row * 64 + 3, 58, 58);
      // Top bevel highlight
      saCtx.fillStyle = 'rgba(255,255,255,0.12)';
      saCtx.fillRect(col * 64 + offset + 3, row * 64 + 3, 58, 3);
      // Bottom shade
      saCtx.fillStyle = 'rgba(0,0,0,0.18)';
      saCtx.fillRect(col * 64 + offset + 3, row * 64 + 58, 58, 3);
      for (let s = 0; s < 22; s++) {
        saCtx.fillStyle = `rgba(28,32,36,${0.06 + Math.random() * 0.14})`;
        saCtx.fillRect(col * 64 + offset + 4 + Math.random() * 52, row * 64 + 4 + Math.random() * 52, 4, 4);
      }
      // Subtle moss speck in corners
      if (Math.random() < 0.45) {
        saCtx.fillStyle = 'rgba(72,102,52,0.34)';
        saCtx.fillRect(col * 64 + offset + 3, row * 64 + 52, 16, 9);
      }
    }
  }
  const stoneAlbedo = new THREE.CanvasTexture(saC);
  stoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoneAlbedo.wrapS = stoneAlbedo.wrapT = THREE.RepeatWrapping;
  stoneAlbedo.anisotropy = maxAniso;

  const [sbC, sbCtx] = makeCanvas(256);
  sbCtx.fillStyle = '#252525';
  sbCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) {
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      sbCtx.fillStyle = '#bcbcbc';
      sbCtx.fillRect(col * 64 + offset + 4, row * 64 + 4, 56, 56);
    }
  }
  const stoneBump = new THREE.CanvasTexture(sbC);
  stoneBump.wrapS = stoneBump.wrapT = THREE.RepeatWrapping;
  stoneBump.anisotropy = maxAniso;

  // Scrolling rippled caustic water texture
  const [watC, watCtx] = makeCanvas(256);
  watCtx.fillStyle = '#2c7696';
  watCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const rx = 18 + Math.random() * 34;
    const ry = 8 + Math.random() * 14;
    const grad = watCtx.createRadialGradient(x, y, 2, x, y, rx);
    grad.addColorStop(0, 'rgba(130,220,248,0.22)');
    grad.addColorStop(0.55, 'rgba(54,142,178,0.12)');
    grad.addColorStop(1, 'rgba(28,88,120,0)');
    watCtx.fillStyle = grad;
    watCtx.save();
    watCtx.translate(x, y);
    watCtx.scale(1, ry / rx);
    watCtx.beginPath();
    watCtx.arc(0, 0, rx, 0, Math.PI * 2);
    watCtx.fill();
    watCtx.restore();
  }
  // Delicate sunlit crest sparkles
  watCtx.strokeStyle = 'rgba(210,246,255,0.26)';
  watCtx.lineWidth = 1.6;
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    watCtx.beginPath();
    watCtx.moveTo(x, y);
    watCtx.quadraticCurveTo(x + 12, y - 4, x + 24, y + 1);
    watCtx.stroke();
  }
  const waterAlbedo = new THREE.CanvasTexture(watC);
  waterAlbedo.colorSpace = THREE.SRGBColorSpace;
  waterAlbedo.wrapS = waterAlbedo.wrapT = THREE.RepeatWrapping;
  waterAlbedo.repeat.set(42, 42);
  waterAlbedo.anisotropy = maxAniso;

  const [watBC, watBCtx] = makeCanvas(256);
  watBCtx.fillStyle = '#808080';
  watBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 280; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const rw = 12 + Math.random() * 26;
    const rh = 3 + Math.random() * 6;
    const v = Math.random() > 0.48 ? 232 : 28;
    watBCtx.fillStyle = `rgba(${v},${v},${v},0.34)`;
    watBCtx.beginPath();
    watBCtx.ellipse(x, y, rw, rh, (Math.random() - 0.5) * 0.22, 0, Math.PI * 2);
    watBCtx.fill();
  }
  const waterBump = new THREE.CanvasTexture(watBC);
  waterBump.wrapS = waterBump.wrapT = THREE.RepeatWrapping;
  waterBump.repeat.set(48, 48);

  // Airship canopy cream & crimson-gold stripe texture
  const [bsC, bsCtx] = makeCanvas(256);
  bsCtx.fillStyle = '#f2e8d0';
  bsCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) {
      bsCtx.fillStyle = '#9c3228';
      bsCtx.fillRect(i * 32, 0, 32, 256);
    }
    bsCtx.fillStyle = 'rgba(201,150,58,0.45)';
    bsCtx.fillRect(i * 32, 0, 3, 256);
  }
  bsCtx.fillStyle = '#c9963a';
  bsCtx.fillRect(0, 118, 256, 20);
  const balloonStripe = new THREE.CanvasTexture(bsC);
  balloonStripe.colorSpace = THREE.SRGBColorSpace;
  balloonStripe.wrapS = balloonStripe.wrapT = THREE.RepeatWrapping;

  // Soft radial contact shadow
  const [csC, csCtx] = makeCanvas(128);
  const grad = csCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.2)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = grad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csC);

  // Organic stratified natural granite boulder albedo & bump (no brick lines!)
  const [rkC, rkCtx] = makeCanvas(256);
  rkCtx.fillStyle = '#9aa09c';
  rkCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const rx = 10 + Math.random() * 28;
    const ry = 6 + Math.random() * 14;
    const light = Math.random() > 0.48;
    rkCtx.fillStyle = light ? 'rgba(220,224,218,0.22)' : 'rgba(68,74,72,0.24)';
    rkCtx.beginPath();
    rkCtx.ellipse(x, y, rx, ry, (Math.random() - 0.5) * 0.4, 0, Math.PI * 2);
    rkCtx.fill();
  }
  // Subtle mineral speckles & mossy patches
  for (let i = 0; i < 1600; i++) {
    const v = 65 + Math.floor(Math.random() * 155);
    rkCtx.fillStyle = `rgba(${v},${v + 2},${v},0.35)`;
    rkCtx.fillRect(Math.random() * 256, Math.random() * 256, 1.5 + Math.random() * 2, 1.5 + Math.random() * 2);
  }
  for (let i = 0; i < 26; i++) {
    rkCtx.strokeStyle = 'rgba(42,46,48,0.34)';
    rkCtx.lineWidth = 1 + Math.random() * 1.4;
    const sx = Math.random() * 256;
    const sy = Math.random() * 256;
    rkCtx.beginPath();
    rkCtx.moveTo(sx, sy);
    rkCtx.lineTo(sx + (Math.random() - 0.5) * 44, sy + (Math.random() - 0.5) * 28);
    rkCtx.stroke();
  }
  for (let i = 0; i < 32; i++) {
    rkCtx.fillStyle = 'rgba(84,118,62,0.2)';
    rkCtx.beginPath();
    rkCtx.ellipse(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 16, 4 + Math.random() * 9, Math.random(), 0, Math.PI * 2);
    rkCtx.fill();
  }
  const rockAlbedo = new THREE.CanvasTexture(rkC);
  rockAlbedo.colorSpace = THREE.SRGBColorSpace;
  rockAlbedo.wrapS = rockAlbedo.wrapT = THREE.RepeatWrapping;
  rockAlbedo.anisotropy = maxAniso;

  const [rkbC, rkbCtx] = makeCanvas(256);
  rkbCtx.fillStyle = '#808080';
  rkbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const v = 60 + Math.floor(Math.random() * 150);
    rkbCtx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    rkbCtx.beginPath();
    rkbCtx.ellipse(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 16, 4 + Math.random() * 10, Math.random(), 0, Math.PI * 2);
    rkbCtx.fill();
  }
  const rockBump = new THREE.CanvasTexture(rkbC);
  rockBump.wrapS = rockBump.wrapT = THREE.RepeatWrapping;
  rockBump.anisotropy = maxAniso;

  // Brushed forged steel / iron metal albedo & hammer-peen bump for tools & weapons
  const [mtC, mtCtx] = makeCanvas(256);
  mtCtx.fillStyle = '#d4dae0';
  mtCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 360; i++) {
    const y = Math.random() * 256;
    const bright = Math.random() > 0.5;
    mtCtx.strokeStyle = bright ? 'rgba(255,255,255,0.2)' : 'rgba(72,82,94,0.2)';
    mtCtx.lineWidth = 0.8 + Math.random() * 1.4;
    mtCtx.beginPath();
    mtCtx.moveTo(0, y);
    mtCtx.lineTo(256, y + (Math.random() - 0.5) * 6);
    mtCtx.stroke();
  }
  for (let i = 0; i < 70; i++) {
    mtCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(55,62,72,0.18)';
    mtCtx.beginPath();
    mtCtx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 9, 0, Math.PI * 2);
    mtCtx.fill();
  }
  const metalAlbedo = new THREE.CanvasTexture(mtC);
  metalAlbedo.colorSpace = THREE.SRGBColorSpace;
  metalAlbedo.wrapS = metalAlbedo.wrapT = THREE.RepeatWrapping;
  metalAlbedo.anisotropy = maxAniso;

  const [mtbC, mtbCtx] = makeCanvas(256);
  mtbCtx.fillStyle = '#808080';
  mtbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const v = 105 + Math.floor(Math.random() * 65);
    mtbCtx.fillStyle = `rgba(${v},${v},${v},0.4)`;
    mtbCtx.beginPath();
    mtbCtx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 8, 0, Math.PI * 2);
    mtbCtx.fill();
  }
  const metalBump = new THREE.CanvasTexture(mtbC);
  metalBump.wrapS = metalBump.wrapT = THREE.RepeatWrapping;
  metalBump.anisotropy = maxAniso;

  // Wrapped stitched leather grip texture
  const [ltC, ltCtx] = makeCanvas(128);
  ltCtx.fillStyle = '#6b3e22';
  ltCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    ltCtx.fillStyle = 'rgba(28,12,4,0.42)';
    ltCtx.fillRect(0, y, 128, 3);
    ltCtx.fillStyle = 'rgba(210,150,95,0.18)';
    ltCtx.fillRect(0, y + 3, 128, 2);
  }
  for (let i = 0; i < 240; i++) {
    ltCtx.fillStyle = Math.random() > 0.5 ? 'rgba(200,145,95,0.12)' : 'rgba(35,18,8,0.18)';
    ltCtx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const leatherAlbedo = new THREE.CanvasTexture(ltC);
  leatherAlbedo.colorSpace = THREE.SRGBColorSpace;
  leatherAlbedo.wrapS = leatherAlbedo.wrapT = THREE.RepeatWrapping;
  leatherAlbedo.anisotropy = maxAniso;

  // Directional painted animal coat fur texture (multiplied by animal fur tint!)
  const [frC, frCtx] = makeCanvas(256);
  frCtx.fillStyle = '#e5e2dc';
  frCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 8 + Math.random() * 14;
    const light = Math.random() > 0.48;
    frCtx.strokeStyle = light ? 'rgba(255,252,245,0.28)' : 'rgba(92,76,62,0.26)';
    frCtx.lineWidth = 1.2 + Math.random() * 1.4;
    frCtx.beginPath();
    frCtx.moveTo(x, y);
    frCtx.lineTo(x + (Math.random() - 0.5) * 4, y + len);
    frCtx.stroke();
  }
  const furAlbedo = new THREE.CanvasTexture(frC);
  furAlbedo.colorSpace = THREE.SRGBColorSpace;
  furAlbedo.wrapS = furAlbedo.wrapT = THREE.RepeatWrapping;
  furAlbedo.anisotropy = maxAniso;

  // Fluffy tufted sheep/ram wool texture
  const [wlC, wlCtx] = makeCanvas(256);
  wlCtx.fillStyle = '#ece6d9';
  wlCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 8 + Math.random() * 12;
    wlCtx.fillStyle = Math.random() > 0.4 ? 'rgba(255,253,248,0.48)' : 'rgba(175,166,148,0.34)';
    wlCtx.beginPath();
    wlCtx.arc(x, y, r, 0, Math.PI * 2);
    wlCtx.fill();
  }
  const woolAlbedo = new THREE.CanvasTexture(wlC);
  woolAlbedo.colorSpace = THREE.SRGBColorSpace;
  woolAlbedo.wrapS = woolAlbedo.wrapT = THREE.RepeatWrapping;
  woolAlbedo.anisotropy = maxAniso;

  // Glossy segmented insect carapace texture (spiders & crawlers)
  const [chC, chCtx] = makeCanvas(256);
  chCtx.fillStyle = '#b4b8c2';
  chCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 26) {
    chCtx.fillStyle = 'rgba(42,46,56,0.38)';
    chCtx.fillRect(0, y, 256, 6);
    chCtx.fillStyle = 'rgba(220,230,255,0.22)';
    chCtx.fillRect(0, y + 7, 256, 4);
  }
  const chitinAlbedo = new THREE.CanvasTexture(chC);
  chitinAlbedo.colorSpace = THREE.SRGBColorSpace;
  chitinAlbedo.wrapS = chitinAlbedo.wrapT = THREE.RepeatWrapping;
  chitinAlbedo.anisotropy = maxAniso;

  // Riveted hammered iron armor plate texture for hostile mobs & bosses
  const [apC, apCtx] = makeCanvas(256);
  apCtx.fillStyle = '#bfc6ce';
  apCtx.fillRect(0, 0, 256, 256);
  apCtx.strokeStyle = 'rgba(32,36,42,0.55)';
  apCtx.lineWidth = 4;
  apCtx.strokeRect(8, 8, 240, 240);
  apCtx.beginPath();
  apCtx.moveTo(8, 128);
  apCtx.lineTo(248, 128);
  apCtx.stroke();
  for (let rx = 24; rx <= 232; rx += 34) {
    for (const ry of [22, 114, 142, 234]) {
      apCtx.fillStyle = 'rgba(40,44,50,0.65)';
      apCtx.beginPath();
      apCtx.arc(rx, ry, 4, 0, Math.PI * 2);
      apCtx.fill();
      apCtx.fillStyle = 'rgba(255,255,255,0.45)';
      apCtx.beginPath();
      apCtx.arc(rx - 1, ry - 1, 1.8, 0, Math.PI * 2);
      apCtx.fill();
    }
  }
  for (let i = 0; i < 40; i++) {
    apCtx.strokeStyle = 'rgba(255,255,255,0.22)';
    apCtx.lineWidth = 1;
    const sx = Math.random() * 256;
    const sy = Math.random() * 256;
    apCtx.beginPath();
    apCtx.moveTo(sx, sy);
    apCtx.lineTo(sx + (Math.random() - 0.5) * 38, sy + (Math.random() - 0.5) * 16);
    apCtx.stroke();
  }
  const armorPlateAlbedo = new THREE.CanvasTexture(apC);
  armorPlateAlbedo.colorSpace = THREE.SRGBColorSpace;
  armorPlateAlbedo.wrapS = armorPlateAlbedo.wrapT = THREE.RepeatWrapping;
  armorPlateAlbedo.anisotropy = maxAniso;

  return {
    terrainAlbedo,
    terrainBump,
    barkAlbedo,
    barkBump,
    leafClusterTex,
    pineBoughTex,
    roofShingleTex,
    woodAlbedo,
    woodBump,
    stoneAlbedo,
    stoneBump,
    rockAlbedo,
    rockBump,
    metalAlbedo,
    metalBump,
    leatherAlbedo,
    furAlbedo,
    woolAlbedo,
    chitinAlbedo,
    armorPlateAlbedo,
    waterAlbedo,
    waterBump,
    contactShadow,
    balloonStripe,
  };
}

/**
 * Rich atmospheric gradient sky dome with glowing solar halo & lightning flash support.
 */
export function buildSkyDome(): {
  mesh: THREE.Mesh;
  uniforms: {
    uTopColor: { value: THREE.Color };
    uMidColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uFlash: { value: number };
  };
} {
  const uniforms = {
    uTopColor: { value: new THREE.Color('#2864a8') },
    uMidColor: { value: new THREE.Color('#6ba6d6') },
    uHorizonColor: { value: new THREE.Color('#d9e4ea') },
    uSunDir: { value: new THREE.Vector3(0.4, 0.55, -0.7).normalize() },
    uSunColor: { value: new THREE.Color('#fff2cc') },
    uFlash: { value: 0.0 },
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = position;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uFlash;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 14.0) * 0.34;
        col += uSunColor * pow(sunAmt, 220.0) * 0.95;
        col = mix(col, vec3(0.92, 0.96, 1.0), clamp(uFlash, 0.0, 0.85));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(210, 28, 20), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export function buildStarfield(): THREE.Points {
  const count = 700;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.92 + 0.08);
    const r = 185;
    pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    pos[i * 3 + 1] = Math.cos(phi) * r;
    pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: '#eef6ff',
    size: 1.05,
    transparent: true,
    opacity: 0.0,
    fog: false,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

export function buildCloudClusters(): THREE.Group {
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#fffdf7',
    emissive: '#d8ebf8',
    emissiveIntensity: 0.48,
    roughness: 1.0,
    metalness: 0.0,
    fog: true,
    transparent: true,
    opacity: 0.92,
  });
  for (let i = 0; i < 22; i++) {
    const cluster = new THREE.Group();
    const puffs = 5 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 3.2 + (p === 1 || p === 2 ? 2.6 : 1.0) + (i % 2) * 0.9;
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), cloudMat);
      puff.scale.set(1.38 + (p % 2) * 0.3, 0.56 + (p === 2 ? 0.28 : (p % 2) * 0.14), 1.08);
      puff.position.set(
        (p - (puffs - 1) / 2) * 4.2,
        (p === 2 ? 1.8 : (p % 2) * 1.05),
        ((p * 3) % 4 - 1.5) * 1.5
      );
      cluster.add(puff);
    }
    const a = (i / 22) * Math.PI * 2;
    const rad = 46 + (i % 4) * 28;
    cluster.position.set(Math.cos(a) * rad, 45 + (i % 3) * 8, Math.sin(a) * rad);
    cloudGroup.add(cluster);
  }
  return cloudGroup;
}

// Soft glowing circular particle sprite texture for sunlit motes & snowflakes
export function createSoftGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,248,1)');
  grad.addColorStop(0.35, 'rgba(255,248,215,0.75)');
  grad.addColorStop(0.75, 'rgba(255,240,180,0.18)');
  grad.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Reusable slender 6-blade arched wild meadow tuft with soft root->tip AO gradient
export function createGrassClumpGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const blades = 6;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + (i % 2) * 0.3;
    const cx = Math.cos(a);
    const cz = Math.sin(a);
    const hw = 0.048;
    const h = 0.4 + (i % 3) * 0.14;
    const offR = 0.04 + (i % 2) * 0.045;
    const bx = cx * offR;
    const bz = cz * offR;
    const leanX = -cz * 0.16 + cx * 0.09;
    const leanZ = cx * 0.16 + cz * 0.09;
    const midX = bx + leanX * 0.42;
    const midZ = bz + leanZ * 0.42;
    const midY = h * 0.56;
    positions.push(
      bx - cx * hw, 0, bz - cz * hw,
      bx + cx * hw, 0, bz + cz * hw,
      midX + cx * hw * 0.5, midY, midZ + cz * hw * 0.5,

      bx - cx * hw, 0, bz - cz * hw,
      midX + cx * hw * 0.5, midY, midZ + cz * hw * 0.5,
      midX - cx * hw * 0.5, midY, midZ - cz * hw * 0.5,

      midX - cx * hw * 0.5, midY, midZ - cz * hw * 0.5,
      midX + cx * hw * 0.5, midY, midZ + cz * hw * 0.5,
      bx + leanX, h, bz + leanZ
    );
    // Darker grounding base -> warm luminous sunlit tip
    const r = 0.62;
    const m = 0.92;
    const tp = 1.15;
    colors.push(
      r, r, r, r, r, r, m, m, m,
      r, r, r, m, m, m, m, m, m,
      m, m, m, m, m, m, tp, tp, tp
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// Reusable 6-frond arching woodland fern geometry for InstancedMesh
export function createFernGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const fronds = 6;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2;
    const fx = Math.cos(a);
    const fz = Math.sin(a);
    const sx = -fz;
    const sz = fx;
    const len = 0.78 + (i % 2) * 0.18;
    const w = 0.16;
    positions.push(
      sx * 0.04, 0.05, sz * 0.04,
      -sx * 0.04, 0.05, -sz * 0.04,
      fx * len * 0.55 + sx * w, 0.34, fz * len * 0.55 + sz * w,

      -sx * 0.04, 0.05, -sz * 0.04,
      fx * len * 0.55 - sx * w, 0.34, fz * len * 0.55 - sz * w,
      fx * len * 0.55 + sx * w, 0.34, fz * len * 0.55 + sz * w,

      fx * len * 0.55 + sx * w, 0.34, fz * len * 0.55 + sz * w,
      fx * len * 0.55 - sx * w, 0.34, fz * len * 0.55 - sz * w,
      fx * len, 0.14, fz * len
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createFlowerClumpGeometry(): THREE.BufferGeometry {
  return new THREE.DodecahedronGeometry(0.115, 0);
}

export function createPebbleGeometry(): THREE.BufferGeometry {
  const g = new THREE.DodecahedronGeometry(0.22, 0);
  g.scale(1.35, 0.52, 1.0);
  return g;
}

export function addShadowDisc(parent: THREE.Group, radius: number, tex: THREE.CanvasTexture, opacity = 0.65): void {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 18),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  parent.add(disc);
}

/**
 * Composite customizable player avatar (bottom-center pivot at y = 0).
 */
export function buildCharacterModel(appearance: CharacterAppearance): THREE.Group {
  const g = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinTone, roughness: 0.62, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: appearance.hairColor, roughness: 0.8, metalness: 0.02 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: appearance.tunicColor, roughness: 0.78, metalness: 0.04 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: appearance.cloakColor, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide });
  const pantsMat = new THREE.MeshStandardMaterial({ color: appearance.pantsColor, roughness: 0.84, metalness: 0.0 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#472f1e', roughness: 0.62, metalness: 0.05 });
  const trimGoldMat = new THREE.MeshStandardMaterial({ color: '#d2a24c', roughness: 0.32, metalness: 0.82 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#c4cdd6', roughness: 0.24, metalness: 0.88 });

  // Sculpted boots & cuffed trousers
  const legGeo = new THREE.CylinderGeometry(0.1, 0.09, 0.56, 10);
  const bootGeo = new THREE.CylinderGeometry(0.098, 0.105, 0.2, 10);
  const cuffGeo = new THREE.CylinderGeometry(0.112, 0.102, 0.06, 10);
  const toeGeo = new THREE.SphereGeometry(0.095, 8, 8);
  [-0.135, 0.135].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(lx, 0.48, 0);
    const boot = new THREE.Mesh(bootGeo, leatherMat);
    boot.position.set(lx, 0.11, 0);
    const cuff = new THREE.Mesh(cuffGeo, leatherMat);
    cuff.position.set(lx, 0.22, 0);
    const toe = new THREE.Mesh(toeGeo, leatherMat);
    toe.position.set(lx, 0.065, 0.075);
    toe.scale.set(0.95, 0.68, 1.15);
    g.add(leg, boot, cuff, toe);
  });

  // Tapered tunic torso + tunic skirt + leather belt & gold buckle + collar trim
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.56, 12), tunicMat);
  torso.position.set(0, 1.07, 0);
  torso.scale.set(1.08, 1.0, 0.68);
  const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.27, 0.2, 12), tunicMat);
  tunicSkirt.position.set(0, 0.72, 0);
  tunicSkirt.scale.set(1.06, 1.0, 0.72);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 8, 14), trimGoldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.34, 0);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.095, 14), leatherMat);
  belt.position.set(0, 0.81, 0);
  belt.scale.set(1.08, 1.0, 0.74);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.05), trimGoldMat);
  buckle.position.set(0, 0.81, 0.165);
  const buckleHole = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.06), leatherMat);
  buckleHole.position.set(0, 0.81, 0.165);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.34), leatherMat);
  strap.position.set(0.02, 1.07, 0);
  strap.rotation.z = 0.52;
  g.add(torso, tunicSkirt, collar, belt, buckle, buckleHole, strap);

  // Sculpted rounded shoulders, sleeves, bracers & hands
  const shoulderGeo = new THREE.SphereGeometry(0.105, 10, 10);
  const armGeo = new THREE.CylinderGeometry(0.08, 0.065, 0.44, 10);
  const bracerGeo = new THREE.CylinderGeometry(0.072, 0.068, 0.16, 10);
  const handGeo = new THREE.SphereGeometry(0.068, 8, 8);
  [-1, 1].forEach((side) => {
    const sx = side * 0.31;
    const sh = new THREE.Mesh(shoulderGeo, tunicMat);
    sh.position.set(sx, 1.25, 0);
    const arm = new THREE.Mesh(armGeo, tunicMat);
    arm.position.set(sx * 1.05, 1.02, 0.01);
    arm.rotation.z = side * -0.1;
    const bracer = new THREE.Mesh(bracerGeo, leatherMat);
    bracer.position.set(sx * 1.09, 0.82, 0.015);
    bracer.rotation.z = side * -0.1;
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(sx * 1.11, 0.71, 0.02);
    g.add(sh, arm, bracer, hand);
  });

  // Neck & sculpted head with expressive eyes, brows & nose
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.09, 0.14, 10), skinMat);
  neck.position.set(0, 1.38, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 14, 12), skinMat);
  head.position.set(0, 1.56, 0.01);
  head.scale.set(0.95, 1.06, 0.96);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.065, 6), skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, 1.54, 0.2);

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.12 });
  [-0.072, 0.072].forEach((ex) => {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeWhiteMat);
    white.position.set(ex, 1.575, 0.175);
    white.scale.set(1.0, 0.85, 0.5);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pupilMat);
    pupil.position.set(ex, 1.575, 0.19);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.025), hairMat);
    brow.position.set(ex, 1.622, 0.185);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    g.add(white, pupil, brow);
  });

  // Layered sculpted hair cap tilted cleanly behind brow so eyes shine clearly!
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.218, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
  hairTop.position.set(0, 1.59, -0.025);
  hairTop.rotation.x = -0.34;
  hairTop.scale.set(0.98, 1.04, 1.02);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.24, 0.14), hairMat);
  hairBack.position.set(0, 1.52, -0.15);
  const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.055, 0.07), hairMat);
  fringe.position.set(0, 1.71, 0.14);
  fringe.rotation.x = 0.24;
  g.add(neck, head, nose, hairTop, hairBack, fringe);

  // Draped tapered cloak flowing behind shoulders
  const cloakShape = new THREE.Shape();
  cloakShape.moveTo(-0.26, 0.42);
  cloakShape.lineTo(0.26, 0.42);
  cloakShape.lineTo(0.34, -0.45);
  cloakShape.quadraticCurveTo(0, -0.52, -0.34, -0.45);
  cloakShape.closePath();
  const cloakGeo = new THREE.ExtrudeGeometry(cloakShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
  cloakGeo.center();
  const cloak = new THREE.Mesh(cloakGeo, cloakMat);
  cloak.position.set(0, 0.9, -0.2);
  cloak.rotation.x = 0.14;
  const claspL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), trimGoldMat);
  claspL.position.set(-0.2, 1.32, 0.1);
  const claspR = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), trimGoldMat);
  claspR.position.set(0.2, 1.32, 0.1);
  g.add(cloak, claspL, claspR);

  // Accessories (OPEN-FACE hood so face is ALWAYS visible!)
  if (appearance.accessory === 'hood') {
    const cowlBack = new THREE.Mesh(new THREE.SphereGeometry(0.255, 12, 10, Math.PI * 0.12, Math.PI * 0.76, 0, Math.PI * 0.72), cloakMat);
    cowlBack.rotation.y = Math.PI * 0.5;
    cowlBack.position.set(0, 1.59, -0.04);
    cowlBack.scale.set(1.06, 1.08, 1.05);
    const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.34), cloakMat);
    hoodTop.position.set(0, 1.77, -0.02);
    hoodTop.rotation.x = -0.14;
    const hoodSideL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.28), cloakMat);
    hoodSideL.position.set(-0.2, 1.58, -0.03);
    const hoodSideR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.28), cloakMat);
    hoodSideR.position.set(0.2, 1.58, -0.03);
    const hoodPoint = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 6), cloakMat);
    hoodPoint.rotation.x = -1.1;
    hoodPoint.position.set(0, 1.66, -0.26);
    const hoodMantle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 14), cloakMat);
    hoodMantle.rotation.x = Math.PI / 2;
    hoodMantle.position.set(0, 1.36, -0.01);
    g.add(cowlBack, hoodTop, hoodSideL, hoodSideR, hoodPoint, hoodMantle);
  } else if (appearance.accessory === 'helm') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), metalMat);
    dome.position.set(0, 1.62, 0);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.028, 8, 16), trimGoldMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 1.62, 0);
    const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.14, 0.03), trimGoldMat);
    nasal.position.set(0, 1.56, 0.22);
    const boneMat = new THREE.MeshStandardMaterial({ color: '#ede4cf', roughness: 0.52 });
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.26, 8), boneMat);
      horn.position.set(side * 0.26, 1.72, 0);
      horn.rotation.z = side * -0.82;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 6, 10), trimGoldMat);
      ring.position.set(side * 0.21, 1.67, 0);
      ring.rotation.y = Math.PI / 2;
      g.add(horn, ring);
    });
    g.add(dome, band, nasal);
  } else if (appearance.accessory === 'scarf') {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.068, 10, 16), cloakMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.37, 0.01);
    const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.04), cloakMat);
    tail1.position.set(0.11, 1.18, 0.16);
    tail1.rotation.z = -0.16;
    const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.04), cloakMat);
    tail2.position.set(-0.08, 1.22, 0.16);
    tail2.rotation.z = 0.14;
    g.add(scarf, tail1, tail2);
  } else if (appearance.accessory === 'pauldrons') {
    [-1, 1].forEach((side) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), metalMat);
      p.position.set(side * 0.33, 1.28, 0);
      p.rotation.z = side * -0.35;
      p.scale.set(1.12, 0.88, 1.05);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.016, 6, 12), trimGoldMat);
      rim.rotation.x = Math.PI / 2;
      rim.rotation.y = side * -0.35;
      rim.position.set(side * 0.35, 1.24, 0);
      g.add(p, rim);
    });
  } else if (appearance.accessory === 'quiver') {
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.56, 8), leatherMat);
    quiver.position.set(0.16, 1.15, -0.25);
    quiver.rotation.z = -0.38;
    const fletchMat = new THREE.MeshStandardMaterial({ color: '#f0e6d2', roughness: 0.88 });
    for (let i = -1; i <= 1; i++) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 5), new THREE.MeshStandardMaterial({ color: '#8f6138' }));
      shaft.position.set(0.26 + i * 0.04, 1.42, -0.25 + i * 0.02);
      shaft.rotation.z = -0.38;
      const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 4), fletchMat);
      fletch.position.set(0.3 + i * 0.04, 1.52, -0.25 + i * 0.02);
      fletch.rotation.z = -0.38;
      g.add(shaft, fletch);
    }
    g.add(quiver);
  } else if (appearance.accessory === 'lantern') {
    const glow = new THREE.MeshStandardMaterial({ color: '#ffe18a', emissive: '#ff9b2e', emissiveIntensity: 2.0, roughness: 0.18 });
    const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.07, 6), trimGoldMat);
    topCap.position.set(-0.28, 0.87, 0.2);
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.04, 6), trimGoldMat);
    botCap.position.set(-0.28, 0.67, 0.2);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.16, 8), glow);
    bulb.position.set(-0.28, 0.77, 0.2);
    g.add(topCap, botCap, bulb);
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

/**
 * Deterministic lightweight PRNG for reproducible organic tree curves & foliage cards.
 */
function makeTreeRng(seed: number): () => number {
  let s = Math.max(1, Math.floor(seed * 1000003) % 2147483647);
  return () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Merges multiple indexed BufferGeometries (position, normal, uv, optional color) into one draw call.
 */
function mergeTreeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIdx = 0;
  const hasColor = geos.some((g) => Boolean(g.getAttribute('color')));
  for (const g of geos) {
    totalVerts += g.getAttribute('position').count;
    totalIdx += g.index ? g.index.count : g.getAttribute('position').count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = hasColor ? new Float32Array(totalVerts * 3) : null;
  const indices = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    const pos = g.getAttribute('position');
    const nrm = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const col = g.getAttribute('color');
    const count = pos.count;
    for (let i = 0; i < count; i++) {
      const pi = (vOff + i) * 3;
      const ui = (vOff + i) * 2;
      positions[pi] = pos.getX(i);
      positions[pi + 1] = pos.getY(i);
      positions[pi + 2] = pos.getZ(i);
      if (nrm) {
        normals[pi] = nrm.getX(i);
        normals[pi + 1] = nrm.getY(i);
        normals[pi + 2] = nrm.getZ(i);
      } else {
        normals[pi + 1] = 1;
      }
      if (uv) {
        uvs[ui] = uv.getX(i);
        uvs[ui + 1] = uv.getY(i);
      }
      if (colors) {
        if (col) {
          colors[pi] = col.getX(i);
          colors[pi + 1] = col.getY(i);
          colors[pi + 2] = col.getZ(i);
        } else {
          colors[pi] = colors[pi + 1] = colors[pi + 2] = 1;
        }
      }
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) {
        indices[iOff + i] = g.index.getX(i) + vOff;
      }
      iOff += g.index.count;
    } else {
      for (let i = 0; i < count; i++) {
        indices[iOff + i] = vOff + i;
      }
      iOff += count;
    }
    vOff += count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

/**
 * Generates a curved, organically tapering trunk/limb/twig with twist-free parallel transport frames.
 */
function createTaperedBranchGeometry(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegs = 9,
  radialSegs = 7,
  flareRoot = false,
  uvRepeatY = 1.0
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const curveLen = Math.max(0.2, curve.getLength());
  const frames: { p: THREE.Vector3; t: THREE.Vector3; n: THREE.Vector3; b: THREE.Vector3 }[] = [];

  const prevT = new THREE.Vector3();
  const prevN = new THREE.Vector3();
  const upRef = new THREE.Vector3(1, 0, 0);
  const altRef = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u).normalize();
    let n: THREE.Vector3;
    if (i === 0) {
      const ref = Math.abs(t.dot(upRef)) > 0.9 ? altRef : upRef;
      n = new THREE.Vector3().crossVectors(t, ref).normalize();
    } else {
      const rotAxis = new THREE.Vector3().crossVectors(prevT, t);
      n = prevN.clone();
      const sinA = rotAxis.length();
      if (sinA > 1e-5) {
        rotAxis.normalize();
        const angle = Math.acos(THREE.MathUtils.clamp(prevT.dot(t), -1, 1));
        n.applyAxisAngle(rotAxis, angle).normalize();
      }
    }
    const b = new THREE.Vector3().crossVectors(t, n).normalize();
    frames.push({ p, t, n, b });
    prevT.copy(t);
    prevN.copy(n);
  }

  const ringStride = radialSegs + 1;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    const { p, n, b } = frames[i];
    // Natural smooth concave taper from base to tip
    const taper = Math.pow(1 - u, 0.85);
    const baseR = rEnd + (rStart - rEnd) * taper;
    const rootBoost = flareRoot && u < 0.28 ? Math.pow(1 - u / 0.28, 2.0) * 0.42 * rStart : 0;

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const angle = v * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      // Organic fluted root lobes near the ground
      const lobe = flareRoot && u < 0.34
        ? (1 + (Math.sin(angle * 4) * 0.18 + Math.cos(angle * 3) * 0.08) * (1 - u / 0.34))
        : 1;
      const r = (baseR + rootBoost) * lobe;
      const nx = n.x * cosA + b.x * sinA;
      const ny = n.y * cosA + b.y * sinA;
      const nz = n.z * cosA + b.z * sinA;
      positions.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
      normals.push(nx, ny, nz);
      uvs.push(v * 1.6, u * curveLen * 0.48 * uvRepeatY);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ringStride + j;
      const c = (i + 1) * ringStride + j;
      const d = (i + 1) * ringStride + (j + 1);
      const e = i * ringStride + (j + 1);
      indices.push(a, c, e, c, d, e);
    }
  }

  // Cap branch tip cleanly so twigs never show hollow tubes
  const tipCenterIdx = positions.length / 3;
  const lastFrame = frames[tubularSegs];
  positions.push(lastFrame.p.x, lastFrame.p.y, lastFrame.p.z);
  normals.push(lastFrame.t.x, lastFrame.t.y, lastFrame.t.z);
  uvs.push(0.5, 1.0);
  const lastRingStart = tubularSegs * ringStride;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRingStart + j, lastRingStart + j + 1, tipCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

interface LeafLobe {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  cards: number;
}

/**
 * Builds a single merged BufferGeometry of slightly cupped alpha-cutout leaf-sprig cards
 * with spherified outward normals & cool-shadow -> warm-sunlight vertex color gradient!
 */
function createLeafCloudGeometry(
  lobes: LeafLobe[],
  rng: () => number,
  shadowHex: string,
  midHex: string,
  tipHex: string
): THREE.BufferGeometry {
  const cShadow = new THREE.Color(shadowHex);
  const cMid = new THREE.Color(midHex);
  const cTip = new THREE.Color(tipHex);
  const tmpCol = new THREE.Color();
  const sunBias = new THREE.Vector3(0.52, 0.78, 0.34).normalize();

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  let minY = Infinity;
  let maxY = -Infinity;
  for (const l of lobes) {
    minY = Math.min(minY, l.y - l.ry);
    maxY = Math.max(maxY, l.y + l.ry);
  }
  const spanY = Math.max(0.5, maxY - minY);

  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const vLocal = new THREE.Vector3();
  const vWorld = new THREE.Vector3();
  const nSpher = new THREE.Vector3();
  const lobeCenter = new THREE.Vector3();
  const goldenAngle = 2.3999632;

  for (const lobe of lobes) {
    lobeCenter.set(lobe.x, lobe.y, lobe.z);
    for (let i = 0; i < lobe.cards; i++) {
      // Fibonacci sphere sampling around the lobe so volume looks full from every 360-deg orbit angle
      const frac = lobe.cards > 1 ? i / (lobe.cards - 1) : 0.5;
      const py = 1 - frac * 1.92; // cover top to softly tucked underside
      const ringR = Math.sqrt(Math.max(0, 1 - py * py));
      const theta = i * goldenAngle + (rng() - 0.5) * 0.45;
      const radialShell = i < lobe.cards * 0.28 ? 0.32 + rng() * 0.28 : 0.56 + rng() * 0.34;

      const ox = Math.cos(theta) * ringR * lobe.rx * radialShell;
      const oy = py * lobe.ry * radialShell;
      const oz = Math.sin(theta) * ringR * lobe.rz * radialShell;
      const cx = lobe.x + ox;
      const cy = lobe.y + oy;
      const cz = lobe.z + oz;

      // Face outward along the lobe normal with lively organic tilt/twist
      nSpher.set(ox / Math.max(0.1, lobe.rx), oy / Math.max(0.1, lobe.ry), oz / Math.max(0.1, lobe.rz));
      if (nSpher.lengthSq() < 0.001) nSpher.set(0, 1, 0);
      else nSpher.normalize();

      const cardScale = (Math.max(lobe.rx, lobe.rz) * 0.96 + 0.42) * (0.85 + rng() * 0.34);
      const cupDepth = cardScale * 0.18;

      euler.set((rng() - 0.5) * 1.65, rng() * Math.PI * 2, (rng() - 0.5) * 1.35);
      q.setFromEuler(euler);
      // Slight pull toward outward radial orientation so planes never read flat edge-on
      const lookQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nSpher);
      lookQ.slerp(q, 0.42);

      // 3x3 cupped grid (4 quads = 8 triangles) per card — silky organic volume!
      const baseV = positions.length / 3;
      const grid = 2; // 0..2 => 3x3 vertices
      for (let gy = 0; gy <= grid; gy++) {
        for (let gx = 0; gx <= grid; gx++) {
          const u = gx / grid;
          const v = gy / grid;
          const lx = (u - 0.5) * cardScale;
          const ly = (v - 0.5) * cardScale;
          const edgeDist2 = (u - 0.5) * (u - 0.5) + (v - 0.5) * (v - 0.5);
          const lz = -edgeDist2 * cupDepth * 2.2;
          vLocal.set(lx, ly, lz).applyQuaternion(lookQ);
          vWorld.set(cx + vLocal.x, cy + vLocal.y, cz + vLocal.z);
          positions.push(vWorld.x, vWorld.y, vWorld.z);

          // Spherified outward vertex normal biased slightly skyward for silky painterly shading!
          nSpher.set(
            (vWorld.x - lobeCenter.x) / Math.max(0.1, lobe.rx),
            (vWorld.y - lobeCenter.y) / Math.max(0.1, lobe.ry) + 0.32,
            (vWorld.z - lobeCenter.z) / Math.max(0.1, lobe.rz)
          ).normalize();
          normals.push(nSpher.x, nSpher.y, nSpher.z);
          uvs.push(u, v);

          // Cool teal-emerald underside AO -> rich midtone -> warm sunlit spring tips!
          const localH = THREE.MathUtils.clamp((vWorld.y - (lobe.y - lobe.ry)) / (lobe.ry * 2), 0, 1);
          const globalH = THREE.MathUtils.clamp((vWorld.y - minY) / spanY, 0, 1);
          const sunAmt = THREE.MathUtils.clamp(nSpher.dot(sunBias) * 0.5 + 0.5, 0, 1);
          const innerAo = THREE.MathUtils.clamp(radialShell * 0.85 + 0.18, 0.45, 1.0);
          const grad = THREE.MathUtils.clamp((localH * 0.46 + globalH * 0.24 + sunAmt * 0.38) * innerAo, 0, 1);

          if (grad < 0.5) {
            tmpCol.copy(cShadow).lerp(cMid, grad * 2.0);
          } else {
            tmpCol.copy(cMid).lerp(cTip, (grad - 0.5) * 2.0);
          }
          colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }

      const stride = grid + 1;
      for (let gy = 0; gy < grid; gy++) {
        for (let gx = 0; gx < grid; gx++) {
          const a = baseV + gy * stride + gx;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Generates spiraling tiers of drooping feathery alpha-cutout conifer bough sprays!
 */
function createPineCanopyGeometry(
  trunkH: number,
  scale: number,
  rng: () => number,
  shadowHex: string,
  midHex: string,
  tipHex: string
): THREE.BufferGeometry {
  const cShadow = new THREE.Color(shadowHex);
  const cMid = new THREE.Color(midHex);
  const cTip = new THREE.Color(tipHex);
  const tmpCol = new THREE.Color();

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const tiers = 9;
  for (let t = 0; t < tiers; t++) {
    const tf = t / (tiers - 1);
    const tierY = trunkH * (0.28 + tf * 0.74);
    const boughs = Math.max(5, Math.round(9 - tf * 4));
    const boughLen = (2.85 - tf * 1.88) * scale;
    const boughWid = (1.92 - tf * 0.92) * scale;
    const droopBase = (1.38 - tf * 0.68) * scale;

    for (let b = 0; b < boughs; b++) {
      const a = (b / boughs) * Math.PI * 2 + t * 0.72 + (rng() - 0.5) * 0.25;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const len = boughLen * (0.86 + rng() * 0.28);
      const wid = boughWid * (0.88 + rng() * 0.22);
      const droop = droopBase * (0.88 + rng() * 0.3);
      const yStagger = (b % 2 === 0 ? -0.18 : 0.16) * scale * (1 - tf * 0.5);

      const baseV = positions.length / 3;
      const segs = 2; // 3 rows from stem to sweeping drooping tip
      for (let r = 0; r <= segs; r++) {
        const v = r / segs;
        const rad = v * len;
        const archY = yStagger + Math.sin(v * Math.PI * 0.55) * 0.18 * scale - Math.pow(v, 1.35) * droop;
        for (let c = 0; c <= 2; c++) {
          const u = c / 2;
          const side = (u - 0.5) * wid * (0.8 + v * 0.4);
          const cup = -Math.abs(u - 0.5) * 0.32 * scale;
          const px = cosA * rad - sinA * side;
          const pz = sinA * rad + cosA * side;
          const py = tierY + archY + cup;
          positions.push(px, py, pz);

          const nx = cosA * 0.45 - sinA * (u - 0.5) * 0.4;
          const ny = 0.85 - v * 0.25;
          const nz = sinA * 0.45 + cosA * (u - 0.5) * 0.4;
          const nl = Math.hypot(nx, ny, nz) || 1;
          normals.push(nx / nl, ny / nl, nz / nl);
          uvs.push(u, 1 - v);

          // Underside/inner tiers cool teal-pine -> sunlit tips (or frosted snow!)
          const gVal = THREE.MathUtils.clamp(tf * 0.45 + v * 0.38 + (1 - Math.abs(u - 0.5) * 2) * 0.22, 0, 1);
          if (gVal < 0.48) tmpCol.copy(cShadow).lerp(cMid, gVal / 0.48);
          else tmpCol.copy(cMid).lerp(cTip, (gVal - 0.48) / 0.52);
          colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }

      for (let r = 0; r < segs; r++) {
        for (let c = 0; c < 2; c++) {
          const i0 = baseV + r * 3 + c;
          const i1 = i0 + 1;
          const i2 = i0 + 3;
          const i3 = i2 + 1;
          indices.push(i0, i2, i1, i1, i2, i3);
        }
      }
    }
  }

  // Vertical spire crown tuft at apex so silhouette finishes cleanly
  const topY = trunkH * 1.03;
  for (let p = 0; p < 2; p++) {
    const a = p * (Math.PI / 2) + rng() * 0.4;
    const hw = 0.48 * scale;
    const hh = 1.1 * scale;
    const baseV = positions.length / 3;
    const dx = Math.cos(a) * hw;
    const dz = Math.sin(a) * hw;
    positions.push(-dx, topY - 0.2 * scale, -dz, dx, topY - 0.2 * scale, dz, -dx * 0.8, topY + hh, -dz * 0.8, dx * 0.8, topY + hh, dz * 0.8);
    normals.push(0, 0.8, 0.4, 0, 0.8, 0.4, 0, 1, 0, 0, 1, 0);
    uvs.push(0, 0, 1, 0, 0, 1, 1, 1);
    colors.push(cMid.r, cMid.g, cMid.b, cMid.r, cMid.g, cMid.b, cTip.r, cTip.g, cTip.b, cTip.r, cTip.g, cTip.b);
    indices.push(baseV, baseV + 1, baseV + 2, baseV + 1, baseV + 3, baseV + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Stylized Studio Ghibli / Breath of the Wild biome-specific 3D trees!
 * Uses S-curved tapered trunks with buttress roots, visible spreading boughs/twigs,
 * hand-painted bark plates, and merged spherified-normal alpha-cutout leaf-sprig clouds.
 */
export function buildTreeModel(
  biome: BiomeId,
  scale: number,
  seedRand: number,
  season: SeasonId = 'SPRING',
  tex?: ProceduralTextureSet
): THREE.Group {
  const g = new THREE.Group();
  const rng = makeTreeRng(seedRand + 0.137);

  const trunkTint =
    biome === 'DARK_FOREST' ? '#70584d'
      : biome === 'TAIGA' || biome === 'SNOWY_MOUNTAINS' ? '#9e806b'
        : biome === 'HIGHLAND_PEAKS' ? '#998b7c'
          : biome === 'DESERT' ? '#497d3b'
            : biome === 'SAVANNA' ? '#c29769'
              : '#c9a684';

  const barkMat = new THREE.MeshStandardMaterial({
    color: trunkTint,
    map: biome === 'DESERT' ? undefined : tex?.barkAlbedo,
    bumpMap: biome === 'DESERT' ? undefined : tex?.barkBump,
    bumpScale: tex?.barkBump && biome !== 'DESERT' ? 0.16 : 0,
    roughness: biome === 'DESERT' ? 0.88 : 0.92,
    metalness: 0.0,
    envMapIntensity: 0.14,
  });

  if (biome === 'DESERT') {
    const cactusH = 3.0 * scale;
    const geos: THREE.BufferGeometry[] = [];
    geos.push(
      createTaperedBranchGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3((rng() - 0.5) * 0.14 * scale, cactusH * 0.5, 0),
          new THREE.Vector3(0, cactusH, 0),
        ],
        0.34 * scale,
        0.24 * scale,
        8,
        8,
        true
      )
    );
    geos.push(
      createTaperedBranchGeometry(
        [
          new THREE.Vector3(-0.18 * scale, cactusH * 0.42, 0),
          new THREE.Vector3(-0.56 * scale, cactusH * 0.46, 0.05 * scale),
          new THREE.Vector3(-0.62 * scale, cactusH * 0.78, 0.02 * scale),
        ],
        0.18 * scale,
        0.14 * scale,
        7,
        7
      )
    );
    geos.push(
      createTaperedBranchGeometry(
        [
          new THREE.Vector3(0.18 * scale, cactusH * 0.54, 0),
          new THREE.Vector3(0.55 * scale, cactusH * 0.58, -0.05 * scale),
          new THREE.Vector3(0.58 * scale, cactusH * 0.88, -0.02 * scale),
        ],
        0.17 * scale,
        0.13 * scale,
        7,
        7
      )
    );
    const body = new THREE.Mesh(mergeTreeGeometries(geos), barkMat);
    const flower = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.16 * scale, 1),
      new THREE.MeshStandardMaterial({ color: '#e86852', roughness: 0.55 })
    );
    flower.position.set(0, cactusH + 0.12 * scale, 0);
    g.add(body, flower);
    g.userData.isCactus = true;
    return g;
  }

  const isConifer = biome === 'TAIGA' || biome === 'SNOWY_MOUNTAINS' || biome === 'HIGHLAND_PEAKS';
  const showSnow =
    biome === 'SNOWY_MOUNTAINS' ||
    (season === 'WINTER' && (biome === 'PLAINS' || biome === 'FOREST' || biome === 'TAIGA' || biome === 'HIGHLAND_PEAKS'));

  if (isConifer) {
    const trunkH = (biome === 'HIGHLAND_PEAKS' ? 5.6 : 6.4) * scale;
    const leanX = (rng() - 0.5) * 0.45 * scale;
    const leanZ = (rng() - 0.5) * 0.45 * scale;
    const branchGeos: THREE.BufferGeometry[] = [
      createTaperedBranchGeometry(
        [
          new THREE.Vector3(0, -0.1, 0),
          new THREE.Vector3(leanX * 0.45, trunkH * 0.45, leanZ * 0.45),
          new THREE.Vector3(leanX, trunkH * 1.02, leanZ),
        ],
        0.38 * scale,
        0.07 * scale,
        9,
        7,
        true
      ),
    ];
    for (let r = 0; r < 3; r++) {
      const a = (r / 3) * Math.PI * 2 + rng() * 0.8;
      branchGeos.push(
        createTaperedBranchGeometry(
          [
            new THREE.Vector3(Math.cos(a) * 0.15 * scale, 0.72 * scale, Math.sin(a) * 0.15 * scale),
            new THREE.Vector3(Math.cos(a) * 0.58 * scale, 0.25 * scale, Math.sin(a) * 0.58 * scale),
            new THREE.Vector3(Math.cos(a) * 0.92 * scale, -0.1 * scale, Math.sin(a) * 0.92 * scale),
          ],
          0.16 * scale,
          0.06 * scale,
          5,
          5
        )
      );
    }
    const trunkMesh = new THREE.Mesh(mergeTreeGeometries(branchGeos), barkMat);
    g.add(trunkMesh);

    const shadowHex = showSnow ? '#1a383a' : '#122e2b';
    const midHex = biome === 'SNOWY_MOUNTAINS' ? '#366353' : '#265c40';
    const tipHex = showSnow ? '#e8f1f7' : biome === 'HIGHLAND_PEAKS' ? '#4f9952' : '#3d854b';
    const pineGeo = createPineCanopyGeometry(trunkH, scale, rng, shadowHex, midHex, tipHex);
    const pineMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex?.pineBoughTex,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      vertexColors: true,
      roughness: 0.9,
      emissive: showSnow ? '#0a1618' : '#061a14',
      emissiveIntensity: 0.16,
      envMapIntensity: 0.14,
    });
    const canopy = new THREE.Group();
    canopy.userData.isCanopy = true;
    const pineMesh = new THREE.Mesh(pineGeo, pineMat);
    pineMesh.position.set(leanX * 0.55, 0, leanZ * 0.55);
    canopy.add(pineMesh);
    g.add(canopy);
    return g;
  }

  // ---- Broadleaf Stylized Oak / Jungle / Savanna / Blossom Archetypes ----
  let archetype = Math.floor(seedRand * 3) % 3;
  if (biome === 'SAVANNA' || biome === 'JUNGLE') archetype = 2; // wide umbrella hero!

  const branchGeos: THREE.BufferGeometry[] = [];
  const lobes: LeafLobe[] = [];
  const vineAnchors: Array<{ x: number; y: number; z: number; len: number }> = [];

  const addButtressRoots = (rootCount: number, rootRadius: number, thick: number) => {
    for (let r = 0; r < rootCount; r++) {
      const a = (r / rootCount) * Math.PI * 2 + rng() * 0.5;
      const dist = rootRadius * (0.85 + rng() * 0.3);
      branchGeos.push(
        createTaperedBranchGeometry(
          [
            new THREE.Vector3(Math.cos(a) * 0.14 * scale, (0.85 + rng() * 0.25) * scale, Math.sin(a) * 0.14 * scale),
            new THREE.Vector3(Math.cos(a) * dist * 0.58, 0.28 * scale, Math.sin(a) * dist * 0.58),
            new THREE.Vector3(Math.cos(a) * dist, -0.14 * scale, Math.sin(a) * dist),
          ],
          thick * scale,
          0.055 * scale,
          5,
          5
        )
      );
    }
  };

  if (archetype === 0) {
    // Archetype 0: Wind-Swept Leaning S-Curve Hero Oak (reference video left tree!)
    const h = 5.4 * scale;
    const trunkPts = [
      new THREE.Vector3(0, -0.12 * scale, 0),
      new THREE.Vector3(0.55 * scale, h * 0.28, 0.16 * scale),
      new THREE.Vector3(0.08 * scale, h * 0.56, -0.12 * scale),
      new THREE.Vector3(0.42 * scale, h * 0.82, 0.1 * scale),
      new THREE.Vector3(0.95 * scale, h * 1.04, 0.04 * scale),
    ];
    branchGeos.push(createTaperedBranchGeometry(trunkPts, 0.42 * scale, 0.13 * scale, 11, 7, true));
    addButtressRoots(4, 1.05 * scale, 0.21);

    const boughs: Array<{ pts: THREE.Vector3[]; r0: number; r1: number; lobe: LeafLobe }> = [
      {
        pts: [
          new THREE.Vector3(0.28 * scale, h * 0.42, 0.02 * scale),
          new THREE.Vector3(-0.78 * scale, h * 0.52, 0.35 * scale),
          new THREE.Vector3(-1.82 * scale, h * 0.62, 0.22 * scale),
        ],
        r0: 0.17,
        r1: 0.055,
        lobe: { x: -1.95 * scale, y: h * 0.66, z: 0.24 * scale, rx: 1.38 * scale, ry: 0.92 * scale, rz: 1.25 * scale, cards: 14 },
      },
      {
        pts: [
          new THREE.Vector3(0.18 * scale, h * 0.62, -0.05 * scale),
          new THREE.Vector3(-0.92 * scale, h * 0.78, -0.45 * scale),
          new THREE.Vector3(-1.68 * scale, h * 0.92, -0.62 * scale),
        ],
        r0: 0.15,
        r1: 0.05,
        lobe: { x: -1.78 * scale, y: h * 0.97, z: -0.62 * scale, rx: 1.35 * scale, ry: 0.95 * scale, rz: 1.25 * scale, cards: 14 },
      },
      {
        pts: [
          new THREE.Vector3(0.32 * scale, h * 0.48, 0.08 * scale),
          new THREE.Vector3(1.18 * scale, h * 0.54, 0.55 * scale),
          new THREE.Vector3(1.92 * scale, h * 0.64, 0.78 * scale),
        ],
        r0: 0.16,
        r1: 0.05,
        lobe: { x: 2.02 * scale, y: h * 0.69, z: 0.78 * scale, rx: 1.28 * scale, ry: 0.86 * scale, rz: 1.18 * scale, cards: 13 },
      },
      {
        pts: [
          new THREE.Vector3(0.5 * scale, h * 0.8, 0.08 * scale),
          new THREE.Vector3(1.42 * scale, h * 0.92, -0.45 * scale),
          new THREE.Vector3(1.88 * scale, h * 1.02, -0.72 * scale),
        ],
        r0: 0.13,
        r1: 0.045,
        lobe: { x: 1.92 * scale, y: h * 1.06, z: -0.72 * scale, rx: 1.24 * scale, ry: 0.85 * scale, rz: 1.15 * scale, cards: 12 },
      },
    ];
    for (const b of boughs) {
      branchGeos.push(createTaperedBranchGeometry(b.pts, b.r0 * scale, b.r1 * scale, 7, 5));
      lobes.push(b.lobe);
      // Forking twig off midpoint of each bough for realistic silhouette gaps!
      const mid = b.pts[1];
      const tip = b.pts[2];
      const twigDir = new THREE.Vector3().subVectors(tip, mid).normalize();
      const twigTip = mid.clone().addScaledVector(twigDir, 0.85 * scale).add(new THREE.Vector3((rng() - 0.5) * 0.6 * scale, 0.55 * scale, (rng() - 0.5) * 0.6 * scale));
      branchGeos.push(createTaperedBranchGeometry([mid, twigTip], b.r0 * 0.55 * scale, 0.03 * scale, 4, 4));
    }
    // Sweeping airy crown apex lobes
    lobes.push({ x: 0.92 * scale, y: h * 1.16, z: 0.04 * scale, rx: 1.62 * scale, ry: 1.08 * scale, rz: 1.48 * scale, cards: 17 });
    lobes.push({ x: -0.25 * scale, y: h * 1.12, z: 0.35 * scale, rx: 1.32 * scale, ry: 0.9 * scale, rz: 1.22 * scale, cards: 13 });
    lobes.push({ x: 0.28 * scale, y: h * 0.82, z: -0.95 * scale, rx: 1.18 * scale, ry: 0.8 * scale, rz: 1.08 * scale, cards: 11 });
    if (seedRand > 0.62) {
      vineAnchors.push({ x: -1.7 * scale, y: h * 0.62, z: 0.22 * scale, len: 1.5 * scale });
      vineAnchors.push({ x: 1.9 * scale, y: h * 0.65, z: 0.72 * scale, len: 1.2 * scale });
    }
  } else if (archetype === 1) {
    // Archetype 1: Forked Twin-Crown Oak (reference video right tree!)
    const h = 4.9 * scale;
    branchGeos.push(
      createTaperedBranchGeometry(
        [
          new THREE.Vector3(0, -0.12 * scale, 0),
          new THREE.Vector3(-0.18 * scale, h * 0.22, 0.08 * scale),
          new THREE.Vector3(-0.04 * scale, h * 0.42, 0.0),
        ],
        0.46 * scale,
        0.28 * scale,
        6,
        7,
        true
      )
    );
    addButtressRoots(4, 1.1 * scale, 0.22);

    // Tall sinuous left fork
    const leftPts = [
      new THREE.Vector3(-0.08 * scale, h * 0.36, 0.02 * scale),
      new THREE.Vector3(-0.62 * scale, h * 0.62, -0.25 * scale),
      new THREE.Vector3(-0.35 * scale, h * 0.88, -0.12 * scale),
      new THREE.Vector3(-0.65 * scale, h * 1.12, 0.08 * scale),
    ];
    branchGeos.push(createTaperedBranchGeometry(leftPts, 0.24 * scale, 0.09 * scale, 8, 6));

    // Sweeping wide right fork
    const rightPts = [
      new THREE.Vector3(0.05 * scale, h * 0.38, -0.02 * scale),
      new THREE.Vector3(0.85 * scale, h * 0.56, 0.35 * scale),
      new THREE.Vector3(1.55 * scale, h * 0.78, 0.2 * scale),
    ];
    branchGeos.push(createTaperedBranchGeometry(rightPts, 0.22 * scale, 0.08 * scale, 7, 6));

    // Low reaching side limb
    const lowPts = [
      new THREE.Vector3(-0.28 * scale, h * 0.48, 0.1 * scale),
      new THREE.Vector3(-1.18 * scale, h * 0.52, 0.68 * scale),
      new THREE.Vector3(-1.75 * scale, h * 0.6, 0.92 * scale),
    ];
    branchGeos.push(createTaperedBranchGeometry(lowPts, 0.16 * scale, 0.055 * scale, 6, 5));

    // Back counterbalance limb
    const backPts = [
      new THREE.Vector3(0.18 * scale, h * 0.46, -0.1 * scale),
      new THREE.Vector3(0.75 * scale, h * 0.68, -0.95 * scale),
      new THREE.Vector3(1.08 * scale, h * 0.84, -1.35 * scale),
    ];
    branchGeos.push(createTaperedBranchGeometry(backPts, 0.15 * scale, 0.05 * scale, 6, 5));

    lobes.push(
      { x: -0.65 * scale, y: h * 1.18, z: 0.08 * scale, rx: 1.55 * scale, ry: 1.05 * scale, rz: 1.42 * scale, cards: 17 },
      { x: 0.38 * scale, y: h * 1.04, z: -0.18 * scale, rx: 1.32 * scale, ry: 0.88 * scale, rz: 1.25 * scale, cards: 14 },
      { x: 1.65 * scale, y: h * 0.84, z: 0.22 * scale, rx: 1.42 * scale, ry: 0.92 * scale, rz: 1.32 * scale, cards: 15 },
      { x: -1.8 * scale, y: h * 0.65, z: 0.92 * scale, rx: 1.3 * scale, ry: 0.86 * scale, rz: 1.18 * scale, cards: 13 },
      { x: 1.12 * scale, y: h * 0.88, z: -1.35 * scale, rx: 1.28 * scale, ry: 0.86 * scale, rz: 1.18 * scale, cards: 13 },
      { x: -1.18 * scale, y: h * 0.96, z: -0.58 * scale, rx: 1.22 * scale, ry: 0.85 * scale, rz: 1.12 * scale, cards: 12 },
      { x: 0.25 * scale, y: h * 0.62, z: 0.98 * scale, rx: 1.1 * scale, ry: 0.78 * scale, rz: 1.05 * scale, cards: 11 }
    );
  } else {
    // Archetype 2: Ancient Wide-Canopy / Savanna / Jungle Umbrella Oak (Ref #2 & #4!)
    const h = (biome === 'JUNGLE' ? 6.4 : biome === 'SAVANNA' ? 4.4 : 4.7) * scale;
    const lean = biome === 'SAVANNA' ? 0.95 * scale : 0.45 * scale;
    const trunkPts = [
      new THREE.Vector3(0, -0.12 * scale, 0),
      new THREE.Vector3(lean * 0.9, h * 0.32, 0.2 * scale),
      new THREE.Vector3(-lean * 0.42, h * 0.66, -0.18 * scale),
      new THREE.Vector3(lean * 0.15, h * 0.9, 0.05 * scale),
    ];
    branchGeos.push(createTaperedBranchGeometry(trunkPts, 0.52 * scale, 0.22 * scale, 10, 8, true));
    addButtressRoots(5, 1.32 * scale, 0.24);

    const arms = biome === 'SAVANNA' ? 5 : 5;
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + rng() * 0.4;
      const spread = (biome === 'SAVANNA' ? 3.05 : 2.35) * scale * (0.88 + rng() * 0.24);
      const startY = h * (0.72 + (i % 2) * 0.12);
      const tipY = h * (biome === 'SAVANNA' ? 0.94 + (i % 2) * 0.06 : 1.02 + (i % 2) * 0.12);
      const pts = [
        new THREE.Vector3(lean * 0.06, startY, 0),
        new THREE.Vector3(Math.cos(a) * spread * 0.54, (startY + tipY) * 0.52, Math.sin(a) * spread * 0.54),
        new THREE.Vector3(Math.cos(a) * spread, tipY, Math.sin(a) * spread),
      ];
      branchGeos.push(createTaperedBranchGeometry(pts, 0.19 * scale, 0.06 * scale, 7, 5));
      const ry = (biome === 'SAVANNA' ? 0.62 : 0.96) * scale;
      lobes.push({
        x: Math.cos(a) * spread,
        y: tipY + ry * 0.25,
        z: Math.sin(a) * spread,
        rx: (biome === 'SAVANNA' ? 1.85 : 1.52) * scale,
        ry,
        rz: (biome === 'SAVANNA' ? 1.65 : 1.4) * scale,
        cards: 14,
      });
      if (biome === 'JUNGLE' || biome === 'SWAMP' || i % 2 === 0) {
        vineAnchors.push({
          x: Math.cos(a) * spread * 0.88,
          y: tipY + 0.1 * scale,
          z: Math.sin(a) * spread * 0.88,
          len: (biome === 'JUNGLE' ? 2.6 : 1.55) * scale * (0.75 + rng() * 0.55),
        });
      }
    }
    lobes.push({
      x: lean * 0.12,
      y: h * (biome === 'SAVANNA' ? 1.08 : 1.24),
      z: 0,
      rx: (biome === 'SAVANNA' ? 2.4 : 1.92) * scale,
      ry: (biome === 'SAVANNA' ? 0.72 : 1.15) * scale,
      rz: (biome === 'SAVANNA' ? 2.15 : 1.78) * scale,
      cards: 18,
    });
  }

  // Merge all gnarled trunk, buttress roots, primary boughs & twigs into ONE draw call!
  const trunkMesh = new THREE.Mesh(mergeTreeGeometries(branchGeos), barkMat);
  g.add(trunkMesh);

  // Palette: deep velvety teal-emerald shadow -> lush jade mid -> warm sunlit spring-lime crown!
  let shadowHex = '#144233';
  let midHex = '#298744';
  let tipHex = '#74d13f';
  let emissiveHex = '#071c14';

  if (biome === 'DARK_FOREST') {
    shadowHex = '#0d2624';
    midHex = '#1c4d38';
    tipHex = '#3e7840';
    emissiveHex = '#051210';
  } else if (biome === 'SWAMP') {
    shadowHex = '#193026';
    midHex = '#3d612c';
    tipHex = '#829434';
    emissiveHex = '#08140b';
  } else if (biome === 'JUNGLE') {
    shadowHex = '#0d3d2b';
    midHex = '#1d7a36';
    tipHex = '#5ed140';
    emissiveHex = '#061c11';
  } else if (biome === 'SAVANNA') {
    shadowHex = '#324021';
    midHex = '#70822b';
    tipHex = '#cca839';
    emissiveHex = '#141406';
  } else if (seedRand > 0.72) {
    // Rich sunlit chartreuse hero oak variety!
    shadowHex = '#184a32';
    midHex = '#3c963b';
    tipHex = '#94d93f';
    emissiveHex = '#091f0e';
  }

  if (season === 'AUTUMN' && biome !== 'JUNGLE') {
    if (seedRand > 0.66) {
      shadowHex = '#4f1b24';
      midHex = '#b84823';
      tipHex = '#f5a833';
      emissiveHex = '#240b08';
    } else if (seedRand > 0.33) {
      shadowHex = '#572e1c';
      midHex = '#cf7d23';
      tipHex = '#f7d148';
      emissiveHex = '#241406';
    } else {
      shadowHex = '#3d1521';
      midHex = '#8c2828';
      tipHex = '#d95e36';
      emissiveHex = '#1f080a';
    }
  } else if (season === 'SPRING' && seedRand > 0.85 && biome === 'PLAINS') {
    // Painterly cherry blossom tree!
    shadowHex = '#6e3b5c';
    midHex = '#db7c9e';
    tipHex = '#ffe2eb';
    emissiveHex = '#29121c';
  } else if (season === 'WINTER' && biome !== 'JUNGLE') {
    shadowHex = '#283d40';
    midHex = '#5b736f';
    tipHex = '#dce7ed';
    emissiveHex = '#0d181a';
  } else if (showSnow) {
    tipHex = '#e6f0f7';
  }

  const canopy = new THREE.Group();
  canopy.userData.isCanopy = true;
  const leafGeo = createLeafCloudGeometry(lobes, rng, shadowHex, midHex, tipHex);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex?.leafClusterTex,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.9,
    emissive: emissiveHex,
    emissiveIntensity: 0.14,
    envMapIntensity: 0.12,
  });
  const leafMesh = new THREE.Mesh(leafGeo, leafMat);
  canopy.add(leafMesh);

  // Hanging delicate leafy vine strands (matches attached reference #4!)
  if (vineAnchors.length > 0 && (biome === 'JUNGLE' || biome === 'SWAMP' || biome === 'SAVANNA' || seedRand > 0.58)) {
    const vineGeos: THREE.BufferGeometry[] = [];
    for (const v of vineAnchors) {
      vineGeos.push(
        createTaperedBranchGeometry(
          [
            new THREE.Vector3(v.x, v.y, v.z),
            new THREE.Vector3(v.x + (rng() - 0.5) * 0.25 * scale, v.y - v.len * 0.5, v.z + (rng() - 0.5) * 0.25 * scale),
            new THREE.Vector3(v.x + (rng() - 0.5) * 0.15 * scale, v.y - v.len, v.z + (rng() - 0.5) * 0.15 * scale),
          ],
          0.032 * scale,
          0.015 * scale,
          4,
          4
        )
      );
    }
    const vineMat = new THREE.MeshStandardMaterial({
      color: season === 'AUTUMN' ? '#8c6d32' : '#4a8a3d',
      roughness: 0.9,
      envMapIntensity: 0.12,
    });
    canopy.add(new THREE.Mesh(mergeTreeGeometries(vineGeos), vineMat));
  }

  g.add(canopy);
  return g;
}

export type ResourceNodeKind =
  | 'stone'
  | 'coal'
  | 'iron_ore'
  | 'berries'
  | 'fiber'
  | 'flax'
  | 'reeds'
  | 'twigs'
  | 'vine'
  | 'frost_shard'
  | 'sky_crystal'
  | 'bog_resin';

/**
 * Rich resource node deposits (stone, ore, berries, flax, reeds, twigs, sky crystal, etc).
 */
export function buildResourceNodeModel(
  nodeType: ResourceNodeKind,
  scale: number,
  tex?: ProceduralTextureSet
): THREE.Group {
  const g = new THREE.Group();

  if (nodeType === 'twigs') {
    const bark = new THREE.MeshStandardMaterial({ color: '#614127', roughness: 0.94 });
    const barkDark = new THREE.MeshStandardMaterial({ color: '#472f1c', roughness: 0.96 });
    const specs: Array<[number, number, number, number, number, number]> = [
      [0, 0.055, 0, 1.18, 0.06, 0.25],
      [0.08, 0.065, -0.06, 0.95, 0.05, -0.58],
      [-0.12, 0.05, 0.08, 0.88, 0.048, 0.92],
      [0.04, 0.095, 0.02, 0.76, 0.042, 1.48],
      [-0.05, 0.048, -0.14, 0.62, 0.04, -0.15],
    ];
    specs.forEach(([x, y, z, len, rad, ry], idx) => {
      const st = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.78 * scale, rad * scale, len * scale, 6),
        idx % 2 === 0 ? bark : barkDark
      );
      st.position.set(x * scale, y * scale, z * scale);
      st.rotation.z = Math.PI / 2 + (idx === 3 ? -0.14 : 0.02);
      st.rotation.y = ry;
      g.add(st);
    });
    return g;
  }

  if (nodeType === 'flax') {
    const stalk = new THREE.MeshStandardMaterial({ color: '#5b8a40', roughness: 0.86 });
    const petal = new THREE.MeshStandardMaterial({ color: '#7ea8e8', roughness: 0.45, emissive: '#223d6b', emissiveIntensity: 0.22 });
    const heartMat = new THREE.MeshStandardMaterial({ color: '#f7e694', roughness: 0.4 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const dist = (i === 0 ? 0.02 : 0.2 + (i % 2) * 0.08) * scale;
      const h = (0.78 + (i % 3) * 0.14) * scale;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * dist * 0.45, 0, Math.sin(a) * dist * 0.45),
        new THREE.Vector3(Math.cos(a) * dist * 0.85, h * 0.55, Math.sin(a) * dist * 0.85),
        new THREE.Vector3(Math.cos(a) * (dist + 0.14 * scale), h, Math.sin(a) * (dist + 0.14 * scale)),
      ]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 5, 0.018 * scale, 5, false), stalk);
      g.add(stem);
      const tip = curve.getPoint(1);
      const blossom = new THREE.Group();
      blossom.position.copy(tip);
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.048 * scale, 5, 4), petal);
        pet.scale.set(1.25, 0.35, 0.85);
        pet.position.set(Math.cos(pa) * 0.048 * scale, 0.01, Math.sin(pa) * 0.048 * scale);
        pet.rotation.y = -pa;
        blossom.add(pet);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.028 * scale, 5, 4), heartMat);
      blossom.add(center);
      g.add(blossom);
    }
    return g;
  }

  if (nodeType === 'reeds') {
    const stalk = new THREE.MeshStandardMaterial({ color: '#4c7834', roughness: 0.88 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#5f8f3f', roughness: 0.84, side: THREE.DoubleSide });
    const head = new THREE.MeshStandardMaterial({ color: '#5e391f', roughness: 0.94 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.2;
      const r = (0.1 + (i % 3) * 0.11) * scale;
      const h = (1.15 + (i % 3) * 0.24) * scale;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * r * 0.65, 0, Math.sin(a) * r * 0.65),
        new THREE.Vector3(Math.cos(a) * r * 0.95, h * 0.55, Math.sin(a) * r * 0.95),
        new THREE.Vector3(Math.cos(a) * (r + 0.16 * scale), h, Math.sin(a) * (r + 0.16 * scale)),
      ]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 5, 0.02 * scale, 5, false), stalk);
      g.add(stem);
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.06 * scale, h * 0.62), leafMat);
      blade.position.set(Math.cos(a + 0.35) * r * 1.15, h * 0.3, Math.sin(a + 0.35) * r * 1.15);
      blade.rotation.set(Math.sin(a) * 0.28, -a, Math.cos(a) * 0.28);
      g.add(blade);
      if (i % 2 === 0) {
        const pt = curve.getPoint(0.84);
        const cattail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042 * scale, 0.18 * scale, 4, 6), head);
        cattail.position.copy(pt);
        cattail.rotation.z = -Math.cos(a) * 0.14;
        g.add(cattail);
      }
    }
    return g;
  }

  if (nodeType === 'vine') {
    const mat = new THREE.MeshStandardMaterial({ color: '#3b7334', roughness: 0.88 });
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * scale, 0.055 * scale, 0.5 * scale, 5), mat);
      seg.position.set(Math.sin(i) * 0.08 * scale, 0.2 + i * 0.36 * scale, 0);
      g.add(seg);
    }
    return g;
  }

  if (nodeType === 'berries' || nodeType === 'fiber') {
    const bushMat = new THREE.MeshStandardMaterial({ color: nodeType === 'berries' ? '#2c5e28' : '#6b8f3f', roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry((0.46 - i * 0.04) * scale, 1), bushMat);
      m.position.set(((i % 2) - 0.5) * 0.42 * scale, (0.28 + (i > 1 ? 0.18 : 0)) * scale, (Math.floor(i / 2) - 0.5) * 0.36 * scale);
      g.add(m);
    }
    if (nodeType === 'berries') {
      const berryMat = new THREE.MeshStandardMaterial({ color: '#d62e48', roughness: 0.28 });
      for (let b = 0; b < 7; b++) {
        const a = (b / 7) * Math.PI * 2;
        const bm = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 6, 6), berryMat);
        bm.position.set(Math.cos(a) * 0.45 * scale, (0.34 + (b % 2) * 0.2) * scale, Math.sin(a) * 0.42 * scale);
        g.add(bm);
      }
    }
    return g;
  }

  if (nodeType === 'frost_shard' || nodeType === 'sky_crystal') {
    const isSky = nodeType === 'sky_crystal';
    const mat = new THREE.MeshStandardMaterial({
      color: isSky ? '#72f0e6' : '#8fd5f8',
      roughness: 0.14,
      metalness: 0.28,
      emissive: isSky ? '#189e9c' : '#1e5070',
      emissiveIntensity: isSky ? 0.95 : 0.4,
    });
    for (let i = 0; i < (isSky ? 4 : 3); i++) {
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.24 * scale, (1.15 + i * 0.25) * scale, 6), mat);
      const a = (i / (isSky ? 4 : 3)) * Math.PI * 2;
      crystal.position.set(Math.cos(a) * 0.24 * scale, 0.55 * scale, Math.sin(a) * 0.24 * scale);
      crystal.rotation.z = Math.cos(a) * 0.28;
      crystal.rotation.x = Math.sin(a) * 0.22;
      g.add(crystal);
    }
    return g;
  }

  const baseColor =
    nodeType === 'coal' ? '#6b727a' : nodeType === 'iron_ore' ? '#8c8075' : nodeType === 'bog_resin' ? '#73654e' : '#a8ada8';
  const rockMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    map: tex?.rockAlbedo ?? tex?.terrainAlbedo,
    bumpMap: tex?.rockBump ?? tex?.terrainBump,
    bumpScale: tex ? 0.24 : 0,
    roughness: 0.94,
    metalness: 0.05,
    envMapIntensity: 0.12,
  });

  const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.84 * scale, 1), rockMat);
  b1.position.set(0, 0.38 * scale, 0);
  b1.scale.set(1.24, 0.68, 1.04);
  const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56 * scale, 1), rockMat);
  b2.position.set(0.54 * scale, 0.24 * scale, 0.26 * scale);
  b2.scale.set(1.1, 0.78, 1.0);
  const b3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46 * scale, 1), rockMat);
  b3.position.set(-0.5 * scale, 0.22 * scale, -0.24 * scale);
  g.add(b1, b2, b3);

  if (nodeType === 'coal' || nodeType === 'iron_ore' || nodeType === 'bog_resin') {
    const veinMat =
      nodeType === 'coal'
        ? new THREE.MeshStandardMaterial({ color: '#171a1f', roughness: 0.44, metalness: 0.3 })
        : nodeType === 'iron_ore'
          ? new THREE.MeshStandardMaterial({ color: '#c98752', roughness: 0.32, metalness: 0.78 })
          : new THREE.MeshStandardMaterial({ color: '#a87828', roughness: 0.25, emissive: '#4a2f08', emissiveIntensity: 0.38 });
    for (let v = 0; v < 5; v++) {
      const vm = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * scale, 0), veinMat);
      const a = (v / 5) * Math.PI * 2 + 0.3;
      vm.position.set(Math.cos(a) * 0.56 * scale, (0.38 + (v % 2) * 0.26) * scale, Math.sin(a) * 0.5 * scale);
      g.add(vm);
    }
  }

  return g;
}

/**
 * Distinct, richly sculpted & textured composite 3D animals & hostile creatures!
 */
export function buildCreatureModel(type: string, texOrShadow: ProceduralTextureSet | THREE.CanvasTexture): THREE.Group {
  const tex = 'contactShadow' in texOrShadow ? texOrShadow : undefined;
  const shadowTex = tex ? tex.contactShadow : (texOrShadow as THREE.CanvasTexture);
  const g = new THREE.Group();
  const isPassive = type === 'deer' || type === 'boar' || type === 'duck' || type === 'ram' || type === 'rabbit';

  if (type === 'duck') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#9c8a74', map: tex?.furAlbedo, roughness: 0.8 });
    const headMat = new THREE.MeshStandardMaterial({ color: '#1b6b4a', roughness: 0.42, metalness: 0.18 });
    const billMat = new THREE.MeshStandardMaterial({ color: '#eba52f', roughness: 0.38 });
    const wingMat = new THREE.MeshStandardMaterial({ color: '#736554', map: tex?.furAlbedo, roughness: 0.82 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bodyMat);
    body.scale.set(0.85, 0.7, 1.35);
    body.position.y = 0.24;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 8), headMat);
    neck.position.set(0, 0.44, 0.32);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 9, 8), headMat);
    head.position.set(0, 0.56, 0.36);
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.22), billMat);
    bill.position.set(0, 0.52, 0.52);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 6), bodyMat);
    tail.position.set(0, 0.34, -0.44);
    tail.rotation.x = -0.9;
    const lWing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), wingMat);
    lWing.scale.set(0.45, 0.65, 1.45);
    lWing.position.set(-0.27, 0.28, -0.02);
    const rWing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), wingMat);
    rWing.scale.set(0.45, 0.65, 1.45);
    rWing.position.set(0.27, 0.28, -0.02);
    g.add(body, neck, head, bill, tail, lWing, rWing);
    addShadowDisc(g, 0.45, shadowTex);
  } else if (type === 'rabbit') {
    const fur = new THREE.MeshStandardMaterial({ color: '#c9bdb0', map: tex?.furAlbedo, roughness: 0.92 });
    const innerEar = new THREE.MeshStandardMaterial({ color: '#dfb2aa', roughness: 0.88 });
    const white = new THREE.MeshStandardMaterial({ color: '#f2eee6', map: tex?.woolAlbedo, roughness: 0.95 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.22 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 9), fur);
    body.scale.set(0.88, 0.8, 1.28);
    body.position.y = 0.24;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 9), fur);
    head.position.set(0, 0.39, 0.27);
    const lEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.24, 4, 6), fur);
    lEar.position.set(-0.08, 0.62, 0.23);
    lEar.rotation.x = -0.22;
    lEar.rotation.z = 0.14;
    const rEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.24, 4, 6), fur);
    rEar.position.set(0.08, 0.62, 0.23);
    rEar.rotation.x = -0.22;
    rEar.rotation.z = -0.14;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), innerEar);
    nose.position.set(0, 0.36, 0.44);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 7), white);
    tail.position.set(0, 0.22, -0.33);
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
    lEye.position.set(-0.11, 0.43, 0.39);
    const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
    rEye.position.set(0.11, 0.43, 0.39);
    g.add(body, head, lEar, rEar, nose, tail, lEye, rEye);
    addShadowDisc(g, 0.38, shadowTex);
  } else if (type === 'ram') {
    const fleece = new THREE.MeshStandardMaterial({ color: '#f0e9da', map: tex?.woolAlbedo, bumpMap: tex?.woolAlbedo, bumpScale: 0.08, roughness: 0.96 });
    const face = new THREE.MeshStandardMaterial({ color: '#4c433b', map: tex?.furAlbedo, roughness: 0.86 });
    const horn = new THREE.MeshStandardMaterial({ color: '#ccb07e', bumpMap: tex?.barkBump, bumpScale: 0.08, roughness: 0.5 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#1b1b1e', roughness: 0.22 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 11, 9), fleece);
    body.scale.set(0.9, 0.82, 1.32);
    body.position.y = 0.72;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), fleece);
    shoulder.position.set(0, 0.82, 0.22);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), face);
    head.scale.set(0.84, 0.88, 1.18);
    head.position.set(0, 0.96, 0.62);
    const crownWool = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), fleece);
    crownWool.position.set(0, 1.12, 0.54);
    crownWool.scale.set(1.15, 0.68, 1.0);
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    lEye.position.set(-0.14, 1.01, 0.76);
    const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    rEye.position.set(0.14, 1.01, 0.76);
    const lHorn = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 7, 12, Math.PI * 1.45), horn);
    lHorn.position.set(-0.24, 1.04, 0.55);
    lHorn.rotation.y = Math.PI / 2;
    const rHorn = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 7, 12, Math.PI * 1.45), horn);
    rHorn.position.set(0.24, 1.04, 0.55);
    rHorn.rotation.y = Math.PI / 2;
    const legGeo = new THREE.CylinderGeometry(0.072, 0.056, 0.52, 7);
    [[-0.24, 0.34], [0.24, 0.34], [-0.24, -0.34], [0.24, -0.34]].forEach(([x, z]) => {
      const l = new THREE.Mesh(legGeo, face);
      l.position.set(x, 0.26, z);
      g.add(l);
    });
    g.add(body, shoulder, head, crownWool, lEye, rEye, lHorn, rHorn);
    addShadowDisc(g, 0.8, shadowTex);
  } else if (type === 'spider') {
    const carapace = new THREE.MeshStandardMaterial({ color: '#33303a', map: tex?.chitinAlbedo, roughness: 0.36, metalness: 0.28 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#ff2b2b', emissive: '#e01b1b', emissiveIntensity: 1.9 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#a32c2c', roughness: 0.52 });
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.32, 9, 8), carapace);
    thorax.position.set(0, 0.45, 0.18);
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.48, 11, 9), carapace);
    abdomen.position.set(0, 0.52, -0.46);
    abdomen.scale.set(0.95, 0.82, 1.25);
    const mark = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), stripeMat);
    mark.scale.set(0.6, 0.35, 1.5);
    mark.position.set(0, 0.88, -0.44);
    for (let e = 0; e < 4; e++) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
      eye.position.set((e - 1.5) * 0.1, 0.52, 0.47);
      g.add(eye);
    }
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const zOff = (1.5 - row) * 0.24 + 0.08;
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.56, 6), carapace);
      upper.position.set(side * 0.48, 0.54, zOff);
      upper.rotation.z = side * (Math.PI / 2 - 0.38);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.52, 6), carapace);
      lower.position.set(side * 0.78, 0.28, zOff);
      lower.rotation.z = side * -0.22;
      g.add(upper, lower);
    }
    g.add(thorax, abdomen, mark);
    addShadowDisc(g, 0.92, shadowTex);
  } else if (type === 'deer') {
    const fur = new THREE.MeshStandardMaterial({ color: '#b58458', map: tex?.furAlbedo, roughness: 0.86 });
    const backFur = new THREE.MeshStandardMaterial({ color: '#966842', map: tex?.furAlbedo, roughness: 0.88 });
    const belly = new THREE.MeshStandardMaterial({ color: '#ede0c8', map: tex?.furAlbedo, roughness: 0.92 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: '#2c241e', roughness: 0.68 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#181412', roughness: 0.15 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: '#e5d8bd', bumpMap: tex?.barkBump, bumpScale: 0.04, roughness: 0.55 });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.31, 0.72, 6, 10), fur);
    body.rotation.x = Math.PI / 2;
    body.scale.set(0.95, 1.0, 0.96);
    body.position.y = 1.0;
    const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), backFur);
    saddle.scale.set(0.9, 0.65, 1.45);
    saddle.position.set(0, 1.12, -0.05);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 8), belly);
    chest.scale.set(0.86, 0.78, 1.42);
    chest.position.set(0, 0.82, 0.12);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.92 }));
    tail.rotation.x = -2.25;
    tail.position.set(0, 1.12, -0.66);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.68, 8), fur);
    neck.position.set(0, 1.38, 0.44);
    neck.rotation.x = 0.34;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 9), fur);
    head.scale.set(0.84, 0.86, 1.24);
    head.position.set(0, 1.72, 0.63);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 0.24, 7), belly);
    snout.rotation.x = Math.PI / 2 + 0.1;
    snout.position.set(0, 1.66, 0.86);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), hoofMat);
    nose.position.set(0, 1.68, 0.98);
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    lEye.position.set(-0.12, 1.76, 0.75);
    const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    rEye.position.set(0.12, 1.76, 0.75);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 4, 6), fur);
      ear.position.set(s * 0.16, 1.84, 0.54);
      ear.rotation.z = s * -0.78;
      ear.rotation.x = -0.35;
      g.add(ear);
    }

    [[-0.2, 0.4], [0.2, 0.4], [-0.2, -0.4], [0.2, -0.4]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.042, 0.82, 7), fur);
      leg.position.set(x, 0.44, z);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.1, 6), hoofMat);
      hoof.position.set(x, 0.05, z);
      g.add(leg, hoof);
    });

    for (const s of [-1, 1]) {
      const antlerGeo = createTaperedBranchGeometry(
        [
          new THREE.Vector3(s * 0.08, 1.84, 0.58),
          new THREE.Vector3(s * 0.24, 2.1, 0.52),
          new THREE.Vector3(s * 0.36, 2.34, 0.62),
        ],
        0.034,
        0.012,
        5,
        5
      );
      const tine1 = createTaperedBranchGeometry(
        [
          new THREE.Vector3(s * 0.2, 2.04, 0.54),
          new THREE.Vector3(s * 0.22, 2.18, 0.78),
        ],
        0.022,
        0.01,
        4,
        4
      );
      const tine2 = createTaperedBranchGeometry(
        [
          new THREE.Vector3(s * 0.28, 2.18, 0.56),
          new THREE.Vector3(s * 0.44, 2.28, 0.44),
        ],
        0.018,
        0.009,
        4,
        4
      );
      g.add(new THREE.Mesh(mergeTreeGeometries([antlerGeo, tine1, tine2]), antlerMat));
    }
    g.add(body, saddle, chest, tail, neck, head, snout, nose, lEye, rEye);
    addShadowDisc(g, 0.85, shadowTex);
  } else if (type === 'boar') {
    const fur = new THREE.MeshStandardMaterial({ color: '#6b4838', map: tex?.furAlbedo, roughness: 0.9 });
    const crest = new THREE.MeshStandardMaterial({ color: '#3b261b', map: tex?.furAlbedo, roughness: 0.95 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: '#f0e8d0', roughness: 0.38 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 6, 9), fur);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.56;
    const spine = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), crest);
    spine.scale.set(0.6, 0.7, 2.8);
    spine.position.set(0, 0.86, 0.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 9, 8), fur);
    head.scale.set(0.92, 0.84, 1.15);
    head.position.set(0, 0.58, 0.56);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 8), crest);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.5, 0.8);
    const tL = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.28, 6), tuskMat);
    tL.position.set(-0.18, 0.46, 0.82);
    tL.rotation.x = Math.PI / 2 - 0.48;
    const tR = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.28, 6), tuskMat);
    tR.position.set(0.18, 0.46, 0.82);
    tR.rotation.x = Math.PI / 2 - 0.48;
    const legGeo = new THREE.CylinderGeometry(0.068, 0.052, 0.36, 7);
    [[-0.22, 0.32], [0.22, 0.32], [-0.22, -0.32], [0.22, -0.32]].forEach(([x, z]) => {
      const l = new THREE.Mesh(legGeo, crest);
      l.position.set(x, 0.18, z);
      g.add(l);
    });
    g.add(body, spine, head, snout, tL, tR);
    addShadowDisc(g, 0.78, shadowTex);
  } else if (type === 'wolf') {
    const fur = new THREE.MeshStandardMaterial({ color: '#6b717a', map: tex?.furAlbedo, roughness: 0.88 });
    const mane = new THREE.MeshStandardMaterial({ color: '#4c5259', map: tex?.furAlbedo, roughness: 0.9 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#ffbb33', emissive: '#ff8800', emissiveIntensity: 1.6 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.65, 6, 9), fur);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.68;
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 8), mane);
    ruff.scale.set(0.95, 0.92, 0.85);
    ruff.position.set(0, 0.72, 0.38);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 9, 8), fur);
    head.scale.set(0.9, 0.84, 1.15);
    head.position.set(0, 0.86, 0.62);
    const lEar = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.19, 5), mane);
    lEar.position.set(-0.12, 1.07, 0.56);
    const rEar = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.19, 5), mane);
    rEar.position.set(0.12, 1.07, 0.56);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 0.28, 7), fur);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.8, 0.88);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.42, 4, 7), mane);
    tail.position.set(0, 0.78, -0.68);
    tail.rotation.x = 1.05;
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    lEye.position.set(-0.1, 0.9, 0.77);
    const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    rEye.position.set(0.1, 0.9, 0.77);
    const legGeo = new THREE.CylinderGeometry(0.058, 0.044, 0.56, 7);
    [[-0.18, 0.36], [0.18, 0.36], [-0.18, -0.36], [0.18, -0.36]].forEach(([x, z]) => {
      const l = new THREE.Mesh(legGeo, fur);
      l.position.set(x, 0.28, z);
      g.add(l);
    });
    g.add(body, ruff, head, lEar, rEar, snout, tail, lEye, rEye);
    addShadowDisc(g, 0.75, shadowTex);
  } else if (type === 'crawler') {
    const shell = new THREE.MeshStandardMaterial({ color: '#45613a', map: tex?.chitinAlbedo, roughness: 0.45, metalness: 0.25 });
    const glow = new THREE.MeshStandardMaterial({ color: '#a8e055', emissive: '#5fa020', emissiveIntensity: 1.4 });
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), shell);
    body.position.y = 0.48;
    body.scale.set(1.25, 0.65, 1.35);
    const sac = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 8), glow);
    sac.position.set(0, 0.72, -0.2);
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const zOff = (Math.floor(i / 2) - 1) * 0.42;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.62, 6), shell);
      leg.position.set(side * 0.68, 0.26, zOff);
      leg.rotation.z = side * (Math.PI / 2 - 0.45);
      g.add(leg);
    }
    g.add(body, sac);
    addShadowDisc(g, 0.9, shadowTex);
  } else {
    const isBoss = type === 'warden';
    const isBrute = type === 'brute';
    const s = isBoss ? 1.48 : isBrute ? 1.24 : 1.0;
    const armorCol =
      isBoss ? '#3e444f' : type === 'stalker' ? '#2e353d' : type === 'marauder' ? '#946244' : '#6b7078';
    const trimCol = isBoss ? '#e0b044' : '#9c3a30';
    const eyeCol = isBoss ? '#ffaa30' : '#ff4030';

    const bodyMat = new THREE.MeshStandardMaterial({
      color: armorCol,
      map: tex?.armorPlateAlbedo,
      bumpMap: tex?.metalBump,
      bumpScale: 0.06,
      roughness: isBoss ? 0.28 : 0.62,
      metalness: isBoss ? 0.85 : 0.42,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: trimCol,
      map: tex?.metalAlbedo,
      roughness: 0.34,
      metalness: isBoss ? 0.82 : 0.28,
    });
    const eyeMat = new THREE.MeshStandardMaterial({ color: eyeCol, emissive: eyeCol, emissiveIntensity: 1.9 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68 * s, 0.82 * s, 0.42 * s), bodyMat);
    torso.position.y = 1.18 * s;
    const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 8, 7), trimMat);
    pauldronL.scale.set(1.1, 0.85, 1.25);
    pauldronL.position.set(-0.44 * s, 1.45 * s, 0);
    const pauldronR = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 8, 7), trimMat);
    pauldronR.scale.set(1.1, 0.85, 1.25);
    pauldronR.position.set(0.44 * s, 1.45 * s, 0);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.21 * s, 0.24 * s, 0.44 * s, 8), bodyMat);
    head.position.y = 1.82 * s;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.075 * s, 0.08 * s), eyeMat);
    visor.position.set(0, 1.84 * s, 0.2 * s);
    const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.74 * s, 0.26 * s), bodyMat);
    lLeg.position.set(-0.18 * s, 0.37 * s, 0);
    const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.74 * s, 0.26 * s), bodyMat);
    rLeg.position.set(0.18 * s, 0.37 * s, 0);
    const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.2 * s, 0.68 * s, 0.22 * s), bodyMat);
    rArm.position.set(0.46 * s, 1.08 * s, 0.1 * s);
    const weapon = new THREE.Mesh(
      new THREE.BoxGeometry(0.09 * s, 1.22 * s, 0.16 * s),
      new THREE.MeshStandardMaterial({ color: isBoss ? '#e6c060' : '#bcc4ce', map: tex?.metalAlbedo, metalness: 0.88, roughness: 0.22 })
    );
    weapon.position.set(0.48 * s, 1.12 * s, 0.56 * s);
    weapon.rotation.x = 0.75;
    g.add(torso, pauldronL, pauldronR, head, visor, lLeg, rLeg, rArm, weapon);
    if (isBoss) {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32 * s, 0.38 * s, 6), trimMat);
      crown.position.y = 2.15 * s;
      g.add(crown);
    }
    addShadowDisc(g, 0.72 * s, shadowTex);
  }

  g.userData.isPassive = isPassive;
  return g;
}

/**
 * Timber Rowboat for rivers and lakes!
 */
export function buildBoatModel(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: '#c29263',
    map: tex.woodAlbedo,
    bumpMap: tex.woodBump,
    bumpScale: 0.05,
    roughness: 0.8,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#4f331c', roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a34c', metalness: 0.82, roughness: 0.3 });

  // Deck floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 3.0), hullMat);
  floor.position.y = 0.16;
  // Side gunwales
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 3.2), hullMat);
  sideL.position.set(-0.78, 0.44, 0);
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 3.2), hullMat);
  sideR.position.set(0.78, 0.44, 0);
  // Tapered Viking prow bow & stern
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.4, 4), trimMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.1, 1.0, 0.55);
  bow.position.set(0, 0.52, -2.0);
  const stern = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 0.22), trimMat);
  stern.position.set(0, 0.44, 1.56);
  // Benches
  const seat1 = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.42), trimMat);
  seat1.position.set(0, 0.48, -0.55);
  const seat2 = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.42), trimMat);
  seat2.position.set(0, 0.48, 0.65);
  // Bow lantern
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 6), trimMat);
  post.position.set(0, 0.92, -1.9);
  const lantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.24, 0.18),
    new THREE.MeshStandardMaterial({ color: '#ffd578', emissive: '#ff9d2e', emissiveIntensity: 1.8 })
  );
  lantern.position.set(0, 1.38, -1.9);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 4), brassMat);
  cap.position.set(0, 1.56, -1.9);
  // Resting oars
  const oarMat = new THREE.MeshStandardMaterial({ color: '#9c7246', roughness: 0.8 });
  for (const s of [-1, 1]) {
    const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.9, 6), oarMat);
    oar.position.set(s * 0.92, 0.68, 0.1);
    oar.rotation.x = Math.PI / 2;
    oar.rotation.z = s * 0.18;
    g.add(oar);
  }
  g.add(floor, sideL, sideR, bow, stern, seat1, seat2, post, lantern, cap);
  return g;
}

/**
 * Showstopper Winged Skyship Airboat (Flying Boat)!
 */
export function buildFlyingBoatModel(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const hull = buildBoatModel(tex);
  g.add(hull);

  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a34c', metalness: 0.85, roughness: 0.26 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#454b54', metalness: 0.8, roughness: 0.35 });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#f2e8d0', roughness: 0.82, side: THREE.DoubleSide });
  const aetherMat = new THREE.MeshStandardMaterial({
    color: '#72f0e6',
    emissive: '#1ab8b5',
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  // Twin feathered glider wings
  for (const s of [-1, 1]) {
    const spar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.12), brassMat);
    spar.position.set(s * 2.0, 0.72, -0.2);
    spar.rotation.z = s * 0.08;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.05, 1.25), sailMat);
    wing.position.set(s * 2.05, 0.72, 0.32);
    wing.rotation.z = s * 0.08;
    wing.rotation.x = -0.05;
    g.add(spar, wing);
  }

  // Radiant Aether lift crystal under hull
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), aetherMat);
  crystal.position.set(0, -0.22, 0);
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 12), brassMat);
  cage.position.set(0, -0.22, 0);
  g.add(crystal, cage);

  // Rear brass propeller engine
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.52, 8), ironMat);
  housing.rotation.x = Math.PI / 2;
  housing.position.set(0, 0.95, 1.72);
  const propPivot = new THREE.Group();
  propPivot.position.set(0, 0.95, 2.04);
  propPivot.userData.isPropeller = true;
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.04), brassMat);
    blade.rotation.z = (b / 4) * Math.PI;
    propPivot.add(blade);
  }
  g.add(housing, propPivot);

  // Overhead buoyant striped sky balloon + struts
  const balloon = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 18, 12),
    new THREE.MeshStandardMaterial({ map: tex.balloonStripe, roughness: 0.78 })
  );
  balloon.scale.set(0.95, 0.82, 1.85);
  balloon.position.set(0, 4.15, -0.1);
  const gondolaBelt = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.07, 6, 18), brassMat);
  gondolaBelt.rotation.y = Math.PI / 2;
  gondolaBelt.scale.set(1.6, 0.7, 1.0);
  gondolaBelt.position.set(0, 4.0, -0.1);

  const ropeMat = new THREE.MeshStandardMaterial({ color: '#c4b18e', roughness: 0.9 });
  [[-0.7, -0.95], [0.7, -0.95], [-0.7, 0.95], [0.7, 0.95]].forEach(([rx, rz]) => {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.0, 5), ropeMat);
    rope.position.set(rx * 1.15, 2.05, rz);
    rope.rotation.z = -rx * 0.25;
    g.add(rope);
  });

  // Rudder tail fin
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.95), sailMat);
  fin.position.set(0, 1.55, 1.55);
  g.add(balloon, gondolaBelt, fin);
  return g;
}

/**
 * Floating Sky Island with inverted rocky crag underside, mossy top,
 * glowing Aether crystals, hanging vines, ancient shrine arch, and chest!
 */
export function buildFloatingIslandModel(
  isl: FloatingIslandPlacement,
  tex: ProceduralTextureSet,
  chestOpened: boolean
): THREE.Group {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#9c958a',
    map: tex.stoneAlbedo,
    bumpMap: tex.stoneBump,
    bumpScale: 0.18,
    roughness: 0.93,
  });
  const rockDarkMat = new THREE.MeshStandardMaterial({
    color: '#6b6d70',
    map: tex.stoneAlbedo,
    roughness: 0.96,
  });
  const turfMat = new THREE.MeshStandardMaterial({
    color: '#4e7a34',
    map: tex.terrainAlbedo,
    bumpMap: tex.terrainBump,
    bumpScale: 0.14,
    roughness: 0.97,
    envMapIntensity: 0.08,
  });
  const turfBrightMat = new THREE.MeshStandardMaterial({
    color: '#5c8a3d',
    map: tex.terrainAlbedo,
    roughness: 0.96,
    envMapIntensity: 0.08,
  });
  const aetherMat = new THREE.MeshStandardMaterial({
    color: '#7af7ee',
    emissive: '#1cc7bf',
    emissiveIntensity: 1.65,
    roughness: 0.12,
  });

  // Sculpted natural plateau cap (sharp cliff lip instead of smooth playdough pancake lobes!)
  const coreDeck = new THREE.Mesh(new THREE.CylinderGeometry(isl.radius * 0.94, isl.radius * 0.78, 1.45, 11), turfMat);
  coreDeck.position.y = -0.68;
  g.add(coreDeck);

  // Tapered rocky cliff lip right underneath the turf
  const rimRock = new THREE.Mesh(new THREE.CylinderGeometry(isl.radius * 0.9, isl.radius * 0.68, 1.5, 10), rockMat);
  rimRock.position.y = -1.9;
  g.add(rimRock);

  const rimCount = 9;
  for (let i = 0; i < rimCount; i++) {
    const a = (i / rimCount) * Math.PI * 2 + (isl.seed % 5) * 0.2;
    const rad = isl.radius * (0.74 + (i % 3) * 0.07);
    const turfShelf = new THREE.Mesh(
      new THREE.DodecahedronGeometry(isl.radius * (0.21 + (i % 2) * 0.05), 0),
      i % 2 === 0 ? turfMat : turfBrightMat
    );
    turfShelf.position.set(Math.cos(a) * rad, -0.35 - (i % 2) * 0.14, Math.sin(a) * rad);
    turfShelf.scale.set(1.38, 0.34, 1.2);
    turfShelf.rotation.y = a;
    g.add(turfShelf);
  }
  const topMound = new THREE.Mesh(new THREE.DodecahedronGeometry(isl.radius * 0.5, 1), turfBrightMat);
  topMound.position.set(0, -0.14, -isl.radius * 0.14);
  topMound.scale.set(1.42, 0.2, 1.15);
  g.add(topMound);

  // Tapered craggy inverted underside spire + tiered stone strata
  const under = new THREE.Mesh(new THREE.ConeGeometry(isl.radius * 0.74, isl.height, 9), rockMat);
  under.rotation.x = Math.PI;
  under.position.y = -2.2 - isl.height / 2;
  g.add(under);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (isl.seed % 7);
    const layerY = -1.8 - (i % 3) * 1.45;
    const dist = isl.radius * (0.58 - (i % 3) * 0.1);
    const crag = new THREE.Mesh(
      new THREE.DodecahedronGeometry(isl.radius * (0.28 + (i % 2) * 0.1), 0),
      i % 2 === 0 ? rockMat : rockDarkMat
    );
    crag.position.set(Math.cos(a) * dist, layerY, Math.sin(a) * dist);
    crag.scale.set(0.95, 1.45, 0.9);
    g.add(crag);
  }

  // Radiant levitation Aether crystal cluster beneath tip
  const levCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), aetherMat);
  levCrystal.position.set(0, -isl.height - 1.35, 0);
  const sideC1 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.7, 6), aetherMat);
  sideC1.position.set(0.95, -isl.height * 0.72, 0.4);
  sideC1.rotation.z = 2.6;
  const sideC2 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.5, 6), aetherMat);
  sideC2.position.set(-0.9, -isl.height * 0.68, -0.3);
  sideC2.rotation.z = -2.5;
  g.add(levCrystal, sideC1, sideC2);

  // Cascading sky waterfall pouring off the front lip with soft fading gradient mist!
  const fallTexCanvas = document.createElement('canvas');
  fallTexCanvas.width = 64;
  fallTexCanvas.height = 192;
  const fctx = fallTexCanvas.getContext('2d')!;
  const fg = fctx.createLinearGradient(0, 0, 0, 192);
  fg.addColorStop(0.0, 'rgba(235, 250, 255, 0.92)');
  fg.addColorStop(0.18, 'rgba(158, 232, 255, 0.78)');
  fg.addColorStop(0.72, 'rgba(158, 232, 255, 0.42)');
  fg.addColorStop(1.0, 'rgba(225, 248, 255, 0.0)');
  fctx.fillStyle = fg;
  fctx.fillRect(0, 0, 64, 192);
  fctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let s = 0; s < 5; s++) {
    fctx.fillRect(8 + s * 11, 0, 3, 155 - s * 12);
  }
  const fallTex = new THREE.CanvasTexture(fallTexCanvas);
  const waterMat = new THREE.MeshBasicMaterial({
    map: fallTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fallLen = isl.height + 10.5;
  const waterfall = new THREE.Mesh(new THREE.PlaneGeometry(1.45, fallLen), waterMat);
  waterfall.position.set(0.4, -fallLen / 2 + 0.05, isl.radius * 0.96);
  waterfall.userData.isWaterfall = true;
  const mistTex = createSoftGlowTexture();
  const fallLip = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, color: '#e6f7ff', transparent: true, opacity: 0.78, depthWrite: false }));
  fallLip.position.set(0.4, -0.05, isl.radius * 0.96);
  fallLip.scale.set(2.4, 1.4, 1);
  for (let m = 0; m < 3; m++) {
    const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, color: '#d8f3ff', transparent: true, opacity: 0.42 - m * 0.08, depthWrite: false }));
    mist.position.set(0.4 + (m - 1) * 0.85, -fallLen * 0.82 + (m % 2) * 0.7, isl.radius * 0.98);
    mist.scale.set(3.2 + m * 0.7, 2.2 + m * 0.5, 1);
    g.add(mist);
  }
  g.add(waterfall, fallLip);

  // Hanging leafy vines around rim
  const vineMat = new THREE.MeshStandardMaterial({ color: '#397330', roughness: 0.92 });
  for (let v = 0; v < 10; v++) {
    const a = (v / 10) * Math.PI * 2 + 0.35;
    if (Math.sin(a) > 0.88 && Math.abs(Math.cos(a)) < 0.35) continue; // keep waterfall side clear
    const len = 3.2 + ((v * 17) % 5);
    const vx = Math.cos(a) * (isl.radius * 0.92);
    const vz = Math.sin(a) * (isl.radius * 0.92);
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.04, len, 5), vineMat);
    vine.position.set(vx, -len / 2 - 0.35, vz);
    g.add(vine);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), turfBrightMat);
    leaf.position.set(vx, -len * 0.55 - 0.35, vz);
    g.add(leaf);
  }

  // Two scenic stylized sky trees (lush oak & blossom)
  const skyTree = buildTreeModel('PLAINS', 0.94, 0.9, 'SPRING', tex);
  skyTree.position.set(-isl.radius * 0.44, 0.02, -isl.radius * 0.22);
  g.add(skyTree);
  if (isl.radius > 7.2) {
    const tree2 = buildTreeModel('FOREST', 0.68, 0.35, 'SPRING', tex);
    tree2.position.set(isl.radius * 0.46, 0.0, isl.radius * 0.25);
    g.add(tree2);
  }

  // Surface Aether crystal cluster
  const surfCrystal = buildResourceNodeModel('sky_crystal', 1.15);
  surfCrystal.position.set(isl.radius * 0.42, 0.02, -isl.radius * 0.24);
  g.add(surfCrystal);

  // Ancient sky shrine arch + rare chest
  if (isl.hasShrine) {
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#dee4ea', map: tex.stoneAlbedo, roughness: 0.72 });
    const lP = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.2, 0.75), pillarMat);
    lP.position.set(-1.6, 2.1, -1.6);
    const rP = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.2, 0.75), pillarMat);
    rP.position.set(1.6, 2.1, -1.6);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.72, 0.95), pillarMat);
    lintel.position.set(0, 4.4, -1.6);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), aetherMat);
    orb.position.set(0, 5.25, -1.6);
    g.add(lP, rP, lintel, orb);

    const chest = new THREE.Group();
    chest.position.set(0, 0.05, 1.4);
    chest.userData.isSkyChest = true;
    chest.userData.islandId = isl.id;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.65, 0.72),
      new THREE.MeshStandardMaterial({ color: chestOpened ? '#4f463d' : '#d4a33b', metalness: 0.65, roughness: 0.38 })
    );
    body.position.y = 0.33;
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.14, 0.78),
      new THREE.MeshStandardMaterial({ color: chestOpened ? '#33363b' : '#72f0e6', emissive: chestOpened ? '#000' : '#189e9c', emissiveIntensity: chestOpened ? 0 : 0.7 })
    );
    trim.position.y = 0.62;
    chest.add(body, trim);
    g.add(chest);
  }

  return g;
}

/**
 * Building pieces & stations on a 3m grid.
 */
export const BUILD_GRID = 3.0;
export const WALL_HEIGHT = 2.8;

export function buildBuildingMesh(
  kind: BuildingKind,
  tex: ProceduralTextureSet,
  isOpen = false
): THREE.Group {
  const g = new THREE.Group();
  const isStone = kind.startsWith('stone_');
  const isIron = kind.startsWith('iron_');

  const wallMat = isIron
    ? new THREE.MeshStandardMaterial({ color: '#9ca6b0', roughness: 0.32, metalness: 0.82 })
    : isStone
      ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.stoneAlbedo, bumpMap: tex.stoneBump, bumpScale: 0.09, roughness: 0.88 })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.woodAlbedo, bumpMap: tex.woodBump, bumpScale: 0.07, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#3b291a', roughness: 0.78 });

  if (kind === 'wood_floor' || kind === 'stone_floor') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(BUILD_GRID, 0.22, BUILD_GRID), wallMat);
    slab.position.y = 0.11;
    g.add(slab);
  } else if (kind === 'wood_wall' || kind === 'stone_wall' || kind === 'iron_wall') {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(BUILD_GRID, WALL_HEIGHT, 0.28), wallMat);
    wall.position.y = WALL_HEIGHT / 2;
    g.add(wall);
    if (isIron) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(BUILD_GRID + 0.04, 0.2, 0.36), new THREE.MeshStandardMaterial({ color: '#4c5259', metalness: 0.85, roughness: 0.35 }));
      band.position.y = WALL_HEIGHT * 0.5;
      g.add(band);
    }
  } else if (kind === 'wood_window') {
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(BUILD_GRID, 0.9, 0.28), wallMat);
    bottom.position.y = 0.45;
    const top = new THREE.Mesh(new THREE.BoxGeometry(BUILD_GRID, 0.7, 0.28), wallMat);
    top.position.y = WALL_HEIGHT - 0.35;
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.85, WALL_HEIGHT - 1.6, 0.28), wallMat);
    left.position.set(-1.075, 1.5, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.85, WALL_HEIGHT - 1.6, 0.28), wallMat);
    right.position.set(1.075, 1.5, 0);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.4), trimMat);
    sill.position.set(0, 0.92, 0);
    g.add(bottom, top, left, right, sill);
  } else if (kind === 'wood_door' || kind === 'stone_door' || kind === 'iron_door') {
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.85, WALL_HEIGHT, 0.3), wallMat);
    left.position.set(-1.075, WALL_HEIGHT / 2, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.85, WALL_HEIGHT, 0.3), wallMat);
    right.position.set(1.075, WALL_HEIGHT / 2, 0);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.58, 0.32), wallMat);
    lintel.position.set(0, WALL_HEIGHT - 0.29, 0);
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.62, 0, 0);
    doorPivot.rotation.y = isOpen ? Math.PI * 0.52 : 0;
    doorPivot.userData.isDoorPivot = true;
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.24, WALL_HEIGHT - 0.62, 0.14), isIron ? wallMat : trimMat);
    doorLeaf.position.set(0.62, (WALL_HEIGHT - 0.62) / 2, 0);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshStandardMaterial({ color: '#d4a64a', metalness: 0.85, roughness: 0.25 }));
    handle.position.set(1.05, 1.05, 0.11);
    doorPivot.add(doorLeaf, handle);
    g.add(left, right, lintel, doorPivot);
  } else if (kind === 'wood_roof' || kind === 'stone_roof') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(BUILD_GRID + 0.35, 0.24, BUILD_GRID + 0.35), wallMat);
    slab.position.y = WALL_HEIGHT;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(BUILD_GRID + 0.35, 0.2, 0.32), trimMat);
    ridge.position.y = WALL_HEIGHT + 0.18;
    g.add(slab, ridge);
  } else if (kind === 'crafting_table') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 1.05), new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.woodAlbedo, roughness: 0.72 }));
    top.position.y = 0.92;
    const legGeo = new THREE.BoxGeometry(0.16, 0.88, 0.16);
    [[-0.68, -0.38], [0.68, -0.38], [-0.68, 0.38], [0.68, 0.38]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(legGeo, trimMat);
      leg.position.set(x, 0.44, z);
      g.add(leg);
    });
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.24), new THREE.MeshStandardMaterial({ color: '#5c636b', metalness: 0.75, roughness: 0.35 }));
    anvil.position.set(0.32, 1.06, 0);
    g.add(top, anvil);
  } else if (kind === 'furnace') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.45, 1.35), new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.stoneAlbedo, roughness: 0.9 }));
    base.position.y = 0.72;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.8, 0.68), new THREE.MeshStandardMaterial({ color: '#555b61', roughness: 0.9 }));
    chimney.position.set(0, 1.82, -0.2);
    const fireGlow = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.46, 0.14), new THREE.MeshStandardMaterial({ color: '#ff9630', emissive: '#ff5c10', emissiveIntensity: 1.8 }));
    fireGlow.position.set(0, 0.46, 0.66);
    g.add(base, chimney, fireGlow);
  } else if (kind === 'storage_chest') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 0.78), new THREE.MeshStandardMaterial({ color: '#8f5d32', roughness: 0.78 }));
    box.position.y = 0.36;
    const bandMat = new THREE.MeshStandardMaterial({ color: '#454a52', metalness: 0.75, roughness: 0.35 });
    const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.82), bandMat);
    bandL.position.set(-0.38, 0.36, 0);
    const bandR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.82), bandMat);
    bandR.position.set(0.38, 0.36, 0);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), new THREE.MeshStandardMaterial({ color: '#d8ad4c', metalness: 0.85, roughness: 0.25 }));
    clasp.position.set(0, 0.48, 0.42);
    g.add(box, bandL, bandR, clasp);
  } else if (kind === 'campfire') {
    const rockMat = new THREE.MeshStandardMaterial({ color: '#6b7075', roughness: 0.92 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), rockMat);
      r.position.set(Math.cos(a) * 0.58, 0.12, Math.sin(a) * 0.58);
      g.add(r);
    }
    const logMat = new THREE.MeshStandardMaterial({ color: '#4d2f18', roughness: 0.95 });
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.92, 6), logMat);
    l1.position.y = 0.16;
    l1.rotation.z = Math.PI / 2;
    l1.rotation.y = 0.4;
    const l2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.92, 6), logMat);
    l2.position.y = 0.16;
    l2.rotation.z = Math.PI / 2;
    l2.rotation.y = -0.8;
    const flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.88, 6),
      new THREE.MeshStandardMaterial({ color: '#ff8a24', emissive: '#ff4800', emissiveIntensity: 2.2, roughness: 0.3 })
    );
    flameOuter.position.y = 0.54;
    flameOuter.userData.isFlame = true;
    const flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.58, 6),
      new THREE.MeshStandardMaterial({ color: '#ffe57a', emissive: '#ffae24', emissiveIntensity: 2.8, roughness: 0.2 })
    );
    flameInner.position.y = 0.42;
    flameInner.userData.isFlame = true;
    g.add(l1, l2, flameOuter, flameInner);
  }

  return g;
}

/**
 * Procedural 3D Structures (Watchtowers, Fortresses, Ruins, Camps, Houses).
 */
export function buildStructureModel(
  struct: StructurePlacement,
  tex: ProceduralTextureSet,
  chestOpened: boolean
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: struct.kind === 'monster_keep' ? '#4f545e' : '#d2d5d8',
    map: tex.stoneAlbedo,
    bumpMap: tex.stoneBump,
    bumpScale: 0.1,
    roughness: 0.86,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#c9a985',
    map: tex.woodAlbedo,
    bumpMap: tex.woodBump,
    bumpScale: 0.07,
    roughness: 0.8,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: struct.kind === 'monster_keep' ? '#703d3d' : struct.kind === 'fortress' ? '#63829e' : '#d69772',
    map: tex.roofShingleTex,
    roughness: 0.78,
    envMapIntensity: 0.16,
  });

  if (struct.kind === 'watchtower') {
    const darkBeamMat = new THREE.MeshStandardMaterial({ color: '#3b2618', map: tex.woodAlbedo, roughness: 0.88 });
    const glowMat = new THREE.MeshStandardMaterial({ color: '#ffe08c', emissive: '#ff9d2e', emissiveIntensity: 2.2 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a34c', metalness: 0.82, roughness: 0.28 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.1, 6.6), stoneMat);
    plinth.position.y = 0.35;
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 5.6), stoneMat);
    base.position.y = 1.1;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.5, 9.2, 4.5), stoneMat);
    shaft.position.y = 5.6;
    // Heavy dark timber corner posts & mid-story belt trim
    [[-2.25, -2.25], [2.25, -2.25], [-2.25, 2.25], [2.25, 2.25]].forEach(([bx, bz]) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 9.4, 0.42), darkBeamMat);
      beam.position.set(bx, 5.5, bz);
      g.add(beam);
    });
    const belt = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.38, 4.95), darkBeamMat);
    belt.position.y = 5.4;
    // Warm lit arrow-slit windows on all 4 sides
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rot) => {
      const win = new THREE.Group();
      win.rotation.y = rot;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.24), darkBeamMat);
      frame.position.set(0, 7.2, 2.25);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.98, 0.16), glowMat);
      pane.position.set(0, 7.2, 2.34);
      win.add(frame, pane);
      g.add(win);
    });
    // Stone corbel brackets supporting overhanging watch deck
    for (let cx = -1; cx <= 1; cx++) {
      for (let cz = -1; cz <= 1; cz++) {
        if (Math.abs(cx) + Math.abs(cz) === 0) continue;
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.85, 0.58), darkBeamMat);
        corbel.position.set(cx * 2.25, 9.55, cz * 2.25);
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.85, 0.92), stoneMat);
        merlon.position.set(cx * 2.55, 10.65, cz * 2.55);
        g.add(corbel, merlon);
      }
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.58, 6.2), woodMat);
    deck.position.y = 10.1;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 5.6), darkBeamMat);
    rail.position.y = 11.12;
    for (let i = -1; i <= 1; i += 2) {
      for (let j = -1; j <= 1; j += 2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.5, 0.42), darkBeamMat);
        post.position.set(i * 2.45, 11.55, j * 2.45);
        g.add(post);
      }
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.15, 3.35, 4), roofMat);
    roof.position.y = 14.2;
    roof.rotation.y = Math.PI / 4;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 2.1, 6), brassMat);
    spire.position.y = 16.4;
    const bannerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.65, 8), darkBeamMat);
    bannerPole.rotation.z = Math.PI / 2;
    bannerPole.position.set(2.95, 9.3, 0);
    const poleFinial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), brassMat);
    poleFinial.position.set(3.82, 9.3, 0);
    // Tapered heraldic swallowtail pennant with gold crest diamond
    const penShape = new THREE.Shape();
    penShape.moveTo(-0.56, 1.62);
    penShape.lineTo(0.56, 1.62);
    penShape.lineTo(0.56, -1.35);
    penShape.lineTo(0, -0.68);
    penShape.lineTo(-0.56, -1.35);
    penShape.closePath();
    const bannerGeo = new THREE.ExtrudeGeometry(penShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
    bannerGeo.center();
    const banner = new THREE.Mesh(
      bannerGeo,
      new THREE.MeshStandardMaterial({ color: '#9e2620', roughness: 0.82 })
    );
    banner.position.set(3.22, 7.62, 0);
    const bannerEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), brassMat);
    bannerEmblem.scale.set(0.75, 1.15, 0.25);
    bannerEmblem.position.set(3.22, 7.82, 0.06);
    const bannerEmblemB = bannerEmblem.clone();
    bannerEmblemB.position.z = -0.06;
    const bannerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.16, 0.14), brassMat);
    bannerTrim.position.set(3.22, 9.22, 0);
    g.add(poleFinial, bannerEmblem, bannerEmblemB);
    const brazierGlow = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), glowMat);
    brazierGlow.position.set(0, 11.3, 2.55);
    const archFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.95, 0.45), darkBeamMat);
    archFrame.position.set(0, 2.25, 2.26);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.45, 0.55), new THREE.MeshStandardMaterial({ color: '#1a1d21', roughness: 0.95 }));
    arch.position.set(0, 2.0, 2.28);
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 1.1), stoneMat);
    step.position.set(0, 0.4, 3.55);
    // Warm brass entry lantern sconce beside archway
    const sconceArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.46), brassMat);
    sconceArm.position.set(1.25, 3.1, 2.5);
    const sconceLamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), glowMat);
    sconceLamp.position.set(1.25, 2.9, 2.72);
    g.add(plinth, base, shaft, belt, deck, rail, roof, spire, bannerPole, banner, bannerTrim, brazierGlow, archFrame, arch, step, sconceArm, sconceLamp);
  } else if (struct.kind === 'fortress' || struct.kind === 'monster_keep') {
    const keep = new THREE.Mesh(new THREE.BoxGeometry(9.0, 6.2, 9.0), stoneMat);
    keep.position.y = 3.0;
    [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]].forEach(([tx, tz]) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 9.8, 8), stoneMat);
      tower.position.set(tx, 4.7, tz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.15, 2.9, 8), roofMat);
      cap.position.set(tx, 10.9, tz);
      g.add(tower, cap);
    });
    const gate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 0.6), new THREE.MeshStandardMaterial({ color: '#24272c', metalness: 0.6, roughness: 0.5 }));
    gate.position.set(0, 1.7, 4.5);
    g.add(keep, gate);
  } else if (struct.kind === 'ancient_ruin') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const h = i % 2 === 0 ? 4.8 : 2.9;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, h, 7), stoneMat);
      pillar.position.set(Math.cos(a) * 4.5, h / 2 - 0.1, Math.sin(a) * 4.5);
      g.add(pillar);
    }
    const altar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 1.6), stoneMat);
    altar.position.y = 0.45;
    g.add(altar);
  } else if (struct.kind === 'enemy_camp') {
    const fire = buildBuildingMesh('campfire', tex);
    g.add(fire);
    const tentMat = new THREE.MeshStandardMaterial({ color: '#7d3a2f', roughness: 0.9 });
    for (let t = 0; t < 2; t++) {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.6, 4), tentMat);
      tent.position.set(t === 0 ? -3.8 : 3.6, 1.2, -1.8);
      tent.rotation.y = t === 0 ? 0.4 : -0.5;
      g.add(tent);
    }
  } else {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.4, 5.6), stoneMat);
    floor.position.y = 0.1;
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 0.35), woodMat);
    w1.position.set(0, 1.7, -2.55);
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 5.2), woodMat);
    w2.position.set(-3.0, 1.7, 0);
    const w3 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 5.2), woodMat);
    w3.position.set(3.0, 1.2, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.32, 6.2), roofMat);
    roof.position.set(-0.2, 3.35, 0);
    roof.rotation.z = 0.14;
    g.add(floor, w1, w2, w3, roof);
  }

  const chestGroup = new THREE.Group();
  const cX = Math.cos(struct.rotation) * 1.8;
  const cZ = Math.sin(struct.rotation) * 1.8;
  chestGroup.position.set(cX, 0.05, cZ);
  chestGroup.userData.isStructureChest = true;
  chestGroup.userData.structureId = struct.id;

  const chestBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.65, 0.72),
    new THREE.MeshStandardMaterial({
      color: struct.rarity === 'epic' ? '#d4a33b' : chestOpened ? '#4f463d' : '#9c6632',
      metalness: struct.rarity === 'epic' ? 0.65 : 0.15,
      roughness: 0.45,
    })
  );
  chestBody.position.y = 0.33;
  const chestTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.14, 0.78),
    new THREE.MeshStandardMaterial({
      color: chestOpened ? '#33363b' : '#e0b84c',
      emissive: chestOpened ? '#000000' : '#704f0c',
      emissiveIntensity: chestOpened ? 0 : 0.6,
      metalness: 0.85,
      roughness: 0.25,
    })
  );
  chestTrim.position.y = 0.62;
  chestGroup.add(chestBody, chestTrim);
  g.add(chestGroup);

  g.rotation.y = struct.rotation;
  return g;
}

/**
 * Richly sculpted & textured first-person held tools, weapons, fishing rod, and resource items!
 */
export function buildToolModel(
  def: { id: string; color: string; tier?: string; toolType?: string; category?: string },
  tex: ProceduralTextureSet
): { group: THREE.Group; rotation: [number, number, number] } {
  const g = new THREE.Group();
  const isMetal = def.tier === 'iron' || def.tier === 'relic';
  const isStone = def.tier === 'stone';
  const isRelic = def.tier === 'relic';

  const headMat = new THREE.MeshStandardMaterial({
    color: def.color,
    map: isMetal ? tex.metalAlbedo : isStone ? tex.rockAlbedo : tex.woodAlbedo,
    bumpMap: isMetal ? tex.metalBump : isStone ? tex.rockBump : tex.woodBump,
    bumpScale: isMetal ? 0.05 : isStone ? 0.08 : 0.04,
    roughness: isMetal ? 0.24 : isStone ? 0.82 : 0.72,
    metalness: isMetal ? 0.86 : isStone ? 0.1 : 0.04,
    emissive: isRelic ? '#1ca6a0' : '#000000',
    emissiveIntensity: isRelic ? 0.45 : 0,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: isRelic ? '#9ffcf4' : isMetal ? '#eef4fa' : isStone ? '#c2c7c2' : '#d1b086',
    metalness: isMetal ? 0.94 : 0.15,
    roughness: isMetal ? 0.14 : 0.65,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: '#a37146',
    map: tex.woodAlbedo,
    bumpMap: tex.woodBump,
    bumpScale: 0.04,
    roughness: 0.78,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: '#7a4626',
    map: tex.leatherAlbedo,
    roughness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d6a449',
    map: tex.metalAlbedo,
    metalness: 0.88,
    roughness: 0.26,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: '#c9b38b',
    roughness: 0.92,
  });

  if (def.toolType === 'rod') {
    const poleGeo = createTaperedBranchGeometry(
      [
        new THREE.Vector3(0, -0.22, 0.04),
        new THREE.Vector3(0, 0.15, -0.18),
        new THREE.Vector3(0, 0.56, -0.58),
        new THREE.Vector3(0, 0.92, -1.06),
      ],
      0.03,
      0.009,
      10,
      7
    );
    const pole = new THREE.Mesh(poleGeo, handleMat);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.28, 8), gripMat);
    cork.position.set(0, -0.06, -0.06);
    cork.rotation.x = -0.58;
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.055, 10), brassMat);
    reel.rotation.z = Math.PI / 2;
    reel.position.set(0.045, 0.08, -0.14);
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.065, 8), ropeMat);
    spool.rotation.z = Math.PI / 2;
    spool.position.set(0.045, 0.08, -0.14);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 5, 10), brassMat);
    ring1.position.set(0, 0.56, -0.58);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 5, 10), brassMat);
    ring2.position.set(0, 0.92, -1.06);
    g.add(pole, cork, reel, spool, ring1, ring2);
    return { group: g, rotation: [0.06, -0.14, 0.04] };
  }

  if (def.toolType === 'axe') {
    const shaftGeo = createTaperedBranchGeometry(
      [
        new THREE.Vector3(0.02, -0.28, 0),
        new THREE.Vector3(-0.01, -0.04, 0),
        new THREE.Vector3(0.01, 0.16, 0),
        new THREE.Vector3(-0.015, 0.34, 0),
      ],
      0.032,
      0.028,
      9,
      8
    );
    const shaft = new THREE.Mesh(shaftGeo, handleMat);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.036, 0.2, 8), gripMat);
    grip.position.set(0.0, -0.16, 0);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), brassMat);
    pommel.scale.set(1.0, 0.72, 1.15);
    pommel.position.set(0.02, -0.28, 0);
    // Socket collar + leather lashing
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.088), isMetal ? brassMat : ropeMat);
    collar.position.set(-0.015, 0.27, 0);
    // Swept flared bearded axe blade
    const headBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.072), headMat);
    headBack.position.set(0.055, 0.27, 0);
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.045);
    bladeShape.quadraticCurveTo(-0.1, -0.065, -0.22, -0.13);
    bladeShape.quadraticCurveTo(-0.27, 0.0, -0.2, 0.11);
    bladeShape.quadraticCurveTo(-0.09, 0.055, 0, 0.045);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.048, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 });
    bladeGeo.translate(0, 0, -0.024);
    const blade = new THREE.Mesh(bladeGeo, headMat);
    blade.position.set(-0.02, 0.27, 0);
    // Gleaming sharpened edge bevel
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.014), edgeMat);
    edge.position.set(-0.245, 0.26, 0);
    edge.rotation.z = 0.08;
    g.add(shaft, grip, pommel, collar, headBack, blade, edge);
    return { group: g, rotation: [0.14, -0.34, 0.12] };
  }

  if (def.toolType === 'pickaxe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.68, 8), handleMat);
    shaft.position.set(0, 0.02, 0);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.22, 8), gripMat);
    grip.position.set(0, -0.18, 0);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.095), brassMat);
    collar.position.set(0, 0.3, 0);
    // Double arched forged pick tips
    for (const s of [-1, 1]) {
      const tipGeo = createTaperedBranchGeometry(
        [
          new THREE.Vector3(0, 0.3, 0),
          new THREE.Vector3(s * 0.14, 0.29, 0),
          new THREE.Vector3(s * 0.26, 0.22, 0),
        ],
        0.046,
        0.009,
        6,
        6
      );
      g.add(new THREE.Mesh(tipGeo, s === -1 ? headMat : headMat));
      const glint = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 5), edgeMat);
      glint.position.set(s * 0.275, 0.205, 0);
      glint.rotation.z = s * -2.15;
      g.add(glint);
    }
    g.add(shaft, grip, collar);
    return { group: g, rotation: [0.14, -0.36, 0.12] };
  }

  if (def.toolType === 'shovel') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.68, 8), handleMat);
    shaft.position.set(0, -0.02, 0);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.18, 8), gripMat);
    grip.position.set(0, -0.2, 0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.1, 8), brassMat);
    collar.position.set(0, 0.31, 0);
    const spade = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), headMat);
    spade.scale.set(0.85, 1.15, 0.22);
    spade.position.set(0, 0.42, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 4), edgeMat);
    tip.rotation.y = Math.PI / 4;
    tip.scale.set(1.0, 1.0, 0.22);
    tip.position.set(0, 0.56, 0);
    g.add(shaft, grip, collar, spade, tip);
    return { group: g, rotation: [0.16, -0.26, 0.08] };
  }

  if (def.toolType === 'sword') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.22, 8), gripMat);
    grip.position.set(0, -0.04, 0);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), brassMat);
    pommel.position.set(0, -0.17, 0);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.048, 0.072), brassMat);
    guard.position.set(0, 0.08, 0);
    for (const s of [-1, 1]) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), brassMat);
      finial.position.set(s * 0.14, 0.08, 0);
      g.add(finial);
    }
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.58, 0.026), headMat);
    blade.position.set(0, 0.38, 0);
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.44, 0.032), brassMat);
    fuller.position.set(0, 0.34, 0);
    const edgeL = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.58, 0.012), edgeMat);
    edgeL.position.set(-0.044, 0.38, 0);
    const edgeR = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.58, 0.012), edgeMat);
    edgeR.position.set(0.044, 0.38, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.15, 4), edgeMat);
    tip.rotation.y = Math.PI / 4;
    tip.scale.set(1.0, 1.0, 0.36);
    tip.position.set(0, 0.74, 0);
    g.add(grip, pommel, guard, blade, fuller, edgeL, edgeR, tip);
    return { group: g, rotation: [0.22, -0.24, 0.08] };
  }

  // Sculpted resource/food/material held item!
  if (def.id === 'wood' || def.id === 'stick' || def.id === 'plank') {
    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.095, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: def.color, map: tex.barkAlbedo, bumpMap: tex.barkBump, bumpScale: 0.08, roughness: 0.9 })
    );
    log.rotation.z = Math.PI / 2 - 0.3;
    g.add(log);
  } else if (def.id === 'stone' || def.id === 'coal' || def.id === 'iron_ore') {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14, 1),
      new THREE.MeshStandardMaterial({ color: def.color, map: tex.rockAlbedo, bumpMap: tex.rockBump, bumpScale: 0.12, roughness: 0.92 })
    );
    g.add(rock);
  } else if (def.id === 'iron_ingot' || def.id === 'sky_crystal') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.14), headMat);
    g.add(bar);
  } else if (def.id === 'string' || def.id === 'fiber' || def.id === 'flax' || def.id === 'wool') {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.042, 7, 12), def.id === 'wool' ? new THREE.MeshStandardMaterial({ color: '#f0e9da', map: tex.woolAlbedo, roughness: 0.95 }) : ropeMat);
    g.add(coil);
  } else {
    const item = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 1), headMat);
    g.add(item);
  }
  return { group: g, rotation: [0.2, 0.38, 0] };
}

