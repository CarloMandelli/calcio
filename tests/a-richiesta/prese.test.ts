import { expect, it } from 'vitest'
import type { Modalita, Vec3 } from '../../src/comune/tipi'
import { portiereAl } from '../../src/avversari/portiere'
import { creaScenario } from '../../src/simulazione/scenario'
import { prevediArrivoTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { misuraMovimento, misuraUrti, tiroMostrato } from '../supporto/movimento'
import { PARTENZE } from '../supporto/punizioni'

/** 46.200 tiri per modalità. */
const CASI: { modalita: Modalita; partenze: (Vec3 | undefined)[]; seed: number }[] = [
  { modalita: 'rigori', partenze: [undefined], seed: 60 },
  { modalita: 'punizioni', partenze: PARTENZE.map(({ partenza }) => partenza), seed: 20 },
]

/** Il movimento del corpo, più lento da misurare, si controlla su un tiro ogni tanti. */
const UNO_OGNI = 11

const quota = (parte: number, tutto: number) => `${((100 * parte) / tutto).toFixed(1)}%`
const suMille = (parte: number, tutto: number) => `${((1000 * parte) / tutto).toFixed(2)} su 1.000`

// Fuori da `npm test`: si lancia con `npm run test:prese` e il risultato si riporta nella card (S16.9, S16.13). Si rifà se
// cambiano i limiti della presa, il movimento del portiere dopo lo stacco, il portiere simulato o il lancio.
it.each(CASI)('S16.9 S16.13 $modalita: quota di prese ed eccezioni sulla griglia di S8', ({ modalita, partenze, seed: quanti }) => {
  const conto = { tiri: 0, parate: 0, lentiOCentrali: 0, prese: 0, preseLentiOCentrali: 0, raccolte: 0, fermati: 0, anticipate: 0, prima: 0, dopoGol: 0, dopoAltri: 0 }
  const massimi = { dentroPresa: -Infinity, dentroDopo: -Infinity, scritta: 0, esitoTerra: 0, staccoTerra: 0, inPiedi: 0, corpo: 0, estremiSubito: 0, estremiPoi: 0, mani: 0 }
  for (const comando of comandiGriglia())
    for (const partenza of partenze) {
      const arrivoPrevisto = prevediArrivoTiro(creaScenario(modalita, 0, partenza), comando)
      for (let seed = 0; seed < quanti; seed++) {
        const tiro = tiroMostrato(creaScenario(modalita, seed, partenza), comando, { arrivoPrevisto })
        const { svolto: { finale, contatti, piano }, portiere: { presa, esito } } = tiro
        const urti = misuraUrti(tiro)
        const misure = conto.tiri++ % UNO_OGNI === 0 ? misuraMovimento(tiro) : null
        if (misure) for (const nome of ['esitoTerra', 'staccoTerra', 'inPiedi', 'corpo', 'estremiSubito', 'estremiPoi', 'mani'] as const) massimi[nome] = Math.max(massimi[nome], misure[nome])
        if (finale.esito === 'Parata') {
          conto.parate++
          // Riscritto qui: al primo tocco fino a 15 m/s, o fino a 22 entro 1 m dal centro del corpo
          const tocco = contatti.find(({ tipo }) => tipo === 'portiere')!
          const { x, y, z } = tocco.prima.velocita
          const velocita = Math.hypot(x, y, z)
          const lato = Math.abs(tocco.dopo.posizione.x - portiereAl(piano!, tocco.tempo).centro.x)
          const adatto = velocita <= 15 || (velocita <= 22 && lato <= 1)
          if (adatto) conto.lentiOCentrali++
          if (adatto && presa) conto.preseLentiOCentrali++
        }
        if (presa) {
          conto.prese++
          if (presa.raccoglie) conto.raccolte++
          if (presa.fermato) conto.fermati++
          if (esito < finale.tempo - 1e-9) conto.anticipate++
          massimi.dentroPresa = Math.max(massimi.dentroPresa, urti.presa)
          massimi.scritta = Math.max(massimi.scritta, esito - presa.tempo)
          continue
        }
        if (urti.prima > 0.02 || urti.rimbalzaNelVuoto) conto.prima++
        if (urti.dopo > 0.02) conto[finale.esito === 'Gol' ? 'dopoGol' : 'dopoAltri']++
        massimi.dentroDopo = Math.max(massimi.dentroDopo, urti.dopo)
      }
    }
  const { tiri, parate, lentiOCentrali, prese } = conto
  console.log(
    `S16.13 ${modalita}, ${tiri} tiri: prese ${quota(conto.preseLentiOCentrali, lentiOCentrali)} delle parate su tiri lenti o centrali, ${quota(prese, parate)} di tutte; ${conto.raccolte} da terra, ${conto.fermati} palloni fermati, scritta anticipata in ${conto.anticipate} su ${prese}\n` +
      `S16.9 ${modalita}: eccezioni prima dell'esito ${suMille(conto.prima, tiri)}, dopo un gol ${suMille(conto.dopoGol, tiri)}, dopo altri esiti ${conto.dopoAltri}\n` +
      `S16 ${modalita}, massimi: ${Object.entries(massimi).map(([nome, m]) => `${nome} ${m.toFixed(3)}`).join(', ')}`,
  )
  expect(conto.preseLentiOCentrali / lentiOCentrali).toBeGreaterThanOrEqual(0.5)
  expect(conto.prima / tiri).toBeLessThanOrEqual(0.001)
  expect(conto.dopoGol / tiri).toBeLessThanOrEqual(0.001)
  expect(conto.dopoAltri).toBe(0)
  expect(massimi.dentroDopo).toBeLessThanOrEqual(0.1)
  expect(massimi.dentroPresa).toBeLessThanOrEqual(0.02)
  expect(massimi.scritta).toBeCloseTo(0.35, 2)
  expect(massimi.staccoTerra).toBeLessThanOrEqual(0.8)
  expect(massimi.esitoTerra).toBeLessThanOrEqual(1.25)
  expect(massimi.inPiedi).toBeLessThanOrEqual(1.9)
  expect(massimi.corpo).toBeLessThanOrEqual(0.15)
  expect(massimi.estremiPoi).toBeLessThanOrEqual(0.15)
  expect(massimi.estremiSubito).toBeLessThanOrEqual(0.2)
  expect(massimi.mani).toBeLessThanOrEqual(0.25)
}, 600_000)
