import type { Vec3 } from '../comune/tipi'
import { modulo, prodottoVettoriale, sommaScalata } from '../comune/vettori'
import {
  COEFFICIENTE_MAGNUS_MASSIMO,
  COEFFICIENTE_RESISTENZA,
  DENSITA_ARIA,
  GRAVITA,
  MASSA_PALLONE,
  RAGGIO_PALLONE,
} from './costanti'

/** Posizione in m, velocità in m/s, effetto (velocità angolare) in rad/s. */
export type Pallone = { posizione: Vec3; velocita: Vec3; effetto: Vec3 }

const K_ARIA = (0.5 * DENSITA_ARIA * Math.PI * RAGGIO_PALLONE ** 2) / MASSA_PALLONE

function accelerazione(velocita: Vec3, effetto: Vec3, aria: boolean): Vec3 {
  const gravita = { x: 0, y: -GRAVITA, z: 0 }
  const s = modulo(velocita)
  if (!aria || s === 0) return gravita

  const conResistenza = sommaScalata(gravita, velocita, -K_ARIA * COEFFICIENTE_RESISTENZA * s)

  const direzione = prodottoVettoriale(effetto, velocita)
  const lunghezza = modulo(direzione)
  if (lunghezza === 0) return conResistenza
  const cl = Math.min(COEFFICIENTE_MAGNUS_MASSIMO, (RAGGIO_PALLONE * modulo(effetto)) / s)
  return sommaScalata(conResistenza, direzione, (K_ARIA * cl * s * s) / lunghezza)
}

/** Avanza il volo di `dt` secondi al punto medio. Senza aria mancano sia la resistenza sia l'effetto Magnus. */
export function avanza(p: Pallone, dt: number, opzioni: { aria: boolean } = { aria: true }): void {
  const iniziale = accelerazione(p.velocita, p.effetto, opzioni.aria)
  const velocitaMedia = sommaScalata(p.velocita, iniziale, dt / 2)
  p.posizione = sommaScalata(p.posizione, velocitaMedia, dt)
  p.velocita = sommaScalata(p.velocita, accelerazione(velocitaMedia, p.effetto, opzioni.aria), dt)
}
