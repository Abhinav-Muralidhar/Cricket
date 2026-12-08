import { isIOS, shouldShowInstallButton } from './pwa.ts';
import { getHudButtonRects } from './hud.ts';
import { getLoadRetryRect } from './render.ts';

export interface InputHandlers {
  onAction: () => void;
  onDebugToggle: () => void;
  onPreviewToggle: () => void;
  onCycleTarget?: () => void;
  onNudgeTarget?: (dx: number, dy: number, dw: number, dh: number) => void;
  onTogglePoseEditor?: () => void;
  onCycleEditorCharacter?: () => void;
  onStepKeyframe?: (dir: -1 | 1) => void;
  isPoseEditorActive?: () => boolean;
  onDebugKey?: (code: string) => boolean;
  onCycle3DCharacter?: () => void;
  onNudge3DCharacter?: (dx: number, dy: number, dYaw: number) => void;
  onAudioToggle?: () => void;
  onFullscreenToggle?: () => void;
  onSettingsToggle?: () => void;
  onSettingsPointer?: (clientX: number, clientY: number) => boolean;
  isSettingsHover?: (clientX: number, clientY: number) => boolean;
  onGuidePointer?: (clientX: number, clientY: number) => boolean;
  isGuideHover?: (clientX: number, clientY: number) => boolean;
  onInstallClick?: () => void;
  is3DMode?: () => boolean;
  isTitleOrGameOver?: () => boolean;
  onAuthorClick?: () => void;
  onGameOverPointer?: (clientX: number, clientY: number) => boolean;
  isGameOverHover?: (clientX: number, clientY: number) => boolean;
  onMilestonePointer?: (clientX: number, clientY: number) => boolean;
  onMilestoneDismiss?: () => boolean;
  onTestMilestone?: () => void;
  isDebugActive?: () => boolean;
  canRetry3DLoad?: () => boolean;
  onRetry3DLoad?: () => void;
}

export class InputManager {
  private handlers: InputHandlers;
  private canvas: HTMLCanvasElement;
  private onPointerDown!: (e: PointerEvent) => void;
  private onPointerMove!: (e: PointerEvent) => void;
  private onContextMenu = (e: MouseEvent) => e.preventDefault();
  private onKeyDown!: (e: KeyboardEvent) => void;

  constructor(canvas: HTMLCanvasElement, handlers: InputHandlers) {
    this.canvas = canvas;
    this.handlers = handlers;
    this.setupListeners();
  }

  private setupListeners(): void {
    this.onPointerDown = (e: PointerEvent) => {
      if (this.handlers.isPoseEditorActive?.()) return;

      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.clientX - rect.left, clientY = e.clientY - rect.top;
      const isTitleOrOver = !!this.handlers.isTitleOrGameOver?.();
      const showFs = !isIOS();
      const hudRects = getHudButtonRects({ cssWidth: rect.width, cssHeight: rect.height });
      const inHit = (r: { x: number; y: number; w: number; h: number }, pad = 8) =>
        clientX >= r.x - pad && clientX <= r.x + r.w + pad && clientY >= r.y - pad && clientY <= r.y + r.h + pad;

      if (this.handlers.canRetry3DLoad?.() && inHit(getLoadRetryRect({ cssWidth: rect.width, cssHeight: rect.height }), 4)) {
        this.handlers.onRetry3DLoad?.(); return;
      }

      if (isTitleOrOver && showFs && inHit(hudRects.fullscreen)) {
        this.handlers.onFullscreenToggle?.(); return;
      }

      if (this.handlers.onGuidePointer?.(clientX, clientY)) return;
      if (this.handlers.onSettingsPointer?.(clientX, clientY)) return;
      if (this.handlers.onMilestonePointer?.(clientX, clientY)) return;
      if (this.handlers.onGameOverPointer?.(clientX, clientY)) return;

      if (this.handlers.isTitleOrGameOver?.()) {
        if (shouldShowInstallButton() && inHit(hudRects.install, 10)) {
          this.handlers.onInstallClick?.();
        } else if (inHit(hudRects.author, 0)) {
          this.handlers.onAuthorClick?.();
        }
        return;
      }

      this.handlers.onAction();
    };
    this.canvas.addEventListener('pointerdown', this.onPointerDown);

    this.onPointerMove = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.clientX - rect.left, clientY = e.clientY - rect.top;
      const isTitleOrOver = !!this.handlers.isTitleOrGameOver?.();
      const showFs = !isIOS();
      const hudRects = getHudButtonRects({ cssWidth: rect.width, cssHeight: rect.height });
      const inBox = (r: { x: number; y: number; w: number; h: number }, pad = 6) =>
        clientX >= r.x - pad && clientX <= r.x + r.w + pad && clientY >= r.y - pad && clientY <= r.y + r.h + pad;

      const isRetry = !!this.handlers.canRetry3DLoad?.() && inBox(getLoadRetryRect({ cssWidth: rect.width, cssHeight: rect.height }), 4);
      const isFs = isTitleOrOver && showFs && inBox(hudRects.fullscreen);
      const isAuthor = isTitleOrOver && inBox(hudRects.author, 0);
      const isInstall = isTitleOrOver && shouldShowInstallButton() && inBox(hudRects.install);
      const isOver = !!this.handlers.isGameOverHover?.(clientX, clientY);
      const isSet = !!this.handlers.isSettingsHover?.(clientX, clientY);
      const isGd = !!this.handlers.isGuideHover?.(clientX, clientY);

      this.canvas.style.cursor = isRetry || isFs || isAuthor || isInstall || isOver || isSet || isGd ? 'pointer' : 'default';
    };
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);

    this.onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const inPoseEditor = !!this.handlers.isPoseEditorActive?.();

      if (e.code === 'KeyM') { e.preventDefault(); this.handlers.onAudioToggle?.(); return; }
      if (e.code === 'KeyF') { if (isIOS()) return; e.preventDefault(); this.handlers.onFullscreenToggle?.(); return; }
      if (e.code === 'KeyE') { e.preventDefault(); this.handlers.onTogglePoseEditor?.(); return; }
      if (e.code === 'KeyC') { if (!this.handlers.isDebugActive?.()) return; e.preventDefault(); this.handlers.onTestMilestone?.(); return; }

      if (inPoseEditor) {
        if (e.code === 'Tab') { e.preventDefault(); this.handlers.onCycleEditorCharacter?.(); }
        else if (e.code === 'ArrowLeft') { e.preventDefault(); this.handlers.onStepKeyframe?.(-1); }
        else if (e.code === 'ArrowRight') { e.preventDefault(); this.handlers.onStepKeyframe?.(1); }
        return;
      }

      if (this.handlers.onDebugKey?.(e.code)) { e.preventDefault(); return; }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (this.handlers.onMilestoneDismiss?.()) { e.preventDefault(); return; }
      }
      if (e.code === 'Space') { e.preventDefault(); this.handlers.onAction(); }
      else if (e.code === 'KeyD') { e.preventDefault(); this.handlers.onDebugToggle(); }
      else if (e.code === 'KeyP') { e.preventDefault(); this.handlers.onPreviewToggle(); }
      else if (e.code === 'Tab' || e.code === 'KeyT') {
        e.preventDefault();
        if (this.handlers.is3DMode?.() && this.handlers.onCycle3DCharacter) this.handlers.onCycle3DCharacter();
        else if (this.handlers.onCycleTarget) this.handlers.onCycleTarget();
      } else if (e.code.startsWith('Arrow')) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        if (this.handlers.is3DMode?.() && this.handlers.onNudge3DCharacter) {
          let dx = 0, dy = 0, dYaw = 0;
          if (e.altKey) {
            if (e.code === 'ArrowLeft') dYaw = -0.05 * step;
            else if (e.code === 'ArrowRight') dYaw = 0.05 * step;
          } else {
            if (e.code === 'ArrowLeft') dx = -2 * step; else if (e.code === 'ArrowRight') dx = 2 * step;
            else if (e.code === 'ArrowUp') dy = -2 * step; else if (e.code === 'ArrowDown') dy = 2 * step;
          }
          this.handlers.onNudge3DCharacter(dx, dy, dYaw);
        } else if (this.handlers.onNudgeTarget) {
          let dx = 0, dy = 0, dw = 0, dh = 0;
          if (e.altKey) {
            if (e.code === 'ArrowLeft') dw = -step; else if (e.code === 'ArrowRight') dw = step;
            else if (e.code === 'ArrowUp') dh = -step; else if (e.code === 'ArrowDown') dh = step;
          } else {
            if (e.code === 'ArrowLeft') dx = -step; else if (e.code === 'ArrowRight') dx = step;
            else if (e.code === 'ArrowUp') dy = -step; else if (e.code === 'ArrowDown') dy = step;
          }
          this.handlers.onNudgeTarget(dx, dy, dw, dh);
        }
      }
    };
    window.addEventListener('keydown', this.onKeyDown);
  }

  public dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('keydown', this.onKeyDown);
  }
}
