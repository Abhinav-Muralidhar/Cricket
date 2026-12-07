/**
 * layout.ts - Derived responsive world-space hazard bounds, updated only on viewport/image resize.
 */

import { CONFIG } from './config.ts';
import type { CameraViewport } from './camera.ts';
import type { HitTargetKey } from './types.ts';

export interface LayoutBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DerivedLayout {
  window: LayoutBox;
  acUnit: LayoutBox;
  newspaper: LayoutBox;
  car: LayoutBox;
  scooter: LayoutBox;
}

const layout: DerivedLayout = {
  window: { ...CONFIG.layout.window },
  acUnit: { ...CONFIG.layout.acUnit },
  newspaper: { ...CONFIG.layout.newspaper },
  car: { ...CONFIG.layout.car },
  scooter: { ...CONFIG.layout.scooter },
};

let lastKey = '';

export function updateDerivedLayout(cam: CameraViewport, imgW = 1456, imgH = 720): void {
  const key = `${cam.worldLeft}|${cam.visibleWorldWidth}|${imgW}|${imgH}`;
  if (key === lastKey) return;
  lastKey = key;

  const visW = cam.visibleWorldWidth;
  const visH = CONFIG.world.height;
  const coverScale = Math.max(visW / imgW, visH / imgH);
  const drawX = cam.worldLeft + visW / 2 - (imgW * coverScale) / 2;
  const drawY = visH - imgH * coverScale;
  const toW = (ix: number, iy: number) => ({ x: drawX + ix * coverScale, y: drawY + iy * coverScale });

  const win = toW(970, 100);
  layout.window = { x: win.x, y: win.y, width: 90 * coverScale, height: 100 * coverScale };
  const ac = toW(945, 255);
  layout.acUnit = { x: ac.x, y: ac.y, width: 55 * coverScale, height: 45 * coverScale };
  const news = toW(580, 295);
  layout.newspaper = { x: news.x, y: news.y, width: 56 * coverScale, height: 48 * coverScale };
  const car = toW(1260, 475);
  layout.car = { x: car.x, y: car.y, width: 196 * coverScale, height: 185 * coverScale };
}

export function getDerivedLayout(): Readonly<DerivedLayout> {
  return layout;
}

export function nudgeDerivedTarget(target: HitTargetKey, dx: number, dy: number, dw: number, dh: number): void {
  const rect = layout[target];
  rect.x += dx;
  rect.y += dy;
  rect.width = Math.max(10, rect.width + dw);
  rect.height = Math.max(10, rect.height + dh);
}
