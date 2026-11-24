import { Pass } from "postprocessing"
import {
  LinearFilter,
  LinearSRGBColorSpace,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Texture,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three"
import { GLASS_LAYER } from "../configs/XylophoneConfig"

export class GlassBufferPass extends Pass {
  private renderTarget: WebGLRenderTarget
  private glassScene: Scene
  private glassCamera: PerspectiveCamera

  private normalMaterial: ShaderMaterial
  private resolutionScale: number

  get glassTexture(): Texture {
    return this.renderTarget.texture
  }

  constructor(scene: Scene, camera: PerspectiveCamera, normalMaterial: ShaderMaterial, resolutionScale = 0.5) {
    super("GlassBufferPass")

    this.needsSwap = false

    this.glassScene = scene
    this.glassCamera = camera
    this.normalMaterial = normalMaterial
    this.resolutionScale = resolutionScale

    this.renderTarget = new WebGLRenderTarget(1, 1, {
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      colorSpace: LinearSRGBColorSpace,
    })
  }

  setSize(width: number, height: number): void {
    this.renderTarget.setSize(
      Math.max(1, Math.floor(width * this.resolutionScale)),
      Math.max(1, Math.floor(height * this.resolutionScale))
    )
  }

  render(renderer: WebGLRenderer): void {
    const prevRenderTarget = renderer.getRenderTarget()
    const prevMask = this.glassCamera.layers.mask
    const prevOverrideMaterial = this.glassScene.overrideMaterial

    renderer.setRenderTarget(this.renderTarget)
    renderer.clear()

    this.glassCamera.layers.set(GLASS_LAYER)
    this.glassScene.overrideMaterial = this.normalMaterial
    renderer.render(this.glassScene, this.glassCamera)

    this.glassScene.overrideMaterial = prevOverrideMaterial
    this.glassCamera.layers.mask = prevMask
    renderer.setRenderTarget(prevRenderTarget)
  }

  dispose(): void {
    this.renderTarget.dispose()
  }
}
