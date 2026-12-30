import type { Casuale } from '../comune/casuale'
import type { Vec3 } from '../comune/tipi'
import { sommaScalata } from '../comune/vettori'
import type { Capsula } from '../fisica/contatti'
import { GRAVITA, LARGHEZZA_PORTA, ZONE_PUNIZIONE } from '../fisica/costanti'
import {
  ALTEZZA_GIOCATORE,
  ALTEZZA_SALTO,
  DISTANZA_BARRIERA,
  GIOCATORI_BARRIERA,
  PASSO_BARRIERA,
  RAGGIO_GIOCATORE,
  RITARDO_SALTO,
} from './parametri'

/** Tutto ciò che è deciso sulla barriera prima del tiro. */
export type Barriera = {
  /** Palo coperto: -1 il sinistro, 1 il destro, visti da chi calcia. */
  palo: -1 | 1
  /** Piedi di ogni giocatore prima del salto. */
  giocatori: Vec3[]
  /** Direzione orizzontale dal pallone al palo coperto, di modulo 1: i giocatori le stanno perpendicolari. */
  normale: Vec3
  /** Secondi tra la partenza del tiro e il salto. */
  ritardo: number
  /** Quota massima dei piedi nel salto. */
  altezza: number
}

const [, ZONA_CENTRALE] = ZONE_PUNIZIONE

/**
 * Estrae sempre tre valori, nello stesso ordine: palo della zona centrale, ritardo e altezza del salto.
 * La zona si ricava dalla partenza effettiva, che può essere diversa da quella estratta dal seed (S8.2).
 */
export function estraiBarriera(casuale: Casuale, partenza: Readonly<Vec3>): Barriera {
  const paloEstratto = casuale() < 0.5 ? -1 : 1
  const ritardo = RITARDO_SALTO.minimo + (RITARDO_SALTO.massimo - RITARDO_SALTO.minimo) * casuale()
  const altezza = ALTEZZA_SALTO.minima + (ALTEZZA_SALTO.massima - ALTEZZA_SALTO.minima) * casuale()

  const centrale = Math.abs(partenza.x) <= ZONA_CENTRALE.massima
  const palo = centrale ? paloEstratto : partenza.x < 0 ? -1 : 1
  const quanti = centrale ? GIOCATORI_BARRIERA.centrale : GIOCATORI_BARRIERA.laterale

  const dx = (palo * LARGHEZZA_PORTA) / 2 - partenza.x
  const dz = -partenza.z
  const distanza = Math.hypot(dx, dz)
  const normale = { x: dx / distanza, y: 0, z: dz / distanza }
  const lungoLaBarriera = { x: -normale.z, y: 0, z: normale.x }
  const centro = sommaScalata({ ...partenza, y: 0 }, normale, DISTANZA_BARRIERA)
  const giocatori = Array.from({ length: quanti }, (_, i) =>
    sommaScalata(centro, lungoLaBarriera, (i - (quanti - 1) / 2) * PASSO_BARRIERA),
  )
  return { palo, giocatori, normale, ritardo, altezza }
}

/** Piedi di ogni giocatore `tempo` secondi dopo la partenza del tiro: un solo salto, uguale per tutti. */
export function piediAl({ giocatori, ritardo, altezza }: Barriera, tempo: number): Vec3[] {
  const t = Math.max(0, tempo - ritardo)
  const y = Math.max(0, Math.sqrt(2 * GRAVITA * altezza) * t - (GRAVITA * t * t) / 2)
  return giocatori.map((g) => ({ ...g, y }))
}

/** Secondi dalla partenza del tiro dopo i quali i giocatori sono di nuovo a terra. */
export function fineSalto({ ritardo, altezza }: Barriera): number {
  return ritardo + 2 * Math.sqrt((2 * altezza) / GRAVITA)
}

/** I corpi dei giocatori `tempo` secondi dopo la partenza del tiro. */
export function capsuleAl(b: Barriera, tempo: number): Capsula[] {
  return piediAl(b, tempo).map((piedi) => ({
    da: { ...piedi, y: piedi.y + RAGGIO_GIOCATORE },
    a: { ...piedi, y: piedi.y + ALTEZZA_GIOCATORE - RAGGIO_GIOCATORE },
    raggio: RAGGIO_GIOCATORE,
  }))
}

/** Distanza di un punto dal piano verticale che contiene i giocatori. */
export function distanzaDalPiano({ giocatori, normale }: Barriera, p: Readonly<Vec3>): number {
  const { x, z } = giocatori[0]!
  return Math.abs((p.x - x) * normale.x + (p.z - z) * normale.z)
}
