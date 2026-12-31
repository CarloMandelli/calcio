import { expect, it } from 'vitest'
import { creaCasuale, mescola } from '../../src/comune/casuale'
import type { Comando, Modalita, Vec3 } from '../../src/comune/tipi'
import { portiereAl } from '../../src/avversari/portiere'
import { potenzaDopo } from '../../src/gioco/potenza'
import { creaScenario } from '../../src/simulazione/scenario'
import { prevediArrivoTiro } from '../../src/simulazione/tiro'
import { puntoValido } from '../../src/fisica/lancio'
import { comandiGriglia } from '../supporto/griglia'
import { dentroIlCorpo, misuraMovimento, misuraUrti, tiroMostrato, type TiroMostrato } from '../supporto/movimento'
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

const CAMPIONE = 400_000

/** Un tiro come lo farebbe un giocatore: punto a due decimali nel cerchio valido, pressione di 200-1199 ms interi. */
function comandoComeNelGioco(casuale: () => number): Comando {
  const raggio = 0.8 * Math.sqrt(casuale())
  const angolo = 2 * Math.PI * casuale()
  const aDueDecimali = (n: number) => Math.round(100 * n) / 100
  const punto = puntoValido(aDueDecimali(raggio * Math.cos(angolo)), aDueDecimali(raggio * Math.sin(angolo)))
  return { ...punto, potenza: potenzaDopo(200 + Math.floor(1000 * casuale())) }
}

// D61: dopo l'esito, senza presa, il pallone visibile entra nel corpo solo di rado
it.each(['rigori', 'punizioni'] as const)('S16.9 %s: compenetrazioni dopo l\'esito su 400.000 tiri come nel gioco', (modalita) => {
  const casuale = creaCasuale(mescola(59, modalita === 'rigori' ? 0 : 1))
  const conto = { gol: 0, altri: 0, oltre10: 0, aLungo: 0 }
  const massimi = { gol: 0, altri: 0, aLungo: 0, presa: -Infinity }
  for (let seed = 0; seed < CAMPIONE; seed++) {
    const tiro = tiroMostrato(creaScenario(modalita as 'punizioni', mescola(seed, 0)), comandoComeNelGioco(casuale))
    const { portiere: { presa }, svolto: { finale } } = tiro
    const urti = misuraUrti(tiro)
    if (presa) {
      massimi.presa = Math.max(massimi.presa, urti.presa)
      continue
    }
    // Ogni 1/60 s basta a trovare i casi; quelli vicini al limite si rimisurano ogni 1/240
    if (urti.dopo <= 0.015) continue
    const { massimo, durata } = compenetrazione(tiro)
    if (massimo <= 0.02) continue
    const quale = finale.esito === 'Gol' ? 'gol' : 'altri'
    conto[quale]++
    massimi[quale] = Math.max(massimi[quale], massimo)
    if (massimo > 0.1) conto.oltre10++
    if (quale === 'altri' && durata > 0.3) {
      conto.aLungo++
      massimi.aLungo = Math.max(massimi.aLungo, massimo)
    }
  }
  console.log(
    `S16.9 ${modalita}, ${CAMPIONE} tiri come nel gioco: oltre 2 cm ${conto.gol} gol e ${conto.altri} altri; oltre 10 cm ${conto.oltre10}; oltre 0,30 s ${conto.aLungo}\n` +
      `massimi: ${Object.entries(massimi).map(([nome, m]) => `${nome} ${m.toFixed(3)}`).join(', ')}`,
  )
  expect(conto.gol / CAMPIONE).toBeLessThanOrEqual(1 / 1000)
  expect(conto.altri / CAMPIONE).toBeLessThanOrEqual(1 / 10_000)
  expect(conto.oltre10 / CAMPIONE).toBeLessThanOrEqual(1 / 5000)
  expect(Math.max(massimi.gol, massimi.altri)).toBeLessThanOrEqual(0.3)
  expect(conto.aLungo / CAMPIONE).toBeLessThanOrEqual(1 / 50_000)
  expect(massimi.aLungo).toBeLessThanOrEqual(0.1)
  expect(massimi.presa).toBeLessThanOrEqual(0.02)
}, 1_800_000)

/** Di quanto e per quanti secondi, oltre 2 cm, il pallone visibile entra nel corpo dopo l'esito. */
function compenetrazione({ svolto: { finale }, portiere, pallone, visibile }: TiroMostrato): { massimo: number; durata: number } {
  let massimo = 0
  let passi = 0
  for (let i = 0; i <= 480; i++) {
    const t = finale.tempo + i / 240
    if (!visibile(t)) continue
    const dentro = dentroIlCorpo(portiere.portiere(t), pallone(t))
    massimo = Math.max(massimo, dentro)
    if (dentro > 0.02) passi++
  }
  return { massimo, durata: passi / 240 }
}
