import { creaCasuale, mescola } from '../../src/comune/casuale'
import type { Modalita, Vec3 } from '../../src/comune/tipi'
import { figuraBarriera } from '../../src/rendering/figura-barriera'
import { figuraPortiere } from '../../src/rendering/figura-portiere'
import { creaScenario, type Scenario } from '../../src/simulazione/scenario'
import { piediBarriera } from '../../src/simulazione/tiro'
import { comandoComeNelGioco } from './griglia'
import { dentroIlCorpo, tiroMostrato, type TiroMostrato } from './movimento'
import { dalContorno, dentroIlContorno, type Punto } from './sagome'

/** Scritto qui e non importato. */
export const RAGGIO = 0.11
export const DT = 1 / 240

/** Di quanto il pallone, visto di fronte, è sopra la figura: negativo se è staccato. */
export function sopra(q: Punto, figura: readonly { contorno: readonly Punto[] }[]): number {
  const distanze = figura
    .filter(({ contorno }) => contorno.length > 2)
    .map(({ contorno }) => dalContorno(q, contorno) * (dentroIlContorno(q, contorno) ? -1 : 1))
  return RAGGIO - Math.min(...distanze)
}

/** Quanto il pallone si sovrappone al portiere mentre gli passa accanto, prima di toccarlo; `-Infinity` se non gli passa vicino. */
function sulPortiere({ svolto: { contatti, finale }, corpo, pallone }: TiroMostrato): number {
  const tocco = contatti.find(({ tipo }) => tipo === 'portiere')?.tempo ?? Infinity
  let massimo = -Infinity
  for (let t = 0; t <= finale.tempo && t < tocco - DT / 2; t += DT) {
    const q = pallone(t)
    if (Math.abs(q.z) >= RAGGIO) continue
    const visto = corpo(t)
    const dentro = dentroIlCorpo(visto, { ...q, z: 0 })
    // Lontano mezzo metro non c'è figura. Nella sagoma, dopo lo stacco, vale S16.9
    if (dentro < -0.5 || dentroIlCorpo(visto, q) > 0) continue
    massimo = Math.max(massimo, sopra(q, figuraPortiere(visto)))
  }
  return massimo
}

/** Lo stesso per la barriera, nel piano dei giocatori. */
function sullaBarriera(s: Scenario, { svolto: { contatti, finale }, pallone }: TiroMostrato): number {
  const fermi = piediBarriera(s, 0)
  if (!fermi) return -Infinity
  const tocco = contatti.find(({ tipo }) => tipo === 'barriera')?.tempo ?? Infinity
  const [primo, ultimo] = [fermi[0]!, fermi.at(-1)!]
  const lunghezza = Math.hypot(ultimo.x - primo.x, ultimo.z - primo.z)
  const [fx, fz] = [(ultimo.x - primo.x) / lunghezza, (ultimo.z - primo.z) / lunghezza]
  const nelPiano = ({ x, y, z }: Vec3): Punto => ({ x: (x - primo.x) * fx + (z - primo.z) * fz, y })
  let figura: { contorno: Punto[] }[] | null = null
  let massimo = -Infinity
  for (let t = 0; t <= finale.tempo && t < tocco - DT / 2; t += DT) {
    const q = pallone(t)
    if (Math.abs((q.x - primo.x) * fz - (q.z - primo.z) * fx) >= RAGGIO) continue
    const { x, y } = nelPiano(q)
    if (x < -1 || x > lunghezza + 1 || y > 3) continue
    figura ??= figuraBarriera(fermi).flat().map(({ contorno }) => ({ contorno: contorno.map(nelPiano) }))
    // I giocatori saltano tutti insieme, senza cambiare posa
    massimo = Math.max(massimo, sopra({ x, y: y - piediBarriera(s, t)![0]!.y }, figura))
  }
  return massimo
}

/**
 * S17.7 su `quanti` tiri come nel gioco: quanti si sovrappongono a portiere, barriera o almeno uno dei due (`insieme`),
 * senza mai toccarne la sagoma. `tutte` aggiunge quelli che si sovrappongono a una figura prima di toccarla. Ogni tiro
 * conta una volta, con la sua profondità massima; `massimo` comprende sempre gli istanti prima di un tocco.
 */
export function contaSovrapposizioni(modalita: Modalita, quanti: number) {
  const casuale = creaCasuale(mescola(64, modalita === 'rigori' ? 0 : 1))
  const nuovo = () => ({ vicini: 0, sopra: 0, oltre5: 0, massimo: -Infinity })
  const conti = { portiere: nuovo(), barriera: nuovo(), insieme: nuovo(), tutte: nuovo() }
  for (let seed = 0; seed < quanti; seed++) {
    const s = creaScenario(modalita, mescola(seed, 0))
    const tiro = tiroMostrato(s, comandoComeNelGioco(casuale))
    const misure = { portiere: sulPortiere(tiro), barriera: sullaBarriera(s, tiro) }
    const accanto = { portiere: -Infinity, barriera: -Infinity }
    for (const chi of ['portiere', 'barriera'] as const) {
      conti[chi].massimo = Math.max(conti[chi].massimo, misure[chi])
      if (!tiro.svolto.contatti.some(({ tipo }) => tipo === chi)) accanto[chi] = misure[chi]
    }
    for (const [chi, quanto] of [
      ['portiere', accanto.portiere],
      ['barriera', accanto.barriera],
      ['insieme', Math.max(accanto.portiere, accanto.barriera)],
      ['tutte', Math.max(misure.portiere, misure.barriera)],
    ] as const) {
      if (quanto > -Infinity) conti[chi].vicini++
      if (quanto > 0) conti[chi].sopra++
      if (quanto > 0.05) conti[chi].oltre5++
    }
  }
  conti.insieme.massimo = conti.tutte.massimo = Math.max(conti.portiere.massimo, conti.barriera.massimo)
  return conti
}
