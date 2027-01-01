import panorama from '../assets/images/tide.webp';
import {createArmorySurfaces,disposeArmorySurfaces,type ArmorySurfaceMaps} from './armoryMaterials';
import * as THREE from 'three/webgpu';
import type { ArenaStyle } from './types';

export interface ProceduralTextures {
  skyline: THREE.Texture;
  armory: ArmorySurfaceMaps;
  basaltMap: THREE.CanvasTexture;
  basaltNormal: THREE.CanvasTexture;
  basaltRough: THREE.CanvasTexture;
  bronzeMap: THREE.CanvasTexture;
  bronzeNormal: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  stoneRough: THREE.CanvasTexture;
  fleshMap: THREE.CanvasTexture;
  fleshNormal: THREE.CanvasTexture;
  chitinMap: THREE.CanvasTexture;
  chitinNormal: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  oozeMap: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  cobbleNormal: THREE.CanvasTexture;
  marbleMap: THREE.CanvasTexture;
  marbleNormal: THREE.CanvasTexture;
  crystalMap: THREE.CanvasTexture;
  crystalNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  emberSprite: THREE.CanvasTexture;
  runeDisc: THREE.CanvasTexture;
  bloodSplatter: THREE.CanvasTexture;
  muzzleStar: THREE.CanvasTexture;
  shockRing: THREE.CanvasTexture;
  smokePuff: THREE.CanvasTexture;
  slashRibbon: THREE.CanvasTexture;
  sparkStreak: THREE.CanvasTexture;
  bloodMist: THREE.CanvasTexture;
  flameWisp: THREE.CanvasTexture;
  sparkHot: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Converts a grayscale heightmap canvas into a Blender-grade tangent-space normal map
 * using a Sobel 3x3 gradient filter with wrapping edges.
 */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.8): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;
  const [out, outCtx] = createCanvas(w);
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return out;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeat = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = Math.max(1, Math.min(16, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function buildArenaPalette(style: ArenaStyle): {
  fogHex: number;
  fogDensity: number;
  skyTop: number;
  skyBottom: number;
  floorTint: number;
  stoneTint: number;
  accentHex: number;
  secondaryHex: number;
  keyLightHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
} {
  switch (style) {
    case 'hub':
      return {
        fogHex: 0x171120,
        fogDensity: 0.0068,
        skyTop: 0x0b0814,
        skyBottom: 0x2c1e36,
        floorTint: 0x807282,
        stoneTint: 0x9b8c98,
        accentHex: 0xc96c2a,
        secondaryHex: 0xa62028,
        keyLightHex: 0xf0c292,
        hemiSkyHex: 0x7a6494,
        hemiGroundHex: 0x2f2336,
      };
    case 'cathedral':
      return {
        fogHex: 0x211c30,
        fogDensity: 0.0074,
        skyTop: 0x0a0712,
        skyBottom: 0x46344d,
        floorTint: 0x786c8a,
        stoneTint: 0x9486a3,
        accentHex: 0xbf2c36,
        secondaryHex: 0xc76a28,
        keyLightHex: 0xebd4b8,
        hemiSkyHex: 0x9a8aae,
        hemiGroundHex: 0x524655,
      };
    case 'corridors':
      return {
        fogHex: 0x151020,
        fogDensity: 0.008,
        skyTop: 0x0a0714,
        skyBottom: 0x2f1e3d,
        floorTint: 0x7a6e88,
        stoneTint: 0x96869e,
        accentHex: 0xc96c2a,
        secondaryHex: 0x9e1f2a,
        keyLightHex: 0xe8bc95,
        hemiSkyHex: 0x775a8f,
        hemiGroundHex: 0x2a1f33,
      };
    case 'port':
      return {
        fogHex: 0x101f22,
        fogDensity: 0.0078,
        skyTop: 0x071214,
        skyBottom: 0x23403e,
        floorTint: 0x67807a,
        stoneTint: 0x7f9993,
        accentHex: 0x3ea690,
        secondaryHex: 0xbf6f30,
        keyLightHex: 0xaadcd0,
        hemiSkyHex: 0x578c82,
        hemiGroundHex: 0x1d2e2e,
      };
    case 'crypt':
      return {
        fogHex: 0x16101b,
        fogDensity: 0.0076,
        skyTop: 0x09060f,
        skyBottom: 0x331d29,
        floorTint: 0x807075,
        stoneTint: 0x9e8c92,
        accentHex: 0xc72c36,
        secondaryHex: 0xc96e2c,
        keyLightHex: 0xe8b58f,
        hemiSkyHex: 0x80566b,
        hemiGroundHex: 0x2f2026,
      };
    case 'city':
      return {
        fogHex: 0x181129,
        fogDensity: 0.0074,
        skyTop: 0x0c081a,
        skyBottom: 0x38214f,
        floorTint: 0x6e6a8c,
        stoneTint: 0x8c86ab,
        accentHex: 0x3eb09a,
        secondaryHex: 0xc22b36,
        keyLightHex: 0xa2ded2,
        hemiSkyHex: 0x705394,
        hemiGroundHex: 0x28203a,
      };
  }
}

export function createProceduralTextures(): ProceduralTextures {
  // Canvas generation is synchronous. The device limit is applied after renderer.init().
  const maxAniso = 1;

  // 1. 1024px Multi-Layer Ancient Mud, Forgotten Cobblestones, Bone Shards & Eclipse Puddles
  const bSize = 1024;
  const [bAlb, bAlbCtx] = createCanvas(bSize);
  const [bHgt, bHgtCtx] = createCanvas(bSize);
  const [bRgh, bRghCtx] = createCanvas(bSize);

  // Muddy slate-obsidian soil base (lifted so cobble & mortar detail stays readable in shadow)
  bAlbCtx.fillStyle = '#242029';
  bAlbCtx.fillRect(0, 0, bSize, bSize);
  bHgtCtx.fillStyle = '#484848';
  bHgtCtx.fillRect(0, 0, bSize, bSize);
  bRghCtx.fillStyle = '#a8a8a8';
  bRghCtx.fillRect(0, 0, bSize, bSize);

  // Organic mud & clay patches
  for (let i = 0; i < 65; i++) {
    const px = hash2d(i, 1, 101) * bSize;
    const py = hash2d(i, 2, 101) * bSize;
    const rad = 36 + hash2d(i, 3, 101) * 110;
    const isMud = hash2d(i, 4, 101) > 0.35;
    const g = bAlbCtx.createRadialGradient(px, py, 4, px, py, rad);
    g.addColorStop(0, isMud ? 'rgba(56, 46, 42, 0.68)' : 'rgba(38, 35, 48, 0.62)');
    g.addColorStop(1, 'rgba(30, 26, 36, 0)');
    bAlbCtx.fillStyle = g;
    bAlbCtx.beginPath();
    bAlbCtx.arc(px, py, rad, 0, Math.PI * 2);
    bAlbCtx.fill();

    const hg = bHgtCtx.createRadialGradient(px, py, 4, px, py, rad);
    hg.addColorStop(0, isMud ? 'rgba(42,42,42,0.7)' : 'rgba(92,92,92,0.5)');
    hg.addColorStop(1, 'rgba(72,72,72,0)');
    bHgtCtx.fillStyle = hg;
    bHgtCtx.beginPath();
    bHgtCtx.arc(px, py, rad, 0, Math.PI * 2);
    bHgtCtx.fill();
  }

  // Broken ancient flagstones / sunken cobblestone slabs with missing gaps filled by mud
  const tiles = 8;
  const tW = bSize / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const r = hash2d(tx, ty, 19);
      const r2 = hash2d(tx, ty, 47);
      // ~22% of flagstones have sunken into mud
      if (r < 0.22) continue;
      const offsetX = ty % 2 === 0 ? 0 : tW * 0.5;
      const drawStone = (ox: number) => {
        const tilt = (r2 - 0.5) * 0.09;
        const jx = (hash2d(tx, ty, 61) - 0.5) * 8;
        const jy = (hash2d(tx, ty, 73) - 0.5) * 8;
        const sx = tx * tW + ox + jx;
        const sy = ty * tW + jy;
        const sw = tW - 10 - r2 * 8;
        const sh = tW - 10 - r * 8;
        const shade = 58 + Math.floor(r * 34);

        for (const ctx of [bAlbCtx, bHgtCtx, bRghCtx]) {
          ctx.save();
          ctx.translate(sx + tW * 0.5, sy + tW * 0.5);
          ctx.rotate(tilt);
          if (ctx === bAlbCtx) {
            const sg = ctx.createLinearGradient(-sw * 0.5, -sh * 0.5, sw * 0.5, sh * 0.5);
            sg.addColorStop(0, `rgb(${shade + 14},${shade + 11},${shade + 18})`);
            sg.addColorStop(0.55, `rgb(${shade},${shade - 2},${shade + 4})`);
            sg.addColorStop(1, `rgb(${Math.max(22, shade - 16)},${Math.max(20, shade - 18)},${Math.max(24, shade - 12)})`);
            ctx.fillStyle = sg;
            ctx.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);
            // Chipped stone edge highlight
            ctx.strokeStyle = 'rgba(182, 170, 158, 0.24)';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(-sw * 0.5 + 2, -sh * 0.5 + 2, sw - 4, sh - 4);
            // Deep mortar & occasional dried blood stain
            ctx.strokeStyle = r2 > 0.87 ? 'rgba(132, 22, 30, 0.72)' : 'rgba(14, 12, 18, 0.86)';
            ctx.lineWidth = 4;
            ctx.strokeRect(-sw * 0.5, -sh * 0.5, sw, sh);
          } else if (ctx === bHgtCtx) {
            const hv = 148 + Math.floor(r * 58);
            ctx.fillStyle = `rgb(${hv},${hv},${hv})`;
            ctx.fillRect(-sw * 0.5 + 2, -sh * 0.5 + 2, sw - 4, sh - 4);
            ctx.strokeStyle = '#181818';
            ctx.lineWidth = 5;
            ctx.strokeRect(-sw * 0.5, -sh * 0.5, sw, sh);
          } else {
            const rv = r > 0.65 ? 96 : 168 + Math.floor(r2 * 52);
            ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
            ctx.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);
          }
          ctx.restore();
        }
      };
      drawStone(offsetX);
      if (offsetX > 0 && tx === tiles - 1) drawStone(offsetX - bSize);
    }
  }

  // Wet mud puddles (dark specular pools in roughness)
  for (let i = 0; i < 16; i++) {
    const px = hash2d(i, 5, 223) * bSize;
    const py = hash2d(i, 6, 223) * bSize;
    const rad = 28 + hash2d(i, 7, 223) * 58;
    const pg = bRghCtx.createRadialGradient(px, py, 3, px, py, rad);
    pg.addColorStop(0, 'rgb(66,66,66)');
    pg.addColorStop(0.65, 'rgb(96,96,96)');
    pg.addColorStop(1, 'rgba(130,130,130,0)');
    bRghCtx.fillStyle = pg;
    bRghCtx.beginPath();
    bRghCtx.arc(px, py, rad, 0, Math.PI * 2);
    bRghCtx.fill();

    bAlbCtx.fillStyle = 'rgba(18, 16, 26, 0.36)';
    bAlbCtx.beginPath();
    bAlbCtx.arc(px, py, rad * 0.82, 0, Math.PI * 2);
    bAlbCtx.fill();

    bHgtCtx.fillStyle = 'rgba(26, 26, 26, 0.55)';
    bHgtCtx.beginPath();
    bHgtCtx.arc(px, py, rad * 0.82, 0, Math.PI * 2);
    bHgtCtx.fill();
  }

  // Crushed pebbles, moss flecks & micro-cracks
  for (let i = 0; i < 9500; i++) {
    const x = hash2d(i, 1, 7) * bSize;
    const y = hash2d(i, 2, 7) * bSize;
    const s = 1 + hash2d(i, 3, 7) * 3.0;
    const kind = hash2d(i, 4, 7);
    bAlbCtx.fillStyle =
      kind > 0.92
        ? 'rgba(56, 86, 62, 0.34)' // damp lichen/moss
        : kind > 0.65
          ? 'rgba(148, 138, 128, 0.22)' // pebble grit
          : 'rgba(14, 12, 18, 0.26)';
    bAlbCtx.fillRect(x, y, s, s);
    bHgtCtx.fillStyle = kind > 0.65 ? 'rgba(230,230,230,0.2)' : 'rgba(18,18,18,0.26)';
    bHgtCtx.fillRect(x, y, s, s);
  }
  const bNrm = heightToNormalCanvas(bHgt, 3.2);

  // 2. 512px Patinated Bronze & Oxidized Iron
  const [brAlb, brAlbCtx] = createCanvas(512);
  const [brHgt, brHgtCtx] = createCanvas(512);
  const brGrad = brAlbCtx.createLinearGradient(0, 0, 512, 512);
  brGrad.addColorStop(0, '#4f3520');
  brGrad.addColorStop(0.35, '#875c32');
  brGrad.addColorStop(0.68, '#aa7b42');
  brGrad.addColorStop(1, '#382619');
  brAlbCtx.fillStyle = brGrad;
  brAlbCtx.fillRect(0, 0, 512, 512);
  brHgtCtx.fillStyle = '#848484';
  brHgtCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const y = (i / 420) * 512;
    const patina = hash2d(i, 1, 99) > 0.72;
    brAlbCtx.fillStyle = patina ? 'rgba(56, 138, 118, 0.36)' : 'rgba(220, 148, 66, 0.14)';
    brAlbCtx.fillRect(0, y, 512, patina ? 3.2 : 1.4);
    brHgtCtx.fillStyle = patina ? 'rgba(42,42,42,0.32)' : 'rgba(195,195,195,0.22)';
    brHgtCtx.fillRect(0, y, 512, 2);
  }
  for (const bandY of [56, 456]) {
    brAlbCtx.fillStyle = 'rgba(12,8,6,0.58)';
    brAlbCtx.fillRect(0, bandY - 12, 512, 24);
    brHgtCtx.fillStyle = '#c8c8c8';
    brHgtCtx.fillRect(0, bandY - 10, 512, 20);
    for (let rx = 24; rx < 512; rx += 48) {
      brAlbCtx.fillStyle = '#996d38';
      brAlbCtx.beginPath();
      brAlbCtx.arc(rx, bandY, 5.5, 0, Math.PI * 2);
      brAlbCtx.fill();
      brHgtCtx.fillStyle = '#ffffff';
      brHgtCtx.beginPath();
      brHgtCtx.arc(rx, bandY, 6, 0, Math.PI * 2);
      brHgtCtx.fill();
    }
  }
  const brNrm = heightToNormalCanvas(brHgt, 2.4);

  // 3. 1024px Weathered Dark Gothic Masonry & Carved Pillars (matte weathered granite without stripe glare)
  const [stAlb, stAlbCtx] = createCanvas(1024);
  const [stHgt, stHgtCtx] = createCanvas(1024);
  const [stRgh, stRghCtx] = createCanvas(1024);
  for(const ctx of [stAlbCtx,stHgtCtx,stRghCtx])ctx.scale(2,2);
  stAlbCtx.fillStyle = '#403746';
  stAlbCtx.fillRect(0, 0, 512, 512);
  stHgtCtx.fillStyle = '#6c6c6c';
  stHgtCtx.fillRect(0, 0, 512, 512);
  stRghCtx.fillStyle = '#e0e0e0';
  stRghCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 10; row++) {
    const y = row * 51.2;
    const shift = row % 2 === 0 ? 0 : 42;
    for (let col = -1; col < 8; col++) {
      const x = col * 84 + shift;
      const v = 83 + Math.floor(hash2d(col + 5, row, 41) * 34);
      const sg = stAlbCtx.createLinearGradient(x, y, x + 78, y + 48);
      sg.addColorStop(0, `rgb(${v + 6},${v + 4},${v + 9})`);
      sg.addColorStop(0.55, `rgb(${v},${v - 1},${v + 4})`);
      sg.addColorStop(1, `rgb(${Math.max(18, v - 8)},${Math.max(16, v - 9)},${Math.max(22, v - 5)})`);
      stAlbCtx.fillStyle = sg;
      stAlbCtx.fillRect(x + 2, y + 2, 80, 47);
      stAlbCtx.strokeStyle = '#2c2732';
      stAlbCtx.lineWidth = 2.6;
      stAlbCtx.strokeRect(x + 1.5, y + 1.5, 81, 48);

      const bv = 128 + Math.floor(hash2d(col + 5, row, 53) * 34);
      stHgtCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      stHgtCtx.fillRect(x + 3, y + 3, 78, 45);
      stHgtCtx.strokeStyle = '#282828';
      stHgtCtx.lineWidth = 3;
      stHgtCtx.strokeRect(x + 1.5, y + 1.5, 81, 48);

      const rv = 204 + Math.floor(hash2d(col + 9, row, 89) * 44);
      stRghCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      stRghCtx.fillRect(x + 2, y + 2, 80, 47);
    }
  }
  for (let i = 0; i < 36; i++) {
    const x = hash2d(i, 9, 61) * 512;
    const w = 4 + hash2d(i, 3, 61) * 14;
    const moss = hash2d(i, 5, 61) > 0.72;
    const grad = stAlbCtx.createLinearGradient(x, 0, x, 512);
    grad.addColorStop(0, moss ? 'rgba(26, 48, 36, 0.5)' : 'rgba(2,1,4,0.58)');
    grad.addColorStop(0.6, moss ? 'rgba(18, 36, 28, 0.25)' : 'rgba(2,1,4,0.2)');
    grad.addColorStop(1, 'rgba(2,1,4,0)');
    stAlbCtx.fillStyle = grad;
    stAlbCtx.fillRect(x, 0, w, 512);
  }
  for (let i = 0; i < 3400; i++) {
    const x = hash2d(i, 1, 88) * 512;
    const y = hash2d(i, 2, 88) * 512;
    const sz = 1 + hash2d(i, 3, 88) * 2.5;
    stHgtCtx.fillStyle = hash2d(i, 4, 88) > 0.5 ? 'rgba(220,220,220,0.18)' : 'rgba(20,20,20,0.26)';
    stHgtCtx.fillRect(x, y, sz, sz);
  }
  // Actual high-frequency pigment, micro-pits and chipped aggregate at the
  // new native resolution, not merely an enlarged old 512px texture.
  for(const ctx of [stAlbCtx,stHgtCtx,stRghCtx])ctx.setTransform(1,0,0,1,0,0);
  for(let i=0;i<14500;i++){
    const x=hash2d(i,11,811)*1024,y=hash2d(i,12,811)*1024;
    const bright=hash2d(i,13,811)>.58,r=.6+hash2d(i,14,811)*2.1;
    stAlbCtx.fillStyle=bright?'rgba(181,170,158,.15)':'rgba(18,16,24,.21)';
    stHgtCtx.fillStyle=bright?'rgba(212,212,212,.18)':'rgba(25,25,25,.22)';
    stRghCtx.fillStyle=bright?'rgba(170,170,170,.1)':'rgba(247,247,247,.16)';
    for(const ctx of [stAlbCtx,stHgtCtx,stRghCtx])ctx.fillRect(x,y,r,r*.75);
  }
  for(let i=0;i<65;i++){
    const x=hash2d(i,7,985)*1024,y=hash2d(i,8,985)*1024;
    const a=hash2d(i,9,985)*Math.PI*2,l=4+hash2d(i,10,985)*25;
    for(const ctx of [stAlbCtx,stHgtCtx]){
      ctx.strokeStyle=ctx===stAlbCtx?'rgba(19,15,20,.25)':'rgba(35,35,35,.29)';
      ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*l*.48,y+Math.sin(a)*l*.48);ctx.lineTo(x+Math.cos(a+.28)*l,y+Math.sin(a+.28)*l);ctx.stroke();
    }
  }
  const stNrm = heightToNormalCanvas(stHgt, 1.75);

  // 4. 512px Necrotic Sinewy Flesh & Scarred Skin (for Horror Enemies)
  const [flAlb, flAlbCtx] = createCanvas(512);
  const [flHgt, flHgtCtx] = createCanvas(512);
  flAlbCtx.fillStyle = '#5c222a';
  flAlbCtx.fillRect(0, 0, 512, 512);
  flHgtCtx.fillStyle = '#787878';
  flHgtCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) {
    const x0 = hash2d(i, 1, 701) * 512;
    const y0 = hash2d(i, 2, 701) * 512;
    const ang = hash2d(i, 3, 701) * Math.PI * 2;
    const len = 36 + hash2d(i, 4, 701) * 95;
    const isVein = hash2d(i, 5, 701) > 0.45;
    flAlbCtx.strokeStyle = isVein ? 'rgba(155, 36, 48, 0.62)' : 'rgba(38, 16, 22, 0.5)';
    flAlbCtx.lineWidth = isVein ? 3.2 : 4.5;
    flHgtCtx.strokeStyle = isVein ? 'rgba(210, 210, 210, 0.45)' : 'rgba(30, 30, 30, 0.45)';
    flHgtCtx.lineWidth = isVein ? 3.5 : 5;
    for (const ctx of [flAlbCtx, flHgtCtx]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(
        x0 + Math.cos(ang + 0.4) * len * 0.5,
        y0 + Math.sin(ang + 0.4) * len * 0.5,
        x0 + Math.cos(ang) * len,
        y0 + Math.sin(ang) * len
      );
      ctx.stroke();
    }
  }
  const flNrm = heightToNormalCanvas(flHgt, 2.8);

  // 5. 512px Wet Eldritch Chitin & Carapace (for Squid, Arachnid, Brute, R'lyeh)
  const [chAlb, chAlbCtx] = createCanvas(512);
  const [chHgt, chHgtCtx] = createCanvas(512);
  chAlbCtx.fillStyle = '#253336';
  chAlbCtx.fillRect(0, 0, 512, 512);
  chHgtCtx.fillStyle = '#707070';
  chHgtCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const py = row * 32;
    const isRidge = row % 2 === 0;
    chAlbCtx.fillStyle = isRidge ? 'rgba(64, 96, 92, 0.58)' : 'rgba(18, 26, 32, 0.5)';
    chAlbCtx.fillRect(0, py, 512, 18);
    chHgtCtx.fillStyle = isRidge ? '#b8b8b8' : '#3a3a3a';
    chHgtCtx.fillRect(0, py, 512, 18);
  }
  for (let i = 0; i < 80; i++) {
    const x = hash2d(i, 1, 808) * 512;
    const y = hash2d(i, 2, 808) * 512;
    const r = 6 + hash2d(i, 3, 808) * 20;
    chAlbCtx.fillStyle = 'rgba(18, 12, 24, 0.48)';
    chAlbCtx.beginPath();
    chAlbCtx.arc(x, y, r, 0, Math.PI * 2);
    chAlbCtx.fill();
    chHgtCtx.fillStyle = 'rgba(35, 35, 35, 0.48)';
    chHgtCtx.beginPath();
    chHgtCtx.arc(x, y, r, 0, Math.PI * 2);
    chHgtCtx.fill();
  }
  const chNrm = heightToNormalCanvas(chHgt, 2.7);

  // 6. Rotting Dock Wood (Port Cienia)
  const [wdCanvas, wdCtx] = createCanvas(512);
  wdCtx.fillStyle = '#332a20';
  wdCtx.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 12; p++) {
    const py = p * (512 / 12);
    const shade = 52 + Math.floor(hash2d(p, 1, 404) * 26);
    wdCtx.fillStyle = `rgb(${shade + 10},${shade + 2},${Math.max(20, shade - 10)})`;
    wdCtx.fillRect(0, py + 3, 512, 37);
    wdCtx.fillStyle = 'rgba(56, 130, 110, 0.16)';
    wdCtx.fillRect(0, py + 22, 512, 14);
    wdCtx.fillStyle = '#120e14';
    wdCtx.fillRect(0, py, 512, 3);
  }

  // 7. Black Ichor / Ooze Texture
  const [ozCanvas, ozCtx] = createCanvas(256);
  ozCtx.fillStyle = '#1a1424';
  ozCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const ox = hash2d(i, 1, 616) * 256;
    const oy = hash2d(i, 2, 616) * 256;
    const rad = 12 + hash2d(i, 3, 616) * 32;
    const og = ozCtx.createRadialGradient(ox, oy, 2, ox, oy, rad);
    og.addColorStop(0, 'rgba(70, 38, 92, 0.58)');
    og.addColorStop(0.6, 'rgba(34, 22, 48, 0.36)');
    og.addColorStop(1, 'rgba(16, 10, 24, 0)');
    ozCtx.fillStyle = og;
    ozCtx.beginPath();
    ozCtx.arc(ox, oy, rad, 0, Math.PI * 2);
    ozCtx.fill();
  }

  // 8. Radial Contact Shadow
  const [csCanvas, csCtx] = createCanvas(128);
  const csGrad = csCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  csGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);

  // 9. Soft Ember Sprite
  const [emCanvas, emCtx] = createCanvas(64);
  const emGrad = emCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  emGrad.addColorStop(0, 'rgba(255, 220, 165, 0.95)');
  emGrad.addColorStop(0.35, 'rgba(212, 108, 32, 0.72)');
  emGrad.addColorStop(1, 'rgba(138, 15, 24, 0)');
  emCtx.fillStyle = emGrad;
  emCtx.fillRect(0, 0, 64, 64);

  // 10. Bloody Eldritch Rune Disc Overlay (subtle dried blood sigils)
  const [rdCanvas, rdCtx] = createCanvas(1024);
  rdCtx.clearRect(0, 0, 1024, 1024);
  const cx = 512;
  const cy = 512;
  const rings = [492, 468, 390, 260, 155];
  rdCtx.strokeStyle = 'rgba(128, 16, 22, 0.56)';
  for (let i = 0; i < rings.length; i++) {
    rdCtx.lineWidth = i === 0 ? 8 : i === 1 ? 3.5 : 4.5;
    rdCtx.beginPath();
    rdCtx.arc(cx, cy, rings[i], 0, Math.PI * 2);
    rdCtx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rdCtx.lineWidth = i % 3 === 0 ? 5 : 2.5;
    rdCtx.strokeStyle = i % 2 === 0 ? 'rgba(122, 12, 20, 0.52)' : 'rgba(120, 82, 40, 0.36)';
    rdCtx.beginPath();
    rdCtx.moveTo(cx + Math.cos(a) * 155, cy + Math.sin(a) * 155);
    rdCtx.lineTo(cx + Math.cos(a) * 468, cy + Math.sin(a) * 468);
    rdCtx.stroke();
  }

  // 11. Arterial Blood Splatter Decal
  const [bsCanvas, bsCtx] = createCanvas(256);
  bsCtx.clearRect(0, 0, 256, 256);
  const bCx = 128;
  const bCy = 128;
  const bsGrad = bsCtx.createRadialGradient(bCx, bCy, 6, bCx, bCy, 68);
  bsGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  bsGrad.addColorStop(0.55, 'rgba(220, 220, 220, 0.88)');
  bsGrad.addColorStop(1, 'rgba(180, 180, 180, 0)');
  bsCtx.fillStyle = bsGrad;
  bsCtx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rad = 28 + hash2d(i, 7, 303) * 36 + (i % 3 === 0 ? 12 : 0);
    const px = bCx + Math.cos(a) * rad;
    const py = bCy + Math.sin(a) * rad;
    if (i === 0) bsCtx.moveTo(px, py);
    else bsCtx.lineTo(px, py);
  }
  bsCtx.closePath();
  bsCtx.fill();
  for (let i = 0; i < 36; i++) {
    const a = hash2d(i, 1, 509) * Math.PI * 2;
    const dist = 36 + hash2d(i, 2, 509) * 84;
    const rx = bCx + Math.cos(a) * dist;
    const ry = bCy + Math.sin(a) * dist;
    const radX = 3 + hash2d(i, 3, 509) * 11;
    const radY = 2 + hash2d(i, 4, 509) * 6;
    bsCtx.save();
    bsCtx.translate(rx, ry);
    bsCtx.rotate(a);
    bsCtx.fillStyle = `rgba(255, 255, 255, ${0.58 + hash2d(i, 5, 509) * 0.42})`;
    bsCtx.beginPath();
    bsCtx.ellipse(0, 0, radX, radY, 0, 0, Math.PI * 2);
    bsCtx.fill();
    bsCtx.restore();
  }

  // 12. Crisp Muzzle Starburst
  const [mfCanvas, mfCtx] = createCanvas(256);
  mfCtx.clearRect(0, 0, 256, 256);
  const mfCore = mfCtx.createRadialGradient(128, 128, 2, 128, 128, 108);
  mfCore.addColorStop(0, 'rgba(255, 232, 180, 0.94)');
  mfCore.addColorStop(0.18, 'rgba(224, 145, 58, 0.76)');
  mfCore.addColorStop(0.5, 'rgba(180, 60, 25, 0.28)');
  mfCore.addColorStop(1, 'rgba(130, 20, 10, 0)');
  mfCtx.fillStyle = mfCore;
  mfCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 112 : 68;
    const wid = i % 2 === 0 ? 12 : 7;
    mfCtx.save();
    mfCtx.translate(128, 128);
    mfCtx.rotate(a);
    const sg = mfCtx.createLinearGradient(0, 0, len, 0);
    sg.addColorStop(0, 'rgba(255,220,160,0.88)');
    sg.addColorStop(0.4, 'rgba(212,122,40,0.48)');
    sg.addColorStop(1, 'rgba(180,40,15,0)');
    mfCtx.fillStyle = sg;
    mfCtx.beginPath();
    mfCtx.moveTo(0, -wid);
    mfCtx.lineTo(len, 0);
    mfCtx.lineTo(0, wid);
    mfCtx.closePath();
    mfCtx.fill();
    mfCtx.restore();
  }

  // 13. Shockwave Ring
  const [srCanvas, srCtx] = createCanvas(256);
  srCtx.clearRect(0, 0, 256, 256);
  const srGrad = srCtx.createRadialGradient(128, 128, 52, 128, 128, 124);
  srGrad.addColorStop(0, 'rgba(255,255,255,0)');
  srGrad.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  srGrad.addColorStop(0.76, 'rgba(255,255,255,0.86)');
  srGrad.addColorStop(0.84, 'rgba(255,255,255,0.92)');
  srGrad.addColorStop(0.92, 'rgba(255,255,255,0.35)');
  srGrad.addColorStop(1, 'rgba(255,255,255,0)');
  srCtx.fillStyle = srGrad;
  srCtx.fillRect(0, 0, 256, 256);

  // 14. Soft Dark Smoke / Gunsmoke Puff
  const [smCanvas, smCtx] = createCanvas(128);
  smCtx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const ox = 64 + Math.cos(a) * (10 + hash2d(i, 1, 911) * 12);
    const oy = 64 + Math.sin(a) * (10 + hash2d(i, 2, 911) * 12);
    const rad = 26 + hash2d(i, 3, 911) * 18;
    const sg = smCtx.createRadialGradient(ox, oy, 2, ox, oy, rad);
    sg.addColorStop(0, 'rgba(180,175,188,0.28)');
    sg.addColorStop(0.55, 'rgba(110,105,120,0.14)');
    sg.addColorStop(1, 'rgba(50,45,60,0)');
    smCtx.fillStyle = sg;
    smCtx.beginPath();
    smCtx.arc(ox, oy, rad, 0, Math.PI * 2);
    smCtx.fill();
  }

  // 15. Crescent Slash Ribbon (Halabarda & executions — sharp outer edge, crimson/steel trail)
  const [slCanvas, slCtx] = createCanvas(256);
  slCtx.clearRect(0, 0, 256, 256);
  slCtx.save();
  slCtx.translate(128, 138);
  for (let pass = 0; pass < 3; pass++) {
    const startA = -Math.PI * 0.88 + pass * 0.06;
    const endA = -Math.PI * 0.12 - pass * 0.04;
    const outerR = 112 - pass * 7;
    const innerR = 72 + pass * 10;
    const grad = slCtx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
    grad.addColorStop(0, 'rgba(130, 12, 22, 0)');
    grad.addColorStop(0.5, pass === 2 ? 'rgba(255, 228, 196, 0.82)' : 'rgba(217, 40, 50, 0.65)');
    grad.addColorStop(0.82, pass === 2 ? 'rgba(255, 244, 225, 0.96)' : 'rgba(235, 96, 52, 0.9)');
    grad.addColorStop(1, 'rgba(255, 210, 160, 0)');
    slCtx.fillStyle = grad;
    slCtx.beginPath();
    slCtx.arc(0, 0, outerR, startA, endA, false);
    slCtx.arc(0, 0, innerR, endA, startA, true);
    slCtx.closePath();
    slCtx.fill();
  }
  slCtx.restore();

  // 16. Soft Ember Spark Streak (no boxy squares/diamonds)
  const [spCanvas, spCtx] = createCanvas(64);
  spCtx.clearRect(0, 0, 64, 64);
  const spGrad = spCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  spGrad.addColorStop(0, 'rgba(255,248,225,1)');
  spGrad.addColorStop(0.32, 'rgba(255,190,102,0.86)');
  spGrad.addColorStop(0.68, 'rgba(217,76,38,0.32)');
  spGrad.addColorStop(1, 'rgba(160,24,12,0)');
  spCtx.save();
  spCtx.translate(32, 32);
  spCtx.scale(0.55, 1.0);
  spCtx.translate(-32, -32);
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 64, 64);
  spCtx.restore();

  const basaltMap = configureTexture(bAlb, true, maxAniso, 5);
  const basaltNormal = configureTexture(bNrm, false, maxAniso, 5);
  const basaltRough = configureTexture(bRgh, false, maxAniso, 5);
  const bronzeMap = configureTexture(brAlb, true, maxAniso, 2);
  const bronzeNormal = configureTexture(brNrm, false, maxAniso, 2);
  const stoneMap = configureTexture(stAlb, true, maxAniso, 2);
  const stoneNormal = configureTexture(stNrm, false, maxAniso, 2);
  const stoneRough = configureTexture(stRgh, false, maxAniso, 2);
  const fleshMap = configureTexture(flAlb, true, maxAniso, 2);
  const fleshNormal = configureTexture(flNrm, false, maxAniso, 2);
  const chitinMap = configureTexture(chAlb, true, maxAniso, 2);
  const chitinNormal = configureTexture(chNrm, false, maxAniso, 2);
  const woodMap = configureTexture(wdCanvas, true, maxAniso, 3);
  const oozeMap = configureTexture(ozCanvas, true, maxAniso, 2);

  // 10b. Moss-cracked courtyard cobble (Obóz / Korytarze)
  const [cbAlb, cbAlbCtx] = createCanvas(512);
  const [cbHgt, cbHgtCtx] = createCanvas(512);
  cbAlbCtx.fillStyle = '#252028';
  cbAlbCtx.fillRect(0, 0, 512, 512);
  cbHgtCtx.fillStyle = '#383838';
  cbHgtCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const r = hash2d(col + 10, row, 701);
      const sx = col * 64 + off + (r - 0.5) * 4;
      const sy = row * 64 + (hash2d(col + 10, row, 709) - 0.5) * 4;
      const sw = 54 + (r - 0.5) * 6;
      const sh = 54;
      const v = 58 + Math.floor(r * 28);
      cbAlbCtx.fillStyle = `rgb(${v + 4}, ${v}, ${v + 8})`;
      cbAlbCtx.fillRect(sx, sy, sw, sh);
      cbAlbCtx.strokeStyle = r > 0.72 ? 'rgba(42, 74, 52, 0.55)' : 'rgba(15, 12, 18, 0.8)';
      cbAlbCtx.lineWidth = 4;
      cbAlbCtx.strokeRect(sx, sy, sw, sh);
      const hv = 135 + Math.floor(r * 75);
      cbHgtCtx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
      cbHgtCtx.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);
    }
  }
  const cbNrm = heightToNormalCanvas(cbHgt, 2.4);
  const cobbleMap = configureTexture(cbAlb, true, maxAniso, 6);
  const cobbleNormal = configureTexture(cbNrm, false, maxAniso, 6);

  // 10c. Cracked Bone-Ivory & Obsidian Ossuary Marble (Krypta)
  const [mbAlb, mbAlbCtx] = createCanvas(512);
  const [mbHgt, mbHgtCtx] = createCanvas(512);
  mbAlbCtx.fillStyle = '#2d242a';
  mbAlbCtx.fillRect(0, 0, 512, 512);
  mbHgtCtx.fillStyle = '#626262';
  mbHgtCtx.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const r = hash2d(tx, ty, 811);
      const v = 64 + Math.floor(r * 28);
      mbAlbCtx.fillStyle = `rgb(${v + 12}, ${v + 6}, ${v})`;
      mbAlbCtx.fillRect(tx * 128 + 3, ty * 128 + 3, 122, 122);
      mbAlbCtx.strokeStyle = 'rgba(148, 114, 72, 0.35)';
      mbAlbCtx.lineWidth = 2;
      mbAlbCtx.strokeRect(tx * 128 + 3, ty * 128 + 3, 122, 122);
      mbHgtCtx.fillStyle = `rgb(${155 + Math.floor(r * 45)}, ${155 + Math.floor(r * 45)}, ${155 + Math.floor(r * 45)})`;
      mbHgtCtx.fillRect(tx * 128 + 4, ty * 128 + 4, 120, 120);
    }
  }
  for (let i = 0; i < 24; i++) {
    const cx = hash2d(i, 1, 823) * 512;
    const cy = hash2d(i, 2, 823) * 512;
    mbAlbCtx.strokeStyle = 'rgba(20, 14, 18, 0.65)';
    mbAlbCtx.lineWidth = 1.6;
    mbAlbCtx.beginPath();
    mbAlbCtx.moveTo(cx, cy);
    mbAlbCtx.lineTo(cx + (hash2d(i, 3, 823) - 0.5) * 85, cy + (hash2d(i, 4, 823) - 0.5) * 85);
    mbAlbCtx.stroke();
  }
  const mbNrm = heightToNormalCanvas(mbHgt, 2.2);
  const marbleMap = configureTexture(mbAlb, true, maxAniso, 5);
  const marbleNormal = configureTexture(mbNrm, false, maxAniso, 5);

  // 10d. Non-Euclidean Basalt & Jade-Vein Geometric Slabs (Miasto Pradawnych)
  const [crAlb, crAlbCtx] = createCanvas(512);
  const [crHgt, crHgtCtx] = createCanvas(512);
  crAlbCtx.fillStyle = '#1b1628';
  crAlbCtx.fillRect(0, 0, 512, 512);
  crHgtCtx.fillStyle = '#505050';
  crHgtCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 36; i++) {
    const cx = hash2d(i, 1, 937) * 512;
    const cy = hash2d(i, 2, 937) * 512;
    const r = 34 + hash2d(i, 3, 937) * 44;
    const shade = 38 + Math.floor(hash2d(i, 4, 937) * 26);
    crAlbCtx.save();
    crAlbCtx.translate(cx, cy);
    crAlbCtx.rotate(hash2d(i, 5, 937) * Math.PI);
    crAlbCtx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 18})`;
    crAlbCtx.beginPath();
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      if (s === 0) crAlbCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else crAlbCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    crAlbCtx.closePath();
    crAlbCtx.fill();
    crAlbCtx.strokeStyle = i % 3 === 0 ? 'rgba(62, 176, 154, 0.42)' : 'rgba(130, 82, 190, 0.28)';
    crAlbCtx.lineWidth = 2;
    crAlbCtx.stroke();
    crAlbCtx.restore();

    crHgtCtx.save();
    crHgtCtx.translate(cx, cy);
    crHgtCtx.rotate(hash2d(i, 5, 937) * Math.PI);
    const hv = 130 + Math.floor(hash2d(i, 4, 937) * 70);
    crHgtCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    crHgtCtx.beginPath();
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      if (s === 0) crHgtCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else crHgtCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    crHgtCtx.closePath();
    crHgtCtx.fill();
    crHgtCtx.restore();
  }
  const crNrm = heightToNormalCanvas(crHgt, 2.6);
  const crystalMap = configureTexture(crAlb, true, maxAniso, 5);
  const crystalNormal = configureTexture(crNrm, false, maxAniso, 5);

  const contactShadow = new THREE.CanvasTexture(csCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  const emberSprite = new THREE.CanvasTexture(emCanvas);
  emberSprite.colorSpace = THREE.SRGBColorSpace;

  const runeDisc = new THREE.CanvasTexture(rdCanvas);
  runeDisc.colorSpace = THREE.SRGBColorSpace;
  runeDisc.anisotropy = Math.max(1, Math.min(8, maxAniso));

  const bloodSplatter = new THREE.CanvasTexture(bsCanvas);
  bloodSplatter.colorSpace = THREE.SRGBColorSpace;
  bloodSplatter.anisotropy = Math.max(1, Math.min(8, maxAniso));

  const muzzleStar = new THREE.CanvasTexture(mfCanvas);
  muzzleStar.colorSpace = THREE.SRGBColorSpace;

  const shockRing = new THREE.CanvasTexture(srCanvas);
  shockRing.colorSpace = THREE.SRGBColorSpace;

  const smokePuff = new THREE.CanvasTexture(smCanvas);
  smokePuff.colorSpace = THREE.SRGBColorSpace;

  const slashRibbon = new THREE.CanvasTexture(slCanvas);
  slashRibbon.colorSpace = THREE.SRGBColorSpace;

  const sparkStreak = new THREE.CanvasTexture(spCanvas);
  sparkStreak.colorSpace = THREE.SRGBColorSpace;

  // 17. Volumetric Arterial Blood Mist (NormalBlending — layered irregular droplets & vapor)
  const [bmCanvas, bmCtx] = createCanvas(128);
  bmCtx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.18;
    const dist = 6 + hash2d(i, 1, 1301) * 20;
    const ox = 64 + Math.cos(a) * dist;
    const oy = 64 + Math.sin(a) * dist;
    const rad = 22 + hash2d(i, 2, 1301) * 22;
    const bg = bmCtx.createRadialGradient(ox, oy, 2, ox, oy, rad);
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    bg.addColorStop(0.5, 'rgba(205, 205, 205, 0.22)');
    bg.addColorStop(1, 'rgba(120, 120, 120, 0)');
    bmCtx.fillStyle = bg;
    bmCtx.beginPath();
    bmCtx.arc(ox, oy, rad, 0, Math.PI * 2);
    bmCtx.fill();
  }
  for (let i = 0; i < 18; i++) {
    const a = hash2d(i, 3, 1307) * Math.PI * 2;
    const dist = 10 + hash2d(i, 4, 1307) * 44;
    const dx = 64 + Math.cos(a) * dist;
    const dy = 64 + Math.sin(a) * dist;
    const r = 1.6 + hash2d(i, 5, 1307) * 3.8;
    bmCtx.fillStyle = `rgba(255, 255, 255, ${0.42 + hash2d(i, 6, 1307) * 0.42})`;
    bmCtx.beginPath();
    bmCtx.arc(dx, dy, r, 0, Math.PI * 2);
    bmCtx.fill();
  }

  // 18. Painterly Flame Wisp (AdditiveBlending — hot incandescent core, glowing tongue, feathered tip)
  const [fwCanvas, fwCtx] = createCanvas(128);
  fwCtx.clearRect(0, 0, 128, 128);
  const fwOuter = fwCtx.createRadialGradient(64, 72, 4, 64, 64, 58);
  fwOuter.addColorStop(0, 'rgba(255, 252, 224, 0.98)');
  fwOuter.addColorStop(0.24, 'rgba(255, 198, 96, 0.88)');
  fwOuter.addColorStop(0.56, 'rgba(232, 86, 28, 0.46)');
  fwOuter.addColorStop(1, 'rgba(130, 16, 8, 0)');
  fwCtx.save();
  fwCtx.translate(64, 68);
  fwCtx.scale(0.84, 1.08);
  fwCtx.fillStyle = fwOuter;
  fwCtx.beginPath();
  fwCtx.arc(0, 0, 56, 0, Math.PI * 2);
  fwCtx.fill();
  fwCtx.restore();
  for (let i = 0; i < 4; i++) {
    const ox = 64 + (hash2d(i, 1, 1409) - 0.5) * 28;
    const oy = 42 + hash2d(i, 2, 1409) * 30;
    const r = 18 + hash2d(i, 3, 1409) * 14;
    const fg = fwCtx.createRadialGradient(ox, oy, 1, ox, oy, r);
    fg.addColorStop(0, 'rgba(255, 238, 180, 0.68)');
    fg.addColorStop(0.5, 'rgba(240, 118, 32, 0.34)');
    fg.addColorStop(1, 'rgba(160, 22, 10, 0)');
    fwCtx.fillStyle = fg;
    fwCtx.beginPath();
    fwCtx.arc(ox, oy, r, 0, Math.PI * 2);
    fwCtx.fill();
  }

  // 19. Hot Velocity-Aligned Spark Needle (for 3D crossed-plane gushing sparks)
  const [shCanvas, shCtx] = createCanvas(64);
  shCtx.clearRect(0, 0, 64, 64);
  const shGlow = shCtx.createLinearGradient(32, 2, 32, 62);
  shGlow.addColorStop(0, 'rgba(255, 248, 225, 0)');
  shGlow.addColorStop(0.28, 'rgba(255, 246, 210, 0.96)');
  shGlow.addColorStop(0.55, 'rgba(255, 198, 92, 0.85)');
  shGlow.addColorStop(0.84, 'rgba(218, 72, 24, 0.34)');
  shGlow.addColorStop(1, 'rgba(120, 16, 8, 0)');
  shCtx.save();
  shCtx.translate(32, 32);
  const shRad = shCtx.createRadialGradient(0, -6, 0.5, 0, 0, 30);
  shRad.addColorStop(0, 'rgba(255, 255, 240, 1)');
  shRad.addColorStop(0.35, 'rgba(255, 224, 140, 0.8)');
  shRad.addColorStop(1, 'rgba(255, 120, 32, 0)');
  shCtx.scale(0.32, 1.0);
  shCtx.fillStyle = shGlow;
  shCtx.beginPath();
  shCtx.arc(0, 0, 31, 0, Math.PI * 2);
  shCtx.fill();
  shCtx.fillStyle = shRad;
  shCtx.beginPath();
  shCtx.arc(0, -4, 24, 0, Math.PI * 2);
  shCtx.fill();
  shCtx.restore();

  const bloodMist = new THREE.CanvasTexture(bmCanvas);
  bloodMist.colorSpace = THREE.SRGBColorSpace;

  const flameWisp = new THREE.CanvasTexture(fwCanvas);
  flameWisp.colorSpace = THREE.SRGBColorSpace;

  const sparkHot = new THREE.CanvasTexture(shCanvas);
  sparkHot.colorSpace = THREE.SRGBColorSpace;

  const armory=createArmorySurfaces();
  const skyline = new THREE.TextureLoader().load(panorama);
  skyline.colorSpace = THREE.SRGBColorSpace;
  skyline.wrapS = THREE.MirroredRepeatWrapping;
  return {
    skyline,
    armory,
    basaltMap,
    basaltNormal,
    basaltRough,
    bronzeMap,
    bronzeNormal,
    stoneMap,
    stoneNormal,
    stoneRough,
    fleshMap,
    fleshNormal,
    chitinMap,
    chitinNormal,
    woodMap,
    oozeMap,
    cobbleMap,
    cobbleNormal,
    marbleMap,
    marbleNormal,
    crystalMap,
    crystalNormal,
    contactShadow,
    emberSprite,
    runeDisc,
    bloodSplatter,
    muzzleStar,
    shockRing,
    smokePuff,
    slashRibbon,
    sparkStreak,
    bloodMist,
    flameWisp,
    sparkHot,
    dispose: () => {
      skyline.dispose();
      disposeArmorySurfaces(armory);
      basaltMap.dispose();
      basaltNormal.dispose();
      basaltRough.dispose();
      bronzeMap.dispose();
      bronzeNormal.dispose();
      stoneMap.dispose();
      stoneNormal.dispose();
      stoneRough.dispose();
      fleshMap.dispose();
      fleshNormal.dispose();
      chitinMap.dispose();
      chitinNormal.dispose();
      woodMap.dispose();
      oozeMap.dispose();
      cobbleMap.dispose();
      cobbleNormal.dispose();
      marbleMap.dispose();
      marbleNormal.dispose();
      crystalMap.dispose();
      crystalNormal.dispose();
      contactShadow.dispose();
      emberSprite.dispose();
      runeDisc.dispose();
      bloodSplatter.dispose();
      muzzleStar.dispose();
      shockRing.dispose();
      smokePuff.dispose();
      slashRibbon.dispose();
      sparkStreak.dispose();
      bloodMist.dispose();
      flameWisp.dispose();
      sparkHot.dispose();
    },
  };
}
