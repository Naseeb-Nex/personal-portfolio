import {
  FloatType,
  HalfFloatType,
  LinearFilter,
  NearestFilter,
  RawShaderMaterial,
  type RenderTargetOptions,
  RGBAFormat,
  type ShaderMaterialParameters,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from "three"
import fluidAdvectionFrag from "../shaders/fluid/fluidAdvectionFrag.glsl?raw"
import fluidVert from "../shaders/fluid/fluidBaseVert.glsl?raw"
import fluidClearFrag from "../shaders/fluid/fluidClearFrag.glsl?raw"
import fluidCurlFrag from "../shaders/fluid/fluidCurlFrag.glsl?raw"
import fluidDivergenceFrag from "../shaders/fluid/fluidDivergenceFrag.glsl?raw"
import fluidGradientSubtractFrag from "../shaders/fluid/fluidGradientSubtractFrag.glsl?raw"
import fluidPressureFrag from "../shaders/fluid/fluidPressureFrag.glsl?raw"
import fluidSplatFrag from "../shaders/fluid/fluidSplatFrag.glsl?raw"
import fluidVorticityFrag from "../shaders/fluid/fluidVorticityFrag.glsl?raw"
import { FBO } from "../common/FBO"
import { FBOHelper } from "../common/FBOHelper"
import { Input } from "../utils/input"
import { Properties } from "../utils/properties"
import { RAFCollection } from "../utils/RAFCollection"

type TouchPoint = {
  position: Vector2
  prevPosition: Vector2
  lastUpdate: number
  lastSplat: number
  velocity: number
}

type FluidSimOptions = {
  simRes: number
  pressureIterations: number
  pressureDissipation: number
  velocityDissipation: number
  curlStrength: number
  splatRadius: number
  splatForce: number
}

const IDLE_SLEEP_AFTER = 2.5
const pointerDelta = new Vector2()

function shouldSolveFluid(time: number, lastUserInput: number, sleepAfter: number): boolean {
  return time - lastUserInput <= sleepAfter
}

export class FluidSim {
  point: TouchPoint
  private isRunning = false
  private lastUserInput = 0

  private config: {
    simTexelSize: number
    aspect: number
  } & FluidSimOptions

  private materials: {
    curl: RawShaderMaterial
    vorticity: RawShaderMaterial
    divergence: RawShaderMaterial
    clear: RawShaderMaterial
    pressure: RawShaderMaterial
    gradientSubtract: RawShaderMaterial
    advection: RawShaderMaterial
    splat: RawShaderMaterial
  }
  private fbos: {
    velocity: FBO
    divergence: WebGLRenderTarget
    curl: WebGLRenderTarget
    pressure: FBO
  }

  uniforms: { velocity: { value: Texture | null } }

  private createPassMaterial(
    fragmentShader: string,
    precisionPrefix: string,
    uniforms: ShaderMaterialParameters["uniforms"],
    defines?: Record<string, unknown>
  ) {
    return new RawShaderMaterial({
      vertexShader: precisionPrefix + fluidVert,
      fragmentShader: precisionPrefix + fragmentShader,
      uniforms,
      defines: defines ?? {},
      depthTest: false,
      depthWrite: false,
    })
  }

  private createMaterials() {
    const high = FBOHelper.precisionPrefix
    const texelSize = () => ({ u_texelSize: { value: new Vector2() } })

    return {
      clear: this.createPassMaterial(fluidClearFrag, high, {
        u_tTexture: { value: null },
        u_value: { value: 0 },
        u_dt: { value: 1 / 60 },
      }),

      splat: this.createPassMaterial(fluidSplatFrag, high, {
        u_tTarget: { value: null },
        u_aspect: { value: 1 },
        u_point: { value: new Vector2() },
        u_color: { value: new Vector3() },
        u_radius: { value: 1 },
      }),

      curl: this.createPassMaterial(fluidCurlFrag, high, {
        ...texelSize(),
        u_tVelocity: { value: null },
      }),

      vorticity: this.createPassMaterial(fluidVorticityFrag, high, {
        ...texelSize(),
        u_tVelocity: { value: null },
        u_tCurl: { value: null },
        u_curl: { value: 0 },
        u_dt: { value: 1 / 60 },
      }),

      divergence: this.createPassMaterial(fluidDivergenceFrag, high, {
        ...texelSize(),
        u_tVelocity: { value: null },
      }),

      pressure: this.createPassMaterial(fluidPressureFrag, high, {
        ...texelSize(),
        u_tPressure: { value: null },
        u_tDivergence: { value: null },
      }),

      gradientSubtract: this.createPassMaterial(fluidGradientSubtractFrag, high, {
        ...texelSize(),
        u_tPressure: { value: null },
        u_tVelocity: { value: null },
      }),

      advection: this.createPassMaterial(
        fluidAdvectionFrag,
        high,
        {
          ...texelSize(),
          u_tVelocity: { value: null },
          u_tSource: { value: null },
          u_dt: { value: 1 / 60 },
          u_dissipation: { value: 1 },
        },
        { MANUAL_FILTERING: true }
      ),
    }
  }

  private createFBOs() {
    const velocity = new FBO(this.config.simRes, this.config.simRes, {
      format: RGBAFormat,
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    })
    const pressure = new FBO(this.config.simRes, this.config.simRes, {
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    })

    const renderTargetConfig: RenderTargetOptions = {
      type: FloatType,
      magFilter: NearestFilter,
      minFilter: NearestFilter,
      depthBuffer: false,
    }
    const divergence = new WebGLRenderTarget(this.config.simRes, this.config.simRes, renderTargetConfig)
    const curl = new WebGLRenderTarget(this.config.simRes, this.config.simRes, renderTargetConfig)

    return {
      velocity,
      pressure,
      divergence,
      curl,
    }
  }

  updatePoint() {
    const time = Properties.time
    this.point.position.copy(Input.mouseScreenXY)
    const point = this.point

    if (time - point.lastUpdate < 1 / 60) return

    pointerDelta.copy(point.position).sub(point.prevPosition)
    pointerDelta.x *= this.config.aspect
    point.prevPosition.copy(point.position)

    const lenSq = pointerDelta.lengthSq()
    if (lenSq === 0) return

    point.velocity = Math.sqrt(lenSq)
    point.lastUpdate = time

    if (time - point.lastSplat < 1 / 60) return

    this.splat(point.position.x, point.position.y, pointerDelta.x * this.config.splatForce, pointerDelta.y * this.config.splatForce)
    point.lastSplat = time
    this.lastUserInput = time
  }

  splat(x: number, y: number, dx: number, dy: number) {
    this.materials.splat.uniforms.u_tTarget.value = this.fbos.velocity.read.texture
    this.materials.splat.uniforms.u_aspect.value = this.config.aspect
    this.materials.splat.uniforms.u_point.value.set(x, y)
    this.materials.splat.uniforms.u_color.value.set(dx, dy, 0)
    this.materials.splat.uniforms.u_radius.value = this.config.splatRadius / 100

    FBOHelper.render(this.materials.splat, this.fbos.velocity.write)
    this.fbos.velocity.swap()
  }

  solve() {
    if (Input.hasPointer) {
      this.updatePoint()
    }

    if (!shouldSolveFluid(Properties.time, this.lastUserInput, IDLE_SLEEP_AFTER)) {
      return
    }

    this.config.aspect = (Properties.viewportWidth || 1) / (Properties.viewportHeight || 1)

    // Compute curl
    this.materials.curl.uniforms.u_texelSize.value.setScalar(this.config.simTexelSize)
    this.materials.curl.uniforms.u_tVelocity.value = this.fbos.velocity.read.texture
    FBOHelper.render(this.materials.curl, this.fbos.curl)

    // Apply vorticity confinement
    this.materials.vorticity.uniforms.u_texelSize.value.setScalar(this.config.simTexelSize)
    this.materials.vorticity.uniforms.u_tVelocity.value = this.fbos.velocity.read.texture
    this.materials.vorticity.uniforms.u_tCurl.value = this.fbos.curl.texture
    this.materials.vorticity.uniforms.u_curl.value = this.config.curlStrength
    this.materials.vorticity.uniforms.u_dt.value = Properties.deltaTime
    FBOHelper.render(this.materials.vorticity, this.fbos.velocity.write)
    this.fbos.velocity.swap()

    // Compute divergence of velocity field
    this.materials.divergence.uniforms.u_texelSize.value.setScalar(this.config.simTexelSize)
    this.materials.divergence.uniforms.u_tVelocity.value = this.fbos.velocity.read.texture
    FBOHelper.render(this.materials.divergence, this.fbos.divergence)

    // Clear pressure field with dissipation
    this.materials.clear.uniforms.u_tTexture.value = this.fbos.pressure.read.texture
    this.materials.clear.uniforms.u_value.value = this.config.pressureDissipation
    this.materials.clear.uniforms.u_dt.value = Properties.deltaTime
    FBOHelper.render(this.materials.clear, this.fbos.pressure.write)
    this.fbos.pressure.swap()

    // Solve for pressure using Jacobi iteration
    this.materials.pressure.uniforms.u_texelSize.value.setScalar(this.config.simTexelSize)
    this.materials.pressure.uniforms.u_tDivergence.value = this.fbos.divergence.texture

    for (let iteration = 0; iteration < this.config.pressureIterations; iteration++) {
      this.materials.pressure.uniforms.u_tPressure.value = this.fbos.pressure.read.texture
      FBOHelper.render(this.materials.pressure, this.fbos.pressure.write)
      this.fbos.pressure.swap()
    }

    // Subtract pressure gradient from velocity to make it divergence-free
    this.materials.gradientSubtract.uniforms.u_texelSize.value.setScalar(this.config.simTexelSize)
    this.materials.gradientSubtract.uniforms.u_tPressure.value = this.fbos.pressure.read.texture
    this.materials.gradientSubtract.uniforms.u_tVelocity.value = this.fbos.velocity.read.texture
    FBOHelper.render(this.materials.gradientSubtract, this.fbos.velocity.write)
    this.fbos.velocity.swap()

    // Advect velocity field
    this.materials.advection.uniforms.u_texelSize.value.setScalar(this.config.simTexelSize)
    this.materials.advection.uniforms.u_tVelocity.value = this.fbos.velocity.read.texture
    this.materials.advection.uniforms.u_tSource.value = this.fbos.velocity.read.texture
    this.materials.advection.uniforms.u_dt.value = Properties.deltaTime
    this.materials.advection.uniforms.u_dissipation.value = this.config.velocityDissipation
    FBOHelper.render(this.materials.advection, this.fbos.velocity.write)
    this.fbos.velocity.swap()

    this.uniforms.velocity.value = this.fbos.velocity.read.texture
  }

  constructor(options: FluidSimOptions) {
    this.config = {
      ...options,
      simTexelSize: 1 / options.simRes,
      aspect: 1,
    }

    this.point = {
      position: new Vector2(0.5, 0.5),
      prevPosition: new Vector2(0.5, 0.5),
      lastUpdate: 0,
      lastSplat: 0,
      velocity: 0,
    }

    this.fbos = this.createFBOs()
    this.materials = this.createMaterials()

    this.uniforms = { velocity: { value: null } }

    this.solve = this.solve.bind(this)
    this.enable()
  }

  enable(): void {
    if (!this.isRunning) {
      this.isRunning = true
      RAFCollection.add(this.solve)
    }
  }

  disable(): void {
    if (this.isRunning) {
      this.isRunning = false
      RAFCollection.remove(this.solve)
    }
  }

  dispose(): void {
    this.disable()

    this.materials.clear.dispose()
    this.materials.splat.dispose()
    this.materials.curl.dispose()
    this.materials.vorticity.dispose()
    this.materials.divergence.dispose()
    this.materials.pressure.dispose()
    this.materials.gradientSubtract.dispose()
    this.materials.advection.dispose()

    this.fbos.velocity.dispose()
    this.fbos.pressure.dispose()
    this.fbos.divergence.dispose()
    this.fbos.curl.dispose()
  }
}
