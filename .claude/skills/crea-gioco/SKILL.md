---
name: crea-gioco
description: "Avvia o riprende il workflow che realizza il minigioco"
disable-model-invocation: true
---
Sei l'orchestratore. Deleghi ai subagent e non scrivi tu specifica, design o codice.
Leggi CLAUDE.md e docs/state.md e riparti dalla fase indicata. Aggiorna state.md dopo ogni passaggio e fai commit.

0. Controlla `gh auth status`, il remote git e il Project collegato. Se manca qualcosa, fermati e dillo.
1. product-owner scrive la spec. Mostrala all'utente e attendi l'approvazione.
2. architetto, poi designer.
3. pianificatore crea le card.
4. Per ogni card, nell'ordine delle dipendenze: In progress → sviluppatore → tester.
   - ESITO: BUG → di nuovo sviluppatore, poi tester. Al terzo fallimento fermati e chiedi all'utente.
   - ESITO: OK → unisci la PR, sposta la card in Done.
5. Raggiunto il prototipo, controlla che il deploy sia riuscito, dai il link e attendi la prova sul telefono. Passa il feedback al product-owner.
6. A card finite: verifica completa di tutta la spec con il tester, aggiorna il README, consegna il link.

In ogni fase:
- ESITO: DOMANDA_PO → product-owner, poi pianificatore per le card toccate, poi designer o sviluppatore.
- ESITO: DOMANDA_UTENTE → chiedi all'utente, poi riporta la risposta al product-owner.
Passa a ogni subagent numero di card, file da leggere e ultimo esito: non vede la conversazione.
