import type { Proiezione, Punto } from './proiezione'

/** Misure della porta e del pallone, in m, e gravità: arrivano dalla fisica, che il disegno non importa. */
export type MisureCampo = {
  larghezzaPorta: number
  altezzaPorta: number
  raggioPalo: number
  raggioPallone: number
  distanzaRigore: number
  /** Distanza dalla porta oltre la quale un pallone che torna indietro chiude il tiro. */
  distanzaRitorno: number
  gravita: number
}

export const PROFONDITA_RETE = 1.5

/** Pali e traversa sembrano tondi: luce da sinistra e dall'alto, poi passaggio e ombra (design §4, "Porta"). */
const TINTE = {
  normali: { luce: '#FFFFFF', passaggio: '#B9C6D3', ombra: '#7F8FA1' },
  colpiti: { luce: '#FFC53D', passaggio: '#D99A1E', ombra: '#A87212' },
}
/** Dove cominciano le fasce scure, in quote dello spessore da sinistra o dall'alto. La luce non può restringersi: solo lei ha 3:1 sul prato. */
const INIZIO_PASSAGGIO = 0.68
const INIZIO_OMBRA = 0.8
/** In px. */
const SPESSORE_MINIMO = 3

/** Ombre dei pali sul prato: la punta rispetto alla base, in m. Il colore non è quello dell'ombra del pallone. */
const OMBRA_A_TERRA = { colore: '#0A2815', opacita: 0.5, punta: { x: 1.4, z: -1.4 }, spessoreMinimo: 1.5 }

/** Assi di pali e traversa: le misure della porta sono interne. */
export function assiPorta({ larghezzaPorta, altezzaPorta, raggioPalo }: MisureCampo): { x: number; y: number } {
  return { x: larghezzaPorta / 2 + raggioPalo, y: altezzaPorta + raggioPalo }
}

export function disegnaPali(ctx: CanvasRenderingContext2D, p: Proiezione, misure: MisureCampo, colpiti: boolean): void {
  const { x, y } = assiPorta(misure)
  const [baseSinistra, altoSinistra, altoDestra, baseDestra] = [
    p.proietta({ x: -x, y: 0, z: 0 }),
    p.proietta({ x: -x, y, z: 0 }),
    p.proietta({ x, y, z: 0 }),
    p.proietta({ x, y: 0, z: 0 }),
  ] as const
  const spessore = Math.max(SPESSORE_MINIMO, 2 * misure.raggioPalo * p.scala({ x: 0, y: 0, z: 0 }))
  const tinte = colpiti ? TINTE.colpiti : TINTE.normali

  ctx.save()
  const tratto = (colore: string, larghezza: number, ...linee: Punto[][]) => {
    ctx.beginPath()
    for (const linea of linee) linea.forEach((q, i) => (i === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y)))
    ctx.strokeStyle = colore
    ctx.lineWidth = larghezza
    ctx.stroke()
  }
  ctx.lineJoin = 'round'
  tratto(tinte.luce, spessore, [baseSinistra, altoSinistra, altoDestra, baseDestra])

  /** Fascia tra due quote dello spessore, a destra nei pali e in basso nella traversa. */
  const fascia = (colore: string, da: number, a: number) => {
    const s = ((da + a) / 2 - 0.5) * spessore
    const sposta = (q: Punto, dx: number, dy: number) => ({ x: q.x + dx, y: q.y + dy })
    tratto(
      colore,
      (a - da) * spessore,
      [sposta(baseSinistra, s, 0), sposta(altoSinistra, s, s), sposta(altoDestra, s, s)],
      [sposta(baseDestra, s, 0), sposta(altoDestra, s, 0)],
    )
  }
  ctx.lineJoin = 'miter'
  // Il passaggio continua un po' sotto l'ombra: tra le due non resta una fessura chiara
  fascia(tinte.passaggio, INIZIO_PASSAGGIO, INIZIO_OMBRA + 0.02)
  fascia(tinte.ombra, INIZIO_OMBRA, 1)
  // Il canvas conserva le impostazioni: il disegno successivo non deve ereditarle
  ctx.restore()
}

/** A terra dietro la porta, larghe come i pali; la traversa non ne ha, sembrerebbe una linea del campo. */
export function disegnaOmbrePali(ctx: CanvasRenderingContext2D, p: Proiezione, misure: MisureCampo): void {
  const { colore, opacita, punta, spessoreMinimo } = OMBRA_A_TERRA
  const lunghezza = Math.hypot(punta.x, punta.z)
  const lato = { x: (-punta.z / lunghezza) * misure.raggioPalo, z: (punta.x / lunghezza) * misure.raggioPalo }
  const { x } = assiPorta(misure)
  ctx.save()
  ctx.globalAlpha = opacita
  ctx.fillStyle = colore
  for (const palo of [-x, x]) {
    const estremi = [
      { x: palo, y: 0, z: 0 },
      { x: palo + punta.x, y: 0, z: punta.z },
    ] as const
    const [base, fine] = [p.proietta(estremi[0]), p.proietta(estremi[1])]
    const lungo = Math.hypot(fine.x - base.x, fine.y - base.y)
    /** Perpendicolare alla striscia, sullo schermo. */
    const n = { x: -(fine.y - base.y) / lungo, y: (fine.x - base.x) / lungo }
    const [allaBase, allaFine] = estremi.map((q) => {
      const centro = p.proietta(q)
      const bordo = p.proietta({ x: q.x + lato.x, y: 0, z: q.z + lato.z })
      const mezzo = Math.max(spessoreMinimo / 2, Math.abs((bordo.x - centro.x) * n.x + (bordo.y - centro.y) * n.y))
      return [-mezzo, mezzo].map((d) => ({ x: centro.x + d * n.x, y: centro.y + d * n.y })) as [Punto, Punto]
    }) as [[Punto, Punto], [Punto, Punto]]
    ctx.beginPath()
    for (const q of [allaBase[0], allaBase[1], allaFine[1], allaFine[0]]) ctx.lineTo(q.x, q.y)
    ctx.fill()
  }
  ctx.restore()
}
