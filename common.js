import * as THREE from './vendor/three.module.min.js';
export { THREE };
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function stage(canvas, { fov = 35, alpha = false, onResize } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha }); }
  catch (e) { document.documentElement.classList.add('no-webgl'); throw e; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 600);
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    onResize && onResize(w, h);
  };
  addEventListener('resize', size);
  queueMicrotask(size);
  return { renderer, scene, camera };
}
export function loop(fn) {
  let last = performance.now();
  const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt, now / 1000); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
