import type { Modalita } from '../comune/tipi'

// Lunghezze in m, tempi in s

// Portiere

/** Altezza del centro del corpo da fermo. */
export const ALTEZZA_CENTRO = 0.95
/** Oltre questa distanza dal centro della porta il pallone va in una zona laterale. */
export const LIMITE_ZONA_CENTRALE = 1

/** Distanza di partenza dal centro della porta nelle punizioni, dal lato opposto al palo coperto dalla barriera. */
export const DISTANZA_PORTIERE_PUNIZIONI = { minima: 0.3, massima: 1 }

/** Probabilità di leggere la zona del tiro: con `crescita` sale da 0 a `massima` tra i due tempi di volo. */
export type Lettura = { massima: number; crescita?: { tempoMinimo: number; tempoMassimo: number } }
export const LETTURA: Record<Modalita, Lettura> = {
  rigori: { massima: 0.55, crescita: { tempoMinimo: 0.42, tempoMassimo: 0.72 } },
  punizioni: { massima: 0.4 },
}

/** Deviazione standard dell'errore di mira. In orizzontale cresce con la distanza dell'arrivo dal centro della porta. */
export const ERRORE_MIRA = { verticale: 0.16, centrale: 0.16, angolato: 0.28 }
/** Fino alla prima distanza vale l'errore centrale, dalla seconda quello angolato. */
export const DISTANZE_MIRA = { minimo: 1, massimo: 2.5 }
/** Lunghezza massima dell'errore di mira. */
export const ERRORE_MIRA_MASSIMO = 0.5
export const BERSAGLIO_X_MASSIMO = 3.8
export const BERSAGLIO_Y_MINIMO = 0.15
export const BERSAGLIO_Y_MASSIMO = 2.5
/** Dove si tuffa quando sceglie il lato sbagliato. */
export const BERSAGLIO_LATO_SBAGLIATO = { x: 2, y: 0.9 }

// Uno scatto più lento non arriva sui tiri forti vicino al palo, che segnerebbero sempre (S8.4)
export const RITARDO_MINIMO = 0.02
export const RITARDO_MASSIMO = 0.06
export const ACCELERAZIONE_PORTIERE = 80
export const VELOCITA_PORTIERE = 6
/** Quanto si abbassa il centro del corpo nella preparazione, e in quanto tempo. */
export const ABBASSAMENTO = 0.12
export const DURATA_PREPARAZIONE = 0.15
/** Tempi di volo tra cui la preparazione garantita sale da zero alla durata intera. */
export const VOLO_PREPARAZIONE = { minimo: 0.7, massimo: 0.8 }
/** Il tuffo finisce di solito poco prima dell'arrivo del pallone, a volte poco dopo. */
export const ANTICIPO_MASSIMO = 0.12
export const PROBABILITA_TARDI = 0.15
export const RITARDO_TUFFO = { minimo: 0.05, massimo: 0.06 }
/** Tempi di volo tra cui quel ritardo sale da zero al valore pieno: sui tiri forti il portiere è già al limite. */
export const VOLO_TARDI = { minimo: 0.42, massimo: 0.6 }
/** Tempo per passare dalla posizione in piedi a quella finale. */
export const DURATA_POSA = 0.2

// Capsula in piedi e nel tuffo laterale: distanze dal centro lungo il corpo
export const RAGGIO_CORPO = 0.2
export const CORPO_DIETRO = 0.8
export const CORPO_DAVANTI = 0.95
export const CORPO_DAVANTI_TESO = 1.4
/** Il centro si ferma a questa distanza dal bersaglio: lo raggiungono le mani. */
export const DISTANZA_DAL_BERSAGLIO = 1.26
/** Con un bersaglio già a portata di mani il centro si sposta comunque, come chiede S5.2. */
export const SPOSTAMENTO_MINIMO = 0.3
export const ALTEZZA_MINIMA_CENTRO = 0.2
export const ALTEZZA_MINIMA_ESTREMI = 0.15

// Capsula verticale di chi resta al centro, a braccia alzate
export const RAGGIO_AL_CENTRO = 0.3
export const BASE_AL_CENTRO = 0.1
export const CIMA_AL_CENTRO = 2.3

// Barriera
/** Distanza regolamentare tra il pallone e il centro della barriera. */
export const DISTANZA_BARRIERA = 9.15
export const GIOCATORI_BARRIERA = { laterale: 3, centrale: 4 }
/** Tra i centri di due giocatori vicini. */
export const PASSO_BARRIERA = 0.5
export const ALTEZZA_GIOCATORE = 1.8
export const RAGGIO_GIOCATORE = 0.25
/** Secondi tra la partenza del tiro e il salto. */
export const RITARDO_SALTO = { minimo: 0, massimo: 0.3 }
export const ALTEZZA_SALTO = { minima: 0.3, massima: 0.5 }
