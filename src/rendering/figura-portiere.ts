import { ABBASSAMENTO, ALTEZZA_CENTRO, CIMA_AL_CENTRO, CORPO_DAVANTI, RAGGIO_AL_CENTRO, RAGGIO_CORPO } from '../avversari/parametri'
import { CORPO_PORTIERE, GUANTO_TESO, LUCE } from './aspetto-figure'
import { vesti, type Coppia, type Corporatura, type PezzoIn, type PuntoCorpo, type Scheletro } from './figura-umana'
import type { PortiereMostrato } from './movimento-portiere'

/** Punto nel piano verticale del portiere, in m. */
export type PuntoFigura = { x: number; y: number }

/** Fino allo stacco dalla simulazione bastano capsula, posa e preparazione (design §4). */
export type PortiereVisto = Pick<PortiereMostrato, 'capsula' | 'posa' | 'preparazione'> &
  Partial<Pick<PortiereMostrato, 'raccolta' | 'chinato' | 'mani' | 'gomiti' | 'bracciaDavanti'>>

// Misure di design §4, in m
/** Quanto le mani superano la cima della testa a braccia tese. */
const MANI_OLTRE_LA_TESTA = 0.45
/** Quote dell'altezza `H`. */
const ANCHE = 0.49
const SPALLE = 0.81
/** Metà della distanza tra i piedi, da dritto e da piegato. */
const PIEDI = 0.105
const PIEDI_PIEGATO = 0.17

// Mani lungo il corpo: le legge anche il movimento
/** Quota di `H` a cui stanno in piedi, e quanto salgono quando `preparazione` è 1. */
const MANO_AI_FIANCHI = 0.49
const MANI_PRONTE = 0.13
/** Di lato rispetto al raggio della capsula: ai fianchi e a braccia tese. */
const SPORGENZA_MANI = -0.005
const RIENTRO_BRACCIA = 0.08
/** Quanto girano al largo del viso mentre salgono. */
const ARCO = 0.076

// Solo nel disegno, in più
/** A braccia tese i guanti si aprono oltre il polso, fino in punta alla capsula. */
const OLTRE_IL_POLSO = 0.1
/** Al centro, dove la capsula è più larga, le mani si avvicinano e i gomiti si aprono. */
const MANI_AL_CENTRO = 0.1
const GOMITI_AL_CENTRO = 0.12

/** Le ginocchia piegate accorciano le gambe, in m; il busto si abbassa intero. */
const GAMBE_PIU_CORTE = 0.14

// Chi si rialza
/** Di quanto si accorciano le gambe tutte raccolte, in m. */
export const GAMBE_RACCOLTE = 0.4
/** Quota della sporgenza del ginocchio che si vede di fianco: la coscia è anche rivolta verso chi guarda. */
const GINOCCHIO_DI_FIANCO = 0.8
/** Lunghezza di braccio e avambraccio, in m: più distesi di così il gomito non sporge. */
const MEZZO_BRACCIO = 0.33

/** Se mano e spalla sono più vicine di così lungo il corpo, in m, il gomito rientra: cambierebbe lato di colpo. */
const GOMITO_RIENTRA = 0.1
/** Con le gambe raccolte almeno così il piede poggia intero sul prato; prima si alza in proporzione. */
const PIEDE_POGGIATO = 0.25

/** Quote di chi è tutto chinato, in m. */
const CHINATO = { anche: 0.6, spalle: 0.86, testa: 0.92 }

/** Misure principali: `lunghezza` va dai piedi alla punta della capsula, `altezza` dai piedi alla cima della testa. */
export function misuraFigura({ capsula: { da, a, raggio }, posa }: Omit<PortiereVisto, 'preparazione'>): {
  /** Dai piedi verso la testa, di modulo 1. */
  asse: PuntoFigura
  base: PuntoFigura
  lunghezza: number
  altezza: number
} {
  const corpo = Math.hypot(a.x - da.x, a.y - da.y)
  const asse = { x: (a.x - da.x) / corpo, y: (a.y - da.y) / corpo }
  // Da fermo la punta inferiore della capsula è sotto terra: i piedi si fermano a quota 0.
  const taglio = asse.y > 0 ? Math.max(0, raggio - da.y / asse.y) : 0
  const lunghezza = corpo + 2 * raggio - taglio
  return {
    asse,
    base: { x: da.x - asse.x * (raggio - taglio), y: da.y - asse.y * (raggio - taglio) },
    lunghezza,
    altezza: lunghezza - MANI_OLTRE_LA_TESTA * posa,
  }
}

/**
 * Misure del corpo se non fosse chinato e avesse le gambe distese: chinandosi o raccogliendole la capsula si accorcia, ma
 * testa, busto e braccia no.
 */
function altezzaDistesa(portiere: PortiereVisto): number {
  const { posa, preparazione, capsula: { raggio }, raccolta = 0, chinato = 0 } = portiere
  if (chinato === 0) return misuraFigura(portiere).altezza + GAMBE_RACCOLTE * raccolta
  // Si china solo chi è rimasto al centro: è la cima della sua capsula nella simulazione
  const inPiedi = ALTEZZA_CENTRO + CORPO_DAVANTI
  const cima = inPiedi - 2 * ABBASSAMENTO * preparazione + (CIMA_AL_CENTRO - inPiedi) * posa
  return cima + raggio - MANI_OLTRE_LA_TESTA * posa
}

/** Le mani lungo il corpo, secondo la posa: ai fianchi in piedi, in punta alla capsula nel tuffo. */
function maniSulCorpo(portiere: PortiereVisto): [PuntoCorpo, PuntoCorpo] {
  const { posa, preparazione, capsula: { raggio }, raccolta = 0, chinato = 0 } = portiere
  const H = altezzaDistesa(portiere)
  const salita = Math.min(1, 2 * posa)
  const verso = (da: number, a: number) => da + (a - da) * salita
  const punta = chinato === 0 ? misuraFigura(portiere).lunghezza : H + MANI_OLTRE_LA_TESTA * posa
  const s = verso((MANO_AI_FIANCHI + MANI_PRONTE * preparazione) * H - GAMBE_RACCOLTE * raccolta, punta - raggio)
  // Parte e arriva a zero: non aggiunge scatti
  const lato = verso(raggio + SPORGENZA_MANI, raggio - RIENTRO_BRACCIA) + ARCO * Math.sin(Math.PI * salita ** 2)
  return [{ s, lato: -lato }, { s, lato }]
}

/** Come sopra, nel piano della porta. */
export function maniLungoIlCorpo(portiere: PortiereVisto): [PuntoFigura, PuntoFigura] {
  const { asse, base } = misuraFigura(portiere)
  const [sinistra, destra] = maniSulCorpo(portiere)
  return [nelPiano(sinistra, base, asse), nelPiano(destra, base, asse)]
}

const nelPiano = ({ s, lato }: PuntoCorpo, base: PuntoFigura, asse: PuntoFigura): PuntoFigura => ({
  x: base.x + s * asse.x + lato * asse.y,
  y: base.y + s * asse.y - lato * asse.x,
})

const sulCorpo = ({ x, y }: PuntoFigura, base: PuntoFigura, asse: PuntoFigura): PuntoCorpo => ({
  s: (x - base.x) * asse.x + (y - base.y) * asse.y,
  lato: (x - base.x) * asse.y - (y - base.y) * asse.x,
})

/** 0 di norma, 1 per chi è rimasto al centro a braccia alzate: lì la capsula è più larga. */
const quantoAlCentro = ({ capsula: { raggio } }: PortiereVisto) =>
  Math.max(0, (raggio - RAGGIO_CORPO) / (RAGGIO_AL_CENTRO - RAGGIO_CORPO))

/** Dove stanno le articolazioni, lungo l'asse della capsula a partire da `base` (design §4, "Figura del portiere"). */
export function scheletroPortiere(portiere: PortiereVisto): Scheletro {
  const { posa, preparazione: q, raccolta = 0, chinato = 0, mani: libere = null, gomiti = [0, 0], bracciaDavanti = false } = portiere
  const { asse, base } = misuraFigura(portiere)
  const H = altezzaDistesa(portiere)
  const alCentro = quantoAlCentro(portiere)
  const salita = Math.min(1, 2 * posa)
  const corte = GAMBE_RACCOLTE * raccolta
  /** Ogni misura va da quella diritta a quella di chi è chinato. */
  const china = (diritta: number, chinata: number) => diritta + (chinata - diritta) * chinato
  const coppia = (s: number, lato: number): Coppia<PuntoCorpo> => [{ s, lato: -lato }, { s, lato }]

  const anche = china(ANCHE * H - GAMBE_PIU_CORTE * q - corte, CHINATO.anche)
  const spalle = china(SPALLE * H - corte, CHINATO.spalle)
  const piede = PIEDI + (PIEDI_PIEGATO - PIEDI) * china(q, 1) + 0.075 * alCentro
  // A corpo verticale le ginocchia puntano verso chi guarda: di lato non sporgono
  const coscia = (anche + corte) / 2
  const ginocchio = GINOCCHIO_DI_FIANCO * Math.abs(asse.x) * Math.sqrt(Math.max(0, coscia ** 2 - (anche / 2) ** 2))

  const attacchi = coppia(spalle, 0.194 + 0.05 * alCentro)
  const mani = specchia((i, verso) => {
    const { s, lato } = libere ? sulCorpo(libere[i], base, asse) : maniSulCorpo(portiere)[i]
    return { s: s + OLTRE_IL_POLSO * salita, lato: lato - verso * MANI_AL_CENTRO * alCentro * salita }
  })
  return {
    // Il piede segue il ginocchio per metà
    piedi: specchia((_, verso) => poggiato({ s: 0, lato: verso * (piede + ginocchio / 2) }, verso, raccolta, base, asse)),
    ginocchia: coppia(0.54 * anche, 0.11 + 0.55 * (piede - PIEDI) + ginocchio),
    anche: coppia(anche, 0.1 + 0.03 * alCentro),
    spalle: attacchi,
    gomiti: specchia((i) => gomitoTra(attacchi[i], mani[i], Math.max(gomiti[i], GOMITI_AL_CENTRO * alCentro))),
    mani,
    testa: { s: china(H - corte - CORPO_PORTIERE.testa.altezza / 2, CHINATO.testa), lato: 0 },
    collo: { s: spalle + 0.06, lato: 0 },
    bracciaDavanti,
  }
}

const specchia = <T>(crea: (i: 0 | 1, verso: -1 | 1) => T): Coppia<T> => [crea(0, -1), crea(1, 1)]

/** Chi si rialza poggia le scarpe sul prato: un piede che finirebbe sotto si alza quanto basta. */
function poggiato(piede: PuntoCorpo, verso: number, raccolta: number, base: PuntoFigura, asse: PuntoFigura): PuntoCorpo {
  if (raccolta === 0) return piede
  const { altezza, interno, esterno } = CORPO_PORTIERE.scarpa
  const suola = altezza / 2
  const sotto = [esterno - suola, suola - interno].map(
    (lato) => suola - nelPiano({ s: piede.s + suola, lato: piede.lato + verso * lato }, base, asse).y,
  )
  const su = Math.max(0, ...sotto) * Math.min(1, raccolta / PIEDE_POGGIATO)
  return { s: piede.s + su * asse.y, lato: piede.lato - su * asse.x }
}

/** A metà tra spalla e mano, e `sporgenza` metri al massimo verso l'esterno del corpo. */
function gomitoTra(spalla: PuntoCorpo, mano: PuntoCorpo, sporgenza: number): PuntoCorpo {
  const [ds, dl] = [mano.s - spalla.s, mano.lato - spalla.lato]
  const distanza = Math.hypot(ds, dl) || 1
  const piegato = Math.min(sporgenza, Math.sqrt(Math.max(0, MEZZO_BRACCIO ** 2 - (distanza / 2) ** 2)))
  const fuori = piegato * Math.max(-1, Math.min(1, (ds * Math.sign(spalla.lato)) / GOMITO_RIENTRA))
  return {
    s: (spalla.s + mano.s) / 2 - (fuori * dl) / distanza,
    lato: (spalla.lato + mano.lato) / 2 + (fuori * ds) / distanza,
  }
}

/** I pezzi della figura nel piano della porta, nell'ordine di disegno e mai sotto terra. */
export function figuraPortiere(portiere: PortiereVisto): PezzoIn<PuntoFigura>[] {
  const { asse, base } = misuraFigura(portiere)
  const alCentro = quantoAlCentro(portiere)
  const corpo: Corporatura = {
    ...CORPO_PORTIERE,
    spalle: CORPO_PORTIERE.spalle + 0.05 * alCentro,
    vita: CORPO_PORTIERE.vita + 0.04 * alCentro,
    fianchi: CORPO_PORTIERE.fianchi + 0.03 * alCentro,
    // Si apre in tutto il tuffo, più piano di come salgono le braccia: così non copre il viso mentre gli passa accanto
    mano: CORPO_PORTIERE.mano + (GUANTO_TESO - CORPO_PORTIERE.mano) * portiere.posa,
  }
  const luce = { s: LUCE.x * asse.x + LUCE.y * asse.y, lato: LUCE.x * asse.y - LUCE.y * asse.x }
  const porta = (punti: PuntoCorpo[]) => sopraTerra(punti.map((q) => nelPiano(q, base, asse)))
  return vesti(scheletroPortiere(portiere), corpo, luce).map((pezzo) => ({
    ...pezzo,
    contorno: porta(pezzo.contorno),
    ombra: pezzo.ombra && porta(pezzo.ombra),
  }))
}

/** Toglie da un contorno ciò che è sotto terra: nei tuffi rasi il corpo è più largo della sua quota. */
function sopraTerra(contorno: PuntoFigura[]): PuntoFigura[] {
  return contorno.flatMap((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    const punti = a.y >= 0 ? [a] : []
    if (a.y >= 0 !== b.y >= 0) punti.push({ x: a.x + ((b.x - a.x) * a.y) / (a.y - b.y), y: 0 })
    return punti
  })
}
