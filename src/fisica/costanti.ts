import type { Modalita, Vec3 } from '../comune/tipi'

// Misure regolamentari (S4.1), in metri
export const RAGGIO_PALLONE = 0.11
export const LARGHEZZA_PORTA = 7.32
export const ALTEZZA_PORTA = 2.44
export const DISTANZA_RIGORE = 11
export const PARTENZA_RIGORE: Readonly<Vec3> = { x: 0, y: RAGGIO_PALLONE, z: DISTANZA_RIGORE }

// Partenza delle punizioni (S6.2): distanza dalla linea di porta e, in ogni zona, `x` rispetto al centro della porta
export const DISTANZA_PUNIZIONE = { minima: 18, massima: 25 }
export const ZONE_PUNIZIONE = [
  { minima: -12, massima: -6 },
  { minima: -3, massima: 3 },
  { minima: 6, massima: 12 },
] as const

// Comando
export const IMPATTO_MASSIMO = 0.8
export const POTENZA_MINIMA = 0.1

// Lancio
/** Velocità iniziale in m/s alla potenza minima e a quella massima. */
export const VELOCITA_LANCIO: Record<Modalita, { minima: number; massima: number }> = {
  rigori: { minima: 12, massima: 30 },
  punizioni: { minima: 15, massima: 32 },
}
export const ELEVAZIONE_CENTRALE_GRADI = 5
export const ELEVAZIONE_AGGIUNTA_GRADI = 25
export const DEVIAZIONE_MASSIMA_GRADI = 16
/** Quota di deviazione persa alla potenza massima: più il tiro è forte, meno si allarga. */
export const RIDUZIONE_DEVIAZIONE = 0.45
/**
 * Deviazione di un colpo al bordo laterale, uguale a ogni potenza: oltre metà zona laterale ci si arriva
 * in linea retta e il tiro può uscire accanto al palo (D18). Dove manca non c'è aggiunta.
 */
export const DEVIAZIONE_AL_BORDO_GRADI: Partial<Record<Modalita, number>> = { rigori: 18.5 }
export const EFFETTO_LATERALE = 0.2
export const EFFETTO_VERTICALE = 0.12

// Volo
export const GRAVITA = 9.81
export const MASSA_PALLONE = 0.43
export const DENSITA_ARIA = 1.2
export const COEFFICIENTE_RESISTENZA = 0.25
export const COEFFICIENTE_MAGNUS_MASSIMO = 0.3

// Contatti
export const RAGGIO_PALO = 0.06
export type Superficie = { restituzione: number; attrito: number }
export const TERRENO: Superficie = { restituzione: 0.6, attrito: 0.3 }
export const PALO: Superficie = { restituzione: 0.7, attrito: 0.2 }
/** Avversari: al posto dell'attrito resta una quota fissa della velocità tangente. */
export type Corpo = { restituzione: number; tangenteResidua: number }
export const PORTIERE: Corpo = { restituzione: 0.3, tangenteResidua: 0.2 }
export const BARRIERA: Corpo = { restituzione: 0.3, tangenteResidua: 0.3 }
/** Quota di effetto che resta dopo un rimbalzo su terreno, pali o traversa. */
export const EFFETTO_DOPO_RIMBALZO = 0.7
/** Sotto questa velocità verticale, in m/s, il pallone non rimbalza più sul terreno: rotola. */
export const VELOCITA_ROTOLAMENTO = 0.3
export const DECELERAZIONE_ROTOLAMENTO = 0.6
/** Sotto questa velocità verso il palo, in m/s, il pallone non rimbalza più su pali e traversa: scivola. */
export const VELOCITA_APPOGGIO = 0.05
/**
 * Distanza del pallone dalla linea di porta, in m, oltre la quale non può toccare portiere, pali o traversa:
 * il contatto avviene al massimo a 0,41 m e un passo a 32 m/s è lungo 0,133 m.
 */
export const DISTANZA_CONTATTI_PORTA = 0.6
/** Come sopra, dal piano verticale che contiene i giocatori della barriera: il contatto avviene al massimo a 0,36 m. */
export const DISTANZA_CONTATTI_BARRIERA = 0.6

// Passo e fine del tiro
export const DT = 1 / 240
/** Tempo reale massimo, in s, che un fotogramma può far avanzare. */
export const FOTOGRAMMA_MASSIMO = 0.1
export const DURATA_MASSIMA = 5
export const VELOCITA_FERMO = 0.3
/** Distanza dalla porta, in m, oltre la quale un pallone che torna indietro chiude il tiro. */
export const DISTANZA_RITORNO = 2
