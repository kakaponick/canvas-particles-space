// Geometric-optics model of a whispering-gallery ray in a spherical dielectric resonator.
// This is a ray approximation, not a Maxwell eigenmode solver.
export type Vec3 = readonly [number, number, number]

export interface WgmConfig {
  radiusUm: number
  refractiveIndex: number
  wavelengthNm: number
  incidenceDeg: number
  absorptionDbPerCm: number
  scatterLoss: number
  maxBounces: number
}

export interface RaySegment {
  start: Vec3
  end: Vec3
  intensity: number
  incidenceDeg: number
  reflectance: number
  totalInternalReflection: boolean
}

export interface WgmResult {
  segments: RaySegment[]
  criticalAngleDeg: number
  azimuthalOrder: number
  finalIntensity: number
  completedBounces: number
  totalPathUm: number
  escaped: boolean
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s]
const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const normalize = (a: Vec3): Vec3 => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1
  return scale(a, 1 / length)
}

function fresnelReflectance(n1: number, n2: number, cosI: number) {
  const sinI2 = Math.max(0, 1 - cosI * cosI)
  const sinT2 = (n1 / n2) ** 2 * sinI2
  if (sinT2 >= 1) return 1
  const cosT = Math.sqrt(1 - sinT2)
  const rs = (n1 * cosI - n2 * cosT) / (n1 * cosI + n2 * cosT)
  const rp = (n2 * cosI - n1 * cosT) / (n2 * cosI + n1 * cosT)
  return 0.5 * (rs * rs + rp * rp)
}

export function simulateWgm(config: WgmConfig): WgmResult {
  const radius = Math.max(1, config.radiusUm)
  const n = Math.max(1.0001, config.refractiveIndex)
  const wavelengthUm = Math.max(1e-4, config.wavelengthNm / 1000)
  const incidence = Math.min(89.9, Math.max(0.1, config.incidenceDeg)) * Math.PI / 180
  const critical = Math.asin(1 / n)
  const criticalAngleDeg = critical * 180 / Math.PI
  // The azimuthal phase is set by the tangential wavevector at the ray's impact parameter.
  const azimuthalOrder = Math.max(1, Math.round(2 * Math.PI * n * radius * Math.sin(incidence) / wavelengthUm))

  // Start just inside the surface. The initial ray travels tangent to the equatorial plane.
  let position: Vec3 = [0, 0, radius * Math.sin(incidence) * (1 - 1e-7)]
  let direction: Vec3 = [1, 0, 0]
  let intensity = 1
  let totalPathUm = 0
  let escaped = false
  const segments: RaySegment[] = []
  const maxBounces = Math.max(1, Math.min(2000, Math.floor(config.maxBounces)))

  for (let bounce = 0; bounce < maxBounces; bounce++) {
    const projection = dot(position, direction)
    const discriminant = projection * projection + radius * radius - dot(position, position)
    if (discriminant < 0) break
    const distance = -projection + Math.sqrt(discriminant)
    if (!Number.isFinite(distance) || distance <= 1e-8) break

    const end = add(position, scale(direction, distance))
    const normal = normalize(end)
    const cosI = Math.min(1, Math.max(0, Math.abs(dot(direction, normal))))
    const incidenceAtSurface = Math.acos(cosI)
    const isTir = incidenceAtSurface >= critical
    const reflectance = fresnelReflectance(n, 1, cosI)
    segments.push({
      start: position,
      end,
      intensity,
      incidenceDeg: incidenceAtSurface * 180 / Math.PI,
      reflectance,
      totalInternalReflection: isTir
    })
    totalPathUm += distance

    const absorption = 10 ** (-(Math.max(0, config.absorptionDbPerCm) * distance / 10_000) / 10)
    const scatter = Math.max(0, Math.min(0.5, config.scatterLoss))
    intensity *= reflectance * absorption * (1 - scatter)
    if (!isTir) escaped = true
    if (intensity < 0.001) break

    direction = normalize(subtract(direction, scale(normal, 2 * dot(direction, normal))))
    position = add(end, scale(direction, radius * 1e-7))
  }

  return {
    segments,
    criticalAngleDeg,
    azimuthalOrder,
    finalIntensity: intensity,
    completedBounces: segments.length,
    totalPathUm,
    escaped
  }
}

export const DEFAULT_WGM_CONFIG: WgmConfig = {
  radiusUm: 100,
  refractiveIndex: 1.45,
  wavelengthNm: 1550,
  incidenceDeg: 82,
  absorptionDbPerCm: 0.01,
  scatterLoss: 0.0002,
  maxBounces: 180
}
