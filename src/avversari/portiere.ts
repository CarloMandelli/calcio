import type { Casuale } from '../comune/casuale'
import type { Modalita, Vec3 } from '../comune/tipi'
import { interpola } from '../comune/vettori'
import { urtaTerreno, type Capsula } from '../fisica/contatti'
import { DT, DURATA_MASSIMA } from '../fisica/costanti'
import { avanza, type Pallone } from '../fisica/pallone'
import {
  ACCELERAZIONE_PORTIERE,
  ALTEZZA_CENTRO,
  ALTEZZA_MINIMA_CENTRO,
  ALTEZZA_MINIMA_ESTREMI,
  BASE_AL_CENTRO,
  BERSAGLIO_LATO_SBAGLIATO,
  BERSAGLIO_X_MASSIMO,
  BERSAGLIO_Y_MASSIMO,
  BERSAGLIO_Y_MINIMO,
  CIMA_AL_CENTRO,
  CORPO_DAVANTI,
  CORPO_DAVANTI_TESO,
  CORPO_DIETRO,
  DISTANZA_DAL_BERSAGLIO,
  DURATA_POSA,
  ERRORE_MIRA,
  LETTURA,
  LIMITE_ZONA_CENTRALE,
  RAGGIO_AL_CENTRO,
  RAGGIO_CORPO,
  RITARDO_MASSIMO,
  RITARDO_MINIMO,
  SPOSTAMENTO_MINIMO,
  VELOCITA_PORTIERE,
} from './parametri'

/** Viste da chi calcia. */
const ZONE = ['sinistra', 'centro', 'destra'] as const
export type Zona = (typeof ZONE)[number]

/** Tutto ciò che il caso decide sul portiere, prima di conoscere il tiro. */
export type SceltePortiere = {
  /** Centro del corpo prima del tiro. */
  posizione: Vec3
  /** In [0, 1): legge la zona del tiro se è minore della probabilità di lettura. */
  lettura: number
  /** Zona scelta quando non legge il tiro. */
  zonaCasuale: Zona
  errore: { x: number; y: number }
  /** Secondi tra la partenza del tiro e l'inizio del movimento. */
  ritardo: number
}

/** Movimento deciso alla partenza del tiro. */
export type PianoPortiere = {
  zona: Zona
  ritardo: number
  /** Posizione iniziale e finale del centro del corpo. */
  da: Vec3
  a: Vec3
  /** Angolo finale del corpo rispetto alla verticale, positivo verso destra. */
  inclinazione: number
}

export type Portiere = {
  centro: Vec3
  capsula: Capsula
  /** Da 0, in piedi, a 1, posizione finale: serve solo al disegno. */
  posa: number
}

/** Estrae sempre cinque valori, nello stesso ordine; `x` è la posizione di partenza, già decisa. */
export function estraiPortiere(casuale: Casuale, x = 0): SceltePortiere {
  const lettura = casuale()
  const zonaCasuale = ZONE[Math.floor(casuale() * ZONE.length)]!
  // Box-Muller: due valori uniformi diventano due errori gaussiani indipendenti.
  const ampiezza = ERRORE_MIRA * Math.sqrt(-2 * Math.log(1 - casuale()))
  const angolo = 2 * Math.PI * casuale()
  const ritardo = RITARDO_MINIMO + (RITARDO_MASSIMO - RITARDO_MINIMO) * casuale()
  return {
    posizione: { x, y: ALTEZZA_CENTRO, z: 0 },
    lettura,
    zonaCasuale,
    errore: { x: ampiezza * Math.cos(angolo), y: ampiezza * Math.sin(angolo) },
    ritardo,
  }
}

export type ArrivoPrevisto = { punto: Vec3; tempo: number }

/** Dove e quando il pallone arriva alla linea di porta senza ostacoli o, se non ci arriva, dove si trova alla fine. */
export function prevediArrivo(iniziale: Readonly<Pallone>): ArrivoPrevisto {
  const p = { ...iniziale }
  let tempo = 0
  while (p.posizione.z > 0 && tempo < DURATA_MASSIMA) {
    const prima = p.posizione
    avanza(p, DT)
    urtaTerreno(p, DT)
    if (p.posizione.z <= 0) {
      const t = prima.z / (prima.z - p.posizione.z)
      return { punto: interpola(prima, p.posizione, t), tempo: tempo + t * DT }
    }
    tempo += DT
  }
  return { punto: p.posizione, tempo }
}

function limita(valore: number, minimo: number, massimo: number): number {
  return Math.min(massimo, Math.max(minimo, valore))
}

function zonaDi(x: number): Zona {
  if (Math.abs(x) <= LIMITE_ZONA_CENTRALE) return 'centro'
  return x < 0 ? 'sinistra' : 'destra'
}

function probabilitaDiLettura(modalita: Modalita, tempoDiVolo: number): number {
  const { massima, crescita } = LETTURA[modalita]
  if (crescita === undefined) return massima
  const { tempoMinimo, tempoMassimo } = crescita
  return massima * limita((tempoDiVolo - tempoMinimo) / (tempoMassimo - tempoMinimo), 0, 1)
}

/** `arrivo` si può passare se è già noto per lo stesso pallone: non dipende dalle scelte del portiere. */
export function pianificaPortiere(
  modalita: Modalita,
  scelte: SceltePortiere,
  pallone: Readonly<Pallone>,
  arrivo: ArrivoPrevisto = prevediArrivo(pallone),
): PianoPortiere {
  const { punto, tempo } = arrivo
  const zonaGiusta = zonaDi(punto.x)
  const zona = scelte.lettura < probabilitaDiLettura(modalita, tempo) ? zonaGiusta : scelte.zonaCasuale

  const da = scelte.posizione
  const lato = zona === 'sinistra' ? -1 : zona === 'destra' ? 1 : 0
  const bersaglio =
    zona === zonaGiusta
      ? {
          x: limita(punto.x + scelte.errore.x, -BERSAGLIO_X_MASSIMO, BERSAGLIO_X_MASSIMO),
          y: limita(punto.y + scelte.errore.y, BERSAGLIO_Y_MINIMO, BERSAGLIO_Y_MASSIMO),
        }
      : { x: lato * BERSAGLIO_LATO_SBAGLIATO.x, y: BERSAGLIO_LATO_SBAGLIATO.y }

  if (zona === 'centro') {
    // Il centro del corpo sale con le braccia: si muove anche chi non si sposta di lato (S5.2).
    const a = { x: bersaglio.x, y: (BASE_AL_CENTRO + CIMA_AL_CENTRO) / 2, z: da.z }
    return { zona, ritardo: scelte.ritardo, da, a, inclinazione: 0 }
  }

  const dx = bersaglio.x - da.x
  const dy = bersaglio.y - da.y
  const distanza = Math.hypot(dx, dy)
  const quota = Math.max(SPOSTAMENTO_MINIMO, distanza - DISTANZA_DAL_BERSAGLIO) / distanza
  const a = { x: da.x + dx * quota, y: Math.max(ALTEZZA_MINIMA_CENTRO, da.y + dy * quota), z: da.z }
  return { zona, ritardo: scelte.ritardo, da, a, inclinazione: Math.atan2(dx, dy) }
}

/** Il portiere prima del tiro. */
export function portiereFermo({ posizione }: SceltePortiere): Portiere {
  return {
    centro: { ...posizione },
    capsula: {
      da: { ...posizione, y: posizione.y - CORPO_DIETRO },
      a: { ...posizione, y: posizione.y + CORPO_DAVANTI },
      raggio: RAGGIO_CORPO,
    },
    posa: 0,
  }
}

/** Il portiere `tempo` secondi dopo la partenza del tiro. */
export function portiereAl(piano: PianoPortiere, tempo: number): Portiere {
  const t = Math.max(0, tempo - piano.ritardo)
  const { da, a } = piano

  const finoAllaMassima = VELOCITA_PORTIERE / ACCELERAZIONE_PORTIERE
  const percorso =
    t < finoAllaMassima
      ? (ACCELERAZIONE_PORTIERE * t * t) / 2
      : VELOCITA_PORTIERE * (t - finoAllaMassima / 2)
  const totale = Math.hypot(a.x - da.x, a.y - da.y)
  const centro = interpola(da, a, totale === 0 ? 1 : Math.min(1, percorso / totale))

  const posa = Math.min(1, t / DURATA_POSA)
  const verso = (iniziale: number, finale: number) => iniziale + (finale - iniziale) * posa

  if (piano.zona === 'centro') {
    return {
      centro,
      capsula: {
        da: { ...centro, y: verso(da.y - CORPO_DIETRO, BASE_AL_CENTRO) },
        a: { ...centro, y: verso(da.y + CORPO_DAVANTI, CIMA_AL_CENTRO) },
        raggio: verso(RAGGIO_CORPO, RAGGIO_AL_CENTRO),
      },
      posa,
    }
  }

  const angolo = piano.inclinazione * posa
  const lungoIlCorpo = (distanza: number): Vec3 => ({
    x: centro.x + distanza * Math.sin(angolo),
    y: Math.max(ALTEZZA_MINIMA_ESTREMI, centro.y + distanza * Math.cos(angolo)),
    z: centro.z,
  })
  return {
    centro,
    capsula: {
      da: lungoIlCorpo(-CORPO_DIETRO),
      a: lungoIlCorpo(verso(CORPO_DAVANTI, CORPO_DAVANTI_TESO)),
      raggio: RAGGIO_CORPO,
    },
    posa,
  }
}
