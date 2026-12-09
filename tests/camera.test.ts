import { describe, it, expect } from 'vitest';
import { computeCamera } from '../src/camera.ts';
import { CONFIG } from '../src/config.ts';

describe('computeCamera', () => {
  it('flags portrait phones when height exceeds width', () => {
    expect(computeCamera(390, 844, 2).isPortraitPhone).toBe(true);
    expect(computeCamera(844, 390, 2).isPortraitPhone).toBe(false);
  });

  it('guarantees pitch action bounds fit within visible world width on narrow screens', () => {
    const mustShowLeft = Math.max(0, CONFIG.layout.wicket.x - 70);
    const mustShowRight = Math.min(CONFIG.world.width, CONFIG.layout.bowler.x + 90);
    const minRequired = mustShowRight - mustShowLeft;

    const cam = computeCamera(640, 480, 1);
    expect(cam.visibleWorldWidth).toBeGreaterThanOrEqual(minRequired);
    expect(cam.worldLeft).toBeGreaterThanOrEqual(0);
    expect(cam.worldLeft + cam.visibleWorldWidth).toBeLessThanOrEqual(CONFIG.world.width + 1e-6);
  });

  it('clamps worldLeft within [0, world.width - visibleWorldWidth] on wide screens', () => {
    const cam = computeCamera(1600, 800, 1);
    expect(cam.worldLeft).toBeGreaterThanOrEqual(0);
    expect(cam.worldLeft + cam.visibleWorldWidth).toBeLessThanOrEqual(CONFIG.world.width + 1e-6);
  });

  it('anchors visible world to the bottom when horizontally constrained', () => {
    const cam = computeCamera(800, 700, 1);
    expect(cam.worldTop + cam.visibleWorldHeight).toBeCloseTo(CONFIG.world.height, 5);
    expect(cam.worldTop).toBeGreaterThanOrEqual(0);
  });
});
