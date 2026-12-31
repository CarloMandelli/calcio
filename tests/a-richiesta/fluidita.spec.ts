import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, type Browser } from '@playwright/test'
import { build, preview, type PreviewServer } from 'vite'
import type { Modalita } from '../../src/comune/tipi'

/** Versione di confronto della scena più realistica. */
const TAG = 'v1.0.1'
const RALLENTAMENTO = 4
const GIRI = 5
/** Un intervallo tra fotogrammi fino a questa durata, in ms, è fluido. */
const FLUIDO = 20
/** Quanto si mira prima di "Tira", in ms: il pubblico si muove già. */
const MIRA = 5000
/** Quanta parte del tempo può essere occupato il processore in mira (S15.19). */
const PROCESSORE_MASSIMO = 0.25
const DURATA_PROCESSORE = 10_000
/** Una mira breve, in ms: con quella più lunga i fotogrammi del solo pubblico pesano di più. */
const MIRA_BREVE = 1500
/**
 * Tiri al 45 e al 55% di potenza che finiscono allo stesso modo anche con 10 punti in più o in meno: la pressione
 * rallentata non è precisa. `frase` è quella di questa versione: distingue la presa dalla respinta (S16.23).
 */
const TIRI = [
  { nome: 'gol', modalita: 'rigori', seed: 4, u: 0, v: 0, pressione: 540, esito: 'Gol', frase: 'Il pallone è in rete.' },
  { nome: 'gol', modalita: 'punizioni', seed: 1, u: 0.3, v: 0.3, pressione: 660, esito: 'Gol', frase: 'Il pallone è in rete.' },
  { nome: 'presa', modalita: 'rigori', seed: 0, u: 0.3, v: 0.1, pressione: 540, esito: 'Parata', frase: 'Il portiere ha bloccato il pallone.' },
  { nome: 'presa', modalita: 'punizioni', seed: 5, u: 0.3, v: 0.1, pressione: 540, esito: 'Parata', frase: 'Il portiere ha bloccato il pallone.' },
  { nome: 'respinta', modalita: 'rigori', seed: 3, u: -0.5, v: -0.3, pressione: 540, esito: 'Parata', frase: 'Il portiere ha deviato il pallone.' },
  { nome: 'respinta', modalita: 'punizioni', seed: 14, u: 0.2, v: -0.4, pressione: 540, esito: 'Parata', frase: 'Il portiere ha deviato il pallone.' },
  // Quattro giocatori, colpiti a metà del salto: il bordo dorato si prepara alla comparsa dell'esito (S17.25)
  { nome: 'barriera', modalita: 'punizioni', seed: 11, u: 0.3, v: -0.2, pressione: 540, esito: 'Barriera', frase: 'La barriera ha deviato il pallone.' },
] as const

const VERSIONI = ['confronto', 'nuova'] as const
type Versione = (typeof VERSIONI)[number]

const radice = process.cwd()
let cartella: string
const server: PreviewServer[] = []
const indirizzi = {} as Record<Versione, string>

test.beforeAll(async () => {
  test.setTimeout(120_000)
  cartella = mkdtempSync(join(tmpdir(), 'calcio-fluidita-'))
  const estratta = join(cartella, 'sorgente')
  mkdirSync(estratta)
  execFileSync('tar', ['-x', '-C', estratta], { input: execFileSync('git', ['archive', TAG], { cwd: radice, maxBuffer: 2 ** 28 }) })
  symlinkSync(join(radice, 'node_modules'), join(estratta, 'node_modules'))
  for (const [i, versione] of VERSIONI.entries()) {
    const root = versione === 'nuova' ? radice : estratta
    const opzioni = { root, logLevel: 'error', build: { outDir: join(cartella, versione) } } as const
    await build(opzioni)
    const s = await preview({ ...opzioni, preview: { host: '127.0.0.1', port: 4181 + i, strictPort: true } })
    server.push(s)
    indirizzi[versione] = s.resolvedUrls!.local[0]!
  }
})

test.afterAll(async () => {
  for (const s of server) await s.close()
  if (cartella) rmSync(cartella, { recursive: true, force: true })
})

type Percentuali = { tutto: number; breve: number; dopo: number }

/** Apre un tiro nelle condizioni di S12.7. */
async function apri(browser: Browser, versione: Versione, tiro: (typeof TIRI)[number]) {
  const contesto = await browser.newContext()
  const page = await contesto.newPage()
  await page.goto(`${indirizzi[versione]}?seed=${tiro.seed}`)
  await page.locator(`#${tiro.modalita}`).dispatchEvent('click')
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'mira')
  await page.waitForTimeout(500)
  const cdp = await contesto.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: RALLENTAMENTO })
  return { contesto, page, cdp }
}

/** Percentuali di intervalli fluidi: `tutto` dalla mira a 2 s dopo l'esito, `breve` con meno mira, `dopo` solo dall'esito. */
async function misura(browser: Browser, versione: Versione, tiro: (typeof TIRI)[number]): Promise<Percentuali> {
  const { contesto, page } = await apri(browser, versione, tiro)
  const { esito, frase, istanti, comparso, premuto } = await page.evaluate(
    async ({ u, v, pressione, mira }) => {
      const gioco = document.querySelector<HTMLElement>('#gioco')!
      const attendi = (ms: number) => new Promise((fatto) => setTimeout(fatto, ms))
      const invia = (comando: string, tipo: string, a = 0, b = 0) => {
        const e = document.querySelector(comando)!
        const r = e.getBoundingClientRect()
        const [clientX, clientY] = [r.x + (r.width / 2) * (1 + a), r.y + (r.height / 2) * (1 - b)]
        e.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: 'touch', clientX, clientY }))
      }
      const istanti: number[] = []
      let esito = ''
      let comparso = 0
      let frase = ''
      const finito = new Promise<void>((fatto) => {
        let fine = 0
        const fotogramma = (ora: number) => {
          // Il fotogramma che prepara il tiro successivo non conta
          if (fine && gioco.dataset.fase !== 'esito') return fatto()
          istanti.push(ora)
          if (!fine && gioco.dataset.esito) {
            ;[fine, comparso, esito] = [ora, istanti.length - 1, gioco.dataset.esito]
            frase = document.querySelector('#esito .frase')!.textContent!
          }
          if (fine && ora - fine >= 2000) return fatto()
          requestAnimationFrame(fotogramma)
        }
        requestAnimationFrame(fotogramma)
      })
      invia('#pallone', 'pointerdown', u, v)
      invia('#pallone', 'pointerup', u, v)
      await attendi(mira)
      const premuto = performance.now()
      invia('#tira', 'pointerdown')
      await attendi(pressione)
      invia('#tira', 'pointerup')
      await finito
      return { esito, frase, istanti, comparso, premuto }
    },
    { u: tiro.u, v: tiro.v, pressione: tiro.pressione, mira: MIRA },
  )
  await contesto.close()
  expect(esito, `${versione}: il tiro di prova`).toBe(tiro.esito)
  if (versione === 'nuova') expect(frase).toBe(tiro.frase)
  const intervalli = istanti.slice(1).map((t, i) => t - istanti[i]!)
  const fluidi = (quali: number[]) => (100 * quali.filter((ms) => ms <= FLUIDO).length) / quali.length
  const pocaMira = istanti.findIndex((t) => t >= premuto - MIRA_BREVE)
  return { tutto: fluidi(intervalli), breve: fluidi(intervalli.slice(pocaMira)), dopo: fluidi(intervalli.slice(comparso)) }
}

/** Quanta parte del tempo è occupato il filo principale della pagina, disegno del canvas compreso, mentre si mira senza toccare. */
async function processore(browser: Browser, versione: Versione, tiro: (typeof TIRI)[number]): Promise<number> {
  const { contesto, page, cdp } = await apri(browser, versione, tiro)
  await cdp.send('Performance.enable', { timeDomain: 'timeTicks' })
  const leggi = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics')
    const valore = (nome: string) => metrics.find(({ name }) => name === nome)!.value
    return { lavoro: valore('TaskDuration'), ora: valore('Timestamp') }
  }
  const prima = await leggi()
  await page.waitForTimeout(DURATA_PROCESSORE)
  const dopo = await leggi()
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'mira')
  await contesto.close()
  return (dopo.lavoro - prima.lavoro) / (dopo.ora - prima.ora)
}

const mediana = (valori: number[]) => [...valori].sort((a, b) => a - b)[Math.floor(valori.length / 2)]!

for (const tiro of TIRI) {
  const modalita: Modalita = tiro.modalita
  test(`S12.7 S15.17 S16.23 ${modalita}, ${tiro.nome}: almeno il 95% degli intervalli dura fino a ${FLUIDO} ms o, se la 1.0.1 non ci arriva, al massimo 5 punti in meno`, async ({ browser }) => {
    test.setTimeout(360_000)
    const misure: Record<Versione, Percentuali[]> = { confronto: [], nuova: [] }
    for (let giro = 0; giro < GIRI; giro++) {
      for (const versione of VERSIONI) {
        misure[versione].push(await misura(browser, versione, tiro))
      }
    }
    const descrivi = (versione: Versione, quale: keyof Percentuali) => {
      const valori = misure[versione].map((m) => m[quale])
      return `${mediana(valori).toFixed(1)}% (${valori.map((v) => v.toFixed(1)).join('; ')})`
    }
    for (const versione of VERSIONI) {
      console.log(`S12.7 ${modalita}, ${tiro.nome}, ${versione === 'nuova' ? 'questa versione' : TAG}: mediana ${descrivi(versione, 'tutto')}, con ${MIRA_BREVE / 1000} s di mira ${descrivi(versione, 'breve')}, nei soli 2 s dopo l'esito ${descrivi(versione, 'dopo')}`)
    }
    const confronto = mediana(misure.confronto.map((m) => m.tutto))
    expect(mediana(misure.nuova.map((m) => m.tutto))).toBeGreaterThanOrEqual(confronto >= 95 ? 95 : confronto - 5)
  })

  // La mira è la stessa per ogni tiro della modalità
  if (tiro.nome === 'gol') test(`S15.19 ${modalita}: in mira il processore è occupato al massimo il ${100 * PROCESSORE_MASSIMO}% del tempo`, async ({ browser }) => {
    test.setTimeout(120_000)
    const occupato = await processore(browser, 'nuova', tiro)
    const confronto = await processore(browser, 'confronto', tiro)
    console.log(`S15.19 ${modalita}: ${(100 * occupato).toFixed(1)}%, ${TAG} ${(100 * confronto).toFixed(1)}%`)
    // Il pubblico si muove: se il valore fosse quasi zero la misura non lo vedrebbe
    expect(occupato).toBeGreaterThan(0.005)
    expect(occupato).toBeLessThanOrEqual(PROCESSORE_MASSIMO)
  })
}
