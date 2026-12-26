import type { Modalita, Vec3 } from '../comune/tipi'

// Misure regolamentari (S4.1), in metri
export const RAGGIO_PALLONE = 0.11
export const LARGHEZZA_PORTA = 7.32
export const ALTEZZA_PORTA = 2.44
export const DISTANZA_RIGORE = 11
export const PARTENZA_RIGORE: Readonly<Vec3> = { x: 0, y: RAGGIO_PALLONE, z: DISTANZA_RIGORE }

// Comando
export const IMPATTO_MASSIMO = 0.8
export const POTENZA_MINIMA = 0.1

// Lancio
/** Velocità iniziale in m/s alla potenza minima e a quella massima. */
export const VELOCITA_LANCIO: Record<Modalita, { minima: number; massima: number }> = {
  rigori: { minima: 12, massima: 30 },
}
export const ELEVAZIONE_CENTRALE_GRADI = 5
export const ELEVAZIONE_AGGIUNTA_GRADI = 25
export const DEVIAZIONE_MASSIMA_GRADI = 16
/** Quota di deviazione persa alla potenza massima: più il tiro è forte, meno si allarga. */
export const RIDUZIONE_DEVIAZIONE = 0.45
export const EFFETTO_LATERALE = 0.2
export const EFFETTO_VERTICALE = 0.12

// Volo
export const GRAVITA = 9.81
export const MASSA_PALLONE = 0.43
export const DENSITA_ARIA = 1.2
export const COEFFICIENTE_RESISTENZA = 0.25
export const COEFFICIENTE_MAGNUS_MASSIMO = 0.3
