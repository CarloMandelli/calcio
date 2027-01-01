# Architettura: indice

Leggi solo i file che servono. I numeri di sezione (§) citati in documenti, codice e card sono quelli della colonna "Contiene".

| File | Contiene | Quando leggerlo |
|---|---|---|
| [etichette.md](etichette.md) | Significato di **[V]**, **[S]**, **[P27]**, **[E30]**, **[CI29]** e simili | Quando serve sapere da dove viene una misura |
| [stack.md](stack.md) | §1: pacchetti, versioni esatte, alternative scartate, obiettivo di peso | Prima di toccare dipendenze o configurazione |
| [moduli.md](moduli.md) | §2: cartelle, responsabilità e import ammessi, interfacce, flusso, focus e "Tira" (#37). §7: input, rendering, piattaforma, stato leggibile dai test | Prima di scrivere codice, per ogni card |
| [moduli-schermate.md](moduli-schermate.md) | §2: modalità e punizioni a schermo (#16, #47); rifiniture (#51): tocchi a raffica, focus, geometria della scia | Schermate, pulsanti, focus, linee del campo, ordine di disegno, scia |
| [moduli-erba.md](moduli-erba.md) | §2, Erba (#60): strato del terreno, quando si rifà, costo | Prato, linee, ombra del pallone, ordine degli strati |
| [moduli-porta.md](moduli-porta.md) | §2, Porta (#62): pali, ombre, rete a riposo e rigonfiamento | Pali, traversa, rete, pallone in porta |
| [moduli-pubblico.md](moduli-pubblico.md) | §2, Pubblico (#58): figure pronte, ciclo di animazione, costo | Tribuna, esultanza, ciclo dei fotogrammi |
| [moduli-tuffo.md](moduli-tuffo.md) | §2, Tuffo, presa e rialzata (#66): tiro noto in anticipo, stacco, caduta, presa o respinta, ombra del portiere | Movimento del portiere, prese, scritta dopo una presa |
| [moduli-figure.md](moduli-figure.md) | §2, Portiere e barriera: aspetto (#59): forme, sagome, immagini pronte, contrasti, indicazioni per la #69 | Disegno di portiere e giocatori; prima della #69 |
| [fisica.md](fisica.md) | §3: coordinate e unità. §4: lancio, volo, contatti, passo ed esito. §6: seed | Simulazione, rimbalzi, esiti, casualità |
| [avversari.md](avversari.md) | §5: portiere, tuffo a tempo (D26), barriera, partenza delle punizioni | Comportamento di portiere e barriera |
| [test.md](test.md) | §8: unit test, difficoltà (S8), zona e tempi del portiere (D26), E2E | Prima di scrivere o cambiare un test |
| [test-erba.md](test-erba.md) | §8, Scena più realistica (#60): lettura del prato, definizioni di luminosità e contrasto, confronto con la 1.0.1, fluidità (S12.7) | Test di S12-S13; per il metodo di contrasti e fluidità, anche nelle altre card di scena |
| [test-porta.md](test-porta.md) | §8, Porta (#62): test e misure di S14 | Test di pali e rete |
| [test-pubblico.md](test-pubblico.md) | §8, Pubblico (#58): test e misure di S15, aiuti validi per tutta la scena | Test del pubblico; aiuti comuni ai test di scena |
| [test-tuffo.md](test-tuffo.md) | §8, Tuffo, presa e rialzata (#66): test di S16, limiti di D61 e D63 | Test del movimento del portiere |
| [test-figure.md](test-figure.md) | §8, Portiere e barriera: aspetto (#59): test di S17, lettura delle figure, limiti di D64 | Test di aspetto e sagome |
| [versione.md](versione.md) | §9: contratto npm, pubblicazione, numero di versione (S11) e hook di commit | Script npm, build, versione, `.githooks/` |
| [ci.md](ci.md) | §9: CI, divisione di WebKit, immagine di Playwright, durata degli E2E lunghi e di serie intere | `.github/workflows/`, job lenti, limiti di tempo dei test |
| [soglie.md](soglie.md) | §10: misure di S5, S6 e S8, prima e dopo il tuffo a tempo e S5.15; come regolare la difficoltà | Prima di cambiare parametri o difficoltà |
