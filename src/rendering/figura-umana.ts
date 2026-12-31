/** Punto del corpo: distanza dai piedi verso la testa e scostamento verso destra, in m. */
export type PuntoCorpo = { s: number; lato: number }
/** Parte sinistra e destra, viste da chi guarda. */
export type Coppia<T> = readonly [T, T]

/** Dove stanno le articolazioni: è tutto ciò che cambia da una posa all'altra. */
export type Scheletro = {
  piedi: Coppia<PuntoCorpo>
  ginocchia: Coppia<PuntoCorpo>
  anche: Coppia<PuntoCorpo>
  /** Attacco delle braccia. */
  spalle: Coppia<PuntoCorpo>
  gomiti: Coppia<PuntoCorpo>
  mani: Coppia<PuntoCorpo>
  /** Centro. */
  testa: PuntoCorpo
  /** Dove il collo entra nella maglia. */
  collo: PuntoCorpo
  /** Le braccia si disegnano sopra al busto. */
  bracciaDavanti: boolean
}

/** Spessori del corpo, in m: di arti e busto è metà della larghezza. */
export type Corporatura = {
  testa: { altezza: number; larghezza: number }
  /** Dalla cima della testa all'attaccatura dei capelli sulla fronte, in quota dell'altezza della testa. */
  taglio: number
  collo: number
  spalle: number
  vita: number
  fianchi: number
  braccio: { spalla: number; gomito: number; polso: number }
  /** Manica corta: fin dove arriva tra spalla e gomito, e quanto è larga. null: lunga fino al guanto. */
  manicaCorta: { quota: number; raggio: number } | null
  mano: number
  coscia: number
  ginocchio: number
  calzettone: { alto: number; caviglia: number }
  /** `interno` ed `esterno` partono dal centro del piede. */
  scarpa: { altezza: number; interno: number; esterno: number }
}

export type Materiale = 'pelle' | 'capelli' | 'maglia' | 'pantaloncini' | 'calzettoni' | 'scarpe' | 'guanti'

/** Un pezzo pieno della figura, nel sistema di coordinate `P`. */
export type PezzoIn<P> = {
  /** Unico nella figura e uguale in ogni posa. */
  parte: string
  materiale: Materiale
  /** Contorno chiuso e convesso, tranne busto e capelli. */
  contorno: P[]
  /** La fascia dal lato opposto alla luce; null se in questa posa non ce n'è. */
  ombra: P[] | null
}
export type Pezzo = PezzoIn<PuntoCorpo>

/** Larghezza della fascia in ombra di un pezzo tutto di traverso alla luce, in quota della sua. */
const QUOTA_OMBRA = 0.375
/** Lati con cui si approssima l'estremità arrotondata di un arto: sullo schermo un braccio è largo 4-6 px. */
const LATI_ESTREMITA = 4
const LATI_TESTA = 20
/** Quanto il mento è più stretto della fronte, in quota. */
const MENTO = 0.12
/** Di quanto l'attaccatura dei capelli scende ai lati, in quota dell'altezza della testa. */
const TEMPIE = 0.25
/** Punti con cui si approssima l'attaccatura, da destra a sinistra. */
const FRONTE = [0.7, 0.35, 0, -0.35, -0.7]
/** Fin dove arrivano i pantaloncini tra anca e ginocchio, e da dove partono i calzettoni tra ginocchio e caviglia. */
const ORLO = 0.72
const CIMA_CALZETTONE = 0.28
/** Metà della distanza tra i due centri della mano, in m. */
const MEZZA_MANO = 0.03

const LATI = [0, 1] as const
const NOMI = ['sinistra', 'destra'] as const

/**
 * Riveste uno scheletro: i pezzi nell'ordine di disegno, con la parte in ombra. `luce` è la direzione da cui arriva, di
 * modulo circa 1, nelle coordinate del corpo. Dipende solo da questi dati, quindi ogni posa ha la stessa corporatura.
 */
export function vesti(k: Scheletro, c: Corporatura, luce: PuntoCorpo): Pezzo[] {
  /** `da` e `a` danno l'asse del pezzo. */
  const pezzo = (parte: string, materiale: Materiale, contorno: PuntoCorpo[], da: PuntoCorpo, a: PuntoCorpo): Pezzo => ({
    parte,
    materiale,
    contorno,
    ombra: fasciaInOmbra(contorno, da, a, luce),
  })
  const arto = (parte: string, materiale: Materiale, da: PuntoCorpo, a: PuntoCorpo, raggioDa: number, raggioA: number) =>
    pezzo(parte, materiale, [...estremita(a, da, raggioA), ...estremita(da, a, raggioDa)], da, a)

  const gambe = LATI.flatMap((i) => {
    const [anca, ginocchio, piede, nome] = [k.anche[i], k.ginocchia[i], k.piedi[i], NOMI[i]]
    const { altezza, interno, esterno } = c.scarpa
    const caviglia = { s: piede.s + altezza, lato: piede.lato }
    const cima = tra(ginocchio, caviglia, CIMA_CALZETTONE)
    const suola = altezza / 2
    const [versoSinistra, versoDestra] = i === 0 ? [esterno, interno] : [interno, esterno]
    return [
      arto(`gamba ${nome}`, 'pelle', tra(anca, ginocchio, 0.4), cima, c.coscia * 0.9, c.ginocchio),
      // Orli netti: tondi coprirebbero la scarpa e, più sopra, il ginocchio
      pezzo(
        `calzettone ${nome}`,
        'calzettoni',
        [...estremita(cima, caviglia, c.calzettone.alto), ...taglioNetto(caviglia, cima, c.calzettone.caviglia)],
        caviglia,
        cima,
      ),
      arto(
        `scarpa ${nome}`,
        'scarpe',
        { s: piede.s + suola, lato: piede.lato - versoSinistra + suola },
        { s: piede.s + suola, lato: piede.lato + versoDestra - suola },
        suola,
        suola,
      ),
      pezzo(
        `pantaloncino ${nome}`,
        'pantaloncini',
        [...estremita(anca, ginocchio, c.coscia), ...taglioNetto(tra(anca, ginocchio, ORLO), anca, c.coscia)],
        tra(anca, ginocchio, ORLO),
        anca,
      ),
    ]
  })

  const [bacino, spalle] = [tra(...k.anche, 0.5), tra(...k.spalle, 0.5)]
  const altezzaBusto = Math.max(0.05, spalle.s - bacino.s)
  /** Quota 0 al bacino e 1 alle spalle, più `oltre` metri. */
  const nelBusto = (quota: number, lato: number, oltre = 0): PuntoCorpo => ({
    s: bacino.s + quota * altezzaBusto + oltre,
    lato: bacino.lato + (spalle.lato - bacino.lato) * quota + lato,
  })
  /** Contorno simmetrico, da metà profilo dall'alto in basso. */
  const simmetrico = (profilo: [quota: number, meta: number, oltre?: number][]) => [
    ...profilo.map(([quota, meta, oltre]) => nelBusto(quota, meta, oltre)),
    ...profilo.map(([quota, meta, oltre]) => nelBusto(quota, -meta, oltre)).reverse(),
  ]
  const tronco = [
    pezzo('bacino', 'pantaloncini', simmetrico([[0.12, c.fianchi], [-0.12, c.fianchi]]), bacino, spalle),
    pezzo(
      'busto',
      'maglia',
      simmetrico([
        [1, 0.07, 0.08],
        [1, 0.72 * c.spalle, 0.04],
        [0.93, c.spalle],
        [0.75, 0.98 * c.spalle],
        [0.35, c.vita],
        [0, c.fianchi],
      ]),
      bacino,
      spalle,
    ),
  ]

  const { altezza, larghezza } = c.testa
  const cima = { s: k.testa.s + altezza / 2, lato: k.testa.lato }
  const mento = { s: k.testa.s - altezza / 2, lato: k.testa.lato }
  const collo = pezzo(
    'collo',
    'pelle',
    [
      { s: k.testa.s - 0.35 * altezza, lato: k.testa.lato - c.collo },
      { s: k.testa.s - 0.35 * altezza, lato: k.testa.lato + c.collo },
      { s: k.collo.s - 0.05, lato: k.collo.lato + c.collo },
      { s: k.collo.s - 0.05, lato: k.collo.lato - c.collo },
    ],
    mento,
    cima,
  )
  const viso = Array.from({ length: LATI_TESTA }, (_, i): PuntoCorpo => {
    const angolo = (i / LATI_TESTA) * 2 * Math.PI
    const su = Math.cos(angolo)
    return { s: k.testa.s + (altezza / 2) * su, lato: k.testa.lato + (larghezza / 2) * Math.sin(angolo) * (1 + MENTO * Math.min(0, su)) }
  })
  /** Attaccatura dei capelli: un arco, più alto al centro della fronte. `u` va da -1 a 1. */
  const attaccatura = (u: number) => cima.s - altezza * (c.taglio + TEMPIE * u * u)
  const fronte = FRONTE.map((u) => ({ s: attaccatura(u), lato: k.testa.lato + (u * larghezza) / 2 }))
  const calotta = ritaglia(viso, (q) => q.s - attaccatura((q.lato - k.testa.lato) / (larghezza / 2)))
  // Dalla cima si scende a destra: la fronte sta dove si passa a sinistra
  const aSinistra = calotta.findIndex(({ lato }) => lato < k.testa.lato - 1e-9)
  const capelli = [...calotta.slice(0, aSinistra), ...fronte, ...calotta.slice(aSinistra)]
  const testa = [pezzo('viso', 'pelle', viso, mento, cima), pezzo('capelli', 'capelli', capelli, mento, cima)]

  const braccia = LATI.flatMap((i) => {
    const [spalla, gomito, mano, nome] = [k.spalle[i], k.gomiti[i], k.mani[i], NOMI[i]]
    const stoffa = c.manicaCorta ? 'pelle' : 'maglia'
    const { braccio: r, manicaCorta } = c
    return [
      arto(`avambraccio ${nome}`, stoffa, gomito, tra(gomito, mano, 0.9), r.gomito, r.polso),
      arto(`braccio ${nome}`, stoffa, spalla, gomito, r.spalla, r.gomito),
      ...(manicaCorta
        ? [arto(`manica ${nome}`, 'maglia', spalla, tra(spalla, gomito, manicaCorta.quota), manicaCorta.raggio, manicaCorta.raggio)]
        : []),
    ]
  })
  // Orientate come il corpo: l'avambraccio, quando la mano passa accanto alla spalla, si gira di colpo
  const mani = LATI.map((i) => {
    const { s, lato } = k.mani[i]
    return arto(
      `mano ${NOMI[i]}`,
      c.manicaCorta ? 'pelle' : 'guanti',
      { s: s - MEZZA_MANO, lato },
      { s: s + MEZZA_MANO, lato },
      c.mano,
      c.mano,
    )
  })

  return k.bracciaDavanti
    ? [...gambe, ...tronco, collo, ...braccia, ...testa, ...mani]
    : [...gambe, collo, ...braccia, ...tronco, ...testa, ...mani]
}

const tra = (a: PuntoCorpo, b: PuntoCorpo, quota: number): PuntoCorpo => ({
  s: a.s + (b.s - a.s) * quota,
  lato: a.lato + (b.lato - a.lato) * quota,
})

/** Mezzo cerchio attorno a `centro`, dalla parte opposta ad `altro`. */
function estremita(centro: PuntoCorpo, altro: PuntoCorpo, raggio: number): PuntoCorpo[] {
  const inizio = Math.atan2(centro.lato - altro.lato, centro.s - altro.s) - Math.PI / 2
  return Array.from({ length: LATI_ESTREMITA + 1 }, (_, i) => {
    const angolo = inizio + (Math.PI * i) / LATI_ESTREMITA
    return { s: centro.s + raggio * Math.cos(angolo), lato: centro.lato + raggio * Math.sin(angolo) }
  })
}

/** Come `estremita`, senza la parte tonda. */
function taglioNetto(centro: PuntoCorpo, altro: PuntoCorpo, raggio: number): PuntoCorpo[] {
  const punti = estremita(centro, altro, raggio)
  return [punti[0]!, punti.at(-1)!]
}

/** La parte di un contorno in cui `dentro` non è negativo. */
function ritaglia(contorno: readonly PuntoCorpo[], dentro: (p: PuntoCorpo) => number): PuntoCorpo[] {
  return contorno.flatMap((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    const [da, db] = [dentro(a), dentro(b)]
    const punti = da >= 0 ? [a] : []
    if (da >= 0 !== db >= 0) punti.push(tra(a, b, da / (da - db)))
    return punti
  })
}

/**
 * La fascia più scura, parallela all'asse, dal lato opposto alla luce. È larga in proporzione a quanto l'asse è di
 * traverso alla luce: quando il corpo ruota si stringe fino a zero e ricompare dall'altra parte, senza cambiare lato di
 * colpo.
 */
function fasciaInOmbra(contorno: PuntoCorpo[], da: PuntoCorpo, a: PuntoCorpo, luce: PuntoCorpo): PuntoCorpo[] | null {
  const lunghezza = Math.hypot(a.s - da.s, a.lato - da.lato)
  if (lunghezza < 1e-6) return null
  const normale = { s: -(a.lato - da.lato) / lunghezza, lato: (a.s - da.s) / lunghezza }
  const traverso = normale.s * luce.s + normale.lato * luce.lato
  const verso = traverso > 0 ? -1 : 1
  const lontananza = (p: PuntoCorpo) => verso * (p.s * normale.s + p.lato * normale.lato)
  const distanze = contorno.map(lontananza)
  const massima = Math.max(...distanze)
  const soglia = massima - (massima - Math.min(...distanze)) * QUOTA_OMBRA * Math.abs(traverso)
  const fascia = ritaglia(contorno, (p) => lontananza(p) - soglia)
  return fascia.length > 2 ? fascia : null
}
