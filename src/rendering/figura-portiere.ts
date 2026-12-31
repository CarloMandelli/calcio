import { ABBASSAMENTO, ALTEZZA_CENTRO, CIMA_AL_CENTRO, CORPO_DAVANTI } from '../avversari/parametri'
import type { PortiereMostrato } from './movimento-portiere'

/** Punto nel piano verticale del portiere, in m. */
export type PuntoFigura = { x: number; y: number }

export type Parte = {
  nome: 'braccio' | 'gambe' | 'pantaloncini' | 'busto' | 'testa' | 'guanto' | 'guanti' | 'divisione'
  /** Contorno chiuso, convesso tranne le gambe piegate; la `divisione` dei guanti è solo una linea scura tra due punti. */
  contorno: PuntoFigura[]
}

/** Fino allo stacco dalla simulazione bastano capsula, posa e preparazione (design §4). */
export type PortiereVisto = Pick<PortiereMostrato, 'capsula' | 'posa' | 'preparazione'> &
  Partial<Pick<PortiereMostrato, 'raccolta' | 'chinato' | 'mani' | 'gomiti' | 'bracciaDavanti'>>

/** Punto del corpo: distanza dalla base lungo l'asse e scostamento di lato, in m. */
type PuntoCorpo = { s: number; lato: number }

// Misure di design §4, in m
/** Quanto le mani superano la cima della testa a braccia tese. */
const MANI_OLTRE_LA_TESTA = 0.45
const RAGGIO_TESTA = 0.16
/** Dalla cima della testa alla fine del busto, che il disco della testa copre. */
const CIMA_BUSTO = 0.29
const SPESSORE_BRACCIO = 0.12
const RAGGIO_GUANTO = 0.08
/** Quanto i guanti uniti scendono sotto la punta arrotondata della capsula. */
const POLSO = 0.06
const RIENTRO_BRACCIA = 0.08
const SPORGENZA_MANI = 0.02
// Quote dell'altezza `H`
const FINE_GAMBE = 0.3
const FINE_PANTALONCINI = 0.43
const SPALLA = 0.8
const MANO_AI_FIANCHI = 0.54

// Da piegato: quanto cambia ogni misura quando `preparazione` è 1
/** Le ginocchia piegate accorciano le gambe, in m; il busto si abbassa intero. */
const GAMBE_PIU_CORTE = 0.14
/** Ogni piede si sposta verso l'esterno, in m. */
const PASSO_DI_LATO = 0.06
/** Metà del varco tra i piedi, in m. */
const META_VARCO = 0.1
/** Le mani salgono rispetto al corpo, in quota di `H`. */
const MANI_PRONTE = 0.08

// Chi si rialza
/** Di quanto si accorciano le gambe tutte raccolte, in m. */
export const GAMBE_RACCOLTE = 0.4
/** Quota della sporgenza del ginocchio che si vede di fianco: la coscia è anche rivolta verso chi guarda. */
const GINOCCHIO_DI_FIANCO = 0.8
/** Lunghezza di braccio e avambraccio, in m: più distesi di così il gomito non sporge. */
const MEZZO_BRACCIO = 0.33

/** Quote di chi è tutto chinato, in m. */
const CHINATO = { gambe: 0.49, pantaloncini: 0.63, busto: 0.98, spalla: 0.86, testa: 0.92 }

/** Spalle e piedi arrotondati. */
const RAGGIO_ANGOLI = 0.08
/** Lati con cui si approssima mezzo giro. */
const LATI_SEMICERCHIO = 16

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
  const lato = verso(raggio + SPORGENZA_MANI, raggio - RIENTRO_BRACCIA)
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

/** Parti della figura nell'ordine di disegno, lungo l'asse della capsula e mai sotto terra (design §4). */
export function figuraPortiere(portiere: PortiereVisto): Parte[] {
  const { preparazione: q, capsula: { raggio } } = portiere
  const { raccolta = 0, chinato = 0, mani: libere = null, gomiti = [0, 0], bracciaDavanti = false } = portiere
  const { asse, base, lunghezza: L } = misuraFigura(portiere)
  const H = altezzaDistesa(portiere)
  const corte = GAMBE_RACCOLTE * raccolta
  /** Ogni misura va da quella diritta a quella di chi è chinato. */
  const china = (diritta: number, chinata: number) => diritta + (chinata - diritta) * chinato

  const parte = (nome: Parte['nome'], punti: PuntoCorpo[]): Parte => ({
    nome,
    contorno: sopraTerra(punti.map((p) => nelPiano(p, base, asse))),
  })

  const lati = [-1, 1]
  const mani = libere ? libere.map((mano) => sulCorpo(mano, base, asse)) : maniSulCorpo(portiere)
  const braccia = lati.flatMap((lato, i) => {
    const spalla = { s: china(SPALLA * H - corte, CHINATO.spalla), lato: lato * (raggio - RIENTRO_BRACCIA) }
    return braccio(spalla, mani[i]!, gomiti[i]!).map((punti) => parte('braccio', punti))
  })

  const fineGambe = china(FINE_GAMBE * H - GAMBE_PIU_CORTE * q - corte, CHINATO.gambe)
  const finePantaloncini = china(FINE_PANTALONCINI * H - GAMBE_PIU_CORTE * q - corte, CHINATO.pantaloncini)
  // A corpo verticale le ginocchia puntano verso chi guarda: di lato non sporgono
  const coscia = (fineGambe + corte) / 2
  const ginocchio = GINOCCHIO_DI_FIANCO * Math.abs(asse.x) * Math.sqrt(Math.max(0, coscia ** 2 - (fineGambe / 2) ** 2))
  const gambe = lati.map((lato) =>
    parte('gambe', gamba(fineGambe, raggio, china(q, 1), ginocchio).map((p) => ({ ...p, lato: lato * p.lato }))),
  )

  const inizioGuanti = L - raggio - POLSO
  // Solo le braccia tese oltre la testa uniscono i guanti in punta alla capsula
  const guanti =
    libere || portiere.posa < 0.5
      ? mani.map((mano) => parte('guanto', arco(mano, RAGGIO_GUANTO, 0, 2 * Math.PI)))
      : [
          parte('guanti', [
            { s: inizioGuanti, lato: raggio },
            { s: inizioGuanti, lato: -raggio },
            ...arco({ s: L - raggio, lato: 0 }, raggio, -Math.PI / 2, Math.PI),
          ]),
          parte('divisione', [
            { s: inizioGuanti, lato: 0 },
            { s: L, lato: 0 },
          ]),
        ]

  const corpo = [
    ...gambe,
    parte('pantaloncini', fascia(fineGambe, finePantaloncini, raggio)),
    parte('busto', fascia(finePantaloncini, china(H - corte - CIMA_BUSTO, CHINATO.busto), raggio, true)),
  ]
  const testa = parte('testa', arco({ s: china(H - corte - RAGGIO_TESTA, CHINATO.testa), lato: 0 }, RAGGIO_TESTA, 0, 2 * Math.PI))
  return [...(bracciaDavanti ? [...corpo, ...braccia] : [...braccia, ...corpo]), testa, ...guanti]
}

/** Un tratto dalla spalla alla mano o, se il gomito sporge, due; `sporgenza` è quanto può sporgere al massimo, in m. */
function braccio(spalla: PuntoCorpo, mano: PuntoCorpo, sporgenza: number): PuntoCorpo[][] {
  const [ds, dl] = [mano.s - spalla.s, mano.lato - spalla.lato]
  const distanza = Math.hypot(ds, dl)
  const fuori = Math.min(sporgenza, Math.sqrt(Math.max(0, MEZZO_BRACCIO ** 2 - (distanza / 2) ** 2)))
  if (fuori < 0.01) return [asta(spalla, mano, SPESSORE_BRACCIO / 2)]
  // Sempre verso l'esterno del corpo
  const verso = ds * spalla.lato > 0 ? 1 : -1
  const gomito = {
    s: (spalla.s + mano.s) / 2 - (verso * fuori * dl) / distanza,
    lato: (spalla.lato + mano.lato) / 2 + (verso * fuori * ds) / distanza,
  }
  return [asta(spalla, gomito, SPESSORE_BRACCIO / 2), asta(gomito, mano, SPESSORE_BRACCIO / 2)]
}

/** Punti di un arco; l'angolo 0 è verso la testa e cresce verso destra. */
function arco(centro: PuntoCorpo, raggio: number, inizio: number, ampiezza: number): PuntoCorpo[] {
  const n = Math.round((LATI_SEMICERCHIO * Math.abs(ampiezza)) / Math.PI)
  return Array.from({ length: n + 1 }, (_, i) => {
    const angolo = inizio + (ampiezza * i) / n
    return { s: centro.s + raggio * Math.cos(angolo), lato: centro.lato + raggio * Math.sin(angolo) }
  })
}

/** Segmento spesso con le estremità arrotondate. */
function asta(da: PuntoCorpo, a: PuntoCorpo, raggio: number): PuntoCorpo[] {
  const direzione = Math.atan2(a.lato - da.lato, a.s - da.s)
  return [...arco(a, raggio, direzione - Math.PI / 2, Math.PI), ...arco(da, raggio, direzione + Math.PI / 2, Math.PI)]
}

/**
 * Gamba destra, dai pantaloncini al piede: piegandosi il piede va verso l'esterno e lascia un varco in mezzo. `ginocchio` è
 * quanto sporge di lato la gamba raccolta: con zero la forma è quella tesa.
 */
function gamba(cima: number, raggio: number, preparazione: number, ginocchio: number): PuntoCorpo[] {
  const punta = raggio + PASSO_DI_LATO * preparazione
  const tallone = META_VARCO * preparazione
  // Il piede segue il ginocchio per metà
  const piede = ginocchio / 2
  const quota = (cima + RAGGIO_ANGOLI) / 2
  // A quella quota, sui bordi della gamba tesa
  const fuori = raggio + ((punta - raggio) * (cima - quota)) / (cima - RAGGIO_ANGOLI)
  const dentro = (tallone * (cima - quota)) / cima
  return [
    { s: cima, lato: 0 },
    { s: cima, lato: raggio },
    ...(ginocchio > 0 ? [{ s: quota, lato: fuori + ginocchio }] : []),
    ...arco({ s: RAGGIO_ANGOLI, lato: punta + piede - RAGGIO_ANGOLI }, RAGGIO_ANGOLI, Math.PI / 2, Math.PI / 2),
    { s: 0, lato: tallone + piede },
    ...(ginocchio > 0 ? [{ s: quota, lato: dentro + ginocchio }] : []),
  ]
}

/** Tratto del corpo a tutta larghezza; le spalle sono arrotondate. */
function fascia(inizio: number, fine: number, raggio: number, spalle = false): PuntoCorpo[] {
  const cima = spalle
    ? [1, -1].flatMap((lato, i) =>
        arco({ s: fine - RAGGIO_ANGOLI, lato: lato * (raggio - RAGGIO_ANGOLI) }, RAGGIO_ANGOLI, i === 0 ? Math.PI / 2 : 0, -Math.PI / 2),
      )
    : [
        { s: fine, lato: raggio },
        { s: fine, lato: -raggio },
      ]
  // Dal lato destro della testa si gira verso sinistra e si torna dai piedi.
  return [...cima, { s: inizio, lato: -raggio }, { s: inizio, lato: raggio }]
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
