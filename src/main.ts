import './stile.css'
import { leggiSeed } from './comune/casuale'
import { ALTEZZA_PORTA, DISTANZA_RIGORE, LARGHEZZA_PORTA, RAGGIO_PALLONE, RAGGIO_PALO } from './fisica/costanti'
import { statoIniziale } from './gioco/stato'
import { eSmartphone, leggiDispositivo } from './piattaforma/dispositivo'
import { mostraInvitoTelefono, mostraSchermataTiro } from './rendering/interfaccia'
import { disegnaScena, type MisureCampo } from './rendering/scena'
import { istantaneaIniziale } from './simulazione/tiro'

const MISURE_CAMPO: MisureCampo = {
  larghezzaPorta: LARGHEZZA_PORTA,
  altezzaPorta: ALTEZZA_PORTA,
  raggioPalo: RAGGIO_PALO,
  raggioPallone: RAGGIO_PALLONE,
  distanzaRigore: DISTANZA_RIGORE,
}

function avviaGioco(radice: HTMLElement): void {
  const seed = leggiSeed(new URLSearchParams(location.search).get('seed'))
  const stato = statoIniziale(seed ?? crypto.getRandomValues(new Uint32Array(1))[0]!)
  const { scena } = mostraSchermataTiro(radice, stato)

  const { modalita, partenza } = stato.scenario
  const istantanea = istantaneaIniziale(stato.scenario)
  // Scatta anche all'inizio dell'osservazione: è il primo disegno.
  new ResizeObserver(() => disegnaScena(scena, MISURE_CAMPO, { modalita, partenza, istantanea })).observe(scena)
}

const radice = document.querySelector<HTMLElement>('#app')
if (!radice) throw new Error('Manca il contenitore #app')

if (eSmartphone(leggiDispositivo())) {
  avviaGioco(radice)
} else {
  mostraInvitoTelefono(radice)
}
