import { describe, expect, it } from 'vitest'
import { mescola } from '../../src/comune/casuale'
import type { Esito, Modalita } from '../../src/comune/tipi'
import { riduci, TIRI_PER_SERIE, type EventoGioco, type StatoPartita } from '../../src/gioco/stato'
import { creaScenario } from '../../src/simulazione/scenario'
import { applica, primoTiro } from '../supporto/stato'

const calcia = (stato: StatoPartita, esito: Esito) =>
  applica(
    stato,
    { tipo: 'punto', u: 0.3, v: -0.4 },
    { tipo: 'premi' },
    { tipo: 'rilascia', potenza: 0.6, dentro: true },
    { tipo: 'concludi', esito, uscita: esito === 'Fuori' ? 'sopra' : null },
  )

describe('S7 serie e punteggio', () => {
  it.each<[Esito, number]>([['Gol', 1], ['Parata', 0], ['Palo', 0], ['Barriera', 0], ['Fuori', 0]])(
    'S7.4 "%s" vale %i, insieme all\'esito e una volta sola',
    (esito, punti) => {
      const stato = calcia(primoTiro(42), esito)
      expect(stato).toMatchObject({ fase: 'esito', tiro: 1, gol: punti })
      expect(riduci(stato, { tipo: 'concludi', esito: 'Gol', uscita: null })).toBe(stato)
      expect(riduci(stato, { tipo: 'prosegui' })).toMatchObject({ fase: 'mira', tiro: 2, gol: punti })
    },
  )

  it.each<[Esito[], number]>([
    [['Parata', 'Fuori', 'Palo', 'Barriera', 'Parata'], 0],
    [['Gol', 'Fuori', 'Gol', 'Parata', 'Gol'], 3],
    [['Gol', 'Gol', 'Gol', 'Gol', 'Gol'], 5],
  ])('S7.4 S7.7 %j: cinque tiri, poi la fine con %i gol', (esiti, gol) => {
    expect(TIRI_PER_SERIE).toBe(5)
    let stato = primoTiro(42)
    for (const [indice, esito] of esiti.entries()) {
      expect(stato).toMatchObject({ fase: 'mira', tiro: indice + 1, indice })
      stato = applica(calcia(stato, esito), { tipo: 'prosegui' })
    }
    expect(stato).toMatchObject({
      fase: 'fine', tiro: 5, gol, esito: null, uscita: null, comando: { u: 0, v: 0, potenza: 0 },
    })
    // Un secondo "prosegui" non fa ripartire la serie
    expect(riduci(stato, { tipo: 'prosegui' })).toBe(stato)
  })

  it.each<Modalita>(['rigori', 'punizioni'])('S7.7 "Rigioca" ricomincia la stessa modalità da zero, con tiri nuovi: %s', (modalita) => {
    let stato = primoTiro(42, modalita)
    for (let i = 0; i < 5; i++) stato = applica(calcia(stato, 'Gol'), { tipo: 'prosegui' })
    const nuova = riduci(stato, { tipo: 'rigioca' })
    expect(nuova).toEqual({ ...primoTiro(42, modalita), indice: 5, scenario: creaScenario(modalita, mescola(42, 5)) })
    expect(nuova).toMatchObject({ modalita, gol: 0 })
    // Un secondo tocco non salta un tiro
    expect(riduci(nuova, { tipo: 'rigioca' })).toBe(nuova)
  })

  it('S7.7 "Cambia modalità" torna alla scelta; la serie nuova usa seed nuovi, poi un secondo tocco non fa nulla', () => {
    let stato = primoTiro(42)
    for (let i = 0; i < 5; i++) stato = applica(calcia(stato, 'Gol'), { tipo: 'prosegui' })
    const scelta = riduci(stato, { tipo: 'cambia-modalita' })
    expect(scelta).toEqual({ fase: 'scelta', seedSerie: 42, indice: 5 })
    expect(riduci(scelta, { tipo: 'cambia-modalita' })).toBe(scelta)
    const nuova = riduci(scelta, { tipo: 'scegli', modalita: 'punizioni' })
    expect(nuova).toEqual({ ...primoTiro(42, 'punizioni'), indice: 5, scenario: creaScenario('punizioni', mescola(42, 5)) })
    expect(riduci(nuova, { tipo: 'scegli', modalita: 'rigori' })).toBe(nuova)
  })

  it('S7.5 un tiro annullato non cambia numero, gol né tiro preparato', () => {
    const stato = applica(calcia(primoTiro(42), 'Gol'), { tipo: 'prosegui' })
    for (const fine of [
      { tipo: 'rilascia', potenza: 0.05, dentro: true },
      { tipo: 'rilascia', potenza: 0.9, dentro: false },
      { tipo: 'interrompi' },
    ] satisfies EventoGioco[]) {
      expect(applica(stato, { tipo: 'premi' }, fine)).toEqual(stato)
    }
  })
})
