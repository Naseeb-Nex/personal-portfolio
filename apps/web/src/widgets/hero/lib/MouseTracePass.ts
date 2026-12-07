import {
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RawShaderMaterial,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  type WebGLRenderer,
} from "three";
import {
  MOUSE_TRACE_CONFIG,
  MOUSE_TRACE_FLUID_CONFIG,
} from "../model/mouseTraceConfig";
import { FBO } from "./FBO";
import type { FBOHelper } from "./FBOHelper";
import { FluidSim } from "./FluidSim";
import fluidVert from "./shaders/fluid/fluidBaseVert.glsl?raw";
import dyeAdvectionFrag from "./shaders/trace/dyeAdvectionFrag.glsl?raw";
import dyeSplatFrag from "./shaders/trace/dyeSplatFrag.glsl?raw";
import traceDisplayFrag from "./shaders/trace/traceDisplayFrag.glsl?raw";
import traceDrawFrag from "./shaders/trace/traceDrawFrag.glsl?raw";
import xylophoneBgVert from "./shaders/xylophoneBg/xylophoneBgVert.glsl?raw";

function frameLerpAlpha(baseAlpha: number, delta: number): number {
  return 1 - Math.pow(1 - baseAlpha, Math.max(0, delta) * 60);
}

/**
 * Dual-FBO Buttermax-style mouse-trace pipeline:
 * 1) FluidSim (128x128 velocity) + advected scalar Dye FBO (512x512).
 * 2) Ping-pong Draw FBO (0.2x viewport) packing pointer trail (R) & dye (G).
 * 3) Fullscreen contour mesh mapping tDraw into stepped Future-spectrum bands.
 */
export class MouseTracePass {
  readonly mesh: Mesh;

  private helper: FBOHelper;
  private fluidSim: FluidSim;
  private dyeFbo: FBO;
  private drawFbo: FBO;
  private drawWidth = 0;
  private drawHeight = 0;

  private dyeSplatMaterial: RawShaderMaterial;
  private dyeAdvectionMaterial: RawShaderMaterial;
  private drawMaterial: RawShaderMaterial;
  private displayMaterial: ShaderMaterial;
  private geometry: PlaneGeometry;
  private scene: Scene;
  private camera: OrthographicCamera;

  private hasInitializedPointer = false;
  private wasPointerActive = false;
  private lastActiveTime = -Infinity;
  private lastSplatTime = -Infinity;
  private cursorSize = 0;
  private splatRadius = 0;

  private prevRawUV = new Vector2(0.5, 0.5);
  private prevSplatUV = new Vector2(0.5, 0.5);
  private easedUV = new Vector2(0.5, 0.5);
  private frozenPointerUV = new Vector2(0.5, 0.5);

  constructor(helper: FBOHelper, width: number, height: number) {
    this.helper = helper;
    this.fluidSim = new FluidSim(helper, MOUSE_TRACE_FLUID_CONFIG);

    const fboOptions = {
      format: RGBAFormat,
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    };

    const dyeRes = MOUSE_TRACE_CONFIG.dyeRes;
    this.dyeFbo = new FBO(dyeRes, dyeRes, helper, fboOptions);

    const { drawWidth, drawHeight } = this.computeDrawSize(width, height);
    this.drawWidth = drawWidth;
    this.drawHeight = drawHeight;
    this.drawFbo = new FBO(drawWidth, drawHeight, helper, fboOptions);

    const precisionPrefix = "precision highp float;\nprecision highp sampler2D;\n";

    this.dyeSplatMaterial = helper.createRawShaderMaterial({
      vertexShader: fluidVert,
      fragmentShader: dyeSplatFrag,
      vertexShaderPrefix: precisionPrefix,
      fragmentShaderPrefix: precisionPrefix,
      uniforms: {
        u_texelSize: { value: new Vector2(1 / dyeRes, 1 / dyeRes) },
        u_tTarget: { value: null },
        u_aspectRatio: { value: 1 },
        u_splatPosition: { value: new Vector2() },
        u_prevPoint: { value: new Vector2() },
        u_splatRadius: { value: MOUSE_TRACE_CONFIG.maxSplatRadius },
        u_splatStrength: { value: 0.75 },
      },
    });

    const simRes = MOUSE_TRACE_FLUID_CONFIG.simRes ?? 128;
    this.dyeAdvectionMaterial = helper.createRawShaderMaterial({
      vertexShader: fluidVert,
      fragmentShader: dyeAdvectionFrag,
      vertexShaderPrefix: precisionPrefix,
      fragmentShaderPrefix: precisionPrefix,
      uniforms: {
        u_texelSize: { value: new Vector2(1 / dyeRes, 1 / dyeRes) },
        u_velTexelSize: { value: new Vector2(1 / simRes, 1 / simRes) },
        u_tVelocity: { value: null },
        u_tSource: { value: null },
        u_dt: { value: 1 / 60 },
        u_dissipation: { value: MOUSE_TRACE_CONFIG.densityDissipation },
      },
    });

    this.drawMaterial = helper.createRawShaderMaterial({
      vertexShader: fluidVert,
      fragmentShader: traceDrawFrag,
      vertexShaderPrefix: precisionPrefix,
      fragmentShaderPrefix: precisionPrefix,
      uniforms: {
        u_texelSize: { value: new Vector2(1 / drawWidth, 1 / drawHeight) },
        u_dyeTexelSize: { value: new Vector2(1 / dyeRes, 1 / dyeRes) },
        u_tSource: { value: null },
        u_tDye: { value: null },
        u_mousePos: { value: new Vector2(0.5, 0.5) },
        u_aspectRatio: { value: 1 },
        u_size: { value: 0 },
        u_dotRadius: { value: MOUSE_TRACE_CONFIG.maxDotRadius },
        u_trailDecay: { value: MOUSE_TRACE_CONFIG.trailDecay },
        u_dt: { value: 1 / 60 },
      },
    });

    this.displayMaterial = new ShaderMaterial({
      vertexShader: xylophoneBgVert,
      fragmentShader: traceDisplayFrag,
      uniforms: {
        u_tDraw: { value: this.drawFbo.read.texture },
        u_time: { value: 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    this.geometry = new PlaneGeometry(2, 2);
    this.mesh = new Mesh(this.geometry, this.displayMaterial);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;

    this.scene = new Scene();
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene.add(this.mesh);
  }

  render(renderer: WebGLRenderer): void {
    if (!this.mesh.visible) return;
    renderer.render(this.scene, this.camera);
  }

  private computeDrawSize(width: number, height: number): { drawWidth: number; drawHeight: number } {
    return {
      drawWidth: Math.max(MOUSE_TRACE_CONFIG.minDrawSize, Math.round(width * MOUSE_TRACE_CONFIG.drawScale)),
      drawHeight: Math.max(MOUSE_TRACE_CONFIG.minDrawSize, Math.round(height * MOUSE_TRACE_CONFIG.drawScale)),
    };
  }

  resize(width: number, height: number): void {
    const { drawWidth, drawHeight } = this.computeDrawSize(width, height);
    if (drawWidth === this.drawWidth && drawHeight === this.drawHeight) return;

    this.drawWidth = drawWidth;
    this.drawHeight = drawHeight;
    this.drawFbo.dispose();
    this.drawFbo = new FBO(drawWidth, drawHeight, this.helper, {
      format: RGBAFormat,
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    });
    (this.drawMaterial.uniforms.u_texelSize!.value as Vector2).set(1 / drawWidth, 1 / drawHeight);
    this.displayMaterial.uniforms.u_tDraw!.value = this.drawFbo.read.texture;
  }

  update(
    time: number,
    delta: number,
    mouseScreenXY: Vector2,
    hasPointer: boolean,
    width: number,
    height: number,
    renderer: WebGLRenderer
  ): void {
    const aspect = width / Math.max(1, height);

    if (hasPointer) {
      if (!this.wasPointerActive) {
        // Snap anchor coordinates on pointer entry to avoid a jump streak from the previous exit point.
        this.fluidSim.point.position.copy(mouseScreenXY);
        this.fluidSim.point.prevPosition.copy(mouseScreenXY);
        this.fluidSim.point.velocity = 0;
        this.prevRawUV.copy(mouseScreenXY);
        this.prevSplatUV.copy(mouseScreenXY);
        if (!this.hasInitializedPointer) {
          this.easedUV.copy(mouseScreenXY);
          this.hasInitializedPointer = true;
        }
      }
      this.frozenPointerUV.copy(mouseScreenXY);
    }

    // Solve fluid velocity pass (freezes pointer at last position when inactive so wake coasts cleanly)
    this.fluidSim.solve(time, delta, this.frozenPointerUV, width, height, renderer);

    const savedAutoClear = renderer.autoClear;
    const savedRenderTarget = renderer.getRenderTarget();
    renderer.autoClear = false;

    // 1. Update cursor physics & splat scalar dye along swipe segment
    let distPx = 0;
    if (hasPointer && this.wasPointerActive) {
      distPx = Math.hypot(
        (mouseScreenXY.x - this.prevRawUV.x) * width,
        (mouseScreenXY.y - this.prevRawUV.y) * height
      );
      if (distPx > 0.25) {
        this.lastActiveTime = time;
      }
    }

    const targetSize = hasPointer ? Math.min(1, distPx / MOUSE_TRACE_CONFIG.maxSpeedPx) : 0;
    this.cursorSize += (targetSize - this.cursorSize) * frameLerpAlpha(MOUSE_TRACE_CONFIG.sizeEase, delta);
    if (hasPointer) {
      this.easedUV.lerp(mouseScreenXY, frameLerpAlpha(MOUSE_TRACE_CONFIG.cursorEase, delta));
    }

    const splatDistPx =
      hasPointer && this.wasPointerActive
        ? Math.hypot(
            (mouseScreenXY.x - this.prevSplatUV.x) * width,
            (mouseScreenXY.y - this.prevSplatUV.y) * height
          )
        : 0;
    const targetSplatRadius =
      Math.min(1, splatDistPx / MOUSE_TRACE_CONFIG.maxSplatSpeedPx) * MOUSE_TRACE_CONFIG.maxSplatRadius;
    this.splatRadius += (targetSplatRadius - this.splatRadius) * frameLerpAlpha(0.15, delta);

    if (hasPointer && splatDistPx > 0.25) {
      const startNewStroke =
        !this.wasPointerActive || time - this.lastSplatTime > MOUSE_TRACE_CONFIG.strokeGapSec;

      this.dyeSplatMaterial.uniforms.u_tTarget!.value = this.dyeFbo.read.texture;
      this.dyeSplatMaterial.uniforms.u_aspectRatio!.value = aspect;
      (this.dyeSplatMaterial.uniforms.u_splatPosition!.value as Vector2).copy(mouseScreenXY);
      (this.dyeSplatMaterial.uniforms.u_prevPoint!.value as Vector2).copy(
        startNewStroke ? mouseScreenXY : this.prevSplatUV
      );
      this.dyeSplatMaterial.uniforms.u_splatRadius!.value = Math.max(0.015, this.splatRadius);
      this.dyeSplatMaterial.uniforms.u_splatStrength!.value = Math.min(
        0.9,
        0.35 + (splatDistPx / MOUSE_TRACE_CONFIG.maxSpeedPx) * 0.55
      );

      this.helper.render(this.dyeSplatMaterial, this.dyeFbo.write, renderer);
      this.dyeFbo.swap();

      this.prevSplatUV.copy(mouseScreenXY);
      this.lastSplatTime = time;
      this.lastActiveTime = time;
    }

    if (hasPointer) {
      this.prevRawUV.copy(mouseScreenXY);
    }
    this.wasPointerActive = hasPointer;

    // Sleep offscreen passes once trail and dye have decayed past visibility
    const isActive = time - this.lastActiveTime <= MOUSE_TRACE_CONFIG.idleSleepSec;
    this.mesh.visible = isActive;

    if (isActive) {
      // 2. Advect scalar dye through fluid velocity field
      if (this.fluidSim.uniforms.velocity.value) {
        this.dyeAdvectionMaterial.uniforms.u_tVelocity!.value = this.fluidSim.uniforms.velocity.value;
        this.dyeAdvectionMaterial.uniforms.u_tSource!.value = this.dyeFbo.read.texture;
        this.dyeAdvectionMaterial.uniforms.u_dt!.value = delta;
        this.helper.render(this.dyeAdvectionMaterial, this.dyeFbo.write, renderer);
        this.dyeFbo.swap();
      }

      // 3. Pack exponential pointer trail (R) and advected fluid dye (G) into Draw FBO
      this.drawMaterial.uniforms.u_tSource!.value = this.drawFbo.read.texture;
      this.drawMaterial.uniforms.u_tDye!.value = this.dyeFbo.read.texture;
      (this.drawMaterial.uniforms.u_mousePos!.value as Vector2).copy(this.easedUV);
      this.drawMaterial.uniforms.u_aspectRatio!.value = aspect;
      this.drawMaterial.uniforms.u_size!.value = this.cursorSize;
      this.drawMaterial.uniforms.u_dt!.value = delta;
      this.helper.render(this.drawMaterial, this.drawFbo.write, renderer);
      this.drawFbo.swap();

      this.displayMaterial.uniforms.u_tDraw!.value = this.drawFbo.read.texture;
      this.displayMaterial.uniforms.u_time!.value = time;
    }

    renderer.autoClear = savedAutoClear;
    renderer.setRenderTarget(savedRenderTarget);
  }

  dispose(): void {
    this.fluidSim.dispose();
    this.dyeFbo.dispose();
    this.drawFbo.dispose();
    this.dyeSplatMaterial.dispose();
    this.dyeAdvectionMaterial.dispose();
    this.drawMaterial.dispose();
    this.displayMaterial.dispose();
    this.geometry.dispose();
  }
}
