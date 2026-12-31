import { describe, expect, it } from 'vitest'
import type { PianoPortiere } from '../../src/avversari/portiere'
import type { Vec3 } from '../../src/comune/tipi'
import { contenutoEsito } from '../../src/rendering/esito'
import { creaFineTiro } from '../../src/rendering/fine-tiro'
import { classifica, creaMovimentoPortiere } from '../../src/rendering/movimento-portiere'
import { creaScenario } from '../../src/simulazione/scenario'
import { svolgi, svolgiTiro, type Svolgimento } from '../../src/simulazione/svolgimento'
import { creaTiroDaPallone, prevediArrivoTiro, simulaTiro, type ContattoAvvenuto } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { MISURE } from '../supporto/misure'
import { dentroIlCorpo, misuraUrti, tiroMostrato, type TiroMostrato } from '../supporto/movimento'
import { PARTENZE } from '../supporto/punizioni'

const FERMO: Vec3 = { x: 0, y: 0, z: 0 }
const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })

/** Un tuffo orizzontale verso destra che finisce alla partenza del tiro: piedi a x = 0, mani fino a 2,60, asse a 1 m da terra. */
const DISTESO: PianoPortiere = { zona: 'destra', ritardo: -9, inizioTuffo: -0.2, da: v(1, 1, 0), a: v(1, 1, 0), inclinazione: Math.PI / 2 }
/** Rimasto al centro, con le braccia alzate: raggio 0,30, asse a x = 0. */
const AL_CENTRO: PianoPortiere = { zona: 'centro', ritardo: -9, inizioTuffo: -0.2, da: v(0, 0.95, 0), a: v(0, 1.2, 0), inclinazione: 0 }

/** Un pallone tirato dritto verso la porta da mezzo metro. */
const verso = (piano: PianoPortiere, x: number, y: number, velocita: number) =>
  classifica(svolgiTiro(creaTiroDaPallone({ posizione: v(x, y, 0.5), velocita: v(0, 0, -velocita), effetto: FERMO }, piano)))!.presa

describe('S16.6 pallone bloccato: appena sotto e appena sopra ogni limite', () => {
  it.each([
    ['lento sulle mani, a 1,3 m dal centro', DISTESO, 2.3, 1, 14.9, true],
    ['più veloce di 15 m/s, a 1,3 m dal centro', DISTESO, 2.3, 1, 15.3, false],
    ['sotto 22 m/s, a 0,7 m dal centro', DISTESO, 1.7, 1, 21.8, true],
    ['più veloce di 22 m/s, a 0,7 m dal centro', DISTESO, 1.7, 1, 22.4, false],
    ['veloce, appena entro 1 m dal centro, sul busto', { ...DISTESO, da: v(0.8, 1, 0), a: v(0.8, 1, 0) }, 1.65, 1, 20, true],
    ['di testa, anche se è lento', DISTESO, 2, 1, 10, false],
    ['sulle gambe di chi si è tuffato', DISTESO, 0.6, 1, 10, false],
    // L'asse è alto 1 m e il contatto avviene a 0,31: 45° sono 0,219 m
    ['a 43° dalla perpendicolare', DISTESO, 1.5, 1.211, 12, true],
    ['a 47° dalla perpendicolare', DISTESO, 1.5, 1.227, 12, false],
    ['alto, sulle mani di chi è rimasto al centro', AL_CENTRO, 0, 2.3, 12, true],
  ] as const)('%s', (_, piano, x, y, velocita, presa) => {
    const visto = verso(piano, x, y, velocita)
    if (presa) expect(visto).toMatchObject({ raccoglie: false, fermato: false })
    else expect(visto?.fermato ?? true, 'non è bloccato').toBe(true)
  })

  it('il limite di 1 m dal centro vale per i tiri veloci', () => {
    // Nel tuffo, a più di 0,86 m dal centro c'è la testa e poi, da 1,15, le mani
    expect(verso(DISTESO, 2.2, 1, 20)?.fermato ?? true).toBe(true)
    expect(verso(DISTESO, 2.2, 1, 14)).toMatchObject({ fermato: false })
  })

  it('chi è rimasto al centro raccoglie da terra il pallone che gli arriva sulle gambe', () => {
    expect(verso(AL_CENTRO, 0, 0.2, 12)).toMatchObject({ raccoglie: true, fermato: false })
    expect(verso(AL_CENTRO, 0, 0.2, 22.5)?.fermato ?? true).toBe(true)
  })
})

describe('S16.6 pallone fermato (D56)', () => {
  const tocco = (tempo: number, posizione: Vec3, tipo: ContattoAvvenuto['tipo'] = 'portiere'): ContattoAvvenuto => {
    // Troppo veloce per essere bloccato
    const pallone = { posizione, velocita: v(0, 0, -28), effetto: FERMO }
    return { tipo, tempo, prima: pallone, dopo: { ...pallone, velocita: v(0, 0, 3) } }
  }
  const toccato = v(2.3, 1, 0.31)
  const fermoIn = (posizione: Vec3, { velocita = FERMO, contatti = [tocco(0.1, toccato)] } = {}): Svolgimento => ({
    finale: { tempo: 2, pallone: { posizione, velocita, effetto: FERMO }, portiere: null, barriera: null, ultimoContatto: 'portiere', esito: 'Parata', arrivo: posizione, uscita: null },
    contatti,
    piano: DISTESO,
    percorso: [posizione],
  })
  const presa = (sv: Svolgimento) => classifica(sv)!.presa

  it.each([
    ['a 0,59 m in pianta, anche se è caduto di quasi 1 m', v(1.71, 0.11, 0.31), true],
    ['a 0,61 m in pianta', v(1.69, 0.11, 0.31), false],
    ['a 0,44 m dal piano della porta', v(2.3, 0.11, 0.44), true],
    ['a 0,46 m dal piano della porta', v(2.3, 0.11, 0.46), false],
    ['oltre la linea', v(2.3, 0.11, -0.12), false],
  ])('%s', (_, posizione, atteso) => {
    expect(presa(fermoIn(posizione))).toEqual(atteso ? { tempo: 0.1, raccoglie: false, fermato: true } : null)
  })

  it('solo se è fermo e l\'ultimo contatto è del portiere', () => {
    const li = v(2.3, 0.11, 0.31)
    expect(presa(fermoIn(li, { velocita: v(0.2, 0, 0) }))).not.toBeNull()
    expect(presa(fermoIn(li, { velocita: v(0.4, 0, 0) }))).toBeNull()
    expect(presa(fermoIn(li, { contatti: [tocco(0.1, toccato), tocco(0.15, li, 'palo')] }))).toBeNull()
    // Il primo tocco fu un palo: conta quello del portiere, che viene dopo
    expect(presa(fermoIn(li, { contatti: [tocco(0.05, li, 'palo'), tocco(0.1, toccato)] }))).toMatchObject({ tempo: 0.1, fermato: true })
  })

  it('con più tocchi vale l\'ultimo entro 0,20 s dalla fine del tuffo, che qui è a 0', () => {
    const li = v(2.3, 0.11, 0.31)
    const stacco = (...tempi: number[]) => classifica(fermoIn(li, { contatti: tempi.map((t) => tocco(t, toccato)) }))
    expect(stacco(0.01, 0.15)).toMatchObject({ stacco: 0.15 })
    expect(stacco(0.01, 0.15, 0.25)).toMatchObject({ stacco: 0.15 })
    // Un tocco solo ma troppo tardi: il portiere è già caduto
    expect(stacco(0.25)).toEqual({ stacco: expect.closeTo(0, 9), presa: null })
  })
})

const SITUAZIONI = [
  { nome: 'rigori', modalita: 'rigori', partenze: [undefined], quanti: 6 },
  { nome: 'punizioni', modalita: 'punizioni', partenze: PARTENZE.map(({ partenza }) => partenza), quanti: 6 },
] as const
const COMANDI = comandiGriglia().filter((_, i) => i % 7 === 0)

function* prove({ modalita, partenze, quanti }: (typeof SITUAZIONI)[number], ridotto = false): Generator<{ tiro: TiroMostrato; caso: string }> {
  for (const partenza of partenze)
    for (const c of COMANDI) {
      const arrivoPrevisto = prevediArrivoTiro(creaScenario(modalita, 0, partenza), c)
      for (let seed = 0; seed < quanti; seed++)
        yield { tiro: tiroMostrato(creaScenario(modalita, seed, partenza), c, { ridotto, arrivoPrevisto }), caso: `${modalita} ${partenza?.x ?? ''}, seed ${seed}, ${JSON.stringify(c)}` }
    }
}
const distanza = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

describe.each(SITUAZIONI)('S16 presa e respinta, $nome', (situazione) => {
  it.each([false, true])('S16.7 S16.9-S16.11 il pallone tenuto resta a contatto, arriva al petto e ci resta (movimento ridotto: %s)', (ridotto) => {
    const visti = { inVolo: 0, inPiedi: 0, raccolte: 0, fermati: 0 }
    for (const { tiro: { portiere: m, svolto, pallone }, caso } of prove(situazione, ridotto)) {
      if (!m.presa) {
        expect(m.pallone(m.stacco + 1), caso).toBeNull()
        continue
      }
      const { tempo, raccoglie, fermato } = m.presa
      visti[raccoglie ? 'raccolte' : m.aTerra === null ? 'inPiedi' : 'inVolo']++
      if (fermato) visti.fermati++
      expect(svolto.finale.esito, caso).toBe('Parata')
      expect(m.stacco, caso).toBe(tempo)
      expect(m.pallone(tempo - 1e-6), caso).toBeNull()
      // Comincia dov'è stato toccato
      const tocco = svolto.contatti.find((c) => c.tempo === tempo)!
      expect(distanza(m.pallone(tempo)!, tocco.dopo.posizione), caso).toBeLessThan(0.005)
      const alPetto = tempo + (raccoglie ? 0.75 : 0.35)
      let prima = pallone(tempo)
      for (let t = tempo; t <= m.fine + 0.3; t += 1 / 60) {
        const q = pallone(t)
        const p = m.portiere(t)
        const dentro = dentroIlCorpo(p, q)
        expect(dentro, `nel corpo: ${caso}`).toBeLessThanOrEqual(0.02)
        // Tra le mani può scostarsi dal corpo; al petto lo tocca
        expect(-dentro, `staccato: ${caso}`).toBeLessThanOrEqual(t < alPetto ? 0.12 : 1e-6)
        expect(q.y, caso).toBeGreaterThanOrEqual(0.11)
        expect(q.z, `oltre la linea: ${caso}`).toBeGreaterThan(-0.11)
        expect(distanza(q, prima), `scatto: ${caso}`).toBeLessThanOrEqual(0.25)
        if (t >= alPetto) for (const mano of p.mani!) expect(Math.hypot(mano.x - q.x, mano.y - q.y), caso).toBeLessThanOrEqual(0.121)
        prima = q
      }
      expect(distanza(pallone(m.fine), pallone(m.fine + 5)), caso).toBeLessThan(1e-9)
      expect(m.portiere(m.fine).bracciaDavanti, caso).toBe(true)
    }
    for (const [nome, quanti] of Object.entries(visti)) expect(quanti, `${nome}: ${JSON.stringify(visti)}`).toBeGreaterThan(5)
  })

  it('S16.12 l\'esito compare 0,35 s dopo il tocco della presa, o alla fine della simulazione se viene prima; altrimenti alla fine', () => {
    const visti = { anticipate: 0, prima: 0, altre: 0 }
    for (const { tiro: { portiere: m, svolto }, caso } of prove(situazione)) {
      const { tempo } = svolto.finale
      expect(m.esito, caso).toBeLessThanOrEqual(tempo)
      if (!m.presa) {
        visti.altre++
        expect(m.esito, caso).toBe(tempo)
      } else if (tempo < m.presa.tempo + 0.35) {
        visti.prima++
        expect(m.esito, caso).toBe(tempo)
      } else {
        visti.anticipate++
        expect(m.esito - m.presa.tempo, caso).toBeCloseTo(0.35, 9)
      }
    }
    expect(Math.min(...Object.values(visti)), JSON.stringify(visti)).toBeGreaterThan(5)
  })

  it('S16.8-S16.10 nella respinta e con gli altri esiti il pallone non entra nel corpo, non resta in aria e, con "Parata", non entra in porta', () => {
    let [tiri, eccezioni, dopoUnGol] = [0, 0, 0]
    for (const { tiro, caso } of prove(situazione)) {
      const { portiere: m, svolto, fine } = tiro
      tiri++
      if (m.presa) continue
      const { prima, dopo, rimbalzaNelVuoto } = misuraUrti(tiro)
      if (prima > 0.02 || rimbalzaNelVuoto) eccezioni++
      if (dopo > 0.02) {
        dopoUnGol++
        expect(svolto.finale.esito, caso).toBe('Gol')
        expect(dopo, caso).toBeLessThanOrEqual(0.1)
      }
      if (fine.situazione === 'D') expect(fine.posizione(1.5).y, caso).toBeCloseTo(0.11, 9)
      if (svolto.finale.esito === 'Parata' && fine.situazione !== 'B') {
        for (let t = 0; t <= 2; t += 0.05) expect(fine.posizione(t).z, caso).toBeGreaterThan(-0.11)
      }
    }
    // Al massimo 1 tiro su 1.000: sulla griglia intera lo misura `npm run test:prese`
    expect(eccezioni).toBeLessThanOrEqual(Math.max(1, tiri / 1000))
    expect(dopoUnGol).toBeLessThanOrEqual(Math.max(1, tiri / 1000))
  })

  it('S12.2 S16.21 svolgere il tiro e leggerne i tocchi non lo cambia, e a parità di tiro la scelta è la stessa', () => {
    for (const partenza of situazione.partenze)
      for (const c of COMANDI.filter((_, i) => i % 3 === 0)) {
        const s = creaScenario(situazione.modalita, 3, partenza)
        const copia = structuredClone(s)
        const sv = svolgi(s, c)
        const { esito, tempo, arrivo, ultimoContatto, uscita } = sv.finale
        expect({ esito, tempo, arrivo, ultimoContatto, uscita }).toEqual(simulaTiro(s, c))
        expect(sv.contatti.at(-1)?.tipo ?? null).toBe(ultimoContatto)
        expect(sv.percorso.at(-1)).toEqual(sv.finale.pallone.posizione)
        const prima = JSON.stringify(sv)
        const uno = classifica(sv)
        tiroMostrato(s, c)
        expect(classifica(sv)).toEqual(uno)
        expect(classifica(svolgi(s, c))).toEqual(uno)
        expect(JSON.stringify(sv)).toBe(prima)
        expect(s).toEqual(copia)
      }
  })
})

it('S16.9 S16.18 dopo un gol il corpo che cade spinge appena più dentro un pallone quasi fermo sulla linea, senza scatti', () => {
  const s = creaScenario('rigori', 44)
  const c = { u: -0.4, v: 0.4, potenza: 0.9 }
  const tiro = tiroMostrato(s, c)
  const { svolto, portiere, fine } = tiro
  expect(svolto.finale.esito).toBe('Gol')
  expect(portiere.spinta).toBeGreaterThan(0)
  expect(misuraUrti(tiro).dopo).toBeLessThanOrEqual(0.1)
  const libera = creaFineTiro(svolto.finale, MISURE)
  expect(fine.posizione(0)).toEqual(libera.posizione(0))
  let prima = 0
  for (let t = 0; t <= 2; t += 1 / 60) {
    const [q, l] = [fine.posizione(t), libera.posizione(t)]
    const spinta = l.z - q.z
    expect([q.x, q.y]).toEqual([l.x, l.y])
    expect(spinta).toBeGreaterThanOrEqual(prima - 1e-9)
    expect(spinta - prima).toBeLessThan(0.02)
    prima = spinta
  }
  expect(prima).toBeCloseTo(portiere.spinta, 9)
  // Un pallone che arriva alla rete non si sposta
  const alla = tiroMostrato(creaScenario('rigori', 4), { u: 0, v: 0, potenza: 0.45 })
  expect(alla.svolto.finale.esito).toBe('Gol')
  expect(alla.portiere.spinta).toBe(0)
})

it('a porta vuota non c\'è alcun movimento del portiere', () => {
  const sv = svolgi(creaScenario('rigori', 0), { u: 0, v: 0, potenza: 0.5 }, { portiere: false })
  expect(classifica(sv)).toBeNull()
  expect(creaMovimentoPortiere(sv, { ridotto: false }, () => v(0, 0.11, 0))).toBeNull()
})

it('S16.12 la frase della presa sta solo con "Parata"', () => {
  expect(contenutoEsito('Parata', null, true)).toContain('Il portiere ha bloccato il pallone.')
  expect(contenutoEsito('Parata', null, false)).toContain('Il portiere ha deviato il pallone.')
  expect(contenutoEsito('Parata', null, true)).toContain('<p class="titolo">Parata</p>')
  expect(contenutoEsito('Gol', null, true)).toBe(contenutoEsito('Gol', null))
})
