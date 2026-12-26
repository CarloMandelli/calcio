import './stile.css'
import { leggiSeed } from './comune/casuale'
import {
  ALTEZZA_PORTA,
  DISTANZA_RIGORE,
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
import { eSmartphone, leggiDispositivo } from './piattaforma/dispositivo'
import { aggiornaSchermataTiro, mostraInvitoTelefono, mostraSchermataTiro, type Gesti } from './rendering/interfaccia'
import { disegnaScena, type MisureCampo } from './rendering/scena'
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
  /** Istante dell'ultimo avanzamento del volo. */
  let ultimoIstante = 0
  let fotogrammaRichiesto = 0
  let avvisoAnnullo: ReturnType<typeof setTimeout> | undefined

  const schermata = mostraSchermataTiro(radice, stato.modalita, IMPATTO_MASSIMO)
  const { scena, pallone, tira } = schermata

  function aggiorna() {
    const { potenza } = stato.comando
    aggiornaSchermataTiro(schermata, stato, gesti, { percentuale: percentuale(potenza), annulla: siAnnulla(potenza) })
  }
  function disegna() {
    const { modalita, partenza } = stato.scenario
    disegnaScena(scena, MISURE_CAMPO, { modalita, partenza, istantanea })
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
    } else if (stato.fase === 'volo' && volo) {
      const ora = performance.now()
      istantanea = volo.avanza((ora - ultimoIstante) / 1000)
      ultimoIstante = ora
      disegna()
      if (istantanea.esito === null) {
        chiediFotogramma()
      } else {
        stato = riduci(stato, { tipo: 'concludi', esito: istantanea.esito })
        aggiorna()
      }
    }
  }

  /** La carica è finita: il tiro parte oppure è annullato. */
  function finisciCarica(evento: EventoGioco) {
    stato = riduci(stato, evento)
    if (stato.fase === 'volo') {
      volo = creaVolo(creaTiro(stato.scenario, stato.comando))
      ultimoIstante = performance.now()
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

  const carica = collegaTira(tira, {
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
