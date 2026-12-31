import type { Modalita, Schermata } from '../comune/tipi'
import { VERSIONE } from '../comune/versione'
import type { StatoGioco, StatoPartita } from '../gioco/stato'
import { descriviEffetto } from './effetto'
import { contenutoEsito } from './esito'
import { disegnoPallone, PANNELLI_E_CUCITURE } from './pallone'

const TESTI: Record<Modalita, { titolo: string; descrizione: string; scena: string }> = {
  punizioni: {
    titolo: 'Punizioni',
    descrizione: 'Da 18 a 25 metri, con barriera e portiere',
    scena: 'Porta con portiere e barriera',
  },
  rigori: { titolo: 'Rigori', descrizione: 'Dal dischetto, contro il portiere', scena: 'Porta con portiere' },
}

/** Porta con la rete e pallone, solo decorativi. */
const DISEGNO_SCELTA = `<svg id="disegno-scelta" viewBox="0 0 320 200" aria-hidden="true">
  <path class="rete" d="M40 60H280M40 88H280M40 116H280M40 144H280M70 32V172M100 32V172M130 32V172M160 32V172M190 32V172M220 32V172M250 32V172" />
  <path class="terra" d="M4 172H316" />
  <path class="porta" d="M40 174V32H280V174" />
  <svg x="132" y="136" width="56" height="56" viewBox="-104 -104 208 208">
    <circle class="pallone-fondo" r="100" />
    ${PANNELLI_E_CUCITURE}
    <circle class="contorno" r="100" />
  </svg>
</svg>`

/** Tra un tiro e il successivo, in ms. */
const DURATA_DISSOLVENZA = 200

/** Limiti decisi da fisica e gioco, che il disegno non importa. */
export type Limiti = {
  /** Limite della zona valida, in frazioni del raggio. */
  impattoMassimo: number
  tiriPerSerie: number
}

export type SchermataGioco = {
  gioco: HTMLElement
  /** Il titolo di ogni schermata: riceve il focus quando compare. */
  titoli: Record<Schermata, HTMLElement>
  scelte: Record<Modalita, HTMLButtonElement>
  tiriPerSerie: number
  numeroTiro: HTMLElement
  gol: HTMLElement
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
  tira: HTMLButtonElement
  scrittaTira: HTMLElement
  aiutoTira: HTMLElement
  risultato: HTMLElement
  modalitaGiocata: HTMLElement
  rigioca: HTMLButtonElement
  cambiaModalita: HTMLButtonElement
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

export function mostraSchermataGioco(radice: HTMLElement, { impattoMassimo, tiriPerSerie }: Limiti): SchermataGioco {
  const gioco = document.createElement('main')
  gioco.id = 'gioco'

  // Titolo e nome della scena dipendono dalla modalità: li scrive `aggiornaSchermataGioco`
  const titolo = crea('h1', '')
  titolo.className = 'solo-lettori'
  titolo.tabIndex = -1

  const barra = document.createElement('div')
  barra.id = 'barra'
  const numeroTiro = crea('p', '')
  const gol = crea('p', '')
  barra.append(numeroTiro, gol)

  const scena = document.createElement('canvas')
  scena.id = 'scena'
  scena.setAttribute('role', 'img')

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

  const azione = document.createElement('div')
  azione.id = 'azione'
  azione.append(tira)

  const colonnaTira = document.createElement('div')
  colonnaTira.id = 'colonna-tira'
  colonnaTira.append(rigaPotenza, potenza, azione)
  pannello.append(colonnaPallone, colonnaTira)

  const copia = document.createElement('div')
  copia.id = 'copia-pallone'
  copia.setAttribute('aria-hidden', 'true')
  copia.innerHTML = `<div>${disegnoPallone(impattoMassimo)}<div class="segno"></div></div>`

  const titoloFine = crea('h1', 'Serie finita')
  titoloFine.tabIndex = -1
  titoloFine.setAttribute('aria-describedby', 'risultato')
  const risultato = crea('p', '')
  risultato.id = 'risultato'

  const riepilogo = document.createElement('div')
  riepilogo.id = 'riepilogo'
  const modalitaGiocata = crea('p', '')
  riepilogo.append(titoloFine, risultato, modalitaGiocata)

  const rigioca = creaPulsante('rigioca', 'Rigioca')
  const cambiaModalita = creaPulsante('cambia-modalita', 'Cambia modalità')

  const fine = document.createElement('section')
  fine.id = 'fine'
  fine.append(riepilogo, rigioca, cambiaModalita)

  const { scelta, titoloScelta, scelte } = creaScelta()

  gioco.append(titolo, barra, scena, scenaPrecedente, esito, pannello, copia, scelta, fine)
  const velo = creaVeloRotazione()
  radice.replaceChildren(gioco, velo)
  return {
    gioco,
    titoli: { scelta: titoloScelta, tiro: titolo, fine: titoloFine },
    scelte,
    tiriPerSerie,
    numeroTiro,
    gol,
    velo,
    scena,
    scenaPrecedente,
    esito,
    effetto,
    pallone,
    copia,
    rigaPotenza,
    potenza,
    tira,
    scrittaTira,
    aiutoTira,
    risultato,
    modalitaGiocata,
    rigioca,
    cambiaModalita,
  }
}

function creaScelta(): { scelta: HTMLElement; titoloScelta: HTMLElement; scelte: SchermataGioco['scelte'] } {
  const titoloScelta = crea('h1', 'Punizioni e rigori')
  titoloScelta.tabIndex = -1
  const domanda = crea('p', 'Cosa vuoi calciare?')
  domanda.id = 'domanda'
  const scelte = { punizioni: creaPulsanteScelta('punizioni'), rigori: creaPulsanteScelta('rigori') }

  const versione = crea('p', `Versione ${VERSIONE}`)
  versione.id = 'versione'
  // I browser spostano sul comando più vicino, qui "Rigori", un tocco su un testo che non ascolta i clic
  versione.addEventListener('click', () => {})

  const scelta = document.createElement('section')
  scelta.id = 'scelta'
  scelta.innerHTML = DISEGNO_SCELTA
  scelta.prepend(titoloScelta)
  scelta.append(domanda, scelte.punizioni, scelte.rigori, versione)
  return { scelta, titoloScelta, scelte }
}

/** Il nome del pulsante è il titolo; la descrizione è a parte. */
function creaPulsanteScelta(modalita: Modalita): HTMLButtonElement {
  const { titolo, descrizione } = TESTI[modalita]
  const pulsante = creaPulsante(modalita, '')
  pulsante.setAttribute('aria-label', titolo)
  pulsante.setAttribute('aria-describedby', `descrizione-${modalita}`)
  pulsante.innerHTML = `<span class="titolo">${titolo}</span><span id="descrizione-${modalita}">${descrizione}</span>`
  // Safari su iPhone applica `:active` solo a chi ascolta i tocchi
  pulsante.addEventListener('touchstart', () => {}, { passive: true })
  return pulsante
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
export function mostraVelo({ gioco, velo }: SchermataGioco, visibile: boolean): void {
  gioco.inert = visibile
  velo.hidden = !visibile
}

/** Al cambio di schermata il focus va al titolo di quella aperta o, se c'è, del velo che la copre (design §9). */
export function portaFocusAlTitolo({ titoli, velo }: SchermataGioco, aperta: Schermata): void {
  const visibile = velo.hidden ? titoli[aperta] : velo.querySelector('h1')
  visibile?.focus({ preventScroll: true })
}

export function aggiornaSchermataGioco(
  schermata: SchermataGioco,
  stato: StatoGioco,
  gesti: Gesti,
  potenza: PotenzaMostrata,
  /** Se il portiere ha trattenuto il pallone, o lo tratterrà: conta solo con l'esito. */
  presa: boolean,
): void {
  const { gioco, titoli, tiriPerSerie, numeroTiro, gol, scena, risultato, modalitaGiocata, effetto, pallone, copia, esito } =
    schermata
  if (stato.fase === 'scelta') {
    esponiStato(gioco, stato, 0)
    return
  }
  const { u, v } = stato.comando
  if (gioco.dataset.modalita !== stato.modalita) {
    const testi = TESTI[stato.modalita]
    titoli.tiro.textContent = testi.titolo
    modalitaGiocata.textContent = testi.titolo
    scena.setAttribute('aria-label', testi.scena)
  }
  // Solo quando cambia: riscriverlo ripeterebbe annuncio e dissolvenza
  if (gioco.dataset.esito !== (stato.esito ?? '')) esito.innerHTML = contenutoEsito(stato.esito, stato.uscita, presa)
  esponiStato(gioco, stato, potenza.percentuale)
  numeroTiro.textContent = `Tiro ${stato.tiro} di ${tiriPerSerie}`
  gol.textContent = `Gol ${stato.gol}`
  risultato.textContent = `${stato.gol} su ${tiriPerSerie}`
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

function aggiornaPotenza(schermata: SchermataGioco, stato: StatoPartita, { percentuale, annulla }: PotenzaMostrata): void {
  const { rigaPotenza, potenza } = schermata
  rigaPotenza.textContent =
    stato.fase === 'mira' ? 'Potenza' : annulla ? `${percentuale}%: annulla` : `Potenza ${percentuale}%`
  potenza.setAttribute('aria-valuenow', String(percentuale))
  potenza.classList.toggle('annulla', annulla)
  potenza.style.setProperty('--potenza', String(stato.comando.potenza))
}

function aggiornaTira({ tira, scrittaTira, aiutoTira }: SchermataGioco, { fase }: StatoPartita, gesti: Gesti): void {
  const inCarica = fase === 'carica'
  const fuori = inCarica && gesti.ditoFuori
  // Non `disabled`: toglierebbe il focus e il lettore di schermo ripartirebbe dall'inizio della pagina (design §9)
  if (fase === 'mira' || inCarica) tira.removeAttribute('aria-disabled')
  else tira.setAttribute('aria-disabled', 'true')
  tira.classList.toggle('in-carica', inCarica && !fuori)
  tira.classList.toggle('dito-fuori', fuori)
  scrittaTira.textContent = fuori ? 'Annulla' : 'Tira'
  if (fuori) aiutoTira.textContent = 'Rilascia per\nannullare'
  else if (inCarica) aiutoTira.textContent = 'Rilascia per tirare'
  else if (fase === 'mira') aiutoTira.textContent = gesti.annullato ? 'Tiro annullato' : 'Tieni premuto'
  else aiutoTira.textContent = ''
}

/** Da chiamare prima di disegnare il nuovo tiro: la scena attuale svanisce sopra di esso (design §4). */
export function dissolviScena({ scena, scenaPrecedente }: SchermataGioco): void {
  scenaPrecedente.width = scena.width
  scenaPrecedente.height = scena.height
  scenaPrecedente.getContext('2d')?.drawImage(scena, 0, 0)
  scenaPrecedente.animate([{ opacity: 1 }, { opacity: 0 }], DURATA_DISSOLVENZA)
}

/** Attributi di sola lettura usati dai test (architettura §7): nella scelta quelli del tiro sono vuoti. */
function esponiStato(gioco: HTMLElement, stato: StatoGioco, percentuale: number): void {
  const tiro = stato.fase === 'scelta' ? null : stato
  const valori = {
    fase: stato.fase,
    modalita: tiro?.modalita,
    seed: stato.seedSerie,
    tiro: tiro?.tiro,
    gol: tiro?.gol,
    esito: tiro?.esito,
    uscita: tiro?.uscita,
    potenza: tiro ? percentuale : null,
    u: tiro?.comando.u,
    v: tiro?.comando.v,
  }
  for (const [nome, valore] of Object.entries(valori)) gioco.dataset[nome] = String(valore ?? '')
}

/** `indirizzo` è quello da scrivere nel telefono (S9.2). */
export function mostraInvitoTelefono(radice: HTMLElement, indirizzo: string): void {
  const invito = document.createElement('main')
  invito.id = 'invito-telefono'
  const riquadro = crea('p', '')
  riquadro.id = 'indirizzo'
  // Se non sta su una riga va a capo dopo una barra, non a metà di una parola
  for (const pezzo of indirizzo.match(/[^/]+\/*/g) ?? []) riquadro.append(pezzo, document.createElement('wbr'))
  invito.append(
    crea('h1', 'Apri il gioco dal telefono'),
    crea('p', 'Questo gioco funziona solo su smartphone. Scrivi questo indirizzo nel browser del telefono:'),
    riquadro,
  )
  radice.replaceChildren(invito)
}

function crea(etichetta: 'h1' | 'p', testo: string): HTMLElement {
  const elemento = document.createElement(etichetta)
  elemento.textContent = testo
  return elemento
}

function creaPulsante(id: string, testo: string): HTMLButtonElement {
  const pulsante = document.createElement('button')
  pulsante.id = id
  pulsante.type = 'button'
  pulsante.textContent = testo
  return pulsante
}
