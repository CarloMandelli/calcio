# Design, §1 e §10, principi e stile

Fonti: `docs/spec.md` e `docs/architettura/`. Aggiornato il 2026-12-30 dopo punizioni e scelta della modalità (#16), rete esterna, bordo della barriera e linee (#47), tuffo a tempo del portiere (D26), invito con l'indirizzo (#55), numero di versione (S11), erba (#60, S12-S13), porta (#62, S14) e pubblico (#58, S15); il 2026-12-31 con caduta, presa e rialzata del portiere (#66, S16) e aspetto di portiere e barriera (#59, S17.1-S17.12). Le misure sono in px CSS, le distanze di scena in metri. I testi tra virgolette sono esatti. **[P]** indica ciò che faceva parte del prototipo, ormai concluso.

## 1. Principi

- La scena sta in alto, i comandi in basso, dove arriva il pollice di entrambe le mani.
- Un solo gesto alla volta: prima il punto sul pallone, poi la pressione su "Tira".
- La visuale è dietro al pallone e guarda il centro della porta. Pallone e centro della porta sono quindi sempre sulla stessa verticale: si capisce dove andrebbe un tiro centrale senza un comando di mira.
- Nessuna informazione è affidata al solo colore.

## 10. Stile

- Caratteri di sistema: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; per l'indirizzo `ui-monospace, Menlo, monospace`. Interlinea 1,25.
- Cifre della potenza con `font-variant-numeric: tabular-nums`, per non far ballare il testo.
- Icone e disegni: SVG scritti nel codice, tratto pieno, senza sfumature. Nessuna immagine, font o risorsa esterna (D14).
- Nessun logo, marchio, stemma, nome di squadra o di giocatore.
- Scena: illustrazione curata, di sera (D37). La trama serve a riconoscere i materiali e resta più tenue di ciò che si deve seguire: pallone, linee, portiere e barriera. Il pubblico è la parte più scura e meno accesa.
- Colori come variabili CSS in `stile.css`; i valori della scena in un solo punto di `rendering`, quelli di strisce e fili in `rendering/prato.ts`, quelli di pali e ombre in `rendering/porta.ts`, forma e rigonfiamento della rete in `rendering/rete.ts`, colori del pubblico e parapetto in `rendering/figura-pubblico.ts`, posti e movimento in `rendering/pubblico.ts`, corporatura, tinte e giocatori in `rendering/aspetto-figure.ts`.
- Colori riservati, perché i test li riconoscono: `#FFC53D` nella scena solo per maglia e calzettoni in luce e per i segnali dorati di "Palo" e "Barriera"; `#F4F6F8` come riempimento solo per il pallone; `#0B2A16` solo per le ombre a terra.
