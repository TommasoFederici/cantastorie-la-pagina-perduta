# Dialoghi

Voci e liberazioni sono approvate. Tutto il resto, dagli oggetti ritrovati in poi, è **da approvare**: villaggio (tappa 4), capi, Bandecus e finali (tappa 5), e i messaggi nuovi di "Battaglia". Cartelli, lapidi e casse sono in `src/data/village.ts`.

I testi nuovi o cambiati di «Due autori, una pagina» e di «Conti in sospeso» sono **da rivedere con l'utente**, salvo quelli indicati come decisi da lui.

## Voci

| Eroe | Come parla |
|---|---|
| Axel | Nobile e gentile. Ringrazia sempre, frasi curate, poi passa subito all'azione |
| Esau | Preciso, diretto, letterale. Dice quello che pensa e nota dettagli che gli altri perdono |
| Sigrid | Orgogliosa. Non ammette mai di aver avuto bisogno di aiuto. Non sa leggere, e non ammette neanche quello |
| Ludo | Poche parole, ma pungenti, soprattutto con Axel. Frasi corte e complete, mai solo «Mh» |
| Cantastorie | Alla mano e un po' svagato. Lascia le frasi a metà, si corregge, taglia corto con chi lo interrompe |

**I goblin** parlano un italiano storto: ogni tanto scambiano le sillabe («pernotato» per «prenotato»), con un filo di napoletano. Al massimo uno scambio per frase, e il senso deve restare chiaro al primo colpo. Vale solo per i goblin: il narratore e gli eroi non li imitano.

### Come racconta

Decisioni dell'utente, valide per tutto il gioco. **Le frasi raccontate dal Cantastorie sono approvate**, anche nelle sezioni ancora segnate «da approvare»:

- tutto ciò che si racconta è del **Cantastorie**, col nome scritto, anche quando si guarda un oggetto;
- al passato e in terza persona: «loro», mai «voi». I ragazzini lo interrompono solo nelle scene;
- i messaggi di regole restano secchi, al presente e senza nome: «Ottieni: …», prove, PF, Fatica, salvataggio. Se una frase conteneva entrambe le cose, sono due righe.

### Esau

Esau è autistico. Si vede da come percepisce e comunica, non da battute su di lui:

- prende le frasi alla lettera e risponde alla domanda esatta;
- conta, misura e ricorda: orari, passi, turni di guardia;
- parla a lungo e con piacere di ciò che lo appassiona, cioè maledizioni e teschi;
- preferisce essere avvisato prima di un contatto fisico o di un cambio di piano;
- è affettuoso a modo suo, con fatti e informazioni utili.

Le sue osservazioni sono spesso giuste e aiutano il gruppo. L'umorismo nasce dalla situazione o dai cultisti, mai dal fatto che sia autistico.

## Cornice: la locanda

Testi in `src/data/tavern.ts`. I dialoghi sono dell'utente. Il Cantastorie è di spalle e non si scopre chi è. I quattro ragazzini somigliano ai quattro eroi, ma nessuno lo dice. Il tasto Menu salta la scena.

### Inizio

**Testi dell'utente.** Solo con «Nuova partita», prima della scelta dell'eroe.

> *Una locanda, tardi. Fuori piove. Dentro anche, ma solo vicino alla porta.*
> *A un tavolo c'è qualcuno di spalle, col cappuccio. L'oste non ricorda da quanto.*
> **Ragazzino educato:** Scusi il disturbo. È vero che lei era un bardo famoso?
> **Ragazzina con la spada di legno:** È un ubriacone. Me lo ha detto papà.
> **Ragazzino col quaderno:** Una cosa non esclude l'altra. Ho letto in un libro che alcune sostanze possono...
> **Cantastorie:** Sì, sì, come dici tu... Una di queste cose è vera. Non ricordo quale.
> **Il più piccolo:** Dai, raccontaci una storia allora.
> **Cantastorie:** C'erano una volta quattro eroi, un libro da completare e una giornata di m... una pessima giornata.
> **Ragazzino educato:** Quattro come noi?
> **Cantastorie:** Ora che ci penso sì, ma più alti. Tranne uno.
> **Il più piccolo:** Ehi.
> **Cantastorie:** Comincia con un'imboscata. I nostri eroi vengono catturati, tutti tranne...
> *Lo schermo sfuma sulla scelta dell'eroe: la frase la completa chi gioca.*

### Fine

**Testi dell'utente**, commenti approvati da lui. Dopo il finale. La seconda battuta cambia con l'esito.

> *Fuori ha smesso di piovere, la luna illumina la notte.*
> *(commento sull'esito)*
> **Ragazzino educato:** Grazie, è stata bellissima. Ma è successa davvero?
> **Cantastorie:** Certo. Cioè... qualcuno l'ha scritta. È quasi lo stesso.
> **Ragazzino col quaderno:** Non è lo stesso. Ho letto in un libro che...
> **Cantastorie:** Ecco, appunto. In un libro.
> **Il più piccolo:** E tu chi eri, nella storia?
> **Cantastorie:** Io? Io ero... oh, ma il camino va a fuoco.
> *Si voltano verso il camino, un momento solo. Poi la sedia è vuota. Il conto è ancora lì.*

Tra il camino e la sedia vuota lo schermo si fa nero un momento. In coda, con il nome **Fine**: «Grazie di aver giocato.» Se la partita salvata è arrivata a un finale si aggiunge (**da approvare**): «Dal titolo si torna davanti a Bandecus. Il libro conosce altri finali.»

| Esito | Commento |
|---|---|
| `battaglia` | **Ragazzina con la spada di legno:** Lo sapevo che finiva a botte! Papà dice che non risolvono niente. Papà non ha mai visto un drago. |
| `oro` | **Il più piccolo:** Hanno dato tutto l'oro al drago? E la locanda chi la paga? |
| `lettore` | **Ragazzino educato:** Povero drago, voleva solo compagnia. Possiamo invitarlo qui? |
| `racconto` | **Il più piccolo:** Quindi anche tu paghi con le storie. Come loro col drago. |
| `parte` | **Ragazzina con la spada di legno:** Il drago si è fatto scrivere più alto? Voglio essere più alta anch'io. E con una spada vera. |
| `finale-falso` | **Il più piccolo:** Un drago enorme, e ci è cascato. Io non ci cascavo. |
| `rivelazione` | **Ragazzino col quaderno:** Tre anni e non ha mai controllato l'ultima pagina? Io la leggo sempre per prima. Poi mi arrabbio. |
| `registro` | **Ragazzino col quaderno:** Lo hanno battuto con la contabilità! Ho letto in un libro che... no, questa la scrivo io. |

## Il Cantastorie durante il gioco

**Approvati dall'utente.** Testi in `src/data/narrator.ts`. Racconta ai quattro ragazzini, che lo interrompono. Gli eroi non lo sentono: l'unica eccezione è il sentiero della torre, senza l'ultima pagina. Ogni pezzo si sente una volta sola per partita.

### Arrivo nei luoghi

**Ponte**
> **Cantastorie:** Arrivarono al ponte. Un bel ponte, solido, con le... no, aspettate. Quello era un altro.
> **Ragazzino col quaderno:** Si chiama Ponte Rotto.
> **Cantastorie:** Ah. Ecco perché.

**Piazza del Pozzo**
> **Cantastorie:** La piazza era deserta. In mezzo c'era un pozzo, e il pozzo parlava.
> **Ragazzino col quaderno:** I pozzi non parlano. È l'eco. Ho letto...
> **Cantastorie:** Il tuo eco gioca a dadi? questo sì.

**Frutteto**
> **Cantastorie:** Poi c'era un frutteto. Tutto storto.
> **Ragazzina con la spada di legno:** Perché storto?
> **Cantastorie:** Chi l'ha scritto aveva un tavolo che balla.

**Filanda**
> **Cantastorie:** La filanda. Telai, stoffe, spilli dappertutto.
> **Ragazzina con la spada di legno:** Che noia. E le botte?
> **Cantastorie:** Aspetta di vedere chi cuce.

**Mulino**
> **Cantastorie:** Il mulino stava in mezzo all'acqua. Una meraviglia.
> **Ragazzino col quaderno:** Quale acqua?
> **Cantastorie:** Eh, bella domanda. Qualcuno se l'era presa.

**Cimitero**
> **Cantastorie:** E arrivarono al cimitero.
> **Il più piccolo:** Con i fantasmi?
> **Cantastorie:** No, no, niente fantasmi. Cioè... scheletri.
> **Il più piccolo:** Meglio.

**Caverna**
> **Cantastorie:** Sotto il canale c'era una caverna. Buia, umida, e con un odore...
> **Ragazzino educato:** Odore di cosa, scusi?
> **Cantastorie:** Di goblin.
> **Ragazzino educato:** E i goblin di cosa sanno?
> **Cantastorie:** Di caverna.

**Sentiero della torre**
> **Cantastorie:** E salirono verso la torre. La strada era lunga, il fiato poco.
> **Ragazzina con la spada di legno:** Io la farei di corsa.
> **Cantastorie:** Sì, sì. Lo diceva anche una di loro.

**Dentro la torre**
> **Cantastorie:** E dentro la torre...
> **Il più piccolo:** Il drago!
> **Cantastorie:** Con calma. Sta lì da tre anni, non scappa.

### Momenti

**Primo compagno liberato**
> **Cantastorie:** E così erano in due. Che è già un gruppo, se nessuno litiga.
> **Ragazzina con la spada di legno:** E litigano?
> **Cantastorie:** Certo.

**Subito dopo: il capogruppo.** *Nome* è chi sta in testa.
> **Cantastorie:** In testa c'era *Nome*.
> **Ragazzino educato:** E se preferissimo un altro?
> **Cantastorie:** Lo cambiate dal menu. Io riscrivo la storia, tanto non se ne accorge nessuno.

**Dopo il primo incontro con Nonna Ortica**
> **Ragazzino educato:** Che signora gentile.
> **Il più piccolo:** Li ha sgridati.
> **Cantastorie:** Sgrida solo chi le piace. O chi ha gli stivali sporchi.

**Primo sigillo**
> **Ragazzino col quaderno:** Primo sigillo. Me lo segno.
> **Cantastorie:** Bravo, segna. Che io poi perdo il conto.

**Secondo sigillo**
> **Cantastorie:** E con questo i sigilli erano quattro.
> **Ragazzino col quaderno:** Due.
> **Cantastorie:** Due. Visto che serviva segnare?

**Terzo sigillo**
> **Ragazzino col quaderno:** Tre. Sono tutti.
> **Cantastorie:** Ecco, qui di solito la gente applaude.
> **Il più piccolo:** Dopo.

**Porta di Pietra aperta**
> **Ragazzina con la spada di legno:** E adesso vanno dal drago!
> **Cantastorie:** E adesso vanno... no. Manca ancora una cosa.
> **Ragazzino col quaderno:** L'ultima pagina.
> **Cantastorie:** La racconti tu o la racconto io?

**Dopo l'ultima pagina e l'anello**
> **Ragazzino educato:** Ma nella pagina cosa c'era scritto?
> **Cantastorie:** Eh. Se te lo dico adesso, che racconto a fare?

## Menu del gruppo

Testi in `src/scenes/map/partyMenu.ts`. **Descrizioni degli eroi approvate dall'utente**, in `src/data/narrator.ts`.

| Eroe | Descrizione nella scheda |
|---|---|
| Esau | Conta tutto: passi, guardie, nemici. Sente anche una voce, ma quella non l'ha contata. |
| Sigrid | Non ha mai chiesto aiuto a nessuno. Il suo primo pugno lo ha dato a una pietra. La pietra si è scusata. |
| Ludo | Parla poco e ruba molto. Se non lo vedi è dietro il muretto. Se lo vedi, controlla le tasche. |
| Axel | Educatissimo. Ringrazia anche i nemici, poi gli dà fuoco. Scrive lettere a Graele. Non le spedisce. |

| Voce | Descrizione |
|---|---|
| Eroi | In testa: *Nome*. Sigilli: *N*/3. |
| Zaino | Monete: *N*. *Sigilli presi* / Nessun sigillo, per ora. |
| Salva | *Luogo*. Sostituisce il salvataggio precedente. |
| Esci | Torna al titolo. Da lì si continua o si ricomincia. |
| Imposta come capogruppo | Cammina davanti, parla per tutti e nei duelli entra per primo. (È già in testa. / È KO.) |
| Usa un oggetto | Dallo zaino, per *Nome*. |
| Registro delle offerte | Da tenere. Tutte le offerte a Bandecus. Quelle arrivate sono in nero, le altre in verde. |
| L'ultima pagina | Da tenere. Piegata in quattro. Era sotto la corona di Gozzo. |
| Critico, nella scheda | Ludo: torna Nascosto. Sigrid: -2 Difesa al nemico per 3 turni. Esau: spaventa il nemico. Axel: -2 Fatica. |
| Anello scarico | Da tenere. Un anello scarico. Prima faceva qualcosa. |

## Risveglio dopo una sconfitta

**Testi rivisti dall'utente.** In `src/data/narrator.ts`. Prima parla il Cantastorie, a schermo nero, poi ci si risveglia. Le battute girano a rotazione. Quelle del prologo e della caverna si sentono la prima volta, poi anche lì gira la rotazione.

### Il Cantastorie, a schermo nero

**1**
> **Cantastorie:** E morirono tutti. Fine.
> **Il più piccolo:** Ma no!
> **Cantastorie:** No, infatti. Torniamo indietro, devo essermi confuso.

**2**
> **Cantastorie:** E qui caddero.
> **Ragazzino col quaderno:** Nel libro c'è scritto così?
> **Cantastorie:** Forse c'era scritto, non ricordo. Cambiamolo.

**3**
> **Ragazzina con la spada di legno:** Hanno perso?!
> **Cantastorie:** Macché perso. È che... questa parte la racconto meglio da capo.

**4**
> **Ragazzino educato:** Scusi, ma la storia se la ricorda?
> **Cantastorie:** Sì, ma è molto contorta. Soprattutto quando chi gioca è una pippa.

### Nonna Ortica, al risveglio

**1**
> **Nonna Ortica:** Di nuovo. Vi ho ricuciti. Le macchie sul tappeto restano vostre.

**2**
> **Nonna Ortica:** Fermi. Ho finito il filo buono, questo è quello delle tende.

**3**
> **Nonna Ortica:** Avevo detto «quando», non «se». Bevete, e non chiedete che cos'è.

**4**
> **Nonna Ortica:** Quattro letti, quattro eroi, zero lenzuola pulite. Alzatevi.

### Nel prologo, prima di conoscere Ortica

> **Cantastorie:** E finì subito.
> **Ragazzina con la spada di legno:** Subito subito?
> **Cantastorie:** Troppo subito. Ricominciamo da poco prima.

### Nella caverna

> **Cantastorie:** E si risvegliarono in prigione.
> **Ragazzino col quaderno:** Un'altra volta?
> **Cantastorie:** Il goblin ci teneva.

## Prologo

**Approvato dall'utente.** *A*, *B* e *C* sono i prigionieri, *Eroe* è quello scelto.

> **Cantastorie:** L'imboscata durò meno di un minuto. La Congrega della Linfa Nera li aspettava sul ponte, e sapeva già i loro nomi.
> **Ragazzino col quaderno:** Come faceva a saperli?
> **Cantastorie:** Eh. Ci arrivo. Se me lo ricordo.
> **Cantastorie:** *A*, *B* e *C* finirono prigionieri nel campo. *Eroe* no. Cercò aiuto, ma ogni strada tornava al ponte. Tre volte su tre.
> **Ragazzina con la spada di legno:** E allora li va a liberare!
> **Cantastorie:** Per forza. Il primo era vicino: bastava seguire il sentiero a sinistra.

## Liberazioni

### Axel liberato

**Da Esau**
> **Axel:** Esau, amico mio, ti sono debitore.
> **Esau:** Non mi devi niente. La serratura era difettosa.
> **Axel:** Allora ringrazio te e la serratura. Andiamo, gli altri ci aspettano.

**Da Sigrid**
> **Axel:** Sigrid! Ti ringrazio di cuore.
> **Sigrid:** Ringraziami camminando.
> **Axel:** Con piacere. Fai strada.

**Da Ludo**
> **Axel:** Ludo, sei stato bravissimo!
> **Ludo:** Grazie, me lo dice sempre anche Graele!
> **Axel:** Cosa? Come? Smettila!

### Esau liberato

**Da Axel**
> **Axel:** Esau! Stai bene? Posso aiutarti ad alzarti?
> **Esau:** Sì alla prima. No alla seconda, ma grazie di averlo chiesto.
> **Esau:** Le guardie cambiano ogni quaranta minuti. Ne restano undici.

**Da Sigrid**
> **Sigrid:** Pensavi che ti avremmo lasciato qui?
> **Esau:** No. Ho calcolato che saresti arrivata prima di sera. È quasi sera.
> **Sigrid:** ...È un complimento?
> **Esau:** È un orario. Però sono contento.

**Da Ludo**
> **Ludo:** Andiamo.
> **Esau:** Sì. Hanno preso il mio teschio. È il terzo in ordine di importanza, ma il primo per maledizioni.
> **Ludo:** Lo troviamo.
> **Esau:** Bene. Mi piace quando le frasi sono corte.

### Sigrid liberata

**Da Axel**
> **Axel:** Sigrid, sono lieto di trovarti illesa.
> **Sigrid:** Mi stavo per liberare da sola.
> **Axel:** Non ne dubito. Ho solo anticipato l'inevitabile.

**Da Esau**
> **Sigrid:** Mi stavo per liberare da sola.
> **Esau:** La corda ha quattro nodi. Ne avevi sciolto mezzo.
> **Sigrid:** Era il mezzo più difficile.
> **Esau:** Questo è possibile.

**Da Ludo**
> **Sigrid:** Mi stavo per liberare da sola.
> **Ludo:** Vedo. Torno più tardi?
> **Sigrid:** ...Slegami.
> **Ludo:** Si dice per favore.

### Ludo liberato

**Da Axel**
> **Axel:** Ludo! Che gioia rivederti sano e salvo.
> **Ludo:** Grazie.
> **Axel:** Tutto qui?
> **Ludo:** Grazie mille?

**Da Esau**
> **Ludo:** Grazie.
> **Esau:** Prego. Sei rimasto zitto per tutta la prigionia?
> **Ludo:** Sì.
> **Esau:** Strategia efficace. Il predicatore ne è molto offeso.

**Da Sigrid**
> **Sigrid:** Farti catturare. Tu, che sei sempre nascosto.
> **Ludo:** Capita. Grazie.
> **Sigrid:** Io mi sarei liberata da sola.
> **Ludo:** Certo.

## Oggetti ritrovati

**Da approvare.** Scritti nella tappa 4. Ogni oggetto ha un guardiano: si prende solo dopo averlo battuto. Le battute si fermano al primo che dovrebbe parlare ed è a terra.

### Arco di Perin

Nella Casa del frutteto, in basso a sinistra.

Prima dello scontro:

> **Cantastorie:** L'arco era appeso al centro di una ragnatela. La proprietaria era in casa.

Dopo:

> **Ludo:** Perin.
> **Sigrid:** Chi è Perin?
> **Ludo:** Quello dell'arco.
> **Axel:** Una storia commovente. Grazie di averla condivisa.

### Bastone magico

> **Axel:** Lo usavano per mescolare la tinta.
> **Ludo:** È verde. Ti dona.
> **Axel:** Passerà. Vi ringrazio tutti: senza di voi sarei ancora a mani vuote.
> **Esau:** La brace in cima non si è mai spenta. È un buon bastone.

### Teschio delle maledizioni

> **Esau:** È lui. Ventidue denti, una crepa sopra l'occhio sinistro, nessun danno nuovo.
> **Axel:** Ne sono lieto. Vuoi un momento?
> **Esau:** No. Vorrei raccontarvi le sue maledizioni. Sono quattordici.
> **Sigrid:** Quanto ci vuole?
> **Esau:** Undici minuti e trentatré secondi.
> **Sigrid:** Allora stai zitto.
> **Ludo:** Grazie Sigrid.

### Artiglio

Prima dello scontro:

> **Becchino Smemorato:** Questa spada è morta. L'ho sepolta io. Oppure era un ombrello.

Dopo:

> **Sigrid:** Eccoti.
> **Axel:** Ti era mancata?
> **Sigrid:** Io ero mancata a lei.
> **Esau:** Era piantata per ventun centimetri. Estrarla con una mano sola è notevole.
> **Sigrid:** ...Sì. Grazie.

## Nonna Ortica

**Da approvare.** In corsivo la voce narrante.

### Primo incontro

> **Nonna Ortica:** Quattro eroi, otto stivali infangati. Il tappeto era pulito.
> **Nonna Ortica:** Siete nel Libro di Rovoscuro, di F.K. Cola. Il drago lo legge, e chi c'è scritto non se ne va. Neanche da morto: chiedete al mugnaio.
> **Esau:** Come finisce il libro?
> **Nonna Ortica:** Non finisce. Manca l'ultima pagina.
> **Nonna Ortica:** Sedetevi. La Congrega ha preso le vostre cose e le ha sparse per Rovoscuro. Bandecus colleziona, loro perdono.
> **Nonna Ortica:** Quando cadrete, vi riporteranno qui. Ho detto quando.

Se Esau non è in piedi, al posto della sua domanda: *Restava da capire come finisse il libro.*

### Le volte dopo

> **Nonna Ortica:** Ancora vivi. Bene.

Poi il menu (**da approvare**). La prima volta cura e salva da sola, senza menu di mezzo.

| Voce | Descrizione | Dopo |
|---|---|---|
| Riposa | PF pieni, Fatica a zero, e la partita si salva. | **Nonna Ortica:** Fermi, che brucia. Poi: Il gruppo recupera i PF e smaltisce la Fatica. Partita salvata. |
| Acquista | Rimedi fatti in casa. Lo sconto non esiste. | Il negozio. In cima: Monete: *N*, «Nonna Ortica le ha già contate.» Se si sceglie: «Non sono in vendita.» |
| Chiedi del libro | Nonna Ortica sa più di quanto venda. | Vedi sotto |

### Chiedi del libro

Voce del menu, con il gruppo al completo. Descrizione: «Nonna Ortica sa più di quanto venda.» La prima volta segna l'indizio (`indizio-ortica`). Le battute degli eroi a terra saltano; quella di Ludo serve anche Axel in piedi.

**Prima che la Porta sia aperta**
> **Nonna Ortica:** Il libro è la cronaca del villaggio. L'ha scritto F.K. Cola. Il drago lo legge, su nella torre, e non arriva mai in fondo.
> **Nonna Ortica:** L'ultima pagina l'ha strappata un goblin, Gozzo. Stava sotto il canale. Senza, il racconto non finisce e nessuno se ne va.
> **Nonna Ortica:** Alla torre si va dalla Porta di Pietra. Servono tre sigilli: li hanno i tre capi.
> **Axel:** Vi ringrazio. Recupereremo la pagina con la massima cura.
> **Ludo:** Tu la cura. La pagina la tengo io.

**Porta aperta**
> **Nonna Ortica:** La Porta è aperta: alla torre ci si arriva. Ma il drago legge, e senza l'ultima pagina il racconto non finisce.
> **Nonna Ortica:** E finché non finisce, nessuno se ne va. La pagina l'ha strappata Gozzo, un goblin.
> **Nonna Ortica:** Stava sotto il canale. Oltre il ponte sono caduti gli alberi, e il muro ha un buco. Cercatela laggiù.
> **Axel:** Scenderò per primo, se permettete. Grazie.
> **Ludo:** Cadrai per primo.

**Con la pagina**
> **Nonna Ortica:** Quella è la pagina di Gozzo. Non sventolatela in casa mia.
> **Nonna Ortica:** Il drago legge ancora, nella torre oltre la Porta di Pietra. Finché la pagina non torna al suo posto, nessuno se ne va.
> **Nonna Ortica:** Portatela lassù. Con il suo permesso o senza.
> **Axel:** La porto io, se permettete. È un onore.
> **Ludo:** Ti trema la mano. Pensala come una lettera a Graele. Non la consegnerai mai.

## Il libro nel villaggio

**Da approvare.**

**Quando si apre la Porta di Pietra** (con la caverna)
> **Cantastorie:** La terra tremò. A sud della Piazza, sull'altra sponda del canale, gli alberi cominciarono a cadere.
> **Cantastorie:** Un pezzo di muro cedette e scoprì un buco nero. Un tronco caduto ci arrivava proprio davanti.

Il cartello che stava sul portone ora è accanto alla porta della torre: vedi [Il sentiero della torre](#il-sentiero-della-torre).

**Lapidi**
> **Lapide:** QUI RIPOSA IL MUGNAIO. Non ci riesce: è ancora scritto nel libro.

> **Lapide:** ARTURO. Morto a metà capitolo. Attende il finale.

**Lapidi con un posto fisso** (da approvare)
> **Lapide:** TORNO SUBITO.
> **Lapide:** IRMA, sarta. Aveva preso le misure anche per questa.
> **Lapide:** BRUNO, campanaro. Finalmente un po' di silenzio.
> **Lapide:** QUI RIPOSA ADA. Si prega di non chiederle più niente.
> **Lapide:** GINO. Diceva di stare benissimo.
> **Lapide:** OTTAVIO. Aveva un sistema per vincere al pozzo.

Sotto «TORNO SUBITO.», in cima al cimitero, c'è il [registro delle offerte](#registro-delle-offerte). «IRMA» è nel giro degli epitaffi comuni, le altre quattro e «TORNO SUBITO.» stanno sempre sulla stessa tomba.

## Porta di Pietra

**Da approvare.** Parla l'eroe in testa al gruppo.

**Axel**
> **Axel:** Buonasera. Vorremmo entrare.
> **Cantastorie:** La porta non rispose.
> **Axel:** Valeva la pena chiedere.

**Esau**
> **Esau:** Tre incavi, larghi nove centimetri. Le forme sono una goccia, una ruota e una radice.
> **Esau:** Quindi servono i tre sigilli, tutti. Con due non si apre.

**Sigrid**
> **Sigrid:** Spostatevi, la butto giù. Ci penso io.
> **Cantastorie:** La porta non si mosse. Sigrid sostenne di averla vista esitare.

**Ludo**
> **Ludo:** Niente serratura.
> **Ludo:** Peccato.

**Per tutti, dopo** (da approvare: la cupola magica)
> **Cantastorie:** Oltre la porta, un corvo volò verso la torre e si fermò a mezz'aria, contro niente. Ci riprovò. Niente era molto solido.

## Porte dei capi

**Da approvare.** Sostituiscono le versioni della tappa 4, con la porta sbarrata.

**Madama Cocciniglia**
> **Cartello:** SARTORIA COCCINIGLIA. Non si fa credito. Non più.
> **Cantastorie:** Da dentro venne uno scatto di forbici. La porta era accostata, e dalla fessura usciva un filo verde.

**Broumotto**
> **Cartello:** CASERMA. Si entra puliti, si esce stanchi. Il contrario è diserzione.
> **Cantastorie:** Da dentro, un fischietto. Poi passi di corsa, poi un tonfo. Poi di nuovo il fischietto. Così, per ore.

**Suor Gramigna**
> **Cantastorie:** Dietro la porta della cripta qualcuno cantava piano. Era intonata, ed era la cosa peggiore.
> **Axel:** È Graele.
> **Sigrid:** La riconosci dal canto?
> **Axel:** La riconoscerebbe chiunque.
> **Ludo:** No.
> **Cantastorie:** La porta si aprì da sola. Sui cardini crescevano rovi.

## Graele, il biglietto in Piazza

**Da approvare.** Compare una volta sola, quando il gruppo al completo si avvicina al pozzo e Suor Gramigna non è ancora stata battuta.

> **Cantastorie:** Al pozzo era appeso un biglietto.
> **Sigrid:** Da' qua, faccio io.
> **Sigrid:** Inutile come gli altri. Dice: SIGRID SIGRID, e poi ancora SIGRID SIGRID SIGRID.
> **Esau:** Dice: «Sono al cimitero, i morti hanno bisogno di pace. Torno per cena. Sorella Graele».
> **Sigrid:** È quello che ho detto.
> **Esau:** L'inchiostro è sbiadito. La cena era settimane fa.
> **Axel:** Dovremmo cercarla. Per puro interesse generale.
> **Ludo:** Certo. Il generale Graele.
> **Axel:** Ludo, ti prego.

Le righe di chi è a terra saltano. Se Esau non può leggere, dopo le prime righe parla il Cantastorie, poi si riprende da «Dovremmo cercarla»:

> **Cantastorie:** Il biglietto diceva: «Sono al cimitero, i morti hanno bisogno di pace. Torno per cena. Sorella Graele».
> **Cantastorie:** L'inchiostro era sbiadito. Quella cena era di settimane prima.

## I signori Borgia

**Da approvare.** La lapide doppia sulla terrazza della cripta, al cimitero.

> **Lapide:** SIGNORE E SIGNORA BORGIA.
> **Esau:** Ah. Si chiamano proprio come i miei genitori.
> **Axel:** Esau... i tuoi genitori come stanno?
> **Esau:** Non scrivono da un po'.
> **Ludo:** Bella domanda, Axel. Complimenti.

Se guida Sigrid lo scambio cambia:

> **Lapide:** SIGNORE E SIGNORA BORGIA.
> **Sigrid:** Quattro me nella stessa tomba. Stavo stretta.
> **Esau:** C'è scritto «Signore e signora Borgia». Come i miei genitori.
> **Axel:** Esau... i tuoi genitori come stanno?
> **Esau:** Non scrivono da un po'.
> **Sigrid:** Vedi? Nemmeno loro sanno scrivere.

Ogni battuta risponde alla precedente: al primo che è a terra lo scambio si ferma.

## Sigrid legge

**Da approvare.** Se guida Sigrid, su cartelli e lapidi ogni parola diventa SIGRID. Poi c'è uno di questi commenti, sempre lo stesso per lo stesso cartello. I compagni parlano solo se sono già nel gruppo.

**Cartelli**
> **Sigrid:** Un altro cartello su di me. Qui mi conoscono.

> **Sigrid:** Breve e ben scritto.

> **Esau:** Non c'è scritto questo.
> **Sigrid:** Ho riassunto.

> **Ludo:** Tutto qui?
> **Sigrid:** Ti serve altro?

> **Axel:** Vuoi che lo rilegga io, per sicurezza?
> **Sigrid:** Perché? L'ho appena letto.

**Lapidi**
> **Sigrid:** Un'altra tomba mia. Devo essere morta parecchio.

> **Esau:** Non sei sepolta qui. Sei in piedi.
> **Sigrid:** Appunto. Ho vinto io.

## Novizi della caserma

**Approvati.** Una battuta a testa: prima dello scontro con Broumotto, se è stato risparmiato, se è stato cacciato.

| Chi | Prima | Risparmiato | Cacciato |
|---|---|---|---|
| Primo Novizio | Destro, sinistro, destro. Poi c'è un altro destro, e lì mi perdo. | Adesso siamo la guardia del villaggio. Mia madre non lo deve sapere. | L'ultimo ordine era «fermi». Nessuno ha detto fino a quando. |
| Secondo Novizio | Il manichino mi ha battuto due volte. Oggi mi sembra stanco. | Ho parato! Cioè, il falcetto era lì, e il colpo è arrivato. | Il manichino chiede quando torna il sergente. Non so cosa dirgli. |
| Terzo Novizio | Non posso parlare, sono in marcia. Da martedì. | Il sergente dice che miglioro. Prima diceva solo «no». | Abbiamo provato a darci gli ordini da soli. Ha vinto «riposo». |

## Il ponte a sud del campo

**Da approvare.** In `src/data/bridge.ts`. Chi attraversa il ponte per andarsene se lo ritrova davanti. Le prime tre volte parla il Cantastorie, poi più nulla.

| Volta | Con un eroe solo | In gruppo |
|---|---|---|
| 1 | Attraversò il ponte. Dall'altra parte c'era il ponte. | Attraversarono il ponte. Dall'altra parte c'era il ponte. |
| 2 | Ci riprovò, più in fretta. Il ponte aspettava. | Ci riprovarono, più in fretta. Il ponte li aspettava. |
| 3 | Alla terza il ponte cominciò a offendersi. | Alla terza il ponte cominciò a offendersi. |

## Guardie del villaggio

**Da approvare.** La prima parte è prima dello scontro, l'ultima battuta dopo la vittoria.

**Novizio, Piazza**
> **Novizio:** Alt! Parola d'ordine!
> **Novizio:** No, aspettate. La so io o la dovete sapere voi?
>
> **Novizio:** Era «linfa». È sempre «linfa».

**Balestriere, Piazza**
> **Balestriere:** Sorveglio il pozzo. Finora non è scappato.
>
> **Balestriere:** Se il pozzo scappa, la colpa è vostra.

**Zelota, Porta di Pietra**
> **Zelota:** NESSUNO APRE LA PORTA SENZA I SIGILLI! Nemmeno noi. Ci abbiamo provato.
>
> **Zelota:** comunque i sigilli li hanno i capi. Io non vi ho detto niente.

**Avvelenatrice, Filanda**
> **Avvelenatrice:** Questa fiala è veleno, questa è tinta verde. Le riconosco... quasi sempre.
>
> **Avvelenatrice:** Ecco perché il bucato moriva.

**Balestriere, Filanda**
> **Balestriere:** Ho deciso di tingere i dardi per dargli un tocco personale. Adesso non li trovo più nell'erba.
>
> **Balestriere:** Se ne vedete uno verde, è mio.

**Zelota, Filanda**
> **Zelota:** IL BASTONE NEL CAPANNONE NON È IMPORTANTE! NON GUARDATELO!
>
> **Zelota:** forse un po' importante lo era.

**Balestriere, Mulino**
> **Balestriere:** Broumotto dice di mirare al cuore. Io miro, poi si vede.
>
> **Balestriere:** Mi farà fare dieci giri del mulino. Nel fango.

**Zelota, Mulino**
> **Zelota:** IL MULINO È CHIUSO! ERA ANCHE SOTT'ACQUA, MA SOPRATTUTTO È CHIUSO!
>
> **Zelota:** attenti al terzo asse. è quello che manca.

**Avvelenatrice, Mulino**
> **Avvelenatrice:** Il teschio mi fissa da tre giorni. Portatelo via. Cioè: non potete averlo!
>
> **Avvelenatrice:** Prendetelo. Stanotte dormo.

## Il mulino asciutto

**Da rivedere con l'utente.**

**Cartello del mulino**
> **Cartello:** MULINO A SECCO. Pericolo: sei annegati su dieci. Addestramento novizi al coperto. L'acqua se n'è andata, gli annegati no.

**Cartello del pontile**
> **Cartello:** PONTILE. Correre è vietato, scivolare è gratis. Per l'acqua, ripassare.

**Scaffale del mulino**
> **Cantastorie:** C'era un infuso. Era l'unica cosa ancora umida del mulino.

**Guardando il fango**
> **Cantastorie:** C'era del fango secco. Sul muro, il segno dell'acqua arrivava più in alto di Ludo.

## Porta di Pietra con i sigilli

**Da approvare.** In corsivo la voce narrante.

**Con un sigillo**
> **Cantastorie:** Un incavo era acceso. Gli altri due aspettavano, con pazienza minerale.

**Con due sigilli**
> **Cantastorie:** Due incavi erano accesi. Il terzo sembrava quasi impaziente.

### Si apre

Con tutti e tre i sigilli parla l'eroe in testa al gruppo.

**Axel**
> **Axel:** Buonasera. Siamo di nuovo noi.
> **Cantastorie:** Questa volta la porta rispose.

**Esau**
> **Esau:** Goccia, ruota, radice. Tre su tre.
> **Esau:** Adesso si apre. Farà rumore: vi avviso.

**Sigrid**
> **Sigrid:** Spostatevi. Ci penso io.
> **Cantastorie:** La porta si aprì un istante prima che la toccasse. Sigrid se ne prese il merito.

**Ludo**
> **Ludo:** Tre chiavi, stavolta i miei arnesi non servivano.
> **Ludo:** Così sì.

**Per tutti, dopo** (da approvare: la cupola magica)
> **Cantastorie:** Sopra la torre qualcosa di invisibile si incrinò, da un capo all'altro del cielo. La cupola si sciolse. Un corvo, finalmente, passò.
> **Cantastorie:** I battenti si ritirarono nella roccia. Oltre c'erano un sentiero e una nebbia verde: la torre di Bandecus.

## Capi

**Da approvare.** In corsivo la voce narrante.

### Madama Cocciniglia

**Prima**
> **Madama Cocciniglia:** Pulitevi i piedi. Siete qui per pagare?
> **Sigrid:** No.
> **Madama Cocciniglia:** Quaranta tuniche, e nessuno è mai qui per pagare.

**Di nuovo, dopo una sconfitta**
> **Madama Cocciniglia:** Ancora voi. E ancora con quegli orli.

**Inizio battaglia**
> *Vi prende le misure con lo sguardo. Scuote la testa.*

**Dopo**
> **Madama Cocciniglia:** Basta così. Mi si scuce tutto.
> **Cantastorie:** Si sfilò dal collo una goccia di pietra blu.
> **Madama Cocciniglia:** Lo tenevo in pegno. Vale meno di una manica.

**Risparmiata**
> **Ludo:** Ho il mantello strappato.
> **Madama Cocciniglia:** Lo so. Soffro da quando siete entrati.
> **Ludo:** Quanto viene?
> **Madama Cocciniglia:** ...Lei paga?

**Cacciata**
> **Axel:** La ringrazio per il sigillo. La strada è quella.
> **Madama Cocciniglia:** Vado. Ma il conto resta aperto.

**Più tardi, se risparmiata**
> **Madama Cocciniglia:** Il mantello è pronto. No, non lo tocchi: lo rovina.

**Più tardi, se risparmiata e con il registro** (nuovo)
> **Esau:** Nel registro le quaranta tuniche risultano pagate.
> **Madama Cocciniglia:** Pagate. E dov'era, questo registro?
> **Esau:** Al cimitero. Sotto la lapide «Torno subito».
> **Madama Cocciniglia:** ...Mi passi le forbici.

**Nel finale, se risparmiata**
> **Cantastorie:** Madama Cocciniglia riaprì la sartoria. Quaranta tuniche verdi diventarono ottime tende.

**Nel finale, se cacciata**
> **Cantastorie:** Madama Cocciniglia andò a cucire in una città lontana. Ogni mese spediva il conto a Rovoscuro. Ogni mese era più alto.

### Broumotto

**Prima**
> **Broumotto:** In ritardo. Schiena dritta, mento su.
> **Axel:** Chiedo scusa, signore. Non siamo reclute.
> **Broumotto:** Si vede. Le reclute bussano.

**Di nuovo, dopo una sconfitta**
> **Broumotto:** Di nuovo in piedi. Bene. Ricominciamo.

**Inizio battaglia**
> *Fa scrocchiare le nocche. Poi il collo. Poi le ruote.*

**Dopo**
> **Broumotto:** Alt. Basta così.
> **Cantastorie:** Sfilò dal mozzo una piccola ruota di pietra.
> **Broumotto:** Sono anni che lo spiego: prima si ascolta l'ordine. Voi lo avete fatto.

**Indizio, se il registro non è ancora stato trovato**
> **Broumotto:** Qualcuno ruba sulle paghe dei miei ragazzi. Il contabile è uscito col registro.
> **Broumotto:** Ha lasciato scritto che tornava subito. Tre anni fa.
> **Ludo:** Uno di parola.

Chi è a terra tace.

**Indizio, se il registro c'è già**
> **Broumotto:** Il registro delle offerte lo avete voi? Bene. Fatene buon uso.

**Risparmiato**
> **Sigrid:** Il villaggio non ha più guardie.
> **Broumotto:** Il villaggio non ne ha mai avute. Aveva me.
> **Sigrid:** Appunto.

**Cacciato**
> **Broumotto:** Ordine ricevuto.
> **Cantastorie:** Uscì a schiena dritta. I novizi lo salutarono con la mano sbagliata.

**Più tardi, se risparmiato**
> **Broumotto:** Oggi uno ha parato. Per sbaglio, ma ha parato.

**Nel finale, se risparmiato**
> **Cantastorie:** Broumotto prese il comando della guardia di Rovoscuro. I novizi impararono a tenere il falcetto dal verso giusto. Quasi tutti.

**Nel finale, se cacciato**
> **Cantastorie:** Broumotto andò ad addestrare le guardie di un'altra valle. Da quelle parti nessuno arrivò più in ritardo.

### Suor Gramigna

È Sorella Graele, posseduta dai rovi. Finché i rovi sono vivi parla **Suor Gramigna**, quando si spezzano parla **Graele**.

**Prima**
> **Cantastorie:** Suor Gramigna finì la strofa. Solo dopo si voltò.
> **Axel:** Graele! Stai... sei... buonasera.
> **Suor Gramigna:** Graele dorme. Io sono ciò che le è cresciuto addosso.
> **Suor Gramigna:** Lei sa cosa non le dici, Axel.
> **Axel:** Potremmo combattere, per favore?

**Di nuovo, dopo una sconfitta**
> **Suor Gramigna:** Vi siete rialzati. Anche voi, dunque, avete radici.

**Inizio battaglia**
> *I rovi le si stringono addosso e richiudono ogni ferita.*

**In battaglia, i rovi si spezzano la prima volta** (gli eroi a terra non parlano)
> **Graele:** Axel?
> **Axel:** Graele, tutto ok?
> **Ludo:** Tutto ok? Davvero?

**Dopo**
> **Cantastorie:** I rovi caddero. Graele aprì gli occhi, e poi la mano: dentro c'era una radice di pietra, ancora tiepida.
> **Graele:** Ero venuta a cantare per loro. Duecento morti, e mi sono addormentata.
> **Esau:** Centottantasei. Ho contato le lapidi.
> **Graele:** Centottantasei. Grazie. È importante che qualcuno li conti.
> **Axel:** Graele, devo dirti una cosa. Io ti... ecco, io... ti volevo dire che... hai una foglia tra i capelli.
> **Graele:** Grazie, Axel.
> **Ludo:** Rimarrai vergine a vita.
> **Esau:** Si dice illibato.
> **Cantastorie:** A terra un ultimo rovo si muoveva ancora.

La scelta riguarda quel rovo: Graele è salva in ogni caso.

**Risparmiato**
> **Graele:** Lasciatelo a me. Piantato bene, terrà i morti a letto.
> **Sigrid:** E se ci riprova?
> **Graele:** Adesso so potare.

**Cacciato**
> **Axel:** Con permesso.
> **Cantastorie:** Il rovo bruciò in un istante. Axel continuò ancora per un po'.
> **Graele:** Axel. È cenere.
> **Axel:** Volevo essere accurato.

**Più tardi, in entrambi i casi** (Graele resta nella cripta)
> **Graele:** Centottantasei nomi. Ne ho cantati quaranta. Gli altri aspettano: sono pazienti.
> **Graele:** Anch'io, Axel.
> **Axel:** Una dote ammirevole. Buonasera.

**Nel finale, se risparmiato**
> **Cantastorie:** I rovi tenevano i morti a letto e Graele li potava ogni mattina. Axel passava spesso a controllare. I rovi, diceva.

**Nel finale, se cacciato**
> **Cantastorie:** Graele vegliava i morti senza bisogno di rovi. Axel le reggeva la lanterna. Prima o poi avrebbe detto qualcosa.

## La tutina

**Approvata dall'utente.** Nel ripostiglio della Tintoria. La cassa si apre senza prova.

> **Cantastorie:** Sotto i sacchi c'era una tutina rossa da fantino, piegata con cura. In tinta unita. Attillata.
> **Esau:** È della mia misura. È anche aerodinamica.
> **Sigrid:** Si vede tutto.
> **Esau:** Sì. È aderente.
> **Ludo:** Il cavallo dov'è?

- **Indossala:** *Esau la indossò.*
- **Non ora:** *Esau la piegò e la mise nello zaino, senza grinze.*
- **Esau a terra:** *La misero nello zaino. Era della misura di Esau.*
- **La cassa, dopo:** *La cassa era vuota. Il cavallo non c'era mai stato.*
- **Menu di Esau:** Vesti la tutina / Rimetti il cappotto.

## Registro delle offerte

**Da approvare.** Al cimitero, sotto la lapide in cima, quella con scritto «TORNO SUBITO.». Si trova anche prima di aver battuto Broumotto.

> **Lapide:** TORNO SUBITO.
> **Cantastorie:** Sotto quel «Torno subito» la terra era smossa. Di solito, lì, la smuovono da sotto. Stavolta no.
> **Cantastorie:** Scavarono poco. C'era un pacco di tela cerata, legato con molta cura.
> *Ottieni: Registro delle offerte.*
> **Esau:** Qui ci sono tutte le offerte. Quelle arrivate a Bandecus sono segnate in nero. Quelle in verde no.
> **Esau:** «Tuniche, quaranta: pagate.» In verde.
> **Ludo:** C'è molto verde.
> **Sigrid:** E ci sono io. A ogni riga.

Se Esau non può leggerlo, al posto delle sue due righe:

> **Cantastorie:** Erano tutte le offerte della Congrega: in nero quelle arrivate a Bandecus, in verde le altre. Di verde ce n'era parecchio.

## La caverna

**Approvati dall'utente.** Testi in `src/data/caveLines.ts`. Chi è KO tace. Le difficoltà non si mostrano mai.

### La piena

**Dopo pochi passi**
> **Cantastorie:** Era buio. Alle spalle avevano il canale. Sotto i piedi, qualcosa che scricchiolava e che nessuno volle illuminare.
> **Ludo:** Prego, Axel. Prima i coraggiosi.
> **Cantastorie:** La terra tremò.
> **Voce nel buio:** Tira 'a vela! 'A leva! No, chell'ata!

**Al risveglio**
> **Cantastorie:** Si svegliarono legati, fradici, in una grotta che aveva il pregio di essere asciutta. Le borse non c'erano più.
> **Axel:** State tutti bene? Vi ringrazio di essere vivi.
> **Sigrid:** Chi mi ha legata?
> **Esau:** Un nodo doppio, fatto da qualcuno che ne conosce mezzo.
> **Cantastorie:** Un goblin magro andava avanti e indietro con una lancia più alta di lui. Al collo aveva un cartellino: PASTOPERLUPI.

### Liberarsi

**Corda.** Sfregarla contro la roccia tagliente. Se fallisce, in ordine:
> **Cantastorie:** La corda era nuova. Se ne vantavano perfino i nodi.
> **Cantastorie:** Un filo cedette. Gli altri fecero finta di niente.
> **Cantastorie:** La corda cominciò a sfilacciarsi.
> **Cantastorie:** Restava mezza corda, e parecchio orgoglio.
> **Cantastorie:** La tenevano insieme due fili e l'abitudine.

**Si spezza**
> **Cantastorie:** La corda si spezzò. Il rumore fu minuscolo, il sollievo no.
> **Cantastorie:** Pastoperlupi li trovò in piedi. Guardò loro, guardò la corda, guardò la lancia.
> **Pastoperlupi:** Io stavo in pasua.

**Cede da sola**
> **Cantastorie:** Nessuno tirò. La corda ci pensò un momento, poi cadde da sola.
> **Cantastorie:** Pastoperlupi li trovò in piedi. Guardò loro, guardò la corda, guardò la lancia.
> **Pastoperlupi:** Io stavo in pasua.

**Elogia:** «Che bel nome, Pastoperlupi.»
> Riesce
> **Pastoperlupi:** Bello? Me l'ha dato mammà. Diceva ch'era n'auguiro.
> **Cantastorie:** Sciolse i nodi, uno per uno, tirando su col naso.
> **Pastoperlupi:** Si chiedono, state ancora lagati.
>
> Fallisce
> **Pastoperlupi:** 'O dite a tutt'e Pastoperlupi.

**Prometti oro:** «Ti paghiamo appena ci liberi.»
> Riesce
> **Pastoperlupi:** Quanto? No, zitti: sceglo io. Tre. Anzi, ddoje.
> **Cantastorie:** Contò sulle dita, si perse, e sciolse i nodi sulla fiducia.
> **Ludo:** Poteva dire uno.
>
> Fallisce
> **Pastoperlupi:** L'oro 'o tenimmo già. Era 'o vostro.

**Inganna:** «Gozzo ha detto di scioglierci.»
> Riesce
> **Pastoperlupi:** Gozzo dice sempe cose. E quanno 'e dice, 'e dice in tanti.
> **Cantastorie:** Sciolse i nodi con l'aria di chi esegue un ordine e non ne vuole altri.
>
> Fallisce
> **Pastoperlupi:** Tutti e uno? Starno. Uno 'e loro nun era d'accordo.

**Minaccia:** «I lupi li conosciamo di persona.»
> Riesce
> **Pastoperlupi:** Di per...
> **Cantastorie:** Svenne. Il coltello che teneva alla cintura scivolò fino ai loro piedi, con molta educazione.
> **Axel:** Grazie. E ci scusi.
>
> Fallisce
> **Pastoperlupi:** Allora satulateli. Dicite ca ogge nun pozzo.

**Pastoperlupi, dopo**
> **Pastoperlupi:** Ve sto sovregliando. 'A qua se sovreglia benissimo.

**Pastoperlupi, se è svenuto**
> **Cantastorie:** Pastoperlupi russava. Nel sonno contrattava con un lupo.

### Scontri

**Primo scontro**
> **Sgherro:** Fremi! Stavate legati!
> **Esau:** Sì. Prima.
> **Sgherro:** Due contro quattro. Simmo 'e cchiù.

**Primo scontro, di nuovo**
> **Sgherro:** N'ata vota vuje! V'avevamo rimesso a sopto!

**Primo scontro, vinto**
> **Cantastorie:** I goblin si trascinarono via nel buio. Poco più avanti c'era un fuoco, e due casse dall'aria familiare.

**Secondo scontro**
> **Sgherro:** 'A llà se dorme. Avite pernotato?
> **Sigrid:** Sì.
> **Corazzato:** Nun ce sta nisciuna Sì ncopp'a lista. 'A qua nun se passa. Gozzo penza.
> **Ludo:** Da solo?
> **Sgherro:** Mai.

**Secondo scontro, di nuovo**
> **Sgherro:** Chiano. Ce sta chi drome.

**Secondo scontro, vinto**
> **Cantastorie:** I goblin tornarono a dormire. Uno chiese se poteva avere la sua pentola.
> **Cantastorie:** Il passaggio era libero. Si sentiva l'acqua, trattenuta da qualcosa che non ne aveva voglia.

**Gozzo**
> **Gozzo:** Nuje simmo Gozzo, re d'o sotto, padorne d'a leva. 'E tutt'e ddoje 'e leve.
> **Esau:** Quale delle due apre la diga?
> **Gozzo:** Ce stammo lavoranno.
> **Axel:** Vostra maestà, saremmo qui per una pagina. La ringraziamo fin d'ora.
> **Gozzo:** 'A paggina è nostra! Finché 'a tenimmo nuje nun finisce niente. E chi nun finisce nun more.
> **Ludo:** Con Axel che racconta, si muore lo stesso.

**Gozzo, di nuovo**
> **Gozzo:** Ce site macanti. A dduje 'e nuje, armeno.

**Senza la propria roba**
> **Cantastorie:** Stavano per andarci a mani vuote. La loro roba era nelle casse accanto al fuoco, giù al deposito.

**Le casse con la roba**
> **Cantastorie:** Nelle casse c'era tutta la loro roba. Qualcuno l'aveva divisa in «brilla» e «non brilla».
> **Esau:** Ho contato. Non manca niente.
> **Ludo:** Dilettanti.

**Le casse, dopo**
> **Cantastorie:** Le casse erano vuote. Restava un cartellino: NON BRILLA.

**Dopo una sconfitta**
> **Cantastorie:** Si svegliarono nella grotta della prigione, interi e di cattivo umore.
> **Pastoperlupi:** V'aggio rimesso qua. Legarvi no: po' ve scogliete, e ce resto male.

### Pagina e anello

**Resa**

Gozzo si avvicina al gruppo, poi parla.

> **Gozzo:** Basta! Ce arrennimmo. Tutti, tranne uno, ma 'o convincimmo.
> **Cantastorie:** Da sotto la corona tirò fuori un foglio piegato in quattro.
> *Ottieni: l'ultima pagina.*
> **Cantastorie:** Sigrid fu la prima ad aprirla. La guardò a lungo.
> **Sigrid:** Non c'è scritto niente.
> **Ludo:** Certo, Sigrid.
> **Axel:** La leggeremo con calma, alla luce. Grazie, Sigrid.

**L'anello**
> **Cantastorie:** Dall'orecchio di Gozzo si staccò l'orecchino. Rotolò fino ai loro piedi: era un anello.
> **Gozzo:** È nostro! Ce l'ha ragalato 'o dito 'e quaccheduno.
> **Gozzo:** 'O tessssoro mio!
> **Esau:** Quattro esse. Ne bastava una.

Le ultime due battute sono **decise dall'utente**.

**Lo infila Axel**
> **Cantastorie:** Axel infilò l'anello. Poi, semplicemente, non c'era più.
> **Ludo:** Finalmente Graele ti vede per quello che sei.
> **Sigrid:** Era qui. Sento ancora le scuse.
> **Cantastorie:** Axel ricomparve nello stesso punto. L'anello aveva smesso di brillare.

**Lo infila Esau**
> **Cantastorie:** Esau infilò l'anello. Poi, semplicemente, non c'era più.
> **Axel:** Esau, ci senti?
> **Sigrid:** Esau?
> **Cantastorie:** Una voce, precisa, venne dal punto in cui stava: «Sì. Sono invisibile, non sordo.»
> **Cantastorie:** Esau ricomparve nello stesso punto. L'anello aveva smesso di brillare.

**Lo infila Sigrid**
> **Cantastorie:** Sigrid infilò l'anello. Poi, semplicemente, non c'era più.
> **Ludo:** Sigrid è sparita. Si vedono solo i lividi degli altri.
> **Axel:** Sigrid, ti prego, non fare niente di brusco.
> **Cantastorie:** Qualcosa di brusco rovesciò uno sgabello.
> **Cantastorie:** Sigrid ricomparve nello stesso punto. L'anello aveva smesso di brillare.

**Lo infila Ludo**
> **Cantastorie:** Ludo infilò l'anello. Poi, semplicemente, non c'era più.
> **Axel:** Ludo? Dove sei? Rispondi, ti prego. Grazie.
> **Esau:** È dove era prima. Manca solo la parte visibile.
> **Sigrid:** Contate le monete.
> **Cantastorie:** Ludo ricomparve nello stesso punto. L'anello aveva smesso di brillare.

**Dopo l'anello** (da rivedere con l'utente)
> **Cantastorie:** Si usciva da dove erano entrati: giù lungo il letto del fiume, fino al canale.

Nello zaino: "Un anello scarico. Prima faceva qualcosa."

**Gozzo confessa**
> **Gozzo:** L'avimmo strappata nuje. Senza finale nun se more: ce pareva frubo.
> **Esau:** E ha funzionato?
> **Gozzo:** Nun murimmo. Ma è marteddì 'a tre anni.
> **Gozzo:** 'O drago nun l'ha mai capito. Crede 'e leggere chiano. E l'anticipazioni 'e odia: ce n'avimmo fatta una, e ha soffiato fino a sera.

**Gozzo, dopo**
> **Gozzo:** Si scrivete 'a fine, mettetece pure a nuje. Tutti e uno.

## Le letture nelle case

**Da approvare.** Testi in `src/data/books.ts`. Nove carte, una per casa. Si leggono dal mobile che le porta, quante volte si vuole. Chi è in testa legge il testo, con il titolo al posto del nome. Se guida Sigrid legge a modo suo, un compagno in piedi dice che cosa c'è scritto (Axel, Esau e Ludo si alternano di casa in casa) e lei ha l'ultima parola. Se è sola, la lettura non conta.

### Registro di bottega

Bottega del mercante.

> **Registro di bottega:** Al signor B., fuori paese: inchiostro, un barile. Carta, quattro risme. Ritira di notte, dal tetto.
> **Registro di bottega:** Paga in monete di tre secoli fa. Ho controllato il peso. La storia non la tratto.
> **Registro di bottega:** Offre a saldo un suo racconto, «Il mercato del giovedì». Muoiono tutti, venditori e clienti. Una piazza poco promettente.
> **Registro di bottega:** Reso, con i miei complimenti per la rilegatura. Tegole rotte: undici. Messe in conto.

Con Sigrid in testa:

> **Sigrid:** Un elenco di cose. SIGRID, SIGRID, e in fondo il totale: SIGRID.
> **Axel:** Un certo B. ritirava l'inchiostro dal tetto e offriva racconti in cambio. Muoiono tutti. Il mercante ha reso, con i complimenti.
> **Esau:** B. compra un barile d'inchiostro e offre un racconto in cui muoiono tutti. Reso. Le tegole rotte sono undici.
> **Ludo:** Un certo B. passa dal tetto e paga in racconti. Muoiono tutti. Merce resa.
> **Sigrid:** Il totale era giusto, però.

### Lettera, brutta copia

Casa dei libri.

> **Lettera, brutta copia:** «Gentile B., ho letto il suo racconto d'un fiato.» Cancellato: «Volevo che finisse».
> **Lettera, brutta copia:** «Dodici personaggi, e nessuno resta in sospeso.» Cancellato: «Muoiono tutti. Anche quello che passava».
> **Lettera, brutta copia:** «Purtroppo lo scaffale delle tragedie è al completo.» Cancellato: «Da quando scrive lei».
> **Lettera, brutta copia:** «Provi dai filatori. Hanno molta pazienza.» Questa non è cancellata. È sottolineata due volte.

Con Sigrid in testa:

> **Sigrid:** Una lettera per me. «Gentile SIGRID.» Finalmente qualcuno educato.
> **Axel:** È per un certo B., temo. Nel suo racconto muoiono tutti, e lo respingono con molta grazia. Le parole vere sono cancellate.
> **Esau:** È per B. Dodici personaggi, dodici morti. Racconto rifiutato. Le frasi sincere sono quelle cancellate.
> **Ludo:** È per un certo B. Nel suo racconto muoiono tutti. Gli dicono che lo scaffale è pieno. Guardati intorno.
> **Sigrid:** Le parti cancellate le ho saltate. Per educazione.

### Quaderno dei segreti

Casa dei segreti.

> **Quaderno dei segreti:** Segreto 12: il fornaio compra il pane. Non dirlo a nessuno.
> **Quaderno dei segreti:** Segreto 13: l'oste cuce le monete nei cuscini. Non dirlo a chi ci dorme.
> **Quaderno dei segreti:** Segreto 14: i racconti di B. non piacciono a nessuno. Muoiono sempre tutti. Non dirlo a B.
> **Quaderno dei segreti:** Segreto 15: a B. scriviamo che manca lo spazio sugli scaffali. C'è chi non ha scaffali.
> **Quaderno dei segreti:** Segreto 16: B. ha ringraziato. La lettera sapeva di palude e da allora dormo male. Questo dillo pure.

Con Sigrid in testa:

> **Sigrid:** Un quaderno di segreti. Il primo è SIGRID. Il secondo non ve lo dico.
> **Axel:** I racconti di un certo B. non piacevano a nessuno: morivano sempre tutti. A lui scrissero che mancava lo spazio. Che pena.
> **Esau:** Il segreto 14 dice che nei racconti di B. muoiono tutti e non piacciono. Il 15 dice che a lui hanno parlato di scaffali.
> **Ludo:** I racconti di B. non piacevano a nessuno. Muoiono sempre tutti. A lui hanno dato la colpa agli scaffali.
> **Sigrid:** Ecco. Adesso non è più un segreto.

### Libro degli ospiti

Locanda dei cuscini.

> **Libro degli ospiti:** Stanza 1: «Cuscini ottimi. Il mio tintinna.»
> **Libro degli ospiti:** Stanza 2: «Sul comodino c'era il racconto di un certo B. Alla fine dormono tutti. Poi ho capito che non dormivano.»
> **Libro degli ospiti:** Stanza 3: «Letto anch'io. Ho passato la notte con la candela accesa. E con la stanza 2.»
> **Libro degli ospiti:** L'oste: reso a B., con un cuscino in omaggio. Qui gli ospiti devono svegliarsi, almeno per pagare.

Con Sigrid in testa:

> **Sigrid:** «SIGRID, SIGRID, SIGRID.» Non ci ho mai dormito e già mi rimpiangono.
> **Axel:** Parlano di un racconto di B. in cui muoiono tutti. L'oste lo ha reso con un cuscino in omaggio. Un gesto squisito.
> **Esau:** Nel racconto di B. sembra che dormano. Sono tutti morti. L'oste lo ha restituito, con un cuscino.
> **Ludo:** Un racconto di B., sul comodino. Muoiono tutti, e gli ospiti non dormono. Reso, con cuscino.
> **Sigrid:** Un cuscino per un racconto. Ci sto.

### Lunario del frutteto

Casa del frutteto.

> **Lunario del frutteto:** Luna nuova. Piantati sei meli in fila. La fila non è d'accordo.
> **Lunario del frutteto:** Mezza luna. B. manda un racconto su un melo. Il melo muore. Muoiono il contadino, la moglie e le pere, che non c'entravano.
> **Lunario del frutteto:** Luna piena. Rimandato con una cesta di mele, per il disturbo. Ho scritto che di libri non me ne intendo.
> **Lunario del frutteto:** Luna calante. Mi è tornato il manico della cesta. Morsicato.

Con Sigrid in testa:

> **Sigrid:** Qui ci sono disegnate le lune. Piena, mezza, SIGRID.
> **Axel:** B. aveva dedicato un racconto a un melo. Muoiono tutti, pere comprese. Il contadino lo ha reso con una cesta di mele. Che signore.
> **Esau:** Nel racconto di B. muoiono tutti, anche le pere. Rimandato con una cesta di mele. È tornato solo il manico.
> **Ludo:** Un racconto di B. Muore anche la frutta. Lo rimandano con una cesta di mele. Lui si mangia la cesta.
> **Sigrid:** Le lune, però, le ho lette bene.

### Verbale della serata

Magazzino.

> **Verbale della serata:** Primo boccale. Si legge un racconto di B.: una cena tra vecchi amici. Promette bene.
> **Verbale della serata:** Terzo boccale. È morto il cuoco. Gli amici chiedono il bis.
> **Verbale della serata:** Quinto boccale. Sono morti tutti. Si brinda a ognuno, per nome. Al cane due volte.
> **Verbale della serata:** Settimo boccale. Si scrive a B. che è bellissimo, bellissimo, ma no. Firmano i presenti. Firma anche la botte.

Con Sigrid in testa:

> **Sigrid:** La scrittura peggiora a ogni riga. In fondo dice SGIRID.
> **Axel:** È il verbale di una lettura. Nel racconto di B. muoiono tutti. Lo hanno respinto con grande affetto, e poca mira.
> **Esau:** Sette boccali, un racconto di B., tutti morti. Nel racconto. L'hanno rifiutato, e una firma è di una botte.
> **Ludo:** Hanno letto B. e hanno bevuto. Muoiono tutti. Gli hanno detto di no prima di cadere dalla sedia.
> **Sigrid:** La firma più bella è quella tonda.

### Ricettario dei colori

Tintoria.

> **Ricettario dei colori:** Rosso: robbia, tre bagni. Blu: guado, cinque bagni. Nero: come il blu, ma distratti.
> **Ricettario dei colori:** Verde: lo chiede B., per una copertina. Il campione è duro, lucido, grande come un piatto. Non è stoffa.
> **Ricettario dei colori:** Il racconto parla di noi. I tintori cadono nel tino uno dopo l'altro. L'ultimo, per educazione.
> **Ricettario dei colori:** Risposto: bella tinta, ma i libri non li trattiamo. Il campione l'ho tenuto. Non stinge, e ferma la porta.

Con Sigrid in testa:

> **Sigrid:** Ricette. Si prende SIGRID, si aggiunge acqua, e viene verde.
> **Axel:** I tintori rifiutano un racconto di B. in cui muoiono tutti nel tino. Del suo campione di verde, però, sono molto grati.
> **Esau:** Nel racconto di B. i tintori muoiono tutti. Rifiutato. Il suo campione di verde è rigido e non è stoffa.
> **Ludo:** Un racconto di B. Tutti morti nel tino. No, grazie. Il campione verde se lo sono tenuto: ferma la porta.
> **Sigrid:** SIGRID non stinge. Questo c'è scritto di sicuro.

### Biglietti tra i turni

Casa dei filatori.

> **Biglietti tra i turni:** Turno di giorno: altro racconto di B. Il filo è buono, ma lo taglia sempre nello stesso punto.
> **Biglietti tra i turni:** Turno di notte: letto. Erano sei fratelli. Adesso no.
> **Biglietti tra i turni:** Turno di giorno: rispondete voi, con tatto. Ditegli che siamo commossi e che abbiamo le mani occupate.
> **Biglietti tra i turni:** Turno di notte: fatto. Per abitudine ho chiuso con «a presto». Scusate.

Con Sigrid in testa:

> **Sigrid:** «SIGRID?» «SIGRID!» Si scrivevano tra loro. Litigavano per me.
> **Axel:** Cercavano il modo di dire no a B. senza ferirlo. Nei suoi racconti muoiono tutti. Hanno chiuso con «a presto». Capisco la fatica.
> **Esau:** Rifiutano un racconto di B. in cui muoiono tutti, e poi scrivono «a presto». Le due cose non vanno insieme.
> **Ludo:** Dovevano dire no a B. Muoiono sempre tutti. Hanno chiuso con «a presto». Sembra una lettera di Axel.
> **Sigrid:** A me «a presto» non lo scrive mai nessuno. Hanno paura.

### Lettera al mugnaio

Mulino.

> **Lettera al mugnaio:** «Egregio, lei mi loda la carta. Del finale non dice nulla. B.»
> **Lettera al mugnaio:** Sotto, a matita: «Nel finale muore il mugnaio. Il mugnaio sono io.»
> **Lettera al mugnaio:** «Muoiono tutti, è un classico. Ma al mulino, immagino, arriva soltanto il grano.»
> **Lettera al mugnaio:** Sotto, a matita: «Arriva anche l'acqua.»
> **Lettera al mugnaio:** Più sotto: «Risposto che la carta è davvero ottima. Firma con un'unghia: ha bucato il foglio.»

Con Sigrid in testa:

> **Sigrid:** Due che si scrivono sullo stesso foglio. Uno è SIGRID. Anche l'altro.
> **Axel:** Un certo B. vuole un parere sul finale. Muoiono tutti, mugnaio compreso. Il mugnaio, da gran signore, gli loda la carta.
> **Esau:** B. firma con un'unghia. Nel suo racconto muoiono tutti, anche il mugnaio. Il mugnaio risponde che la carta è ottima.
> **Ludo:** Nel racconto di B. muoiono tutti. Anche il mugnaio, che gli fa i complimenti per la carta.
> **Sigrid:** La carta è ottima. L'ho notato subito.

### Messe in fila

Dopo l'ultima delle nove, una volta sola. Chi è a terra tace.

> **Cantastorie:** Messe in fila, quelle carte avevano un autore solo. In cima alla collina, di B., ne conoscevano uno.
> **Esau:** Bandecus. Coincidono l'unghia, il tetto e il finale.
> **Ludo:** Gli rifiutavano i racconti. Si è preso il libro.
> **Axel:** Sono stati tutti così gentili. Nessuno ha avuto il cuore di dirgli la verità.
> **Sigrid:** Se vuole un parere glielo do io. Ho letto tutto.
> **Cantastorie:** Con un drago non avrebbero saputo da dove cominciare. Con un autore sì: dai suoi racconti.

### In Tratta

Solo con tutte le letture: dopo l'offerta e prima del tiro, che ha +2.

> **Cantastorie:** Poi qualcuno nominò i racconti firmati «B.». Il drago dimenticò di sembrare annoiato.
> **Bandecus:** Mi risposero tutti con estrema cortesia. Che cosa non andasse, non me lo scrisse nessuno.

## Il titolo e il codice della partita

**Da approvare.** Testi in `src/scenes/TitleScene.ts` e `src/ui/saveCode.ts`. Dopo un finale «Continua» diventa **Prova altri finali**.

| Voce | Descrizione o avviso |
|---|---|
| Codice | Per portare la partita su un altro dispositivo. |
| Esporta | La partita salvata diventa un codice da copiare. Senza partita: Non c'è nessuna partita salvata. |
| Importa | Riprende qui una partita di un altro dispositivo. |
| Riquadro, esporta | Copia questo codice. Sull'altro dispositivo si incolla da Codice, Importa. |
| Copia | Tutto il codice, in una riga sola. |
| Copiato | Copiato. Sull'altro dispositivo si incolla da Codice, Importa. |
| Appunti negati | Il browser non permette di copiare da qui. Il codice è selezionato: copialo a mano. |
| Riquadro, importa | Incolla qui il codice, poi scegli Importa. |
| Importa, nel riquadro | Da tastiera, Invio esce dal riquadro e torna qui. |
| Riquadro vuoto | Il riquadro è vuoto. Prima incolla il codice. |
| Codice rovinato | Il codice è rovinato o incompleto. Non è cambiato niente. |
| C'è già una partita | Nel codice: *riassunto*. Poi: No, torna indietro («La partita salvata resta dov'è.») o Sì, sostituisci («La partita salvata qui va persa.») |
| Salvataggio negato | Il browser non permette di salvare. Non è cambiato niente. |
| Fatto | Partita importata. |

## Il sentiero della torre

Testi in `src/data/trailLines.ts` e `src/data/trail.ts`. **Da rivedere con l'utente**, salvo le visioni. Chi è a terra tace, e nessuno risponde a chi non ha parlato.

### Cartelli

**In basso**
> **Cartello:** TORRE DI BANDECUS. Pericolo: dieci su dieci, undici nei festivi. Si prega di non dare da mangiare alle piante. Nemmeno voi stessi.

**Accanto alla porta**
> **Cartello:** SI RICEVE SOLO CON L'ULTIMA PAGINA. Gli altri lascino un'offerta e se stessi.

### La voce narrante

Senza l'ultima pagina. I quattro saltellano e si guardano intorno, poi tornano davanti alla Porta di Pietra.

**La prima volta**
> **Cantastorie:** Ehi... sì, dico a voi.
> *I quattro saltellano.*
> **Cantastorie:** Non potete andare da Bandecus senza l'ultima pagina. La storia non era pensata così!

**Le volte dopo**
> **Cantastorie:** Ancora voi. L'ultima pagina. Nella caverna, sotto il canale.

### La pagina alla luce

Una volta sola, poco prima della cima. Non compare se Bandecus sa già che è bianca.

> **Cantastorie:** In cima alla salita, dalle finestre della torre, scendeva abbastanza luce per leggere.
> **Cantastorie:** La pagina si aprì in quattro. Davanti era bianca. Dietro anche.
> **Sigrid:** L'avevo detto.
> **Ludo:** Per una volta che leggi bene.
> **Cantastorie:** Ciò che era scritto nel Libro accadeva. Lì non era scritto niente: il finale lo avrebbe deciso chi lo scriveva.
> **Axel:** Allora lo scriviamo noi. Con garbo.
> **Esau:** Il drago non lo sa. Non è una bugia finché non lo chiede.

La battuta di Ludo c'è solo se Sigrid ha parlato.

### Gli oggetti

**Mantello**
> **Cantastorie:** C'era un mantello rosso bordeaux. Era quello dei Marchi Rossi.
> **Axel:** Il proprietario avrà freddo.
> **Ludo:** Non più.

La battuta di Ludo c'è solo se Axel è in piedi.

**Insegna**
> **Cartello:** IL GIGANTE ADDORMENTATO.
> **Cantastorie:** Era l'insegna di una locanda, rovinata. La locanda non c'era.
> **Esau:** Forse si è svegliato.

Se guida Sigrid, prima dell'ultima battuta: **Esau:** C'è scritto «Il Gigante Addormentato».

**Lancia**
> **Cantastorie:** C'era una lancia da giostra, da torneo a cavallo. Del cavallo nessuna traccia.
> **Sigrid:** La mia spada è più corta e ha vinto di più.

Se Esau è in piedi con la tutina e Ludo è in piedi, al posto di Sigrid:
> **Ludo:** Manca solo il cavallo.
> **Esau:** Manca ancora.

**Zampa di coboldo**
> **Cantastorie:** C'era la zampa di un coboldo. Da sola.
> **Esau:** Deve essergli saltata mentre maneggiava polvere nera.
> **Ludo:** Gli serviva una mano.

### L'amuleto

Guarda chi guida il gruppo (*Nome*), una volta sola.

> **Cantastorie:** C'era un amuleto con un occhio al centro. L'occhio si muoveva. Guardava Nome.

Lampo, lo schermo si scurisce, la visione. Le quattro visioni sono **decise dall'utente**.

| Chi guida | Visione | Dopo il gesto |
|---|---|---|
| Axel | *Piove. Una mano tiene accesa una fiamma. La fiamma si spegne.* | **Axel:** Non era niente. Andiamo, vi prego. |
| Esau | *Una libreria in fiamme. Esau entra di corsa per salvare i libri. Il tetto crolla.* | **Esau:** Non so che cos'era. Non lo voglio sapere. |
| Sigrid | *Il villaggio di una tribù. La sua spada è a terra. Nessuno la raccoglie. Nemmeno lei.* | **Sigrid:** Pesava. |
| Ludo | *Una voce alle spalle: «Finalmente ti abbiamo trovato, gnomo.» Poi una freccia, nella schiena.* | **Ludo:** Axel, da adesso cammini dietro di me. **Axel:** Ti ringrazio della fiducia. |

Poi, per tutti:
> **Cantastorie:** Nome non capì che cos'era. Aveva il fiato corto e le mani che tremavano.
> **Cantastorie:** Nome gettò l'amuleto oltre la scarpata.

Ludo, se Axel è a terra: **Ludo:** Quando Axel si rialza, cammina dietro di me.

## Bandecus

**Da approvare.** I testi dell'incontro, delle scelte e della consegna sono in `src/data/finale.ts` e sono **da rivedere con l'utente**.

### Incontro

**La prima volta**
> **Cantastorie:** Su un letto di offerte, un drago verde teneva aperto un libro con un'unghia. Non alzò gli occhi.
> **Bandecus:** Siete entrati dalla porta. I miei fedeli, in tre anni, non sono mai riusciti ad aprirla.
> **Bandecus:** E avete portato la mia ultima pagina. La sento da qui: sa di goblin.
> **Esau:** «Mia» non è esatto.
> **Bandecus:** Una precisazione. Non ne ricevevo una da decenni. Datemela.

**La prima volta, con Esau a terra** (al posto delle ultime due)
> **Bandecus:** Nessuna obiezione? Datemela.

**Di nuovo**, o se sa già che è bianca
> **Bandecus:** Ancora voi. Ero a metà capitolo. Sono sempre a metà capitolo.

**Se ci si ritira**
> **Bandecus:** Chiudete la porta. Entra il villaggio.

### Le scelte

| Voce | Descrizione |
|---|---|
| Combatti | Bandecus, livello 12. Da questo scontro non si scappa. |
| Tratta | Convincerlo ad andarsene. Fa domande, e le risposte contano. |
| Inganna | Raccontargli qualcosa. Ha letto molto: serve una buona storia. |
| Dategli la pagina | È quello che ha chiesto. |
| Non ancora | Uscire in punta di piedi. |

Una strada già tentata: «Ci avete già provato. Bandecus ha buona memoria.» Un trucco spento perché sa che è bianca: «Sa già che è bianca.» Senza registro: «Non ce l'avete.»

### Combattere

**Prima**
> **Cantastorie:** La pagina si aprì davanti al drago. Era bianca.
> **Sigrid:** Il finale lo scriviamo noi.
> **Bandecus:** Bianca. Allora lo scrivo io. Ne ho uno pronto: muoiono tutti. È un classico.
> **Ludo:** Noi compresi?
> **Bandecus:** Voi soprattutto.
> **Cantastorie:** Il drago posò il libro. Per la prima volta in tre anni sembrava sveglio.

**Prima, se sa già che è bianca**
> **Bandecus:** La pagina. E la penna, già che ci siete.
> **Sigrid:** Vieni a prenderle.

**Inizio battaglia**
> *Mette un segnalibro. Non sembra preoccupato.*

**Dopo la vittoria**
> **Bandecus:** Finale prevedibile. Lo avrei scritto meglio.
> **Cantastorie:** Il drago chiuse gli occhi. Il miasma salì dal tetto sfondato come un sospiro e si disperse.

### Dategli la pagina

> **Cantastorie:** La pagina passò dalle loro mani ai suoi artigli. La girò. La rigirò. La annusò.
> **Bandecus:** È bianca. Meglio: ho sempre voluto scrivere.
> **Cantastorie:** Intinse un'unghia nell'inchiostro.
> **Bandecus:** «Morirono tutti.» Punto.

Cadono tutti, solo per scena. Buio.

> **Bandecus:** No. Frettoloso.
> **Cantastorie:** Qualcosa venne cancellato con cura. Si rialzarono.

Torna la luce.

> **Esau:** Siamo morti per nove secondi.
> **Ludo:** Questa la riprendo io.
> **Cantastorie:** La pagina tornò nel loro zaino prima che il drago se ne accorgesse.
> **Bandecus:** Restituitela. Ci stavo prendendo gusto.

### Commenti in battaglia

Uno per tipo di scelta, una volta sola, finché è annoiato.

| Quando | Battuta |
|---|---|
| Attacco | Attaccate. Ma certo. Nessuno apre mai con una domanda. |
| Oggetto | Uno spuntino. Fate pure, io aspetto. Aspetto sempre. |
| Difendi | Vi difendete. Una pagina d'attesa. Di solito le salto. |
| Ludo si nasconde | Vi vedo. No, un momento. Non vi vedo. |
| Colpo critico | Questo l'ho sentito. Annoterò la data. |
| 1 naturale | Lo rifareste più lentamente? Vorrei descriverlo bene. |

**Passa alla seconda fase**
> *Bandecus chiude il libro. «Adesso basta.»*

**Annuncia il Soffio**
> *Bandecus trattiene il fiato. Le pietre tremano: sta per soffiare!*

Le trattative stanno più sotto: "Trattare: tre domande e un'offerta" e "Ingannare: i tre trucchi".

**Inizio battaglia, se gli si è rivelato il finale**
> *Il libro è già chiuso. Trattiene il fiato, e le pietre tremano: sta per soffiare!*

## Battaglia

**Da approvare**, tranne critici, livello nuovo, Infuso della Nonna, Sali da Morto, Petardo e Pozione Potenziante, **approvati dall'utente**. Messaggi e testi nuovi delle mosse e delle passive. *Nome*, *Nemico*, *Eroe* e *N* cambiano in gioco.

### Messaggi

| Quando | Testo |
|---|---|
| Grido alle Stelle | *Nome* è in preda alla furia! |
| La furia finisce | La furia di *Nome* si spegne. |
| Dove Fa Male va a segno (da approvare) | *Nome* ha visto dove fa male. |
| Quello Dietro di Me su chi ha paura | *Nemico* guarda dietro *Nome* e si blocca. |
| Il nemico bloccato salta il turno | *Nemico* non osa muoversi. |
| Contropiede | *Nome* risponde al volo! |
| Patto Scomodo su chi ha paura | Il patto lo paga *Nemico*: *Nome* recupera *N* PF. |
| Pelle Dura, la prima volta | Pelle Dura: *Nome* stringe i denti e subisce meno danni. |
| Ho Contato | *Nome* ha contato: la Difesa di *Nemico* è *N*. |
| Il Sangue Chiama manca | Mancato! Ma qualcosa arriva lo stesso. |
| Mossa troppo cara | Troppa Fatica. |
| Descrizione del Miele amaro | -4 Fatica. |
| Critico di Ludo | *Nome* sparisce alla vista. |
| Critico di Sigrid | *Nemico*: la Difesa cala. |
| Critico di Esau | *Nemico* ha paura! |
| Critico di Axel | *Nome* riprende fiato: -2 Fatica. |
| Livello nuovo | Il gruppo sale al livello *N*! Da soli: *Nome* sale al livello *N*! |
| Infuso della Nonna | +35 PF e cura il veleno. |
| Sali da Morto | Rialzano chi è KO con un terzo dei PF. |
| Sali usati in duello | *Nome* usa Sali da Morto: *Eroe* si rialza con *N* PF. |
| Sali usati in gruppo | *Nome* dà Sali da Morto a *Eroe*. Rialzano chi è KO con un terzo dei PF. |
| Sali senza bersaglio | Nessuno è KO. / È già in piedi. Nello zaino: È in piedi. |
| Petardo della Filanda | 2d6 danni a ogni nemico, senza tirare per colpire. |
| Petardo lanciato | *Nome* lancia un Petardo della Filanda! Botto! *Nemico* perde *N* PF. |
| Petardo fuori dalla battaglia | Si lancia in battaglia. |
| Pozione Potenziante | +1 a colpire e +2 ai danni per tutta la battaglia. |
| Riposo dalla guaritrice | Il gruppo recupera i PF e smaltisce la Fatica. |
| Falò | **Cantastorie:** Qualcuno aveva lasciato acceso un falò. Poi la veglia, il buio e: Si riposarono. Infine, secco: Il gruppo recupera i PF e smaltisce la Fatica. |
| Falò con qualcuno a terra (da approvare) | **Cantastorie:** Chi era a terra si trascinò vicino al fuoco, e si rialzò. Nessuno fece domande. |
| Goblin: Gozzo sparisce | *Nome* si toglie l'orecchino e lo mette al dito. «Nun ce simmo. Nun guradate.» |
| Goblin: critico sul Corazzato | La pentola vola via. Sotto, *Nome* ha un bernoccolo e meno certezze. |
| Broumotto, Guardia | «In guardia!» Broumotto si mette il bastone davanti. |
| Broumotto, Guardia in gruppo | «In guardia!» I novizi si mettono davanti a Broumotto. Senza novizi: «In guardia!» Non risponde nessuno. |
| Ho Contato in gruppo | *Nome* ha contato: ora la Difesa di ogni nemico è in vista. |

### Quando la paura ferma un nemico

**Da approvare.** Testi in `src/data/creatures.ts`. La prima volta che un tipo di nemico esita, in uno scontro, c'è la sua battuta. *Nemico* è il suo nome.

| Nemico | Battuta |
|---|---|
| Spinello | *Nemico* trema tutto e non attacca. Dice che è allergia. |
| Radicante | *Nemico* torna sottoterra per un attimo. Lì non lo guarda nessuno. |
| Sporone | *Nemico* trattiene la tosse e spera di passare inosservato. |
| Minatore Sepolto | *Nemico* smette di scavare. È la prima volta. |
| Panettiere Secco | *Nemico* si nasconde dietro un filone. Non basta. |
| Becchino Smemorato | *Nemico* per una volta ricorda tutto, e non si muove. |
| Ragno gigante | *Nemico* chiude gli occhi e resta fermo. Ci mette un po': sono otto. |
| Novizio | *Nemico* si nasconde dietro il falcetto. È piccolo, il falcetto. |
| Balestriere | *Nemico* chiude anche l'altro occhio, e non tira. |
| Avvelenatrice | *Nemico* trema, e le fiale tintinnano. Non attacca. |
| Zelota | *Nemico* urla, ma stavolta di paura. Il colpo non arriva. |
| Predicatore | *Nemico* cerca la pagina sul coraggio. Manca. |
| Sgherro | *Nemico* si fa coraggio. Non ne trova. |
| Corazzato | *Nemico* conta fino a tre per farsi forza. Al due ricomincia. |
| Gozzo | «Nun tenimmo paura», dice *Nemico*, e resta dov'è. |
| Madama Cocciniglia | A *Nemico* tremano le mani. Così non si cuce. |
| Broumotto | *Nemico* resta dietro il bastone. La chiama strategia. |
| Suor Gramigna | *Nemico* abbassa la falce e prega. Per sé, stavolta. |
| Bandecus | *Nemico* si ferma e si guarda alle spalle. Negherà tutto. |

Le volte dopo, a rotazione:

- *Nemico* esita, e il momento passa.
- *Nemico* fa un passo avanti e due indietro.
- *Nemico* controlla l'ombra alle proprie spalle. Due volte.
- *Nemico* ci ripensa e non attacca.

### Broumotto indica il bersaglio

**Da approvare.** A fine turno, con l'ordine che grida per il turno dopo. *Nome* è l'eroe indicato.

| Ordine | Battuta |
|---|---|
| Guardia | Broumotto indica *Nome* col bastone. «Tutti là. Insieme, stavolta.» |
| Carica | Punta *Nome*. «Tutti dietro!» |
| Riposo | Broumotto indica *Nome* con la pipa. «Riposo per me. Voi, là.» |

Senza novizi in piedi indica solo alla Carica: «Punta *Nome*.»

### La veglia, all'inizio della battaglia

**Da approvare.** In `src/data/campfire.ts`. Il Cantastorie ricorda il vantaggio preso al falò.

| Veglia | Battuta |
|---|---|
| Esau | Esau ripassò l'elenco della terza maledizione. Le difese le aveva già contate. |
| Sigrid | Al falò Sigrid li aveva allenati tutti. I colpi venivano meglio, e nessuno osò lamentarsi. |
| Ludo | Al falò Ludo aveva contato le monete. Da quello scontro ne voleva il doppio. |
| Axel | Axel lanciò la brace che si era portato dal falò. |

### Schede e menu

| Dove | Testo |
|---|---|
| Scheda | *Nome* (lv. *N*) · PF *N*/*N* · Fatica · Nessuna essenza |
| Condizioni, solo per i lettori di schermo | Avvelenato, In fiamme, Spaventato, Avvinghiato, Nascosto, Furia, Esposto, Difesa, Prende la mira, Bloccato, In guardia, Pozione rara |
| Menu delle mosse | Gratis · Fatica +*N* · Forte · Debole |

### Descrizioni delle mosse

| Mossa | Testo |
|---|---|
| Patto Scomodo | Costa 4 PF. Se il nemico ha paura, invece, cura. |
| Quello Dietro di Me | Spaventa. Chi ha già paura salta un turno. |
| Grido alle Stelle | Furia per 3 turni: +4 Potere, meno danni subiti. |
| Spallata del Menhir | Agisce per ultima. +1d8 se è stata colpita. |
| Il Sangue Chiama | -2 a colpire, ma se manca fa metà danni. |
| Dietro il Muretto | Nascosto: -5 al nemico, poi Attacco Furtivo. |
| Dove Fa Male (da approvare) | Il prossimo colpo di Ludo fa critico più spesso. |
| Mano dall'Altrove (da approvare) | Spaventa: mira peggio, e a volte esita. |
| Dardo Infuocato | Forte contro Rovo. |
| Urlo Rovente | Colpisce sempre. -2 Difesa per 3 turni. |
| Sangue di Drago | +2d8 se è in fiamme. Con un 1 si ferisce. |

### Passive

| Passiva | Testo |
|---|---|
| Sangue Caldo | Ogni tanto anche le altre mosse incendiano. |
| Pelle Dura | Sotto metà PF subisce meno danni. |
| Contropiede | Chi lo manca riceve 1d6 danni. |
| Ho Contato | Dopo due turni svela la Difesa del nemico. |

## Schermate finali

**Approvati dall'utente**, salvo le tre righe indicate. Testi in `src/data/finale.ts`. Tre titoli, otto esiti. Prima il racconto, poi la sorte dei capi, poi la frase di chi guida.

### L'ultima pagina: battaglia vinta

> **Cantastorie:** All'alba il libro era ancora aperto. L'ultima pagina tornò al suo posto, e combaciava. Era ancora bianca, e la penna era loro. (da rivedere con l'utente)
> **Cantastorie:** Il finale lo scrive chi ce l'ha in mano, no?
> **Cantastorie:** Esau dettò i fatti, Axel aggiunse i ringraziamenti, Ludo tolse le parole di troppo. Sigrid controllò la calligrafia, tenendo il foglio al contrario.
> **Cantastorie:** I morti tornarono a letto. La strada, oltre il ponte, portava di nuovo da qualche parte.

> **Axel:** «Ho chiesto di aggiungere "grazie" in fondo. Me ne hanno concesso uno.»
> **Esau:** «Le assi del ponte sono ancora ventisei. Domani possiamo aggiustarlo. L'ho scritto anche nel libro, in nota.»
> **Sigrid:** «L'ho riletto tutto. È buono. Soprattutto la parte in alto.»
> **Ludo:** «Fine.»

### Un finale d'autore: trattato, l'oro

> **Cantastorie:** Bandecus partì al tramonto con il loro oro. Andò a cercare F.K. Cola, l'autore, per fargli scrivere altre storie.
> **Cantastorie:** Lo trovò tre mesi dopo, in ritardo con tutte le consegne. Rovoscuro, Cola lo chiuse in una riga. Il villaggio si svegliò lo stesso.
> **Cantastorie:** Il villaggio era libero. Il gruppo era al verde. Nonna Ortica fece credito, e lo fece pesare.

> **Axel:** «L'oro va e viene. Il nostro è andato. Ringrazio comunque chi lo ha portato.»
> **Esau:** «Ci sono rimaste zero monete. È un conto facile.»
> **Sigrid:** «Tutto quell'oro per far scrivere qualcuno. Bastava chiedere a me.»
> **Ludo:** «Non parlatemi.»

### Un finale d'autore: trattato, un lettore

**Resta Axel**
> **Cantastorie:** Axel restò alla torre per una stagione. Leggeva con sentimento, e si fermava a chiedere se andava tutto bene.
> **Cantastorie:** Al capitolo dodici Bandecus si commosse, e diede la colpa alla polvere. Axel spolverò, per cortesia.
> **Cantastorie:** In autunno Axel tornò con una lettera di ringraziamento firmata da un drago. Graele era al cancello da un po'. Passava di lì.

**Resta Esau**
> **Cantastorie:** Esau restò alla torre per una stagione. Lesse tutto, anche le note, anche i numeri di pagina.
> **Cantastorie:** Bandecus imparò a fare domande brevi. Le risposte non lo erano, e scoprì che non gli dispiaceva.
> **Cantastorie:** Il primo giorno d'autunno Esau tornò in orario, con centosei pagine di osservazioni. Il drago se ne andò con la copia.

**Resta Sigrid**
> **Cantastorie:** Sigrid restò alla torre per una stagione. Teneva il libro aperto davanti a sé, sempre alla stessa pagina.
> **Cantastorie:** Ne uscirono quarantuno storie. In tutte c'era un cinghiale. Bandecus non chiese mai a che capitolo fossero.
> **Cantastorie:** In autunno Sigrid tornò con una zanna di drago in prestito. Il drago partì in cerca di F.K. Cola. Voleva sapere che fine avessero fatto i cinghiali.

**Resta Ludo**
> **Cantastorie:** Ludo restò alla torre per una stagione. Finì il libro in due giorni. Poi giocarono a carte.
> **Cantastorie:** Bandecus perse per la prima volta in quattro secoli. Chiese la rivincita. Anche la rivincita andò così.
> **Cantastorie:** In autunno Ludo tornò con un candelabro in più. Il drago volò via leggero, e non solo di umore.

> **Axel:** «Gli abbiamo preparato una torta di bentornato. Poi una seconda. La prima l'ha assaggiata Sigrid.»
> **Esau:** «Una stagione dura novantuno giorni. Il ritorno è stato il novantunesimo. Ho apprezzato.»
> **Sigrid:** «Senza uno di noi il campo era troppo grande. Ma non l'ho detto a nessuno. Neanche adesso.»
> **Ludo:** «In quattro si mangia peggio. Va bene così.»

### Un finale d'autore: trattato, un racconto ogni autunno

> **Cantastorie:** Bandecus se ne andò al tramonto, con il libro sotto un'ala, senza l'ultima pagina e senza salutare nessuno. (da rivedere con l'utente)
> **Cantastorie:** Il miasma ci mise una settimana ad andarsene. Anche lui senza salutare.
> **Cantastorie:** Sul calendario di Nonna Ortica comparve un cerchio rosso, in autunno. Accanto aveva scritto: «portare i dettagli».

> **Axel:** «Una promessa è una promessa. Porterò io i biscotti. Graele si è offerta di aiutarmi. Ho risposto "buonasera".»
> **Esau:** «Ho cominciato a prendere appunti. Sono a pagina nove e non siamo ancora usciti dalla torre.»
> **Sigrid:** «Lo abbiamo convinto a parole. Non raccontatelo in giro.»
> **Ludo:** «Parlate voi.»

### Un finale d'autore: trattato, la parte migliore

> **Cantastorie:** Il libro finì bene. Soprattutto per il drago, che nelle ultime sei pagine non perdeva una battuta.
> **Cantastorie:** Nel testo Bandecus era saggio, temuto e alto il doppio. I critici della valle parlarono di un personaggio memorabile.
> **Cantastorie:** Lui partì con una copia sotto l'ala. L'aveva già sottolineata.
> **Cantastorie:** Rovoscuro si svegliò a pagina nuova. Gli abitanti cercarono il proprio nome e lo trovarono, in piccolo.

> **Axel:** «Ci ha fatto dedicare mezza riga. La trovo una mezza riga molto generosa.»
> **Esau:** «Il monologo dura undici minuti. Ne avevamo concordati dieci.»
> **Sigrid:** «Io nel libro ci sono. L'ho visto subito.»
> **Ludo:** «Mi ha chiamato "il quarto uomo". Siamo in quattro. Fa niente.»

### Un'altra storia: ingannato, finale falso

> **Cantastorie:** Bandecus partì la notte stessa, verso la prima biblioteca della lista. Cercava il seguito.
> **Cantastorie:** Il seguito non esisteva. I bibliotecari, che sono gente prudente, gli dissero che era in prestito.
> **Cantastorie:** A Rovoscuro il libro restò sul leggio, con una pagina bianca in fondo. Nessuno di loro aveva fretta di riempirla. (da rivedere con l'utente)

> **Axel:** «Ho detto una bugia a un drago. Vi prego di non dirlo a mia madre.»
> **Esau:** «Tecnicamente un seguito potrebbe esistere. Basta che F.K. Cola lo scriva prima che il drago lo trovi.»
> **Sigrid:** «L'ho letta io, la pagina. Con la voce giusta si legge qualunque cosa.»
> **Ludo:** «Se torna, siamo fuori.»

### Un'altra storia: ingannato, rivelazione

> **Cantastorie:** Bandecus abbandonò il libro a faccia in giù, che per un lettore è un insulto molto preciso.
> **Cantastorie:** Scrisse a F.K. Cola una lettera di quaranta pagine. Cola rispose con una cartolina: «Lo so.»
> **Cantastorie:** Il drago andò a cercarsi un'altra storia, possibilmente già finita. Quella di Rovoscuro, intanto, ricominciò.

> **Axel:** «Mi è dispiaciuto rovinargli il finale. Gli ho mandato un biglietto. Senza anticipazioni.»
> **Esau:** «Gli abbiamo detto la verità. Di solito va peggio.»
> **Sigrid:** «Bianca. L'avevo detto subito, io, che non c'era scritto niente.»
> **Ludo:** «Tre anni. Bastava girare pagina.»

### Un'altra storia: ingannato, registro

> **Cantastorie:** Quella notte la Congrega della Linfa Nera corse molto forte, in molte direzioni. Bandecus volava piano: aveva la lista.
> **Cantastorie:** Il drago non tornò. Aveva scoperto che il recupero crediti lo divertiva più della letteratura.
> **Cantastorie:** A Rovoscuro restarono la quiete, un registro pieno di verde e una mucca, trovata viva e molto riposata.

> **Axel:** «Sono stato un revisore per undici minuti. Mi è piaciuto più di quanto dovrei ammettere.»
> **Esau:** «Io ho detto solo cose vere. Le ho dette nell'ordine più utile.»
> **Sigrid:** «Lo abbiamo battuto con l'aritmetica. Non so come sentirmi.»
> **Ludo:** «Tre candelabri. Io ne ho contati quattro.»

## Trattare: tre domande e un'offerta

**Approvati dall'utente**, salvo la terza domanda e gli esiti delle offerte, cambiati e **da rivedere con l'utente**. Testi in `src/data/parley/treat.ts`. La colonna CD non si mostra mai. Chi è KO tace.

### Domande

> **Bandecus:** Volete parlare. Lo fanno in molti, di solito quando hanno già perso il filo.
> **Bandecus:** Perché dovrei ascoltarvi?

| Risposta | CD | Reazione |
|---|---|---|
| Perché vuole sapere come finisce | -2 | *Il drago si fermò con la pagina a mezz'aria.* **Bandecus:** Che insinuazione volgare. Proseguite. |
| Perché è tardi, e siamo tutti stanchi | 0 | **Bandecus:** È tardi da tre anni. Io mi sono organizzato. **Ludo:** Si vede dal cuscino. |
| Perché glielo chiediamo per favore | +1 | **Bandecus:** Per favore. Lo leggo spesso, di solito poco prima di un incendio. **Axel:** Il mio era sincero. |
| Perché siamo in quattro | +2 | **Bandecus:** Quattro. Ho letto elenchi più lunghi. Alcuni avevano perfino una trama. **Sigrid:** Io conto per tre. |

> **Bandecus:** E del villaggio che cosa mi importa?

| Risposta | CD | Reazione |
|---|---|---|
| Niente. Ma i personaggi fermi annoiano | -2 | **Bandecus:** Il mugnaio muore nello stesso modo da tre anni. *Il drago restò sulla pagina, senza leggerla.* |
| Ci abita della gente | 0 | **Bandecus:** Della gente. Sì. Compare spesso, soprattutto nei capitoli di mezzo. **Esau:** Compare anche a colazione. L'ho vista. |
| Nonna Ortica si arrabbia | +1 | **Bandecus:** La signora del tappeto. Le sue sfuriate occupano mezzo libro. *Il drago controllò, per scrupolo, che la porta fosse chiusa.* |
| È nostro | +2 | **Bandecus:** Vostro. Che parola comoda. La usano anche i miei fedeli, per le cose altrui. **Ludo:** Anch'io. |

> **Cantastorie:** La pagina si aprì sul libro. Era bianca.
> **Bandecus:** Dunque il finale è da scrivere. Il mio è pronto: muoiono tutti. È un classico.
> **Bandecus:** Voi che finale mi proponete?

Se sa già che è bianca, prima delle stesse risposte:
> **Cantastorie:** La pagina tornò davanti al drago. Era sempre bianca.
> **Bandecus:** Il finale è ancora da scrivere. Il mio è sempre quello: muoiono tutti.
> **Bandecus:** Voi che finale mi proponete?


| Risposta | CD | Reazione |
|---|---|---|
| Uno che non ha previsto | -2 | **Bandecus:** Li ho previsti tutti. *Poi tacque. Contò qualcosa sulle unghie, e ricominciò da capo.* |
| Uno breve | 0 | **Bandecus:** Breve. Almeno avete rispetto per l'ora. |
| Uno lieto | +1 | **Bandecus:** Lieto. Con le nozze, immagino, e qualcuno che porta una torta. **Axel:** La torta si può organizzare. |
| Quello in cui lei perde | +2 | **Bandecus:** Coraggioso. È il finale di tutte le prime stesure. **Sigrid:** Perché è buono. |

### Offrire tutto l'oro

> Ogni moneta del gruppo, fino all'ultima.

**Proposta**
> **Cantastorie:** Le monete finirono tra le offerte, tutte insieme. Fecero un rumore breve.
> **Ludo:** Le conti dopo. Così non vedo.
> **Bandecus:** State cercando di comprarmi. Almeno è un genere che conosco.

**Riesce**
> **Bandecus:** Con questo si paga un autore. Troverò F.K. Cola: il finale lo scriverà lui, e poi altre storie.
> **Cantastorie:** Il drago raccolse le monete nel risvolto di un'ala. Non ne dimenticò una.
> **Ludo:** Nemmeno una.

**Fallisce**
> **Bandecus:** Ho già dell'oro. Ci dormo sopra, ed è scomodo.
> **Bandecus:** Il mio finale non è in vendita. Lo scrivo io: muoiono tutti.
> **Cantastorie:** Il drago spinse via le monete con la coda, chiuse il libro e si alzò. E fu battaglia.

### Offrire un lettore

> Uno di voi resta a leggergli ad alta voce per una stagione.

#### Lettore: Esau

**Proposta**
> **Esau:** Resto io. Leggo tutto, anche le note. Mi servono gli orari dei pasti.
> **Bandecus:** Anche le note. Nessuno legge le note.

**Riesce**
> **Bandecus:** Una stagione. In autunno ve lo restituisco, annotato.
> **Esau:** Preferisco tornare senza annotazioni.
> **Bandecus:** Con qualcuno che mi legge non ho tempo di scrivere. La pagina tenetela voi.
> **Cantastorie:** Esau si sedette accanto al libro, alla distanza concordata, e cominciò.

**Fallisce**
> **Cantastorie:** Esau aprì il libro e lesse con cura anche la dedica. Non era per il drago.
> **Bandecus:** Quella pagina si salta. Si è sempre saltata.
> **Bandecus:** Con letture così, tanto vale scrivere. Il finale è mio: muoiono tutti.
> **Cantastorie:** Un colpo di coda, senza alzarsi, ed Esau non si rialzò. Toccò combattere in tre.

#### Lettore: Sigrid

**Proposta**
> **Sigrid:** Resto io. Leggo benissimo. Soprattutto ad alta voce.
> **Bandecus:** Una barbara lettrice. Non ne avevo ancora catalogate.

**Riesce**
> **Cantastorie:** Sigrid aprì il libro al contrario e attaccò con una caccia al cinghiale.
> **Bandecus:** Non è quello che c'è scritto. È meglio. Resta per una stagione.
> **Sigrid:** Io leggo sempre così.
> **Bandecus:** Con qualcuno che mi legge non ho tempo di scrivere. La pagina tenetela voi.

**Fallisce**
> **Cantastorie:** Sigrid aprì il libro e lesse con grande sicurezza: «SIGRID SIGRID SIGRID.»
> **Bandecus:** Il capitolo, così, perde qualcosa.
> **Bandecus:** Con letture così, tanto vale scrivere. Il finale è mio: muoiono tutti.
> **Cantastorie:** Un colpo di coda, senza alzarsi, e Sigrid non si rialzò. Toccò combattere in tre.

#### Lettore: Ludo

**Proposta**
> **Ludo:** Resto io. Leggo piano e poco.
> **Bandecus:** Un lettore conciso. Una contraddizione. Mi incuriosisce.

**Riesce**
> **Bandecus:** Salta le descrizioni e arriva ai fatti. Non ci avevo mai pensato. Rimane.
> **Bandecus:** Con qualcuno che mi legge non ho tempo di scrivere. La pagina tenetela voi.
> **Ludo:** Una stagione. Non un giorno di più.
> **Cantastorie:** Il drago annuì e gli fece posto sul letto di offerte.

**Fallisce**
> **Cantastorie:** Il primo capitolo, letto da Ludo, durò una frase: «Succedono cose.»
> **Bandecus:** Avete tagliato ottanta pagine di paesaggio. Le mie preferite.
> **Bandecus:** Con letture così, tanto vale scrivere. Il finale è mio: muoiono tutti.
> **Cantastorie:** Un colpo di coda, senza alzarsi, e Ludo non si rialzò. Toccò combattere in tre.

#### Lettore: Axel

**Proposta**
> **Axel:** Sarei onorato di restare. La ringrazio per l'occasione.
> **Bandecus:** Mi ringraziate in anticipo. Nessuno mi ringrazia, neanche dopo.

**Riesce**
> **Bandecus:** Buona dizione, nessuna fretta, chiede scusa alle virgole. Una stagione.
> **Bandecus:** Con qualcuno che mi legge non ho tempo di scrivere. La pagina tenetela voi.
> **Axel:** Grazie. Qualcuno avvisi Graele che farò tardi. Anzi, no. Sì.
> **Cantastorie:** Axel si schiarì la voce, con molto garbo, e cominciò.

**Fallisce**
> **Cantastorie:** Axel lesse con sentimento. Al terzo sospiro gli scappò una scintilla sul margine.
> **Bandecus:** Era una prima edizione.
> **Bandecus:** Con letture così, tanto vale scrivere. Il finale è mio: muoiono tutti.
> **Cantastorie:** Un colpo di coda, senza alzarsi, e Axel non si rialzò. Toccò combattere in tre.

### Un racconto ogni autunno

> Tornare ogni anno a raccontargli com'è andata.

**Proposta**
> **Cantastorie:** La proposta era semplice: ogni autunno, un anno di notizie raccontate a voce.
> **Axel:** Porteremmo anche i biscotti.
> **Bandecus:** Un seguito a puntate. Avete idea di quanto poco succeda, in un anno?

**Riesce**
> **Bandecus:** Siete noiosi in un modo che non conoscevo. Mi piace. Me ne vado.
> **Bandecus:** La pagina tenetela. Voglio sapere come la finite.
> **Bandecus:** Ogni primo giorno d'autunno verrete a raccontarmi l'anno. Con i dettagli. Tutti.
> **Esau:** Allora per me va bene. Ne ho molti.

**Fallisce**
> **Bandecus:** Un discorso commovente. Ho sbadigliato solo due volte.
> **Bandecus:** La risposta è no.
> **Bandecus:** Un anno non lo aspetto. Il finale lo scrivo stasera: muoiono tutti.
> **Cantastorie:** Il drago mise un segnalibro e si alzò. E fu battaglia.

### La parte migliore nel libro

> Scrivere il finale e dare a lui il ruolo più bello.

**Proposta**
> **Cantastorie:** La proposta era questa: nel finale, la parte migliore toccava al drago.
> **Axel:** Scritta con ogni riguardo.
> **Bandecus:** Di solito mi tocca il mostro: poche battute e un punto debole tra le scaglie.

**Riesce**
> **Bandecus:** Con un monologo. Senza interruzioni. E nessuna scaglia mancante.
> **Sigrid:** Una scaglia piccola.
> **Bandecus:** Nessuna. Accetto: scrivete voi. Me ne vado prima che scegliate gli aggettivi.

**Fallisce**
> **Bandecus:** La parte migliore ce l'ho già: sto seduto e leggo.
> **Bandecus:** E ce n'è una anche migliore: l'autore. Il finale lo scrivo io: muoiono tutti.
> **Cantastorie:** Il drago chiuse il libro, cercò l'inchiostro e si alzò. E fu battaglia.

## Ingannare: i tre trucchi

**Approvati dall'utente**, salvo le battute cambiate sulla pagina bianca, **da rivedere con l'utente**. Testi in `src/data/parley/trick.ts`. La colonna CD non si mostra mai. Chi è KO tace.

### Leggergli un finale falso

> L'ultima pagina in mano, e una storia inventata sul momento.

**Proposta**
> **Cantastorie:** L'ultima pagina si alzò davanti agli occhi del drago, dal lato giusto per non fargliela vedere.
> **Bandecus:** Volete leggermela voi? Prima di ascoltare, permettetemi qualche domanda.

> **Bandecus:** Chi l'ha scritta?

| Risposta | CD | Reazione |
|---|---|---|
| Non è firmata. È il suo difetto | -2 | **Bandecus:** F.K. Cola firma solo le copertine. Le pagine le nega. *Il drago si sporse di un palmo.* |
| Un monaco | 0 | **Bandecus:** Un monaco. Ne conosco. Scrivono molto e finiscono poco. |
| Io | +1 | **Bandecus:** Voi. Che fortuna. E io che cercavo un certo F.K. Cola. |
| Lei | +2 | **Bandecus:** Io. Me ne ricorderei. Ricordo tutto quello che non ho finito. |

> **Bandecus:** La carta sembra nuova.

| Risposta | CD | Reazione |
|---|---|---|
| Era chiusa al buio, tra le ossa | -2 | *Il drago annusò l'aria, e per un momento chiuse gli occhi.* **Bandecus:** Continuate. |
| È carta buona | 0 | **Bandecus:** La carta buona ha questo difetto: si lascia scrivere da chiunque. |
| È nuova | +1 | **Bandecus:** Nuova. Che sincerità riposante. **Esau:** Invecchierà. |
| Quale carta? | +2 | **Bandecus:** Quella che avete in mano. **Ludo:** Ah. Quella. |

> **Bandecus:** E il drago, alla fine?

| Risposta | CD | Reazione |
|---|---|---|
| Se ne va, e nessuno capisce perché | -2 | *Il drago restò immobile a lungo.* **Bandecus:** Senza spiegazioni. I critici ne parlerebbero per secoli. |
| Dorme | 0 | **Bandecus:** Dorme. Un finale riposato. Certi autori ci campano. |
| È felice | +1 | **Bandecus:** Felice. Poveretto. E che cosa fa, tutto il giorno? **Sigrid:** Mangia. |
| Muore | +2 | **Bandecus:** Naturalmente. Mi stupisce solo che non ci sia un cavaliere. **Sigrid:** Ci sono io. |

**Riesce**
> **Cantastorie:** Il drago ascoltò fino all'ultima riga, inventata come tutte le altre.
> **Bandecus:** C'è un seguito. Si capisce benissimo. Devo trovarlo.
> **Esau:** Nessuno ha detto che esiste.
> **Cantastorie:** Il drago non sentiva più: stava già scegliendo quali libri portarsi.
> **Cantastorie:** Della pagina si era già dimenticato. Restò a loro.

**Fallisce**
> **Bandecus:** La pagina è bianca. La vedo da qui, in controluce. Allora il finale lo scrivo io.
> **Cantastorie:** Il drago chiuse il libro senza segnare il punto e si alzò. E fu battaglia.

### Rivelargli il finale

> Dirgli come va a finire, senza aspettare che ci arrivi.

**Proposta**
> **Cantastorie:** Qualcuno annunciò di sapere come finiva il libro. Il drago alzò un'unghia.
> **Bandecus:** Se state per dirmelo, vi consiglio di pensarci. A lungo.

> **Bandecus:** State bluffando. Come fareste a saperlo?

| Risposta | CD | Reazione |
|---|---|---|
| L'abbiamo letto. Non le piacerà | -2 | *Il drago si coprì gli occhi con un'ala. Poi lasciò uno spiraglio.* |
| La pagina era in una caverna | 0 | **Bandecus:** Una caverna. Gli editori peggiorano. |
| Ce l'ha detto un goblin | +1 | **Bandecus:** Un goblin. La qualità delle fonti mi commuove. **Ludo:** Parlava al plurale. Vale doppio. |
| L'abbiamo sognato | +2 | **Bandecus:** Un sogno. Il rifugio di chi non ha preso appunti. **Esau:** Io li prendo anche dopo i sogni. |

> **Bandecus:** Non ditemelo. Ditemi solo chi muore.

| Risposta | CD | Reazione |
|---|---|---|
| Nessuno. Ed è questo il brutto | -2 | **Bandecus:** Nessuno. Avevo puntato tutto sul mugnaio. *Il libro si abbassò. Di poco, ma si abbassò.* |
| Qualcuno, come sempre | 0 | **Bandecus:** Come sempre. Un genere solido, il come sempre. |
| Un personaggio minore | +1 | **Bandecus:** Non esistono personaggi minori. Esistono lettori distratti. |
| Il drago | +2 | **Bandecus:** Il drago. Ma pensate. Che sorpresa assoluta. **Sigrid:** Prego. |

> **Bandecus:** E l'ultima frase? Non ditela. Ditemi soltanto com'è.

| Risposta | CD | Reazione |
|---|---|---|
| Così corta che l'ha quasi già letta | -2 | *Il drago, senza volerlo, aveva smesso di respirare.* **Bandecus:** Insolenti. |
| Scritta in piccolo | 0 | **Bandecus:** In piccolo. Ormai si risparmia su tutto. |
| Molto bella | +1 | **Bandecus:** Molto bella. Si dice così delle frasi che non si ricordano. |
| Lunga, con una morale | +2 | **Bandecus:** Con una morale. Allora non ho nessuna fretta. **Axel:** Posso riassumerla, se preferisce. |

**Riesce**
> **Cantastorie:** Qualcuno lo disse piano: «Finisce con una pagina bianca.»
> **Bandecus:** Bianca. Tre anni. Per una pagina bianca.
> **Bandecus:** Con F.K. Cola ho chiuso. Tenetevelo, il vostro libro: non ho più voglia neanche di scriverlo.
> **Cantastorie:** Il drago posò il libro a faccia in giù, cosa che non aveva mai fatto, e se ne andò.

**Fallisce**
> **Cantastorie:** La frase non fece in tempo a finire.
> **Bandecus:** Detesto le anticipazioni. Perfino quelle sbagliate.
> **Cantastorie:** Offeso, Bandecus trattenne il fiato. Le pietre tremarono. E fu battaglia.

### Mostrargli i conti della Congrega

> Fingersi revisori. Serve il registro delle offerte.

**Proposta**
> **Cantastorie:** Il registro si aprì sotto il naso del drago, con l'aria di un controllo annuale.
> **Ludo:** Revisori.
> **Axel:** Ehm. Precisamente. Siamo qui per il controllo annuale dei conti.
> **Bandecus:** Non ricordo di avere dei revisori.
> **Esau:** Pagina quaranta. Mancano quattromiladuecentododici monete, alla voce «varie». Questo è vero.

> **Bandecus:** E da quando avrei dei revisori?

| Risposta | CD | Reazione |
|---|---|---|
| Da quando mancano i soldi | -2 | *Il drago avvicinò il registro con un'unghia. Il libro, per una volta, aspettò.* |
| Da sempre. Lavoriamo in silenzio | 0 | **Bandecus:** In silenzio. Una dote rara, che avete appena perso. |
| Da lunedì | +1 | **Bandecus:** Da lunedì. Qui è martedì da tre anni. Siete in ritardo, o molto in anticipo. |
| Ci ha assunti lei | +2 | **Bandecus:** Io. E vi avrei scelti così. Dovevo essere molto distratto. |

> **Bandecus:** I miei fedeli sono devoti. Perché dovrebbero sbagliare i conti?

| Risposta | CD | Reazione |
|---|---|---|
| Non sbagliano. Scelgono | -2 | *Il drago contò le offerte del suo letto, una per una, con gli occhi.* |
| Le due colonne non tornano | 0 | **Bandecus:** Le colonne tornano di rado. Anche nei templi. |
| Sono cattive persone | +1 | **Bandecus:** Naturalmente. Le ho prese per questo. **Sigrid:** Si picchiano male. |
| La devozione non sa far di conto | +2 | **Bandecus:** Un aforisma. Ci avete lavorato, si sente. |

> **Bandecus:** E voi, da tutto questo, che cosa ci guadagnate?

| Risposta | CD | Reazione |
|---|---|---|
| La parcella | -2 | *Il drago annuì lentamente, come tra colleghi.* **Bandecus:** Quanto? |
| È il nostro lavoro | 0 | **Bandecus:** Il lavoro. Ne ho sentito parlare. Nei libri. |
| La soddisfazione | +1 | **Bandecus:** La soddisfazione. Non compare in nessuna colonna. |
| Vogliamo solo aiutarla | +2 | **Bandecus:** Che premura. L'ultimo che me l'ha detto vendeva tuniche. |

**Riesce**
> **Cantastorie:** Il drago tornò a pagina quaranta. Lesse la voce «varie» due volte.
> **Bandecus:** Varie. VARIE.
> **Bandecus:** Tre candelabri. Una mucca. Mi avevano detto che era morta di gioia.
> **Sigrid:** Ci dispiace per la mucca.
> **Bandecus:** Con permesso. Devo parlare con il mio personale.
> **Cantastorie:** Partì senza chiedere della pagina. Restò a loro.

**Fallisce**
> **Bandecus:** Revisori. Con quelle facce.
> **Bandecus:** Il registro lo leggerò dopo. Prima la pagina.
> **Cantastorie:** Il drago lo chiuse, lo mise da parte e si alzò. E fu battaglia.

## Cose esaminate, porte e casse

**Approvate dall'utente.** Le dice tutte il Cantastorie. Testi in `src/data/village.ts`, `src/core/brews.ts` e `src/scenes/map/`. Dove c'è *N* o *Nome* il testo cambia in gioco.

- Il risveglio arrivò poco lontano: molte ammaccature, pochi danni. I cultisti non avevano guardato bene.
- Sotto i sacchi c'erano degli infusi. Scaduti, ma le ortiche non lo sapevano.
- Era il fondo cassa del mercato. Il mercato non fece obiezioni.
- C'era un vasetto di miele. Le api avevano lasciato un reclamo scritto.
- C'erano monete cucite in un cuscino. In quella casa dormivano scomodi, ma ricchi.
- C'erano due infusi tra le mele marce. Avevano un retrogusto di mela marcia.
- C'era un salvadanaio a forma di drago. Romperlo diede una certa soddisfazione.
- Era la merenda dei filatori. Non era verde: quindi era avanzata.
- Erano le paghe dei filatori, mai ritirate. Una busta diceva «scusate».
- Qualcuno aveva nascosto del miele nell'erba alta e poi aveva avuto troppa paura di tornare.
- Erano offerte per Bandecus, voce «varie». Nessuno se ne accorse. Succedeva spesso.
- Erano le provviste di un giardiniere. Il biglietto diceva «torno appena la pianta mi lascia».
- Erano offerte respinte, con un cartellino di pugno del drago: «Miele. Di nuovo.»
- Dietro i barattoli vuoti c'era un barattolo meno vuoto.
- C'era un infuso, tra due libri sulla pazienza.
- C'era un libro cavo, pieno di monete. Il titolo era «Non aprire».
- C'era del miele, etichettato «colla». Il trucco aveva funzionato fino a quel giorno.
- Era il ricavato dell'ultimo raccolto. Le mele chiesero la loro parte.
- C'era un vasetto nascosto dietro i rocchetti. Qualcuno lo aveva anche ricamato.
- Era il posto del registro delle mance. Le mance c'erano ancora, il registro no.
- La porta era chiusa. Un biglietto diceva: «La chiave ce l'ha il balestriere del pozzo. Non è un invito».
- La porta era chiusa. Un biglietto diceva: «Chiave al novizio della piazza. Ricordargli che ce l'ha».
- La porta era chiusa. Un biglietto diceva: «LA CHIAVE È DALLO ZELOTA DELLA PORTA DI PIETRA». Lo si sentiva fin da lì.
- La porta era chiusa. Un biglietto diceva: «Chiave all'avvelenatrice della Filanda. Lavarsi le mani, dopo».
- La runa scoppiò in una vampata, all'altezza della faccia.
- La runa sputò scintille, poi si spense con un sospiro.
- La runa scoppiò. Una lapide vicina si voltò dall'altra parte.
- La runa scoppiò, e gli stivali di Axel fumarono.
- La porta era aperta. Da vicino si sentiva che aveva fatto uno sforzo.
- Dalla casa sotto la palizzata arrivò una voce: «Prima vi fate vedere da me. Poi andate a farvi rovinare».
- In N spostarono i tronchi. Il sentiero era libero.
- Erano rovi vivi, e di cattivo umore. Dall'altro lato i rami sembravano secchi.
- Da quella parte i rami erano secchi e si spezzarono. La scorciatoia restò aperta.
- Era chiusa a chiave. Dentro qualcuno si schiarì la voce.
- La chiave girò. La cantina era aperta.
- Qualcosa si spezzò nella serratura. Restavano la chiave, o le maniere forti.
- Il rumore, intanto, aveva attirato qualcuno.
- La chiave girò. La porta era aperta.
- La porta cadde. Dentro, qualcosa di fragile smise di esserlo.
- Uno scatto, e la porta si aprì. Senza un graffio.
- Un rametto. C'è sempre un rametto, in queste storie.
- Ludo gli arrivò alle spalle. Non se ne accorse nessuno, lui compreso.
- Lì avevano già frugato. Restava la polvere, e la lasciarono per educazione.
- C'erano solo spiccioli. Il resto, se c'era, rimase ben nascosto.
- Qualcosa si era rotto quando la porta era caduta. Nessuno guardò Sigrid.
- La runa era spenta. La pietra aveva detto tutto quello che aveva da dire.
- Un calore gentile passò da uno all'altro, e la stanchezza svanì.
- Bolliva. Nessuno chiese che cosa.
- Era tinta verde, da tuniche. Sul bordo, a gesso: quaranta. Sotto, più grande: DA PAGARE.
- Erano piante carnivore, ben nutrite. Una si leccò un petalo e guardò le caviglie dei presenti.
- Erano offerte per Bandecus: monete, candelabri, un formaggio con una dedica. Il formaggio era stato assaggiato e respinto.
- C'erano dei panni stesi. Uno si scostò per farli passare, poi finse di essere un panno.
- Lo scaffale era vuoto. La polvere, però, era in ordine di altezza.
- C'erano sacchi vuoti e un topo che non intendeva collaborare.
- Il pozzo era profondo. Dal fondo saliva una voce, e un rumore di dadi.
- C'era una boccetta che tremava da sola. L'etichetta diceva «solo adulti convinti».
- C'era un liquido denso, con dentro un ramoscello. Il ramoscello aveva una foglia nuova.
- C'era una bottiglia piena di fumo. A guardarla troppo, non la si trovava più.
- C'era una fiaschetta con un sorso solo. Qualcuno lo aveva lasciato con molta forza di volontà.
- Erano tronchi pesanti. Servivano almeno N persone, e ce n'erano N.
- La porta era chiusa, ma la chiave ce l'avevano: casa.
- La porta resse. Nome sostenne che stesse per cedere.
- La tasca era già occupata: c'era la sua mano.
- Ludo sfilò qualche moneta. / Ludo sfilò una chiave.
- Qualcosa si mosse, e aveva più gambe di loro.
- Clic. Non era un bel clic.
- Era una trappola per topi, taglia unica.
- C'era una pietra incisa, tiepida. Nome provò a leggerla.
- Sigrid si concentrò.
- E Nome si unì al viaggio. Ripresero fiato insieme. (il primo compagno) / E Nome si unì a loro. Tutti ripresero fiato.
- Adesso bastavano per spostare il prossimo sbarramento. / Erano di nuovo in quattro. Lo sbarramento a nord portava al ponte.
- Dal buio volarono fuori N monete. Una era bagnata. / N monete caddero nel pozzo. Il tonfo arrivò dopo un po'.
- Lontano, sulla Porta di Pietra, si accese un incavo. Ne mancava uno. / Ne mancavano due.
- Lontano, la Porta di Pietra emise un suono lungo e basso. I tre incavi erano accesi.
