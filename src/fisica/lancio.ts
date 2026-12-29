import type { Comando, Modalita, Vec3 } from '../comune/tipi'
import {
  DEVIAZIONE_AL_BORDO_GRADI,
  DEVIAZIONE_MASSIMA_GRADI,
  EFFETTO_LATERALE,
  EFFETTO_VERTICALE,
  ELEVAZIONE_AGGIUNTA_GRADI,
  ELEVAZIONE_CENTRALE_GRADI,
  IMPATTO_MASSIMO,
  POTENZA_MINIMA,
  RAGGIO_PALLONE,
  RIDUZIONE_DEVIAZIONE,
  VELOCITA_LANCIO,
} from './costanti'
import type { Pallone } from './pallone'

const RADIANTI = Math.PI / 180

/** S2.2: un punto oltre il limite si riporta al bordo valido lungo il raggio. */
export function puntoValido(u: number, v: number): { u: number; v: number } {
  const distanza = Math.hypot(u, v)
  if (distanza <= IMPATTO_MASSIMO) return { u, v }
  const scala = IMPATTO_MASSIMO / distanza
  return { u: u * scala, v: v * scala }
}

/** Gradi tra la direzione del centro della porta e quella del tiro, con il segno di `lato`, da -1 a 1. */
function deviazione(modalita: Modalita, q: number, lato: number): number {
  const base = DEVIAZIONE_MASSIMA_GRADI * (1 - RIDUZIONE_DEVIAZIONE * q)
  const alBordo = DEVIAZIONE_AL_BORDO_GRADI[modalita] ?? base
  const oltreMeta = Math.max(0, 2 * Math.abs(lato) - 1)
  return base * lato + Math.sign(lato) * (alBordo - base) * oltreMeta
}

/** Presuppone un comando valido: punto già passato da `puntoValido` e potenza tra 0,1 e 1. */
export function lancia(
  modalita: Modalita,
  partenza: Readonly<Vec3>,
  c: Comando,
  opzioni: { effetto: boolean } = { effetto: true },
): Pallone {
  const q = (c.potenza - POTENZA_MINIMA) / (1 - POTENZA_MINIMA)
  const lato = c.u / IMPATTO_MASSIMO
  const alto = c.v / IMPATTO_MASSIMO

  const { minima, massima } = VELOCITA_LANCIO[modalita]
  const s = minima + (massima - minima) * q

  const elevazione =
    RADIANTI *
    (alto >= 0
      ? ELEVAZIONE_CENTRALE_GRADI * (1 - alto)
      : ELEVAZIONE_CENTRALE_GRADI - ELEVAZIONE_AGGIUNTA_GRADI * alto)

  // Azimut positivo verso destra; 0 è la direzione perpendicolare alla porta.
  const versoCentroPorta = Math.atan2(-partenza.x, partenza.z)
  const azimut = versoCentroPorta - RADIANTI * deviazione(modalita, q, lato)

  const laterale = opzioni.effetto ? (EFFETTO_LATERALE * c.u * s) / RAGGIO_PALLONE : 0
  const verticale = opzioni.effetto ? (-EFFETTO_VERTICALE * alto * s) / RAGGIO_PALLONE : 0

  return {
    posizione: { ...partenza },
    velocita: {
      x: s * Math.cos(elevazione) * Math.sin(azimut),
      y: s * Math.sin(elevazione),
      z: -s * Math.cos(elevazione) * Math.cos(azimut),
    },
    effetto: {
      x: verticale * Math.cos(azimut),
      y: laterale,
      z: verticale * Math.sin(azimut),
    },
  }
}
