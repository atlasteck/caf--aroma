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

  // Detect WebGL support before attempting to build the scene.
  // A context can exist yet fail to produce a real drawing buffer
  // (software renderers, blocklisted drivers, remote desktops), so we
  // allocate and clear a tiny framebuffer as a real capability probe.
  const hasWebGL = (() => {
    try {
      const test = document.createElement('canvas');
      test.width = 2;
      test.height = 2;
      const gl = (test.getContext('webgl2') ||
        test.getContext('webgl')) as WebGLRenderingContext | null;

      if (!gl) return false;

      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return gl.getError() === gl.NO_ERROR;
    } catch {
      return false;
    }
  })();

  const showFallback = () => {
    canvas.hidden = true;
    if (fallback) fallback.hidden = false;
    stage.classList.add('stage--fallback');
    // The hint only makes sense when there is something to rotate
    stage.querySelector('.stage-hint')?.remove();
  };

  if (!hasWebGL) {
    showFallback();
  } else {
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    const isLowPower =
      (navigator as any).hardwareConcurrency &&
      (navigator as any).hardwareConcurrency <= 4;

    const quality = isMobile ? 'medium' : isLowPower ? 'medium' : 'high';

    try {
      const { destroy } = createScene({ canvas, quality, reducedMotion: prefersReducedMotion });

      // The scene owns the stage now — make sure the fallback stays out of the way
      if (fallback) fallback.hidden = true;
      canvas.hidden = false;

      // Expose cleanup for Astro view transitions
      (window as any).__cafeScene = { destroy };

      document.addEventListener('astro:before-preparation', () => {
        destroy();
      });
    } catch (error) {
      console.error('[café aroma] 3D scene failed to initialise', error);
      showFallback();
    }
  }
}
