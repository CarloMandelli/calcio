import type { Modalita } from '../comune/tipi'
import type { StatoGioco } from '../gioco/stato'
import { descriviEffetto } from './effetto'
import { disegnoPallone } from './pallone'

const TESTI: Record<Modalita, { titolo: string; barra: string; scena: string }> = {
  rigori: { titolo: 'Rigori', barra: 'Rigore', scena: 'Porta con portiere' },
}

export type SchermataTiro = {
  gioco: HTMLElement
  scena: HTMLCanvasElement
  effetto: HTMLElement
  pallone: HTMLElement
  copia: HTMLElement
}

/** Stato del gesto sul pallone, che non fa parte della partita. */
export type Tocco = {
  inCorso: boolean
  /** Il pallone è stato toccato almeno una volta dal caricamento della pagina. */
  avvenuto: boolean
}

/** `impattoMassimo`: limite della zona valida in frazioni del raggio; arriva dalla fisica, che il disegno non importa. */
export function mostraSchermataTiro(radice: HTMLElement, stato: StatoGioco, impattoMassimo: number): SchermataTiro {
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

  const effetto = crea('p', '')
  effetto.id = 'effetto'

  const pallone = document.createElement('div')
  pallone.id = 'pallone'
  pallone.setAttribute('role', 'img')
  pallone.innerHTML = `
    <div class="sfera">
      ${disegnoPallone(impattoMassimo)}
      <div class="mirino-orizzontale"></div>
      <div class="mirino-verticale"></div>
    </div>
    <div id="segno" class="segno" aria-hidden="true"></div>`

  const colonnaPallone = document.createElement('div')
  colonnaPallone.id = 'colonna-pallone'
  colonnaPallone.append(effetto, pallone)
  pannello.append(colonnaPallone)

  const copia = document.createElement('div')
  copia.id = 'copia-pallone'
  copia.setAttribute('aria-hidden', 'true')
  copia.innerHTML = `<div>${disegnoPallone(impattoMassimo)}<div class="segno"></div></div>`

  gioco.append(titolo, barra, scena, pannello, copia)
  const schermata = { gioco, scena, effetto, pallone, copia }
  aggiornaSchermataTiro(schermata, stato, { inCorso: false, avvenuto: false })
  radice.replaceChildren(gioco)
  return schermata
}

export function aggiornaSchermataTiro(schermata: SchermataTiro, stato: StatoGioco, tocco: Tocco): void {
  const { gioco, effetto, pallone, copia } = schermata
  const { u, v } = stato.comando
  esponiStato(gioco, stato)
  // Lette da segno e mirino, nel pallone e nella copia
  gioco.style.setProperty('--u', String(u))
  gioco.style.setProperty('--v', String(v))

  const riga = tocco.avvenuto ? descriviEffetto(u, v) : 'Tocca il pallone'
  effetto.textContent = riga
  pallone.setAttribute('aria-label', `Pallone da colpire. ${riga}`)
  copia.hidden = !tocco.inCorso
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
