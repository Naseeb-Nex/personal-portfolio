/**
 * lilpix 3D Robot Scene Manager (Pure Three.js)
 *
 * Adapted from lilpix (https://github.com/0xdhrv/lilpix / https://lilpix.dhrv.pw/)
 * Original work Copyright (c) 2026 Dhruv Suthar
 * Licensed under the MIT License:
 * https://github.com/0xdhrv/lilpix/blob/main/LICENSE
 */

import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  eyeGrids,
  ledsFor,
  type ExpressionName,
  type Leds,
} from './expressions';
import { RobotEmotionStateMachine } from './emotionStateMachine';

const DEPTH = 12;
const FRONT = DEPTH / 2; // 6
const INK = '#000000';
const EYE = '#f2f2f2';

const SLOTS = [-6.16, -3.5, -0.88];
const EYES = [-2.58, 2.65];
const PIXEL = 0.86;
const EYES_Y = -0.95;

const EAR_HX = 17.7 / 2;
const VENTS = Array.from({ length: 11 }, (_, i) => (i - 5) * 0.73);

// Rotation clamps: +/-42 deg yaw (~0.7330 rad), +/-25 deg pitch (~0.4363 rad)
const MAX_YAW = (42 * Math.PI) / 180;
const MAX_PITCH = (25 * Math.PI) / 180;

// Eye travel limits inside screen boundary
const LOOK_X = 1.35;
const LOOK_Y = 0.95;

const MAX_PIXELS = 96;
const LED_GLOW = 2.4;

// Frame body cleanly with breathing room for pointer rotation (+~8% closer vs 25x24).
const FIT_WIDTH = 23.2;
const FIT_HEIGHT = 22.3;
const VIEW = new Vector3(16, 9, 44).normalize();

export interface RobotSceneOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  /** Disable the autonomous emotion machine + pointer tracking (manifesto scroll drive). */
  manualMode?: boolean;
  /** Optional LED override applied on top of the expression's LEDs. */
  ledOverride?: Leds | null;
}

export class RobotScene {
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;

  private scene: Scene;
  private camera: PerspectiveCamera;
  private renderer: WebGLRenderer;
  private ambientLight: AmbientLight;
  private keyLight: DirectionalLight;
  private fillLight: DirectionalLight;
  private rimLight: DirectionalLight;
  private spectrumRimLight: DirectionalLight;
  private accentRimLight: DirectionalLight;

  private bodyGroup: Group;
  private eyesGroup: Group;
  private eyeMesh: InstancedMesh;
  private ledMaterials: MeshStandardMaterial[] = [];
  private dummy: Object3D;

  private currentExpression: ExpressionName = 'neutral';
  private pendingExpression: ExpressionName | null = null;
  private hasInitialExpression = false;
  private emotionMachine = new RobotEmotionStateMachine();

  // Smoothing & tracking state
  public currentTurn = { x: 0, y: 0 };
  public targetTurn = { x: 0, y: 0 };
  public currentLook = { x: 0, y: 0 };
  public targetLook = { x: 0, y: 0 };
  private currentScale = 1;
  private currentFloatSpeed = 2.0;
  private currentFloatAmp = 0.35;
  private floatPhase = 0;
  private currentPitchOffset = 0;
  private currentAngryIntensity = 0;
  private currentBodyRoll = 0;
  private currentBodyYaw = 0;
  private currentBodyPitch = 0;

  private lastPointerPos: { x: number; y: number } | null = null;
  private lastPointerTime = performance.now();
  private lastTime = performance.now();
  private animationFrameId = 0;
  private isDisposed = false;
  private isPaused = false;
  private prefersReducedMotion = false;
  private manualMode = false;
  private pointerTurnOffset = { x: 0, y: 0 };
  private pointerLookOffset = { x: 0, y: 0 };
  private ledOverride: Leds | null = null;
  private resizeObserver?: ResizeObserver;

  private scratchColor = new Color();

  constructor(options: RobotSceneOptions) {
    this.canvas = options.canvas;
    this.container = options.container;
    this.manualMode = options.manualMode ?? false;
    this.ledOverride = options.ledOverride ?? null;

    this.checkReducedMotion();

    // Scene
    this.scene = new Scene();

    // Camera
    this.camera = new PerspectiveCamera(35, 1, 0.1, 1000);
    this.updateCameraFit();

    // Renderer (transparent background so xylophone scene shows behind)
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    // Lights
    this.ambientLight = new AmbientLight(0xffffff, 0.35);
    this.scene.add(this.ambientLight);

    this.keyLight = new DirectionalLight(0xffffff, 1.6);
    this.keyLight.position.set(10, 18, 14);
    this.scene.add(this.keyLight);

    this.fillLight = new DirectionalLight(0xd4e2ff, 0.6);
    this.fillLight.position.set(-12, -4, 10);
    this.scene.add(this.fillLight);

    // Back/edge rim lights so dark robot silhouette pops against pure #000000 background
    this.rimLight = new DirectionalLight(0xe8f0ff, 2.2);
    this.rimLight.position.set(-12, 16, -16);
    this.scene.add(this.rimLight);

    this.spectrumRimLight = new DirectionalLight(0x8a3dff, 1.8);
    this.spectrumRimLight.position.set(-16, -6, -12);
    this.scene.add(this.spectrumRimLight);

    this.accentRimLight = new DirectionalLight(0xffb8ee, 1.2);
    this.accentRimLight.position.set(16, -10, -14);
    this.scene.add(this.accentRimLight);

    // Dummy for instancing
    this.dummy = new Object3D();

    // Robot assembly
    this.bodyGroup = new Group();
    this.eyesGroup = new Group();

    // Meshes
    this.createBodyMeshes();
    this.eyeMesh = this.createEyePixels();
    this.eyesGroup.add(this.eyeMesh);
    this.eyesGroup.position.set(0, EYES_Y, FRONT + 0.12);
    this.bodyGroup.add(this.eyesGroup);

    this.createLeds();

    this.scene.add(this.bodyGroup);

    // Initial expression (square eyes)
    this.setExpression('neutral');

    if (this.ledOverride) {
      this.updateLeds(this.ledOverride, performance.now() / 1000, 1 / 60);
    }

    // Events & Observers
    this.bindEvents();
    this.onResize();

    // Expose test hook for verification in Playwright
    if (typeof window !== 'undefined') {
      (window as unknown as { __HERO_ROBOT__: unknown }).__HERO_ROBOT__ = {
        getTurn: () => ({ ...this.currentTurn }),
        getTargetTurn: () => ({ ...this.targetTurn }),
        getLook: () => ({ ...this.currentLook }),
        getTargetLook: () => ({ ...this.targetLook }),
        getScale: () => this.currentScale,
        getExpression: () => this.currentExpression,
        getEmotionState: () => this.emotionMachine.getSnapshot(),
        nextExpression: () => this.nextExpression(),
        poke: () => this.poke(),
        notifyXylophoneStrike: () => this.notifyXylophoneStrike(),
        setManualMode: (on: boolean) => this.setManualMode(on),
      };
    }

    // Loop
    this.animate = this.animate.bind(this);
    this.animate(performance.now());
  }

  private checkReducedMotion() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }

  private createBodyMeshes() {
    const shellMaterial = new MeshStandardMaterial({
      color: 0x2d2c2d,
      roughness: 0.55,
      metalness: 0.1,
    });

    // Main body box (15.8 x 15.8 square face)
    const bodyGeometry = new RoundedBoxGeometry(15.8, 15.8, DEPTH, 4, 0.25);
    const bodyMesh = new Mesh(bodyGeometry, shellMaterial);
    this.bodyGroup.add(bodyMesh);

    // Ears / wings box
    const earsGeometry = new RoundedBoxGeometry(17.7, 14, DEPTH - 1, 4, 0.25);
    const earsMesh = new Mesh(earsGeometry, shellMaterial);
    this.bodyGroup.add(earsMesh);

    // Ear vents (left and right)
    const ventGeometry = new BoxGeometry(0.04, 6.7, 0.3);
    const ventMaterial = new MeshStandardMaterial({ color: INK, roughness: 0.9 });

    VENTS.forEach((z) => {
      const rightVent = new Mesh(ventGeometry, ventMaterial);
      rightVent.position.set(EAR_HX + 0.005, 0, z);
      this.bodyGroup.add(rightVent);

      const leftVent = new Mesh(ventGeometry, ventMaterial);
      leftVent.position.set(-EAR_HX - 0.005, 0, z);
      this.bodyGroup.add(leftVent);
    });

    // Screen face
    const screenGeometry = new BoxGeometry(14.2, 9.8, 0.1);
    const screenMaterial = new MeshPhysicalMaterial({
      color: INK,
      roughness: 0.15,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    });
    const screenMesh = new Mesh(screenGeometry, screenMaterial);
    screenMesh.position.set(0, -1.4, FRONT + 0.01);
    this.bodyGroup.add(screenMesh);
  }

  private createEyePixels(): InstancedMesh {
    const pixelGeometry = new PlaneGeometry(PIXEL, PIXEL).translate(0, 0, 0.06);
    const pixelMaterial = new MeshBasicMaterial({
      color: EYE,
      toneMapped: false,
    });
    pixelMaterial.color.multiplyScalar(1.25);

    const instanced = new InstancedMesh(pixelGeometry, pixelMaterial, MAX_PIXELS);
    instanced.frustumCulled = false;
    return instanced;
  }

  private createLeds() {
    const bezelGeometry = new BoxGeometry(1.75, 1.75, 0.1);
    const bezelMaterial = new MeshStandardMaterial({ color: INK, roughness: 0.4 });
    const lensGeometry = new BoxGeometry(1.1, 1.1, 0.06);

    SLOTS.forEach((x, i) => {
      const bezel = new Mesh(bezelGeometry, bezelMaterial);
      bezel.position.set(x, 6.2, FRONT + 0.01);
      this.bodyGroup.add(bezel);

      const lensMaterial = new MeshStandardMaterial({
        color: INK,
        roughness: 0.2,
        toneMapped: false,
      });
      const lens = new Mesh(lensGeometry, lensMaterial);
      lens.position.set(x, 6.2, FRONT + 0.08);
      this.bodyGroup.add(lens);
      this.ledMaterials[i] = lensMaterial;
    });
  }

  public setExpression(name: ExpressionName) {
    if (!this.hasInitialExpression || this.prefersReducedMotion) {
      this.hasInitialExpression = true;
      this.currentExpression = name;
      this.pendingExpression = null;
      this.applyExpressionPixels(name);
      return;
    }

    if (name === this.currentExpression && !this.pendingExpression) return;
    this.pendingExpression = name;
    this.currentExpression = name;
  }

  private applyExpressionPixels(name: ExpressionName) {
    const [left, right] = eyeGrids(name);

    let count = 0;
    [left, right].forEach((rows, eye) => {
      const h = rows.length;
      const w = rows[0].length;
      rows.forEach((row, r) => {
        row.split('').forEach((cell, c) => {
          if (cell !== '#' || count >= MAX_PIXELS) return;
          this.dummy.position.set(
            EYES[eye] + (c - (w - 1) / 2) * PIXEL,
            ((h - 1) / 2 - r) * PIXEL,
            0
          );
          this.dummy.updateMatrix();
          this.eyeMesh.setMatrixAt(count++, this.dummy.matrix);
        });
      });
    });

    this.eyeMesh.count = count;
    this.eyeMesh.instanceMatrix.needsUpdate = true;
  }

  public nextExpression() {
    const next = this.emotionMachine.nextExpression(performance.now());
    this.setExpression(next);
  }

  public poke() {
    const next = this.emotionMachine.onPoke(performance.now());
    if (next !== this.currentExpression) {
      this.setExpression(next);
    }
  }

  public notifyXylophoneStrike() {
    if (this.manualMode) return;
    const next = this.emotionMachine.onXylophoneStrike(performance.now());
    if (next !== this.currentExpression) {
      this.setExpression(next);
    }
  }

  public getExpression(): ExpressionName {
    return this.currentExpression;
  }

  /** Override LEDs without changing the face (e.g. dim/off in idle stage). */
  public setLedOverride(leds: Leds | null) {
    this.ledOverride = leds;
  }

  public getLedOverride(): Leds | null {
    return this.ledOverride;
  }

  /**
   * Drive robot yaw/pitch from a scroll progress value (0..1).
   * Used by Manifesto via a shared mutable ref — called per frame from
   * RobotScene.animate or externally; never triggers React state.
   */
  /** Toggle hero-autonomous behaviour (pointer follow + emotion machine) at runtime. */
  public setManualMode(on: boolean) {
    this.manualMode = on;
    if (on) {
      this.targetTurn.x = 0; this.targetTurn.y = 0;
      this.targetLook.x = 0; this.targetLook.y = 0;
    }
  }

  public isManualMode(): boolean {
    return this.manualMode;
  }

  public setScrollDrive(
    progress: number,
    focus?: { yaw: number; pitch: number; lookX: number; lookY: number } | null,
  ) {
    if (!this.manualMode) return;
    const p = MathUtils.clamp(progress, 0, 1);
    const baseYaw = focus ? focus.yaw : Math.sin(p * Math.PI) * 0.35;
    const basePitch = focus ? focus.pitch : Math.sin(p * Math.PI * 2) * 0.08;
    const baseLookX = focus ? focus.lookX : 0;
    const baseLookY = focus ? focus.lookY : Math.sin(p * Math.PI) * 0.3;
    // subtle pointer look-at on top (25% gain); offsets decay via damp in animate
    const g = 0.25;
    this.targetTurn.y = MathUtils.clamp(baseYaw + this.pointerTurnOffset.y * g, -MAX_YAW, MAX_YAW);
    this.targetTurn.x = MathUtils.clamp(basePitch + this.pointerTurnOffset.x * g, -MAX_PITCH, MAX_PITCH);
    this.targetLook.x = MathUtils.clamp(baseLookX + this.pointerLookOffset.x * g, -LOOK_X, LOOK_X);
    this.targetLook.y = MathUtils.clamp(baseLookY + this.pointerLookOffset.y * g, -LOOK_Y, LOOK_Y);
  }

  private updateCameraFit(forcedWidth?: number, forcedHeight?: number) {
    const width = forcedWidth ?? this.container.clientWidth ?? 400;
    const height = forcedHeight ?? this.container.clientHeight ?? 400;
    const aspect = width / (height || 1);

    const halfV = MathUtils.degToRad(this.camera.fov) / 2;
    const halfH = Math.atan(Math.tan(halfV) * aspect);
    const distance = Math.max(FIT_HEIGHT / 2 / Math.tan(halfV), FIT_WIDTH / 2 / Math.tan(halfH));

    this.camera.position.copy(VIEW).multiplyScalar(distance);
    this.camera.lookAt(0, 0, 0);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Convert client coordinates to normalized coordinates relative to
   * the robot canvas on-screen center, working on full window and while scrolled.
   * Returns normalized proximity (0 = center, 1 = robot edge, >1 = outside).
   */
  private updateLookTarget(clientX: number, clientY: number): number {
    const rect = this.canvas.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const radius = Math.max(rect.width, rect.height) / 2 || 150;
    const proximityNorm = Math.hypot(clientX - centerX, clientY - centerY) / radius;

    if (this.prefersReducedMotion) return proximityNorm;

    const spanX = Math.max(centerX, window.innerWidth - centerX) || (window.innerWidth / 2);
    const spanY = Math.max(centerY, window.innerHeight - centerY) || (window.innerHeight / 2);

    const normX = MathUtils.clamp((clientX - centerX) / spanX, -1, 1);
    const normY = MathUtils.clamp((centerY - clientY) / spanY, -1, 1); // positive pointing up

    // Clamped head rotation: yaw +/-35 deg, pitch +/-25 deg
    this.targetTurn.y = normX * MAX_YAW;
    this.targetTurn.x = -normY * MAX_PITCH;

    // Small eye offset following cursor within screen face
    this.targetLook.x = normX * LOOK_X;
    this.targetLook.y = normY * LOOK_Y;

    return proximityNorm;
  }

  private handlePointerActivity(clientX: number, clientY: number) {
    // Manual (manifesto) mode: subtle pointer look-at blended over the
    // scroll drive — emotion machine stays stage-driven, but the head
    // still follows the cursor. Autonomous mode: original behaviour.
    if (this.manualMode) {
      const nowM = performance.now();
      this.lastPointerPos = { x: clientX, y: clientY };
      this.lastPointerTime = nowM;
      this.updateLookTarget(clientX, clientY);
      this.pointerTurnOffset.x = this.targetTurn.x;
      this.pointerTurnOffset.y = this.targetTurn.y;
      this.pointerLookOffset.x = this.targetLook.x;
      this.pointerLookOffset.y = this.targetLook.y;
      return;
    }
    const now = performance.now();
    const proximityNorm = this.updateLookTarget(clientX, clientY);

    this.lastPointerPos = { x: clientX, y: clientY };
    this.lastPointerTime = now;

    const next = this.emotionMachine.onPointerMove({
      x: clientX,
      y: clientY,
      proximityNorm,
      now,
    });
    if (next !== this.currentExpression) {
      this.setExpression(next);
    }
  }

  private onWindowPointerMove = (e: MouseEvent | PointerEvent) => {
    this.handlePointerActivity(e.clientX, e.clientY);
  };

  private onWindowPointerDown = (e: MouseEvent | PointerEvent) => {
    this.handlePointerActivity(e.clientX, e.clientY);
  };

  private onDocumentMouseLeave = () => {
    this.targetTurn.x = 0;
    this.targetTurn.y = 0;
    this.targetLook.x = 0;
    this.targetLook.y = 0;
    const now = performance.now();
    this.lastPointerTime = now - 3001;
    const next = this.emotionMachine.onPointerLeave(now);
    if (next !== this.currentExpression) {
      this.setExpression(next);
    }
  };

  private onScroll = () => {
    if (this.lastPointerPos) {
      this.updateLookTarget(this.lastPointerPos.x, this.lastPointerPos.y);
    }
  };

  private onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      this.isPaused = true;
    } else {
      this.isPaused = false;
      this.lastTime = performance.now();
      if (!this.animationFrameId) {
        this.animate(performance.now());
      }
    }
  };

  private onClick = () => {
    this.poke();
  };

  private lastResizeW = 0;
  private lastResizeH = 0;
  private lastResizeDpr = 0;

  private onResize = () => {
    if (this.isDisposed) return;
    const width = Math.round(this.container.clientWidth);
    const height = Math.round(this.container.clientHeight);
    if (width === 0 || height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width === this.lastResizeW && height === this.lastResizeH && dpr === this.lastResizeDpr) {
      return;
    }
    this.lastResizeW = width;
    this.lastResizeH = height;
    this.lastResizeDpr = dpr;

    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(dpr);
    this.updateCameraFit(width, height);
    // Render immediately so setSize() never leaves the buffer blank before next rAF
    this.renderer.render(this.scene, this.camera);

    if (this.lastPointerPos) {
      this.updateLookTarget(this.lastPointerPos.x, this.lastPointerPos.y);
    }
  };

  private bindEvents() {
    window.addEventListener('pointermove', this.onWindowPointerMove, { capture: true, passive: true });
    window.addEventListener('pointerdown', this.onWindowPointerDown, { capture: true, passive: true });
    window.addEventListener('mousemove', this.onWindowPointerMove, { capture: true, passive: true });
    document.addEventListener('pointermove', this.onWindowPointerMove, { capture: true, passive: true });
    document.addEventListener('mousemove', this.onWindowPointerMove, { capture: true, passive: true });
    document.addEventListener('mouseleave', this.onDocumentMouseLeave, { passive: true });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('resize', this.onResize, { passive: true });
    this.container.addEventListener('click', this.onClick);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.onResize();
      });
      this.resizeObserver.observe(this.container);
    }
  }

  private unbindEvents() {
    window.removeEventListener('pointermove', this.onWindowPointerMove, { capture: true });
    window.removeEventListener('pointerdown', this.onWindowPointerDown, { capture: true });
    window.removeEventListener('mousemove', this.onWindowPointerMove, { capture: true });
    document.removeEventListener('pointermove', this.onWindowPointerMove, { capture: true });
    document.removeEventListener('mousemove', this.onWindowPointerMove, { capture: true });
    document.removeEventListener('mouseleave', this.onDocumentMouseLeave);
    window.removeEventListener('scroll', this.onScroll);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.onResize);
    this.container.removeEventListener('click', this.onClick);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
  }

  private updateLeds(leds: Leds, t: number, delta: number) {
    const colorAlpha = 1 - Math.exp(-10 * delta);
    this.ledMaterials.forEach((material, i) => {
      let level = 1;
      if (leds.mode === 'breathe') {
        level = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin((t * leds.speed + i * 0.15) * Math.PI * 2));
      } else if (leds.mode === 'blink') {
        level = (t * leds.speed) % 1 < 0.5 ? 1 : 0.06;
      } else if (leds.mode === 'chase') {
        level = Math.floor(t * leds.speed) % 3 === i ? 1 : 0.1;
      }

      if (leds.mode === 'rainbow') {
        this.scratchColor.setHSL((t * leds.speed + i / 3) % 1, 1, 0.5);
      } else {
        this.scratchColor.set(leds.colors[i]);
      }

      material.emissive.lerp(this.scratchColor, colorAlpha);
      material.emissiveIntensity = MathUtils.damp(material.emissiveIntensity, LED_GLOW * level, 12, delta);
    });
  }

  private animate(now: number) {
    if (this.isDisposed || this.isPaused) return;
    this.animationFrameId = requestAnimationFrame(this.animate);

    const delta = Math.min((now - this.lastTime) / 1000, 1 / 30);
    this.lastTime = now;
    const t = now / 1000;

    // Update emotion state machine (handles expiry & idle -> sleepy)
    // Skipped in manual mode — Manifesto drives expression via setExpression on discrete stage crossings.
    if (!this.manualMode) {
      const nextExpr = this.emotionMachine.update(now);
      if (nextExpr !== this.currentExpression) {
        this.setExpression(nextExpr);
      }
    }

    // After ~3s without pointer activity, gently return to neutral
    const isIdle = now - this.lastPointerTime > 3000;
    if (this.manualMode && isIdle) {
      this.pointerTurnOffset.x = MathUtils.damp(this.pointerTurnOffset.x, 0, 3, delta);
      this.pointerTurnOffset.y = MathUtils.damp(this.pointerTurnOffset.y, 0, 3, delta);
      this.pointerLookOffset.x = MathUtils.damp(this.pointerLookOffset.x, 0, 3, delta);
      this.pointerLookOffset.y = MathUtils.damp(this.pointerLookOffset.y, 0, 3, delta);
    }
    if (!this.manualMode && isIdle) {
      this.targetTurn.x = 0;
      this.targetTurn.y = 0;
      this.targetLook.x = 0;
      this.targetLook.y = 0;
    }

    // Smooth blink-swap expression transition & periodic natural blink
    const blinking = t % 4 > 3.85;
    const baseOpenness = this.currentExpression === 'sleepy' ? 0.65 : 1.0;
    if (this.pendingExpression) {
      this.eyesGroup.scale.y = MathUtils.damp(this.eyesGroup.scale.y, 0.04, 26, delta);
      if (this.eyesGroup.scale.y <= 0.12) {
        this.applyExpressionPixels(this.pendingExpression);
        this.pendingExpression = null;
      }
    } else {
      const targetOpenness = blinking ? 0.08 : baseOpenness;
      this.eyesGroup.scale.y = MathUtils.damp(this.eyesGroup.scale.y, targetOpenness, 18, delta);
    }

    const isAngry = this.currentExpression === 'angry';
    const targetScale = isAngry ? 1.12 : 1.0;
    this.currentScale = MathUtils.damp(this.currentScale, targetScale, 8, delta);

    // Frame-rate independent exponential damping
    if (this.prefersReducedMotion) {
      this.eyesGroup.position.x = 0;
      this.eyesGroup.position.y = EYES_Y;
      this.bodyGroup.position.y = 0;
      this.bodyGroup.rotation.set(0, 0, 0);
      this.bodyGroup.scale.setScalar(this.currentScale);
    } else {
      // Damped pointer follow (gentler return when settling back to center)
      const turnLambda = isIdle ? 4.5 : 7.0;
      const lookLambda = isIdle ? 6.5 : 10.0;
      this.currentTurn.x = MathUtils.damp(this.currentTurn.x, this.targetTurn.x, turnLambda, delta);
      this.currentTurn.y = MathUtils.damp(this.currentTurn.y, this.targetTurn.y, turnLambda, delta);
      this.currentLook.x = MathUtils.damp(this.currentLook.x, this.targetLook.x, lookLambda, delta);
      this.currentLook.y = MathUtils.damp(this.currentLook.y, this.targetLook.y, lookLambda, delta);

      // Smoothly interpolate float speed/amp & expressive offsets so state changes never jump
      const isLively = this.currentExpression === 'happy' || this.currentExpression === 'excited';
      const isSleepy = this.currentExpression === 'sleepy';

      const targetFloatSpeed = isLively ? 3.2 : isSleepy ? 1.0 : 2.0;
      const targetFloatAmp = isLively ? 0.45 : isSleepy ? 0.18 : 0.35;
      this.currentFloatSpeed = MathUtils.damp(this.currentFloatSpeed, targetFloatSpeed, 5, delta);
      this.currentFloatAmp = MathUtils.damp(this.currentFloatAmp, targetFloatAmp, 5, delta);
      this.floatPhase += delta * this.currentFloatSpeed;

      this.currentPitchOffset = MathUtils.damp(this.currentPitchOffset, isSleepy ? 0.1 : 0, 5, delta);
      this.currentAngryIntensity = MathUtils.damp(this.currentAngryIntensity, isAngry ? 1 : 0, 10, delta);

      const floatY = Math.sin(this.floatPhase) * this.currentFloatAmp;
      const angryHeadShakeYaw = Math.sin(t * 24) * 0.14 * this.currentAngryIntensity;
      const angryRoll = Math.sin(t * 24 + 0.5) * 0.045 * this.currentAngryIntensity;
      const targetRoll = Math.sin(t * 1.5) * 0.025 + angryRoll;
      const targetPitch = this.currentTurn.x + Math.sin(t * 1.2) * 0.015 + this.currentPitchOffset;
      const targetYaw = this.currentTurn.y + angryHeadShakeYaw;

      this.currentBodyPitch = MathUtils.damp(this.currentBodyPitch, targetPitch, 14, delta);
      this.currentBodyYaw = MathUtils.damp(this.currentBodyYaw, targetYaw, 14, delta);
      this.currentBodyRoll = MathUtils.damp(this.currentBodyRoll, targetRoll, 14, delta);

      this.bodyGroup.position.y = MathUtils.damp(this.bodyGroup.position.y, floatY, 12, delta);
      this.bodyGroup.scale.setScalar(this.currentScale);
      this.bodyGroup.rotation.set(
        this.currentBodyPitch,
        this.currentBodyYaw,
        this.currentBodyRoll
      );

      this.eyesGroup.position.x = this.currentLook.x;
      this.eyesGroup.position.y = EYES_Y + this.currentLook.y;
    }

    // LEDs
    this.updateLeds(this.ledOverride ?? ledsFor(this.currentExpression), t, delta);

    // Render
    this.renderer.render(this.scene, this.camera);
  }

  /** Re-measure container and resize renderer (for shared fixed overlay whose box changes per frame). */
  public syncSize() {
    this.onResize();
  }

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.animationFrameId);
    this.unbindEvents();

    if (typeof window !== 'undefined') {
      delete (window as unknown as { __HERO_ROBOT__?: unknown }).__HERO_ROBOT__;
    }

    this.scene.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
  }
}
