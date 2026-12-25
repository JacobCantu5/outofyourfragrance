import { createBackdrop } from "./backdrop.js";
import { createWarp } from "./warp.js";

// Both 3D scenes are built once and reused, because compiling their shaders takes long enough to be felt.
const once = (make) => { let made; return () => { if (made === undefined) { try { made = make(); } catch { made = null; } } return made; }; };
/** The scene, or null when 3D is not available. */
export const getBackdrop = once(createBackdrop);
export const getWarp = once(createWarp);

const quiet = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 600 }) : setTimeout(r, 60)));
/** Gets everything ready while the visitor is still in the hangar. */
export async function warmUp() {
  for (const get of [getWarp, getBackdrop]) {
    await quiet(); const scene = get(); if (!scene) return;
    scene.setSize(window.innerWidth, window.innerHeight); await quiet(); await scene.warm().catch(() => {});
  }
}
