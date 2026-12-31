import './stile.css'
import { fineSalto } from './avversari/barriera'
import { leggiSeed } from './comune/casuale'
import type { Schermata } from './comune/tipi'
import {
  ALTEZZA_PORTA,
  DISTANZA_RIGORE,
  DISTANZA_RITORNO,
  DT,
  FOTOGRAMMA_MASSIMO,
  GRAVITA,
  IMPATTO_MASSIMO,
  LARGHEZZA_PORTA,
  RAGGIO_PALLONE,
  RAGGIO_PALO,
} from './fisica/costanti'
import { puntoValido } from './fisica/lancio'
import { percentuale, siAnnulla } from './gioco/potenza'
import { riduci, statoIniziale, TIRI_PER_SERIE, type EventoGioco, type StatoGioco } from './gioco/stato'
import { collegaMira } from './input/mira'
import { collegaTira } from './input/pulsante-tira'
import { collegaPulsante, conservaFocus, osservaScambio } from './input/pulsanti'
import {
  eSmartphone,
  inVerticale,
  leggiDispositivo,
  movimentoRidotto,
  osservaOrientamento,
} from './piattaforma/dispositivo'
import { creaGiocatori } from './rendering/disegno-figure'
import { creaPubblico } from './rendering/figura-pubblico'
import { creaFineTiro, type FineTiro } from './rendering/fine-tiro'
import {
  aggiornaSchermataGioco,
  dissolviScena,
  mostraInvitoTelefono,
  mostraSchermataGioco,
  mostraVelo,
  portaFocusAlTitolo,
  type Gesti,
} from './rendering/interfaccia'
import { creaMovimentoPortiere, type MovimentoPortiere } from './rendering/movimento-portiere'
import type { MisureCampo } from './rendering/porta'
import { finoAllaTacca, tacca, type TempoPubblico } from './rendering/pubblico'
import { disegnaScena, type Strati, type Vista } from './rendering/scena'
import { creaScia } from './rendering/scia'
import { creaStrato } from './rendering/strato'
import { svolgi } from './simulazione/svolgimento'
import { creaTiro, creaVolo, istantaneaIniziale, piediBarriera, type Istantanea, type Volo } from './simulazione/tiro'

const MISURE_CAMPO: MisureCampo = {
  larghezzaPorta: LARGHEZZA_PORTA,
  altezzaPorta: ALTEZZA_PORTA,
  raggioPalo: RAGGIO_PALO,
  raggioPallone: RAGGIO_PALLONE,
  distanzaRigore: DISTANZA_RIGORE,
  distanzaRitorno: DISTANZA_RITORNO,
  gravita: GRAVITA,
}

/** Per quanto resta "Tiro annullato", in ms (design §6). */
const DURATA_AVVISO_ANNULLO = 1200

/** Per quanto si vede l'esito prima che la serie prosegua, in s (S7.6). */
const DURATA_ESITO = 2

function avviaGioco(radice: HTMLElement): void {
  const seed = leggiSeed(new URLSearchParams(location.search).get('seed'))
  let stato: StatoGioco = statoIniziale(seed ?? crypto.getRandomValues(new Uint32Array(1))[0]!)
  let gesti: Gesti = { ditoSulPallone: false, palloneToccato: false, ditoFuori: false, annullato: false }
  /** null finché non si sceglie la modalità. */
  let istantanea: Istantanea | null = null
  let volo: Volo | null = null
  /** Come finirà il tiro in corso e che cosa farà il portiere: si sa dal rilascio, ma si mostra solo a suo tempo. */
  let previsto: { finale: Istantanea; portiere: MovimentoPortiere } | null = null
  /** Secondi mostrati dalla partenza del tiro: continuano dopo l'esito, per il movimento finale. */
  let tempoTiro = 0
  /** Dall'esito in poi. */
  let movimento: FineTiro | null = null
  /** Secondi in cui l'esito è stato visibile. */
  let esitoVisto = 0
  /** Prima del tiro, e dopo l'esito quando tutto si è fermato, si muove solo il pubblico: inutile ridisegnare il resto. */
  let scenaFerma = true
  /** Secondi in cui il pubblico è stato animato: da un tiro all'altro continuano. */
  let tempoPubblico = 0
  /** Il momento del pubblico che si vede. */
  let taccaVista = ''
  let attesaPubblico: ReturnType<typeof setTimeout> | undefined
  const scia = creaScia()
  const creaCanvas = () => document.createElement('canvas')
  const strati: Strati = {
    terreno: creaStrato(creaCanvas),
    rete: creaStrato(creaCanvas),
    tribuna: creaStrato(creaCanvas),
    pubblico: creaPubblico(creaCanvas),
    giocatori: creaGiocatori(creaCanvas),
  }
  /** Istante dell'ultimo avanzamento di scena e pubblico. */
  let ultimoIstante = 0
  let fotogrammaRichiesto = 0
  let avvisoAnnullo: ReturnType<typeof setTimeout> | undefined

  const schermata = mostraSchermataGioco(radice, {
    impattoMassimo: IMPATTO_MASSIMO,
    tiriPerSerie: TIRI_PER_SERIE,
  })
  const { gioco, scena, pallone, tira, scelte, rigioca, cambiaModalita } = schermata

  const schermataAperta = (): Schermata => (stato.fase === 'scelta' || stato.fase === 'fine' ? stato.fase : 'tiro')

  function aggiorna() {
    const potenza = stato.fase === 'scelta' ? 0 : stato.comando.potenza
    const mostrata = { percentuale: percentuale(potenza), annulla: siAnnulla(potenza) }
    aggiornaSchermataGioco(schermata, stato, gesti, mostrata, previsto?.portiere.presa != null)
  }
  /** Con il movimento ridotto è sempre fermo, anche al gol; sotto "Ruota il telefono" si sospende (D47). */
  const pubblicoAnimato = () => !movimentoRidotto() && inVerticale()
  function statoPubblico(): TempoPubblico {
    const esulta = stato.fase === 'esito' && stato.esito === 'Gol' && !movimentoRidotto()
    // Gli stessi secondi dell'attesa di S7.6: si fermano e riprendono insieme
    return { tempo: tempoPubblico, esultanza: esulta ? esitoVisto : null }
  }
  function disegna(soloPubblico = false) {
    if (stato.fase === 'scelta' || !istantanea) return
    const { scenario } = stato
    const { modalita, partenza } = scenario
    const t = tempoMostrato()
    const portiere = previsto?.portiere
    // Dopo l'esito la simulazione è finita, ma il portiere completa il movimento e i giocatori a metà del salto tornano a
    // terra (design §4). Il portiere se ne stacca già al tocco o alla fine del tuffo (S16)
    const mostrata = {
      ...istantanea,
      portiere: portiere && (movimento || t >= portiere.stacco) ? portiere.portiere(t) : istantanea.portiere,
      barriera: movimento ? piediBarriera(scenario, t) : istantanea.barriera,
    }
    const vista: Vista = {
      modalita,
      partenza,
      istantanea: mostrata,
      scia: scia.punti(),
      fine: movimento && { movimento, tempo: secondiDallaFine() },
      tenuto: portiere?.pallone(t) ?? null,
      pubblico: statoPubblico(),
    }
    taccaVista = tacca(vista.pubblico)
    disegnaScena(scena, MISURE_CAMPO, vista, strati, soloPubblico)
  }
  /**
   * Disegna tutto, poi di nuovo la fascia del pubblico: ritagliate, le linee che la attraversano cambiano di un'inezia, e
   * così la scena ferma è la stessa fin dalla prima immagine.
   */
  function disegnaFerma() {
    disegna()
    disegna(true)
  }
  function muoviPubblico() {
    if (tacca(statoPubblico()) !== taccaVista) disegna(true)
  }
  /** In mira basta un fotogramma ogni volta che il pubblico cambia. */
  function attendiPubblico() {
    clearTimeout(attesaPubblico)
    if (stato.fase !== 'mira' || !pubblicoAnimato()) return
    attesaPubblico = setTimeout(chiediFotogramma, Math.ceil(1000 * finoAllaTacca(tempoPubblico)))
  }
  /** Riparte da dov'era: il tempo passato altrove non conta. */
  function riprendiPubblico() {
    if (stato.fase === 'mira') ultimoIstante = performance.now()
    attendiPubblico()
  }
  /** Il volo è disegnato con un passo di ritardo: contarlo anche qui evita uno scatto al passaggio. */
  function secondiDallaFine() {
    return Math.max(0, tempoTiro - DT - (istantanea?.tempo ?? 0))
  }
  /** Secondi dalla partenza del tiro che la scena mostra. */
  function tempoMostrato() {
    if (!movimento) return volo?.tempo() ?? 0
    return (istantanea?.tempo ?? 0) + secondiDallaFine()
  }
  function barrieraATerra() {
    if (stato.fase === 'scelta' || stato.scenario.modalita !== 'punizioni') return true
    return tempoMostrato() >= fineSalto(stato.scenario.barriera)
  }
  function portiereFermo() {
    return previsto === null || tempoMostrato() >= previsto.portiere.fine
  }
  /** Il portiere ha il pallone in mano. */
  function palloneTenuto() {
    return (previsto?.portiere.pallone(tempoMostrato()) ?? null) !== null
  }
  function chiediFotogramma() {
    clearTimeout(attesaPubblico)
    cancelAnimationFrame(fotogrammaRichiesto)
    fotogrammaRichiesto = requestAnimationFrame(fotogramma)
  }

  function fotogramma() {
    const ora = performance.now()
    const secondi = (ora - ultimoIstante) / 1000
    ultimoIstante = ora
    if (pubblicoAnimato()) tempoPubblico += Math.min(secondi, FOTOGRAMMA_MASSIMO)
    if (stato.fase === 'mira') {
      muoviPubblico()
      attendiPubblico()
    } else if (stato.fase === 'carica') {
      stato = riduci(stato, { tipo: 'potenza', potenza: carica.potenza() })
      aggiorna()
      muoviPubblico()
      chiediFotogramma()
    } else if (stato.fase === 'volo' || stato.fase === 'esito') {
      avanzaScena(secondi)
    }
  }

  /**
   * Dopo l'esito la scena si ridisegna finché pallone, portiere, barriera, rete e scia si fermano; poi si muove solo il
   * pubblico, e i fotogrammi continuano per contare l'attesa. Contando i fotogrammi, e non con un timer, l'attesa si
   * ferma quando la pagina è nascosta.
   */
  function avanzaScena(secondi: number) {
    // Sotto "Ruota il telefono" l'esito non si vede: movimento e attesa riprendono insieme in verticale
    if (stato.fase === 'esito' && !inVerticale()) {
      chiediFotogramma()
      return
    }
    const passati = Math.min(secondi, FOTOGRAMMA_MASSIMO)
    tempoTiro += passati
    if (stato.fase === 'esito') esitoVisto += passati
    if (stato.fase === 'volo' && volo) {
      istantanea = volo.avanza(secondi)
      // Dopo una presa l'esito si mostra appena il pallone è bloccato (D54): è quello del tiro già svolto
      if (previsto?.portiere.presa && istantanea.tempo >= previsto.portiere.esito - DT / 2) {
        istantanea = { ...previsto.finale, tempo: previsto.portiere.esito }
      }
      if (istantanea.esito !== null) {
        movimento = creaFineTiro(istantanea, MISURE_CAMPO, !movimentoRidotto(), previsto?.portiere.spinta)
        esitoVisto = 0
        stato = riduci(stato, { tipo: 'concludi', esito: istantanea.esito, uscita: istantanea.uscita })
        aggiorna()
      }
    }
    if (!scenaFerma) {
      // Con il pallone in mano la scia si dissolve in metà tempo e non si allunga più (D55)
      const tenuto = palloneTenuto()
      scia.invecchia(tenuto ? 2 * passati : passati)
      if (!tenuto) lasciaScia()
      disegna()
      scenaFerma =
        movimento !== null &&
        (tenuto || secondiDallaFine() >= movimento.durata) &&
        portiereFermo() &&
        barrieraATerra() &&
        scia.punti().length === 0
      if (scenaFerma) disegna(true)
    } else {
      muoviPubblico()
    }
    if (stato.fase === 'esito' && esitoVisto >= DURATA_ESITO) prosegui({ tipo: 'prosegui' })
    else chiediFotogramma()
  }
  function lasciaScia() {
    if (movimentoRidotto() || !istantanea) return
    if (!movimento) scia.aggiungi(istantanea.pallone.posizione)
    else if (secondiDallaFine() < movimento.durata) scia.aggiungi(movimento.posizione(secondiDallaFine()))
  }

  /** Passa a un tiro nuovo o a un'altra schermata: del tiro precedente non resta nulla. */
  function prosegui(evento: EventoGioco) {
    const dopoEsito = stato.fase === 'esito'
    const prima = schermataAperta()
    // Un dito rimasto sul pallone dal tiro precedente non sposta il punto del nuovo
    mira.interrompi()
    cancelAnimationFrame(fotogrammaRichiesto)
    stato = riduci(stato, evento)
    volo = null
    previsto = null
    movimento = null
    if (stato.fase !== 'scelta') istantanea = istantaneaIniziale(stato.scenario)
    scia.svuota()
    scenaFerma = true
    if (dopoEsito && stato.fase === 'mira' && !movimentoRidotto()) dissolviScena(schermata)
    disegnaFerma()
    aggiorna()
    // Non a ogni tiro: spostare il focus troncherebbe l'annuncio dell'esito (design §9)
    if (schermataAperta() !== prima) portaFocusAlTitolo(schermata, schermataAperta())
    riprendiPubblico()
  }

  /** La carica è finita: il tiro parte oppure è annullato. */
  function finisciCarica(evento: EventoGioco) {
    stato = riduci(stato, evento)
    if (stato.fase === 'volo') {
      volo = creaVolo(creaTiro(stato.scenario, stato.comando))
      const svolto = svolgi(stato.scenario, stato.comando)
      const { posizione } = creaFineTiro(svolto.finale, MISURE_CAMPO, false)
      const portiere = creaMovimentoPortiere(svolto, { ridotto: movimentoRidotto() }, posizione)
      previsto = portiere && { finale: svolto.finale, portiere }
      tempoTiro = 0
      scenaFerma = false
      ultimoIstante = performance.now()
      lasciaScia()
      chiediFotogramma()
    } else {
      gesti = { ...gesti, annullato: true }
      avvisoAnnullo = setTimeout(() => {
        gesti = { ...gesti, annullato: false }
        aggiorna()
      }, DURATA_AVVISO_ANNULLO)
    }
    aggiorna()
  }

  const ignora = osservaScambio(gioco, schermataAperta)
  // Sul contenitore, che comprende il velo
  conservaFocus(radice)

  // Le misure cambiano poco prima dell'avviso di rotazione: un gesto che arriva in mezzo si leggerebbe sbagliato,
  // quindi i comandi guardano l'orientamento da sé.
  const mira = collegaMira(pallone, () => ignora('tiro'), {
    punta(u, v) {
      if (stato.fase !== 'mira' || !inVerticale()) return
      stato = riduci(stato, { tipo: 'punto', ...puntoValido(u, v) })
      gesti = { ...gesti, ditoSulPallone: true, palloneToccato: true }
      aggiorna()
    },
    rilascia() {
      gesti = { ...gesti, ditoSulPallone: false }
      aggiorna()
    },
  })

  const collega = (pulsante: HTMLButtonElement, suo: Schermata, evento: EventoGioco) =>
    collegaPulsante(pulsante, () => !inVerticale() || ignora(suo), () => prosegui(evento))
  collega(scelte.punizioni, 'scelta', { tipo: 'scegli', modalita: 'punizioni' })
  collega(scelte.rigori, 'scelta', { tipo: 'scegli', modalita: 'rigori' })
  collega(rigioca, 'fine', { tipo: 'rigioca' })
  collega(cambiaModalita, 'fine', { tipo: 'cambia-modalita' })
  // "Tira" con aria-disabled riceve ancora i tocchi: fuori da `mira` non devono aprire un gesto
  const carica = collegaTira(tira, () => stato.fase !== 'mira' || !inVerticale() || ignora('tiro'), {
    premi() {
      clearTimeout(avvisoAnnullo)
      stato = riduci(stato, { tipo: 'premi' })
      gesti = { ...gesti, ditoFuori: false, annullato: false }
      aggiorna()
      chiediFotogramma()
    },
    sposta(dentro) {
      gesti = { ...gesti, ditoFuori: !dentro }
      aggiorna()
    },
    rilascia: (potenza, dentro) =>
      finisciCarica(inVerticale() ? { tipo: 'rilascia', potenza, dentro } : { tipo: 'interrompi' }),
    interrompi: () => finisciCarica({ tipo: 'interrompi' }),
  })

  /** Il velo non è una fase: chiude solo i gesti in corso, mentre un tiro in volo prosegue. */
  function seguiOrientamento() {
    const orizzontale = !inVerticale()
    if (orizzontale) {
      mira.interrompi()
      carica.interrompi()
      // Al ritorno "Tira" è inattivo, senza "Tiro annullato" (design §8)
      clearTimeout(avvisoAnnullo)
      gesti = { ...gesti, annullato: false }
      aggiorna()
    }
    mostraVelo(schermata, orizzontale)
    riprendiPubblico()
  }

  aggiorna()
  seguiOrientamento()
  osservaOrientamento(() => {
    seguiOrientamento()
    portaFocusAlTitolo(schermata, schermataAperta())
  })
  // Il tempo passato con la pagina nascosta non conta, nemmeno nel primo fotogramma al rientro
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) ultimoIstante = performance.now()
  })
  // Scatta anche all'inizio dell'osservazione: è il primo disegno.
  new ResizeObserver(() => (scenaFerma ? disegnaFerma() : disegna())).observe(scena)
}

const radice = document.querySelector<HTMLElement>('#app')
if (!radice) throw new Error('Manca il contenitore #app')

if (eSmartphone(leggiDispositivo())) {
  avviaGioco(radice)
} else {
  // Senza parametri: quelli di prova non servono a chi gioca
  mostraInvitoTelefono(radice, location.origin + location.pathname)
}
