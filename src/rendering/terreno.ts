/** Ciò che sul campo sta fermo, prato e linee: si disegna una volta e poi si copia a ogni fotogramma. */
export type Terreno = {
  /**
   * Copia il terreno sulla scena; prima lo ridisegna se la chiave è cambiata. `cima` è la prima riga del terreno, in
   * pixel. `disegna` usa le stesse coordinate della scena.
   */
  copia(ctx: CanvasRenderingContext2D, cima: number, chiave: string, disegna: (ctx: CanvasRenderingContext2D) => void): void
}

/** Il canvas arriva da fuori: in Node non c'è `document`. Si crea solo quando serve. */
export function creaTerreno(creaCanvas: () => HTMLCanvasElement): Terreno {
  let canvas: HTMLCanvasElement | null = null
  let disegnata: string | null = null

  return {
    copia(ctx, cima, chiave, disegna) {
      canvas ??= creaCanvas()
      if (chiave !== disegnata) {
        const nascosto = canvas.getContext('2d')
        if (!nascosto) return disegna(ctx)
        // Assegnare le misure, anche uguali, svuota il canvas e ne azzera le impostazioni
        canvas.width = ctx.canvas.width
        canvas.height = ctx.canvas.height - cima
        const { a, b, c, d, e, f } = ctx.getTransform()
        nascosto.setTransform(a, b, c, d, e, f - cima)
        disegna(nascosto)
        disegnata = chiave
      }
      // Pixel su pixel: una copia in scala sfocherebbe i fili
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(canvas, 0, cima)
      ctx.restore()
    },
  }
}
