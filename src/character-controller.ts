/**
 * character-controller.ts - Controls an individual 3D character instance:
 * manages AnimationMixer transitions, cross-fades, yaw, scaling, and positioning.
 */

import * as THREE from 'three';
import { CONFIG } from './config.ts';
import { findBone, type LoadedCharacterInstance } from './model-loader.ts';

export class CharacterController3D {
  public group: THREE.Group;
  public instance: LoadedCharacterInstance;
  public currentActionName = '';
  public configScale: number;
  public yaw: number;
  public isLeftHanded: boolean;
  public isBatter: boolean;
  private currentAction: THREE.AnimationAction | null = null;
  private onFinishedCallback: (() => void) | null = null;
  private readonly onMixerFinished = () => {
    if (this.onFinishedCallback) {
      const cb = this.onFinishedCallback;
      this.onFinishedCallback = null;
      cb();
    } else if (this.currentActionName !== 'idle') {
      this.playIdle();
    }
  };

  constructor(
    instance: LoadedCharacterInstance,
    options: { yaw?: number; scale?: number; isLeftHanded?: boolean; isBatter?: boolean } = {}
  ) {
    this.instance = instance;
    this.group = instance.group;
    this.yaw = options.yaw ?? 0;
    this.configScale = options.scale ?? 1.0;
    this.isLeftHanded = options.isLeftHanded ?? false;
    this.isBatter = options.isBatter ?? false;

    this.applyTransform();
    this.instance.mixer.addEventListener('finished', this.onMixerFinished);
  }

  public applyTransform(depthScale = 1.0): void {
    // 200 world units tall * configScale * depthScale
    const s = (200 * this.configScale * depthScale) / this.instance.baseHeight;
    this.group.scale.set(this.isLeftHanded ? -s : s, s, s);
    this.group.rotation.y = this.yaw;
  }

  public setPosition(worldX: number, worldY: number, z = 0): void {
    // Fielder y varies slightly for depth, and scale with a depth factor by y
    const depthScale = Math.max(0.7, 1.0 + (worldY - 690) * 0.0012);
    this.applyTransform(depthScale);
    const depthZ = z !== 0 ? z : (worldY - 690) * 0.45;
    this.group.position.set(worldX, 800 - worldY, depthZ);
  }

  public getBone2DPosition(boneName: string): { x: number; y: number } | null {
    const bone = findBone(this.group, boneName);
    if (!bone) return null;
    this.group.updateMatrixWorld(true);
    const pos = new THREE.Vector3();
    bone.getWorldPosition(pos);
    return { x: pos.x, y: 800 - pos.y };
  }

  public setYaw(yaw: number): void {
    this.yaw = yaw;
    this.group.rotation.y = yaw;
  }

  public playClip(
    name: string,
    options: {
      loop?: boolean;
      timeScale?: number;
      startTime?: number;
      crossFadeDuration?: number;
      onFinished?: () => void;
    } = {}
  ): void {
    const nextAction = this.instance.actions.get(name);
    if (!nextAction) return;

    const crossFade = options.crossFadeDuration ?? 0.15;
    this.onFinishedCallback = options.onFinished ?? null;

    if (this.currentAction && this.currentAction !== nextAction) {
      nextAction.reset();
      nextAction.enabled = true;
      if (options.startTime !== undefined) nextAction.time = options.startTime;
      nextAction.setEffectiveTimeScale(options.timeScale ?? 1.0);
      nextAction.setEffectiveWeight(1.0);

      if (options.loop) {
        nextAction.setLoop(THREE.LoopRepeat, Infinity);
        nextAction.clampWhenFinished = false;
      } else {
        nextAction.setLoop(THREE.LoopOnce, 1);
        nextAction.clampWhenFinished = true;
      }

      this.currentAction.crossFadeTo(nextAction, crossFade, true);
      nextAction.play();
    } else {
      nextAction.reset();
      if (options.startTime !== undefined) nextAction.time = options.startTime;
      nextAction.setEffectiveTimeScale(options.timeScale ?? 1.0);
      nextAction.setEffectiveWeight(1.0);

      if (options.loop) {
        nextAction.setLoop(THREE.LoopRepeat, Infinity);
        nextAction.clampWhenFinished = false;
      } else {
        nextAction.setLoop(THREE.LoopOnce, 1);
        nextAction.clampWhenFinished = true;
      }

      nextAction.play();
    }

    this.currentAction = nextAction;
    this.currentActionName = name;
  }

  public playStance(): void {
    if (this.instance.actions.has('battingStance')) {
      this.playClip('battingStance', { loop: true, timeScale: 1.0, crossFadeDuration: 0.25 });
    } else {
      this.playIdle(false);
    }
  }

  public playIdle(randomOffset = true): void {
    if (this.isBatter && this.instance.actions.has('battingStance')) {
      this.playStance();
      return;
    }
    this.playClip('idle', { loop: true, timeScale: 1.0, crossFadeDuration: 0.25 });
    if (randomOffset && this.currentAction) {
      const clip = this.currentAction.getClip();
      this.currentAction.time = Math.random() * (clip?.duration ?? 1.0);
    }
  }

  public playRun(): void {
    this.playClip('run', { loop: true, crossFadeDuration: 0.15 });
  }

  public playPitch(startTime = 0.0, timeScale = 1.9, onFinished?: () => void): void {
    this.playClip('pitch', {
      loop: false,
      startTime,
      timeScale,
      crossFadeDuration: 0.1,
      onFinished: () => {
        this.playIdle(false);
        if (onFinished) onFinished();
      },
    });
  }

  public playSwing(
    startTime = CONFIG.swingStartOffset,
    timeScale = CONFIG.swingTimeScale,
    clipName = 'swing',
    onFinished?: () => void
  ): void {
    const targetClip = this.instance.actions.has(clipName) ? clipName : 'swing';
    this.playClip(targetClip, {
      loop: false,
      startTime,
      timeScale,
      crossFadeDuration: 0.04,
      onFinished: () => {
        this.playIdle(false);
        if (onFinished) onFinished();
      },
    });
  }

  public playDefeated(): void {
    this.playClip('defeated', { loop: false, crossFadeDuration: 0.2 });
  }

  public playCheer(): void {
    this.playClip('cheer', { loop: false, crossFadeDuration: 0.15 });
  }

  public playClap(): void {
    this.playClip('clap', { loop: false, crossFadeDuration: 0.15 });
  }

  public playDive(onFinished?: () => void): void {
    this.playClip('dive', { loop: false, crossFadeDuration: 0.15, onFinished });
  }

  public playSlide(onFinished?: () => void): void {
    this.playClip('slide', { loop: false, crossFadeDuration: 0.15, onFinished });
  }

  public update(dt: number): void {
    this.instance.mixer.update(dt);
  }

  public dispose(): void {
    this.instance.mixer.removeEventListener('finished', this.onMixerFinished);
    this.instance.mixer.stopAllAction();
    this.instance.mixer.uncacheRoot(this.group);
    this.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose();
      const tex = mesh.userData.texture as THREE.Texture | undefined;
      tex?.dispose();
      const origMap = mesh.userData.origMap as THREE.Texture | undefined;
      origMap?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        (m as THREE.MeshBasicMaterial)?.map?.dispose();
        m?.dispose();
      });
    });
    this.group.parent?.remove(this.group);
  }
}
