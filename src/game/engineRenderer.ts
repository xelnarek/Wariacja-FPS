import * as THREE from 'three/webgpu';
import { float, length, pass, screenUV, sin, dot, fract, smoothstep, time, vec2, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import type BloomNode from 'three/addons/tsl/display/BloomNode.js';
import type { GraphicsQuality } from './types';

export interface RendererBundle {
  renderer: THREE.WebGPURenderer;
  postProcessing: THREE.PostProcessing | null;
  bloomNode: ReturnType<typeof bloom> | null;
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
  if (q === 'medium') return 0.16;
  if (q === 'high') return 0.21;
  return 0.24;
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
  env.background = new THREE.Color(0x130e1c);

  // Studio reflection panels: warm amber/crimson vs cool teal/slate so iron, bronze, wet stone & chitin read clearly
  const panels: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: number }> = [
    { pos: [0, 9, -11], scale: [14, 6, 1], color: 0x6f4b8c },
    { pos: [11, 6, 0], scale: [1, 7, 12], color: 0xa64038 },
    { pos: [-11, 6, 0], scale: [1, 7, 12], color: 0x3b8f82 },
    { pos: [0, 13, 0], scale: [16, 1, 16], color: 0x5c4272 },
    { pos: [0, -7, 0], scale: [18, 1, 18], color: 0x261d2e },
    { pos: [0, 5, 11], scale: [11, 4.5, 1], color: 0xb8763e },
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
  renderer.toneMappingExposure = 1.32;
  renderer.shadowMap.enabled = !isSoftware && quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(w, h);
  const cap = isSoftware
    ? 1
    : quality === 'low'
      ? 1
      : quality === 'medium'
        ? 1.4
        : quality === 'high'
          ? 1.85
          : 2.2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  return renderer;
}

export function attachPostProcessing(
  renderer: THREE.WebGPURenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  quality: GraphicsQuality,
  isSoftware: boolean
): {
  postProcessing: THREE.PostProcessing | null;
  bloomNode: ReturnType<typeof bloom> | null;
  strength: number;
  radius: number;
  threshold: number;
} {
  const strength = bloomStrengthFor(quality);
  const radius = 0.3;
  const threshold = 0.9;
  if (isSoftware || quality === 'low') {
    return { postProcessing: null, bloomNode: null, strength: 0, radius, threshold };
  }
  try {
    const scenePass = pass(scene, camera);
    const sceneColor = scenePass.getTextureNode('output');
    const bNode = bloom(sceneColor, strength, radius, threshold);

    // Subtle gothic edge vignette + ultra-light film grain keeping shadow detail clean
    const centered = screenUV.sub(vec2(0.5, 0.5));
    const dist = length(centered);
    const vignette = float(1.0).sub(smoothstep(float(0.48), float(0.98), dist).mul(0.13));
    const grainSeed = dot(screenUV.add(time.mul(0.037)), vec2(12.9898, 78.233));
    const grain = fract(sin(grainSeed).mul(43758.5453)).sub(0.5).mul(0.008);

    const postProcessing = new THREE.PostProcessing(renderer);
    postProcessing.outputNode = vec4(
      sceneColor.rgb.add(bNode.rgb).mul(vignette).add(grain),
      sceneColor.a
    );
    return { postProcessing, bloomNode: bNode, strength, radius, threshold };
  } catch {
    return { postProcessing: null, bloomNode: null, strength: 0, radius, threshold };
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
