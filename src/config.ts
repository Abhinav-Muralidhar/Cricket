/**
 * config.ts - Game tuning constants, extended Indian street palette, and 1600x800 world layout.
 */

export const PALETTE = {
  skyBottom: '#FFB26B',
  asphalt: '#3B3F4A',
  roadLines: '#E8DCC0',
  shadow: 'rgba(0, 0, 0, 0.22)',
  buildingA: '#F2C14E',
  buildingB: '#4A7FB5',
  mint: '#8FC1A9',
  ball: '#D62828',
  wicketWood: '#8B5E3C',
  outlines: '#1E1E24',
  cream: '#F5E9CF',
} as const;

export type Palette = typeof PALETTE;

export interface TimingWindowConfig {
  sixTolerance: number;
  fourEarlyTolerance: number;
  fourLateTolerance: number;
  threeEarlyTolerance: number;
  threeLateTolerance: number;
  twoEarlyTolerance: number;
  twoLateTolerance: number;
  singleEarlyTolerance: number;
  singleLateTolerance: number;
  dotEarlyTolerance: number;
  dotLateTolerance: number;
  edgeLateMinOffset: number;
  edgeLateMaxOffset: number;
  carGlassMinOffset: number;
  carGlassMaxOffset: number;
  newspaperMinOffset: number;
  newspaperMaxOffset: number;
  acUnitMinOffset: number;
  acUnitMaxOffset: number;
  windowMinOffset: number;
  windowMaxOffset: number;
  wicketOffset: number;
  minScale: number;
  touchForgiveness: number;
}

export interface DeliveryConfig {
  speedJitter: number;
  speedShiftPx: number;
  positionJitterPx: number;
  refSpeed: number;
  yorkerBounceX: number;
  assistShowMarker: boolean;
  specialMaxChance: number;
}

export interface GameConfig {
  world: { width: number; height: number; minVisibleWidth: number; maxVisibleWidth: number; actionCenterX: number };
  bg: { src: string; scale: number; offsetY: number };
  street: { groundY: number };
  layout: {
    window: { x: number; y: number; width: number; height: number };
    acUnit: { x: number; y: number; width: number; height: number };
    newspaper: { x: number; y: number; width: number; height: number };
    car: { x: number; y: number; width: number; height: number };
    scooter: { x: number; y: number; width: number; height: number };
    wicket: { x: number; y: number; width: number; height: number };
    batter: { x: number; y: number };
    bowler: { x: number; y: number };
    fielder1: { x: number; y: number };
    fielder2: { x: number; y: number };
    fielder3: { x: number; y: number };
    sweetSpot: { x: number; y: number };
  };
  ball: {
    radius: number;
    baseSpeed: number;
    speedIncrementPerBall: number;
    maxSpeed: number;
    releaseOffsetX: number;
    releaseOffsetY: number;
    bounceX: number;
    bounceY: number;
  };
  timing: TimingWindowConfig;
  delivery: DeliveryConfig;
  gameplay: {
    initialLives: number;
    swingDurationSec: number;
    resultPauseDurationSec: number;
    hitFlightDurationSec: number;
  };
  use3DCharacters: boolean;
  outline3D: boolean;
  pitchReleaseTime: number;
  swingStartOffset: number;
  swingTimeScale: number;
  batOffset: { x: number; y: number; z: number };
  batRotation: { x: number; y: number; z: number };
  batScale: { x: number; y: number; z: number };
  characters3D: Record<string, { yaw: number; scale: number; isLeftHanded?: boolean }>;
  colors3D: { batter: string; bowler: string; fielder1: string; fielder2: string; fielder3: string };
  colors: { bg: string; road: string; roadMarking: string; wicket: string; ball: string; textPrimary: string; textSecondary: string };
}

export type DeepReadonly<T> = { readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K] };
export const CONFIG: DeepReadonly<GameConfig> = {
  world: { width: 1600, height: 800, minVisibleWidth: 1080, maxVisibleWidth: 1600, actionCenterX: 800 },
  bg: { src: '/bg.jpg', scale: 1.0, offsetY: -70 },
  street: { groundY: 660 },
  layout: {
    window: { x: 1070, y: 110, width: 100, height: 110 },
    acUnit: { x: 1045, y: 285, width: 58, height: 46 },
    newspaper: { x: 630, y: 275, width: 55, height: 50 },
    car: { x: 1380, y: 580, width: 165, height: 50 },
    scooter: { x: 10, y: 580, width: 140, height: 110 },
    wicket: { x: 280, y: 690, width: 28, height: 90 },
    batter: { x: 410, y: 690 },
    bowler: { x: 1280, y: 690 },
    fielder1: { x: 680, y: 735 },
    fielder2: { x: 860, y: 665 },
    fielder3: { x: 1260, y: 710 },
    sweetSpot: { x: 410, y: 606 },
  },
  ball: {
    radius: 7,
    baseSpeed: 640,
    speedIncrementPerBall: 30,
    maxSpeed: 1050,
    releaseOffsetX: -20,
    releaseOffsetY: -120,
    bounceX: 750,
    bounceY: 690,
  },
  timing: {
    sixTolerance: 9,
    fourEarlyTolerance: 24,
    fourLateTolerance: 18,
    threeEarlyTolerance: 38,
    threeLateTolerance: 28,
    twoEarlyTolerance: 52,
    twoLateTolerance: 38,
    singleEarlyTolerance: 66,
    singleLateTolerance: 48,
    dotEarlyTolerance: 75,
    dotLateTolerance: 54,
    edgeLateMinOffset: 54,
    edgeLateMaxOffset: 58,
    carGlassMinOffset: 58,
    carGlassMaxOffset: 98,
    newspaperMinOffset: 75,
    newspaperMaxOffset: 130,
    acUnitMinOffset: 130,
    acUnitMaxOffset: 180,
    windowMinOffset: 180,
    windowMaxOffset: 240,
    wicketOffset: -102,
    minScale: 0.85,
    touchForgiveness: 1.1,
  },
  delivery: {
    speedJitter: 0.12,
    speedShiftPx: 60,
    positionJitterPx: 20,
    refSpeed: 640,
    yorkerBounceX: 480,
    assistShowMarker: false,
    specialMaxChance: 0.50,
  },
  gameplay: {
    initialLives: 3,
    swingDurationSec: 0.22,
    resultPauseDurationSec: 1.4,
    hitFlightDurationSec: 1.1,
  },
  use3DCharacters: true,
  outline3D: true,
  pitchReleaseTime: 0.35,
  swingStartOffset: 0.85,
  swingTimeScale: 2.2,
  batOffset: { x: 0.5, y: 5.0, z: -0.12 },
  batRotation: { x: -3.043, y: 1.148, z: 1.073 },
  batScale: { x: 1, y: 1, z: 1 },
  characters3D: {
    batter: { yaw: Math.PI / 2, scale: 1.0, isLeftHanded: false },
    bowler: { yaw: -Math.PI / 2, scale: 1.0 },
    fielder1: { yaw: -Math.PI * 0.60, scale: 0.85 },
    fielder2: { yaw: -Math.PI * 0.45, scale: 0.85 },
    fielder3: { yaw: -Math.PI * 0.55, scale: 0.85 },
  },
  colors3D: {
    batter: '#3B6FD6', bowler: '#EAB308', fielder1: '#0D9488', fielder2: '#F97316', fielder3: '#881337',
  },
  colors: {
    bg: PALETTE.skyBottom,
    road: PALETTE.asphalt,
    roadMarking: PALETTE.roadLines,
    wicket: PALETTE.wicketWood,
    ball: PALETTE.ball,
    textPrimary: '#ffffff',
    textSecondary: PALETTE.cream,
  },
};
