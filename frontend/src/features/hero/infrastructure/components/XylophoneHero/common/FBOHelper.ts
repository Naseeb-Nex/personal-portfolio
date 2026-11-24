import {
  ClampToEdgeWrapping,
  LinearFilter,
  Material,
  RawShaderMaterial,
  SRGBColorSpace,
  UnsignedByteType,
  WebGLRenderTarget,
  type RenderTargetOptions,
  type ShaderMaterialParameters,
} from "three"
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js"
import blitFrag from "../shaders/postprocessing/blitFrag.glsl?raw"
import blitVert from "../shaders/postprocessing/blitVert.glsl?raw"
import { Properties } from "../utils/properties"

export class FBOHelper {
  static fsQuad: FullScreenQuad

  static precisionPrefix = ""

  static init() {
    this.fsQuad = new FullScreenQuad()
    this.precisionPrefix = `precision ${Properties.gl?.capabilities.precision || 'highp'} float;\n`
  }

  static render(material: Material, renderTarget: WebGLRenderTarget | null) {
    if (!Properties.gl || !this.fsQuad) return

    this.fsQuad.material = material

    Properties.gl.setRenderTarget(renderTarget)
    this.fsQuad.render(Properties.gl)
    Properties.gl.setRenderTarget(null)
  }

  static createRenderTarget(width: number, height: number, options?: RenderTargetOptions) {
    return new WebGLRenderTarget(width, height, {
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      magFilter: LinearFilter,
      minFilter: LinearFilter,
      type: UnsignedByteType,
      anisotropy: 0,
      colorSpace: SRGBColorSpace,
      stencilBuffer: false,
      ...options,
    })
  }

  static createRawShaderMaterial(
    options: ShaderMaterialParameters & {
      fragmentShader: string
      vertexShader: string
    }
  ) {
    return new RawShaderMaterial({
      ...options,
      defines: options.defines ?? {},
      vertexShader: this.precisionPrefix + options.vertexShader,
      fragmentShader: this.precisionPrefix + options.fragmentShader,
    })
  }

  static createBlitMaterial() {
    return this.createRawShaderMaterial({
      vertexShader: blitVert,
      fragmentShader: blitFrag,
    })
  }

  static dispose() {
    this.fsQuad?.dispose()
  }
}
