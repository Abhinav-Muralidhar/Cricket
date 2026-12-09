import { describe, it, expect } from 'vitest';
import {
  createBallRng,
  selectDelivery,
  calculateBallSpeed,
  calculateEffectiveSweetSpot,
  type Delivery,
} from '../src/deliveries.ts';
import { CONFIG } from '../src/config.ts';

describe('createBallRng', () => {
  it('produces identical deterministic sequences for the same seed', () => {
    const a = createBallRng(424242);
    const b = createBallRng(424242);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).toEqual(seqB);
    seqA.forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    });
  });

  it('produces different sequences for different seeds', () => {
    const a = createBallRng(1);
    const b = createBallRng(2);
    expect(a()).not.toBe(b());
  });
});

describe('selectDelivery', () => {
  it('always returns NORMAL for the first 4 balls', () => {
    const rng = createBallRng(99);
    for (let ball = 1; ball <= 4; ball++) {
      expect(selectDelivery(ball, 100, [], rng)).toBe('NORMAL');
    }
  });

  it('never allows 3 consecutive identical special deliveries', () => {
    const recent: Delivery[] = ['YORKER', 'YORKER'];
    for (let i = 0; i < 200; i++) {
      const rng = createBallRng(1000 + i);
      const picked = selectDelivery(20, 120, recent, rng);
      expect(picked === 'YORKER').toBe(false);
    }
  });
});

describe('speed and sweet-spot scaling', () => {
  it('clamps calculated ball speed to CONFIG.ball.maxSpeed', () => {
    const rng = () => 1.0;
    const speed = calculateBallSpeed(CONFIG.ball.maxSpeed, 'YORKER', rng);
    expect(speed).toBe(CONFIG.ball.maxSpeed);
  });

  it('shifts sweet spot faster/earlier for yorkers vs full tosses', () => {
    const yorker = calculateEffectiveSweetSpot(CONFIG.delivery.refSpeed, 'YORKER', () => 0.5);
    const fullToss = calculateEffectiveSweetSpot(CONFIG.delivery.refSpeed, 'FULL_TOSS', () => 0.5);
    expect(yorker).toBeLessThan(CONFIG.layout.sweetSpot.x);
    expect(fullToss).toBeGreaterThan(CONFIG.layout.sweetSpot.x);
  });
});
