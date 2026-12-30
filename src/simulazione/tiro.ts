import { capsuleAl, distanzaDalPiano, piediAl, type Barriera } from '../avversari/barriera'
import { DURATA_PREPARAZIONE } from '../avversari/parametri'
import {
  fineTuffo,
  pianificaPortiere,
  portiereAl,
  portiereFermo,
  prevediArrivo,
  type ArrivoPrevisto,
  type PianoPortiere,
  type Portiere,
} from '../avversari/portiere'
import type { Comando, Esito, Uscita, Vec3 } from '../comune/tipi'
import { interpola, modulo } from '../comune/vettori'
import { urtaBarriera, urtaPorta, urtaPortiere, urtaTerreno } from '../fisica/contatti'
import {
  ALTEZZA_PORTA,
  DISTANZA_CONTATTI_BARRIERA,
  DISTANZA_CONTATTI_PORTA,
  DISTANZA_RITORNO,
  DT,
  DURATA_MASSIMA,
  FOTOGRAMMA_MASSIMO,
  LARGHEZZA_PORTA,
  RAGGIO_PALLONE,
  VELOCITA_FERMO,
} from '../fisica/costanti'
import { lancia } from '../fisica/lancio'
import { avanza, type Pallone } from '../fisica/pallone'
import type { Scenario } from './scenario'

export { POTENZA_MINIMA } from '../fisica/costanti'

export type Contatto = 'portiere' | 'palo' | 'barriera'

const ESITO_CONTATTO: Record<Contatto, Esito> = { portiere: 'Parata', palo: 'Palo', barriera: 'Barriera' }

export type Istantanea = {
  /** Secondi simulati dalla partenza. */
  tempo: number
  pallone: Pallone
  /** null se il tiro è a porta vuota. */
  portiere: Portiere | null
  /** Piedi di ogni giocatore; null se la barriera manca. */
  barriera: Vec3[] | null
  ultimoContatto: Contatto | null
  esito: Esito | null
  /** A tiro finito, dove il pallone ha superato del tutto la linea o, se non l'ha fatto, dove si trova. */
  arrivo: Vec3 | null
  /** Solo con esito "Fuori". */
  uscita: Uscita | null
}

export type Tiro = {
  /** Avanza di `DT`; a tiro finito non fa nulla. */
  passo(): void
  istantanea(): Istantanea
  /**
   * Il portiere `tempo` secondi dopo la partenza, anche oltre la fine del tiro: serve solo al disegno, che completa così il
   * movimento già iniziato. Dopo una parata resta dov'è, e un tuffo non ancora iniziato non comincia. null a porta vuota.
   */
  portiereMostrato(tempo: number): Portiere | null
  /** A tiro finito, secondi dalla partenza dopo i quali `portiereMostrato` non cambia più. */
  fermoDa(): number
}

/** Dice se il tiro è finito senza costruire l'istantanea, che ricalcola il portiere. */
type TiroSimulato = Tiro & { finito(): boolean }

/** Le due opzioni tolgono l'avversario solo dal tiro: lo scenario non cambia. */
export type OpzioniTiro = {
  /** Vale true se manca. */
  portiere?: boolean
  /** Vale true se manca; nei rigori non ha effetto. */
  barriera?: boolean
  /** Risultato di `prevediArrivoTiro` per la stessa partenza e lo stesso comando, per non ricalcolarlo a ogni seed. */
  arrivoPrevisto?: ArrivoPrevisto
}

/** Pallone e avversari fermi, prima del tiro. */
export function istantaneaIniziale(s: Scenario): Istantanea {
  const fermo = { x: 0, y: 0, z: 0 }
  return {
    tempo: 0,
    pallone: { posizione: { ...s.partenza }, velocita: { ...fermo }, effetto: { ...fermo } },
    portiere: portiereFermo(s.portiere),
    barriera: piediBarriera(s, 0),
    ultimoContatto: null,
    esito: null,
    arrivo: null,
    uscita: null,
  }
}

/**
 * Piedi dei giocatori `tempo` secondi dopo la partenza del tiro, anche oltre la sua fine: il disegno completa così il
 * salto dopo l'esito. null senza barriera.
 */
export function piediBarriera(s: Scenario, tempo: number): Vec3[] | null {
  return s.modalita === 'punizioni' ? piediAl(s.barriera, tempo) : null
}

/** Arrivo senza ostacoli: dipende da modalità, partenza e comando, non dal seed. */
export function prevediArrivoTiro(s: Scenario, c: Comando): ArrivoPrevisto {
  return prevediArrivo(lancia(s.modalita, s.partenza, c))
}

export function creaTiro(s: Scenario, c: Comando, opzioni: OpzioniTiro = {}): TiroSimulato {
  const pallone = lancia(s.modalita, s.partenza, c)
  const barriera = s.modalita === 'punizioni' && opzioni.barriera !== false ? s.barriera : null
  if (opzioni.portiere === false) return creaTiroDaPallone(pallone, null, barriera)
  return creaTiroDaPallone(pallone, pianificaPortiere(s.modalita, s.portiere, pallone, opzioni.arrivoPrevisto), barriera)
}

/** Tiro con un pallone già in moto, senza passare dal comando. */
export function creaTiroDaPallone(
  iniziale: Pallone,
  piano: PianoPortiere | null = null,
  barriera: Barriera | null = null,
): TiroSimulato {
  const pallone = { ...iniziale }
  let passi = 0
  let ultimoContatto: Contatto | null = null
  let esito: Esito | null = null
  let arrivo: Vec3 | null = null
  let uscita: Uscita | null = null

  function concludi(punto: Vec3, oltreLinea: boolean) {
    arrivo = punto
    const gol = oltreLinea && Math.abs(punto.x) < LARGHEZZA_PORTA / 2 && punto.y < ALTEZZA_PORTA
    esito = gol ? 'Gol' : ultimoContatto === null ? 'Fuori' : ESITO_CONTATTO[ultimoContatto]
    if (esito === 'Fuori') uscita = oltreLinea ? uscitaOltreLinea(punto.x) : 'non-arrivato'
  }

  function fermoDa(): number {
    const fine = passi * DT
    if (piano === null || esito === 'Parata') return fine
    if (fine >= piano.inizioTuffo) return Math.max(fine, fineTuffo(piano))
    // Finisce solo di piegarsi: il pallone non arriva più
    return Math.max(fine, Math.min(piano.inizioTuffo, piano.ritardo + DURATA_PREPARAZIONE))
  }

  return {
    passo() {
      if (esito !== null) return
      const prima = { ...pallone }
      avanza(pallone, DT)
      urtaTerreno(pallone, DT)
      passi++
      let contatto: Contatto | null = null
      // Lontano dalla linea nessun contatto è possibile: non calcolarli dimezza i tempi della misura di S8.
      if (Math.abs(pallone.posizione.z) < DISTANZA_CONTATTI_PORTA) {
        if (piano !== null && urtaPortiere(prima, pallone, portiereAl(piano, passi * DT).capsula)) contatto = 'portiere'
        else if (urtaPorta(prima, pallone)) contatto = 'palo'
      }
      if (
        barriera !== null &&
        distanzaDalPiano(barriera, pallone.posizione) < DISTANZA_CONTATTI_BARRIERA &&
        urtaBarriera(prima, pallone, capsuleAl(barriera, passi * DT), barriera.normale)
      )
        contatto = 'barriera'
      ultimoContatto = contatto ?? ultimoContatto

      const { posizione, velocita } = pallone
      if (posizione.z <= -RAGGIO_PALLONE) {
        const t = (prima.posizione.z + RAGGIO_PALLONE) / (prima.posizione.z - posizione.z)
        concludi(interpola(prima.posizione, posizione, t), true)
        return
      }
      const tornaIndietro = velocita.z > 0 && posizione.z > DISTANZA_RITORNO
      // Solo se è appoggiato a qualcosa: in aria un pallone quasi fermo può ancora cadere in porta.
      const appoggiato = posizione.y <= RAGGIO_PALLONE || contatto !== null
      const fermo = appoggiato && modulo(velocita) < VELOCITA_FERMO
      if (tornaIndietro || fermo || passi * DT >= DURATA_MASSIMA) concludi({ ...posizione }, false)
    },
    finito: () => esito !== null,
    portiereMostrato: (tempo) => piano && portiereAl(piano, esito === null ? tempo : Math.min(tempo, fermoDa())),
    fermoDa,
    istantanea: () => ({
      tempo: passi * DT,
      pallone: {
        posizione: { ...pallone.posizione },
        velocita: { ...pallone.velocita },
        effetto: { ...pallone.effetto },
      },
      portiere: piano && portiereAl(piano, passi * DT),
      barriera: barriera && piediAl(barriera, passi * DT),
      ultimoContatto,
      esito,
      arrivo: arrivo && { ...arrivo },
      uscita,
    }),
  }
}

/** Fuori sia di lato sia in alto vale il lato (S7.8). */
function uscitaOltreLinea(x: number): Uscita {
  if (x <= -LARGHEZZA_PORTA / 2) return 'sinistra'
  return x >= LARGHEZZA_PORTA / 2 ? 'destra' : 'sopra'
}

/**
 * Esegue i passi interi contenuti nel tempo reale di un fotogramma più il residuo del precedente.
 * Restituisce il nuovo residuo, sempre minore di `DT`.
 */
export function avanzaFotogramma(tiro: Pick<Tiro, 'passo'>, residuo: number, secondi: number): number {
  let tempo = residuo + Math.min(secondi, FOTOGRAMMA_MASSIMO)
  while (tempo >= DT) {
    tiro.passo()
    tempo -= DT
  }
  return tempo
}

export type Volo = {
  /** Fa passare il tempo reale di un fotogramma e dà ciò che va disegnato. */
  avanza(secondi: number): Istantanea
} & Pick<Tiro, 'portiereMostrato' | 'fermoDa'>

/**
 * Un tiro seguito in tempo reale. Le posizioni sono interpolate tra gli ultimi due passi, altrimenti
 * il moto andrebbe a scatti: un fotogramma non contiene un numero intero di passi. La simulazione non cambia.
 */
export function creaVolo(tiro: Tiro): Volo {
  let attuale = tiro.istantanea()
  let precedente = attuale
  let residuo = 0
  const osservato = {
    passo() {
      tiro.passo()
      precedente = attuale
      attuale = tiro.istantanea()
    },
  }
  return {
    avanza(secondi) {
      residuo = avanzaFotogramma(osservato, residuo, secondi)
      return attuale.esito === null ? interpolaIstantanee(precedente, attuale, residuo / DT) : attuale
    },
    portiereMostrato: tiro.portiereMostrato,
    fermoDa: tiro.fermoDa,
  }
}

function interpolaIstantanee(a: Istantanea, b: Istantanea, t: number): Istantanea {
  const portiere = a.portiere && b.portiere && {
    centro: interpola(a.portiere.centro, b.portiere.centro, t),
    capsula: {
      da: interpola(a.portiere.capsula.da, b.portiere.capsula.da, t),
      a: interpola(a.portiere.capsula.a, b.portiere.capsula.a, t),
      raggio: a.portiere.capsula.raggio + (b.portiere.capsula.raggio - a.portiere.capsula.raggio) * t,
    },
    posa: a.portiere.posa + (b.portiere.posa - a.portiere.posa) * t,
    preparazione: a.portiere.preparazione + (b.portiere.preparazione - a.portiere.preparazione) * t,
  }
  const barriera = a.barriera && b.barriera && a.barriera.map((piedi, i) => interpola(piedi, b.barriera![i]!, t))
  return { ...b, pallone: { ...b.pallone, posizione: interpola(a.pallone.posizione, b.pallone.posizione, t) }, portiere, barriera }
}

export type Risultato = {
  esito: Esito
  tempo: number
  arrivo: Vec3
  ultimoContatto: Contatto | null
  uscita: Uscita | null
}

export function simulaTiro(s: Scenario, c: Comando, opzioni?: OpzioniTiro): Risultato {
  const tiro = creaTiro(s, c, opzioni)
  while (!tiro.finito()) tiro.passo()
  const { esito, tempo, arrivo, ultimoContatto, uscita } = tiro.istantanea()
  if (esito === null || arrivo === null) throw new Error('Il tiro è finito senza un esito')
  return { esito, tempo, arrivo, ultimoContatto, uscita }
}
