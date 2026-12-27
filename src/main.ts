import './stile.css'
import { leggiSeed } from './comune/casuale'
import {
  ALTEZZA_PORTA,
  DISTANZA_RIGORE,
  FOTOGRAMMA_MASSIMO,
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
import { eSmartphone, leggiDispositivo, movimentoRidotto } from './piattaforma/dispositivo'
import {
  aggiornaSchermataTiro,
  dissolviScena,
  mostraInvitoTelefono,
  mostraSchermataTiro,
  type Gesti,
} from './rendering/interfaccia'
import { disegnaScena, type MisureCampo } from './rendering/scena'
import { creaScia } from './rendering/scia'
import { creaTiro, creaVolo, istantaneaIniziale, type Volo } from './simulazione/tiro'

const MISURE_CAMPO: MisureCampo = {
  larghezzaPorta: LARGHEZZA_PORTA,
  altezzaPorta: ALTEZZA_PORTA,
  raggioPalo: RAGGIO_PALO,
  raggioPallone: RAGGIO_PALLONE,
  distanzaRigore: DISTANZA_RIGORE,
}

/** Per quanto resta "Tiro annullato", in ms (design §6). */
const DURATA_AVVISO_ANNULLO = 1200

function avviaGioco(radice: HTMLElement): void {
  const seed = leggiSeed(new URLSearchParams(location.search).get('seed'))
  let stato = statoIniziale(seed ?? crypto.getRandomValues(new Uint32Array(1))[0]!)
  let gesti: Gesti = { ditoSulPallone: false, palloneToccato: false, ditoFuori: false, annullato: false }
  let istantanea = istantaneaIniziale(stato.scenario)
  let volo: Volo | null = null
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
    disegnaScena(scena, MISURE_CAMPO, { modalita, partenza, istantanea, scia: scia.punti() })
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

  /** Dopo l'esito il pallone è fermo e i fotogrammi continuano solo finché la scia si spegne. */
  function avanzaScena(secondi: number) {
    scia.invecchia(Math.min(secondi, FOTOGRAMMA_MASSIMO))
    if (stato.fase === 'volo' && volo) {
      istantanea = volo.avanza(secondi)
      lasciaScia()
      if (istantanea.esito !== null) {
        stato = riduci(stato, { tipo: 'concludi', esito: istantanea.esito })
        aggiorna()
      }
    }
    disegna()
    if (stato.fase === 'volo' || scia.punti().length > 0) chiediFotogramma()
  }
  function lasciaScia() {
    if (!movimentoRidotto()) scia.aggiungi(istantanea.pallone.posizione)
  }

  function preparaNuovoTiro() {
    if (stato.fase !== 'esito') return
    cancelAnimationFrame(fotogrammaRichiesto)
    stato = riduci(stato, { tipo: 'riprova' })
    volo = null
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

  collegaMira(pallone, {
    punta(u, v) {
      if (stato.fase !== 'mira') return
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
  collegaRiprova(riprova, () => ignora(riprova), preparaNuovoTiro)
  const carica = collegaTira(tira, () => ignora(tira), {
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
    rilascia: (potenza, dentro) => finisciCarica({ tipo: 'rilascia', potenza, dentro }),
    interrompi: () => finisciCarica({ tipo: 'interrompi' }),
  })

  aggiorna()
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
