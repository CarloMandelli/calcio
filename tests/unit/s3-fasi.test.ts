import { describe, expect, it } from 'vitest'
import { mescola } from '../../src/comune/casuale'
import { riduci, statoIniziale, TIRI_PER_SERIE, type EventoGioco, type Fase, type StatoGioco, type StatoPartita } from '../../src/gioco/stato'
import { creaScenario } from '../../src/simulazione/scenario'
import { applica, primoTiro } from '../supporto/stato'

const mira = applica(primoTiro(42), { tipo: 'punto', u: 0.3, v: -0.4 })
const inFase = (fase: StatoPartita['fase'], potenza = 0): StatoPartita => ({ ...mira, fase, comando: { ...mira.comando, potenza } })

const EVENTI: EventoGioco[] = [
  { tipo: 'punto', u: -0.5, v: 0.1 },
  { tipo: 'premi' },
  { tipo: 'potenza', potenza: 0.9 },
  { tipo: 'rilascia', potenza: 0.9, dentro: true },
  { tipo: 'rilascia', potenza: 0.9, dentro: false },
  { tipo: 'interrompi' },
  { tipo: 'concludi', esito: 'Gol', uscita: null },
  { tipo: 'prosegui' },
  { tipo: 'rigioca' },
  { tipo: 'cambia-modalita' },
  { tipo: 'scegli', modalita: 'punizioni' },
]

describe('S3 fasi del tiro', () => {
  it('premendo "Tira" si passa alla carica, che segue la potenza', () => {
    const carica = riduci(mira, { tipo: 'premi' })
    expect(carica).toEqual(inFase('carica'))
    expect(riduci(carica, { tipo: 'potenza', potenza: 0.7 })).toEqual(inFase('carica', 0.7))
  })

  it('S3.2 al rilascio parte il tiro con la potenza del rilascio, non con l\'ultima mostrata', () => {
    expect(riduci(inFase('carica', 0.63), { tipo: 'rilascia', potenza: 0.64, dentro: true })).toEqual(inFase('volo', 0.64))
    expect(riduci(inFase('carica', 0.09), { tipo: 'rilascia', potenza: 0.1, dentro: true })).toEqual(inFase('volo', 0.1))
  })

  it.each<[string, EventoGioco]>([
    ['sotto il 10%', { tipo: 'rilascia', potenza: 0.0999, dentro: true }],
    ['con il dito fuori', { tipo: 'rilascia', potenza: 0.9, dentro: false }],
    ['per interruzione', { tipo: 'interrompi' }],
  ])('S3.3 S2.3 annullo %s: si torna a mirare lo stesso tiro con lo stesso punto', (_, evento) => {
    const annullato = applica(inFase('carica', 0.5), evento)
    expect(annullato).toEqual(mira)
    expect(annullato.scenario).toBe(mira.scenario)
    expect(applica(annullato, { tipo: 'punto', u: 0.1, v: 0.2 }).comando).toEqual({ u: 0.1, v: 0.2, potenza: 0 })
  })

  it('il tiro finisce con il suo esito e conserva punto, potenza e numero', () => {
    for (const fine of [{ esito: 'Parata', uscita: null }, { esito: 'Fuori', uscita: 'destra' }] as const) {
      expect(riduci(inFase('volo', 0.64), { tipo: 'concludi', ...fine })).toEqual({ ...inFase('esito', 0.64), ...fine })
    }
  })

  it('S2.3 S7.6 dopo l\'esito, o con "Rigioca", c\'è un rigore da capo con il seed successivo; un annullo non lo consuma', () => {
    let stato = mira
    for (let indice = 1; indice <= 12; indice++) {
      stato = applica(stato, { tipo: 'premi' }, { tipo: 'interrompi' })
      for (const evento of [
        { tipo: 'punto', u: 0.3, v: -0.4 },
        { tipo: 'premi' },
        { tipo: 'rilascia', potenza: 0.6, dentro: true },
        { tipo: 'concludi', esito: 'Fuori', uscita: 'sopra' },
        { tipo: 'prosegui' },
        ...(indice % TIRI_PER_SERIE === 0 ? [{ tipo: 'rigioca' } as const] : []),
      ] satisfies EventoGioco[]) {
        stato = applica(stato, evento)
      }
      expect(stato).toEqual({
        ...primoTiro(42),
        indice,
        tiro: (indice % TIRI_PER_SERIE) + 1,
        scenario: creaScenario('rigori', mescola(42, indice)),
      })
    }
  })

  it.each<[Fase, EventoGioco['tipo'][]]>([
    ['scelta', ['scegli']],
    ['mira', ['punto', 'premi']],
    ['carica', ['potenza', 'rilascia', 'interrompi']],
    ['volo', ['concludi']],
    ['esito', ['prosegui']],
    ['fine', ['rigioca', 'cambia-modalita']],
  ])('S3.4 in fase %s hanno effetto solo %j', (fase, ammessi) => {
    const stato: StatoGioco = fase === 'scelta' ? statoIniziale(42) : inFase(fase, 0.5)
    for (const evento of EVENTI) {
      const cambia = riduci(stato, evento) !== stato
      expect(cambia, JSON.stringify(evento)).toBe(ammessi.includes(evento.tipo))
    }
  })
})
