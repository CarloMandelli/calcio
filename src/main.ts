import './stile.css'
import { leggiSeed } from './comune/casuale'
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
import { riduci, statoIniziale, type EventoGioco } from './gioco/stato'
import { collegaMira } from './input/mira'
import { collegaTira } from './input/pulsante-tira'
import { collegaRiprova, osservaScambio } from './input/riprova'
import {
  eSmartphone,
  inVerticale,
  leggiDispositivo,
  movimentoRidotto,
  osservaOrientamento,
} from './piattaforma/dispositivo'
import { creaFineTiro, DURATA_MOVIMENTO, type FineTiro, type MisureCampo } from './rendering/fine-tiro'
import {
  aggiornaSchermataTiro,
  dissolviScena,
  mostraInvitoTelefono,
  mostraSchermataTiro,
  mostraVelo,
  portaFocusAlTitolo,
  type Gesti,
} from './rendering/interfaccia'
import { disegnaScena } from './rendering/scena'
import { creaScia } from './rendering/scia'
import { creaTiro, creaVolo, istantaneaIniziale, type Volo } from './simulazione/tiro'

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

function avviaGioco(radice: HTMLElement): void {
  const seed = leggiSeed(new URLSearchParams(location.search).get('seed'))
  let stato = statoIniziale(seed ?? crypto.getRandomValues(new Uint32Array(1))[0]!)
  let gesti: Gesti = { ditoSulPallone: false, palloneToccato: false, ditoFuori: false, annullato: false }
  let istantanea = istantaneaIniziale(stato.scenario)
  let volo: Volo | null = null
  /** Secondi mostrati dalla partenza del tiro: continuano dopo l'esito, per il movimento finale. */
  let tempoTiro = 0
  /** Dall'esito in poi. */
  let movimento: FineTiro | null = null
  const scia = creaScia()
  /** Istante dell'ultimo avanzamento della scena. */
  let ultimoIstante = 0
  let fotogrammaRichiesto = 0
  let avvisoAnnullo: ReturnType<typeof setTimeout> | undefined

  const schermata = mostraSchermataTiro(radice, stato.modalita, IMPATTO_MASSIMO)
  const { scena, pallone, azione, tira, riprova } = schermata

  function aggiorna() {
    const { potenza } = stato.comando
    aggiornaSchermataTiro(schermata, stato, gesti, { percentuale: percentuale(potenza), annulla: siAnnulla(potenza) })
  }
  function disegna() {
    const { modalita, partenza } = stato.scenario
    disegnaScena(scena, MISURE_CAMPO, {
      modalita,
      partenza,
      istantanea,
      scia: scia.punti(),
      fine: movimento && { movimento, tempo: secondiDallaFine() },
      ondaRete: !movimentoRidotto(),
    })
  }
  /** Il volo è disegnato con un passo di ritardo: contarlo anche qui evita uno scatto al passaggio. */
  function secondiDallaFine() {
    return Math.max(0, tempoTiro - DT - istantanea.tempo)
  }
  function chiediFotogramma() {
    cancelAnimationFrame(fotogrammaRichiesto)
    fotogrammaRichiesto = requestAnimationFrame(fotogramma)
  }

  function fotogramma() {
    if (stato.fase === 'carica') {
      stato = riduci(stato, { tipo: 'potenza', potenza: carica.potenza() })
      aggiorna()
      chiediFotogramma()
    } else if (stato.fase === 'volo' || stato.fase === 'esito') {
      const ora = performance.now()
      avanzaScena((ora - ultimoIstante) / 1000)
      ultimoIstante = ora
    }
  }

  /** Dopo l'esito i fotogrammi continuano finché pallone, rete e scia si fermano. */
  function avanzaScena(secondi: number) {
    const passati = Math.min(secondi, FOTOGRAMMA_MASSIMO)
    tempoTiro += passati
    scia.invecchia(passati)
    if (stato.fase === 'volo' && volo) {
      istantanea = volo.avanza(secondi)
      if (istantanea.esito !== null) {
        movimento = creaFineTiro(istantanea, MISURE_CAMPO)
        stato = riduci(stato, { tipo: 'concludi', esito: istantanea.esito, uscita: istantanea.uscita })
        aggiorna()
      }
    }
    lasciaScia()
    disegna()
    const siMuove = movimento === null || secondiDallaFine() < movimento.durata
    if (siMuove || scia.punti().length > 0) chiediFotogramma()
  }
  function lasciaScia() {
    if (movimentoRidotto()) return
    if (!movimento) scia.aggiungi(istantanea.pallone.posizione)
    else if (movimento.situazione !== 'D' && secondiDallaFine() < DURATA_MOVIMENTO) {
      scia.aggiungi(movimento.posizione(secondiDallaFine()))
    }
  }

  function preparaNuovoTiro() {
    if (stato.fase !== 'esito') return
    cancelAnimationFrame(fotogrammaRichiesto)
    stato = riduci(stato, { tipo: 'riprova' })
    volo = null
    movimento = null
    istantanea = istantaneaIniziale(stato.scenario)
    scia.svuota()
    if (!movimentoRidotto()) dissolviScena(schermata)
    disegna()
    aggiorna()
  }

  /** La carica è finita: il tiro parte oppure è annullato. */
  function finisciCarica(evento: EventoGioco) {
    stato = riduci(stato, evento)
    if (stato.fase === 'volo') {
      volo = creaVolo(creaTiro(stato.scenario, stato.comando))
      tempoTiro = 0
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

  // Le misure cambiano poco prima dell'avviso di rotazione: un gesto che arriva in mezzo si leggerebbe sbagliato,
  // quindi i comandi guardano l'orientamento da sé.
  const mira = collegaMira(pallone, {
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

  const ignora = osservaScambio(azione, () => (stato.fase === 'esito' ? riprova : tira))
  collegaRiprova(riprova, () => !inVerticale() || ignora(riprova), preparaNuovoTiro)
  const carica = collegaTira(tira, () => !inVerticale() || ignora(tira), {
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
  }

  aggiorna()
  seguiOrientamento()
  osservaOrientamento(() => {
    seguiOrientamento()
    portaFocusAlTitolo(schermata)
  })
  // Scatta anche all'inizio dell'osservazione: è il primo disegno.
  new ResizeObserver(disegna).observe(scena)
}

const radice = document.querySelector<HTMLElement>('#app')
if (!radice) throw new Error('Manca il contenitore #app')

if (eSmartphone(leggiDispositivo())) {
  avviaGioco(radice)
} else {
  mostraInvitoTelefono(radice)
}
