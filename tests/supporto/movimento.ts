import { fineTuffo, portiereAl } from '../../src/avversari/portiere'
import type { Comando, Vec3 } from '../../src/comune/tipi'
import { interpola } from '../../src/comune/vettori'
import { figuraPortiere, maniLungoIlCorpo, misuraFigura, type PortiereVisto, type PuntoFigura } from '../../src/rendering/figura-portiere'
import { creaFineTiro, visibili, type FineTiro } from '../../src/rendering/fine-tiro'
import { creaMovimentoPortiere, type MovimentoPortiere, type PortiereMostrato } from '../../src/rendering/movimento-portiere'
import { creaProiezione, type Proiezione } from '../../src/rendering/proiezione'
import type { Scenario } from '../../src/simulazione/scenario'
import { svolgi, type Svolgimento } from '../../src/simulazione/svolgimento'
import type { OpzioniTiro } from '../../src/simulazione/tiro'
import { MISURE } from './misure'

const PASSO = 1 / 240
const FOTOGRAMMA = 1 / 60

export type TiroMostrato = {
  svolto: Svolgimento
  portiere: MovimentoPortiere
  /** Movimento del pallone dopo l'esito, se non è tenuto. */
  fine: FineTiro
  /** Centro del pallone disegnato `t` secondi dopo la partenza. */
  pallone(t: number): Vec3
  /** Dice se il pallone è disegnato: oltre la linea, senza gol, dentro il profilo della porta non lo è (design §4). */
  visibile(t: number): boolean
  /** Il portiere disegnato: come il pallone, fino allo stacco e all'esito è interpolato tra gli ultimi due passi. */
  corpo(t: number): PortiereVisto
}

/** Un tiro come lo mostra main.ts: ciò che si vede dallo stacco in poi. */
export function tiroMostrato(s: Scenario, c: Comando, { ridotto = false, ...opzioni }: OpzioniTiro & { ridotto?: boolean } = {}): TiroMostrato {
  return mostra(svolgi(s, c, opzioni), ridotto, creaProiezione(s.modalita, s.partenza, 360, 368))
}

export function mostra(svolto: Svolgimento, ridotto = false, p: Proiezione | null = null): TiroMostrato {
  const portiere = creaMovimentoPortiere(svolto, { ridotto }, creaFineTiro(svolto.finale, MISURE, false).posizione)
  if (!portiere) throw new Error('Manca il portiere')
  const fine = creaFineTiro(svolto.finale, MISURE, !ridotto, portiere.spinta)
  const { percorso, finale } = svolto
  return {
    svolto,
    portiere,
    fine,
    pallone(t) {
      const n = Math.floor(t / PASSO + 1e-9)
      const dopo = percorso[n + 1]
      return portiere.pallone(t) ?? (dopo ? interpola(percorso[n]!, dopo, t / PASSO - n) : fine.posizione(t - finale.tempo))
    },
    visibile: (t) => !p || t < finale.tempo || portiere.presa !== null || visibili(fine, t - finale.tempo, p, MISURE).pallone,
    corpo(t) {
      if (t >= portiere.stacco || t >= portiere.esito) return portiere.portiere(t)
      const n = Math.floor(t / PASSO + 1e-9)
      const quota = t / PASSO - n
      const [prima, dopo] = [portiereAl(svolto.piano!, n * PASSO), portiereAl(svolto.piano!, (n + 1) * PASSO)]
      const tra = (a: number, b: number) => a + (b - a) * quota
      return {
        capsula: {
          da: interpola(prima.capsula.da, dopo.capsula.da, quota),
          a: interpola(prima.capsula.a, dopo.capsula.a, quota),
          raggio: tra(prima.capsula.raggio, dopo.capsula.raggio),
        },
        posa: tra(prima.posa, dopo.posa),
        preparazione: tra(prima.preparazione, dopo.preparazione),
      }
    },
  }
}

/** Quando compare l'esito, in secondi dalla partenza del tiro: dopo una presa prima della fine della simulazione (S16.12). */
export const istanteEsito = (s: Scenario, c: Comando): number => tiroMostrato(s, c).portiere.esito

/** Di quanto il pallone è dentro il corpo; negativo se è fuori. Il raggio del pallone è scritto qui: 0,11 m. */
export function dentroIlCorpo({ capsula: { da, a, raggio } }: Pick<PortiereMostrato, 'capsula'>, q: Vec3): number {
  const [dx, dy] = [a.x - da.x, a.y - da.y]
  const k = Math.min(1, Math.max(0, ((q.x - da.x) * dx + (q.y - da.y) * dy) / (dx * dx + dy * dy)))
  return raggio + 0.11 - Math.hypot(q.x - da.x - k * dx, q.y - da.y - k * dy, q.z)
}

/** Centri delle parti del corpo di cui S16.2 limita lo spostamento. */
function punti(p: PortiereMostrato): { corpo: PuntoFigura[]; estremi: PuntoFigura[]; mani: PuntoFigura[] } {
  const figura = figuraPortiere(p)
  const centro = (nome: 'testa' | 'busto' | 'pantaloncini') => {
    const { contorno } = figura.find((parte) => parte.nome === nome)!
    const [xs, ys] = [contorno.map(({ x }) => x), contorno.map(({ y }) => y)]
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
  }
  return {
    corpo: [p.centro, centro('busto'), centro('pantaloncini')],
    estremi: [centro('testa'), misuraFigura(p).base],
    mani: [...(p.mani ?? maniLungoIlCorpo(p))],
  }
}

/** Distanza dal centro della porta del punto più lontano del corpo, in orizzontale. */
const piuLontano = ({ capsula: { da, a, raggio } }: PortiereMostrato) => Math.max(Math.abs(da.x), Math.abs(a.x)) + raggio

/** Il pallone nel corpo, in m, dallo stacco in poi (S16.9): `-Infinity` se non ci sono stati incontri. */
export function misuraUrti({ svolto: { finale, contatti }, portiere: m, pallone, visibile }: TiroMostrato) {
  const urti = { presa: -Infinity, prima: -Infinity, dopo: -Infinity, rimbalzaNelVuoto: false }
  // Nel tocco stesso la simulazione può lasciarlo dentro per un passo
  const alTocco = Math.max(0, dentroIlCorpo(m.portiere(m.stacco), pallone(m.stacco)))
  for (let t = m.stacco; t <= Math.max(m.fine, m.esito + 2); t += FOTOGRAMMA) {
    const q = pallone(t)
    // Più lontano non arriva al corpo
    if (Math.abs(q.z) > 0.42) continue
    const dentro = dentroIlCorpo(m.portiere(t), q)
    if (m.presa) urti.presa = Math.max(urti.presa, dentro)
    else if (t <= finale.tempo) urti.prima = Math.max(urti.prima, dentro - alTocco)
    else if (visibile(t)) urti.dopo = Math.max(urti.dopo, dentro)
  }
  // Un altro tocco simulato, dopo lo stacco, dove il portiere disegnato non c'è
  urti.rimbalzaNelVuoto =
    !m.presa &&
    contatti.some(
      ({ tipo, tempo, dopo }) => tipo === 'portiere' && tempo > m.stacco + 1e-6 && dentroIlCorpo(m.portiere(tempo), dopo.posizione) < -0.05,
    )
  return urti
}

/** Ciò che S16 limita del movimento, per un tiro: lunghezze in m, tempi in s, velocità in m/s. I limiti stanno nei test. */
export function misuraMovimento({ svolto: { piano }, portiere: m }: TiroMostrato) {
  const misure = {
    /** Ultimo momento in cui è ancora in aria senza cadere, dopo la fine del tuffo. */
    attesaInAria: m.stacco - fineTuffo(piano!),
    esito: m.esito,
    staccoTerra: m.aTerra === null ? 0 : m.aTerra - m.stacco,
    esitoTerra: m.aTerra === null ? 0 : m.aTerra - m.esito,
    rialzata: m.inizioRialzata === null ? null : m.fine - m.inizioRialzata,
    inPiedi: m.fine - m.esito,
    // Spostamenti massimi in 1/60 di secondo
    corpo: 0,
    estremiSubito: 0,
    estremiPoi: 0,
    mani: 0,
    velocita: 0,
    accelerazione: { minima: Infinity, massima: -Infinity },
    sopraIlTuffo: 0,
    rimbalzo: 0,
    risalite: 0,
    scivolata: 0,
    sottoTerra: 0,
    oltreIlPalo: 0,
  }
  const palo = Math.max(3.66, piuLontano(m.portiere(m.stacco)))
  let prima: ReturnType<typeof punti> | null = null
  const fine = Math.max(m.fine, m.esito + 2)
  for (let i = 0; m.stacco + i * FOTOGRAMMA <= fine; i++) {
    const t = m.stacco + i * FOTOGRAMMA
    const p = m.portiere(t)
    const ora = punti(p)
    if (prima) {
      const passo = (a: PuntoFigura[], b: PuntoFigura[]) => Math.max(...a.map((q, n) => Math.hypot(q.x - b[n]!.x, q.y - b[n]!.y)))
      misure.corpo = Math.max(misure.corpo, passo(ora.corpo, prima.corpo))
      misure.velocita = Math.max(misure.velocita, passo([ora.corpo[0]!], [prima.corpo[0]!]) / FOTOGRAMMA)
      const quando = i * FOTOGRAMMA <= 0.1 + 1e-9 ? 'estremiSubito' : 'estremiPoi'
      misure[quando] = Math.max(misure[quando], passo(ora.estremi, prima.estremi))
      misure.mani = Math.max(misure.mani, passo(ora.mani, prima.mani))
    }
    prima = ora
    misure.sottoTerra = Math.max(misure.sottoTerra, ...figuraPortiere(p).flatMap(({ contorno }) => contorno.map(({ y }) => -y)))
    misure.oltreIlPalo = Math.max(misure.oltreIlPalo, piuLontano(p) - palo)
  }

  const { aTerra } = m
  if (aTerra !== null) {
    const y = (t: number) => m.portiere(t).centro.y
    const h = 1 / 120
    const cima = Math.max(piano!.a.y, piano!.da.y)
    let scende = false
    for (let t = m.stacco; t + 2 * h <= aTerra; t += h) {
      misure.sopraIlTuffo = Math.max(misure.sopraIlTuffo, y(t) - cima)
      const primaDiScendere = !scende
      scende = y(t + h) < y(t)
      // Salvo il primo intervallo, che può contenere la cima, e l'ultimo, in cui il corpo è già disteso a 0,20 m
      if (!scende || (primaDiScendere && t > m.stacco) || y(t + 2 * h) <= 0.2 + 1e-9) continue
      const a = (2 * y(t + h) - y(t) - y(t + 2 * h)) / (h * h)
      misure.accelerazione.minima = Math.min(misure.accelerazione.minima, a)
      misure.accelerazione.massima = Math.max(misure.accelerazione.massima, a)
    }
    const alzata = m.inizioRialzata ?? m.fine
    misure.scivolata = Math.abs(m.portiere(alzata).centro.x - m.portiere(aTerra).centro.x)
    let sale = false
    for (let t = aTerra; t + PASSO <= alzata; t += PASSO) {
      const salita = y(t + PASSO) - y(t)
      misure.rimbalzo = Math.max(misure.rimbalzo, y(t) - y(aTerra))
      if (salita > 1e-9 && !sale) misure.risalite++
      if (Math.abs(salita) > 1e-9) sale = salita > 0
    }
  }
  return misure
}
export type MisureMovimento = ReturnType<typeof misuraMovimento>
