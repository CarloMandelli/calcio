import type { Casuale } from '../comune/casuale'
import type { Modalita, Vec3 } from '../comune/tipi'
import { interpola } from '../comune/vettori'
import { urtaTerreno, type Capsula } from '../fisica/contatti'
import { DT, DURATA_MASSIMA } from '../fisica/costanti'
import { avanza, type Pallone } from '../fisica/pallone'
import {
  ABBASSAMENTO,
  ACCELERAZIONE_PORTIERE,
  ALTEZZA_CENTRO,
  ALTEZZA_MINIMA_CENTRO,
  ALTEZZA_MINIMA_ESTREMI,
  ANTICIPO_MASSIMO,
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
  DISTANZE_MIRA,
  DURATA_POSA,
  DURATA_PREPARAZIONE,
  ERRORE_MIRA,
  ERRORE_MIRA_MASSIMO,
  LETTURA,
  LIMITE_ZONA_CENTRALE,
  PROBABILITA_TARDI,
  RAGGIO_AL_CENTRO,
  RAGGIO_CORPO,
  RITARDO_MASSIMO,
  RITARDO_MINIMO,
  RITARDO_TUFFO,
  SPOSTAMENTO_MINIMO,
  VELOCITA_PORTIERE,
  VOLO_PREPARAZIONE,
  VOLO_TARDI,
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
  /** Errore di mira, in deviazioni standard. */
  errore: { x: number; y: number }
  /** Secondi tra la partenza del tiro e l'inizio del movimento. */
  ritardo: number
  /** In [0, 1): decide se, e di quanto, il tuffo finisce prima o dopo l'arrivo del pallone. */
  tempismo: number
}

/** Movimento deciso alla partenza del tiro. */
export type PianoPortiere = {
  zona: Zona
  /** Secondi tra la partenza del tiro e l'inizio della preparazione. */
  ritardo: number
  /** Secondi tra la partenza del tiro e l'inizio del tuffo. */
  inizioTuffo: number
  /** Posizione iniziale, in piedi, e finale del centro del corpo. */
  da: Vec3
  a: Vec3
  /** Angolo finale del corpo rispetto alla verticale, positivo verso destra. */
  inclinazione: number
}

export type Portiere = {
  centro: Vec3
  capsula: Capsula
  /** Avanzamento del tuffo, da 0 a 1, posizione finale: serve solo al disegno. */
  posa: number
  /** Quanto è piegato, da 0, in piedi, a 1; nel tuffo torna a 0. Serve solo al disegno. */
  preparazione: number
}

/** Estrae sempre sei valori, nello stesso ordine; `x` è la posizione di partenza, già decisa. */
export function estraiPortiere(casuale: Casuale, x = 0): SceltePortiere {
  const lettura = casuale()
  const zonaCasuale = ZONE[Math.floor(casuale() * ZONE.length)]!
  // Box-Muller: due valori uniformi diventano due errori gaussiani indipendenti.
  const ampiezza = Math.sqrt(-2 * Math.log(1 - casuale()))
  const angolo = 2 * Math.PI * casuale()
  const ritardo = RITARDO_MINIMO + (RITARDO_MASSIMO - RITARDO_MINIMO) * casuale()
  const tempismo = casuale()
  return {
    posizione: { x, y: ALTEZZA_CENTRO, z: 0 },
    lettura,
    zonaCasuale,
    errore: { x: ampiezza * Math.cos(angolo), y: ampiezza * Math.sin(angolo) },
    ritardo,
    tempismo,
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

/** Quota percorsa tra due valori, da 0 a 1. */
function crescitaTra({ minimo, massimo }: { minimo: number; massimo: number }, valore: number): number {
  return limita((valore - minimo) / (massimo - minimo), 0, 1)
}

/** Ciò che supera un limite rientra di altrettanto: la mira resta imprecisa anche vicino a terra e ai pali. */
function rifletti(valore: number, minimo: number, massimo: number): number {
  const dentro = valore < minimo ? 2 * minimo - valore : valore > massimo ? 2 * massimo - valore : valore
  return limita(dentro, minimo, massimo)
}

/** Dove si tuffa quando la zona è giusta: l'arrivo del pallone più un errore, maggiore sui tiri angolati. */
export function mira(arrivo: Vec3, errore: SceltePortiere['errore']): { x: number; y: number } {
  const { verticale, centrale, angolato } = ERRORE_MIRA
  const orizzontale = centrale + (angolato - centrale) * crescitaTra(DISTANZE_MIRA, Math.abs(arrivo.x))
  const x = orizzontale * errore.x
  const y = verticale * errore.y
  const lunghezza = Math.hypot(x, y)
  const k = lunghezza > ERRORE_MIRA_MASSIMO ? ERRORE_MIRA_MASSIMO / lunghezza : 1
  // Senza riportarlo prima entro i limiti, un pallone molto fuori si rifletterebbe fino al lato opposto (S5.15)
  const arrivoX = limita(arrivo.x, -BERSAGLIO_X_MASSIMO, BERSAGLIO_X_MASSIMO)
  return {
    x: rifletti(arrivoX + k * x, -BERSAGLIO_X_MASSIMO, BERSAGLIO_X_MASSIMO),
    y: rifletti(arrivo.y + k * y, BERSAGLIO_Y_MINIMO, BERSAGLIO_Y_MASSIMO),
  }
}

/** `x` è la distanza dal punto da cui il portiere giudica il tiro. */
function zonaDi(x: number): Zona {
  if (Math.abs(x) <= LIMITE_ZONA_CENTRALE) return 'centro'
  return x < 0 ? 'sinistra' : 'destra'
}

function probabilitaDiLettura(modalita: Modalita, tempoDiVolo: number): number {
  const { massima, crescita } = LETTURA[modalita]
  if (crescita === undefined) return massima
  return massima * crescitaTra({ minimo: crescita.tempoMinimo, massimo: crescita.tempoMassimo }, tempoDiVolo)
}

/** `arrivo` si può passare se è già noto per lo stesso pallone: non dipende dalle scelte del portiere. */
export function pianificaPortiere(
  modalita: Modalita,
  scelte: SceltePortiere,
  pallone: Readonly<Pallone>,
  arrivo: ArrivoPrevisto = prevediArrivo(pallone),
): PianoPortiere {
  const { punto, tempo } = arrivo
  // Nelle punizioni parte di lato: un pallone vicino a lui è "al centro" anche se è lontano dal centro della porta
  const zonaGiusta = zonaDi(modalita === 'punizioni' ? punto.x - scelte.posizione.x : punto.x)
  const zona = scelte.lettura < probabilitaDiLettura(modalita, tempo) ? zonaGiusta : scelte.zonaCasuale

  const da = scelte.posizione
  const lato = zona === 'sinistra' ? -1 : zona === 'destra' ? 1 : 0
  const bersaglio =
    zona === zonaGiusta
      ? mira(punto, scelte.errore)
      : { x: lato * BERSAGLIO_LATO_SBAGLIATO.x, y: BERSAGLIO_LATO_SBAGLIATO.y }

  if (zona === 'centro') {
    // Il centro del corpo sale con le braccia: si muove anche chi non si sposta di lato (S5.2).
    const a = { x: bersaglio.x, y: (BASE_AL_CENTRO + CIMA_AL_CENTRO) / 2, z: da.z }
    return { zona, ritardo: scelte.ritardo, inizioTuffo: inizioTuffo(scelte, a, tempo), da, a, inclinazione: 0 }
  }

  const dx = bersaglio.x - da.x
  const dy = bersaglio.y - da.y
  const distanza = Math.hypot(dx, dy)
  const quota = Math.max(SPOSTAMENTO_MINIMO, distanza - DISTANZA_DAL_BERSAGLIO) / distanza
  const a = { x: da.x + dx * quota, y: Math.max(ALTEZZA_MINIMA_CENTRO, da.y + dy * quota), z: da.z }
  return {
    zona,
    ritardo: scelte.ritardo,
    inizioTuffo: inizioTuffo(scelte, a, tempo),
    da,
    a,
    inclinazione: Math.atan2(dx, dy),
  }
}

/** Il tuffo parte in modo da finire quasi insieme all'arrivo del pallone; con un volo lungo, mai prima di essersi piegato. */
function inizioTuffo({ posizione, ritardo, tempismo }: SceltePortiere, a: Vec3, tempoDiVolo: number): number {
  const piegato = { ...posizione, y: posizione.y - ABBASSAMENTO }
  const primaPossibile = ritardo + DURATA_PREPARAZIONE * crescitaTra(VOLO_PREPARAZIONE, tempoDiVolo)
  return Math.max(primaPossibile, tempoDiVolo + erroreSuiTempi(tempismo, tempoDiVolo) - durataTuffo(piegato, a))
}

/** Secondi tra l'arrivo del pallone e la fine voluta del tuffo; negativi se il tuffo finisce prima. */
function erroreSuiTempi(tempismo: number, tempoDiVolo: number): number {
  if (tempismo >= PROBABILITA_TARDI) {
    return (-ANTICIPO_MASSIMO * (tempismo - PROBABILITA_TARDI)) / (1 - PROBABILITA_TARDI)
  }
  const { minimo, massimo } = RITARDO_TUFFO
  const ritardo = minimo + ((massimo - minimo) * tempismo) / PROBABILITA_TARDI
  return ritardo * crescitaTra(VOLO_TARDI, tempoDiVolo)
}

/** Il centro accelera fino alla velocità massima e poi la mantiene: durata e lunghezza dello scatto iniziale. */
const DURATA_SCATTO = VELOCITA_PORTIERE / ACCELERAZIONE_PORTIERE
const LUNGHEZZA_SCATTO = (VELOCITA_PORTIERE * DURATA_SCATTO) / 2

/** Metri percorsi dal centro `t` secondi dopo l'inizio del tuffo. */
function percorso(t: number): number {
  return t < DURATA_SCATTO ? (ACCELERAZIONE_PORTIERE * t * t) / 2 : VELOCITA_PORTIERE * (t - DURATA_SCATTO / 2)
}

/** Secondi per arrivare da `da` ad `a` e completare la posa. */
function durataTuffo(da: Vec3, a: Vec3): number {
  const distanza = Math.hypot(a.x - da.x, a.y - da.y)
  const tempo =
    distanza < LUNGHEZZA_SCATTO
      ? Math.sqrt((2 * distanza) / ACCELERAZIONE_PORTIERE)
      : DURATA_SCATTO + (distanza - LUNGHEZZA_SCATTO) / VELOCITA_PORTIERE
  return Math.max(DURATA_POSA, tempo)
}

/** Secondi tra la partenza del tiro e la fine del tuffo, quando corpo e braccia sono fermi. */
export function fineTuffo(piano: PianoPortiere): number {
  // Parte dalla posizione raggiunta, che può non essere tutta piegata
  return piano.inizioTuffo + durataTuffo(portiereAl(piano, piano.inizioTuffo).centro, piano.a)
}

/** Quanto è piegato, da 0 a 1, `t` secondi dopo l'inizio della preparazione: parte e si ferma con velocità zero. */
function piegamento(t: number): number {
  const q = limita(t / DURATA_PREPARAZIONE, 0, 1)
  return q * q * (3 - 2 * q)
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
    preparazione: 0,
  }
}

/** Il portiere `tempo` secondi dopo la partenza del tiro. */
export function portiereAl(piano: PianoPortiere, tempo: number): Portiere {
  // Il tuffo comincia dalla posizione raggiunta, anche se la piega non è finita
  const piega = piegamento(Math.min(tempo, piano.inizioTuffo) - piano.ritardo)
  const abbassamento = ABBASSAMENTO * piega
  const da = { ...piano.da, y: piano.da.y - abbassamento }
  const { a } = piano
  // La base resta ferma: il corpo si accorcia sopra e sotto il centro
  const dietro = CORPO_DIETRO - abbassamento
  const davanti = CORPO_DAVANTI - abbassamento

  const t = Math.max(0, tempo - piano.inizioTuffo)
  const totale = Math.hypot(a.x - da.x, a.y - da.y)
  const centro = interpola(da, a, totale === 0 ? 1 : Math.min(1, percorso(t) / totale))

  const posa = Math.min(1, t / DURATA_POSA)
  const preparazione = piega * (1 - posa)
  const verso = (iniziale: number, finale: number) => iniziale + (finale - iniziale) * posa

  if (piano.zona === 'centro') {
    return {
      centro,
      capsula: {
        da: { ...centro, y: verso(da.y - dietro, BASE_AL_CENTRO) },
        a: { ...centro, y: verso(da.y + davanti, CIMA_AL_CENTRO) },
        raggio: verso(RAGGIO_CORPO, RAGGIO_AL_CENTRO),
      },
      posa,
      preparazione,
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
      da: lungoIlCorpo(-verso(dietro, CORPO_DIETRO)),
      a: lungoIlCorpo(verso(davanti, CORPO_DAVANTI_TESO)),
      raggio: RAGGIO_CORPO,
    },
    posa,
    preparazione,
  }
}
