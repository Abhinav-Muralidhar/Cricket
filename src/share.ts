/**
 * share.ts - Game-over scorecard modal HUD, high-score tracking & social sharing.
 */
import type { GameState } from './types.ts';
import type { CameraViewport } from './render.ts';
import { isAssistHintShown, setAssistHintShown } from './settings.ts';
import { BRAND, drawArcadePlate, drawArcadeButton, drawArcadeRibbon, type ButtonRect } from './theme.ts';

export type { ButtonRect };
export const drawThemedIconButton = drawArcadeButton;

const BEST_SCORE_KEY = 'gully_cricket_best_score';
let copiedToastUntil = 0;
let goHoverX = -999, goHoverY = -999;

export function getStoredBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch { return 0; }
}

export function updateStoredBestScore(currentScore: number): number {
  try {
    const prev = getStoredBestScore(), best = Math.max(prev, currentScore);
    if (best > prev) localStorage.setItem(BEST_SCORE_KEY, String(best));
    return best;
  } catch { return currentScore; }
}

export function getFunnyGameOverLine(state: GameState): string {
  const o = state.lastResult?.outcome;
  if (o === 'CAR_GLASS') return 'Shattered the car windshield! Uncle chasing with a slipper!';
  if (o === 'WINDOW') return "Smashed Uncle's window! Ball confiscated forever.";
  if (o === 'AC_UNIT') return 'Dented the 1.5-ton AC unit! Freon hissing down the street.';
  if (o === 'NEWSPAPER') return "Tore through Uncle's morning paper! Gully cricket banned.";
  if (o === 'BOWLED') return 'Middle stump sent flying! Clean bowled on the street.';
  if (state.score === 0) return 'Duck! Clean bowled on the first ball.';
  if (state.score < 15) return 'Uncle confiscated the tennis ball!';
  if (state.score < 30) return "Smashed Uncle's window and sprinted!";
  if (state.score < 50) return 'Car alarm blaring across the neighborhood!';
  return 'Certified Gully Legend!';
}

export function getWicketCause(state: GameState): string {
  const causes: Record<string, string> = {
    BOWLED: 'Clean Bowled', WINDOW: "Uncle's Window Broken", CAR_GLASS: 'Car Windshield Broken',
    AC_UNIT: 'AC Unit Hit', NEWSPAPER: 'Newspaper Disruption', SCOOTER: 'Scooter Alarm Penalty',
  };
  const o = state.lastResult?.outcome;
  return (o && causes[o]) || (o === 'MISS' ? 'Caught Behind' : 'Wicket Lost');
}

export function getGameOverLayout(camWidth: number, camHeight: number): {
  card: ButtonRect; home: ButtonRect; playAgain: ButtonRect; share: ButtonRect;
} {
  const cx = camWidth / 2, cy = camHeight / 2, cardW = Math.min(420, camWidth - 28), cardH = 260;
  const cardX = cx - cardW / 2, cardY = Math.max(12, cy - cardH / 2 - 30);
  const sideBtnSize = 48, ctaW = Math.min(200, cardW - sideBtnSize * 2 - 28), ctaH = 48, gap = 14;
  const totalW = sideBtnSize * 2 + ctaW + gap * 2, startX = cx - totalW / 2, btnY = cardY + cardH + 14;
  return {
    card: { x: cardX, y: cardY, w: cardW, h: cardH },
    home: { x: startX, y: btnY, w: sideBtnSize, h: sideBtnSize },
    playAgain: { x: startX + sideBtnSize + gap, y: btnY, w: ctaW, h: ctaH },
    share: { x: startX + sideBtnSize + ctaW + gap * 2, y: btnY, w: sideBtnSize, h: sideBtnSize },
  };
}

export async function shareGame(state: GameState): Promise<void> {
  const url = 'https://playgully.vercel.app/';
  const pName = (state.batterProfile?.name || 'PLAYER').toUpperCase();
  const jNum = state.batterProfile?.jerseyNumber ?? 1;
  const prefix = `[#${jNum} ${pName}] `;
  const text = `${prefix}I scored ${state.score} in Gully Cricket! ${getFunnyGameOverLine(state)}`;
  const fullText = `${text}\nBeat me: ${url}`;

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      const payload = { title: 'Gully Cricket: Neighborhood Chaos', text: fullText, url };
      if (!navigator.canShare || navigator.canShare(payload)) {
        await navigator.share(payload);
        return;
      }
    } catch (err: unknown) {
      const errName = (err as Error)?.name;
      if (errName === 'AbortError' || errName === 'NotAllowedError') return;
    }
  }

  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(fullText);
    } else {
      const ta = document.createElement('textarea');
      ta.value = fullText; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
    }
    copiedToastUntil = Date.now() + 1800;
  } catch { /* ignore clipboard errors */ }
}

export function handleGameOverClick(
  clientX: number, clientY: number, cam: CameraViewport, state: GameState,
  onRestart: () => void, _onOpenSettings?: () => void, onHome?: () => void
): boolean {
  if (state.state !== 'GAME_OVER') return false;
  const l = getGameOverLayout(cam.cssWidth, cam.cssHeight);
  const inR = (r: ButtonRect) => clientX >= r.x && clientX <= r.x + r.w && clientY >= r.y && clientY <= r.y + r.h;

  if (inR(l.home)) { onHome?.(); return true; }
  if (inR(l.playAgain)) { setAssistHintShown(); onRestart(); return true; }
  if (inR(l.share)) { shareGame(state); return true; }
  return false;
}

export function isGameOverButtonHover(clientX: number, clientY: number, cam: CameraViewport, isGameOver: boolean): boolean {
  if (!isGameOver) return false;
  goHoverX = clientX; goHoverY = clientY;
  const l = getGameOverLayout(cam.cssWidth, cam.cssHeight);
  const inR = (r: ButtonRect) => clientX >= r.x && clientX <= r.x + r.w && clientY >= r.y && clientY <= r.y + r.h;
  return inR(l.home) || inR(l.playAgain) || inR(l.share);
}

export function drawGameOverHUD(ctx: CanvasRenderingContext2D, state: GameState, cam: CameraViewport): void {
  const l = getGameOverLayout(cam.cssWidth, cam.cssHeight), c = l.card, cx = c.x + c.w / 2;
  const bestScore = updateStoredBestScore(state.score);
  const p = state.batterProfile;
  const pName = (p?.name || 'PLAYER').toUpperCase();
  const sr = state.ballCount > 0 ? ((state.score / state.ballCount) * 100).toFixed(1) : '0.0';
  const dismissal = getWicketCause(state).toUpperCase();

  // Dimmed backdrop
  ctx.fillStyle = 'rgba(10, 8, 14, 0.82)';
  ctx.fillRect(0, 0, cam.cssWidth, cam.cssHeight);

  // Riveted Championship Plate Container
  drawArcadePlate(ctx, c, 16, BRAND.surfaceModal, BRAND.goldBorder);

  // Top header strip: Match Summary Pill
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillStyle = BRAND.gold; ctx.font = "900 10.5px system-ui, sans-serif";
  ctx.fillText('MATCH SUMMARY', cx, c.y + 11);

  // Player Name & Jersey Chip
  const chipTxt = `${pName} • #${p?.jerseyNumber ?? 1}`;
  ctx.font = "bold 11px system-ui, sans-serif";
  const chw = ctx.measureText(chipTxt).width + 20;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath(); ctx.roundRect(cx - chw / 2, c.y + 26, chw, 18, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = BRAND.white;
  ctx.fillText(chipTxt, cx, c.y + 29);

  // Hero Score Display: Large Bold Runs with Balls Pill
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  ctx.fillStyle = BRAND.goldBright; ctx.font = "900 42px system-ui, sans-serif";
  ctx.fillText(`${state.score}`, cx - 22, c.y + 47);
  ctx.restore();

  // Runs label & Balls Pill next to runs
  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND.gold; ctx.font = "900 10px system-ui, sans-serif";
  ctx.fillText('RUNS', cx + 18, c.y + 53);
  const bpw = 58, bph = 16, bpx = cx + 18, bpy = c.y + 68;
  ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
  ctx.beginPath(); ctx.roundRect(bpx, bpy, bpw, bph, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = BRAND.goldLight; ctx.font = "bold 9.5px ui-monospace, monospace";
  ctx.textAlign = 'center';
  ctx.fillText(`${state.ballCount} BALLS`, bpx + bpw / 2, bpy + 2.5);

  // 4 Upgraded Arcade Stat Tiles (SR, Fours, Sixes, Best)
  const gap = 8, spW = (c.w - 36 - gap * 3) / 4, spH = 54, spY = c.y + 104;
  const isNewBest = state.score >= bestScore && state.score > 0;
  const boxes = [
    { label: 'STRIKE RATE', val: sr, col: BRAND.cyan, isBest: false },
    { label: 'FOURS', val: String(state.fours), col: BRAND.green, isBest: false },
    { label: 'SIXES', val: String(state.sixes), col: BRAND.purple, isBest: false },
    { label: isNewBest ? '★ BEST' : 'BEST', val: String(bestScore), col: BRAND.goldLight, isBest: isNewBest },
  ];

  boxes.forEach((b, i) => {
    const bx = c.x + 18 + i * (spW + gap);
    // Background gradient for depth
    const cardGrad = ctx.createLinearGradient(bx, spY, bx, spY + spH);
    cardGrad.addColorStop(0, b.isBest ? 'rgba(40, 30, 16, 0.95)' : 'rgba(20, 26, 38, 0.95)');
    cardGrad.addColorStop(1, b.isBest ? 'rgba(24, 16, 8, 0.98)' : 'rgba(10, 14, 22, 0.98)');
    ctx.fillStyle = cardGrad; ctx.beginPath(); ctx.roundRect(bx, spY, spW, spH, 7); ctx.fill();
    ctx.strokeStyle = b.isBest ? BRAND.gold : 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = b.isBest ? 1.5 : 1; ctx.stroke();
    // Top glowing notch
    ctx.fillStyle = b.col; ctx.beginPath(); ctx.roundRect(bx + 6, spY + 2.5, spW - 12, 2.5, 1.5); ctx.fill();
    // Metric label
    ctx.fillStyle = b.isBest ? BRAND.gold : BRAND.slate; ctx.font = "bold 8px system-ui, sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(b.label, bx + spW / 2, spY + 9);
    // Large bold metric value
    ctx.fillStyle = b.col; ctx.font = "900 18px system-ui, sans-serif";
    ctx.fillText(b.val, bx + spW / 2, spY + 25);
  });

  // Championship Crimson Dismissal Ribbon
  const disY = c.y + 172, disW = c.w - 36;
  drawArcadeRibbon(ctx, cx, disY, disW, 26, `★ DISMISSAL: ${dismissal} ★`, BRAND.crimson, BRAND.gold, BRAND.goldLight);

  // Street incident quote
  ctx.fillStyle = BRAND.cream; ctx.font = "italic 500 11px system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(`"${getFunnyGameOverLine(state)}"`, cx, c.y + 214);

  // Action Buttons: Dark Utility Home & Share flanking wide Hero PLAY AGAIN
  drawArcadeButton(ctx, l.home, 'HOME', 'dark', 18);
  drawArcadeButton(ctx, l.playAgain, '▶ PLAY AGAIN', 'gold', 14);
  drawArcadeButton(ctx, l.share, '➦', 'dark', 20);

  // Tooltips on hover
  const tips = [{ r: l.home, text: 'HOME' }, { r: l.playAgain, text: 'PLAY AGAIN' }, { r: l.share, text: 'SHARE' }];
  const hovered = tips.find((it) => goHoverX >= it.r.x && goHoverX <= it.r.x + it.r.w && goHoverY >= it.r.y && goHoverY <= it.r.y + it.r.h);
  if (hovered) {
    const tx = hovered.r.x + hovered.r.w / 2, ty = hovered.r.y + hovered.r.h + 16;
    ctx.font = "bold 11px system-ui, sans-serif";
    const tw = ctx.measureText(hovered.text).width + 16;
    ctx.fillStyle = BRAND.surfaceRaised; ctx.beginPath(); ctx.roundRect(tx - tw / 2, ty - 10, tw, 20, 6); ctx.fill();
    ctx.strokeStyle = BRAND.gold; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = BRAND.goldLight; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(hovered.text, tx, ty);
  }

  // First-time assist hint
  if (!isAssistHintShown()) {
    ctx.fillStyle = BRAND.cyan; ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText('Finding it hard? Turn on Assist in Settings.', cx, l.home.y + l.home.h + 26);
  }

  // Toast
  if (Date.now() < copiedToastUntil) {
    const tw = 210, th = 32, tx = cx - tw / 2, ty = c.y - 40;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.95)'; ctx.beginPath(); ctx.roundRect(tx, ty, tw, th, 16); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillText('Copied to clipboard!', cx, ty + 9);
  }
}
