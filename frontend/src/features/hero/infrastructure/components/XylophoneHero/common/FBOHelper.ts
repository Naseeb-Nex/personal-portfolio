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

/* -------------------------------------------------------------------------- */
/*                                    main                                    */
/* -------------------------------------------------------------------------- */
export class FBOHelper {
  static fsQuad: FullScreenQuad

  // prescision
  static precisionPrefix = ""

  static init() {
    // fullscreen quad used to drive every GPGPU pass
    this.fsQuad = new FullScreenQuad()

    // get precision
    this.precisionPrefix = `precision ${Properties.gl?.capabilities.precision ?? 'highp'} float;\n`
  }

  static render(material: Material, renderTarget: WebGLRenderTarget | null) {
    if (!Properties.gl || !this.fsQuad) return

    this.fsQuad.material = material

    Properties.gl.setRenderTarget(renderTarget)
    this.fsQuad.render(Properties.gl)
    Properties.gl.setRenderTarget(null)
  }

  /* ----------------------------- render targets ----------------------------- */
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

  /* -------------------------------- materials ------------------------------- */
  static createRawShaderMaterial(
    options: ShaderMaterialParameters & { vertexShaderPrefix?: string; fragmentShaderPrefix?: string }
  ) {
    const { vertexShaderPrefix, fragmentShaderPrefix, ...rest } = options
    const _options: ShaderMaterialParameters = {
      vertexShader: blitVert,
      fragmentShader: blitFrag,
      ...rest,
    }

    _options.vertexShader =
      (vertexShaderPrefix !== undefined ? vertexShaderPrefix : this.precisionPrefix) +
      _options.vertexShader

    _options.fragmentShader =
      (fragmentShaderPrefix !== undefined ? fragmentShaderPrefix : this.precisionPrefix) +
      _options.fragmentShader

    return new RawShaderMaterial(_options)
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
