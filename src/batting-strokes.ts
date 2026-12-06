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
      pitchTilt: -0.14,
      rollLean: 0.10,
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
        pitchTilt: 0.15,
        rollLean: -0.10,
        timeScale: 2.0,
        startOffset: 0.0,
        label: 'COVER DRIVE',
      };
    }
    return {
      stroke: 'CUT',
      clipName: 'shotCut',
      pitchTilt: -0.08,
      rollLean: 0.18,
      timeScale: 2.2,
      startOffset: 0.0,
      label: 'SQUARE CUT',
    };
  }

  if (outcome === 'CAR_GLASS' || timing === 'LATE' || timing === 'TOO_LATE') {
    return {
      stroke: 'PULL',
      clipName: 'shotCut',
      pitchTilt: -0.09,
      rollLean: -0.12,
      timeScale: 2.1,
      startOffset: 0.0,
      label: 'BACK-FOOT PULL',
    };
  }

  if (outcome === 'DOT' || outcome === 'SINGLE' || outcome === 'MISS') {
    return {
      stroke: 'DEFENSIVE',
      clipName: 'shotDefend',
      pitchTilt: 0.10,
      rollLean: 0.0,
      timeScale: 1.8,
      startOffset: 0.0,
      label: 'FORWARD DEFENSE',
    };
  }

  return {
    stroke: 'DRIVE',
    clipName: 'shotDrive',
    pitchTilt: 0.12,
    rollLean: 0.04,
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
  private targetTorsoRot = new THREE.Euler();
  private currentTorsoRot = new THREE.Euler();
  private activeStroke: StrokeConfig = determineStroke();
  private spineBone: THREE.Object3D | null = null;
  private cachedGroup: THREE.Group | null = null;

  public cacheSpineBone(batterGroup: THREE.Group): void {
    this.cachedGroup = batterGroup;
    this.spineBone = batterGroup.getObjectByName('mixamorigSpine1') || batterGroup.getObjectByName('mixamorigSpine') || null;
  }

  public triggerStroke(outcome?: OutcomeType, timing?: TimingRating): StrokeConfig {
    this.activeStroke = determineStroke(outcome, timing);
    this.targetTorsoRot.set(this.activeStroke.pitchTilt, 0, this.activeStroke.rollLean);
    return this.activeStroke;
  }

  public resetFootwork(): void {
    this.targetTorsoRot.set(0, 0, 0);
  }

  public update(dt: number, batterGroup: THREE.Group): void {
    const lerpRate = 9.0 * dt;

    // Batter feet remain firmly planted on the crease — no root translation/sliding!
    batterGroup.position.x = CONFIG.layout.batter.x;
    batterGroup.position.z = 0;

    // Smooth subtle torso tilt during follow-through
    this.currentTorsoRot.x += (this.targetTorsoRot.x - this.currentTorsoRot.x) * lerpRate;
    this.currentTorsoRot.z += (this.targetTorsoRot.z - this.currentTorsoRot.z) * lerpRate;

    if (this.cachedGroup !== batterGroup) this.cacheSpineBone(batterGroup);
    if (this.spineBone) {
      this.spineBone.rotation.x = this.currentTorsoRot.x;
      this.spineBone.rotation.z = this.currentTorsoRot.z;
    }
  }
}
