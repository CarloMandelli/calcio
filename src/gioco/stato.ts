import { mescola } from '../comune/casuale'
import type { Comando, Esito, Modalita, Uscita } from '../comune/tipi'
import { creaScenario, type Scenario } from '../simulazione/scenario'
import { siAnnulla } from './potenza'

/** Tiri di una serie (D01). */
export const TIRI_PER_SERIE = 5

/** Si sceglie la modalità: non c'è ancora nessun tiro. */
export type StatoScelta = {
  fase: 'scelta'
  seedSerie: number
  /** Come in `StatoPartita`, del prossimo tiro. */
  indice: number
}

export type StatoPartita = {
  fase: 'mira' | 'carica' | 'volo' | 'esito' | 'fine'
  modalita: Modalita
  seedSerie: number
  /**
   * Quanti tiri sono stati preparati prima di questo, serie precedenti comprese: con il seed della serie dà il seed
   * del tiro.
   */
  indice: number
  /** Numero del tiro nella serie, da 1. */
  tiro: number
  gol: number
  esito: Esito | null
  /** Dov'è finito il pallone, solo con esito "Fuori": lo decide la simulazione. */
  uscita: Uscita | null
  comando: Comando
  /** Il tiro preparato. */
  scenario: Scenario
}

export type StatoGioco = StatoScelta | StatoPartita

export type Fase = StatoGioco['fase']

export type EventoGioco =
  /** Modalità toccata nella scelta. */
  | { tipo: 'scegli'; modalita: Modalita }
  /** Scelta del punto di impatto, già riportato entro la zona valida. */
  | { tipo: 'punto'; u: number; v: number }
  /** "Tira" premuto. */
  | { tipo: 'premi' }
  /** La potenza raggiunta mentre "Tira" è premuto. */
  | { tipo: 'potenza'; potenza: number }
  /** "Tira" rilasciato, con il dito sul pulsante oppure no. */
  | { tipo: 'rilascia'; potenza: number; dentro: boolean }
  /** La pressione è finita senza un rilascio. */
  | { tipo: 'interrompi' }
  /** Il tiro è finito. */
  | { tipo: 'concludi'; esito: Esito; uscita: Uscita | null }
  /** L'esito è stato mostrato abbastanza: tocca al tiro successivo o, dopo l'ultimo, alla fine della serie. */
  | { tipo: 'prosegui' }
  /** "Rigioca" toccato. */
  | { tipo: 'rigioca' }
  /** "Cambia modalità" toccato. */
  | { tipo: 'cambia-modalita' }

export function statoIniziale(seedSerie: number): StatoScelta {
  return { fase: 'scelta', seedSerie, indice: 0 }
}

function tiroPronto(modalita: Modalita, seedSerie: number, indice: number, tiro: number, gol: number): StatoPartita {
  return {
    fase: 'mira',
    modalita,
    seedSerie,
    indice,
    tiro,
    gol,
    esito: null,
    uscita: null,
    comando: { u: 0, v: 0, potenza: 0 },
    scenario: creaScenario(modalita, mescola(seedSerie, indice)),
  }
}

export function riduci(stato: StatoGioco, evento: EventoGioco): StatoGioco {
  if (stato.fase === 'scelta') {
    return evento.tipo === 'scegli' ? tiroPronto(evento.modalita, stato.seedSerie, stato.indice, 1, 0) : stato
  }
  switch (evento.tipo) {
    case 'scegli':
      return stato
    case 'punto':
      if (stato.fase !== 'mira') return stato
      return { ...stato, comando: { ...stato.comando, u: evento.u, v: evento.v } }
    case 'premi':
      return stato.fase === 'mira' ? conPotenza(stato, 'carica', 0) : stato
    case 'potenza':
      return stato.fase === 'carica' ? conPotenza(stato, 'carica', evento.potenza) : stato
    case 'rilascia':
      if (stato.fase !== 'carica') return stato
      return evento.dentro && !siAnnulla(evento.potenza)
        ? conPotenza(stato, 'volo', evento.potenza)
        : conPotenza(stato, 'mira', 0)
    case 'interrompi':
      return stato.fase === 'carica' ? conPotenza(stato, 'mira', 0) : stato
    case 'concludi':
      if (stato.fase !== 'volo') return stato
      return {
        ...stato,
        fase: 'esito',
        esito: evento.esito,
        uscita: evento.uscita,
        gol: stato.gol + (evento.esito === 'Gol' ? 1 : 0),
      }
    case 'prosegui':
      if (stato.fase !== 'esito') return stato
      return stato.tiro < TIRI_PER_SERIE
        ? tiroPronto(stato.modalita, stato.seedSerie, stato.indice + 1, stato.tiro + 1, stato.gol)
        : { ...stato, fase: 'fine', esito: null, uscita: null, comando: { u: 0, v: 0, potenza: 0 } }
    case 'rigioca':
      return stato.fase === 'fine' ? tiroPronto(stato.modalita, stato.seedSerie, stato.indice + 1, 1, 0) : stato
    case 'cambia-modalita':
      return stato.fase === 'fine' ? { fase: 'scelta', seedSerie: stato.seedSerie, indice: stato.indice + 1 } : stato
  }
}

function conPotenza(stato: StatoPartita, fase: StatoPartita['fase'], potenza: number): StatoPartita {
  return { ...stato, fase, comando: { ...stato.comando, potenza } }
}
