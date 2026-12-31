import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { capsuleAl, fineSalto } from '../../src/avversari/barriera'
import type { Vec3 } from '../../src/comune/tipi'
import type { Capsula } from '../../src/fisica/contatti'
import { figuraBarriera } from '../../src/rendering/figura-barriera'
import type { PezzoIn } from '../../src/rendering/figura-umana'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario, type ScenarioPunizione } from '../../src/simulazione/scenario'
import { creaTiro, istantaneaIniziale, piediBarriera, type Istantanea } from '../../src/simulazione/tiro'
import { ALTEZZA, disegnaPerFinta, LARGHEZZA, type Forma } from '../supporto/canvas-finto'
import { comandiGriglia } from '../supporto/griglia'
import { PARTENZE, PASSO } from '../supporto/punizioni'

/** Di quanto un punto sporge dalla capsula. */
function sporgenza(q: Vec3, { da, a, raggio }: Capsula): number {
  const y = Math.min(a.y, Math.max(da.y, q.y))
  return Math.hypot(q.x - da.x, q.y - y, q.z - da.z) - raggio
}

describe('Figura dei giocatori: design §4', () => {
  it('S6.5 S6.6 a terra e in tutto il salto ogni parte sta entro 0,10 m dalla capsula del suo giocatore', () => {
    let inAria = 0
    let massima = -Infinity
    for (let seed = 0; seed < 100; seed++) {
      const scenario = creaScenario('punizioni', seed)
      const tiro = creaTiro(scenario, { u: 0, v: 0.3, potenza: 0.2 })
      while (!tiro.finito()) {
        const { barriera, tempo } = tiro.istantanea()
        const capsule = capsuleAl(scenario.barriera, tempo)
        const figure = figuraBarriera(barriera!)
        expect(figure).toHaveLength(scenario.barriera.giocatori.length)
        // La capsula è convessa: bastano i vertici
        figure.forEach((parti, i) => {
          for (const q of parti.flatMap((p) => p.contorno)) {
            massima = Math.max(massima, sporgenza(q, capsule[i]!))
            if (q.y < 0) throw new Error(`sotto terra: seed ${seed}, ${tempo} s`)
          }
        })
        if (barriera![0]!.y > 0.05) inAria++
        for (let i = 0; i < 5; i++) tiro.passo()
      }
    }
    expect(inAria).toBeGreaterThan(1000)
    expect(massima).toBeLessThanOrEqual(0.1)
  })

  it.each(PARTENZE)('le misure sono quelle della tabella, lungo la fila: $zona', ({ partenza, quanti }) => {
    const { barriera } = creaScenario('punizioni', 0, partenza)
    const piedi = barriera.giocatori.map((g) => ({ ...g, y: 0.4 }))
    const figure = figuraBarriera(piedi)
    expect(figure).toHaveLength(quanti)
    figure.forEach((parti, i) => {
      const g = piedi[i]!
      const misura = ({ parte, contorno }: PezzoIn<Vec3>) => {
        const quote = contorno.map((q) => q.y - 0.4)
        const lati = contorno.map((q) => (q.x - g.x) * -barriera.normale.z + (q.z - g.z) * barriera.normale.x)
        // Nel piano della barriera
        for (const q of contorno) {
          expect((q.x - g.x) * barriera.normale.x + (q.z - g.z) * barriera.normale.z).toBeCloseTo(0, 9)
        }
        return [parte, ...[Math.min(...quote), Math.max(...quote), Math.min(...lati), Math.max(...lati)].map((n) => Number(n.toFixed(6)) + 0)]
      }
      const misure = Object.fromEntries(parti.map((parte) => [misura(parte)[0], misura(parte).slice(1)]))
      // Design §4: le quote sono in proporzione all'altezza, le larghezze e la testa no
      const altezza = [1.8, 1.76, 1.79, 1.75][i]!
      const quota = (y: number) => Number(((y * altezza) / 1.8).toFixed(6))
      expect(misure).toMatchObject({
        'scarpa sinistra': [0, 0.08, -0.21, -0.05],
        'scarpa destra': [0, 0.08, 0.05, 0.21],
        busto: [quota(0.88), expect.closeTo(quota(1.45) + 0.08, 5), -0.25, 0.25],
        viso: [expect.closeTo(altezza - 0.268, 5), altezza, -0.118, 0.118],
        // Le maniche arrivano al 55% del braccio
        'manica destra': [expect.closeTo(quota(1.274) - 0.077, 2), expect.any(Number), expect.any(Number), expect.any(Number)],
      })
      // Unite davanti al bacino
      const [sinistra, destra] = [misure['mano sinistra'] as number[], misure['mano destra'] as number[]]
      expect((sinistra[0]! + sinistra[1]!) / 2).toBeCloseTo(quota(0.88), 5)
      expect(sinistra[3]!).toBeGreaterThan(destra[2]!)
    })
  })
})

describe('S7.2 salto completato dopo l\'esito', () => {
  /** Tiri della griglia finiti con i giocatori in aria. */
  const sospesi: { scenario: ScenarioPunizione; finale: Istantanea }[] = []
  for (let seed = 0; seed < 6; seed++) {
    for (const { partenza } of PARTENZE) {
      const scenario = creaScenario('punizioni', seed, partenza)
      for (const comando of comandiGriglia()) {
        const tiro = creaTiro(scenario, comando)
        while (!tiro.finito()) tiro.passo()
        const finale = tiro.istantanea()
        if (finale.esito === 'Barriera' && finale.barriera![0]!.y > 0) sospesi.push({ scenario, finale })
      }
    }
  }

  it('i giocatori proseguono senza scatti e sono a terra entro 0,94 s dalla partenza', () => {
    expect(sospesi.length).toBeGreaterThan(500)
    for (const { scenario, finale } of sospesi) {
      expect(piediBarriera(scenario, finale.tempo)).toEqual(finale.barriera)
      const fine = fineSalto(scenario.barriera)
      expect(fine).toBeLessThanOrEqual(0.94)
      let prima = finale.barriera!
      for (let t = finale.tempo + PASSO; t < fine + 2 * PASSO; t += PASSO) {
        const dopo = piediBarriera(scenario, t)!
        dopo.forEach((q, i) => {
          expect([q.x, q.z]).toEqual([prima[i]!.x, prima[i]!.z])
          // Il salto più alto parte e ricade a √(2 · 9,81 · 0,5) = 3,13 m/s
          expect(Math.abs(q.y - prima[i]!.y)).toBeLessThanOrEqual(3.14 * PASSO)
          if (t >= fine) expect(q.y).toBe(0)
        })
        prima = dopo
      }
      expect(piediBarriera(scenario, fine - 0.01)![0]!.y).toBeGreaterThan(0)
      expect(prima).toEqual(scenario.barriera.giocatori)
    }
  })

  it('nei rigori non c\'è barriera', () => {
    expect(piediBarriera(creaScenario('rigori', 0), 0.4)).toBeNull()
  })
})

describe('Disegno della barriera nella scena', () => {
  beforeEach(() => vi.stubGlobal('window', { devicePixelRatio: 1 }))
  afterEach(() => vi.unstubAllGlobals())

  /** Le forme riempite, nell'ordine. */
  const riempimenti = (scenario: ScenarioPunizione, istantanea: Istantanea) =>
    disegnaPerFinta(scenario, istantanea).forme.filter((f) => f.tipo === 'fondo')
  const media = (punti: Forma['punti'], asse: 'x' | 'y') => punti.reduce((s, q) => s + q[asse], 0) / punti.length

  it.each(PARTENZE)('S6.6 ogni giocatore ha un\'ombra larga 0,50 m che resta a terra nel salto: $zona', ({ partenza }) => {
    const scenario = creaScenario('punizioni', 0, partenza)
    const p = creaProiezione('punizioni', partenza, LARGHEZZA, ALTEZZA)
    const ombre = (istantanea: Istantanea) =>
      riempimenti(scenario, istantanea).filter((f) => f.colore === '#0B2A16').slice(0, scenario.barriera.giocatori.length)
    const ferma = istantaneaIniziale(scenario)
    const inSalto = { ...ferma, barriera: ferma.barriera!.map((g) => ({ ...g, y: 0.4 })) }
    const aTerra = ombre(ferma)
    expect(ombre(inSalto)).toEqual(aTerra)
    scenario.barriera.giocatori.forEach((g, i) => {
      const { punti } = aTerra[i]!
      const centro = p.proietta(g)
      expect(Math.abs(media(punti, 'x') - centro.x)).toBeLessThan(0.5)
      expect(Math.abs(media(punti, 'y') - centro.y)).toBeLessThan(0.5)
      const larga = Math.max(...punti.map((q) => q.x)) - Math.min(...punti.map((q) => q.x))
      expect(Math.abs(larga - 0.5 * p.scala(g))).toBeLessThan(0.5)
    })
  })

  it('il pallone si disegna davanti alla barriera finché le sta davanti, poi dietro', () => {
    for (const { partenza } of PARTENZE) {
      const scenario = creaScenario('punizioni', 0, partenza)
      const ferma = istantaneaIniziale(scenario)
      const { giocatori, normale } = scenario.barriera
      for (const g of giocatori) {
        for (const verso of [-1, 1]) {
          const posizione = { x: g.x + verso * 0.5 * normale.x, y: 1, z: g.z + verso * 0.5 * normale.z }
          const forme = riempimenti(scenario, { ...ferma, pallone: { ...ferma.pallone, posizione } }).map((f) => f.colore)
          const pallone = forme.indexOf('#F4F6F8')
          // L'ultima forma di ogni giocatore è la fascia in ombra della mano destra, della sua carnagione
          const busti = ['#D0A380', '#E3B08A', '#6E452C', '#B9855F'].slice(0, giocatori.length).map((c) => forme.lastIndexOf(c)).sort((a, b) => a - b)
          expect(Math.min(...busti)).toBeGreaterThan(-1)
          const davanti = busti.filter((i) => i < pallone).length
          // Chi gli sta accanto può essere un po' più avanti o più indietro: conta il giocatore sulla sua strada
          const suo = busti[[...giocatori].sort((a, b) => a.z - b.z).indexOf(g)]!
          expect(pallone > suo, `${JSON.stringify(partenza)} ${verso}`).toBe(verso === -1)
          expect(davanti).toBeGreaterThanOrEqual(verso === -1 ? 1 : 0)
        }
      }
    }
  })

  it('da ogni partenza il portiere si disegna davanti a pali e traversa, il pallone in porta dietro', () => {
    for (const { partenza } of PARTENZE) {
      const scenario = creaScenario('punizioni', 0, partenza)
      const ferma = istantaneaIniziale(scenario)
      for (const x of [-3.5, 0, 3.5]) {
        const forme = (z: number) =>
          riempimenti(scenario, { ...ferma, pallone: { ...ferma.pallone, posizione: { x, y: 1, z } } }).map((f) => f.colore)
        const portiere = forme(0.3).lastIndexOf('#FFC53D')
        expect(portiere).toBeGreaterThan(-1)
        expect(forme(0.3).indexOf('#F4F6F8')).toBeGreaterThan(portiere)
        expect(forme(-0.3).indexOf('#F4F6F8')).toBeLessThan(forme(-0.3).indexOf('#FFC53D'))
      }
    }
  })

  it.each(PARTENZE)('S7.2 con esito "Barriera" un bordo di 3 px circonda tutti, all\'esterno di quello chiaro, a ogni quota: $zona', ({ partenza, quanti }) => {
    const scenario = creaScenario('punizioni', 0, partenza)
    const ferma = istantaneaIniziale(scenario)
    const tratti = (istantanea: Istantanea, colore: string) =>
      disegnaPerFinta(scenario, istantanea).forme.filter((f) => f.tipo === 'tratto' && f.colore === colore && f.spessore > 2 && f.contorni.length > 1)
    const pallone = { ...ferma.pallone, posizione: { x: 0, y: 0.11, z: 8 } }
    const p = creaProiezione('punizioni', partenza, LARGHEZZA, ALTEZZA)
    for (const quota of [0, 0.2, 0.45]) {
      const colpita: Istantanea = { ...ferma, pallone, esito: 'Barriera', barriera: ferma.barriera!.map((g) => ({ ...g, y: quota })) }
      // Un solo tracciato per giocatore, attorno a tutti i suoi pezzi; il filo del portiere gira solo attorno al viso
      const chiari = tratti(colpita, '#F4F6F8')
      const bordo = tratti(colpita, '#FFC53D')
      expect(chiari).toHaveLength(quanti)
      const contorni = (forme: Forma[]) => forme.map((f) => f.punti.map(({ x, y }) => `${x.toFixed(6)} ${y.toFixed(6)}`).join()).sort()
      expect(contorni(bordo)).toEqual(contorni(chiari))
      for (const { spessore } of chiari) expect(spessore / 2).toBe(1.5)
      for (const { spessore } of bordo) expect(spessore / 2 - 1.5).toBe(3)
      // Le immagini si copiano a pixel interi, tutte d'un pezzo: al massimo 1 px da dove la prospettiva li metterebbe
      figuraBarriera(colpita.barriera!).forEach((parti) => {
        const attesi = parti.flatMap(({ contorno }) => contorno.map(p.proietta))
        const scarto = (f: Forma) => Math.max(...attesi.map((q, i) => Math.hypot(q.x - f.punti[i]!.x, q.y - f.punti[i]!.y)))
        expect(Math.min(...chiari.map(scarto))).toBeLessThan(1)
      })
      // Prima di ogni giocatore: non ne copre nessuno
      const { forme } = disegnaPerFinta(scenario, colpita)
      const ultimoBordo = forme.map((f) => f.tipo === 'tratto' && f.colore === '#FFC53D').lastIndexOf(true)
      expect(forme.slice(0, ultimoBordo).some((f) => f.colore === '#566B80'), 'nessun giocatore sotto il bordo').toBe(false)
    }
    // Senza quell'esito non c'è
    for (const esito of [null, 'Parata', 'Fuori'] as const) expect(tratti({ ...ferma, pallone, esito }, '#FFC53D')).toEqual([])
  })
})
