/**
 * batting-strokes.ts - Dynamic stroke variations, subclip synthesis, and authentic footwork.
 */

import * as THREE from 'three';
import { CONFIG } from './config.ts';
import type { OutcomeType, TimingRating } from './types.ts';

export type BattingStroke = 'DRIVE' | 'LOFT' | 'CUT' | 'PULL' | 'DEFENSIVE';

export interface StrokeConfig {
  stroke: BattingStroke;
  clipName: string;
  footworkX: number;
  footworkZ: number;
  pitchTilt: number;
  rollLean: number;
  timeScale: number;
  startOffset: number;
  label: string;
}

export function determineStroke(outcome?: OutcomeType, timing?: TimingRating): StrokeConfig {
  if (outcome === 'SIX') {
    return {
      stroke: 'LOFT',
      clipName: 'shotSix',
      footworkX: 20,
      footworkZ: 5,
      pitchTilt: -0.22,
      rollLean: 0.16,
      timeScale: 2.1,
      startOffset: 0.0,
      label: 'LOFTED MAXIMUM',
    };
  }

  if (outcome === 'FOUR') {
    if (timing === 'GOOD_EARLY' || timing === 'EARLY') {
      return {
        stroke: 'DRIVE',
        clipName: 'shotDrive',
        footworkX: 28,
        footworkZ: 2,
        pitchTilt: 0.24,
        rollLean: -0.15,
        timeScale: 2.0,
        startOffset: 0.0,
        label: 'COVER DRIVE',
      };
    }
    return {
      stroke: 'CUT',
      clipName: 'shotCut',
      footworkX: -16,
      footworkZ: -8,
      pitchTilt: -0.10,
      rollLean: 0.28,
      timeScale: 2.2,
      startOffset: 0.0,
      label: 'SQUARE CUT',
    };
  }

  if (outcome === 'CAR_GLASS' || timing === 'LATE' || timing === 'TOO_LATE') {
    return {
      stroke: 'PULL',
      clipName: 'shotCut',
      footworkX: -14,
      footworkZ: 8,
      pitchTilt: -0.12,
      rollLean: -0.20,
      timeScale: 2.1,
      startOffset: 0.0,
      label: 'BACK-FOOT PULL',
    };
  }

  if (outcome === 'DOT' || outcome === 'SINGLE' || outcome === 'MISS') {
    return {
      stroke: 'DEFENSIVE',
      clipName: 'shotDefend',
      footworkX: 12,
      footworkZ: 0,
      pitchTilt: 0.14,
      rollLean: 0.0,
      timeScale: 1.8,
      startOffset: 0.0,
      label: 'FORWARD DEFENSE',
    };
  }

  return {
    stroke: 'DRIVE',
    clipName: 'shotDrive',
    footworkX: 18,
    footworkZ: 2,
    pitchTilt: 0.16,
    rollLean: 0.06,
    timeScale: CONFIG.swingTimeScale,
    startOffset: 0.0,
    label: 'CLASSIC STROKE',
  };
}

/** Synthesizes distinct batting subclips from the raw 6.93s swing animation */
export function registerCustomBattingClips(
  swingClip: THREE.AnimationClip,
  clipsMap: Map<string, THREE.AnimationClip>
): void {
  // 1. shotDrive: Full flowing front-foot drive (0.75s to 1.70s)
  const driveClip = THREE.AnimationUtils.subclip(swingClip, 'shotDrive', 23, 51, 30);
  clipsMap.set('shotDrive', driveClip);

  // 2. shotSix: High-lift explosive helicopter arc (0.80s to 2.40s)
  const sixClip = THREE.AnimationUtils.subclip(swingClip, 'shotSix', 24, 72, 30);
  clipsMap.set('shotSix', sixClip);

  // 3. shotCut: Sharp horizontal bat slash & late cut (1.00s to 1.85s)
  const cutClip = THREE.AnimationUtils.subclip(swingClip, 'shotCut', 30, 56, 30);
  clipsMap.set('shotCut', cutClip);

  // 4. shotDefend: Compact forward defensive block with abrupt check (0.82s to 1.25s)
  const defendClip = THREE.AnimationUtils.subclip(swingClip, 'shotDefend', 25, 38, 30);
  clipsMap.set('shotDefend', defendClip);
}

export class BattingFootworkController {
  private currentOffsetX = 0;
  private currentOffsetZ = 0;
  private targetOffsetX = 0;
  private targetOffsetZ = 0;
  private targetTorsoRot = new THREE.Euler();
  private currentTorsoRot = new THREE.Euler();
  private activeStroke: StrokeConfig = determineStroke();

  public triggerStroke(outcome?: OutcomeType, timing?: TimingRating): StrokeConfig {
    this.activeStroke = determineStroke(outcome, timing);
    this.targetOffsetX = this.activeStroke.footworkX;
    this.targetOffsetZ = this.activeStroke.footworkZ;
    this.targetTorsoRot.set(this.activeStroke.pitchTilt, 0, this.activeStroke.rollLean);
    return this.activeStroke;
  }

  public resetFootwork(): void {
    this.targetOffsetX = 0;
    this.targetOffsetZ = 0;
    this.targetTorsoRot.set(0, 0, 0);
  }

  public update(dt: number, batterGroup: THREE.Group): void {
    const lerpRate = 9.0 * dt;
    this.currentOffsetX += (this.targetOffsetX - this.currentOffsetX) * lerpRate;
    this.currentOffsetZ += (this.targetOffsetZ - this.currentOffsetZ) * lerpRate;

    // Apply smooth footwork displacement onto root
    const origX = CONFIG.layout.batter.x;
    batterGroup.position.x = origX + this.currentOffsetX;
    batterGroup.position.z = this.currentOffsetZ;

    // Smooth torso lean adjustments
    this.currentTorsoRot.x += (this.targetTorsoRot.x - this.currentTorsoRot.x) * lerpRate;
    this.currentTorsoRot.z += (this.targetTorsoRot.z - this.currentTorsoRot.z) * lerpRate;

    const spine = batterGroup.getObjectByName('mixamorigSpine1') || batterGroup.getObjectByName('mixamorigSpine');
    if (spine) {
      spine.rotation.x = this.currentTorsoRot.x;
      spine.rotation.z = this.currentTorsoRot.z;
    }
  }
}
