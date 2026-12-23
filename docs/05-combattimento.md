# Combattimento

Uno contro uno, a turni. Combattono direttamente gli eroi: uno è in campo, gli altri aspettano il cambio. Tutti i numeri sono provvisori.

## Turno

Entra per primo l'eroe in testa al gruppo; se è KO, il successivo.

1. Il giocatore sceglie: **Mossa, Oggetto, Cambio, Fuga**.
2. Oggetto, Cambio e Fuga si risolvono prima delle mosse. Poi agisce chi ha più Velocità; a parità decide un d20.
3. A fine turno si applicano gli stati.

Cambiare eroe consuma il turno. Se un eroe va KO, il sostituto entra gratis.
Dai capi non si può fuggire. Altrove la fuga riesce con d20 + Velocità ≥ 10 + Velocità del nemico.

## Colpire

**d20 + Mira ≥ Difesa del bersaglio**

| Dado | Effetto |
|---|---|
| 20 naturale | Colpisce sempre, i dadi di danno raddoppiano |
| 1 naturale | Manca sempre, con un messaggio buffo |

## Danno

**(dado della mossa + Potere) × efficacia**, arrotondato, minimo 1.

## Essenze

Efficacia ×1,5 se forte, ×0,75 se debole, ×1 negli altri casi.

| Attaccante | Forte contro | Debole contro |
|---|---|---|
| Brace (Axel) | Rovo | Ossa |
| Acciaio (Ludo) | Ossa | Miasma |
| Astro (Sigrid) | Miasma | Rovo |
| Ombra (Esau) | - | - |
| Rovo | Astro | Brace |
| Ossa | Brace | Acciaio |
| Miasma | Acciaio | Astro |

Esau non ha vantaggi né punti deboli: è la scelta iniziale più equilibrata. I cultisti comuni non hanno essenza: contro di loro tutto vale ×1.

## Stati

Un solo stato negativo alla volta. Nascosto è un vantaggio e non conta.

| Stato | Effetto | Fine |
|---|---|---|
| Avvelenato | -1/10 dei PF massimi a fine turno | Oggetto o guaritrice |
| In fiamme | 1d4 danni a fine turno | 3 turni |
| Spaventato | -3 a colpire | 2 turni |
| Avvinghiato | Niente cambio né fuga | d20 ≥ 12 a fine turno |
| Nascosto | Il nemico ha -5 a colpire | Al primo attacco di chi è nascosto |

## Capi

Le meccaniche di capi e Bandecus sono in [07-nemici](07-nemici.md). Il riquadro del nemico mostra la sua essenza e a che punto è la meccanica: turni alla prossima tinta, danni in conto, rovi vivi o spezzati, fiato trattenuto.

**Soffio di Miasma.** Non tira per colpire: colpisce sempre chi è in campo, con **4d8 + Potere** di essenza Miasma.

| Chi è in campo | Danno |
|---|---|
| Sigrid | ×0,75 |
| Esau, Axel | ×1 |
| Ludo | ×1,5 |
| Chi è Nascosto | Dimezzato, oltre all'essenza |

Il cambio si risolve prima del Soffio, quindi il turno di preavviso basta. Anche Dietro il Muretto arriva in tempo: Ludo è più veloce di Bandecus.

## Fiato

Le mosse base costano 0, quindi si può sempre agire. Il Fiato si recupera dalla guaritrice, con oggetti, e 1 punto dopo ogni vittoria.

## Esperienza

Per salire servono **livello × 40** punti. Il livello massimo è 12.
Ogni nemico vale livello × 10 punti e livello × 3 monete: il doppio per il ragno. I tre capi danno il sestuplo dei punti e il quadruplo delle monete.

Chi ha combattuto riceve l'esperienza piena, gli altri eroi in squadra la metà. Chi è KO non riceve nulla. Fanno eccezione i tre capi: l'esperienza va piena a tutta la squadra, KO compresi, senza rialzare chi è a terra. Un eroe liberato nel prologo entra al livello di quello scelto.

## Sconfitta

Quando tutta la squadra è KO, il gruppo si risveglia da Nonna Ortica, curato e con il 10% di monete in meno. Sigilli e oggetti restano.
Nel prologo si riparte invece dall'ultimo compagno liberato, senza perdere nulla.

## Prima verifica dei numeri

Simulazione del 2026-12-23: un eroe da solo, solo mossa base, senza efficacia, Fiato, stati, oggetti o cambi.

- Livello 3 contro creatura normale: circa 96% di vittorie in 3-4 turni.
- Dal livello 7 il dado delle creature era 2d6 e i danni crescevano troppo: portato a 1d10.
- Un capo di pari livello non si batte in modo affidabile con un solo eroe e la sola mossa base. È voluto: servono squadra, mosse forti ed essenze giuste.

- Prologo: contro il primo novizio (livello 1) l'eroe da solo vince quasi sempre. Contro il Predicatore vince da solo nell'84-90% dei casi, senza contare la sua abilità, e a quel punto ha già due compagni.

## Tappa 2

`tests/balance.test.ts` gioca migliaia di battaglie con le regole vere, mosse e stati compresi, contro tutte le creature.

- Il malus di essenza era ×0,5: chi era in svantaggio vinceva fino al 4% delle volte. Portato a ×0,75.
- Esperienza per salire: livello × 20, raddoppiata nella tappa 5.
- Il veleno resta dopo la battaglia, gli altri stati no.

I tre scontri obbligati del prologo sono provati con ognuno dei quattro eroi e la sola mossa base: in `tests/camp.test.ts` devono essere vinti almeno nell'85% dei casi.

Gli oggetti personali sono provati in `tests/relics.test.ts`. In `tests/village.test.ts` un gruppo di quattro, senza oggetti e allo stesso livello del nemico, vince tutti gli scontri fissi del villaggio: a pari livello sono facili.

## Tappa 5

`tests/simulator.ts` gioca le battaglie con il gruppo di quattro, con e senza oggetti personali, e segue la crescita lungo la partita. Prova due modi di giocare: sempre la mossa più forte, oppure essenze, cambi e infusi usati bene.

Vittorie su 1000 scontri a pari livello, cioè gruppo allo stesso livello del nemico:

| Scontro | Mossa più forte | Con oggetti | Gioco attento | Con oggetti |
|---|---|---|---|---|
| Indaco 6 / 8 / 10 | 93 / 81 / 86% | 98 / 92 / 96% | 100 / 98 / 98% | 100 / 99 / 100% |
| Contabile 6 / 8 / 10 | 94 / 79 / 90% | 99 / 94 / 98% | 96 / 86 / 93% | 100 / 96 / 98% |
| Gramigna 6 / 8 / 10 | 85 / 75 / 55% | 95 / 90 / 84% | 99 / 97 / 96% | 100 / 100 / 99% |
| Bandecus 12, gruppo a 12 | 93% | 98% | 93% | 98% |
| Bandecus 12, gruppo a 11 | 70% | 88% | 73% | 89% |
| Bandecus 12, gruppo a 10 | 39% | 71% | 40% | 73% |

Partita di fila con gli oggetti ritrovati, due incontri nell'erba per zona e nessun allenamento in più, giocando sempre la mossa più forte:

| | Primo capo | Secondo | Terzo | Bandecus |
|---|---|---|---|---|
| Livello medio del gruppo | 7 | 8 | 9,4 | 11 |
| Vinti al primo tentativo | 98-100% | 91-96% | 91-92% | 87-91% |


- Esperienza per salire portata a livello × 40: con × 20 chi combatteva sempre in prima fila arrivava al livello 10 prima dei capi.
- Esperienza dei capi piena per tutta la squadra e portata a livello × 60: prima il gruppo arrivava a Bandecus tra i livelli 8 e 9 e vinceva di rado.
