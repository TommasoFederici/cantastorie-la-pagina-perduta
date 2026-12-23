# Mappa: Rovoscuro

Una mappa continua di circa **96 × 80 tile** da 16 px, pensata come un dungeon all'aperto. Un canale secco la attraversa da nord-ovest a sud-est e fa da riferimento per orientarsi.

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

Una dozzina di rovine è visitabile all'interno. Rovi e crolli creano deviazioni e scorciatoie che si aprono dal lato opposto.

## Porta di Pietra

Un'enorme porta chiude il sentiero a nord della Piazza, l'unico accesso alla Serra Grande. Ha tre incavi, uno per sigillo, che si illuminano man mano. Si vede già dai primi minuti: l'obiettivo è chiaro da subito.

| Sigillo | Capo | Zona |
|---|---|---|
| Indaco | Mastro Indaco | Tintorie |
| Ruota | Il Contabile | Mulino Sommerso |
| Radice | Suor Gramigna | Cimitero a Terrazze |

Il livello di ogni capo dipende dai sigilli già ottenuti: **6** con nessuno, **8** con uno, **10** con due. Così ogni ordine funziona.

## Incontri

**Erba alta.** A ogni passo c'è il 10% di probabilità di incontro, mai nei 4 passi dopo una battaglia.

| Incontro | Probabilità |
|---|---|
| Arbusti | 50% |
| Non morti | 40% |
| Ragno gigante | 10% |

Se in una zona manca una categoria, la sua quota passa alle altre. Nel Frutteto i ragni salgono al 20%. Nel prologo non compaiono.

**Cultisti.** Sono visibili sulla mappa e attaccano se ti vedono, fino a 4 caselle in linea retta. Si possono aggirare. Dopo una fuga non ti notano per 6 passi. Una volta sconfitti non tornano.

**Sentieri e interni** sono sicuri, salvo i cultisti. Un cartello all'ingresso di ogni zona dà un'indicazione ironica del pericolo.

## Equipaggiamento confiscato

Ogni eroe ha un oggetto personale da recuperare, che lo potenzia: gli effetti sono in [04-eroi](04-eroi.md). La zona in cui si trova è indicata in tabella. È un motivo per esplorare prima di sfidare i capi.

## Gruppo

- L'eroe scelto all'inizio è sempre in testa.
- Gli altri seguono in fila, nell'ordine di liberazione, ripercorrendo i suoi passi.
- I compagni non bloccano mai il passaggio. In spazi stretti e porte si sovrappongono.
- Un eroe KO resta in fila, con lo sprite chino.
