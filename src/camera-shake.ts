/**
 * camera-shake.ts - Smooth high-impact camera shake with trauma decay.
 */

interface ShakeState {
  trauma: number;
  maxOffset: number;
  frequency: number;
  decayRate: number;
  lastTime: number;
}

const shake: ShakeState = {
  trauma: 0,
  maxOffset: 14,
  frequency: 38,
  decayRate: 3.2,
  lastTime: performance.now(),
};

/**
 * Triggers a camera shake effect.
 * @param intensity 0 to 1 trauma value
 * @param maxOffset Maximum displacement in screen pixels
 */
export function triggerCameraShake(intensity = 0.8, maxOffset = 14): void {
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  shake.trauma = Math.min(1.0, Math.max(shake.trauma, intensity));
  shake.maxOffset = Math.max(shake.maxOffset, maxOffset);
}

/**
 * Updates shake trauma and calculates current (x, y) offset in screen pixels.
 */
export function updateAndGetCameraShake(): { x: number; y: number } {
  const now = performance.now();
  const dt = Math.min(0.1, (now - shake.lastTime) / 1000);
  shake.lastTime = now;

  if (shake.trauma <= 0.001) {
    shake.trauma = 0;
    return { x: 0, y: 0 };
  }

  // Decay trauma smoothly over time
  shake.trauma = Math.max(0, shake.trauma - dt * shake.decayRate);

  // Quadratic falloff gives a punchy impact feel
  const currentMax = shake.maxOffset * (shake.trauma * shake.trauma);
  const t = now * 0.001 * shake.frequency;

  const x = (Math.sin(t * 1.3) * 0.6 + Math.cos(t * 2.7) * 0.4) * currentMax;
  const y = (Math.cos(t * 1.1) * 0.6 + Math.sin(t * 2.3) * 0.4) * currentMax * 0.85;

  return { x, y };
}
