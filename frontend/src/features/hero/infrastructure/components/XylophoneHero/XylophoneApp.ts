import { EffectComposer, EffectPass, Pass, RenderPass, SMAAEffect, SMAAPreset, SSAOEffect } from "postprocessing"
import {
  DoubleSide,
  NoToneMapping,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  WebGLRenderer,
} from "three"
import glassNormalFrag from "./shaders/xylophone/glassNormalFrag.glsl?raw"
import xylophoneVert from "./shaders/xylophone/xylophoneVert.glsl?raw"
import { FBOHelper } from "./common/FBOHelper"
import { FluidSim } from "./components/FluidSim"
import { Xylophone } from "./components/Xylophone"
import { XylophoneBg } from "./components/XylophoneBg"
import { FLUID, FROST, QUALITY, SSAO } from "./configs/XylophoneConfig"
import { FrostBackdropPass } from "./passes/FrostBackdropPass"
import { GlassBufferPass } from "./passes/GlassBufferPass"
import { Input } from "./utils/input"
import { Properties } from "./utils/properties"
import { RAFCollection } from "./utils/RAFCollection"

const MAX_DELTA = 1 / 20

export interface XylophoneAppOptions {
  container: HTMLElement
  isMobile?: boolean
  onLoaded?: () => void
}

export class XylophoneApp {
  readonly gl: WebGLRenderer
  readonly scene = new Scene()
  readonly camera: PerspectiveCamera

  readonly xylophone = new Xylophone()
  readonly xylophoneBg = new XylophoneBg()
  readonly fluid: FluidSim

  readonly frostBackdropPass: FrostBackdropPass
  readonly renderPass: RenderPass
  readonly glassBufferPass: GlassBufferPass
  readonly glassNormalMaterial: ShaderMaterial
  readonly ssaoEffect?: SSAOEffect
  readonly ssaoPass?: EffectPass
  readonly aaPass?: EffectPass

  private container: HTMLElement
  private size = { width: 0, height: 0 }
  private dateTime = performance.now()
  private isContextLost = false
  private isPaused = false
  private rafId = 0

  private readonly boundUpdate = this.update.bind(this)
  private readonly boundResize = this.resize.bind(this)
  private readonly boundContextLost = (event: Event) => {
    event.preventDefault()
    this.isContextLost = true
    console.warn("WebGL context lost — pausing render")
  }
  private readonly boundContextRestored = () => {
    this.isContextLost = false
    console.warn("WebGL context restored — resuming render")
  }

  private createRenderer(): WebGLRenderer {
    const gl = new WebGLRenderer({
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
      premultipliedAlpha: false,
    })
    gl.outputColorSpace = SRGBColorSpace
    gl.toneMapping = NoToneMapping
    gl.setPixelRatio(Properties.dpr)

    const canvas = gl.domElement
    canvas.className = "xylophone-canvas"
    canvas.setAttribute("aria-hidden", "true")
    canvas.style.position = "absolute"
    canvas.style.left = "0px"
    canvas.style.top = "0px"
    canvas.style.width = "100%"
    canvas.style.height = "100%"
    canvas.style.display = "block"
    canvas.style.pointerEvents = "none"

    canvas.addEventListener("webglcontextlost", this.boundContextLost)
    canvas.addEventListener("webglcontextrestored", this.boundContextRestored)

    return gl
  }

  private createFrostPass(): FrostBackdropPass {
    const pass = new FrostBackdropPass(this.scene, this.camera)
    pass.blurRadius = FROST.strength * FROST.maxBlurPx
    this.xylophone.uniforms.u_tBackdrop.value = pass.blurredTexture
    return pass
  }

  private createGlassNormalMaterial(): ShaderMaterial {
    const u = this.xylophone.uniforms
    return new ShaderMaterial({
      vertexShader: xylophoneVert,
      fragmentShader: glassNormalFrag,
      side: DoubleSide,
      uniforms: {
        ...Properties.globalUniforms,
        u_spinSpeed: u.u_spinSpeed,
        u_swingDuration: u.u_swingDuration,
        u_swingAngle: u.u_swingAngle,
        u_swingFreq: u.u_swingFreq,
        u_swingDecay: u.u_swingDecay,
        u_swingScale: u.u_swingScale,
        u_swingAxis: u.u_swingAxis,
      },
    })
  }

  constructor(options: XylophoneAppOptions) {
    this.container = options.container

    Properties.viewportWidth = this.container.clientWidth || window.innerWidth
    Properties.viewportHeight = this.container.clientHeight || window.innerHeight
    Properties.globalUniforms.u_resolution.value.set(Properties.viewportWidth, Properties.viewportHeight)

    this.gl = this.createRenderer()
    Properties.gl = this.gl
    Properties.composer = new EffectComposer(this.gl)

    this.container.appendChild(this.gl.domElement)

    this.camera = new PerspectiveCamera(45, Properties.viewportWidth / (Properties.viewportHeight || 1), 0.1, 200)
    this.camera.position.set(0, 0, 5)

    Input.init(this.container)
    FBOHelper.init()

    this.scene.add(this.xylophone.group)
    this.scene.add(this.xylophoneBg.build())

    this.fluid = new FluidSim(FLUID)
    this.xylophone.setFluid(this.fluid.uniforms.velocity)

    this.frostBackdropPass = this.createFrostPass()
    this.renderPass = new RenderPass(this.scene, this.camera)
    this.glassNormalMaterial = this.createGlassNormalMaterial()
    this.glassBufferPass = new GlassBufferPass(
      this.scene,
      this.camera,
      this.glassNormalMaterial,
      QUALITY.glassBufferScale
    )

    const passes: Pass[] = [this.frostBackdropPass, this.renderPass, this.glassBufferPass]

    // Mobile optimization: omit SSAO and SMAA on mobile if option set or detected
    const disablePost = options.isMobile ?? QUALITY.isMobile
    if (!disablePost) {
      this.ssaoEffect = new SSAOEffect(this.camera, this.glassBufferPass.glassTexture, SSAO)
      this.ssaoPass = new EffectPass(this.camera, this.ssaoEffect)
      this.aaPass = new EffectPass(
        this.camera,
        new SMAAEffect({ preset: SMAAPreset.MEDIUM })
      )
      passes.push(this.ssaoPass, this.aaPass)
    }

    for (const pass of passes) {
      Properties.composer.addPass(pass)
    }

    this.resize()
    window.addEventListener("resize", this.boundResize)

    void this.xylophone.load().then(() => {
      options.onLoaded?.()
    })

    this.dateTime = performance.now()
    this.rafId = window.requestAnimationFrame(this.boundUpdate)
  }

  resize(): void {
    const width = this.container.clientWidth || window.innerWidth
    const height = this.container.clientHeight || window.innerHeight

    if (this.size.width === width && this.size.height === height) return
    this.size = { width, height }

    Properties.viewportWidth = width
    Properties.viewportHeight = height
    Properties.globalUniforms.u_resolution.value.set(width, height)

    Input.resize()

    this.camera.aspect = width / (height || 1)
    this.camera.updateProjectionMatrix()

    this.gl.setSize(width, height)
    Properties.composer.setSize(width, height)
  }

  pause(): void {
    this.isPaused = true
  }

  resume(): void {
    if (this.isPaused) {
      this.isPaused = false
      this.dateTime = performance.now()
    }
  }

  private update(): void {
    this.rafId = window.requestAnimationFrame(this.boundUpdate)

    if (this.isContextLost || this.isPaused) return

    const now = performance.now()
    const delta = Math.min((now - this.dateTime) / 1e3, MAX_DELTA)
    this.dateTime = now

    Properties.deltaTime = delta
    Properties.time += delta
    Properties.globalUniforms.u_deltaTime.value = delta
    Properties.globalUniforms.u_time.value = Properties.time

    RAFCollection.forEach((callback) => callback(delta))
    this.xylophone.update(delta, this.camera)

    Properties.composer.render(delta)
    Input.postUpdate()
  }

  getRendererInfo() {
    return {
      memory: { ...this.gl.info.memory },
      render: { ...this.gl.info.render },
      programs: this.gl.info.programs?.length ?? 0,
    }
  }

  dispose(): void {
    window.cancelAnimationFrame(this.rafId)
    window.removeEventListener("resize", this.boundResize)
    Input.destroy()
    RAFCollection.clear()

    const passes: Pass[] = [this.frostBackdropPass, this.renderPass, this.glassBufferPass]
    if (this.ssaoPass) passes.push(this.ssaoPass)
    if (this.aaPass) passes.push(this.aaPass)

    for (const pass of passes) {
      Properties.composer.removePass(pass)
      pass.dispose()
    }

    this.glassNormalMaterial.dispose()
    this.fluid.dispose()
    this.xylophone.dispose()
    this.xylophoneBg.dispose()
    FBOHelper.dispose()
    Properties.composer.dispose()

    this.gl.domElement.removeEventListener("webglcontextlost", this.boundContextLost)
    this.gl.domElement.removeEventListener("webglcontextrestored", this.boundContextRestored)

    if (this.gl.domElement.parentElement) {
      this.gl.domElement.parentElement.removeChild(this.gl.domElement)
    }

    this.gl.dispose()
    this.gl.info.memory.geometries = 0
    this.gl.info.memory.textures = 0
  }
}
