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
/** Tiri al 45 e al 55% di potenza che segnano anche con 10 punti in più o in meno: la pressione rallentata non è precisa. */
const TIRI = [
  { modalita: 'rigori', seed: 4, u: 0, v: 0, pressione: 540 },
  { modalita: 'punizioni', seed: 1, u: 0.3, v: 0.3, pressione: 660 },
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

/** Percentuale di intervalli fluidi, da 1 s prima di "Tira" a 2 s dopo il gol. */
async function misura(browser: Browser, versione: Versione, tiro: (typeof TIRI)[number]): Promise<number> {
  const contesto = await browser.newContext()
  const page = await contesto.newPage()
  await page.goto(`${indirizzi[versione]}?seed=${tiro.seed}`)
  await page.locator(`#${tiro.modalita}`).dispatchEvent('click')
  await expect(page.locator('#gioco')).toHaveAttribute('data-fase', 'mira')
  await page.waitForTimeout(500)
  const cdp = await contesto.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: RALLENTAMENTO })
  const { esito, istanti } = await page.evaluate(
    async ({ u, v, pressione }) => {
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
      const finito = new Promise<void>((fatto) => {
        let fine = 0
        const fotogramma = (ora: number) => {
          // Il fotogramma che prepara il tiro successivo non conta
          if (fine && gioco.dataset.fase !== 'esito') return fatto()
          istanti.push(ora)
          if (!fine && gioco.dataset.esito) [fine, esito] = [ora, gioco.dataset.esito]
          if (fine && ora - fine >= 2000) return fatto()
          requestAnimationFrame(fotogramma)
        }
        requestAnimationFrame(fotogramma)
      })
      invia('#pallone', 'pointerdown', u, v)
      invia('#pallone', 'pointerup', u, v)
      await attendi(1000)
      invia('#tira', 'pointerdown')
      await attendi(pressione)
      invia('#tira', 'pointerup')
      await finito
      return { esito, istanti }
    },
    { u: tiro.u, v: tiro.v, pressione: tiro.pressione },
  )
  await contesto.close()
  expect(esito, `${versione}: il tiro di prova deve segnare`).toBe('Gol')
  const intervalli = istanti.slice(1).map((t, i) => t - istanti[i]!)
  return (100 * intervalli.filter((ms) => ms <= FLUIDO).length) / intervalli.length
}

const mediana = (valori: number[]) => [...valori].sort((a, b) => a - b)[Math.floor(valori.length / 2)]!

for (const tiro of TIRI) {
  const modalita: Modalita = tiro.modalita
  test(`S12.7 ${modalita}: almeno il 95% degli intervalli dura fino a ${FLUIDO} ms o, se la 1.0.1 non ci arriva, al massimo 5 punti in meno`, async ({ browser }) => {
    test.setTimeout(240_000)
    const percentuali: Record<Versione, number[]> = { confronto: [], nuova: [] }
    for (let giro = 0; giro < GIRI; giro++) {
      for (const versione of VERSIONI) percentuali[versione].push(await misura(browser, versione, tiro))
    }
    for (const versione of VERSIONI) {
      const valori = percentuali[versione]
      console.log(`S12.7 ${modalita}, ${versione === 'nuova' ? 'questa versione' : TAG}: mediana ${mediana(valori).toFixed(1)}% (${valori.map((v) => v.toFixed(1)).join('; ')})`)
    }
    const confronto = mediana(percentuali.confronto)
    expect(mediana(percentuali.nuova)).toBeGreaterThanOrEqual(confronto >= 95 ? 95 : confronto - 5)
  })
}
