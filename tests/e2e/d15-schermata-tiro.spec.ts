import { expect, test, type Page } from '@playwright/test'
import { PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { creaProiezione } from '../../src/rendering/proiezione'
import { apriTiro } from '../supporto/apertura'
import { senzaPubblico } from '../supporto/pubblico'

const FORMATI = [
  { width: 360, height: 640, scena: 368, pannello: 224 },
  { width: 390, height: 844, scena: 540, pannello: 256 },
]

function attesoEntro(valore: number | undefined, atteso: number, tolleranza: number) {
  expect(Math.abs((valore ?? NaN) - atteso), `${valore} contro ${atteso}`).toBeLessThanOrEqual(tolleranza)
}

/** Pixel del canvas per px CSS e larghezza CSS: il primo disegno arriva un fotogramma dopo il caricamento. */
function densitaScena(page: Page) {
  return page.locator('#scena').evaluate((e) => {
    const c = e as HTMLCanvasElement
    return [c.width / c.clientWidth, c.height / c.clientHeight, c.clientWidth]
  })
}

async function attributi(page: Page) {
  return page.locator('#gioco').evaluate((e) => ({ ...(e as HTMLElement).dataset }))
}

test('D15 la pagina apre un rigore in fase mira, senza scelta', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  expect(await attributi(page)).toEqual({
    fase: 'mira',
    modalita: 'rigori',
    seed: '42',
    tiro: '1',
    gol: '0',
    esito: '',
    uscita: '',
    potenza: '0',
    u: '0',
    v: '0',
  })
  await expect(page.locator('#barra p')).toHaveText(['Tiro 1 di 5', 'Gol 0'])
  await expect(page.getByRole('heading', { level: 1, name: 'Rigori', exact: true })).toHaveCount(1)
  await expect(page.getByRole('img', { name: 'Porta con portiere', exact: true })).toBeVisible()
  await expect(page.getByRole('button')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Tira', exact: true })).toBeEnabled()
  await expect(page.locator('#pannello').getByRole('img')).toHaveCount(1)
  await expect(page.locator('#pannello p')).toHaveText(['Tocca il pallone', 'Potenza'])
  await expect(page.locator('#tira')).toHaveText('TiraTieni premuto')
})

test('lo stesso seed prepara lo stesso tiro', async ({ page }) => {
  await senzaPubblico(page)
  const apri = async () => {
    await apriTiro(page, { seed: 42 })
    return { dati: await attributi(page), scena: await page.locator('#scena').screenshot() }
  }
  const primo = await apri()
  const secondo = await apri()
  expect(secondo.dati).toEqual(primo.dati)
  expect(secondo.scena.equals(primo.scena)).toBe(true)
})

test('senza un seed valido se ne usa uno casuale', async ({ page }) => {
  const letti: string[] = []
  for (const seed of [undefined, undefined, '4294967296', 'abc']) {
    await apriTiro(page, { seed })
    const letto = (await attributi(page)).seed ?? ''
    expect(letto).toMatch(/^\d+$/)
    expect(Number(letto)).toBeLessThanOrEqual(4294967295)
    letti.push(letto)
  }
  expect(new Set(letti).size).toBe(letti.length)
})

for (const { width, height, scena, pannello } of FORMATI) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, screen: { width, height } })

    test('S9.4 le fasce hanno le misure del design e la pagina non scorre', async ({ page }) => {
      await apriTiro(page, { seed: 42 })
      const fasce = [
        { id: '#barra', y: 0, altezza: 48 },
        { id: '#scena', y: 48, altezza: scena },
        { id: '#pannello', y: 48 + scena, altezza: pannello },
      ]
      for (const { id, y, altezza } of fasce) {
        const r = await page.locator(id).boundingBox()
        attesoEntro(r?.x, 0, 2)
        attesoEntro(r?.width, width, 2)
        attesoEntro(r?.y, y, 2)
        attesoEntro(r?.height, altezza, 2)
      }
      const eccesso = await page.evaluate(() => {
        window.scrollTo(100, 100)
        const d = document.documentElement
        return {
          x: d.scrollWidth - d.clientWidth,
          y: d.scrollHeight - d.clientHeight,
          scorsoX: window.scrollX,
          scorsoY: window.scrollY,
        }
      })
      expect(eccesso).toEqual({ x: 0, y: 0, scorsoX: 0, scorsoY: 0 })
    })

    test('gli elementi della scena hanno i colori del design', async ({ page }) => {
      await apriTiro(page, { seed: 42 })
      await expect.poll(() => densitaScena(page)).toEqual([2, 2, width])
      const p = creaProiezione('rigori', PARTENZA_RIGORE, width, scena)
      const sulPalo = (lato: number) => p.proietta({ x: lato * 3.72, y: 1, z: 0 })
      const punti = {
        cielo: { x: 5, y: 1 },
        parapetto: { x: 5, y: p.yOrizzonte - 5 },
        paloSinistro: sulPalo(-1),
        paloDestro: sulPalo(1),
        traversa: p.proietta({ x: 1.5, y: 2.5, z: 0 }),
        areaPiccola: p.proietta({ x: 1, y: 0, z: 5.44 }),
        maglia: p.proietta({ x: 0, y: 1.3, z: 0 }),
        testa: p.proietta({ x: 0, y: 1.94, z: 0 }),
        pallone: p.proietta(PARTENZA_RIGORE),
        dischetto: p.proietta({ x: 0.13, y: 0, z: 11 }),
      }
      // Le due strisce davanti alla porta. Con i fili d'erba il colore cambia da punto a punto: si legge la media di un'area
      // dentro la striscia, dove i fili sono tenui
      const prati = { pratoChiaro: p.proietta({ x: 1.5, y: 0, z: 4.1 }), pratoScuro: p.proietta({ x: 1.5, y: 0, z: 1.6 }) }
      const colori = await page.locator('#scena').evaluate((e, { punti, prati, area }) => {
        const canvas = e as HTMLCanvasElement
        const ctx = canvas.getContext('2d')!
        const scala = canvas.width / canvas.clientWidth
        const media = ({ x, y }: { x: number; y: number }, larghezza: number, altezza: number) => {
          const { data } = ctx.getImageData(Math.floor(x * scala), Math.floor(y * scala), larghezza, altezza)
          return [0, 1, 2].map((c) => data.reduce((s, v, i) => (i % 4 === c ? s + v : s), 0) / (larghezza * altezza))
        }
        const singoli = Object.entries(punti).map(([nome, q]) => [nome, media(q, 1, 1)])
        const medi = Object.entries(prati).map(([nome, { x, y }]) => {
          const angolo = { x: x - area.larghezza / 2, y: y - area.altezza / 2 }
          return [nome, media(angolo, area.larghezza * scala, area.altezza * scala)]
        })
        return Object.fromEntries([...singoli, ...medi]) as Record<string, number[]>
      }, { punti, prati, area: { larghezza: 80, altezza: 10 } })

      const attesi: Record<keyof typeof punti | keyof typeof prati, string> = {
        cielo: '#0F2436',
        parapetto: '#22384D',
        pratoChiaro: '#2E7D46',
        pratoScuro: '#2A7341',
        paloSinistro: '#FFFFFF',
        paloDestro: '#FFFFFF',
        traversa: '#FFFFFF',
        areaPiccola: '#FFFFFF',
        maglia: '#FFC53D',
        testa: '#FFD9B8',
        pallone: '#F4F6F8',
        dischetto: '#FFFFFF',
      }
      for (const [nome, esadecimale] of Object.entries(attesi)) {
        const atteso = [1, 3, 5].map((i) => parseInt(esadecimale.slice(i, i + 2), 16))
        const letto = colori[nome]!
        const scarto = Math.max(...atteso.map((c, i) => Math.abs(c - letto[i]!)))
        expect(scarto, `${nome}: ${letto} contro ${atteso}`).toBeLessThanOrEqual(3)
      }
    })
  })
}

test('ruotando lo schermo la scena si ridisegna alla nuova misura', async ({ page }) => {
  await apriTiro(page, { seed: 42 })
  await expect.poll(() => densitaScena(page)).toEqual([2, 2, 360])
  await page.setViewportSize({ width: 640, height: 360 })
  await expect.poll(() => densitaScena(page)).toEqual([2, 2, 640])
})
