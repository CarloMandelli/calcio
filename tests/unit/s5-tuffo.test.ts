import { describe, expect, it } from 'vitest'
import { fineTuffo, mira, portiereAl, type PianoPortiere, type Portiere } from '../../src/avversari/portiere'
import type { Comando, Vec3 } from '../../src/comune/tipi'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaTiroDaPallone, creaVolo, prevediArrivoTiro, simulaTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { descriviArrivo, pianoPer, zonaGiusta, zonaScelta } from '../supporto/portiere'
import { PARTENZE } from '../supporto/punizioni'

const SITUAZIONI = [
  { nome: 'rigori', modalita: 'rigori', partenza: undefined },
  ...PARTENZE.map(({ zona, partenza }) => ({ nome: `punizioni da ${zona}`, modalita: 'punizioni', partenza }) as const),
] as const
const PASSO = 1 / 240
/** Più lento di così non c'è nulla: a questo istante ogni tuffo è finito. */
const TARDI = 10

const scenariDi = ({ modalita, partenza }: (typeof SITUAZIONI)[number], quanti = 300) =>
  Array.from({ length: quanti }, (_, seed) => creaScenario(modalita, seed, partenza))

const distanza = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
/** Quanto differiscono centro e capsula, in m. */
const scarto = (a: Portiere, b: Portiere) =>
  Math.max(
    distanza(a.centro, b.centro),
    distanza(a.capsula.da, b.capsula.da),
    distanza(a.capsula.a, b.capsula.a),
    Math.abs(a.capsula.raggio - b.capsula.raggio),
  )

/** Fine del tuffo vista dal movimento: il primo istante da cui corpo e mani non cambiano più. */
function fineVista(piano: PianoPortiere): number {
  const fermo = portiereAl(piano, TARDI)
  let [prima, dopo] = [piano.inizioTuffo, TARDI]
  while (dopo - prima > 1e-7) {
    const meta = (prima + dopo) / 2
    if (scarto(portiereAl(piano, meta), fermo) < 1e-9) dopo = meta
    else prima = meta
  }
  return dopo
}

describe.each(SITUAZIONI)('Tuffo a tempo, $nome', (situazione) => {
  const scenari = scenariDi(situazione)
  const TIRI = comandiGriglia().map((c) => ({ c, arrivo: prevediArrivoTiro(scenari[0]!, c) }))

  it('tutti i tiri della griglia arrivano alla linea di porta', () => {
    for (const { c, arrivo } of TIRI) expect(arrivo.punto.z, JSON.stringify(c)).toBeLessThanOrEqual(1e-9)
  })

  it('S5.10 prima del tuffo il corpo non dipende dalla zona né dal tiro e non si sposta di lato', () => {
    let confronti = 0
    for (const s of scenari.slice(0, 20)) {
      const { ritardo, posizione } = s.portiere
      const piani = TIRI.filter((_, i) => i % 7 === 0).flatMap(({ c, arrivo }) =>
        (['sinistra', 'centro', 'destra'] as const).map((zonaCasuale) =>
          pianoPer({ ...s, portiere: { ...s.portiere, lettura: 1, zonaCasuale } }, c, arrivo),
        ),
      )
      expect(new Set(piani.map(zonaScelta))).toEqual(new Set(['sinistra', 'centro', 'destra']))
      // Quello che aspetta di più fa da riferimento per tutti gli altri
      const riferimento = piani.reduce((a, b) => (b.inizioTuffo > a.inizioTuffo ? b : a))
      for (const piano of piani)
        for (let t = 0; t <= piano.inizioTuffo; t += 4 * PASSO) {
          const visto = portiereAl(piano, t)
          expect(visto.posa).toBe(0)
          expect(visto.centro.x).toBe(posizione.x)
          expect(scarto(visto, portiereAl(riferimento, t))).toBeLessThan(1e-12)
          if (t <= ritardo) expect(visto.preparazione).toBe(0)
          confronti++
        }
    }
    expect(confronti).toBeGreaterThan(50_000)
  })

  it('S5.10 con un volo di almeno 0,8 s la preparazione dura almeno 0,15 s, sempre tutta visibile', () => {
    let minima = Infinity
    let provati = 0
    for (const { c, arrivo } of TIRI)
      if (arrivo.tempo >= 0.8)
        for (const s of scenari) {
          const piano = pianoPer(s, c, arrivo)
          minima = Math.min(minima, piano.inizioTuffo - s.portiere.ritardo)
          provati++
          if (portiereAl(piano, piano.inizioTuffo).preparazione < 1 - 1e-9) throw new Error(`piega parziale: ${JSON.stringify(c)}`)
        }
    expect(provati).toBeGreaterThan(10_000)
    expect(minima).toBeGreaterThanOrEqual(0.15 - 1e-9)
  })

  it('la fine calcolata del tuffo è quella che si vede nel movimento', () => {
    const zone = new Set<string>()
    for (const { c, arrivo } of TIRI.filter((_, i) => i % 23 === 0))
      for (const s of scenari.slice(0, 20)) {
        const piano = pianoPer(s, c, arrivo)
        expect(Math.abs(fineTuffo(piano) - fineVista(piano)), `seed ${s.seed}, ${JSON.stringify(c)}`).toBeLessThan(1e-5)
        zone.add(zonaScelta(piano))
      }
    expect(zone.size).toBe(3)
  })

  it('S5.11 S5.12 S5.15 non aspetta il pallone in posizione, finisce a volte prima e a volte dopo l\'arrivo, dalla parte giusta', () => {
    let lunghi = 0
    const laterali = { sinistra: 0, destra: 0, moltoFuori: 0 }
    for (const { c, arrivo } of TIRI) {
      const caso = JSON.stringify(c)
      let attesa = 0
      let massima = 0
      const conta = { indovinate: 0, prima: 0, dopo: 0 }
      for (const s of scenari) {
        const piano = pianoPer(s, c, arrivo)
        const fine = fineTuffo(piano) - arrivo.tempo
        attesa += Math.max(0, -fine)
        massima = Math.max(massima, -fine)
        if (piano.zona !== zonaGiusta(s, arrivo.punto.x)) continue
        conta.indovinate++
        if (piano.zona !== 'centro') {
          const { da, a, inclinazione } = piano
          const lato = Math.sign(arrivo.punto.x - da.x)
          if ((a.x - da.x) * lato <= 0 || inclinazione * lato <= 0 || zonaScelta(piano) !== piano.zona)
            throw new Error(`si tuffa dal lato opposto al pallone: seed ${s.seed}, ${caso}`)
          laterali[piano.zona]++
          if (Math.abs(arrivo.punto.x) > 6.3) laterali.moltoFuori++
        }
        if (fine <= -0.05) conta.prima++
        if (fine >= 0.05) conta.dopo++
      }
      expect(attesa / scenari.length, `attesa media, ${caso}`).toBeLessThanOrEqual(0.1)
      expect(massima, `attesa massima, ${caso}`).toBeLessThanOrEqual(0.2)
      if (arrivo.tempo < 0.6) continue
      lunghi++
      expect(conta.indovinate, caso).toBeGreaterThan(90)
      expect(conta.prima / conta.indovinate, `prima dell'arrivo, ${caso}`).toBeGreaterThanOrEqual(0.1)
      expect(conta.dopo / conta.indovinate, `dopo l'arrivo, ${caso}`).toBeGreaterThanOrEqual(0.1)
    }
    expect(lunghi).toBeGreaterThan(300)
    expect(Math.min(laterali.sinistra, laterali.destra)).toBeGreaterThan(1000)
    // Solo nelle punizioni il pallone arriva così lontano dalla porta
    if (situazione.modalita === 'punizioni') expect(laterali.moltoFuori).toBeGreaterThan(1000)
  })

  it('S5.13 la mira è imprecisa, di più sui tiri angolati, e mai oltre 0,8 m', () => {
    const medie = { centrali: [] as number[], angolati: [] as number[] }
    let massima = 0
    for (const { c, arrivo } of TIRI) {
      const { punto } = arrivo
      const { centrale, angolato } = descriviArrivo(punto)
      if (punto.y >= 2.44 || Math.abs(punto.x) >= 3.66) continue
      let somma = 0
      let quanti = 0
      for (const s of scenari) {
        const piano = pianoPer(s, c, arrivo)
        if (piano.zona !== zonaGiusta(s, punto.x)) continue
        const bersaglio = mira(punto, s.portiere.errore)
        // Il corpo va davvero lì: al centro ci si sposta, di lato ci si inclina
        const { da, a, inclinazione } = piano
        const verso = { x: bersaglio.x - da.x, y: bersaglio.y - da.y }
        const fuori =
          piano.zona === 'centro'
            ? a.x - bersaglio.x
            : Math.hypot(verso.x, verso.y) * Math.sin(Math.atan2(verso.x, verso.y) - inclinazione)
        if (Math.abs(fuori) > 1e-9) throw new Error(`il corpo non va verso il punto mirato: seed ${s.seed}, ${JSON.stringify(c)}`)
        const errore = Math.hypot(bersaglio.x - punto.x, bersaglio.y - punto.y)
        massima = Math.max(massima, errore)
        somma += errore
        quanti++
      }
      if (centrale) medie.centrali.push(somma / quanti)
      if (angolato) medie.angolati.push(somma / quanti)
    }
    const media = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length
    expect(Math.min(medie.centrali.length, medie.angolati.length)).toBeGreaterThan(50)
    expect(media(medie.centrali)).toBeGreaterThan(0.19)
    expect(media(medie.angolati)).toBeGreaterThanOrEqual(0.25)
    expect(media(medie.angolati)).toBeGreaterThan(media(medie.centrali))
    expect(massima).toBeLessThanOrEqual(0.8)
  })
})

it('i contatti usano il corpo piegato: un pallone alto lo tocca in piedi, non mentre aspetta', () => {
  const alto = (ritardo: number) => {
    const posizione = { x: 0, y: 0.95, z: 0 }
    const piano: PianoPortiere = { zona: 'centro', ritardo, inizioTuffo: 9, da: posizione, a: posizione, inclinazione: 0 }
    // Passa a 2,05 m: la testa è a 2,10 in piedi e a 1,86 da piegato
    const pallone = { posizione: { x: 0, y: 2.05, z: 0.5 }, velocita: { x: 0, y: 0, z: -25 }, effetto: { x: 0, y: 0, z: 0 } }
    const tiro = creaTiroDaPallone(pallone, piano)
    while (!tiro.finito()) tiro.passo()
    return tiro.istantanea()
  }
  expect(alto(9)).toMatchObject({ ultimoContatto: 'portiere', esito: 'Parata' })
  expect(alto(-1)).toMatchObject({ ultimoContatto: null, esito: 'Gol' })
})

describe('S7.2 S7.3 il portiere mostrato dopo l\'esito', () => {
  /** Tiri finiti di ogni tipo, uno ogni 7 della griglia. */
  function* finiti(quanti: number): Generator<{ tiro: ReturnType<typeof creaTiro>; piano: PianoPortiere; caso: string }> {
    for (const situazione of SITUAZIONI)
      for (const c of comandiGriglia().filter((_, i) => i % 7 === 0))
        for (const s of scenariDi(situazione, quanti)) {
          const tiro = creaTiro(s, c)
          while (!tiro.finito()) tiro.passo()
          yield { tiro, piano: pianoPer(s, c), caso: `${situazione.nome}, seed ${s.seed}, ${JSON.stringify(c)}` }
        }
  }

  it('riparte dall\'istantanea finale e si ferma: dopo una parata subito, altrimenti a movimento completato', () => {
    const visti = { parate: 0, completati: 0, piegati: 0 }
    const durate = { barriera: 0, altri: 0 }
    for (const { tiro, piano, caso } of finiti(20)) {
      const { tempo, portiere, esito } = tiro.istantanea()
      const fermo = tiro.fermoDa()
      expect(tiro.portiereMostrato(tempo), caso).toEqual(portiere)
      expect(fermo, caso).toBeGreaterThanOrEqual(tempo)
      const ultimo = tiro.portiereMostrato(fermo)!
      for (const dopo of [0.001, 0.1, 2, TARDI]) expect(tiro.portiereMostrato(fermo + dopo), caso).toEqual(ultimo)

      if (esito === 'Parata') {
        visti.parate++
        expect(ultimo, caso).toEqual(portiere)
        continue
      }
      if (tempo >= piano.inizioTuffo) {
        visti.completati++
        expect(scarto(ultimo, portiereAl(piano, TARDI)), caso).toBeLessThan(1e-9)
        expect(ultimo, caso).toMatchObject({ posa: expect.closeTo(1, 9), preparazione: expect.closeTo(0, 9) })
      } else {
        visti.piegati++
        expect(esito, caso).toBe('Barriera')
        expect(ultimo, caso).toMatchObject({ posa: 0, centro: { x: piano.da.x } })
        // Il pallone non arriva più: si piega e basta, anche dopo l'istante in cui si sarebbe tuffato
        if (piano.inizioTuffo >= piano.ritardo + 0.15) expect(ultimo.preparazione, caso).toBeCloseTo(1, 9)
      }
      const chiave = esito === 'Barriera' ? 'barriera' : 'altri'
      durate[chiave] = Math.max(durate[chiave], fermo - tempo)
      // Nessun salto: da un passo all'altro non supera la velocità del tiro
      for (let t = tempo; t < fermo; t += PASSO)
        expect(distanza(tiro.portiereMostrato(t)!.centro, tiro.portiereMostrato(t + PASSO)!.centro), caso).toBeLessThanOrEqual(6 * PASSO + 1e-9)
    }
    expect(Math.min(...Object.values(visti)), JSON.stringify(visti)).toBeGreaterThan(50)
    expect(durate.altri).toBeGreaterThan(0.03)
    expect(durate.altri).toBeLessThanOrEqual(0.12)
    expect(durate.barriera).toBeGreaterThan(0.2)
    expect(durate.barriera).toBeLessThanOrEqual(0.68)
  })

  it('D30 anche il tuffo più lungo trovato dopo una barriera finisce entro 0,68 s, senza accorciarsi', () => {
    const s = creaScenario('punizioni', 220)
    const c: Comando = { u: 0.7155417527999327, v: -0.35777087639996635, potenza: 0.6 }
    const tiro = creaTiro(s, c)
    while (!tiro.finito()) tiro.passo()
    const { tempo, esito } = tiro.istantanea()
    const piano = pianoPer(s, c)
    expect(esito).toBe('Barriera')
    expect(tempo).toBeGreaterThanOrEqual(piano.inizioTuffo)
    expect(tiro.fermoDa()).toBeCloseTo(fineTuffo(piano), 9)
    expect(tiro.fermoDa() - tempo).toBeGreaterThan(0.64)
    expect(tiro.fermoDa() - tempo).toBeLessThanOrEqual(0.68)
  })

  it('serve solo al disegno: chiederlo a ogni passo non cambia esito né contatti, e il volo dà lo stesso', () => {
    const c: Comando = { u: 0.4, v: -0.2, potenza: 0.6 }
    for (const situazione of SITUAZIONI)
      for (const s of scenariDi(situazione, 20)) {
        const tiro = creaTiro(s, c)
        const volo = creaVolo(creaTiro(s, c))
        while (!tiro.finito()) {
          tiro.passo()
          tiro.portiereMostrato(TARDI)
          tiro.fermoDa()
        }
        while (volo.avanza(1 / 60).esito === null);
        const { esito, tempo, arrivo, ultimoContatto, uscita } = tiro.istantanea()
        expect({ esito, tempo, arrivo, ultimoContatto, uscita }).toEqual(simulaTiro(s, c))
        expect(volo.fermoDa()).toBe(tiro.fermoDa())
        for (const t of [tempo, tempo + 0.05, TARDI]) expect(volo.portiereMostrato(t)).toEqual(tiro.portiereMostrato(t))
      }
  })

  it('a porta vuota non c\'è', () => {
    const tiro = creaTiro(creaScenario('rigori', 0), { u: 0, v: 0, potenza: 0.5 }, { portiere: false })
    while (!tiro.finito()) tiro.passo()
    expect(tiro.portiereMostrato(1)).toBeNull()
    expect(tiro.fermoDa()).toBe(tiro.istantanea().tempo)
  })
})
