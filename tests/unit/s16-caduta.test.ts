import { describe, expect, it } from 'vitest'
import { fineTuffo, portiereAl } from '../../src/avversari/portiere'
import type { Comando, Esito } from '../../src/comune/tipi'
import { figuraPortiere, misuraFigura } from '../../src/rendering/figura-portiere'
import { raggiungi, type PortiereMostrato } from '../../src/rendering/movimento-portiere'
import { creaScenario } from '../../src/simulazione/scenario'
import { prevediArrivoTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { misuraMovimento, mostra, tiroMostrato, type MisureMovimento, type TiroMostrato } from '../supporto/movimento'
import { PARTENZE } from '../supporto/punizioni'

const DT = 1 / 240
const SITUAZIONI = [
  { nome: 'rigori', modalita: 'rigori', partenze: [undefined], quanti: 6 },
  { nome: 'punizioni', modalita: 'punizioni', partenze: PARTENZE.map(({ partenza }) => partenza), quanti: 2 },
] as const
/** Uno ogni 7 della griglia: tutti i punti e tutte le potenze. */
const COMANDI = comandiGriglia().filter((_, i) => i % 7 === 0)

/** `misura` è lenta: la chiama solo chi ne usa i valori. */
type Prova = { tiro: TiroMostrato; misura: () => MisureMovimento; caso: string }

function* prove({ modalita, partenze, quanti }: (typeof SITUAZIONI)[number], ridotto = false): Generator<Prova> {
  for (const partenza of partenze)
    for (const c of COMANDI) {
      const arrivoPrevisto = prevediArrivoTiro(creaScenario(modalita, 0, partenza), c)
      for (let seed = 0; seed < quanti; seed++) {
        const tiro = tiroMostrato(creaScenario(modalita, seed, partenza), c, { ridotto, arrivoPrevisto })
        yield { tiro, misura: () => misuraMovimento(tiro), caso: `${modalita} ${partenza?.x ?? ''}, seed ${seed}, ${JSON.stringify(c)}` }
      }
    }
}

const inPiedi = { posa: 0, preparazione: 0, raccolta: 0, chinato: 0 }
const EPS = 1e-9

describe.each(SITUAZIONI)('S16 il portiere dopo lo stacco, $nome', (situazione) => {
  it('S16.1-S16.5 S16.15-S16.17 cade, si ferma e si rialza entro i limiti, con ogni esito', () => {
    const visti = new Map<Esito, number>()
    const conta = { cadono: 0, restano: 0 }
    for (const { tiro, misura, caso } of prove(situazione)) {
      const m = misura()
      const { portiere, svolto } = tiro
      const { esito, tempo } = svolto.finale
      visti.set(esito!, (visti.get(esito!) ?? 0) + 1)
      const entro = (nome: keyof MisureMovimento, limite: number) => expect(m[nome], `${nome}: ${caso}`).toBeLessThanOrEqual(limite + EPS)
      entro('staccoTerra', 0.8)
      entro('esitoTerra', 1.25)
      entro('attesaInAria', 0.2)
      entro('corpo', 0.15)
      entro('estremiSubito', 0.2)
      entro('estremiPoi', 0.15)
      entro('mani', 0.25)
      entro('velocita', 7.5)
      entro('sopraIlTuffo', 0.1)
      entro('rimbalzo', 0.1)
      entro('risalite', 1)
      entro('scivolata', 0.5)
      entro('sottoTerra', 0.02)
      entro('oltreIlPalo', 0)
      entro('inPiedi', 1.9)
      const inVolo = svolto.piano!.zona !== 'centro' && portiere.stacco > svolto.piano!.inizioTuffo
      expect(portiere.aTerra !== null, caso).toBe(inVolo)
      if (inVolo) {
        conta.cadono++
        if (Number.isFinite(m.accelerazione.minima)) {
          expect(m.accelerazione.minima, caso).toBeGreaterThanOrEqual(7)
          expect(m.accelerazione.massima, caso).toBeLessThanOrEqual(13)
        }
        expect(m.rialzata!, caso).toBeGreaterThanOrEqual(0.4)
        expect(portiere.inizioRialzata!, caso).toBeGreaterThanOrEqual(portiere.aTerra!)
      } else conta.restano++
      // In piedi e fermo, con le braccia abbassate, nella posa di partenza; il corpo sta sempre sulla linea di porta
      const ultimo = portiere.portiere(portiere.fine)
      expect(ultimo, caso).toMatchObject(Object.fromEntries(Object.entries(inPiedi).map(([k]) => [k, expect.closeTo(0, 9)])))
      expect(ultimo.capsula.da.y, caso).toBeCloseTo(0.15, 9)
      expect(ultimo.capsula.a.y, caso).toBeCloseTo(1.9, 9)
      expect(ultimo.capsula.a.x, caso).toBeCloseTo(ultimo.capsula.da.x, 9)
      expect([ultimo.centro.z, ultimo.capsula.da.z, ultimo.capsula.a.z]).toEqual([0, 0, 0])
      expect(distanza(portiere.portiere(tempo + 9), ultimo), caso).toBeLessThan(EPS)
    }
    expect(Math.min(...visti.values()), JSON.stringify([...visti])).toBeGreaterThan(10)
    expect(visti.size).toBe(situazione.modalita === 'punizioni' ? 5 : 4)
    expect(Math.min(...Object.values(conta)), JSON.stringify(conta)).toBeGreaterThan(100)
  })

  it('S16.2 S16.21 fino allo stacco è il portiere simulato, poi ne continua posizione e velocità', () => {
    let inMoto = 0
    for (const { tiro: { portiere, svolto }, caso } of prove(situazione)) {
      const piano = svolto.piano!
      const { stacco } = portiere
      for (const t of [0, stacco / 2, stacco - DT]) expect(distanza(portiere.portiere(t), portiereAl(piano, t)), caso).toBe(0)
      expect(distanza(portiere.portiere(stacco), portiereAl(piano, stacco)), caso).toBeLessThan(EPS)
      if (portiere.aTerra === null) continue
      // Centro e inclinazione; le braccia, arrivate tese, si fermano come nella simulazione
      const stato = (p: Pick<PortiereMostrato, 'centro' | 'capsula'>) => {
        const { da, a } = p.capsula
        // Con un estremo appoggiato a 0,15 m la capsula non è più inclinata come il corpo
        const appoggiato = Math.min(da.y, a.y) < 0.151
        return [p.centro.x, p.centro.y, appoggiato ? NaN : Math.atan2(a.x - da.x, a.y - da.y)]
      }
      const h = 1e-6
      const prima = stato(portiereAl(piano, stacco - DT))
      const ora = stato(portiere.portiere(stacco))
      const dopo = stato(portiere.portiere(stacco + h))
      ora.forEach((valore, n) => {
        const v = (valore - prima[n]!) / DT
        if (Number.isNaN(v) || Number.isNaN(dopo[n]!)) return
        if (Math.abs(v) > 1) inMoto++
        expect(Math.abs((dopo[n]! - valore) / h - v), `${['x', 'y', 'inclinazione'][n]}: ${caso}`).toBeLessThan(0.05)
      })
    }
    expect(inMoto).toBeGreaterThan(200)
  })

  it('S16.20 con il movimento ridotto cade allo stesso modo e resta a terra fermo', () => {
    let caduti = 0
    for (const { tiro: { portiere: ridotto, svolto }, misura, caso } of prove(situazione, true)) {
      const { portiere: normale } = mostra(svolto)
      expect([ridotto.stacco, ridotto.aTerra, ridotto.presa, ridotto.esito], caso).toEqual([normale.stacco, normale.aTerra, normale.presa, normale.esito])
      expect(ridotto.inizioRialzata, caso).toBeNull()
      expect(ridotto.fine - ridotto.esito, caso).toBeLessThanOrEqual(1.9)
      if (ridotto.aTerra === null) continue
      caduti++
      const t = (normale.stacco + normale.aTerra!) / 2
      expect(distanza(ridotto.portiere(t), normale.portiere(t)), caso).toBeLessThan(EPS)
      expect(misura(), caso).toMatchObject({ rimbalzo: 0, risalite: 0, scivolata: 0 })
      const fermo = ridotto.portiere(ridotto.fine)
      expect(fermo.centro.y, caso).toBeCloseTo(0.2, 9)
      expect(Math.abs(fermo.capsula.a.x - fermo.capsula.da.x), caso).toBeGreaterThan(1.7)
      for (const dopo of [0.1, 1, 9]) expect(distanza(ridotto.portiere(ridotto.fine + dopo), fermo), caso).toBeLessThan(EPS)
      expect(ridotto.portiere(ridotto.fine + 1).mani?.[0].x ?? 0).toBeCloseTo(fermo.mani?.[0].x ?? 0, 9)
    }
    expect(caduti).toBeGreaterThan(100)
  })
})

/** Quanto differiscono corpo e postura. */
type Postura = Pick<PortiereMostrato, 'centro' | 'capsula' | 'posa' | 'preparazione'>
function distanza(primo: Postura, secondo: Postura): number {
  const numeri = ({ centro, capsula: { da, a, raggio }, posa, preparazione }: Postura) => [centro, da, a].flatMap(({ x, y, z }) => [x, y, z]).concat(raggio, posa, preparazione)
  const altri = numeri(secondo)
  return Math.max(...numeri(primo).map((n, i) => Math.abs(n - altri[i]!)))
}

describe('Casi particolari', () => {
  it('S16.1 il tuffo più lungo trovato dopo una barriera prosegue, e il portiere è a terra entro 1,25 s dall\'esito', () => {
    const { portiere, svolto } = tiroMostrato(creaScenario('punizioni', 220), { u: 0.7155417527999327, v: -0.35777087639996635, potenza: 0.6 })
    const { esito, tempo } = svolto.finale
    expect(esito).toBe('Barriera')
    expect(portiere.stacco).toBeCloseTo(fineTuffo(svolto.piano!), 9)
    expect(portiere.stacco - tempo).toBeGreaterThan(0.6)
    expect(portiere.aTerra! - tempo).toBeLessThanOrEqual(1.25)
    expect(portiere.fine - tempo).toBeLessThanOrEqual(1.9)
    // Dall'esito allo stacco si muove ancora: non resta sospeso
    for (let t = tempo; t + 0.05 < portiere.stacco; t += 0.05) expect(distanza(portiere.portiere(t), portiere.portiere(t + 0.05))).toBeGreaterThan(0.05)
  })

  it('S16.16 se la barriera ferma il tiro prima del tuffo, si raddrizza e resta in piedi', () => {
    let visti = 0
    for (let seed = 0; seed < 400; seed++) {
      const { portiere, svolto } = tiroMostrato(creaScenario('punizioni', seed), { u: 0.4, v: -0.2, potenza: 0.6 })
      const { finale, piano } = svolto
      if (finale.tempo >= piano!.inizioTuffo) continue
      visti++
      expect(finale.esito).toBe('Barriera')
      expect(portiere).toMatchObject({ stacco: finale.tempo, aTerra: null, inizioRialzata: null, presa: null })
      for (let t = finale.tempo; t < finale.tempo + 2; t += 0.05) {
        const p = portiere.portiere(t)
        expect(p.posa).toBe(0)
        expect(p.capsula.a.x).toBeCloseTo(piano!.da.x, 9)
        expect(p.capsula.a.y).toBeGreaterThan(1.6)
      }
      expect(portiere.portiere(finale.tempo + 0.4).preparazione).toBeCloseTo(0, 9)
    }
    expect(visti).toBeGreaterThan(5)
  })

  it('S16.15 si rialza passando dall\'appoggio: ginocchia piegate, testa sopra il bacino, una sola mano a terra dal lato della caduta', () => {
    const versi = new Set<number>()
    for (let seed = 0; seed < 40; seed++) {
      const { portiere: m, svolto } = tiroMostrato(creaScenario('rigori', seed), { u: 0.5, v: -0.3, potenza: 0.7 })
      if (m.inizioRialzata === null || m.presa) continue
      const verso = Math.sign(svolto.piano!.inclinazione)
      versi.add(verso)
      const p = m.portiere(m.inizioRialzata + 0.45 * (m.fine - m.inizioRialzata))
      expect(p.raccolta).toBeCloseTo(1, 9)
      expect(p.capsula.a.y).toBeGreaterThan(p.capsula.da.y + 0.4)
      const [appoggiata, libera] = verso > 0 ? [p.mani![1], p.mani![0]] : p.mani!
      expect(appoggiata.y).toBeCloseTo(0.08, 9)
      expect(libera.y).toBeGreaterThan(0.2)
      // Il gomito piegato è solo quello della mano a terra
      expect(p.gomiti[verso > 0 ? 0 : 1]).toBe(0)
      expect(figuraPortiere(p).filter(({ parte }) => parte.startsWith('braccio')).length).toBe(2)
      // Si rialza dov'è: il centro si sposta al massimo di 0,35 m
      expect(Math.abs(m.portiere(m.fine).centro.x - m.portiere(m.inizioRialzata).centro.x)).toBeLessThanOrEqual(0.35 + EPS)
    }
    expect(versi).toEqual(new Set([-1, 1]))
  })

  it('con il corpo verticale le ginocchia non sporgono oltre i piedi di chi è piegato', () => {
    for (const raccolta of [0, 0.2, 0.6, 1]) {
      const y = 0.95 - 0.4 * raccolta
      const p = { capsula: { da: { x: 0, y: 0.15, z: 0 }, a: { x: 0, y: y + 0.95, z: 0 }, raggio: 0.2 }, posa: 0, preparazione: 0, raccolta }
      const xs = figuraPortiere(p).filter(({ parte }) => /^(gamba|calzettone|scarpa|pantaloncino)/.test(parte)).flatMap(({ contorno }) => contorno.map(({ x }) => x))
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(0.52)
      const testa = figuraPortiere(p).find(({ parte }) => parte === 'viso')!
      expect(Math.max(...testa.contorno.map((q) => q.y))).toBeCloseTo(misuraFigura(p).altezza, 9)
    }
  })

  it('senza pose nuove la figura è identica a quella della simulazione', () => {
    const c: Comando = { u: 0.5, v: -0.3, potenza: 0.7 }
    for (let seed = 0; seed < 20; seed++) {
      const { svolto } = tiroMostrato(creaScenario('rigori', seed), c)
      for (let t = 0; t < svolto.finale.tempo; t += 0.05) {
        const p = portiereAl(svolto.piano!, t)
        expect(figuraPortiere({ ...p, raccolta: 0, chinato: 0, mani: null, gomiti: [0, 0], bracciaDavanti: false })).toEqual(figuraPortiere(p))
      }
    }
  })

  it('raggiungi: parte con la velocità data, arriva fermo e non supera l\'arrivo', () => {
    for (const [da, v, a, durata] of [[0, 0, 1, 0.5], [0, 3, 1, 0.5], [0, 20, 1, 0.5], [1, -2, 0, 0.4], [0, -3, 1, 0.5], [0.99, 5, 1, 0.4]] as const) {
      const f = (t: number) => raggiungi(da, v, a, durata, t)
      const caso = JSON.stringify([da, v, a, durata])
      expect(f(0), caso).toBe(da)
      expect((f(1e-6) - da) / 1e-6, caso).toBeCloseTo(v, 2)
      expect(f(durata), caso).toBeCloseTo(a, 9)
      expect(f(9), caso).toBeCloseTo(a, 9)
      for (let t = 0; t < durata; t += 0.01) {
        const oltre = (f(t) - a) * Math.sign(a - da)
        // Solo chi è quasi arrivato lo supera, e di pochissimo
        expect(oltre, `${caso} a ${t}`).toBeLessThanOrEqual(Math.abs(v) * 0.015 + EPS)
      }
    }
  })
})

