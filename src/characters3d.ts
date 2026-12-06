/**
 * characters3d.ts - Three.js WebGL scene coordinator for 3D Mixamo characters,
 * Orthographic camera projection matching 2D world units, and game state animation driver.
 */

import * as THREE from 'three';
import { CONFIG } from './config.ts';
import { load3DAssets, instantiateCharacter } from './model-loader.ts';
import { CharacterController3D } from './character-controller.ts';
import { getStoredProfile, applyProfileTo3D, type BatterProfile, JERSEY_PRESETS } from './profile.ts';
import { Characters3DDebugger } from './characters3d-debug.ts';
import { BattingFootworkController } from './batting-strokes.ts';
import type { CameraViewport } from './render.ts';
import type { DeliveryResult, GameState } from './types.ts';

export class Characters3DManager {
  public renderer: THREE.WebGLRenderer | null = null;
  public scene = new THREE.Scene();
  public camera = new THREE.OrthographicCamera(0, 1600, 800, 0, -2000, 2000);
  public characters = new Map<string, CharacterController3D>();
  public isReady = false;
  public loadError: string | null = null;
  public webglUnavailable = false;
  public isDressingRoom = false;
  public isDraggingBatter = false;
  public shouldAutoRotate?: () => boolean;
  private isInitializing = false;
  private prevStateKind = '';
  private prevBowlerPhase = '';
  private prevIsSwinging = false;
  private bowlerRunStartX = 0;
  private loggedBowlerBone = false;
  private footwork = new BattingFootworkController();
  private dbg = new Characters3DDebugger();
  private lastW = 0;
  private lastH = 0;
  private lastDpr = 0;

  constructor(canvas: HTMLCanvasElement) {
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      this.webglUnavailable = true;
      return;
    }
    this.camera.position.set(0, 0, 500); this.camera.lookAt(0, 0, 0);
    const sunLight = new THREE.DirectionalLight(0xfff4e6, 1.3); sunLight.position.set(-700, 400, 600);
    const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.2); keyLight.position.set(0, 300, 400);
    this.scene.add(sunLight, keyLight, new THREE.AmbientLight(0xffffff, 0.75));
    void this.init();
  }

  public retryLoad(): void {
    if (!this.isReady && !this.isInitializing && !this.webglUnavailable) void this.init();
  }

  private async init(): Promise<void> {
    this.isInitializing = true; this.loadError = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await load3DAssets();
        this.spawnCharacters();
        this.isReady = true; this.isInitializing = false;
        return;
      } catch (err) {
        console.error(`[3D] Load attempt ${attempt}/3 failed:`, err);
        if (attempt < 3) await new Promise((r) => setTimeout(r, 700 * Math.pow(2, attempt - 1)));
      }
    }
    this.isInitializing = false;
    this.loadError = "Couldn't load players. Check your connection.";
  }

  private spawnCharacters(): void {
    const l = CONFIG.layout;
    const c3d = CONFIG.characters3D;
    const cols = CONFIG.colors3D;

    const profile = getStoredProfile();
    const jerseyCol = JERSEY_PRESETS[profile.jerseyIndex]?.color || cols.batter;
    const batterInst = instantiateCharacter(jerseyCol, { withBat: true, withCap: false, modelType: 'batter' });
    const batter = new CharacterController3D(batterInst, { yaw: c3d.batter.yaw, scale: c3d.batter.scale, isLeftHanded: c3d.batter.isLeftHanded, isBatter: true });
    applyProfileTo3D(batter.group, profile);
    batter.setPosition(l.batter.x, l.batter.y, 0);
    batter.playStance();
    this.footwork.cacheSpineBone(batter.group);
    this.characters.set('batter', batter);
    this.scene.add(batter.group);

    const bowlerInst = instantiateCharacter(cols.bowler, { withBat: false, withCap: false, modelType: 'bowler' });
    const bowler = new CharacterController3D(bowlerInst, { yaw: c3d.bowler.yaw, scale: c3d.bowler.scale, isBatter: false });
    bowler.setPosition(l.bowler.x, l.bowler.y, 0);
    bowler.playIdle(true);
    this.bowlerRunStartX = l.bowler.x + 35;
    this.characters.set('bowler', bowler);
    this.scene.add(bowler.group);
  }

  public applyCustomization(profile: BatterProfile): void {
    const batter = this.characters.get('batter');
    if (batter) applyProfileTo3D(batter.group, profile);
  }

  public setDressingRoomMode(active: boolean, cam?: CameraViewport): void {
    this.isDressingRoom = active;
    const batter = this.characters.get('batter'), bowler = this.characters.get('bowler');
    if (!batter) return;
    if (bowler) bowler.group.visible = !active;
    if (active) {
      batter.group.visible = true; this.updateDressingRoomBatter(cam); batter.setYaw(0); batter.playIdle(true);
    } else {
      batter.configScale = CONFIG.characters3D.batter.scale; batter.setYaw(CONFIG.characters3D.batter.yaw);
      batter.setPosition(CONFIG.layout.batter.x, CONFIG.layout.batter.y, 0); batter.playStance();
    }
  }

  public updateDressingRoomBatter(cam?: CameraViewport): void {
    const batter = this.characters.get('batter');
    if (!batter || !cam) return;
    const stage = typeof document !== 'undefined' ? document.querySelector('.dr-stage') : null;
    if (stage) {
      const rect = stage.getBoundingClientRect();
      const isPort = rect.height < 210 || cam.cssHeight > cam.cssWidth;
      const worldX = cam.worldLeft + (rect.left + rect.width / 2) / cam.scale;
      const worldY = cam.worldTop + (rect.bottom - (isPort ? 20 : 31)) / cam.scale;
      batter.setPosition(worldX, worldY, 0);
    } else {
      batter.setPosition(cam.worldLeft + (cam.cssWidth / 2) / cam.scale, 690, 0);
    }
    batter.configScale = CONFIG.characters3D.batter.scale;
  }

  public rotateBatter(deltaYaw: number): void {
    const batter = this.characters.get('batter');
    if (!batter) return;
    batter.setYaw(batter.yaw + deltaYaw);
  }

  public triggerBatterShot(outcome?: DeliveryResult | null): void {
    const batter = this.characters.get('batter');
    if (!batter) return;
    const cfg = this.footwork.triggerStroke(outcome?.outcome, outcome?.timingRating);
    batter.playSwing(cfg.startOffset, cfg.timeScale, cfg.clipName);
  }

  public update(dt: number, state: GameState): void {
    if (!this.isReady) return;

    const batter = this.characters.get('batter');
    if (this.isDressingRoom) {
      batter?.update(dt);
      const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const canRotate = this.shouldAutoRotate ? this.shouldAutoRotate() : !this.isDraggingBatter;
      if (canRotate && !reduced) this.rotateBatter(dt * 0.4);
      return;
    }

    if (batter) this.footwork.update(dt, batter.group);
    this.characters.forEach((char) => char.update(dt));
    this.syncGameState(state);
    this.attachBallToBowlerHand(state);
  }

  private attachBallToBowlerHand(state: GameState): void {
    const bowler = this.characters.get('bowler');
    if (state.state !== 'BOWLING' || state.isBallReleased || !bowler) return;
    const handPos = bowler.getBone2DPosition('mixamorig:RightHand') || bowler.getBone2DPosition('RightHand');
    if (!handPos) return;
    if (!this.loggedBowlerBone) {
      const bone = bowler.instance.group.getObjectByName('mixamorigRightHand') ||
        bowler.instance.group.getObjectByName('mixamorig:RightHand');
      console.log(`[3D] Attached ball to bowler bone: "${bone?.name ?? 'mixamorig:RightHand'}"`);
      this.loggedBowlerBone = true;
    }
    state.ball.x = handPos.x; state.ball.y = handPos.y; state.ball.active = true;
  }

  private syncGameState(state: GameState): void {
    const batter = this.characters.get('batter');
    const bowler = this.characters.get('bowler');

    if (state.state === 'BOWLING') {
      if (this.prevStateKind !== 'BOWLING') {
        bowler?.playRun();
        batter?.playStance();
        this.footwork.resetFootwork();
      }
      if (!state.isSwinging && batter && batter.currentActionName !== 'battingStance' && batter.currentActionName !== 'swing') {
        batter.playStance();
        this.footwork.resetFootwork();
      }
      if (state.bowlerPhase === 'RUN_UP' && bowler) {
        const t = Math.min(1, state.bowlerTimer / 0.55);
        bowler.setPosition(this.bowlerRunStartX + (CONFIG.layout.bowler.x - this.bowlerRunStartX) * t, CONFIG.layout.bowler.y, 0);
      } else if (state.bowlerPhase === 'DELIVERY' && this.prevBowlerPhase !== 'DELIVERY') {
        bowler?.setPosition(CONFIG.layout.bowler.x, CONFIG.layout.bowler.y, 0);
        bowler?.playPitch(0.0, 1.9, () => { bowler?.playIdle(false); });
      }
    } else if (this.prevStateKind === 'BOWLING') {
      bowler?.setPosition(CONFIG.layout.bowler.x, CONFIG.layout.bowler.y, 0); bowler?.playIdle(false);
    }

    if (state.isSwinging && !this.prevIsSwinging) {
      const cfg = this.footwork.triggerStroke(state.lastResult?.outcome, state.lastResult?.timingRating);
      batter?.playSwing(cfg.startOffset, cfg.timeScale, cfg.clipName);
    }

    if ((state.state === 'RESULT' || state.state === 'GAME_OVER') && state.lastResult && this.prevStateKind !== 'RESULT' && this.prevStateKind !== 'GAME_OVER') {
      const outcome = state.lastResult.outcome;
      if (state.milestonePopup?.active) {
        batter?.playCheer();
      } else if (outcome === 'MISS' || outcome === 'BOWLED') {
        batter?.playDefeated(); bowler?.playCheer();
      } else if (outcome === 'SIX' || outcome === 'FOUR') {
        batter?.playCheer(); bowler?.playIdle(false);
      } else if (outcome === 'WINDOW' || outcome === 'CAR_GLASS' || outcome === 'SCOOTER' || outcome === 'AC_UNIT' || outcome === 'NEWSPAPER') {
        batter?.playDefeated(); bowler?.playIdle(false);
      } else {
        batter?.playStance(); bowler?.playIdle(false);
      }
    }

    this.prevStateKind = state.state;
    this.prevBowlerPhase = state.bowlerPhase;
    this.prevIsSwinging = state.isSwinging;
  }

  public render(cam: CameraViewport, shakeOffset?: { x: number; y: number }): void {
    if (!this.isReady || !this.renderer) return;
    if (this.lastW !== cam.cssWidth || this.lastH !== cam.cssHeight || this.lastDpr !== cam.dpr) {
      this.lastW = cam.cssWidth; this.lastH = cam.cssHeight; this.lastDpr = cam.dpr;
      this.renderer.setPixelRatio(cam.dpr); this.renderer.setSize(cam.cssWidth, cam.cssHeight, false);
    }
    if (this.isDressingRoom) this.updateDressingRoomBatter(cam);
    const sx = (shakeOffset?.x || 0) / cam.scale, sy = (shakeOffset?.y || 0) / cam.scale;
    this.camera.left = cam.worldLeft - sx; this.camera.right = cam.worldLeft + cam.visibleWorldWidth - sx;
    this.camera.top = CONFIG.world.height - cam.worldTop + sy; this.camera.bottom = -cam.worldTop + sy;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }

  public get selectedDebugChar(): string { return this.dbg.selectedChar; }
  public handleDebugKey(code: string): boolean { return this.dbg.handleKey(code, this.characters); }
  public cycleDebugCharacter(): void { this.dbg.cycleCharacter(); }
  public nudgeDebugCharacter(dx: number, dy: number, dYaw: number): void { this.dbg.nudge(dx, dy, dYaw, this.characters); }
}
