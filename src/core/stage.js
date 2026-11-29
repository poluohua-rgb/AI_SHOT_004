import * as THREE from 'three';
import { DEG } from './util.js';
import { hudSet, logoSet } from './hud.js';

export const W = 440;
export const H = 866;

const canvas = document.getElementById('gl');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(30, W / H, 0.5, 400);

const frame = document.getElementById('frame');
const dimEl = document.getElementById('dim');
const alarmEl = document.getElementById('alarm');
let scale = 1;

export function fit() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / 960);
  scale = s;
  frame.style.transform = `translate(${Math.round((window.innerWidth - W * s) / 2)}px, ${Math.round((window.innerHeight - 960 * s) / 2)}px) scale(${s})`;
  const pr = Math.min(Math.max(s * (window.devicePixelRatio || 1), 1), 2.5);
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);
}
window.addEventListener('resize', fit);
fit();

export const frameScale = () => scale;

const _t = new THREE.Vector3();

/**
 * Environment handed to every sequence's update(). All setters are idempotent: call them every frame.
 */
export const env = {
  scene,
  camera,
  renderer,
  /**
   * Orbit-style camera. target: [x, z] (on the ground) or [x, y, z]; dist: distance from target;
   * pitch: degrees above the horizon (90 = straight down); yaw: degrees around Y (0 = camera on +Z side
   * looking toward -Z, so screen-up is -Z and screen-right is +X); fov: vertical FOV in degrees.
   */
  cam({ target, dist = 20, pitch = 55, yaw = 0, fov = 30, roll = 0 }) {
    const tx = target[0];
    const ty = target.length === 3 ? target[1] : 0;
    const tz = target.length === 3 ? target[2] : target[1];
    const cp = Math.cos(pitch * DEG);
    camera.position.set(tx + Math.sin(yaw * DEG) * cp * dist, ty + Math.sin(pitch * DEG) * dist, tz + Math.cos(yaw * DEG) * cp * dist);
    camera.up.set(0, 1, 0);
    camera.lookAt(_t.set(tx, ty, tz));
    if (roll) camera.rotateZ(roll * DEG);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  },
  /** HUD resource pills, top-left. items: [['coin'|'wood'|'meat'|'gold', number], ...] in display order; [] hides. */
  hud(items) {
    hudSet(items);
  },
  /** Top-right 奔奔王国 logo. */
  logo(on) {
    logoSet(on);
  },
  /** Red pulsing danger vignette, a in 0..1. */
  alarm(a) {
    alarmEl.style.opacity = a > 0.003 ? a.toFixed(3) : '0';
  },
  /** Full-screen colour wash (night falling etc.), a in 0..1. */
  dim(a, color = '#0a1230') {
    dimEl.style.opacity = a > 0.003 ? a.toFixed(3) : '0';
    if (a > 0.003) dimEl.style.background = color;
  },
  /** Clear colour behind the world. */
  bg(color) {
    renderer.setClearColor(color, 1);
  },
};

/** Project a world position to stage pixel coordinates (0..440, 0..866). */
export function toScreen(v3) {
  _t.copy(v3).project(camera);
  return [(_t.x * 0.5 + 0.5) * W, (-_t.y * 0.5 + 0.5) * H];
}
