import { creaCasuale } from '../comune/casuale'

/**
 * Tempo mostrato dal pubblico. `tempo` sono i secondi in cui è stato animato; `esultanza` quelli passati dalla comparsa di
 * un gol, null in ogni altro momento. Il movimento dipende solo da qui: non può dare indizi sul tiro (S15.6).
 */
export type TempoPubblico = { tempo: number; esultanza: number | null }

/** Un posto della tribuna e come si muove chi lo occupa. */
export type Spettatore = {
  /** Dalla più bassa. */
  fila: number
  /** Distanza dal centro della tribuna e scarto in altezza dalla propria fila, in m. */
  x: number
  alto: number
  /** Quale delle figure pronte. */
  figura: number
  /** Ondeggiare: quanto in tutto, in px CSS, ogni quanti secondi e da che punto del ciclo. */
  ampiezza: number
  periodo: number
  fase: number
  /** Esultare: secondi prima di cominciare e poi prima di saltare, altezza dei salti in m, secondi tra un salto e l'altro. */
  ritardo: number
  attesa: number
  salto: number
  periodoSalto: number
  alzaLeBraccia: boolean
}

/** Spostamento a destra e in alto, in px CSS; braccia da 0, abbassate, a 1, alzate. */
export type Posa = { dx: number; dy: number; braccia: number }

/** Spettatori diversi da disegnare. */
export const FIGURE = 48
/** Distanza tra i posti di una fila, in m. */
export const POSTO = 0.56
/** Il salto più alto, in px CSS. */
export const SALTO_MASSIMO = 9
/** Nelle punizioni sugli schermi piccoli i salti in proporzione quasi non si vedrebbero. */
const SALTO_MINIMO = 3.5
/** Per quanta parte di un salto si sta in aria. */
const IN_ARIA = 0.68
/** Secondi per alzare le braccia. */
const BRACCIA_SU = 0.25
const QUANTI_ONDEGGIANO = 0.78
const QUANTI_ALZANO_LE_BRACCIA = 0.92

/** Aggiornamenti al secondo: a pixel interi chi ondeggia cambia posto al massimo 5 volte al secondo. */
export const RITMO = { ondeggia: 12, esulta: 20 }
/** Un tempo appena sotto la tacca, per gli arrotondamenti, vi appartiene già. */
const TOLLERANZA = 1e-6

/** Costante e separato da quello dello scenario: gli spettatori sono sempre gli stessi e la simulazione non cambia. */
const SEME = 5858

const numeroTacca = (secondi: number, ritmo: number) => Math.floor(secondi * ritmo + TOLLERANZA)

/** Cambia solo quando c'è qualcosa di nuovo da disegnare. */
export function tacca({ tempo, esultanza }: TempoPubblico): string {
  return esultanza === null ? `${numeroTacca(tempo, RITMO.ondeggia)}` : `gol ${numeroTacca(esultanza, RITMO.esulta)}`
}

/** L'istante in cui comincia la tacca: a parità di tacca il disegno è identico. */
export function fermaTempo({ tempo, esultanza }: TempoPubblico): TempoPubblico {
  if (esultanza === null) return { tempo: numeroTacca(tempo, RITMO.ondeggia) / RITMO.ondeggia, esultanza }
  const fermata = numeroTacca(esultanza, RITMO.esulta) / RITMO.esulta
  return { tempo: tempo - esultanza + fermata, esultanza: fermata }
}

/** Secondi fino alla prossima tacca di chi ondeggia. */
export function finoAllaTacca(tempo: number): number {
  return (numeroTacca(tempo, RITMO.ondeggia) + 1) / RITMO.ondeggia - tempo
}

/** `scala` sono i px CSS per metro alla distanza della tribuna. */
export function posa(s: Spettatore, { tempo, esultanza }: TempoPubblico, scala: number): Posa {
  const dx = (s.ampiezza / 2) * Math.sin(2 * Math.PI * (tempo / s.periodo + s.fase))
  const passati = esultanza === null ? 0 : esultanza - s.ritardo
  if (passati <= 0) return { dx, dy: 0, braccia: 0 }

  const giro = Math.max(0, (passati - s.attesa) / s.periodoSalto) % 1
  const volo = Math.min(1, giro / IN_ARIA)
  const altezza = Math.min(SALTO_MASSIMO, Math.max(SALTO_MINIMO, s.salto * scala))
  const dy = altezza * 4 * volo * (1 - volo)

  if (!s.alzaLeBraccia) return { dx, dy, braccia: 0 }
  // Una volta alzate, le braccia si agitano appena
  const agitate = 0.9 + 0.1 * Math.cos((2 * Math.PI * (passati - BRACCIA_SU)) / s.periodoSalto)
  return { dx, dy, braccia: passati < BRACCIA_SU ? passati / BRACCIA_SU : agitate }
}

/** Gli spettatori di `file` file da `perFila` posti, una fila dopo l'altra. */
export function spettatori(file: number, perFila: number): Spettatore[] {
  return Array.from({ length: file }, (_, fila) => {
    // Un generatore per fila, dal centro verso i lati: più file o più posti non cambiano chi c'è già
    const casuale = creaCasuale(SEME + fila)
    let accanto = -1
    return Array.from({ length: perFila }, (_, i): Spettatore => {
      const posto = i % 2 ? (i + 1) / 2 : -i / 2
      let figura = Math.floor(casuale() * FIGURE)
      if (figura === accanto) figura = (figura + 7) % FIGURE
      accanto = figura
      const x = (posto + (fila % 2) / 2 + (casuale() - 0.5) * 0.3) * POSTO
      const alto = (casuale() - 0.5) * 0.14
      const ondeggia = casuale()
      return {
        fila,
        x,
        alto,
        figura,
        ampiezza: ondeggia < QUANTI_ONDEGGIANO ? 1.1 + (0.8 * ondeggia) / QUANTI_ONDEGGIANO : 0,
        periodo: 2.4 + 1.8 * casuale(),
        fase: casuale(),
        ritardo: 0.02 + 0.2 * casuale(),
        salto: 0.16 + 0.2 * casuale(),
        periodoSalto: 0.46 + 0.18 * casuale(),
        alzaLeBraccia: casuale() < QUANTI_ALZANO_LE_BRACCIA,
        attesa: 0.35 * casuale(),
      }
    })
  }).flat()
}
