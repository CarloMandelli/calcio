import type { ModalitaGiocabile } from '../comune/tipi'
import type { StatoGioco } from '../gioco/stato'
import { descriviEffetto } from './effetto'
import { contenutoEsito } from './esito'
import { disegnoPallone } from './pallone'

const TESTI: Record<ModalitaGiocabile, { titolo: string; barra: string; scena: string }> = {
  rigori: { titolo: 'Rigori', barra: 'Rigore', scena: 'Porta con portiere' },
}

/** Tra un tiro e il successivo, in ms. */
const DURATA_DISSOLVENZA = 200

export type SchermataTiro = {
  gioco: HTMLElement
  titolo: HTMLElement
  /** "Ruota il telefono": copre la schermata in orizzontale. */
  velo: HTMLElement
  scena: HTMLCanvasElement
  /** Ultima immagine del tiro precedente, visibile solo mentre svanisce. */
  scenaPrecedente: HTMLCanvasElement
  esito: HTMLElement
  effetto: HTMLElement
  pallone: HTMLElement
  copia: HTMLElement
  rigaPotenza: HTMLElement
  potenza: HTMLElement
  /** Il rettangolo che "Tira" e "Riprova" occupano a turno. */
  azione: HTMLElement
  tira: HTMLButtonElement
  riprova: HTMLButtonElement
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
export function mostraSchermataTiro(radice: HTMLElement, modalita: ModalitaGiocabile, impattoMassimo: number): SchermataTiro {
  const testi = TESTI[modalita]

  const gioco = document.createElement('main')
  gioco.id = 'gioco'

  const titolo = crea('h1', testi.titolo)
  titolo.className = 'solo-lettori'
  titolo.tabIndex = -1

  const barra = document.createElement('div')
  barra.id = 'barra'
  barra.append(crea('p', testi.barra))

  const scena = document.createElement('canvas')
  scena.id = 'scena'
  scena.setAttribute('role', 'img')
  scena.setAttribute('aria-label', testi.scena)

  const scenaPrecedente = document.createElement('canvas')
  scenaPrecedente.id = 'scena-precedente'
  scenaPrecedente.setAttribute('aria-hidden', 'true')

  // Sempre nel DOM: le tecnologie assistive annunciano solo i cambi di un elemento che già conoscono.
  const esito = document.createElement('div')
  esito.id = 'esito'
  esito.setAttribute('role', 'status')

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

  const riprova = document.createElement('button')
  riprova.id = 'riprova'
  riprova.type = 'button'
  riprova.hidden = true
  riprova.innerHTML = '<span class="faccia">Riprova</span>'

  const azione = document.createElement('div')
  azione.id = 'azione'
  azione.append(tira, riprova)

  const colonnaTira = document.createElement('div')
  colonnaTira.id = 'colonna-tira'
  colonnaTira.append(rigaPotenza, potenza, azione)
  pannello.append(colonnaPallone, colonnaTira)

  const copia = document.createElement('div')
  copia.id = 'copia-pallone'
  copia.setAttribute('aria-hidden', 'true')
  copia.innerHTML = `<div>${disegnoPallone(impattoMassimo)}<div class="segno"></div></div>`

  gioco.append(titolo, barra, scena, scenaPrecedente, esito, pannello, copia)
  const velo = creaVeloRotazione()
  radice.replaceChildren(gioco, velo)
  return {
    gioco,
    titolo,
    velo,
    scena,
    scenaPrecedente,
    esito,
    effetto,
    pallone,
    copia,
    rigaPotenza,
    potenza,
    azione,
    tira,
    riprova,
    scrittaTira,
    aiutoTira,
  }
}

function creaVeloRotazione(): HTMLElement {
  const velo = document.createElement('div')
  velo.id = 'ruota-telefono'
  velo.hidden = true
  velo.innerHTML = `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect class="telefono" x="6" y="8" width="26" height="46" rx="5" />
      <path class="telefono" d="M16 47h6" />
      <path class="freccia" d="M39 12c10 2 16 10 16 23" />
      <path class="punta" d="M47 34h16l-8 11z" />
    </svg>`
  const titolo = crea('h1', 'Ruota il telefono')
  titolo.tabIndex = -1
  velo.append(titolo, crea('p', "Si gioca in verticale. La partita resta com'è."))
  return velo
}

/** Sotto il velo i comandi non rispondono nemmeno a tastiera e tecnologie assistive. */
export function mostraVelo({ gioco, velo }: SchermataTiro, visibile: boolean): void {
  gioco.inert = visibile
  velo.hidden = !visibile
}

/** Al cambio di schermata il focus va al titolo di quella visibile (design §9). */
export function portaFocusAlTitolo({ titolo, velo }: SchermataTiro): void {
  const visibile = velo.hidden ? titolo : velo.querySelector('h1')
  visibile?.focus({ preventScroll: true })
}

export function aggiornaSchermataTiro(
  schermata: SchermataTiro,
  stato: StatoGioco,
  gesti: Gesti,
  potenza: PotenzaMostrata,
): void {
  const { gioco, effetto, pallone, copia, esito, riprova } = schermata
  const { u, v } = stato.comando
  // Solo quando cambia: riscriverlo ripeterebbe annuncio e dissolvenza
  if (gioco.dataset.esito !== (stato.esito ?? '')) esito.innerHTML = contenutoEsito(stato.esito, stato.uscita)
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
  riprova.hidden = stato.fase !== 'esito'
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

/** Da chiamare prima di disegnare il nuovo tiro: la scena attuale svanisce sopra di esso (design §4). */
export function dissolviScena({ scena, scenaPrecedente }: SchermataTiro): void {
  scenaPrecedente.width = scena.width
  scenaPrecedente.height = scena.height
  scenaPrecedente.getContext('2d')?.drawImage(scena, 0, 0)
  scenaPrecedente.animate([{ opacity: 1 }, { opacity: 0 }], DURATA_DISSOLVENZA)
}

/** Attributi di sola lettura usati dai test (architettura §7). */
function esponiStato(gioco: HTMLElement, stato: StatoGioco, percentuale: number): void {
  gioco.dataset.fase = stato.fase
  gioco.dataset.modalita = stato.modalita
  gioco.dataset.seed = String(stato.seedSerie)
  gioco.dataset.tiro = String(stato.tiro)
  gioco.dataset.gol = String(stato.gol)
  gioco.dataset.esito = stato.esito ?? ''
  gioco.dataset.uscita = stato.uscita ?? ''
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
