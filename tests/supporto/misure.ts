import {
  ALTEZZA_PORTA,
  DISTANZA_RIGORE,
  DISTANZA_RITORNO,
  GRAVITA,
  LARGHEZZA_PORTA,
  RAGGIO_PALLONE,
  RAGGIO_PALO,
} from '../../src/fisica/costanti'
import type { MisureCampo } from '../../src/rendering/fine-tiro'

/** Le stesse misure che main.ts passa al disegno. */
export const MISURE: MisureCampo = {
  larghezzaPorta: LARGHEZZA_PORTA,
  altezzaPorta: ALTEZZA_PORTA,
  raggioPalo: RAGGIO_PALO,
  raggioPallone: RAGGIO_PALLONE,
  distanzaRigore: DISTANZA_RIGORE,
  distanzaRitorno: DISTANZA_RITORNO,
  gravita: GRAVITA,
}
