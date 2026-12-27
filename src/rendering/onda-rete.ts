import type { Vec3 } from '../comune/tipi'
import { DURATA_ONDA } from './fine-tiro'

/** Spostamento massimo della rete, in m. */
const AMPIEZZA = 0.35
/** Distanza dal tocco, in m, a cui l'onda è ancora ben visibile. */
const ESTENSIONE = 0.9
const OSCILLAZIONI = 2
/** Vicino a terra e ai pali la rete è legata: l'onda cresce in questa distanza, in m. */
const DISTANZA_LEGATURA = 0.5

/**
 * Dove si trova un punto della rete `tempo` secondi dopo il tocco. L'onda parte e finisce a zero.
 * Da dietro il pallone la rete si vede di fronte: oltre a gonfiarsi verso il fondo deve muoversi nel suo piano.
 */
export function ondeggia(q: Vec3, tocco: Vec3, tempo: number): Vec3 {
  if (tempo <= 0 || tempo >= DURATA_ONDA) return q
  const resto = 1 - tempo / DURATA_ONDA
  const d = { x: (q.x - tocco.x) / ESTENSIONE, y: (q.y - tocco.y) / ESTENSIONE, z: (q.z - tocco.z) / ESTENSIONE }
  const vicinanza = Math.exp(-(d.x * d.x + d.y * d.y + d.z * d.z) / 2)
  const legatura = Math.min(1, Math.max(0, q.y) / DISTANZA_LEGATURA) * Math.min(1, Math.max(0, -q.z) / DISTANZA_LEGATURA)
  const onda = AMPIEZZA * Math.sin(2 * Math.PI * OSCILLAZIONI * (tempo / DURATA_ONDA)) * resto * vicinanza * legatura
  return { x: q.x + onda * d.x, y: q.y + onda * d.y, z: q.z - onda }
}
