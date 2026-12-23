# Mappa: Rovoscuro

Una mappa continua di **96 × 100 tile** da 16 px, pensata come un dungeon all'aperto: il villaggio occupa le 50 righe in alto, il prologo le 50 in basso, al centro. Un canale secco attraversa il villaggio da nord-ovest a sud-est e fa da riferimento per orientarsi. Un secondo tratto passa sotto il Ponte Rotto.

Si entra nel villaggio dallo sbarramento a nord della casa di Nonna Ortica: servono quattro eroi e aver parlato con lei.

```
   [Cimitero a Terrazze]        [Serra Grande]
             |                        |
             |                =PORTA DI PIETRA=
             |                        |
   [Frutteto Storto]---[Piazza del Pozzo]---[Tintorie]
                              |                |
          [Casa di Nonna Ortica]       [Mulino Sommerso]
                              |                |
                        [Ponte Rotto]----------+
                              |
                   [Campo della Congrega]
```

| Zona | Livello | Nemici | Contenuto |
|---|---|---|---|
| Campo della Congrega | 1-3 | Cultisti, arbusti | Prologo: tre prigionieri |
| Ponte Rotto | 3 | Arbusti | Passaggio verso il villaggio |
| Casa di Nonna Ortica | - | Nessuno | Cure, negozio, ritorno dopo la sconfitta |
| Piazza del Pozzo | 3-4 | Cultisti, incontri misti | Snodo centrale, cartelli |
| Frutteto Storto | 4-5 | Arbusti, ragni | Arco di Perin (Ludo) |
| Tintorie | 5-6 | Cultisti, arbusti | Mastro Indaco, bastone di Axel |
| Mulino Sommerso | 6-7 | Cultisti, non morti | Il Contabile, teschio di Esau |
| Cimitero a Terrazze | 7-8 | Non morti, arbusti | Suor Gramigna, spada Artiglio (Sigrid) |
| Serra Grande | 10-12 | Tutti | Bandecus |

Nel villaggio si entra in 9 rovine: 4 in Piazza, 2 nel Frutteto, 2 alle Tintorie e il mulino. Nel prologo ci sono la cantina e la casa di Nonna Ortica. Dieci casse contengono monete o oggetti, una volta sola.

## Scorciatoie

I rovi si tagliano da un lato solo, poi il passaggio resta aperto.

| Collega | Si apre da |
|---|---|
| Cimitero e Piazza | Cimitero |
| Frutteto e strada del ponte | Frutteto |
| Mulino e strada del ponte | Mulino |

## Porta di Pietra

Un'enorme porta chiude il sentiero a nord della Piazza, l'unico accesso alla Serra Grande. Ha tre incavi, uno per sigillo, che si illuminano man mano. Si vede già dai primi minuti: l'obiettivo è chiaro da subito.

I quattro stati, da 0 a 3 sigilli, sono disegnati. Fino alla tappa 5 la porta resta ferma a 0.

| Sigillo | Capo | Zona |
|---|---|---|
| Indaco | Mastro Indaco | Tintorie |
| Ruota | Il Contabile | Mulino Sommerso |
| Radice | Suor Gramigna | Cimitero a Terrazze |

Il livello di ogni capo dipende dai sigilli già ottenuti: **6** con nessuno, **8** con uno, **10** con due. Così ogni ordine funziona.

I tre capi hanno già una porta nella loro zona: ufficio alle Tintorie, contabilità accanto al mulino, cripta al Cimitero. Restano sbarrate fino alla tappa 5.

## Incontri

**Erba alta.** A ogni passo c'è il 10% di probabilità di incontro, mai nei 4 passi dopo una battaglia.

| Incontro | Probabilità |
|---|---|
| Arbusti | 50% |
| Non morti | 40% |
| Ragno gigante | 10% |

Se in una zona manca una categoria, la sua quota passa alle altre. Nel Frutteto i ragni salgono al 20%. Nel prologo non compaiono.

**Cultisti.** Sono visibili sulla mappa e attaccano se ti vedono, fino a 4 caselle in linea retta. Si possono aggirare. Dopo una fuga non ti notano per 6 passi. Una volta sconfitti non tornano.

| Zona | Guardie |
|---|---|
| Piazza del Pozzo | 3, una davanti alla Porta di Pietra |
| Tintorie | 3 |
| Mulino Sommerso | 3 |

Frutteto e Cimitero non ne hanno. Livelli in [07-nemici](07-nemici.md).

**Sentieri e interni** sono sicuri, salvo i cultisti. Un cartello all'ingresso di ogni zona dà un'indicazione ironica del pericolo.

## Equipaggiamento confiscato

Ogni eroe ha un oggetto personale da recuperare, che lo potenzia: gli effetti sono in [04-eroi](04-eroi.md). La zona in cui si trova è indicata in tabella. È un motivo per esplorare prima di sfidare i capi.

## Gruppo

- L'eroe scelto all'inizio è sempre in testa.
- Gli altri seguono in fila, nell'ordine di liberazione, ripercorrendo i suoi passi.
- I compagni non bloccano mai il passaggio. In spazi stretti e porte si sovrappongono.
- Un eroe KO resta in fila, con lo sprite chino.
