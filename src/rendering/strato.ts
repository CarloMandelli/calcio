/** Rettangolo della scena, in pixel interi. */
export type Area = { x: number; y: number; larghezza: number; altezza: number }

/** Una parte ferma della scena, come il terreno o la rete a riposo: si disegna una volta e poi si copia a ogni fotogramma. */
export type Strato = {
  /**
   * Copia lo strato sulla scena, dove dice `area`; prima lo ridisegna se la chiave è cambiata. `disegna` usa le stesse
   * coordinate della scena.
   */
  copia(ctx: CanvasRenderingContext2D, area: Area, chiave: string, disegna: (ctx: CanvasRenderingContext2D) => void): void
}

/** Il canvas arriva da fuori: in Node non c'è `document`. Si crea solo quando serve. */
export function creaStrato(creaCanvas: () => HTMLCanvasElement): Strato {
  let canvas: HTMLCanvasElement | null = null
  let disegnata: string | null = null

  return {
    copia(ctx, area, chiave, disegna) {
      canvas ??= creaCanvas()
      if (chiave !== disegnata) {
        const nascosto = canvas.getContext('2d')
        if (!nascosto) return disegna(ctx)
        // Assegnare le misure ricrea il canvas: per chi cambia più volte al secondo basta svuotarlo
        if (canvas.width !== area.larghezza || canvas.height !== area.altezza) {
          canvas.width = area.larghezza
          canvas.height = area.altezza
        } else {
          nascosto.setTransform(1, 0, 0, 1, 0, 0)
          nascosto.clearRect(0, 0, area.larghezza, area.altezza)
        }
        const { a, b, c, d, e, f } = ctx.getTransform()
        nascosto.setTransform(a, b, c, d, e - area.x, f - area.y)
        disegna(nascosto)
        disegnata = chiave
      }
      // Pixel su pixel: una copia in scala sfocherebbe fili d'erba e rete
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(canvas, area.x, area.y)
      ctx.restore()
    },
  }
}
