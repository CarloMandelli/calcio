import { expect, test, type Page } from '@playwright/test'
import { mescola } from '../../src/comune/casuale'
import type { Modalita } from '../../src/comune/tipi'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { apriTiro } from '../supporto/apertura'
import { apriRegistrando, scartoPortiere, type Finestra, type Punto } from '../supporto/disegni'
import { tiroMostrato } from '../supporto/movimento'
import { contrasto, luminanza, luminanzaDi, osservaTerreno } from '../supporto/prato'
import { registraProblemi } from '../supporto/problemi'
import { senzaPubblico } from '../supporto/pubblico'
import { ATTESA, calcia, dopoLEsito, finoAllEsito, fotogrammiRadi, nascondi } from '../supporto/serie'

const DT = 1 / 240
const VERTICALE = { width: 360, height: 640 }
const ORIZZONTALE = { width: 640, height: 360 }
const FORMATI = [
  { width: 320, height: 568, scena: 320 },
  { width: 360, height: 640, scena: 368 },
  { width: 390, height: 844, scena: 540 },
  { width: 430, height: 932, scena: 628 },
]
const PRESA = 'Il portiere ha bloccato il pallone.'
const RESPINTA = 'Il portiere ha deviato il pallone.'

type Tiro = { modalita: Modalita; seed: number; u: number; v: number; ms: number }
const IN_VOLO: Tiro = { modalita: 'rigori', seed: 26, u: -0.5, v: -0.4, ms: 700 }
const RACCOLTA: Tiro = { modalita: 'rigori', seed: 0, u: 0, v: 0, ms: 600 }
const RESPINTO: Tiro = { modalita: 'rigori', seed: 0, u: 0.4, v: -0.2, ms: 600 }
/** Una presa in volo con lo scenario del quinto tiro della serie. */
const QUINTO: Tiro = { modalita: 'rigori', seed: 6, u: -0.5, v: -0.4, ms: 700 }
/** Rigori in cui, prima dell'esito, l'ombra del pallone resta a lungo dentro quella del portiere. */
const OMBRE: [seed: number, u: number, v: number, ms: number][] = [[0, -0.5, 0.2, 300], [29, -0.6, 0.3, 360], [3, 0, 0, 600]]

const dati = (page: Page) => page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
const immagine = (page: Page) => page.locator('#scena').evaluate((e) => (e as HTMLCanvasElement).toDataURL())
const adesso = (page: Page) => page.evaluate(() => performance.now())
const distanza = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)

type FinestraEsito = Finestra & { cambi: { t: number; fase: string; esito: string; tiro: string; gol: string; frase: string }[] }

/** Calcia e dà ciò che si deve vedere, con l'istante della partenza. Da qui si registra ogni cambio di stato. */
async function tira(page: Page, { modalita, seed, u, v, ms }: Tiro, { ridotto = false, indice = 0 } = {}) {
  await calcia(page, ms, { u, v })
  const partenza = await page.evaluate(() => {
    const finestra = window as FinestraEsito
    if (finestra.fotogrammi) finestra.fotogrammi.length = 0
    finestra.cambi = []
    const gioco = document.querySelector<HTMLElement>('#gioco')!
    new MutationObserver(() => {
      const { fase, esito, tiro, gol } = gioco.dataset as Record<string, string>
      finestra.cambi.push({ t: performance.now(), fase: fase!, esito: esito!, tiro: tiro!, gol: gol!, frase: document.querySelector('#esito .frase')?.textContent ?? '' })
    }).observe(gioco, { attributes: true })
    return performance.now()
  })
  const letti = await dati(page)
  const scenario = creaScenario(modalita, mescola(seed, indice))
  const mostrato = tiroMostrato(scenario, { u: Number(letti.u), v: Number(letti.v), potenza: potenzaDopo(ms) }, { ridotto })
  return { ...mostrato, scenario, partenza }
}
const cambi = (page: Page) => page.evaluate(() => (window as FinestraEsito).cambi)
const fotogrammi = (page: Page) => page.evaluate(() => (window as Finestra).fotogrammi)

for (const { nome, tiro, frase, anticipo } of [
  { nome: 'presa in volo: 0,35 s dopo il tocco, prima della fine simulata', tiro: { ...RESPINTO, seed: 4 }, frase: PRESA, anticipo: 'sì' },
  { nome: 'presa con la simulazione che finisce prima', tiro: { modalita: 'rigori', seed: 3, u: 0.5, v: 0.1, ms: 500 }, frase: PRESA, anticipo: 'no' },
  { nome: 'respinta: all\'istante di sempre', tiro: RESPINTO, frase: RESPINTA, anticipo: 'no' },
] as const) {
  test(`S16.7 S16.12 ${nome}; pallone, portiere e scia al loro posto, poi 2 s`, async ({ page }) => {
    await senzaPubblico(page)
    await apriRegistrando(page, tiro.seed)
    const { portiere, svolto, pallone, corpo, partenza } = await tira(page, tiro)
    const { presa, esito } = portiere
    const { tempo } = svolto.finale
    expect(svolto.finale.esito).toBe('Parata')
    expect(presa !== null).toBe(frase === PRESA)
    if (anticipo === 'sì') expect(tempo - esito).toBeGreaterThan(1)
    else expect(esito).toBe(tempo)
    if (presa) expect(esito - presa.tempo).toBeLessThanOrEqual(0.35 + 1e-9)

    await page.clock.runFor(Math.round(1000 * esito) + 2050)
    const visti = await cambi(page)
    const comparso = visti.find((c) => c.esito !== '')!
    // Un passo e un fotogramma di ritardo al massimo
    expect(comparso.t - partenza - 1000 * esito).toBeGreaterThan(-1)
    expect(comparso.t - partenza - 1000 * esito).toBeLessThanOrEqual(21)
    // Riquadro, fase ed esito insieme; il numero del tiro avanza con il tiro successivo e i gol non cambiano
    expect(comparso).toMatchObject({ fase: 'esito', esito: 'Parata', frase, tiro: '1', gol: '0' })
    const nuovo = visti.find((c) => c.fase === 'mira')!
    expect(nuovo).toMatchObject({ esito: '', frase: '', tiro: '2', gol: '0' })
    expect(Math.abs(nuovo.t - comparso.t - ATTESA)).toBeLessThanOrEqual(17)

    const p = creaProiezione('rigori', { x: 0, y: 0.11, z: 11 }, 360, 368)
    const disegnati = (await fotogrammi(page)).filter((f) => f.t < nuovo.t)
    let opacita = Infinity
    for (const f of disegnati) {
      const t = Math.max(0, (f.t - partenza) / 1000 - DT)
      expect(scartoPortiere(f, corpo(t), p), `portiere a ${t}`).toBeLessThan(0.1)
      expect(distanza(f.pallone!, p.proietta(pallone(t))), `pallone a ${t}`).toBeLessThan(1)
      expect(f.parata, `bordo bianco a ${t}`).toBe(f.esito !== '')
      if (!presa || t < presa.tempo) continue
      // L'ombra sta sotto il pallone disegnato, non sotto quello simulato
      expect(distanza(f.ombra!, p.proietta({ ...pallone(t), y: 0 })), `ombra a ${t}`).toBeLessThan(1)
      expect(f.opacitaScia, `scia a ${t}`).toBeLessThanOrEqual(opacita)
      opacita = f.opacitaScia
      if (t > presa.tempo + 0.2) expect(f.scia, `scia a ${t}`).toBe(0)
    }
    if (presa) expect(disegnati.some((f) => f.scia > 0 && (f.t - partenza) / 1000 > presa.tempo + 0.05), 'la scia non sparisce di colpo').toBe(true)
  })
}

// Una parata da ciascuna zona, ognuna in un formato
for (const { zona, formato, tiro } of [
  { zona: 'sinistra', formato: FORMATI[0]!, tiro: { modalita: 'punizioni', seed: 58, u: -0.2, v: -0.4, ms: 600 } },
  { zona: 'centro', formato: FORMATI[2]!, tiro: { modalita: 'punizioni', seed: 38, u: 0.2, v: -0.4, ms: 600 } },
  { zona: 'destra', formato: FORMATI[3]!, tiro: { modalita: 'punizioni', seed: 17, u: 0.2, v: -0.4, ms: 600 } },
] as const) {
  const { width, height, scena } = formato
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test(`S12.1 S12.8 S16.1 S16.7 S16.17 punizione da ${zona}: blocca il pallone, cade, si rialza ed è fermo entro 1,9 s`, async ({ page, baseURL }) => {
      const problemi = registraProblemi(page, new URL(baseURL!).host)
      await senzaPubblico(page)
      await apriRegistrando(page, tiro.seed, 'punizioni')
      const { portiere, scenario, pallone, corpo, partenza } = await tira(page, tiro)
      expect(Math.abs(scenario.partenza.x) < 4 ? 'centro' : scenario.partenza.x < 0 ? 'sinistra' : 'destra').toBe(zona)
      expect(portiere.presa).not.toBeNull()
      expect(portiere.aTerra).not.toBeNull()
      await page.clock.runFor(Math.round(1000 * portiere.esito) + 1950)
      const ferma = await immagine(page)
      await page.clock.runFor(30)
      expect(await dati(page)).toMatchObject({ fase: 'esito', esito: 'Parata' })
      expect((await immagine(page)) === ferma, 'scena ferma').toBe(true)
      const p = creaProiezione('punizioni', scenario.partenza, width, scena)
      const disegnati = await fotogrammi(page)
      for (const f of disegnati) {
        const t = Math.max(0, (f.t - partenza) / 1000 - DT)
        expect(scartoPortiere(f, corpo(t), p), `portiere a ${t}`).toBeLessThan(0.1)
        if (t >= portiere.stacco) expect(distanza(f.pallone!, p.proietta(pallone(t))), `pallone a ${t}`).toBeLessThan(1)
      }
      expect(disegnati.at(-1)!.t - partenza).toBeLessThan(1000 * portiere.esito + 1930)
      expect(problemi).toEqual([])
    })
  })
}

/** Fino al tiro successivo, da qualunque fase del tiro in corso. */
async function finoAllaMira(page: Page) {
  for (let ms = 0; ms < 5000 && (await dati(page)).fase !== 'mira'; ms += 50) await page.clock.runFor(50)
  expect((await dati(page)).fase).toBe('mira')
}

const SCENE = [
  { nome: 'rigore', modalita: 'rigori', seed: 42 },
  { nome: 'punizione da sinistra', modalita: 'punizioni', seed: 3445 },
  { nome: 'punizione dal centro', modalita: 'punizioni', seed: 1954 },
  { nome: 'punizione da destra', modalita: 'punizioni', seed: 99 },
] as const

for (const { width, height, scena } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S16.5 S12.3 in mira il portiere ha un\'ombra sotto i piedi, spessa almeno 6 px, e la linea di porta sopra resta bianca', async ({ page }) => {
      await senzaPubblico(page)
      await apriRegistrando(page, SCENE[0].seed)
      for (const { nome, modalita, seed } of SCENE) {
        await apriTiro(page, { seed, modalita })
        const { partenza, portiere } = creaScenario(modalita, mescola(seed, 0))
        const p = creaProiezione(modalita, partenza, width, scena)
        const { ombraPortiere, ombra, parata } = (await fotogrammi(page)).at(-1)!
        expect(parata, nome).toBe(false)
        expect(ombra, 'ombra del pallone').not.toBeNull()
        const { x } = portiere.posizione
        const [piedi, accanto] = [p.proietta({ x, y: 0, z: 0 }), p.proietta({ x: x + 1, y: 0, z: 0 })]
        const l = distanza(piedi, accanto)
        const asse = { x: (accanto.x - piedi.x) / l, y: (accanto.y - piedi.y) / l }
        const traverso = ombraPortiere.map((q) => (q.y - piedi.y) * asse.x - (q.x - piedi.x) * asse.y)
        expect(Math.max(...traverso) - Math.min(...traverso), `${nome}: spessore`).toBeGreaterThanOrEqual(5.9)
        // Lungo la linea sporge di 0,10 m dalle due parti del corpo, largo 0,40
        for (const lato of [-0.3, 0.3]) {
          const estremo = p.proietta({ x: x + lato, y: 0, z: 0 })
          expect(Math.min(...ombraPortiere.map((q) => distanza(q, estremo))), `${nome}: larghezza`).toBeLessThan(0.5)
        }
        // La linea, dentro l'ombra e di fianco ai piedi, è quella del terreno
        for (const lato of [-0.25, 0.25]) {
          const q = p.proietta({ x: x + lato, y: 0, z: 0 })
          const [r, g, b] = await page.locator('#scena').evaluate(
            (e, { x, y }) => [...(e as HTMLCanvasElement).getContext('2d')!.getImageData(Math.floor(x * 2), Math.floor((y + 0.75) * 2), 1, 1).data],
            q,
          )
          expect(contrasto(luminanza(r!, g!, b!), 1), `${nome}: linea di porta a ${lato} m, ${r},${g},${b}`).toBeLessThan(1.05)
        }
      }
    })

    test('S16.14 il pallone tenuto si vede per più di metà e il suo bordo stacca dalla maglia, in un rigore e in una punizione', async ({ page }) => {
      await senzaPubblico(page)
      await apriRegistrando(page, IN_VOLO.seed)
      let ora = 60_000
      for (const tiro of [IN_VOLO, { modalita: 'punizioni', seed: 38, u: 0.2, v: -0.4, ms: 600 }] as const) {
        await apriTiro(page, tiro)
        await page.clock.pauseAt((ora += 60_000))
        const { portiere } = await tira(page, tiro)
        let trascorsi = 0
        // A terra, in appoggio e in piedi
        const appoggio = portiere.inizioRialzata! + 0.45 * (portiere.fine - portiere.inizioRialzata!)
        for (const [posa, quando] of [['a terra', portiere.inizioRialzata! - 0.02], ['in appoggio', appoggio], ['in piedi', portiere.fine + 0.03]] as const) {
          await page.clock.runFor(Math.round(1000 * quando) - trascorsi)
          trascorsi = Math.round(1000 * quando)
          // Che sia al posto giusto lo provano gli altri test: qui conta dov'è disegnato
          const { raggio, ...centro } = (await fotogrammi(page)).at(-1)!.pallone!
          const { dentro, bordo } = await page.locator('#scena').evaluate(
            (e, { centro, raggio }) => {
              const c = e as HTMLCanvasElement
              const lato = Math.ceil(raggio + 4) * 2
              const [x0, y0] = [Math.round(centro.x * 2) - lato, Math.round(centro.y * 2) - lato]
              const { data } = c.getContext('2d')!.getImageData(x0, y0, 2 * lato, 2 * lato)
              const conto = { pallone: 0, tutti: 0 }
              const bordo: number[][] = []
              for (let j = 0; j < 2 * lato; j++) {
                for (let i = 0; i < 2 * lato; i++) {
                  const d = Math.hypot((x0 + i + 0.5) / 2 - centro.x, (y0 + j + 0.5) / 2 - centro.y)
                  const colore = [...data.subarray(4 * (j * 2 * lato + i), 4 * (j * 2 * lato + i) + 3)]
                  // Il bordo di 1,5 px è a cavallo del contorno
                  if (d < raggio - 1.5) {
                    conto.tutti++
                    if (colore.every((n, k) => Math.abs(n - [244, 246, 248][k]!) <= 2)) conto.pallone++
                  } else if (Math.abs(d - raggio) < 0.3) bordo.push(colore)
                }
              }
              return { dentro: conto.pallone / conto.tutti, bordo }
            },
            { centro, raggio },
          )
          expect(dentro, `${tiro.modalita}, ${posa}: quota scoperta`).toBeGreaterThan(0.5)
          const minimo = Math.min(...bordo.map(([r, g, b]) => contrasto(luminanza(r!, g!, b!), luminanzaDi('#FFC53D'))))
          test.info().annotations.push({ type: 'bordo', description: `${tiro.modalita}, ${posa}: ${minimo.toFixed(1)}, scoperto ${(100 * dentro).toFixed(0)}%` })
          expect(minimo, `${tiro.modalita}, ${posa}: bordo e maglia`).toBeGreaterThanOrEqual(3)
        }
      }
    })
  })
}

test.describe('430 × 932', () => {
  test.use({ viewport: { width: 430, height: 932 }, screen: { width: 430, height: 932 } })

  test('S12.4 dentro l\'ombra del portiere quella del pallone è ripassata: i pixel veri hanno il contrasto della 1.0.1', async ({ page }) => {
    await osservaTerreno(page)
    await page.addInitScript(() => {
      /** Sei pixel affiancati di ciascuna ombra, e gli stessi del terreno senza ombre. */
      const visti: Record<'portiere' | 'pallone' | 'pratoPortiere' | 'pratoPallone', number[][]>[] = []
      Object.assign(window, { visti })
      let punti: { x: number; y: number }[] = []
      const c = CanvasRenderingContext2D.prototype
      const { beginPath, lineTo } = c
      const fill = c.fill as (this: CanvasRenderingContext2D) => void
      let dalPortiere: typeof punti = []
      c.beginPath = function () {
        punti = []
        beginPath.call(this)
      }
      c.lineTo = function (x, y) {
        punti.push({ x, y })
        lineTo.call(this, x, y)
      }
      c.fill = function (this: CanvasRenderingContext2D) {
        fill.call(this)
        if (this.canvas.id !== 'scena' || this.fillStyle !== '#0b2a16') return
        if (this.globalAlpha < 0.45) dalPortiere = punti
        if (this.globalAlpha < 0.55) return
        // Il ripasso: le due ombre sono complete e le figure non ci sono ancora
        const estremi = (q: typeof punti, asse: 'x' | 'y') => [Math.min(...q.map((r) => r[asse])), Math.max(...q.map((r) => r[asse]))] as const
        const [x1, x2] = estremi(punti, 'x')
        const [y1, y2] = estremi(punti, 'y')
        const [a1, a2] = estremi(dalPortiere, 'x')
        const [b1, b2] = estremi(dalPortiere, 'y')
        // La riga di pixel al centro dev'essere tutta dentro l'ombra del pallone e, con i pixel accanto, in quella del portiere
        const [x, riga] = [(x1 + x2) / 2, Math.floor(y1 + y2)]
        const nellEllisse = (px: number) => ((2 * px - a1 - a2) / (a2 - a1)) ** 2 + ((riga + 1 - b1 - b2) / (b2 - b1)) ** 2 < 0.92
        if (!nellEllisse(x - 2) || !nellEllisse(x2 + 5) || riga / 2 < y1 + 0.05 || (riga + 1) / 2 > y2 - 0.05) return
        const { terreno } = window as unknown as { terreno: { canvas: HTMLCanvasElement; cima: number } }
        const leggi = (ctx: CanvasRenderingContext2D, px: number, py: number) => {
          const { data } = ctx.getImageData(Math.floor(px * 2), py, 6, 1)
          return Array.from({ length: 6 }, (_, n) => [...data.subarray(4 * n, 4 * n + 3)])
        }
        const prato = terreno.canvas.getContext('2d')!
        const [sotto, accanto] = [x - 1.5, x2 + 2]
        visti.push({
          portiere: leggi(this, accanto, riga),
          pallone: leggi(this, sotto, riga),
          pratoPortiere: leggi(prato, accanto, riga - terreno.cima),
          pratoPallone: leggi(prato, sotto, riga - terreno.cima),
        })
      } as typeof c.fill
    })
    await page.clock.install({ time: 0 })
    let ora = 60_000
    type Visto = Record<'portiere' | 'pallone' | 'pratoPortiere' | 'pratoPallone', number[][]>
    const visti: Visto[] = []
    for (const [seed, u, v, ms] of OMBRE) {
      await apriTiro(page, { seed })
      await page.clock.pauseAt((ora += 60_000))
      await calcia(page, ms, { u, v })
      await finoAllEsito(page)
      visti.push(...(await page.evaluate(() => (window as unknown as { visti: Visto[] }).visti)))
    }
    // Solo prato: la riga accanto alla linea di porta ne contiene una parte
    const sulPrato = visti.filter(({ pratoPortiere, pratoPallone }) => [...pratoPortiere, ...pratoPallone].every(([rosso]) => rosso! < 60))
    expect(sulPrato.length).toBeGreaterThan(3)
    const OMBRA = [11, 42, 22]
    // Valori del design, scritti qui: 0,40 l'ombra del portiere, 0,50 quella del pallone, 0,60 il ripasso
    const uguali = (visto: number[][], prato: number[][], ...opacita: number[]) =>
      visto.forEach((colore, n) => {
        const atteso = opacita.reduce((c, a) => c.map((v, i) => v * (1 - a) + OMBRA[i]! * a), prato[n]!)
        colore.forEach((v, i) => expect(Math.abs(v - atteso[i]!), `${colore} contro ${atteso}`).toBeLessThanOrEqual(2))
      })
    for (const f of sulPrato) {
      uguali(f.portiere, f.pratoPortiere, 0.4)
      uguali(f.pallone, f.pratoPallone, 0.4, 0.5, 0.6)
    }
    const media = (quale: 'portiere' | 'pallone') => {
      const colori = sulPrato.flatMap((f) => f[quale])
      return colori.reduce((somma, [r, g, b]) => somma + luminanza(r!, g!, b!), 0) / colori.length
    }
    const misurato = contrasto(media('portiere'), media('pallone'))
    test.info().annotations.push({ type: 'ombre', description: `${misurato.toFixed(3)} su ${sulPrato.length} fotogrammi` })
    // Davanti alla linea di porta la striscia è scura
    expect(misurato).toBeGreaterThanOrEqual(1.58)
  })
})

for (const modo of ['velo', 'pagina nascosta'] as const) {
  test(`S16.22 S7.6 ${modo}, prima, durante e dopo lo stacco: portiere e attesa si fermano e riprendono insieme`, async ({ page }) => {
    await senzaPubblico(page)
    await apriRegistrando(page, IN_VOLO.seed)
    let ora = 60_000
    const prova = async (sosta: (p: { stacco: number; esito: number }) => number) => {
      await apriTiro(page, IN_VOLO)
      await page.clock.pauseAt((ora += 60_000))
      const { portiere, corpo, partenza } = await tira(page, IN_VOLO)
      const quando = Math.round(1000 * sosta(portiere))
      await page.clock.runFor(quando)
      if (modo === 'velo') {
        await page.setViewportSize(ORIZZONTALE)
        await expect(page.locator('#ruota-telefono')).toBeVisible()
      }
      const riprendi = modo === 'velo' ? () => page.setViewportSize(VERTICALE) : await nascondi(page)
      // Il fotogramma già chiesto arriva comunque
      await page.clock.runFor(20)
      const quanti = async () => (await fotogrammi(page)).length
      const prima = await quanti()
      await page.clock.runFor(3000)
      // Sotto il velo un tiro in volo prosegue fino all'esito (S9.3), poi è tutto fermo
      const inVolo = modo === 'velo' && quando < 1000 * portiere.esito
      if (!inVolo) expect(await quanti(), 'nessun movimento').toBe(prima)
      expect((await dati(page)).fase).toBe(quando < 1000 * portiere.esito && !inVolo ? 'volo' : 'esito')
      await riprendi()
      if (modo === 'velo') await expect(page.locator('#ruota-telefono')).toBeHidden()
      const ripresa = await adesso(page)
      // Il movimento riprende da dov'era: secondi mostrati alla ripresa
      const mostrati = inVolo ? portiere.esito : quando / 1000
      await page.clock.runFor(100)
      const p = creaProiezione('rigori', { x: 0, y: 0.11, z: 11 }, 360, 368)
      const ripresi = (await fotogrammi(page)).filter((f) => f.t > ripresa)
      expect(ripresi.length).toBeGreaterThan(3)
      for (const f of ripresi) {
        // Tra la sosta e il fotogramma vero possono passare, in tutto, due fotogrammi: si cerca l'istante mostrato lì attorno
        const attorno = Array.from({ length: 81 }, (_, i) => (i - 40) / 1000).map((e) => scartoPortiere(f, corpo(Math.max(0, mostrati + (f.t - ripresa) / 1000 + e)), p))
        expect(Math.min(...attorno), `portiere ${f.t - ripresa} ms dopo la ripresa`).toBeLessThan(1)
      }
      await finoAllaMira(page)
      const visti = await cambi(page)
      const [comparso, nuovo] = [visti.find((c) => c.esito !== '')!, visti.find((c) => c.fase === 'mira')!]
      const nascosti = comparso.t < ripresa ? ripresa - Math.max(comparso.t, partenza + quando) : 0
      expect(Math.abs(nuovo.t - comparso.t - nascosti - ATTESA), 'attesa di 2 s visibili').toBeLessThanOrEqual(40)
    }
    await prova(({ stacco }) => stacco - 0.15)
    await prova(({ stacco }) => stacco + 0.1)
    await prova(({ esito }) => esito + 0.4)
  })
}

test('S16.17 S16.12 una presa al quinto tiro: esito anticipato, in piedi prima della fine serie, che arriva dopo 2 s', async ({ page }) => {
  // Quattro tiri non si possono saltare: la fine arriva solo dopo il quinto
  test.setTimeout(60_000)
  await senzaPubblico(page)
  await apriRegistrando(page, QUINTO.seed)
  const ripristina = await fotogrammiRadi(page)
  for (let i = 0; i < 4; i++) {
    await calcia(page, 1200)
    await finoAllEsito(page)
    await dopoLEsito(page)
  }
  await ripristina()
  await page.clock.runFor(100)
  const { gol } = await dati(page)
  const { portiere, corpo, partenza } = await tira(page, QUINTO, { indice: 4 })
  expect(portiere.presa).not.toBeNull()
  expect(portiere.aTerra).not.toBeNull()
  await page.clock.runFor(Math.round(1000 * portiere.esito) + 2050)
  const visti = await cambi(page)
  const [comparso, fine] = [visti.find((c) => c.esito !== '')!, visti.find((c) => c.fase === 'fine')!]
  expect(comparso).toMatchObject({ esito: 'Parata', frase: PRESA, tiro: '5', gol })
  expect(comparso.t - partenza - 1000 * portiere.esito).toBeLessThanOrEqual(21)
  expect(Math.abs(fine.t - comparso.t - ATTESA)).toBeLessThanOrEqual(17)
  const p = creaProiezione('rigori', { x: 0, y: 0.11, z: 11 }, 360, 368)
  const ultimo = (await fotogrammi(page)).filter((f) => f.parata).at(-1)!
  expect(scartoPortiere(ultimo, corpo(portiere.fine), p), 'in piedi').toBeLessThan(0.1)
  await expect(page.locator('#rigioca')).toBeVisible()
})

test.describe('movimento ridotto', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  for (const { nome, tiro } of [{ nome: 'in volo resta a terra con il pallone al petto', tiro: IN_VOLO }, { nome: 'al centro raccoglie e si raddrizza', tiro: RACCOLTA }]) {
    test(`S16.20 la presa ${nome}, e tutto è fermo fino al nuovo tiro`, async ({ page }) => {
      await senzaPubblico(page)
      await apriRegistrando(page, tiro.seed)
      const { portiere, pallone, corpo, partenza } = await tira(page, tiro, { ridotto: true })
      expect(portiere.presa).not.toBeNull()
      await page.clock.runFor(Math.round(1000 * portiere.esito) + 1980)
      expect(await dati(page)).toMatchObject({ fase: 'esito', esito: 'Parata' })
      await expect(page.locator('#esito .frase')).toHaveText(PRESA)
      const disegnati = await fotogrammi(page)
      const p = creaProiezione('rigori', { x: 0, y: 0.11, z: 11 }, 360, 368)
      for (const f of disegnati) {
        const t = Math.max(0, (f.t - partenza) / 1000 - DT)
        expect(scartoPortiere(f, corpo(t), p), `portiere a ${t}`).toBeLessThan(0.1)
        expect(distanza(f.pallone!, p.proietta(pallone(t))), `pallone a ${t}`).toBeLessThan(1)
        expect(f.scia).toBe(0)
      }
      // L'ultimo disegno è arrivato alla posa finale: il pallone al petto, il corpo disteso o in piedi
      const ultimo = disegnati.at(-1)!
      expect(scartoPortiere(ultimo, corpo(portiere.fine + 1), p)).toBeLessThan(0.1)
      expect(distanza(ultimo.pallone!, p.proietta(pallone(portiere.fine + 1)))).toBeLessThan(0.1)
      const { capsula } = portiere.portiere(portiere.fine + 1)
      expect(Math.abs(capsula.a.x - capsula.da.x) > 1.5).toBe(tiro === IN_VOLO)
      expect(portiere.inizioRialzata).toBeNull()
    })
  }
})
