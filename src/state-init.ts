/**
 * state-init.ts - Initial state creation and character rig builder factories.
 */

import { CONFIG, PALETTE } from './config.ts';
import { Animator } from './animation.ts';
import { BATTER_CLIPS, BOWLER_CLIPS, FIELDER_CLIPS } from './poses.ts';
import type { GameState, CharacterRig, CharacterVariant, RigPart } from './types.ts';
import { getStoredAssist } from './settings.ts';
import { getStoredProfile } from './profile.ts';

export function createRig(
  x: number,
  y: number,
  scale: number,
  variant: CharacterVariant,
  shirtColor: string,
  pantsColor: string,
  extraPart?: { name: string; part: RigPart },
  facing: 'left' | 'right' = 'right'
): CharacterRig {
  const parts: Record<string, RigPart> = {
    torso: { pivotX: 0, pivotY: -66, width: 38, height: 52, angle: 0, color: shirtColor },
    head: { pivotX: 0, pivotY: -130, width: 42, height: 42, angle: 0, color: PALETTE.roadLines },
    frontLeg: { pivotX: 7, pivotY: -62, width: 16, height: 58, angle: 0.05, color: pantsColor },
    backLeg: { pivotX: -5, pivotY: -62, width: 16, height: 58, angle: -0.05, color: pantsColor },
    arms: { pivotX: 10, pivotY: -110, width: 15, height: 44, angle: -0.3, color: shirtColor },
  };
  if (extraPart) parts[extraPart.name] = extraPart.part;
  return { x, y, scale, variant, expression: 'neutral', shirtColor, pantsColor, parts, facing };
}

export function createBatterRig(x: number, y: number): CharacterRig {
  return createRig(x, y, 1.0, 'batter', PALETTE.cream, '#2563EB', {
    name: 'bat',
    part: { pivotX: 20, pivotY: -80, width: 16, height: 75, angle: -0.45, color: PALETTE.wicketWood },
  }, 'right');
}

export function createBowlerRig(x: number, y: number): CharacterRig {
  return createRig(x, y, 1.0, 'bowler', PALETTE.buildingA, PALETTE.asphalt, {
    name: 'bowlingArm',
    part: { pivotX: -12, pivotY: -110, width: 15, height: 46, angle: 0.08, color: PALETTE.buildingA },
  }, 'left');
}

export function initLegacy2DRigs(state: GameState): void {
  if (state.batterRig) return;
  const l = CONFIG.layout;
  const f1Anim = new Animator(FIELDER_CLIPS.idle); f1Anim.currentTime = 0.0;
  const f2Anim = new Animator(FIELDER_CLIPS.idle); f2Anim.currentTime = 0.35;
  const f3Anim = new Animator(FIELDER_CLIPS.idle); f3Anim.currentTime = 0.70;
  state.batterRig = createBatterRig(l.batter.x, l.batter.y);
  state.bowlerRig = createBowlerRig(l.bowler.x, l.bowler.y);
  state.fielder1Rig = createRig(l.fielder1.x, l.fielder1.y, 0.85, 'gully', PALETTE.buildingB, PALETTE.asphalt, undefined, 'left');
  state.fielder2Rig = createRig(l.fielder2.x, l.fielder2.y, 0.85, 'gully', PALETTE.mint, PALETTE.asphalt, undefined, 'left');
  state.fielder3Rig = createRig(l.fielder3.x, l.fielder3.y, 0.85, 'gully', '#F97316', PALETTE.asphalt, undefined, 'left');
  state.batterAnimator = new Animator(BATTER_CLIPS.idle);
  state.bowlerAnimator = new Animator(BOWLER_CLIPS.idle);
  state.fielder1Animator = f1Anim;
  state.fielder2Animator = f2Anim;
  state.fielder3Animator = f3Anim;
}

export function createInitialState(): GameState {
  const l = CONFIG.layout;
  const state: GameState = {
    state: 'TITLE',
    score: 0,
    fours: 0,
    sixes: 0,
    lives: CONFIG.gameplay.initialLives,
    ballCount: 0,
    currentBallSpeed: CONFIG.ball.baseSpeed,
    effectiveSweetSpotX: l.sweetSpot.x,
    currentDeliveryType: 'NORMAL',
    recentDeliveries: [],
    gameSeed: Math.floor(Math.random() * 1000000),
    settingsOpen: false,
    profileOpen: false,
    batterProfile: getStoredProfile(),
    guideActive: false,
    assistEnabled: getStoredAssist(),
    ball: {
      x: l.bowler.x + CONFIG.ball.releaseOffsetX,
      y: l.bowler.y + CONFIG.ball.releaseOffsetY,
      vx: -CONFIG.ball.baseSpeed,
      vy: 0,
      radius: CONFIG.ball.radius,
      active: false,
      bounced: false,
      arcProgress: 0,
      trail: [],
    },
    lastResult: null,
    previewClipName: null,
    isBallReleased: false,
    bowlerPhase: 'RUN_UP',
    bowlerTimer: 0,
    squashX: 1.0,
    squashY: 1.0,
    swingProgress: 0,
    isSwinging: false,
    hasSwungThisBall: false,
    resultTimer: 0,
    debugMode: false,
    selectedHitTarget: 'window',
    isPortrait: false,
    isWaitingForBall: false,
  };
  if (!CONFIG.use3DCharacters) initLegacy2DRigs(state);
  return state;
}

export function resetLegacy2D(state: GameState): void {
  if (CONFIG.use3DCharacters || !state.bowlerRig || !state.batterRig) return;
  state.bowlerRig.x = CONFIG.layout.bowler.x + 25;
  state.batterRig.expression = 'neutral'; state.bowlerRig.expression = 'neutral';
  [state.fielder1Rig, state.fielder2Rig, state.fielder3Rig].forEach((r) => { if (r) r.expression = 'neutral'; });
  state.bowlerAnimator?.play(BOWLER_CLIPS.runUp, true); state.batterAnimator?.play(BATTER_CLIPS.idle);
  [state.fielder1Animator, state.fielder2Animator, state.fielder3Animator].forEach((a) => a?.play(FIELDER_CLIPS.idle));
}

export function applyHitToLegacy2D(state: GameState, outcome: string): void {
  if (CONFIG.use3DCharacters || !state.batterRig) return;
  const isSad = outcome === 'SIX' || outcome === 'FOUR' || outcome === 'THREE' || outcome === 'TWO' || outcome === 'EDGE';
  state.batterRig.expression = isSad ? 'smile' : (outcome === 'SINGLE' || outcome === 'DOT') ? 'neutral' : 'shout';
  const fClip = isSad ? FIELDER_CLIPS.handsOnHead : (outcome === 'SINGLE' || outcome === 'DOT') ? FIELDER_CLIPS.run : FIELDER_CLIPS.idle;
  [state.fielder1Rig, state.fielder2Rig, state.fielder3Rig].forEach((r) => { if (r) r.expression = isSad ? 'sad' : 'neutral'; });
  [state.fielder1Animator, state.fielder2Animator, state.fielder3Animator].forEach((a) => a?.play(fClip, true));
}

export function stepLegacy2D(state: GameState, delta: number): void {
  if (CONFIG.use3DCharacters || !state.batterRig) return;
  const rigs = [state.batterRig, state.bowlerRig, state.fielder1Rig, state.fielder2Rig, state.fielder3Rig];
  [state.batterAnimator, state.bowlerAnimator, state.fielder1Animator, state.fielder2Animator, state.fielder3Animator].forEach((a, i) => {
    if (a && rigs[i]) { a.update(delta); a.applyToRig(rigs[i]!); }
  });
  if (state.batterAnimator?.clip?.name === 'swing' && state.batterAnimator.isFinished && !state.previewClipName) {
    state.batterAnimator.play(BATTER_CLIPS.followThrough);
  }
}
