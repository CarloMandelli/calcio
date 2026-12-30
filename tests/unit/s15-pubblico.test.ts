import { describe, expect, it, vi } from 'vitest'
import { creaPubblico } from '../../src/rendering/figura-pubblico'
import { creaProiezione } from '../../src/rendering/proiezione'
import { fermaTempo, FIGURE, finoAllaTacca, posa, RITMO, spettatori, tacca, type TempoPubblico } from '../../src/rendering/pubblico'
import { creaStrato } from '../../src/rendering/strato'
import { creaScenario } from '../../src/simulazione/scenario'

const FORMATI = [[320, 320], [360, 368], [390, 540], [430, 628]] as const
const SCENE = [['rigori', 42], ['punizioni', 3445], ['punizioni', 1954], ['punizioni', 99]] as const
/** Px CSS per metro alla distanza della tribuna, da una punizione a 320 px a un rigore a 430. */
const SCALE = [16, 20, 27]
const FOLLA = spettatori(8, 45)
const quota = (quanti: number) => quanti / FOLLA.length
const passi = (secondi: number, ritmo: number) => Array.from({ length: Math.round(secondi * ritmo) + 1 }, (_, i) => i / ritmo)
const estremi = (valori: number[]) => Math.max(...valori) - Math.min(...valori)

describe('S15.4 gli spettatori sono sempre gli stessi', () => {
  it('più file o più posti non cambiano chi c\'è già', () => {
    expect(spettatori(8, 45)).toEqual(FOLLA)
    const larga = spettatori(10, 61)
    for (const [i, s] of FOLLA.entries()) expect(larga[Math.floor(i / 45) * 61 + (i % 45)]).toEqual(s)
  })

  it('i vicini hanno figure diverse e i posti sono riempiti con quasi tutte', () => {
    for (let i = 1; i < 45; i++) expect(FOLLA[i]!.figura).not.toBe(FOLLA[i - 1]!.figura)
    expect(new Set(FOLLA.map((s) => s.figura)).size).toBeGreaterThan(0.9 * FIGURE)
  })
})

describe('S15.5 ondeggiare', () => {
  it('si muove almeno metà del pubblico, di 1-3 px in tutto e con un ciclo di almeno 2 s', () => {
    // Alla densità 2 della scena si sta su mezzi px
    const spostamenti = FOLLA.map((s) => estremi(passi(60, RITMO.ondeggia).map((tempo) => Math.round(posa(s, { tempo, esultanza: null }, 20).dx * 2) / 2)))
    const mossi = spostamenti.filter((px) => px > 0)
    expect(quota(mossi.length)).toBeGreaterThanOrEqual(0.5)
    expect(Math.min(...mossi)).toBeGreaterThanOrEqual(1)
    expect(Math.max(...mossi)).toBeLessThanOrEqual(3)
    expect(Math.min(...FOLLA.map((s) => s.periodo))).toBeGreaterThanOrEqual(2)
    for (const s of FOLLA) {
      const { dx } = posa(s, { tempo: 1, esultanza: null }, 20)
      expect(posa(s, { tempo: 1 + s.periodo, esultanza: null }, 20).dx).toBeCloseTo(dx, 9)
    }
  })

  it('non tutti insieme e solo di lato', () => {
    for (const tempo of passi(20, 4)) {
      const verso = FOLLA.map((s) => Math.sign(posa(s, { tempo: tempo + 0.05, esultanza: null }, 20).dx - posa(s, { tempo, esultanza: null }, 20).dx))
      for (const v of [-1, 1]) expect(quota(verso.filter((x) => x === v).length)).toBeLessThan(0.65)
      expect(FOLLA.every((s) => posa(s, { tempo, esultanza: null }, 20).dy === 0 && posa(s, { tempo, esultanza: null }, 20).braccia === 0)).toBe(true)
    }
  })
})

describe('S15.7 esultare', () => {
  it('all\'istante dell\'esito nessuno si è mosso; entro 0,3 s hanno cominciato tutti, entro 0,6 tre quarti hanno le braccia alzate', () => {
    const in_ = (esultanza: number) => FOLLA.map((s) => posa(s, { tempo: 5 + esultanza, esultanza }, 20))
    expect(in_(0).every((p) => p.dy === 0 && p.braccia === 0)).toBe(true)
    expect(quota(in_(0.1).filter((p) => p.braccia > 0).length), 'non tutti insieme').toBeLessThan(0.6)
    expect(quota(in_(0.3).filter((p) => p.braccia > 0).length)).toBeGreaterThanOrEqual(0.75)
    for (const t of [0.6, 1, 1.5, 2]) expect(quota(in_(t).filter((p) => p.braccia >= 0.75).length), `${t} s`).toBeGreaterThanOrEqual(0.75)
  })

  it.each(SCALE)('i saltelli sono alti 3-10 px, non simultanei, con %i px per metro', (scala) => {
    const altezze = FOLLA.map((s) => Math.max(...passi(2, 200).map((t) => posa(s, { tempo: t, esultanza: t }, scala).dy)))
    expect(Math.min(...altezze)).toBeGreaterThanOrEqual(3)
    expect(Math.max(...altezze)).toBeLessThanOrEqual(10)
    for (const t of passi(1.2, 20)) {
      const inAria = FOLLA.filter((s) => posa(s, { tempo: t + 0.8, esultanza: t + 0.8 }, scala).dy > 1).length
      expect(quota(inAria)).toBeGreaterThan(0.3)
      expect(quota(inAria)).toBeLessThan(0.8)
    }
  })
})

describe('S15.10 nessuno scatto', () => {
  it('tra un disegno e il successivo ci si sposta al massimo di 1 px di lato e 6 in alto, anche quando compare il gol', () => {
    const gol = 3.21
    const istanti: TempoPubblico[] = [
      ...passi(3.2, RITMO.ondeggia).map((tempo) => ({ tempo, esultanza: null })),
      ...passi(2, RITMO.esulta).map((t) => ({ tempo: gol + t, esultanza: t })),
    ].map(fermaTempo)
    for (const s of FOLLA) {
      const pose = istanti.map((t) => posa(s, t, 27))
      for (let i = 1; i < pose.length; i++) {
        const [a, b] = [pose[i - 1]!, pose[i]!]
        expect(Math.abs(b.dx - a.dx)).toBeLessThan(1)
        expect(Math.abs(b.dy - a.dy)).toBeLessThan(6)
        expect(Math.abs(b.braccia - a.braccia)).toBeLessThanOrEqual(0.21)
      }
    }
  })

  it('a parità di tacca l\'istante mostrato è lo stesso, e la prossima tacca arriva quando previsto', () => {
    for (let ms = 0; ms < 4000; ms += 7) {
      const t = { tempo: ms / 1000, esultanza: null }
      const fermo = fermaTempo(t)
      expect(tacca(fermo)).toBe(tacca(t))
      expect(t.tempo - fermo.tempo).toBeLessThan(1 / RITMO.ondeggia)
      expect(fermaTempo(fermo)).toEqual(fermo)
      const manca = finoAllaTacca(t.tempo)
      expect(manca).toBeGreaterThan(0)
      expect(manca).toBeLessThanOrEqual(1 / RITMO.ondeggia + 1e-9)
      expect(tacca({ tempo: t.tempo + manca, esultanza: null })).not.toBe(tacca(t))
      expect(tacca({ tempo: t.tempo + manca * 0.99, esultanza: null })).toBe(tacca(t))
      const gol = { tempo: 10 + t.tempo, esultanza: t.tempo }
      expect(tacca(fermaTempo(gol))).toBe(tacca(gol))
      expect(tacca(gol)).not.toBe(tacca(t))
    }
  })
})

type Riquadro = { x: number; y: number; w: number; h: number; colore: string }

/** Disegna la tribuna a densità 2 e dà, in px CSS, le figure copiate e i rettangoli riempiti sopra di esse. */
function disegna([larghezza, altezza]: readonly [number, number], [modalita, seed]: (typeof SCENE)[number], tempo: TempoPubblico) {
  const p = creaProiezione(modalita, creaScenario(modalita, seed).partenza, larghezza, altezza)
  const figure: Riquadro[] = []
  const rettangoli: Riquadro[] = []
  let trasformazione = { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }
  const salvate: (typeof trasformazione)[] = []
  const propri: Record<string, unknown> = {
    fillStyle: '',
    getTransform: () => trasformazione,
    setTransform: (a: number, b: number, c: number, d: number, e: number, f: number) => void (trasformazione = { a, b, c, d, e, f }),
    save: () => void salvate.push(trasformazione),
    restore: () => void (trasformazione = salvate.pop()!),
    drawImage: (...a: number[]) => {
      const [x, y, w, h] = a.slice(5) as [number, number, number, number]
      figure.push({ x: x / 2, y: y / 2, w: w / 2, h: h / 2, colore: '' })
      expect([x, y, ...a.slice(1, 5)].every(Number.isInteger), 'su pixel interi').toBe(true)
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      const k = trasformazione.a / 2
      rettangoli.push({ x: x * k, y: y * k, w: w * k, h: h * k, colore: String(propri.fillStyle) })
    },
  }
  const ctx = new Proxy(propri, { get: (_, nome: string) => propri[nome] ?? (() => {}) }) as unknown as CanvasRenderingContext2D
  // Il foglio delle figure pronte: qui non conta che cosa ci si disegna
  const foglio = new Proxy({}, { get: () => () => {}, set: () => true })
  const pubblico = creaPubblico(() => ({ width: 0, height: 0, getContext: () => foglio }) as unknown as HTMLCanvasElement)
  pubblico.disegna(ctx, p, modalita, larghezza, tempo)
  return { p, figure, rettangoli, cima: pubblico.cima(p) }
}

describe('Tribuna disegnata', () => {
  const scala = (p: ReturnType<typeof creaProiezione>) => p.scala({ x: 0, y: 0, z: -12 })

  for (const formato of FORMATI) for (const scena of SCENE) {
    const nome = `${scena.join(' ')} a ${formato[0]} px`

    it(`S15.1 ${nome}: ogni fila va da un bordo all'altro senza vuoti più larghi di uno spettatore`, () => {
      const { p, figure } = disegna(formato, scena, { tempo: 0, esultanza: null })
      // Le figure ferme si copiano fila per fila: tra due file c'è più spazio che tra i posti della stessa
      const file: Riquadro[][] = []
      for (const f of figure) {
        const ultima = file.at(-1)
        if (ultima && Math.abs(ultima[0]!.y - f.y) < 0.25 * scala(p)) ultima.push(f)
        else file.push([f])
      }
      expect(file.length).toBeGreaterThanOrEqual(4)
      for (const fila of file) {
        const centri = fila.map((f) => f.x + f.w / 2).sort((a, b) => a - b)
        const spalle = 0.42 * scala(p)
        expect(centri[0]! - spalle / 2).toBeLessThan(spalle)
        expect(formato[0] - centri.at(-1)! - spalle / 2).toBeLessThan(spalle)
        for (let i = 1; i < centri.length; i++) expect(centri[i]! - centri[i - 1]! - spalle).toBeLessThan(spalle)
      }
    })

    it(`D48 ${nome}: il parapetto è basso, liscio, su pixel interi e copre per ultimo fino all'orizzonte`, () => {
      const { p, rettangoli } = disegna(formato, scena, { tempo: 0, esultanza: null })
      const [parapetto, bordo] = rettangoli.slice(-2) as [Riquadro, Riquadro]
      expect(parapetto).toMatchObject({ x: 0, w: formato[0], colore: '#22384D' })
      expect(bordo).toMatchObject({ x: 0, y: parapetto.y, w: formato[0], h: 1, colore: '#3A5068' })
      expect(Number.isInteger(parapetto.y * 2)).toBe(true)
      const altezza = p.yOrizzonte - parapetto.y
      expect(altezza).toBeLessThanOrEqual(scena[0] === 'rigori' ? 12 : 8)
      expect(Math.abs(altezza - (scena[0] === 'rigori' ? 0.44 : 0.26) * scala(p))).toBeLessThanOrEqual(0.25)
      expect(parapetto.y + parapetto.h).toBeGreaterThanOrEqual(p.yOrizzonte)
    })

    it(`${nome}: nemmeno nell'esultanza qualcuno supera la cima dichiarata, e nessuna figura si sposta oltre quanto previsto`, () => {
      for (const t of passi(2, RITMO.esulta)) {
        const { figure, cima } = disegna(formato, scena, { tempo: 7 + t, esultanza: t })
        expect(Math.min(...figure.map((f) => f.y))).toBeGreaterThanOrEqual(cima)
      }
    })
  }
})

describe('Strato che cambia spesso', () => {
  it('a parità di misure si svuota senza ricreare il canvas', () => {
    const misure = vi.fn()
    const nascosto = { setTransform: vi.fn(), clearRect: vi.fn() }
    const canvas = {
      getContext: () => nascosto,
      get width() { return misure.mock.lastCall?.[0] ?? 300 },
      set width(n: number) { misure(n) },
      height: 140,
    }
    const ctx = { getTransform: () => ({ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }), save() {}, setTransform() {}, drawImage() {}, restore() {} }
    const strato = creaStrato(() => canvas as unknown as HTMLCanvasElement)
    const copia = (chiave: string, larghezza = 720) => strato.copia(ctx as unknown as CanvasRenderingContext2D, { x: 0, y: 10, larghezza, altezza: 140 }, chiave, () => {})
    copia('a')
    expect([misure.mock.calls.length, nascosto.clearRect.mock.calls.length]).toEqual([1, 0])
    copia('b')
    expect(nascosto.clearRect.mock.calls).toEqual([[0, 0, 720, 140]])
    // Tutto il canvas, non solo la parte che la trasformazione del disegno precedente inquadrava
    expect(nascosto.setTransform.mock.calls.at(-2)).toEqual([1, 0, 0, 1, 0, 0])
    copia('b')
    expect([misure.mock.calls.length, nascosto.clearRect.mock.calls.length]).toEqual([1, 1])
    copia('c', 780)
    expect([misure.mock.calls.length, nascosto.clearRect.mock.calls.length]).toEqual([2, 1])
  })
})
