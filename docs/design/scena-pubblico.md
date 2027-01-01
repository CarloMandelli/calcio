# Design, §4, pubblico

### Pubblico
Copre S15 e S12, con gli stessi valori per rigori e punizioni e in ogni formato, tranne l'altezza del parapetto. Tecnica, ciclo dei fotogrammi e ordine degli strati sono in architettura §2, "Pubblico (#58)". Tutti i valori sono quelli misurati sul prototipo; **solo il parapetto è nuovo**.

**Aspetto**

| Valore | Scelta |
|---|---|
| Abiti, 10 colori | `#2C3E5C`, `#5C2B33`, `#2E4B3E`, `#4A3A5C`, `#5E4530`, `#3A4854`, `#1E2A3A`, `#55524C`, `#264C58`, `#6A3B34` |
| Pelli | `#A87858`, `#98694A`, `#7C5138`, `#5A3A28` |
| Capelli | `#1C1714`, `#2E2018`, `#4A3322`, `#5A5650`, `#241C1A` |
| Berretti | A circa il 15% degli spettatori, con i colori degli abiti |
| Fondo, tra una persona e l'altra | `#1A2838` |
| Buio verso l'alto | `#0A121C`, opacità da 0,14 in basso a 0,42 in alto, su persone e fondo |
| Ombra sulle figure | `#080E16` sulla metà destra: 0,38 sul busto, 0,28 sul viso. Nessuna luce aggiunta |
| Testa, capelli compresi | 0,25 m di larghezza, 0,30 di altezza |
| Spalle | 0,42-0,48 m |
| Distanza tra i posti | 0,56 m, con scarto a caso fino a 0,08 m di lato e 0,07 in altezza; file alterne sfalsate di mezzo posto |
| Gradino tra le file | 0,50 m in altezza, 0,80 m in profondità |
| Altezza della tribuna | 5 m |
| **Parapetto** | `#22384D`, con il bordo superiore `#3A5068` da 1 px. Alto 0,44 m nei rigori e 0,26 m nelle punizioni sopra l'orizzonte del prato |

**Movimento**

| Valore | Scelta |
|---|---|
| Ondeggiare | 78% degli spettatori, 1,1-1,9 px in tutto, solo di lato, un ciclo ogni 2,4-4,2 s; ognuno con il proprio ritmo |
| Inizio dell'esultanza | Dopo 0,02-0,22 s dalla comparsa dell'esito, diverso per ognuno |
| Braccia alzate | 92% degli spettatori, su in 0,25 s |
| Saltelli | Tutti, da 0 a 0,35 s dopo le braccia; alti 0,16-0,36 m, tra 3,5 e 9 px; uno ogni 0,46-0,64 s |
| Ritmo del disegno | 12 al secondo mentre ondeggia, 20 nell'esultanza |

- **Colori.** Si leggono persone diverse, ma il pubblico resta un fondo scuro: pallone, maglia e porta sono sempre più chiari. Non si schiariscono abiti o visi: la rete è a 2,17 su un minimo di 2.
- **Proporzioni.** Testa e spalle bastano a riconoscere una persona. Non si disegnano occhi, bocche o altri dettagli, che a questa scala sarebbero rumore.
- **Ondeggiamento.** Si avverte senza attirare l'occhio. Non si aumenta: la variazione di luminosità è all'8,9% su un massimo del 10%.
- **Esultanza.** Si riconosce dalla forma, braccia in alto e profilo mosso contro il cielo, e non da luci o colori. Un 8% tiene le braccia abbassate ma saltella: la folla non sembra copiata.
- **Orlo superiore: va bene così.** Il fondo finisce con una linea diritta e l'ultima fila di teste la interrompe appena. Il cielo, più chiaro e azzurro, la stacca (circa 1,5:1): è un confine tranquillo e non serve altro. Nell'esultanza braccia e teste lo superano, ed è il momento in cui il gol si nota di più. Niente tetto, ringhiera, luci o sfumatura.
- **Passaggio al prato: si aggiunge il parapetto.** Nel prototipo le persone sembrano spuntare dall'erba: l'orizzonte taglia la fila più bassa al mento nei rigori e ne lascia solo la cima delle teste, 2-5 px, nelle punizioni. Un muretto semplice spiega il taglio e separa il pubblico dal verde.
  - **Altezza.** Copre per intero la fila tagliata e finisce appena sotto i visi della successiva. Servono due valori perché l'orizzonte è a 1,8 m nei rigori e a 3,0 m nelle punizioni. Sullo schermo è alto circa 9-11 px nei rigori e 5-7 nelle punizioni.
  - **Disegno.** Va da un bordo all'altro della scena, fino all'orizzonte, con il lato alto su un pixel intero. Si disegna nello strato del pubblico, dopo gli spettatori e dopo il buio: i suoi colori restano esatti. Sta quindi dietro a porta, rete e figure e non copre il prato.
  - È fermo, liscio, senza scritte, cartelloni o pannelli. Durante l'esultanza le teste della fila coperta spuntano da dietro: è corretto.
  - Non è una zona vuota della tribuna: S15.1 si controlla sopra il parapetto.
- **Prato dietro la porta: va bene così.** Comincia di netto sotto il parapetto, senza sfumature, ombre della tribuna o pista.
- **Punizioni laterali.** La tribuna resta parallela allo schermo e più bassa che nei rigori, perché la visuale è più alta. Si accetta: sopra il parapetto restano quattro file di teste, e alzarla toglierebbe cielo e aumenterebbe il costo.

**Se cambia un valore** si rimisura nei quattro formati, in un rigore e in una punizione da ciascuna zona, in Chromium e WebKit:

| Cambia | Si rimisura |
|---|---|
| Colori, ombre o buio | S15.3, S15.13-S15.15, S14.4 |
| Proporzioni, posti o altezza | S15.1, S15.13-S15.15, S15.17, S15.19 |
| Ondeggiamento | S15.5, S15.10, S15.15 |
| Esultanza | S15.7, S15.10, S15.13-S15.15, S15.17 |
| Parapetto, quindi anche ora | S15.13-S15.15, S14.4 |

Il parapetto ha una luminanza di 0,037 (0,076 il bordo), sotto lo 0,118 del punto già misurato: i contrasti non dovrebbero peggiorare. La variazione di luminosità invece va misurata, perché cambia la parte mobile di ogni riquadro. Se superasse il 10%, si toglie il parapetto e si torna al prototipo, già misurato: non si ritoccano colori o movimento.
