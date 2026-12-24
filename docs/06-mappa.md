# Mappa: Rovoscuro

Una mappa continua di **96 × 100 tile** da 16 px, pensata come un dungeon all'aperto: il villaggio occupa le 50 righe in alto, il prologo le 50 in basso, al centro. Un canale secco attraversa il villaggio da nord-ovest a sud-est e fa da riferimento per orientarsi. Un secondo tratto passa sotto il Ponte Rotto.

Si entra nel villaggio dallo sbarramento a nord della casa di Nonna Ortica: servono quattro eroi e aver parlato con lei.

```
   [Cimitero a Terrazze]        [   Torre    ]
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
| Tintorie | 5-6 | Cultisti, arbusti | Madama Cocciniglia, bastone di Axel, registro delle offerte |
| Mulino Sommerso | 6-7 | Cultisti, non morti | Broumotto, teschio di Esau |
| Cimitero a Terrazze | 7-8 | Non morti, arbusti | Suor Gramigna, spada Artiglio (Sigrid) |
| Torre di Bandecus | 10-12 | Tutti | Bandecus |

Nel villaggio si entra in 9 rovine: 4 in Piazza, 2 nel Frutteto, 2 alle Tintorie e il mulino. Si aggiungono le tre stanze dei capi. Nel prologo ci sono la cantina e la casa di Nonna Ortica. Dodici casse contengono monete o oggetti, una volta sola: dieci nel villaggio, due nella Serra Grande.

## Scorciatoie

I rovi si tagliano da un lato solo, poi il passaggio resta aperto.

| Collega | Si apre da |
|---|---|
| Cimitero e Piazza | Cimitero |
| Frutteto e strada del ponte | Frutteto |
| Mulino e strada del ponte | Mulino |

## Porta di Pietra

Un'enorme porta chiude il sentiero a nord della Piazza, l'unico accesso alla torre. Ha tre incavi, uno per sigillo, che si illuminano man mano. Si vede già dai primi minuti: l'obiettivo è chiaro da subito.

Si accende l'incavo del sigillo ottenuto: goccia, ruota o radice, da sinistra. I sigilli arrivano in qualsiasi ordine, quindi la porta ha otto combinazioni, più quella aperta. Con tutti e tre si apre interagendo, e resta aperta. Nello stesso momento si scioglie la cupola invisibile sopra la torre.

| Sigillo | Capo | Zona |
|---|---|---|
| Goccia | Madama Cocciniglia | Tintorie |
| Ruota | Broumotto | Mulino Sommerso |
| Radice | Suor Gramigna | Cimitero a Terrazze |

Il livello di ogni capo dipende dai sigilli già ottenuti: **6** con nessuno, **8** con uno, **10** con due. Così ogni ordine funziona.

Ogni capo ha una stanza nella sua zona: sartoria alle Tintorie, caserma accanto al mulino, cripta al Cimitero. La porta si apre interagendo e resta aperta. Prima dello scontro si può ancora rinunciare.

## Registro delle offerte

È in fondo al terzo tino delle Tintorie, quello «con rammarico». Si può prendere in qualsiasi momento, anche prima di incontrare Broumotto. Serve per ingannare Bandecus.

## Torre di Bandecus

Una torre di pietra con due ali invase dalle piante, a nord della Porta di Pietra. Si entra dal cortile.

| Parte | Contenuto |
|---|---|
| Cortile | Cartello e un falò che recupera i PF e azzera la Fatica. Nessun incontro |
| Ala ovest | Erba alta, aiuole, una cassa in fondo. Porta alla tana |
| Ala est | Erba alta, aiuole, una cassa in fondo |
| Tana, a nord | Bandecus sulle offerte. Nessun incontro |

## Incontri

**Erba alta.** A ogni passo c'è il 10% di probabilità di incontro, mai nei 4 passi dopo una battaglia.

| Incontro | Probabilità |
|---|---|
| Arbusti | 50% |
| Non morti | 40% |
| Ragno gigante | 10% |

Se in una zona manca una categoria, la sua quota passa alle altre. Nel Frutteto i ragni salgono al 20%. Nella torre valgono le quote della tabella, ai livelli 10-12. Nel prologo i ragni non compaiono.

**Cultisti.** Sono visibili sulla mappa e attaccano se ti vedono, fino a 4 caselle in linea retta. Si possono aggirare. Dopo una fuga non ti notano per 6 passi. Una volta sconfitti non tornano.

| Zona | Guardie |
|---|---|
| Piazza del Pozzo | 3, una davanti alla Porta di Pietra |
| Tintorie | 3 |
| Mulino Sommerso | 3 |

Frutteto, Cimitero e torre non ne hanno. Livelli in [07-nemici](07-nemici.md).

**Sentieri e interni** sono sicuri, salvo i cultisti. Un cartello all'ingresso di ogni zona dà un'indicazione ironica del pericolo.

## Equipaggiamento confiscato

Ogni eroe ha un oggetto personale da recuperare, che lo potenzia: gli effetti sono in [04-eroi](04-eroi.md). La zona in cui si trova è indicata in tabella. È un motivo per esplorare prima di sfidare i capi.

## Gruppo

- L'eroe scelto all'inizio è sempre in testa.
- Gli altri seguono in fila, nell'ordine di liberazione, ripercorrendo i suoi passi.
- I compagni non bloccano mai il passaggio. In spazi stretti e porte si sovrappongono.
- Un eroe KO resta in fila, con lo sprite chino.
