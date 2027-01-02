import * as THREE from 'three/webgpu';
import {
  float,
  textureSize,
  vec3,
  clamp,
  length,
  mix,
  pass,
  renderOutput,
  screenUV,
  smoothstep,
  uniform,
  vec2,
  vec4,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { film } from 'three/addons/tsl/display/FilmNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { renderBounds } from './renderBudget';
import type { GraphicsQuality } from './types';

type FloatControl = THREE.UniformNode<'float'>;
type FringeControls = {amount: FloatControl; angle: FloatControl};

export interface PostProcessingHandles {
  releaseTargets?: () => void;
  postProcessing: THREE.RenderPipeline | null;
  bloomNode: ReturnType<typeof bloom> | null;
  rgbShiftNode: FringeControls | null;
  filmIntensityNode: FloatControl | null;
  strength: number;
  radius: number;
  threshold: number;
}

export interface RendererBundle {
  renderer: THREE.WebGPURenderer;
  postProcessing: THREE.RenderPipeline | null;
  bloomNode: ReturnType<typeof bloom> | null;
  rgbShiftNode: FringeControls | null;
  filmIntensityNode: FloatControl | null;
  backendLabel: string;
  isWebGPU: boolean;
  forceWebGL: boolean;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  ready: boolean;
}

export function bloomStrengthFor(q: GraphicsQuality): number {
  if (q === 'low') return 0;
  if (q === 'medium') return 0.14;
  if (q === 'high') return 0.18;
  return 0.22;
}

export function shouldForceWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('forceWebGL');
    if (q === '1' || q === 'true') return true;
    return window.localStorage?.getItem('emberAbyssForceWebGL') === '1';
  } catch {
    return false;
  }
}

export function buildGothicEnvScene(): THREE.Scene {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x14101c);

  // Broad, soft cathedral studio cards so steel/bronze read crisply without harsh stripe glare on pillars
  const panels: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: number }> = [
    { pos: [0, 12, -14], scale: [22, 12, 1], color: 0x4b3863 },
    { pos: [15, 8, 0], scale: [1, 14, 22], color: 0x6e3730 },
    { pos: [-15, 8, 0], scale: [1, 14, 22], color: 0x2e615b },
    { pos: [0, 15, 0], scale: [24, 1, 24], color: 0x4e3b61 },
    { pos: [0, -9, 0], scale: [26, 1, 26], color: 0x1e1824 },
    { pos: [0, 8, 14], scale: [20, 10, 1], color: 0x7c5434 },
  ];

  const geo = new THREE.BoxGeometry(1, 1, 1);
  for (const p of panels) {
    const mat = new THREE.MeshBasicMaterial({ color: p.color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mesh.scale.set(p.scale[0], p.scale[1], p.scale[2]);
    env.add(mesh);
  }
  return env;
}

export function createConfiguredRenderer(
  w: number,
  h: number,
  quality: GraphicsQuality,
  isSoftware: boolean,
  forceWebGL: boolean,
  mobile: boolean,
  scale: number
): THREE.WebGPURenderer {
  const renderer = new THREE.WebGPURenderer({
    // FXAA runs after tone mapping. Avoid a second multisample buffer for the full-screen quad.
    antialias: false,
    powerPreference: 'high-performance',
    forceWebGL,
  });
  Object.assign(renderer.domElement.style, { width: '100%', height: '100%' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = !isSoftware && quality !== 'low';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const { max } = renderBounds(quality, mobile, isSoftware, w, h, window.devicePixelRatio || 1, scale);
  renderer.setDrawingBufferSize(w, h, max);
  return renderer;
}

export function attachPostProcessing(
  renderer: THREE.WebGPURenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  quality: GraphicsQuality,
  isSoftware: boolean,
  mobile: boolean
): PostProcessingHandles {
  const strength = bloomStrengthFor(quality);
  const radius = 0.28;
  const threshold = 1.12;
  if (isSoftware || quality === 'low') {
    return {
      postProcessing: null,
      bloomNode: null,
      rgbShiftNode: null,
      filmIntensityNode: null,
      strength: 0,
      radius,
      threshold,
    };
  }
  try {
    const scenePass = pass(scene, camera);
    const sceneColor = scenePass.getTextureNode('output');

    // Selective-threshold HDR bloom: only true emissives, flames & spells glow cleanly while stone/armor stay sharp
    const bNode = bloom(sceneColor, strength, radius, threshold);
    updateBloomStrength(bNode, quality, mobile);
    // Edge-weighted RGB chromatic aberration keeps the crosshair razor sharp while splitting outer edges
    const shiftNode = {amount: uniform(.00075), angle: uniform(0)};
    const offset = vec2(shiftNode.angle.cos(), shiftNode.angle.sin()).mul(shiftNode.amount);
    const fringe = vec3(sceneColor.sample(screenUV.add(offset)).r, sceneColor.g,
      sceneColor.sample(screenUV.sub(offset)).b);
    const centered = screenUV.sub(vec2(0.5, 0.5));
    const dist = length(centered);
    const caMask = smoothstep(float(0.22), float(0.76), dist);
    const invTex=vec2(1).div(vec2(textureSize(sceneColor)));
    const uv=screenUV;
    const average=sceneColor.sample(uv.add(vec2(invTex.x,0))).rgb
      .add(sceneColor.sample(uv.sub(vec2(invTex.x,0))).rgb)
      .add(sceneColor.sample(uv.add(vec2(0,invTex.y))).rgb)
      .add(sceneColor.sample(uv.sub(vec2(0,invTex.y))).rgb).mul(.25);
    // Recover fine masonry and weapon engraving without ringing around bright hits.
    const delta = sceneColor.rgb.sub(average);
    const edge = smoothstep(float(.04), float(.25), length(delta));
    const fineDetail = clamp(delta,vec3(-.045),vec3(.045)).mul(mix(float(.30),float(.06),edge));
    const aberratedRgb = mix(sceneColor.rgb, fringe, caMask).add(fineDetail);

    // Subtle gothic edge vignette preserving central combat clarity and stone detail
    const vignette = float(1.0).sub(smoothstep(float(0.42), float(0.84), dist).mul(0.22));
    const composited = vec4(aberratedRgb.add(bNode.rgb).mul(vignette), sceneColor.a);

    // Subtle TSL FilmNode grain
    const filmIntensityNode = uniform(0.05);
    const filmed = film(composited, filmIntensityNode);

    const postProcessing = new THREE.RenderPipeline(renderer);
    postProcessing.outputColorTransform = false;
    const outputPass = renderOutput(filmed);
    const filter = fxaa(outputPass);
    postProcessing.outputNode = filter;
    const target = filter.textureNode as THREE.TextureNode & {renderTarget?: THREE.RenderTarget};
    return {
      postProcessing,
      releaseTargets: () => {
        scenePass.dispose();
        target.renderTarget?.dispose();
      },
      bloomNode: bNode,
      rgbShiftNode: shiftNode,
      filmIntensityNode,
      strength,
      radius,
      threshold,
    };
  } catch {
    return {
      postProcessing: null,
      bloomNode: null,
      rgbShiftNode: null,
      filmIntensityNode: null,
      strength: 0,
      radius,
      threshold,
    };
  }
}

export function updateBloomStrength(
  bloomNode: ReturnType<typeof bloom> | null,
  quality: GraphicsQuality,
  mobile: boolean
): number {
  const strength = bloomStrengthFor(quality);
  if (bloomNode) {
    // Limit the blur pyramid separately from the scene and the sight picture.
    bloomNode.setResolutionScale(mobile ? (quality === 'ultra' ? .375 : .25)
      : quality === 'medium' ? .25 : quality === 'high' ? .375 : .5);
    bloomNode.strength.value = strength;
  }
  return strength;
}

export function updatePostProcessingParams(
  bloomNode: ReturnType<typeof bloom> | null,
  rgbShiftNode: FringeControls | null,
  filmIntensityNode: FloatControl | null,
  bloomStrength: number,
  caAmount: number,
  caAngle: number,
  filmIntensity: number,
  dread = 0,
  bell = 0
): void {
  if (bloomNode) {
    bloomNode.strength.value = bloomStrength;
    // Shift only the widest halos. Enemy bolts and the reticle keep their colours.
    bloomNode.bloomTintColors[3].set(1.025 - .16*dread + .12*bell, .975, .93 + .19*dread);
    bloomNode.bloomTintColors[4].set(1.045 - .32*dread + .21*bell, .945 + .04*bell, .89 + .36*dread);
  }
  if (rgbShiftNode) {
    rgbShiftNode.amount.value = caAmount;
    rgbShiftNode.angle.value = caAngle;
  }
  if (filmIntensityNode) {
    filmIntensityNode.value = filmIntensity;
  }
}
