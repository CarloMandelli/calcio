import { creaCasuale } from '../comune/casuale'
import type { Vec3 } from '../comune/tipi'
import type { Proiezione } from './proiezione'

/** Colori del taglio, che i fili non cambiano in media (design §4, "Erba"). */
const STRISCIA_CHIARA = '#2E7D46'
const STRISCIA_SCURA = '#2A7341'
/** Due verdi più chiari e due più scuri del prato, uguali su tutte le strisce: si compensano. */
const FILI = [
  { colore: '#6FB95A', opacita: 0.42 },
  { colore: '#57A352', opacita: 0.42 },
  { colore: '#0F4526', opacita: 0.55 },
  { colore: '#17522D', opacita: 0.55 },
]

// Lunghezze in m
const LARGHEZZA_STRISCIA = 3
/** Più lontano le strisce sono più sottili di un pixel e farebbero solo sfarfallio. */
const FINE_STRISCE = -48
/** Oltre il pallone più lontano possibile. */
const INIZIO_STRISCE = 40
const META_PRATO = 200
const ALTEZZA_FILO = 0.055
const LARGHEZZA_FILO = 0.011
const DISTANZA_FILI = 0.021

// Minimi sullo schermo, in px
const ALTEZZA_MINIMA = 1.2
const LARGHEZZA_MINIMA = 0.7
const DISTANZA_MINIMA = 2

/** L'altezza varia a caso tra queste quote. */
const VARIAZIONE = { minima: 0.6, massima: 1.2 }
/** Spostamento massimo della punta di lato, in altezze del filo. */
const INCLINAZIONE = 0.45
/** Esponente con cui l'opacità segue la scala del suolo. */
const SFUMATURA = 1
/** Più tenui di così i fili non si vedono: non si disegnano. */
const FORZA_MINIMA = 0.05
/** Altezza, in px, delle fasce di fili con la stessa opacità, riempite insieme. */
const ALTEZZA_FASCIA = 6
/** Oltre il bordo inferiore, in px: da lì le punte entrano ancora nella scena. */
const MARGINE_SOTTO = 20
/** Costante e separato dal seed del tiro: a parità di scenario e formato il prato è sempre lo stesso (S13.5). */
const SEME = 20260

/** Strisce del taglio con i bordi netti e, sopra, i fili d'erba. Misure della scena in px CSS. */
export function disegnaPrato(ctx: CanvasRenderingContext2D, p: Proiezione, partenza: Vec3, larghezza: number, altezza: number): void {
  disegnaStrisce(ctx, p, larghezza, altezza)
  disegnaFili(ctx, p, p.scala({ ...partenza, y: 0 }), larghezza, altezza)
}

function disegnaStrisce(ctx: CanvasRenderingContext2D, p: Proiezione, larghezza: number, altezza: number): void {
  ctx.fillStyle = STRISCIA_CHIARA
  ctx.fillRect(0, p.yOrizzonte, larghezza, altezza - p.yOrizzonte)
  ctx.fillStyle = STRISCIA_SCURA
  for (let z = FINE_STRISCE; z < INIZIO_STRISCE; z += 2 * LARGHEZZA_STRISCIA) {
    const vicino = z + LARGHEZZA_STRISCIA
    const contorno = p.proiettaPoligono([
      { x: -META_PRATO, y: 0, z },
      { x: META_PRATO, y: 0, z },
      { x: META_PRATO, y: 0, z: vicino },
      { x: -META_PRATO, y: 0, z: vicino },
    ])
    ctx.beginPath()
    for (const { x, y } of contorno) ctx.lineTo(x, y)
    ctx.fill()
  }
}

/** Per righe, dall'orizzonte in giù: opachi dal pallone in poi, sempre più tenui verso la porta. */
function disegnaFili(ctx: CanvasRenderingContext2D, p: Proiezione, scalaPallone: number, larghezza: number, altezza: number): void {
  const casuale = creaCasuale(SEME)
  ctx.save()
  let y = p.yOrizzonte + DISTANZA_MINIMA
  while (y < altezza + MARGINE_SOTTO) {
    const scala = p.scalaSuolo(y)
    const distanza = Math.max(DISTANZA_MINIMA, DISTANZA_FILI * scala)
    const forza = Math.min(1, (scala / scalaPallone) ** SFUMATURA)
    if (forza < FORZA_MINIMA) {
      y += distanza
      continue
    }
    // Per ogni colore, le coordinate dei triangoli una di seguito all'altra: sono decine di migliaia
    const triangoli: number[][] = FILI.map(() => [])
    const fine = y + Math.max(distanza, ALTEZZA_FASCIA)
    for (; y < fine; y += distanza) aggiungiRiga(triangoli, casuale, y, scala, distanza, larghezza)
    FILI.forEach(({ colore, opacita }, i) => {
      ctx.globalAlpha = forza * opacita
      ctx.fillStyle = colore
      riempiTriangoli(ctx, triangoli[i]!)
    })
  }
  ctx.restore()
}

function aggiungiRiga(triangoli: number[][], casuale: () => number, y: number, scala: number, distanza: number, larghezza: number): void {
  const meta = Math.max(LARGHEZZA_MINIMA, LARGHEZZA_FILO * scala) / 2
  let ordine = 0
  let filo = 0
  for (let x = -distanza; x < larghezza + distanza; x += distanza) {
    const base = { x: x + casuale() * distanza, y: y + casuale() * distanza }
    const quota = VARIAZIONE.minima + (VARIAZIONE.massima - VARIAZIONE.minima) * casuale()
    const altezza = Math.max(ALTEZZA_MINIMA, ALTEZZA_FILO * scala * quota)
    const pendenza = (casuale() * 2 - 1) * INCLINAZIONE * altezza
    // Ogni quattro fili uno per colore: tutti a caso farebbero macchie chiare, in ordine fisso delle diagonali
    if (filo % 4 === 0) ordine = Math.floor(casuale() * 8)
    const colore = ((ordine < 4 ? filo : -filo) + ordine) & 3
    filo++
    triangoli[colore]!.push(base.x - meta, base.y, base.x + pendenza, base.y - altezza, base.x + meta, base.y)
  }
}

function riempiTriangoli(ctx: CanvasRenderingContext2D, t: readonly number[]): void {
  ctx.beginPath()
  for (let i = 0; i < t.length; i += 6) {
    ctx.moveTo(t[i]!, t[i + 1]!)
    ctx.lineTo(t[i + 2]!, t[i + 3]!)
    ctx.lineTo(t[i + 4]!, t[i + 5]!)
  }
  ctx.fill()
}
