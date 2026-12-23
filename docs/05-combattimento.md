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

## Fiato

Le mosse base costano 0, quindi si può sempre agire. Il Fiato si recupera dalla guaritrice, con oggetti, e 1 punto dopo ogni vittoria.

## Esperienza

Chi ha combattuto riceve l'esperienza piena, gli altri eroi in squadra la metà. Un eroe liberato nel prologo entra al livello di quello scelto.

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
- Esperienza per salire: livello × 20. Ogni nemico vale livello × 10 punti e livello × 3 monete, il doppio per il ragno.
- Il veleno resta dopo la battaglia, gli altri stati no.

I tre scontri obbligati del prologo sono provati con ognuno dei quattro eroi e la sola mossa base: in `tests/camp.test.ts` devono essere vinti almeno nell'85% dei casi.

Gli oggetti personali sono provati in `tests/relics.test.ts`. In `tests/village.test.ts` un gruppo di quattro, senza oggetti e allo stesso livello del nemico, vince tutti gli scontri fissi del villaggio: a pari livello sono facili.

Restano da simulare i capi. Da controllare nella tappa 6 la crescita: chi combatte sempre in prima fila può arrivare al livello 10 prima dei capi.
