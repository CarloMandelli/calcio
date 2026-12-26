/** Pagina iniziale provvisoria: solo il titolo, finché non esiste la schermata di tiro. */
export function mostraPaginaIniziale(radice: HTMLElement): void {
  const gioco = document.createElement('main')
  gioco.id = 'gioco'
  gioco.append(crea('h1', 'Punizioni e rigori'))
  radice.replaceChildren(gioco)
}

export function mostraInvitoTelefono(radice: HTMLElement): void {
  const invito = document.createElement('main')
  invito.id = 'invito-telefono'
  invito.append(
    crea('h1', 'Apri il gioco dal telefono'),
    crea('p', 'Questo gioco funziona solo su smartphone.'),
  )
  radice.replaceChildren(invito)
}

function crea(etichetta: 'h1' | 'p', testo: string): HTMLElement {
  const elemento = document.createElement(etichetta)
  elemento.textContent = testo
  return elemento
}
