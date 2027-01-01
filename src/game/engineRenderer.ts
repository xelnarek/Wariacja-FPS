import * as THREE from 'three/webgpu';
import {
  float,
  length,
  mix,
  pass,
  screenUV,
  smoothstep,
  uniform,
  vec2,
  vec4,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import type BloomNode from 'three/addons/tsl/display/BloomNode.js';
import { rgbShift } from 'three/addons/tsl/display/RGBShiftNode.js';
import type RGBShiftNode from 'three/addons/tsl/display/RGBShiftNode.js';
import { film } from 'three/addons/tsl/display/FilmNode.js';
import type { GraphicsQuality } from './types';

export interface PostProcessingHandles {
  postProcessing: THREE.PostProcessing | null;
  bloomNode: ReturnType<typeof bloom> | null;
  rgbShiftNode: ReturnType<typeof rgbShift> | null;
  filmIntensityNode: ReturnType<typeof uniform<number>> | null;
  strength: number;
  radius: number;
  threshold: number;
}

export interface RendererBundle {
  renderer: THREE.WebGPURenderer;
  postProcessing: THREE.PostProcessing | null;
  bloomNode: ReturnType<typeof bloom> | null;
  rgbShiftNode: ReturnType<typeof rgbShift> | null;
  filmIntensityNode: ReturnType<typeof uniform<number>> | null;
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
  if (q === 'medium') return 0.2;
  if (q === 'high') return 0.28;
  return 0.34;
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
  env.background = new THREE.Color(0x16121f);

  // Studio reflection panels: warm eclipse amber/crimson vs cool slate/teal so iron, bronze, wet stone & chitin read clearly at exposure 1.04
  const panels: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: number }> = [
    { pos: [0, 9, -11], scale: [14, 6, 1], color: 0x7b5699 },
    { pos: [11, 6, 0], scale: [1, 7, 12], color: 0xb85240 },
    { pos: [-11, 6, 0], scale: [1, 7, 12], color: 0x459c8f },
    { pos: [0, 13, 0], scale: [16, 1, 16], color: 0x6b4d82 },
    { pos: [0, -7, 0], scale: [18, 1, 18], color: 0x2c2234 },
    { pos: [0, 5, 11], scale: [11, 4.5, 1], color: 0xd08948 },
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
  forceWebGL: boolean
): THREE.WebGPURenderer {
  const renderer = new THREE.WebGPURenderer({
    antialias: !isSoftware && quality !== 'low',
    powerPreference: 'high-performance',
    forceWebGL,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = !isSoftware && quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(w, h, false);
  const cap = isSoftware
    ? 1
    : quality === 'low'
      ? 1
      : quality === 'medium'
        ? 1.35
        : quality === 'high'
          ? 1.75
          : 2.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  return renderer;
}

export function attachPostProcessing(
  renderer: THREE.WebGPURenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  quality: GraphicsQuality,
  isSoftware: boolean
): PostProcessingHandles {
  const strength = bloomStrengthFor(quality);
  const radius = 0.4;
  const threshold = 0.82;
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

    // Bloom halo for molten embers, fire wisps, braziers, projectiles & arcane glints
    const bNode = bloom(sceneColor, strength, radius, threshold);

    // Edge-weighted RGB chromatic aberration keeps the crosshair razor sharp while splitting outer edges
    const shiftNode = rgbShift(sceneColor, 0.0009, 0.0);
    const centered = screenUV.sub(vec2(0.5, 0.5));
    const dist = length(centered);
    const caMask = smoothstep(float(0.16), float(0.72), dist);
    const aberratedRgb = mix(sceneColor.rgb, shiftNode.rgb, caMask);

    // Subtle gothic edge vignette preserving central combat clarity and stone detail
    const vignette = float(1.0).sub(smoothstep(float(0.38), float(0.8), dist).mul(0.24));
    const composited = vec4(aberratedRgb.add(bNode.rgb).mul(vignette), sceneColor.a);

    // Real Three.js TSL FilmNode grain (kept subtle because FilmNode brightens additively)
    const filmIntensityNode = uniform(0.07);
    const filmed = film(composited, filmIntensityNode);

    const postProcessing = new THREE.PostProcessing(renderer);
    postProcessing.outputNode = filmed;
    return {
      postProcessing,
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
  quality: GraphicsQuality
): number {
  const strength = bloomStrengthFor(quality);
  if (bloomNode) {
    (bloomNode as unknown as BloomNode).strength.value = strength;
  }
  return strength;
}

export function updatePostProcessingParams(
  bloomNode: ReturnType<typeof bloom> | null,
  rgbShiftNode: ReturnType<typeof rgbShift> | null,
  filmIntensityNode: ReturnType<typeof uniform<number>> | null,
  bloomStrength: number,
  caAmount: number,
  caAngle: number,
  filmIntensity: number
): void {
  if (bloomNode) {
    (bloomNode as unknown as BloomNode).strength.value = bloomStrength;
  }
  if (rgbShiftNode) {
    const shift = rgbShiftNode as unknown as RGBShiftNode;
    shift.amount.value = caAmount;
    shift.angle.value = caAngle;
  }
  if (filmIntensityNode) {
    filmIntensityNode.value = filmIntensity;
  }
}
