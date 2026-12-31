import { expect, it } from 'vitest'
import { contaSovrapposizioni } from '../supporto/tocco'

// Fuori da `npm test`, che ne prova un decimo: si lancia con `npm run test:tocco` e il risultato si riporta nella card
// (S17.7, D64). Si rifà se cambiano le figure, il tuffo, il salto della barriera o il lancio.
it.each(['rigori', 'punizioni'] as const)('S17.7 %s, 40.000 tiri come nel gioco: un pallone che passa accanto a portiere e barriera si sovrappone alla figura di rado', (modalita) => {
  const TIRI = 40_000
  const { portiere, barriera, insieme, tutte } = contaSovrapposizioni(modalita, TIRI)
  for (const [chi, conto] of Object.entries({ portiere, barriera, insieme, tutte }).filter(([, { vicini }]) => vicini > 0))
    console.log(`S17.7 ${modalita}, ${chi}: ${conto.vicini} passano vicino, ${conto.sopra} si sovrappongono (${((100 * conto.sopra) / TIRI).toFixed(2)}%), ${conto.oltre5} oltre 5 cm, massimo ${conto.massimo.toFixed(3)} m`)
  expect(portiere.vicini).toBeGreaterThan(TIRI / 20)
  if (modalita === 'punizioni') expect(barriera.vicini).toBeGreaterThan(TIRI / 20)
  expect(insieme.sopra / TIRI, `${insieme.sopra} tiri`).toBeLessThanOrEqual(2 / 100)
  expect(insieme.oltre5 / TIRI, `${insieme.oltre5} tiri`).toBeLessThanOrEqual(5 / 1000)
  // Anche quelle poco prima di un tocco
  expect(tutte.sopra / TIRI, `${tutte.sopra} tiri`).toBeLessThanOrEqual(3 / 100)
  expect(tutte.oltre5 / TIRI, `${tutte.oltre5} tiri`).toBeLessThanOrEqual(5 / 1000)
  expect(tutte.massimo).toBeLessThanOrEqual(0.1)
}, 300_000)
