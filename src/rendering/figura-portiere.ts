import type { Istantanea } from '../simulazione/tiro'

/** Punto nel piano verticale del portiere, in m. */
export type PuntoFigura = { x: number; y: number }

export type Parte = {
  nome: 'braccio' | 'gambe' | 'pantaloncini' | 'busto' | 'testa' | 'guanto' | 'guanti' | 'divisione'
  /** Contorno convesso; una `divisione` è solo una linea scura tra due punti. */
  contorno: PuntoFigura[]
}

type PortiereVisto = Pick<NonNullable<Istantanea['portiere']>, 'capsula' | 'posa'>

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

/** Spalle e piedi arrotondati. */
const RAGGIO_ANGOLI = 0.08
/** Lati con cui si approssima mezzo giro. */
const LATI_SEMICERCHIO = 16

/** Misure principali: `lunghezza` va dai piedi alla punta della capsula, `altezza` dai piedi alla cima della testa. */
export function misuraFigura({ capsula: { da, a, raggio }, posa }: PortiereVisto): {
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

/** Parti della figura nell'ordine di disegno, lungo l'asse della capsula e mai sotto terra (design §4). */
export function figuraPortiere(portiere: PortiereVisto): Parte[] {
  const { raggio } = portiere.capsula
  const { asse, base, lunghezza: L, altezza: H } = misuraFigura(portiere)
  const salita = Math.min(1, 2 * portiere.posa)
  const verso = (da: number, a: number) => da + (a - da) * salita

  const parte = (nome: Parte['nome'], punti: PuntoCorpo[]): Parte => ({
    nome,
    contorno: sopraTerra(
      punti.map(({ s, lato }) => ({ x: base.x + s * asse.x + lato * asse.y, y: base.y + s * asse.y - lato * asse.x })),
    ),
  })

  const lati = [-1, 1]
  const mani = lati.map((lato) => ({
    s: verso(MANO_AI_FIANCHI * H, L - raggio),
    lato: lato * verso(raggio + SPORGENZA_MANI, raggio - RIENTRO_BRACCIA),
  }))
  const braccia = lati.map((lato, i) =>
    parte('braccio', asta({ s: SPALLA * H, lato: lato * (raggio - RIENTRO_BRACCIA) }, mani[i]!, SPESSORE_BRACCIO / 2)),
  )

  const inizioGuanti = L - raggio - POLSO
  const guanti =
    salita < 1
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

  return [
    ...braccia,
    parte('gambe', fascia(0, FINE_GAMBE * H, raggio, 'inizio')),
    parte('divisione', [
      { s: 0, lato: 0 },
      { s: FINE_GAMBE * H, lato: 0 },
    ]),
    parte('pantaloncini', fascia(FINE_GAMBE * H, FINE_PANTALONCINI * H, raggio)),
    parte('busto', fascia(FINE_PANTALONCINI * H, H - CIMA_BUSTO, raggio, 'fine')),
    parte('testa', arco({ s: H - RAGGIO_TESTA, lato: 0 }, RAGGIO_TESTA, 0, 2 * Math.PI)),
    ...guanti,
  ]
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

/** Tratto del corpo a tutta larghezza, con gli angoli di un'estremità arrotondati. */
function fascia(inizio: number, fine: number, raggio: number, tonda?: 'inizio' | 'fine'): PuntoCorpo[] {
  const angoli = (s: number, verso: 1 | -1, arrotonda: boolean): PuntoCorpo[] =>
    [verso, -verso].flatMap((lato, i) =>
      arrotonda
        ? arco(
            { s: s - verso * RAGGIO_ANGOLI, lato: lato * (raggio - RAGGIO_ANGOLI) },
            RAGGIO_ANGOLI,
            (verso === 1 ? 0 : Math.PI) + (i === 0 ? Math.PI / 2 : 0),
            -Math.PI / 2,
          )
        : [{ s, lato: lato * raggio }],
    )
  // Dal lato destro della testa si gira verso sinistra e si torna dai piedi.
  return [...angoli(fine, 1, tonda === 'fine'), ...angoli(inizio, -1, tonda === 'inizio')]
}

/** Toglie da un contorno convesso ciò che è sotto terra: nei tuffi rasi il corpo è più largo della sua quota. */
function sopraTerra(contorno: PuntoFigura[]): PuntoFigura[] {
  return contorno.flatMap((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    const punti = a.y >= 0 ? [a] : []
    if (a.y >= 0 !== b.y >= 0) punti.push({ x: a.x + ((b.x - a.x) * a.y) / (a.y - b.y), y: 0 })
    return punti
  })
}
