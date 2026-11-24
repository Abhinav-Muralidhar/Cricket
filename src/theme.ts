/**
 * theme.ts - Gully Cricket unified arcade brand theme, color tokens, and shared canvas renderers.
 */

export interface ButtonRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const BRAND = {
  gold: '#F59E0B',
  goldBright: '#FBBF24',
  goldLight: '#FEF08A',
  goldLip: '#85370A',
  goldBorder: '#C98F2B',
  stud: '#FDE68A',
  obsidian: '#0E0C14',
  surfaceModal: '#14111A',
  surfaceCard: '#1C1725',
  surfaceRaised: '#221C30',
  cyan: '#38BDF8',
  cyanDark: '#0284C7',
  crimson: '#991B1B',
  crimsonBorder: '#EF4444',
  crimsonText: '#FCA5A5',
  green: '#34D399',
  purple: '#C084FC',
  cream: '#F5E9CF',
  slate: '#94A3B8',
  white: '#FFFFFF',
  navyTop: '#0C1E34',
  navyBottom: '#06101D',
  pinstripe: 'rgba(56, 189, 248, 0.055)',
  cyanRim: 'rgba(56, 189, 248, 0.22)',
  umber: '#2B1102',
  umberDeep: '#451A03',
} as const;

export const FONTS = {
  hero: "800 18px system-ui, -apple-system, sans-serif",
  score: "900 36px ui-monospace, SFMono-Regular, monospace",
  statVal: "900 14px ui-monospace, monospace",
  badge: "bold 9px monospace",
  body: "500 12px system-ui, -apple-system, sans-serif",
  label: "bold 8.5px system-ui, -apple-system, sans-serif",
} as const;

/**
 * Draws the signature Gully Arcade plate with corner brass rivets and gold border.
 */
export function drawArcadePlate(
  ctx: CanvasRenderingContext2D,
  r: ButtonRect,
  radius = 14,
  fillCol: string = BRAND.surfaceModal,
  borderCol: string = BRAND.goldBorder
): void {
  // Outer drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(r.x - 1, r.y + 2, r.w + 2, r.h + 2, radius + 1);
  ctx.fill();

  // Bevel base
  ctx.fillStyle = BRAND.umberDeep;
  ctx.beginPath();
  ctx.roundRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, radius + 1);
  ctx.fill();

  // Subtle dark navy gradient face
  const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  grad.addColorStop(0, BRAND.navyTop);
  grad.addColorStop(1, BRAND.navyBottom);
  ctx.fillStyle = fillCol === BRAND.surfaceModal ? grad : fillCol;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, radius);
  ctx.fill();

  // Inner subtle cyan rim
  ctx.strokeStyle = BRAND.cyanRim;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6, Math.max(4, radius - 2));
  ctx.stroke();

  // Subtle vertical pinstripe scorelines (start screen badge DNA)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8, Math.max(4, radius - 3));
  ctx.clip();
  ctx.strokeStyle = BRAND.pinstripe;
  ctx.lineWidth = 1;
  for (let rx = r.x + 16; rx < r.x + r.w - 8; rx += 14) {
    ctx.beginPath();
    ctx.moveTo(rx, r.y + 4);
    ctx.lineTo(rx, r.y + r.h - 4);
    ctx.stroke();
  }
  ctx.restore();

  // Outer border
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, radius);
  ctx.stroke();

  // 4 Corner Brass Rivets
  const inset = Math.min(10, Math.min(r.w, r.h) * 0.1);
  const studs = [
    [r.x + inset, r.y + inset],
    [r.x + r.w - inset, r.y + inset],
    [r.x + inset, r.y + r.h - inset],
    [r.x + r.w - inset, r.y + r.h - inset],
  ];
  ctx.fillStyle = BRAND.stud;
  for (const [sx, sy] of studs) {
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draws a standardized tactile arcade button with 3px darker bottom lip and top rim specular glow.
 */
export function drawArcadeButton(
  ctx: CanvasRenderingContext2D,
  r: ButtonRect,
  iconOrText: string,
  variantOrColor: 'gold' | 'dark' | string = 'gold',
  fontSize = 22
): void {
  const isDark = variantOrColor === 'dark';
  const lipH = 3;
  const faceH = r.h - lipH;

  // Bottom lip (3D extruded shadow)
  ctx.fillStyle = !isDark ? BRAND.goldLip : '#120F1A';
  ctx.beginPath();
  ctx.roundRect(r.x, r.y + lipH, r.w, faceH, 12);
  ctx.fill();

  // Button Face
  if (!isDark) {
    const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + faceH);
    grad.addColorStop(0, BRAND.goldLight);
    grad.addColorStop(1, BRAND.gold);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = BRAND.surfaceRaised;
  }
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, faceH, 12);
  ctx.fill();

  // Top specular highlight
  ctx.strokeStyle = !isDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const cx = r.x + r.w / 2;
  const cy = r.y + faceH / 2;
  const col = isDark ? BRAND.cream : (variantOrColor.startsWith('#') || variantOrColor.startsWith('rgb') ? variantOrColor : BRAND.umber);

  if (iconOrText === 'HOME') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(0, -8);
    ctx.lineTo(10, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(-7, 2, 14, 8.5);
    ctx.stroke();
    ctx.fillRect(-2, 5, 4, 5.5);
    ctx.restore();
  } else {
    ctx.fillStyle = col;
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconOrText, cx, cy);
  }
}

/**
 * Draws a championship ribbon banner (e.g. for dismissal or street alert).
 */
export function drawArcadeRibbon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  w: number,
  h: number,
  text: string,
  bg = BRAND.crimson,
  border = BRAND.gold,
  textColor = BRAND.goldLight
): void {
  const rx = cx - w / 2;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(rx, y, w, h, 5);
  ctx.fill();

  ctx.strokeStyle = border;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.font = `bold 10px monospace`;
  ctx.fillText(text, cx, y + h / 2);
}
