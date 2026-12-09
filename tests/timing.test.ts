import { describe, it, expect } from 'vitest';
import { computeTimingWindows, evaluateTiming } from '../src/timing.ts';
import { CONFIG } from '../src/config.ts';

describe('computeTimingWindows', () => {
  it('clamps speed scale to minScale for slower deliveries', () => {
    const slow = computeTimingWindows(400, false);
    expect(slow.scale).toBe(CONFIG.timing.minScale);
  });

  it('scales timing windows upward for faster deliveries and touch', () => {
    const refSpeed = CONFIG.delivery.refSpeed;
    const base = computeTimingWindows(refSpeed, false);
    const fast = computeTimingWindows(refSpeed * 1.25, false);
    const touch = computeTimingWindows(refSpeed, true);

    expect(base.scale).toBe(1);
    expect(fast.scale).toBeCloseTo(1.25, 5);
    expect(fast.sixTol).toBeCloseTo(CONFIG.timing.sixTolerance * 1.25, 5);
    expect(touch.scale).toBeCloseTo(CONFIG.timing.touchForgiveness, 5);
    expect(touch.sixTol).toBeCloseTo(CONFIG.timing.sixTolerance * CONFIG.timing.touchForgiveness, 5);
  });

  it('keeps hazard offsets unscaled by delivery speed', () => {
    const fast = computeTimingWindows(960, true);
    expect(fast.carGlassMin).toBe(CONFIG.timing.carGlassMinOffset);
    expect(fast.carGlassMax).toBe(CONFIG.timing.carGlassMaxOffset);
    expect(fast.winMin).toBe(CONFIG.timing.windowMinOffset);
    expect(fast.winMax).toBe(CONFIG.timing.windowMaxOffset);
  });
});

describe('evaluateTiming', () => {
  const refSpeed = CONFIG.delivery.refSpeed;

  it('evaluates scoring outcomes accurately across offsets', () => {
    expect(evaluateTiming(0, refSpeed).outcome).toBe('SIX');
    expect(evaluateTiming(4, refSpeed).runsScored).toBe(6);
    expect(evaluateTiming(15, refSpeed).outcome).toBe('FOUR');
    expect(evaluateTiming(-14, refSpeed).outcome).toBe('FOUR');
    expect(evaluateTiming(30, refSpeed).outcome).toBe('THREE');
    expect(evaluateTiming(45, refSpeed).outcome).toBe('TWO');
    expect(evaluateTiming(60, refSpeed).outcome).toBe('SINGLE');
    expect(evaluateTiming(70, refSpeed).outcome).toBe('DOT');
    expect(evaluateTiming(-56, refSpeed).outcome).toBe('EDGE');
  });

  it('evaluates hazard outcomes and life loss accurately', () => {
    const car = evaluateTiming(-75, refSpeed);
    expect(car.outcome).toBe('CAR_GLASS');
    expect(car.livesLost).toBe(1);

    const news = evaluateTiming(100, refSpeed);
    expect(news.outcome).toBe('NEWSPAPER');
    expect(news.livesLost).toBe(1);

    const ac = evaluateTiming(150, refSpeed);
    expect(ac.outcome).toBe('AC_UNIT');
    expect(ac.livesLost).toBe(1);

    const win = evaluateTiming(200, refSpeed);
    expect(win.outcome).toBe('WINDOW');
    expect(win.livesLost).toBe(1);
  });

  it('returns MISS outside valid hit and hazard windows', () => {
    expect(evaluateTiming(-120, refSpeed).outcome).toBe('MISS');
    expect(evaluateTiming(260, refSpeed).outcome).toBe('MISS');
  });

  it('applies touch forgiveness at boundaries', () => {
    // 9.5px misses SIX on desktop (9px) but succeeds on touch (9 * 1.1 = 9.9px)
    expect(evaluateTiming(9.5, refSpeed, false).outcome).toBe('FOUR');
    expect(evaluateTiming(9.5, refSpeed, true).outcome).toBe('SIX');
  });
});
