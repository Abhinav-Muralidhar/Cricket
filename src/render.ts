/**
 * render.ts - Canvas rendering, scene composition, wickets, and ball drawing.
 * Camera viewport & dynamic effects are in camera.ts and effects.ts respectively.
 */

import { CONFIG, PALETTE } from './config.ts';
import { drawBackground } from './background.ts';
import { drawCharacter } from './characters.ts';
import { drawDynamicEffects } from './effects.ts';
import { drawHUD, drawWorldDebug, drawRotatePhoneOverlay } from './hud.ts';
import { drawGullyBadge } from './title-hud.ts';
import type { GameState } from './types.ts';
import type { Characters3DManager } from './characters3d.ts';
import { updateAndGetCameraShake } from './camera-shake.ts';

// Re-export camera so existing imports from './render.ts' still work
export { computeCamera } from './camera.ts';
export type { CameraViewport } from './camera.ts';
import type { CameraViewport } from './camera.ts';

function drawWickets(ctx: CanvasRenderingContext2D, state: GameState): void {
  const w = CONFIG.layout.wicket;
  const isBowled = state.lastResult?.outcome === 'BOWLED' && (state.state === 'RESULT' || state.state === 'GAME_OVER');
  const t = isBowled ? Math.min(1.2, state.resultTimer) : 0;
  ctx.save();

  // Ground shadow under wickets
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(w.x + 3, w.y + 1, 10, 4, -0.15, 0, Math.PI * 2);
  ctx.fill();

  const stumps = [
    { x: w.x + 6, y: w.y - 6, col: '#784D2B', rot: -Math.min(0.55, t * 1.5), dx: -t * 15, dy: t * 5 },
    { x: w.x + 3, y: w.y - 3, col: '#8B5E3C', rot: -Math.min(1.10, t * 2.8), dx: -t * 35, dy: t * 12 },
    { x: w.x, y: w.y, col: '#9E6D44', rot: -Math.min(0.75, t * 2.0), dx: -t * 22, dy: t * 8 },
  ];

  for (const s of stumps) {
    ctx.save();
    ctx.translate(s.x + s.dx, s.y + s.dy);
    if (s.rot !== 0) ctx.rotate(s.rot);
    ctx.fillStyle = s.col;
    ctx.fillRect(0, -74, 5, 74);
    ctx.fillStyle = 'rgba(255, 235, 205, 0.25)';
    ctx.fillRect(1, -74, 1.2, 74);
    ctx.strokeStyle = '#382210';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(0, -74, 5, 74);
    ctx.restore();
  }

  // Wooden bails resting or flying off when bowled
  ctx.fillStyle = '#C89260';
  ctx.strokeStyle = '#382210';
  ctx.lineWidth = 1;
  if (!isBowled) {
    ctx.fillRect(w.x - 1, w.y - 78, 13, 3.5);
    ctx.strokeRect(w.x - 1, w.y - 78, 13, 3.5);
  } else {
    const bails = [
      { x: w.x - t * 75, y: (w.y - 78) - (130 * t - 160 * t * t), rot: t * 8 },
      { x: w.x + 5 - t * 50, y: (w.y - 78) - (95 * t - 140 * t * t), rot: -t * 9 },
    ];
    for (const b of bails) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      ctx.fillRect(-3.5, -1.7, 7, 3.5); ctx.strokeRect(-3.5, -1.7, 7, 3.5);
      ctx.restore();
    }
  }

  ctx.restore();
}

let ballGradCache: { ctx: CanvasRenderingContext2D; r: number; grad: CanvasGradient } | null = null;

function getBallGradient(ctx: CanvasRenderingContext2D, r: number): CanvasGradient {
  if (!ballGradCache || ballGradCache.ctx !== ctx || ballGradCache.r !== r) {
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#EE4B3E'); grad.addColorStop(0.55, PALETTE.ball); grad.addColorStop(1, '#7A1114');
    ballGradCache = { ctx, r, grad };
  }
  return ballGradCache.grad;
}

function drawBall(ctx: CanvasRenderingContext2D, state: GameState): void {
  const { ball } = state;
  if (!state.isBallReleased && state.state !== 'HIT' && state.state !== 'RESULT' && state.state !== 'GAME_OVER') return;
  const outcome = state.lastResult?.outcome;
  if ((state.state === 'RESULT' || state.state === 'GAME_OVER') && (outcome === 'WINDOW' || outcome === 'SIX')) return;

  ctx.save();

  // 1. Dynamic ground & contact shadow (keeps resting ball physically anchored on asphalt)
  const r = ball.radius;
  const groundPlaneY = state.state === 'BOWLING' ? CONFIG.ball.bounceY : Math.max(CONFIG.street.groundY, ball.y + r);
  const height = Math.max(0, groundPlaneY - (ball.y + r));
  const shadowScale = Math.max(0.38, 1.0 - height * 0.0028);
  const outerAlpha = Math.max(0.08, 0.28 - height * 0.0012);
  ctx.beginPath();
  ctx.ellipse(ball.x, groundPlaneY + 0.5, r * 1.85 * shadowScale, r * 0.62 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(0, 0, 0, ${outerAlpha.toFixed(3)})`;
  ctx.fill();
  if (height < 14) {
    const contactAlpha = (1 - height / 14) * 0.48;
    ctx.beginPath();
    ctx.ellipse(ball.x, groundPlaneY - 0.3, r * 1.05, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${contactAlpha.toFixed(3)})`;
    ctx.fill();
  }

  // 2. High-speed projectile motion trail (only while actively flying/bowling)
  const showTrail = state.state === 'BOWLING' || (state.state === 'HIT' && (ball.arcProgress || 0) < 1.0);
  if (showTrail && ball.trail && ball.trail.length > 1) {
    for (let i = 0; i < ball.trail.length - 1; i++) {
      const p1 = ball.trail[i], p2 = ball.trail[i + 1];
      const progress = (i + 1) / ball.trail.length, alpha = progress * 0.45;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = `rgba(214, 40, 40, ${alpha.toFixed(3)})`;
      ctx.lineWidth = ball.radius * 2 * progress; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = `rgba(255, 230, 190, ${(alpha * 0.7).toFixed(3)})`;
      ctx.lineWidth = ball.radius * 0.7 * progress; ctx.stroke();
    }
  }

  // 3. Shaded leather cricket ball with spinning double-stitched seam
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = getBallGradient(ctx, r); ctx.fill(); ctx.clip();
  ctx.rotate(ball.spinAngle || 0);
  ctx.strokeStyle = 'rgba(55, 8, 10, 0.55)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-1.2, -r - 1); ctx.quadraticCurveTo(2.4, 0, -1.2, r + 1); ctx.stroke();
  ctx.strokeStyle = '#FFFDF5'; ctx.lineWidth = 0.85; ctx.setLineDash([1.6, 1.3]);
  for (const dx of [-0.75, 0.75]) {
    ctx.beginPath(); ctx.moveTo(-1.2 + dx, -r - 1); ctx.quadraticCurveTo(2.4 + dx, 0, -1.2 + dx, r + 1); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // Subtle leather sheen + crisp ink outline
  ctx.fillStyle = 'rgba(255, 240, 235, 0.36)';
  ctx.beginPath(); ctx.ellipse(ball.x - r * 0.32, ball.y - r * 0.36, r * 0.22, r * 0.14, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.outlines; ctx.lineWidth = 1.5; ctx.stroke();

  ctx.restore();
}

export function getLoadRetryRect(cam: { cssWidth: number; cssHeight: number }) {
  return { x: cam.cssWidth / 2 - 64, y: cam.cssHeight / 2 + 52, w: 128, h: 36 };
}

function drawLoadingScreen(ctx: CanvasRenderingContext2D, cam: CameraViewport, characters3D: Characters3DManager): void {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 18, 24, 0.88)';
  ctx.fillRect(0, 0, cam.cssWidth, cam.cssHeight);

  const cx = cam.cssWidth / 2, cy = cam.cssHeight / 2;
  const badgeW = Math.min(290, cam.cssWidth - 36), badgeH = 64;
  const badgeX = cx - badgeW / 2, badgeY = cy - 64;
  drawGullyBadge(ctx, { x: badgeX, y: badgeY, w: badgeW, h: badgeH }, cx);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (characters3D.webglUnavailable) {
    ctx.fillStyle = '#FCA5A5'; ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('WebGL is unavailable in this browser. Enable 3D/WebGL to play.', cx, badgeY + badgeH + 30);
  } else if (characters3D.loadError) {
    ctx.fillStyle = '#FCA5A5'; ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(characters3D.loadError, cx, badgeY + badgeH + 26);
    const btn = getLoadRetryRect(cam);
    ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8); ctx.fill();
    ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#1E1E24'; ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText('RETRY', cx, btn.y + btn.h / 2);
  } else {
    const barW = 200, barH = 5, barX = cx - barW / 2, barY = badgeY + badgeH + 20;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 2.5); ctx.fill();
    const anim = (Math.sin(performance.now() * 0.0035) + 1) / 2;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.roundRect(barX + anim * (barW - 60), barY, 60, barH, 2.5); ctx.fill();
    ctx.fillStyle = 'rgba(245, 233, 207, 0.75)'; ctx.font = '12px monospace';
    ctx.fillText('Loading pitch & players...', cx, barY + 22);
  }

  ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(245, 233, 207, 0.48)';
  ctx.font = '500 12px system-ui, -apple-system, Roboto, sans-serif';
  ctx.fillText('Developed by Abhinav M ↗', 20, cam.cssHeight - 20);
  ctx.restore();
}

export function renderGame(
  bgCtx: CanvasRenderingContext2D,
  hudCtx: CanvasRenderingContext2D,
  state: GameState,
  cam: CameraViewport,
  characters3D?: Characters3DManager,
  dt = 0
): void {
  bgCtx.setTransform(1, 0, 0, 1, 0, 0);
  bgCtx.clearRect(0, 0, bgCtx.canvas.width, bgCtx.canvas.height);
  hudCtx.setTransform(1, 0, 0, 1, 0, 0);
  hudCtx.clearRect(0, 0, hudCtx.canvas.width, hudCtx.canvas.height);


  if (cam.isPortraitPhone) {
    drawRotatePhoneOverlay(hudCtx, cam);
    return;
  }

  // 1. Layer 1: 2D Background
  const shake = updateAndGetCameraShake();
  const tx = (-cam.worldLeft * cam.scale + shake.x) * cam.dpr;
  const ty = (-cam.worldTop * cam.scale + shake.y) * cam.dpr;

  bgCtx.setTransform(cam.dpr * cam.scale, 0, 0, cam.dpr * cam.scale, tx, ty);
  drawBackground(bgCtx, cam, dt);

  // Hold in atmospheric loading screen while 3D characters initialize
  if (CONFIG.use3DCharacters && characters3D && !characters3D.isReady) {
    hudCtx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
    drawLoadingScreen(hudCtx, cam, characters3D);
    return;
  }

  // 2. Layer 2: 3D Characters via Three.js
  if (CONFIG.use3DCharacters && characters3D) {
    characters3D.render(cam, shake);
  }

  // 3. Layer 3: 2D dynamic effects, wickets, ball, and optional 2D fallback rigs
  hudCtx.setTransform(cam.dpr * cam.scale, 0, 0, cam.dpr * cam.scale, tx, ty);
  if (state.state !== 'TITLE') {
    drawDynamicEffects(hudCtx, state);
    if (!CONFIG.use3DCharacters) [state.fielder3Rig, state.fielder2Rig, state.fielder1Rig, state.batterRig, state.bowlerRig].forEach((r) => { if (r) drawCharacter(hudCtx, r); });
    drawWickets(hudCtx, state);
    drawBall(hudCtx, state);
    drawWorldDebug(hudCtx, state);
  }

  // 4. Screen-space HUD
  hudCtx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  drawHUD(hudCtx, state, cam);
}
