/* ==========================================================================
   CAFÉ AROMA — Scene bootstrap
   Loads Three.js only in the browser, degrades gracefully without WebGL.
   ========================================================================== */

import { createScene } from '../lib/scene';

const canvas = document.getElementById('cafe-scene') as HTMLCanvasElement | null;
const stage = document.getElementById('cafe-stage');
const fallback = document.getElementById('cafe-fallback');

if (canvas && stage) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Detect WebGL support before attempting to build the scene
  const hasWebGL = (() => {
    try {
      const test = document.createElement('canvas');
      return !!(test.getContext('webgl2') || test.getContext('webgl'));
    } catch {
      return false;
    }
  })();

  if (!hasWebGL) {
    canvas.hidden = true;
    if (fallback) fallback.hidden = false;
    stage.classList.add('stage--fallback');
  } else {
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    const isLowPower =
      (navigator as any).hardwareConcurrency &&
      (navigator as any).hardwareConcurrency <= 4;

    const quality = isMobile ? 'medium' : isLowPower ? 'medium' : 'high';

    try {
      const { destroy } = createScene({ canvas, quality });

      // Expose cleanup for Astro view transitions
      (window as any).__cafeScene = { destroy };

      document.addEventListener('astro:before-preparation', () => {
        destroy();
      });
    } catch (error) {
      console.error('[café aroma] 3D scene failed to initialise', error);
      canvas.hidden = true;
      if (fallback) fallback.hidden = false;
      stage.classList.add('stage--fallback');
    }
  }
}
