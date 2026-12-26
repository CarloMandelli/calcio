import type { Modalita } from '../comune/tipi'
import type { StatoGioco } from '../gioco/stato'

const TESTI: Record<Modalita, { titolo: string; barra: string; scena: string }> = {
  rigori: { titolo: 'Rigori', barra: 'Rigore', scena: 'Porta con portiere' },
}

export type SchermataTiro = { gioco: HTMLElement; scena: HTMLCanvasElement }

export function mostraSchermataTiro(radice: HTMLElement, stato: StatoGioco): SchermataTiro {
  const testi = TESTI[stato.modalita]

  const gioco = document.createElement('main')
  gioco.id = 'gioco'

  const titolo = crea('h1', testi.titolo)
  titolo.className = 'solo-lettori'

  const barra = document.createElement('div')
  barra.id = 'barra'
  barra.append(crea('p', testi.barra))

  const scena = document.createElement('canvas')
  scena.id = 'scena'
  scena.setAttribute('role', 'img')
  scena.setAttribute('aria-label', testi.scena)

  const pannello = document.createElement('div')
  pannello.id = 'pannello'

  gioco.append(titolo, barra, scena, pannello)
  esponiStato(gioco, stato)
  radice.replaceChildren(gioco)
  return { gioco, scena }
}

/** Attributi di sola lettura usati dai test (architettura §7). */
export function esponiStato(gioco: HTMLElement, stato: StatoGioco): void {
  gioco.dataset.fase = stato.fase
  gioco.dataset.modalita = stato.modalita
  gioco.dataset.seed = String(stato.seedSerie)
  gioco.dataset.tiro = String(stato.tiro)
  gioco.dataset.gol = String(stato.gol)
  gioco.dataset.esito = stato.esito ?? ''
  gioco.dataset.potenza = String(Math.round(stato.comando.potenza * 100))
  gioco.dataset.u = String(stato.comando.u)
  gioco.dataset.v = String(stato.comando.v)
}

export function mostraInvitoTelefono(radice: HTMLElement): void {
  const invito = document.createElement('main')
  invito.id = 'invito-telefono'
  invito.append(
    crea('h1', 'Apri il gioco dal telefono'),
    crea('p', 'Questo gioco funziona solo su smartphone.'),
  )
  radice.replaceChildren(invito)
}

function crea(etichetta: 'h1' | 'p', testo: string): HTMLElement {
  const elemento = document.createElement(etichetta)
  elemento.textContent = testo
  return elemento
}
