/**
 * hud.ts - Screen-space HUD, center score badges, debug zones, and utility buttons.
 */
import { CONFIG } from './config.ts';
import { getDerivedLayout } from './layout.ts';
import { EASINGS } from './animation.ts';
import { shouldShowInstallButton, isIOS, getSafeAreaInsets } from './pwa.ts';
import type { GameState } from './types.ts';
import type { CameraViewport } from './render.ts';
import { drawGameOverHUD, getStoredBestScore } from './share.ts';
import { drawTitleHUD } from './title-hud.ts';
import { drawMilestonePopup } from './milestone.ts';
import { drawAssistTag, drawAssistMarker, drawSettingsModal, drawFirstTimeGuide } from './settings.ts';
import { BRAND, drawArcadePlate } from './theme.ts';

export function drawRotatePhoneOverlay(ctx: CanvasRenderingContext2D, cam: CameraViewport): void {
  ctx.save();
  ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
  ctx.fillStyle = 'rgba(14, 12, 20, 0.98)'; ctx.fillRect(0, 0, cam.cssWidth, cam.cssHeight);

  const cx = cam.cssWidth / 2, cy = cam.cssHeight / 2;
  const cardW = Math.min(320, cam.cssWidth - 36), cardH = 260, cardX = cx - cardW / 2, cardY = cy - cardH / 2;
  drawArcadePlate(ctx, { x: cardX, y: cardY, w: cardW, h: cardH }, 16, BRAND.surfaceModal, BRAND.goldBorder);

  // Animated phone gyro rotation
  const t = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) % 2600) / 2600;
  let angle = 0;
  if (t >= 0.25 && t < 0.65) {
    const p = (t - 0.25) / 0.40, ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    angle = -ease * (Math.PI / 2);
  } else if (t >= 0.65 && t < 0.90) angle = -Math.PI / 2;
  else if (t >= 0.90) angle = -(1 - Math.pow((t - 0.90) / 0.10, 2)) * (Math.PI / 2);

  ctx.save();
  ctx.translate(cx, cardY + 85); ctx.rotate(angle);
  ctx.fillStyle = BRAND.surfaceCard; ctx.beginPath(); ctx.roundRect(-22, -36, 44, 72, 8); ctx.fill();
  ctx.strokeStyle = BRAND.gold; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.18)'; ctx.beginPath(); ctx.roundRect(-18, -28, 36, 56, 4); ctx.fill();
  ctx.fillStyle = BRAND.gold; ctx.beginPath(); ctx.arc(0, 29, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = BRAND.white; ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('PLEASE ROTATE YOUR PHONE', cx, cardY + cardH - 58);
  ctx.fillStyle = BRAND.cream; ctx.font = '500 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('Gully Cricket is best played in landscape mode', cx, cardY + cardH - 32);
  ctx.restore();
}

export function getHudButtonRects(cam: { cssWidth: number; cssHeight: number }) {
  const insets = getSafeAreaInsets();
  const topPad = Math.max(18, insets.top + 10), leftPad = Math.max(18, insets.left + 12);
  const rightPad = Math.max(18, insets.right + 12), botPad = Math.max(20, insets.bottom + 12);
  return {
    topPad, leftPad, rightPad, botPad,
    fullscreen: { x: cam.cssWidth - rightPad - 36, y: topPad, w: 36, h: 36 },
    install: { x: cam.cssWidth - 104 - rightPad, y: cam.cssHeight - 28 - botPad, w: 104, h: 28 },
    author: { x: leftPad - 10, y: cam.cssHeight - botPad - 16, w: 230, h: 32 },
  };
}

export function drawHUD(ctx: CanvasRenderingContext2D, state: GameState, cam: CameraViewport): void {
  if (state.profileOpen) return;
  ctx.save();
  const { topPad, leftPad, fullscreen: fsBtn, install: instBtn } = getHudButtonRects(cam);
  const botPad = Math.max(20, getSafeAreaInsets().bottom + 12);

  if (state.state !== 'TITLE' && state.state !== 'GAME_OVER') {
    const storedBest = getStoredBestScore();
    const isNewBest = storedBest > 0 && state.score > storedBest;
    const bestScore = Math.max(state.score, storedBest);
    const pillX = leftPad, pillY = topPad, pillW = isNewBest ? 356 : 340, pillH = 44, cyPill = pillY + pillH / 2;
    const div2X = isNewBest ? pillX + 210 : pillX + 194;
    ctx.fillStyle = isNewBest ? 'rgba(34, 28, 22, 0.90)' : 'rgba(26, 24, 28, 0.85)';
    ctx.beginPath(); ctx.roundRect(pillX, pillY, pillW, pillH, 22); ctx.fill();
    ctx.strokeStyle = isNewBest ? 'rgba(251, 191, 36, 0.78)' : 'rgba(242, 193, 78, 0.38)'; ctx.lineWidth = isNewBest ? 2 : 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 12px monospace';
    ctx.fillStyle = BRAND.cream; ctx.fillText(`RUNS ${state.score} [${state.ballCount}]`, pillX + 14, cyPill);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pillX + 112, pillY + 11); ctx.lineTo(pillX + 112, pillY + pillH - 11); ctx.stroke();
    ctx.fillStyle = isNewBest ? '#FDE68A' : '#FBBF24';
    ctx.fillText(isNewBest ? `★ BEST ${bestScore}` : `BEST ${bestScore}`, pillX + 122, cyPill);
    ctx.beginPath(); ctx.moveTo(div2X, pillY + 11); ctx.lineTo(div2X, pillY + pillH - 11); ctx.stroke();
    ctx.fillStyle = BRAND.cream; ctx.fillText('LIVES', div2X + 10, cyPill);
    for (let i = 0; i < CONFIG.gameplay.initialLives; i++) {
      const bx = div2X + 62 + i * 18, alive = i < state.lives;
      ctx.beginPath(); ctx.arc(bx, cyPill, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = alive ? '#D62828' : 'rgba(100, 100, 100, 0.35)'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = alive ? '#FDE68A' : 'rgba(150, 150, 150, 0.25)'; ctx.stroke();
    }
  }

  drawAssistTag(ctx, state, cam);

  if (state.lastResult && state.state === 'RESULT') {
    const res = state.lastResult, t = Math.min(1, state.resultTimer / 0.22);
    const scale = EASINGS.easeOutBack(t), floatY = -Math.min(22, state.resultTimer * 16);
    let numText = '0', tag = 'DOT', numColor: string = BRAND.slate, ccDesc = 'PLAY & MISS • BEATEN OUTSIDE OFF';

    if (res.outcome === 'SIX') {
      numText = '+6'; tag = 'MAXIMUM'; numColor = BRAND.goldBright;
      ccDesc = res.timingOffsetPx < 0 ? 'MAXIMUM • OVER DEEP MID-WICKET' : 'MAXIMUM • STRAIGHT OVER ROOFTOPS';
    } else if (res.outcome === 'FOUR') {
      numText = '+4'; tag = 'BOUNDARY'; numColor = BRAND.cyan;
      ccDesc = res.timingOffsetPx > 0 ? 'COVER DRIVE • SWEPT TO FENCE' : 'LATE DAB • PAST THIRD MAN';
    } else if (res.outcome === 'THREE') {
      numText = '+3'; tag = 'THREE!'; numColor = BRAND.green; ccDesc = 'SUPERB PLACEMENT • RUNNING 3';
    } else if (res.outcome === 'TWO') {
      numText = '+2'; tag = 'TWO!'; numColor = '#60A5FA'; ccDesc = 'WORKED AWAY • SCAMPERED 2';
    } else if (res.outcome === 'SINGLE') {
      numText = '+1'; tag = 'SINGLE'; numColor = BRAND.green; ccDesc = 'QUICK SINGLE • PUNCHED INTO GAP';
    } else if (res.outcome === 'DOT') {
      numText = '0'; tag = 'BLOCKED'; numColor = BRAND.slate; ccDesc = 'SOLID DEFENCE • DEAD BAT';
    } else if (res.outcome === 'EDGE') {
      numText = '+4'; tag = 'EDGED FOUR!'; numColor = BRAND.gold; ccDesc = 'LUCKY EDGE • FLIES FINE TO THIRD MAN';
    } else if (res.outcome === 'BOWLED') {
      numText = 'OUT'; tag = 'TIMBER!'; numColor = BRAND.crimsonBorder; ccDesc = 'CLEAN BOWLED • MIDDLE STUMP SENT FLYING!';
    } else if (res.livesLost > 0) {
      numText = '-1 LIFE'; tag = 'BALL LOST'; numColor = BRAND.crimsonBorder;
      ccDesc = res.outcome === 'CAR_GLASS' ? 'CAR HIT • BALL LOST (-1 LIFE)' : res.outcome === 'WINDOW' ? 'WINDOW SMASH • BALL LOST (-1 LIFE)' :
        res.outcome === 'AC_UNIT' ? 'AC UNIT HIT • BALL LOST (-1 LIFE)' : res.outcome === 'NEWSPAPER' ? 'NEWSPAPER HIT • BALL LOST (-1 LIFE)' : res.description;
    }

    ctx.save();
    ctx.translate(cam.cssWidth / 2, cam.cssHeight / 2 - 25 + floatY);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 12px system-ui, -apple-system, sans-serif'; ctx.fillStyle = numColor;
    ctx.fillText(tag, 0, -38);
    ctx.font = `italic 800 ${numText.length > 3 ? 42 : 70}px system-ui, -apple-system, sans-serif`;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeText(numText, 0, 4);
    ctx.fillStyle = numColor; ctx.fillText(numText, 0, 4);
    ctx.restore();

    ctx.save();
    ctx.font = '500 13px system-ui, -apple-system, sans-serif';
    const textW = ctx.measureText(ccDesc).width;
    const cw = textW + 28, ch = 26, cpx = (cam.cssWidth - cw) / 2, cpy = cam.cssHeight - 48;
    ctx.fillStyle = 'rgba(14, 12, 20, 0.88)'; ctx.beginPath(); ctx.roundRect(cpx, cpy, cw, ch, 6); ctx.fill();
    ctx.strokeStyle = BRAND.goldBorder; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = BRAND.cream; ctx.fillText(ccDesc, cam.cssWidth / 2, cpy + ch / 2);
    ctx.restore();
  }

  if (state.debugMode) {
    ctx.fillStyle = 'rgba(20, 17, 26, 0.92)'; ctx.fillRect(cam.cssWidth - 280, 18, 260, 84);
    ctx.strokeStyle = BRAND.gold; ctx.lineWidth = 1; ctx.strokeRect(cam.cssWidth - 280, 18, 260, 84);
    ctx.fillStyle = BRAND.cyan; ctx.font = "bold 11px monospace"; ctx.textAlign = 'left';
    ctx.fillText(`DEBUG [D] | TARGET: ${state.selectedHitTarget.toUpperCase()}`, cam.cssWidth - 270, 36);
    ctx.fillStyle = BRAND.cream;
    ctx.fillText(`SweetX: ${state.effectiveSweetSpotX.toFixed(0)} | Speed: ${state.currentBallSpeed.toFixed(0)}`, cam.cssWidth - 270, 54);
    ctx.fillStyle = BRAND.goldBright;
    ctx.fillText(`Deliv: ${state.currentDeliveryType} | DPR: ${cam.dpr}`, cam.cssWidth - 270, 72);
  }

  if (state.state === 'TITLE' || state.state === 'GAME_OVER') {
    if (state.state === 'TITLE') drawTitleHUD(ctx, cam);
    else {
      ctx.fillStyle = 'rgba(14, 12, 20, 0.84)'; ctx.fillRect(0, 0, cam.cssWidth, cam.cssHeight);
      drawGameOverHUD(ctx, state, cam);
    }
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(245, 233, 207, 0.48)'; ctx.font = "500 12px system-ui, -apple-system, sans-serif";
    ctx.fillText('Developed by Abhinav M ↗', leftPad, cam.cssHeight - botPad);

    if (shouldShowInstallButton()) {
      ctx.fillStyle = BRAND.surfaceCard; ctx.beginPath(); ctx.roundRect(instBtn.x, instBtn.y, instBtn.w, instBtn.h, 6); ctx.fill();
      ctx.strokeStyle = BRAND.gold; ctx.lineWidth = 1; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = BRAND.goldLight; ctx.font = "600 11px system-ui, sans-serif";
      ctx.fillText('★ Install App', instBtn.x + instBtn.w / 2, instBtn.y + instBtn.h / 2);
    }
  }

  if (!isIOS() && (state.state === 'TITLE' || state.state === 'GAME_OVER')) {
    const isFs = typeof document !== 'undefined' && !!document.fullscreenElement;
    ctx.save();
    ctx.fillStyle = BRAND.surfaceCard; ctx.beginPath(); ctx.roundRect(fsBtn.x, fsBtn.y, fsBtn.w, fsBtn.h, 6); ctx.fill();
    ctx.strokeStyle = BRAND.gold; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = BRAND.goldLight; ctx.font = '16px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(isFs ? '✕' : '⛶', fsBtn.x + fsBtn.w / 2, fsBtn.y + fsBtn.h / 2);
    ctx.restore();
  }

  drawMilestonePopup(ctx, state, cam);
  if (state.guideActive) drawFirstTimeGuide(ctx, cam);
  if (state.settingsOpen) drawSettingsModal(ctx, cam, state);
  ctx.restore();
}

export function drawWorldDebug(ctx: CanvasRenderingContext2D, state: GameState): void {
  drawAssistMarker(ctx, state);
  if (!state.debugMode) return;
  const sweetX = state.effectiveSweetSpotX, groundY = CONFIG.street.groundY, zoneY = groundY + 14;
  ctx.save();

    const dl = getDerivedLayout();
    const targets = [
      { key: 'window', name: 'WINDOW', rect: dl.window }, { key: 'acUnit', name: 'AC UNIT', rect: dl.acUnit },
      { key: 'newspaper', name: 'NEWSPAPER', rect: dl.newspaper }, { key: 'car', name: 'CAR', rect: dl.car },
      { key: 'scooter', name: 'SCOOTER', rect: dl.scooter },
    ];
    for (const item of targets) {
      const isSel = state.selectedHitTarget === item.key, r = item.rect;
      ctx.fillStyle = isSel ? 'rgba(250, 204, 21, 0.25)' : 'rgba(56, 189, 248, 0.12)'; ctx.fillRect(r.x, r.y, r.width, r.height);
      ctx.strokeStyle = isSel ? BRAND.goldBright : BRAND.cyan; ctx.lineWidth = isSel ? 3 : 1.5;
      if (!isSel) ctx.setLineDash([6, 4]); else ctx.setLineDash([]);
      ctx.strokeRect(r.x, r.y, r.width, r.height);
      ctx.fillStyle = isSel ? BRAND.goldBright : BRAND.white; ctx.font = isSel ? 'bold 13px monospace' : '11px monospace';
      ctx.fillText(`${isSel ? `* [SELECTED ${item.name}]` : item.name} { x: ${r.x}, y: ${r.y}, w: ${r.width}, h: ${r.height} }`, r.x + 4, Math.max(18, r.y - 6));
    }

  // Sweet spot line
  ctx.strokeStyle = BRAND.cyan; ctx.lineWidth = 2.5; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(sweetX, groundY - 140); ctx.lineTo(sweetX, groundY + 40); ctx.stroke();
  ctx.setLineDash([]);

  const drawZone = (minO: number, maxO: number, col: string, lbl: string) => {
    const sx = Math.min(sweetX + minO, sweetX + maxO), w = Math.abs(maxO - minO);
    ctx.fillStyle = col; ctx.fillRect(sx, zoneY, w, 22);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(sx, zoneY, w, 22);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px monospace';
    ctx.fillText(lbl, sx + w / 2 - 8, zoneY + 15);
  };

  const tm = CONFIG.timing;
  const zones: [number, number, string, string][] = [
    [tm.windowMinOffset, tm.windowMaxOffset, 'rgba(214, 40, 40, 0.85)', 'WIN'], [tm.acUnitMinOffset, tm.acUnitMaxOffset, 'rgba(56, 189, 248, 0.85)', 'AC'],
    [tm.newspaperMinOffset, tm.newspaperMaxOffset, 'rgba(250, 204, 21, 0.85)', 'NEWS'], [tm.sixTolerance, tm.fourEarlyTolerance, 'rgba(6, 182, 212, 0.8)', '4'],
    [-tm.sixTolerance, tm.sixTolerance, 'rgba(16, 185, 129, 0.9)', '6'], [-tm.sixTolerance, -tm.fourLateTolerance, 'rgba(6, 182, 212, 0.8)', '4'],
    [-tm.fourLateTolerance, -tm.threeLateTolerance, 'rgba(52, 211, 153, 0.8)', '3'], [-tm.threeLateTolerance, -tm.twoLateTolerance, 'rgba(96, 165, 250, 0.8)', '2'],
    [-tm.twoLateTolerance, -tm.singleLateTolerance, 'rgba(234, 179, 8, 0.8)', '1'], [-tm.singleLateTolerance, -tm.dotLateTolerance, 'rgba(203, 213, 225, 0.8)', 'DOT'],
    [-tm.edgeLateMinOffset, -tm.edgeLateMaxOffset, 'rgba(251, 191, 36, 0.85)', 'EDGE'], [-tm.carGlassMinOffset, -tm.carGlassMaxOffset, 'rgba(249, 115, 22, 0.85)', 'CAR']
  ];
  for (const [mi, ma, c, l] of zones) drawZone(mi, ma, c, l);

  if (state.ball.active || state.state === 'BOWLING') {
    ctx.strokeStyle = BRAND.goldBright; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(state.ball.x, groundY - 80); ctx.lineTo(state.ball.x, zoneY + 36); ctx.stroke();
  }
  ctx.restore();
}
