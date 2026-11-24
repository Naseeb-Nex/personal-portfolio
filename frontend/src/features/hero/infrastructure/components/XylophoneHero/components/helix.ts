import { Box3, BufferGeometry, Euler, InstancedBufferAttribute, InstancedBufferGeometry, Quaternion } from "three"

export type HelixConfig = {
  count: number
  radius: number
  tiltFalloff: number
  thetaStep: number
  thetaOffset: number
}

export type InstanceTransforms = {
  positions: Float32Array
  rotations: Float32Array
  tintOffsets: Float32Array
}

export type BuiltGeometry = {
  geometry: InstancedBufferGeometry
  localBox: Box3
  aStrikeTime: InstancedBufferAttribute
  transforms: InstanceTransforms
}

function wrap(a: number, n: number): number {
  return ((a % n) + n) % n
}

export function writeHelixTransforms(
  phase: number,
  geometryHeight: number,
  cfg: HelixConfig,
  positions: Float32Array,
  rotations: Float32Array,
  e: Euler,
  q: Quaternion
): void {
  const tiltX = Math.atan2(geometryHeight, cfg.radius * cfg.tiltFalloff)
  const halfHeight = ((cfg.count - 1) * geometryHeight) / 2

  for (let i = 0; i < cfg.count; i++) {
    const s = wrap(i + phase, cfg.count)
    const theta = s * cfg.thetaStep + cfg.thetaOffset

    positions[i * 3] = cfg.radius * Math.sin(theta)
    positions[i * 3 + 1] = s * geometryHeight - halfHeight
    positions[i * 3 + 2] = cfg.radius * Math.cos(theta)

    e.set(tiltX, theta, 0, "YXZ")
    q.setFromEuler(e)

    rotations[i * 4] = q.x
    rotations[i * 4 + 1] = q.y
    rotations[i * 4 + 2] = q.z
    rotations[i * 4 + 3] = q.w
  }
}

export function buildInstancedGeometry(
  baseGeometry: BufferGeometry,
  cfg: HelixConfig,
  tintWrap: number
): BuiltGeometry {
  const geometry = new InstancedBufferGeometry()
  geometry.copy(baseGeometry as unknown as InstancedBufferGeometry)
  geometry.instanceCount = cfg.count
  baseGeometry.computeBoundingBox()

  const positions = new Float32Array(cfg.count * 3)
  const rotations = new Float32Array(cfg.count * 4)
  const tintOffsets = new Float32Array(cfg.count)
  const aStrikeTime = new InstancedBufferAttribute(new Float32Array(cfg.count).fill(-1e3), 1)

  for (let i = 0; i < cfg.count; i++) {
    tintOffsets[i] = (i % tintWrap) / tintWrap
  }

  const e = new Euler()
  const q = new Quaternion()
  const height = baseGeometry.boundingBox!.max.y - baseGeometry.boundingBox!.min.y

  writeHelixTransforms(0, height, cfg, positions, rotations, e, q)

  geometry.setAttribute("aPos", new InstancedBufferAttribute(positions, 3))
  geometry.setAttribute("aRot", new InstancedBufferAttribute(rotations, 4))
  geometry.setAttribute("aTintOffset", new InstancedBufferAttribute(tintOffsets, 1))
  geometry.setAttribute("aStrikeTime", aStrikeTime)

  return {
    geometry,
    localBox: baseGeometry.boundingBox!,
    aStrikeTime,
    transforms: { positions, rotations, tintOffsets },
  }
}
