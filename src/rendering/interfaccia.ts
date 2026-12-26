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
  rigaPotenza: HTMLElement
  potenza: HTMLElement
  tira: HTMLButtonElement
  scrittaTira: HTMLElement
  aiutoTira: HTMLElement
}

/** Stato dei gesti, che non fa parte della partita. */
export type Gesti = {
  ditoSulPallone: boolean
  /** Il pallone è stato toccato almeno una volta dal caricamento della pagina. */
  palloneToccato: boolean
  /** Durante la carica il dito è fuori da "Tira". */
  ditoFuori: boolean
  /** Un tiro è appena stato annullato. */
  annullato: boolean
}

/** Potenza da mostrare: le regole stanno in `gioco`, che il disegno non importa. */
export type PotenzaMostrata = {
  /** 0-100, intera. */
  percentuale: number
  /** Rilasciando ora il tiro si annulla. */
  annulla: boolean
}

/** `impattoMassimo`: limite della zona valida in frazioni del raggio; arriva dalla fisica, che il disegno non importa. */
export function mostraSchermataTiro(radice: HTMLElement, modalita: Modalita, impattoMassimo: number): SchermataTiro {
  const testi = TESTI[modalita]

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

  const rigaPotenza = crea('p', '')
  rigaPotenza.id = 'riga-potenza'

  const potenza = document.createElement('div')
  potenza.id = 'potenza'
  potenza.setAttribute('role', 'meter')
  potenza.setAttribute('aria-label', 'Potenza')
  potenza.setAttribute('aria-valuemin', '0')
  potenza.setAttribute('aria-valuemax', '100')
  potenza.innerHTML = '<div class="riempimento"></div><div class="tacca-annullo"></div><div class="tacca-meta"></div>'

  // Gli angoli arrotondati stanno sul contenuto: sul pulsante non sarebbero sensibili al tocco.
  const tira = document.createElement('button')
  tira.id = 'tira'
  tira.type = 'button'
  tira.setAttribute('aria-label', 'Tira')
  tira.innerHTML = '<span class="faccia"><span class="scritta"></span><span class="aiuto"></span></span>'
  const scrittaTira = tira.querySelector<HTMLElement>('.scritta')!
  const aiutoTira = tira.querySelector<HTMLElement>('.aiuto')!

  const colonnaTira = document.createElement('div')
  colonnaTira.id = 'colonna-tira'
  colonnaTira.append(rigaPotenza, potenza, tira)
  pannello.append(colonnaPallone, colonnaTira)

  const copia = document.createElement('div')
  copia.id = 'copia-pallone'
  copia.setAttribute('aria-hidden', 'true')
  copia.innerHTML = `<div>${disegnoPallone(impattoMassimo)}<div class="segno"></div></div>`

  gioco.append(titolo, barra, scena, pannello, copia)
  radice.replaceChildren(gioco)
  return { gioco, scena, effetto, pallone, copia, rigaPotenza, potenza, tira, scrittaTira, aiutoTira }
}

export function aggiornaSchermataTiro(
  schermata: SchermataTiro,
  stato: StatoGioco,
  gesti: Gesti,
  potenza: PotenzaMostrata,
): void {
  const { gioco, effetto, pallone, copia } = schermata
  const { u, v } = stato.comando
  esponiStato(gioco, stato, potenza.percentuale)
  // Lette da segno e mirino, nel pallone e nella copia
  gioco.style.setProperty('--u', String(u))
  gioco.style.setProperty('--v', String(v))

  // Dalla carica in poi conta il punto usato, anche se è rimasto quello iniziale
  const invito = stato.fase === 'mira' && !gesti.palloneToccato
  const riga = invito ? 'Tocca il pallone' : descriviEffetto(u, v)
  effetto.textContent = riga
  pallone.setAttribute('aria-label', `Pallone da colpire. ${riga}`)
  copia.hidden = !gesti.ditoSulPallone

  aggiornaPotenza(schermata, stato, potenza)
  aggiornaTira(schermata, stato, gesti)
}

function aggiornaPotenza(schermata: SchermataTiro, stato: StatoGioco, { percentuale, annulla }: PotenzaMostrata): void {
  const { rigaPotenza, potenza } = schermata
  rigaPotenza.textContent =
    stato.fase === 'mira' ? 'Potenza' : annulla ? `${percentuale}%: annulla` : `Potenza ${percentuale}%`
  potenza.setAttribute('aria-valuenow', String(percentuale))
  potenza.classList.toggle('annulla', annulla)
  potenza.style.setProperty('--potenza', String(stato.comando.potenza))
}

function aggiornaTira({ tira, scrittaTira, aiutoTira }: SchermataTiro, { fase }: StatoGioco, gesti: Gesti): void {
  const inCarica = fase === 'carica'
  const fuori = inCarica && gesti.ditoFuori
  tira.disabled = fase === 'volo' || fase === 'esito'
  tira.classList.toggle('in-carica', inCarica && !fuori)
  tira.classList.toggle('dito-fuori', fuori)
  scrittaTira.textContent = fuori ? 'Annulla' : 'Tira'
  if (fuori) aiutoTira.textContent = 'Rilascia per\nannullare'
  else if (inCarica) aiutoTira.textContent = 'Rilascia per tirare'
  else if (fase === 'mira') aiutoTira.textContent = gesti.annullato ? 'Tiro annullato' : 'Tieni premuto'
  else aiutoTira.textContent = ''
}

/** Attributi di sola lettura usati dai test (architettura §7). */
function esponiStato(gioco: HTMLElement, stato: StatoGioco, percentuale: number): void {
  gioco.dataset.fase = stato.fase
  gioco.dataset.modalita = stato.modalita
  gioco.dataset.seed = String(stato.seedSerie)
  gioco.dataset.tiro = String(stato.tiro)
  gioco.dataset.gol = String(stato.gol)
  gioco.dataset.esito = stato.esito ?? ''
  gioco.dataset.potenza = String(percentuale)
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
