import type { Modalita } from '../../src/comune/tipi'
import { riduci, statoIniziale, type EventoGioco, type StatoPartita } from '../../src/gioco/stato'

/** Applica gli eventi a un tiro: nessuno deve riportare alla scelta. */
export function applica(stato: StatoPartita, ...eventi: EventoGioco[]): StatoPartita {
  return eventi.reduce((prima, evento) => {
    const dopo = riduci(prima, evento)
    if (dopo.fase === 'scelta') throw new Error(`"${evento.tipo}" riporta alla scelta`)
    return dopo
  }, stato)
}

/** Il primo tiro di una serie, appena scelta la modalità. */
export function primoTiro(seedSerie: number, modalita: Modalita = 'rigori'): StatoPartita {
  const stato = riduci(statoIniziale(seedSerie), { tipo: 'scegli', modalita })
  if (stato.fase === 'scelta') throw new Error('La scelta non prepara il tiro')
  return stato
}
