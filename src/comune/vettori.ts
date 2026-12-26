import type { Vec3 } from './tipi'

export function modulo(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z)
}

export function prodottoScalare(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

/** a + b · k */
export function sommaScalata(a: Vec3, b: Vec3, k: number): Vec3 {
  return { x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k }
}

/** Punto tra a e b: a con t = 0, b con t = 1. */
export function interpola(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }
}

export function prodottoVettoriale(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}
