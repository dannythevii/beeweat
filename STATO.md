# Beeweat: stato del progetto

Aggiornato il 2 gennaio 2027. Da aggiornare a ogni versione.

| | Versione | Dove |
|---|---|---|
| Online (ramo `main`) | 15.26 | app.beeweat.com |
| Precedente, per tornare indietro | 15.25 | commit `29dbf43` |

## Novità della 15.26

Pubblicata il 2 gennaio 2027. L'app si ripara da sola sul telefono; la manutenzione a distanza, mai attivata, è tolta da app, pannello e informativa.

| Quando parte | Che cosa fa |
|---|---|
| Da sola, una volta a settimana, 5 secondi dopo l'apertura | rinnova le notifiche già permesse, riprova i cieli in attesa, prende la versione nuova se c'è |
| Tasto **Ripara l'app** nel Profilo | le stesse cose, più memoria temporanea svuotata; alla fine un riepilogo |
| Stesso tasto nella schermata «Ops, l'alveare è inciampato» | come sopra, e riscarica dal server la copia del profilo |

- **Esempio**: ultima volta lunedì 4, alla prima apertura da lunedì 11 riparte. Ad app chiusa non può lavorare.
- **Non tocca** accesso, preferenze e cieli in attesa. Se un cielo sta partendo in quel momento, chiede prima di continuare.
- **Da sola non ricarica** l'app se l'ape scrive, ha un'altra schermata aperta o sta mandando un cielo: resta l'avviso «È pronta Beeweat…».
- **Da sola non cancella** i file che controllano le foto, per non consumare i giga delle api.
- **Senza internet** il tasto avvisa e non fa nulla.
- **Informativa**, punti 2, 3, 6, 9, 10, 11 e 14: tolta la manutenzione, aggiunta la riparazione al punto 10. Italiano e inglese. Non letta da un legale.
- **Pannello**: in Assistenza sparisce il riquadro della manutenzione; risposta pronta nuova, **Riparare**.
- Corretti anche: i testi poco leggibili della schermata d'errore e una scritta tecnica che compariva sotto le foto del Profilo mentre caricavano.

**Se l'app non si avvia** (schermata vuota), lavora un controllo scritto in `index.html`, che funziona anche quando il resto non parte:

| Che cosa trova | Che cosa succede |
|---|---|
| Scarica ancora dopo 45 secondi | «La rete è lenta», e continua ad aspettare |
| Il server non risponde | «Beeweat non risponde»: dice che reinstallare non serve |
| Il server risponde, l'app no | svuota la memoria temporanea e ricarica, da sola e una volta sola |
| Non parte ancora | tasto **Pulisci tutto e riparti** |
| Nemmeno così | reinstallare dallo store; nel browser, aggiornarlo o cambiarlo |

**Pulisci tutto e riparti** toglie tutti i dati di Beeweat dal telefono, zaino compreso, perché il guasto può essere proprio un cielo rovinato lì dentro. L'ape rientra con la password. Lo stesso tasto compare nella schermata «Ops, l'alveare è inciampato» quando la riparazione non basta. Gli altri siti del browser non si toccano.

`sql/beeweat-15.20-controllo.sql` **non va più lanciato**: in Supabase non c'è niente da togliere.

**Provato** in locale con dati finti: settimana passata e non passata, versione nuova, ricerca aperta, tasto, schermata d'errore riparata e non riparata, server che non risponde, cielo in attesa e cielo in partenza, cielo rovinato nello zaino, app che non si avvia, server fermo, rete lenta, pulizia completa, italiano e inglese, 360 e 390 punti, pannello; 120 righe dell'informativa uguali tra app e pagina nelle due lingue. **Non provato:** telefoni veri, rinnovo delle notifiche con il permesso concesso, passaggio vero da una versione all'altra.

- [ ] Caricare sul sito `privacy/index.html` con `pubblica-sito.bat`, scelta 3, subito dopo la pubblicazione
- [ ] Avvisare con il Megafono: la manutenzione annunciata per il 20 gennaio non ci sarà
- [ ] Provare **Ripara l'app** su un iPhone e su un Android
- [ ] Se volete un tasto che apre direttamente lo store: servono gli indirizzi di Beeweat su App Store e Google Play

## Novità della 15.25

Pubblicata il 1 gennaio 2027. Una sospensione dura al massimo 365 giorni, come dicono i Termini.

- **Profilo dell'ape → Sospendi**: accetta un numero intero da 0 a 365; 0 toglie la sospensione. Prima passava anche 500, e con la casella vuota l'ape veniva riattivata senza volerlo.
- **Area riservata → Segnalazioni → Sospendi ape**: accetta da 1 a 365. Con un altro numero avvisa e non sospende nessuno.
- Api → «Sospendi o banna» non cambia: era già giusto.

**Provato** in locale con dati finti: 500, 366, 1.5, -3 e casella vuota rifiutati; 365 e 0 accettati. Il limite è nell'app e nel pannello, non nel database.

La pagina dei Termini non cambia, quindi sul sito non c'è niente da caricare.

## Novità della 15.24

Pubblicata il 1 gennaio 2027. Termini allineati a ciò che fa l'app, in italiano e in inglese, e ricorso dalla schermata di sospensione. Le righe nuove non sono state lette da un legale.

- **Schermata «Account sospeso»**: un'ape sospesa o bannata trovava solo «Esci», mentre i Termini le promettevano il ricorso dal Centro assistenza. Ora c'è **Fai ricorso**, che apre un'email per legal@beeweat.com già intestata («Ricorso di Maia»), con i due indirizzi da copiare.
- **Termini, punto 8**: il ban dura finché un amministratore non riabilita l'ape; account, cieli e messaggi restano; come fare ricorso.
- **Termini, punti 6 e 12**: coordinate arrotondate e servizi che mancavano (MeteoAlarm, Google, Serverplan, EUMETSAT, unpkg, jsDelivr).
- Le novità dei Termini valgono dal 20 gennaio 2027: pubblicazione e avviso con il Megafono **entro il 5 gennaio**, altrimenti va spostata la data al punto 17.

**Provato** in locale con un'ape finta: ban, sospensione di 7 giorni, nessuna sospensione, italiano e inglese, schermo da 360 punti. **Non provato:** il tasto su telefoni veri, che apre il programma di posta.

- [x] Caricare sul sito `termini/index.html` con `pubblica-sito.bat`, scelta 3: controllato il 1 gennaio 2027, uguale al PC
- [x] Mandare l'avviso con il Megafono, entro il 5 gennaio 2027: mandato il 1 gennaio 2027
- [x] Controllare che qualcuno legga legal@beeweat.com e privacy@beeweat.com: confermato il 1 gennaio 2027
- [x] Copia del progetto iPhone (1.2, build 1): ricevuta e controllata, resta fuori da GitHub
- [x] Limite di 365 giorni alle sospensioni: fatto nella 15.25

## Novità della 15.23

Pubblicata il 1 gennaio 2027. L'informativa è stata confrontata con quello che fa il codice, in italiano e in inglese. Il legale non era raggiungibile: il testo dalla 15.21 in poi non è stato letto da un legale.

**Corretto nell'app**, perché l'informativa prometteva già il contrario:

| Dove | Prima | Ora |
|---|---|---|
| Nome del posto (OpenStreetMap, Photon, BigDataCloud) | punto esatto | arrotondato a circa 100 m |
| Ricerca dei cieli vicini, sul nostro server | punto esatto | zona di circa 1 km |
| Nuvole e satellite nel Radar | riquadro centrato sul punto esatto | riquadro centrato sulla zona |

Esempio: da `40.551234` escono `40.551` per il nome del posto e `40.55` per il resto.

**Aggiunto all'informativa:**

- Punti 2, 3, 6, 9 e 11: assistenza, appunti degli amministratori, chi è collegato, app installata; base giuridica e diritto di opporsi.
- Punti 2 e 4: zona ricavata dall'indirizzo IP; la città del profilo è pubblica e si aggiorna da sola.
- Punto 8: Google (caratteri e modelli), jsDelivr, chi riceve l'indirizzo IP, come chiedere le garanzie sui trasferimenti.
- Punto 10: che cosa resta sul telefono dopo l'uscita (email, ultima posizione, zaino).

**Provato:** 124 righe uguali tra app e sito nelle due lingue; coordinate in uscita controllate con una rete finta; compilazione e apertura in locale. **Non provato:** telefoni veri, app con un'ape collegata.

- [x] Caricare sul sito `privacy/index.html` con `pubblica-sito.bat`, scelta 3: fatto il 1 gennaio 2027
- [ ] Far leggere il testo a un legale appena possibile (`PRIVACY-PER-IL-LEGALE.pdf` è fermo alla 15.22)
- [x] Termini: ban al punto 8 e fornitori al punto 12, corretti nella 15.24
- [ ] App Store e Google Play: indicare diagnostica e posizione approssimativa collegata all'utente

Deciso il 1 gennaio 2027: la città del profilo continua a seguire la posizione, come spiega il punto 4 dell'informativa.

## Novità della 15.22

Pubblicata il 1 gennaio 2027. Cambia solo l'informativa sulla privacy, in italiano e in inglese: completa ciò che l'app fa già.

- Ultimo ingresso ed errori dell'app (dalla 15.16): che cosa si registra, chi lo vede, quanto resta. Punti 2, 6 e 9.
- MeteoAlarm tra le fonti (dalla 15.17); Solano resta per le allerte fuori dall'Italia e per i temporali. Punto 8.

I passi da fare sono quelli elencati nella 15.21.

## Novità della 15.21

Pubblicata il 1 gennaio 2027.

- **Informativa sulla privacy**: aggiunta la manutenzione a distanza ai punti 2, 3, 6, 9, 10 e 11, in italiano e in inglese. Dice che non sarà attiva prima del 20 gennaio 2027, per rispettare i 15 giorni di preavviso. Queste righe non sono ancora state lette dal legale.
- **Dati della manutenzione**: si cancellano 1 giorno dopo la fine del permesso (prima 30 giorni). Lo fa lo script, non ancora lanciato: se ne avevi una copia, usa quella nuova.
- App e sito dicono la stessa cosa, parola per parola (confronto automatico). Script: 54 prove riuscite.

**Superato dalla 15.26: la manutenzione a distanza non si accende più.** I passi previsti erano:

- [x] Caricare sul sito `privacy/index.html` con `pubblica-sito.bat`, scelta 3: fatto il 1 gennaio 2027
- [x] Avvisare le api con il Megafono, entro il 5 gennaio 2027: mandato il 1 gennaio 2027
- ~~Lanciare `sql/beeweat-15.20-controllo.sql` in Supabase e provare con un'ape di prova~~

## Novità della 15.20

Pubblicata il 1 gennaio 2027. Corregge la chat sui telefoni stretti e conteneva la manutenzione a distanza, mai accesa e **tolta nella 15.26**: `sql/beeweat-15.20-controllo.sql` non va lanciato.

Manutenzione a distanza delle app, solo con il permesso dell'ape:

- **L'ape autorizza per 1 ora**: nel Centro assistenza spunta «Autorizzo la manutenzione per 1 ora» e sceglie a chi scrivere. Oppure glielo chiede un amministratore da Assistenza. Prima di confermare vede i dati che partono e che cosa si potrà fare.
- **Gli amministratori** trovano il rapporto tecnico accanto alla chat e cinque comandi: rileggi i dati, aggiorna l'app, svuota la memoria, registra le notifiche, rispedisci i cieli.
- **Limiti**: i comandi partono solo con l'app aperta. L'ora la fa rispettare il server. L'ape può toccare «Interrompi» quando vuole. Niente messaggi, foto, posizione o password.
- «Aggiorna» aspetta se l'ape sta scrivendo o scattando, così non perde il suo lavoro.
- Finché lo script `sql/beeweat-15.20-controllo.sql` non è stato lanciato, nell'app non si vede nulla e il pannello dice quale script manca.

**Provato** in locale: 49 prove dello script; app e pannello sullo stesso database di prova, nei due versi, con rifiuto, interruzione, zaino pieno, ape che scrive, italiano e inglese. **Non provato:** telefoni veri, notifiche con il permesso concesso, passaggio vero da una versione all'altra, database vero.

**Chat sui telefoni stretti, corretta:** sotto i 390 punti di larghezza la testata usciva in alto e ai lati restavano due strisce vuote. La cornice dell'app (`Frame` in `beeweat.jsx`) veniva rimpicciolita, ma occupava ancora lo spazio originale; ora i margini pareggiano i conti. Misurata a 320, 360, 375, 390, 430 e 1024 punti, e con lo spazio ridotto come a tastiera aperta. 
- [ ] Riguardare la chat su un telefono vero, con la tastiera aperta

## Novità della 15.19

Pubblicata il 1 gennaio 2027.

- **Torna all'app**: tasto in cima all'area amministratori, su computer e telefono, e anche nella pagina di accesso. Dal telefono mancava dalla 15.16, insieme a «Esci»: erano nel menu laterale, che sul telefono è nascosto.
- **Rendi amministratore**: nella scheda dell'ape e nella tabella Api. Si sceglie «Subito» oppure «Solo se accetta la proposta nell'app» (prima c'era solo la proposta). Non compare per le api bannate o ferme alla conferma dell'email.
- Dalla pagina Amministratori, **Aggiungi** porta all'elenco delle api.

**Provato** in locale con dati finti, da computer e da telefono: nomina, proposta, rifiuto del server, ritorno all'app. **Non provato:** la nomina «Subito» sul database vero, che usa la funzione `admin_set_admin` già usata per togliere il ruolo. Se il server non assegna il ruolo il pannello lo dice, e resta la proposta.

- [ ] Rendere amministratore un'ape di prova e poi toglierle il ruolo
- [ ] Dall'app Android: Profilo → Area riservata → «Torna all'app»

## Novità della 15.18

- **Area amministratori**: se esce una versione nuova mentre la pagina è aperta, in alto compare «È uscita la versione …» con il tasto **Ricarica**. Prima una pagina rimasta aperta mostrava guasti già corretti. Il controllo parte ogni minuto e con «Ricontrolla».
- Sotto «Area riservata», nel menu laterale, c'è la versione con cui si è aperta la pagina.

Pubblicata il 1 gennaio 2027. Per le api non cambia nulla. L'avviso confronta i numeri in `public/version.json`: a ogni pubblicazione il numero va aumentato, insieme a `APP_VERSION` in `beeweat.jsx`.

**Provato** in locale, da computer e da telefono: versione uguale e rete guasta, nessun avviso; versione nuova, avviso; «Ricarica» riporta alla stessa pagina aggiornata.

## Novità della 15.17

Corregge i due guasti segnalati dalla pagina Sistema il 1 gennaio 2027.

- **Allerte ufficiali**: l'app poteva scrivere «Nessuna allerta ufficiale» con un'allerta in corso o in arrivo. Il 1 gennaio la zona di Capri risultava senza allerte, mentre in Campania ce n'era una arancione per il giorno dopo. Solano aveva cambiato il formato degli avvisi e rispondeva in 36 secondi. Ora in Italia le allerte arrivano da MeteoAlarm (Aeronautica Militare), per regione.
- Se le allerte non arrivano, l'app scrive «non disponibili», mai «nessuna».
- Ogni allerta dice anche quando comincia: «dal 02/01 07:00 · fino al 03/01 00:59».
- **Temporali e modelli**: Solano concede un numero limitato di richieste al giorno. Ora restano in cache 3 ore (prima 15 minuti), quindi se ne fanno molte meno. Finita la quota, il riquadro manca fino al giorno dopo.
- **Indirizzi degli eventi**: la funzione `geocode` su Supabase non esisteva più e il suo sorgente non era nel repository. La sostituisce `api/geocode.js`, che si pubblica insieme all'app.
- Un indirizzo non trovato non finisce più in un'altra città: «Via Roma 12, Sorrento» dava Bolzano.

Pubblicata il 1 gennaio 2027. Niente da fare su Supabase.

| Funzione | File | Scopo |
|---|---|---|
| `italianAlerts` | `api/solano.js` | Allerte di una regione da MeteoAlarm, unite e senza doppioni |
| `handler` | `api/geocode.js` | Da via e città alle coordinate |
| `officialWhen` | `beeweat.jsx` | Scrive da quando e fino a quando vale un'allerta |
| `geocodeOnce` | `beeweat.jsx` | Ora accetta un risultato solo se è nella città chiesta |

**Provato:** 22 prove delle due funzioni, con le fonti vere e con guasti simulati; app in locale con allerte vere e con il servizio spento. Dopo la pubblicazione, su Vercel: allerte di Campania, Emilia-Romagna e Calabria in meno di 3 secondi, indirizzi di Capri e Sorrento giusti.

**Da provare dopo la pubblicazione:**

- [ ] Sistema: «Allerte ufficiali» e «Nomi dei posti» funzionano
- [ ] BeeCast mostra le allerte della propria regione, uguali a meteoalarm.org
- [ ] Creare un evento con via e città: il segnaposto è nel punto giusto

## Novità della 15.16

L'area amministratori diventa il posto da cui si aiutano le api e si controlla il sistema. Istruzioni ed esempi: `MANUALE-AREA-AMMINISTRATORI.md`.

- **Online**: chi c'è adesso, telefono, versione, problemi.
- **Assistenza**: chat divise in da rispondere, in corso e risolte; appunti, risposte pronte, dati del telefono.
- **Sistema**: controllo di 10 servizi ed errori che le api incontrano, segnalati da soli.
- **Api**: approvazione di chi è fermo alla conferma dell'email; ban fino a quando un amministratore preme «Riabilita». Nessuno può bannare se stesso.
- **Iscrizione**: «Ho sbagliato indirizzo» nella pagina di conferma: l'ape lo corregge da sola e riceve una nuova email, con lo stesso nome.
- **Commenti**: ricerca ed eliminazione dei messaggi pubblici.
- **Cieli**: fino a 1000, prima 300. Da cieli ed eventi si può scrivere all'autore.
- Da telefono il menu laterale ora si nasconde: prima schiacciava la pagina.
- **Sito**: corona «Area amministratori», visibile solo a loro.

**Passi:**

1. ~~Supabase → SQL Editor → `sql/beeweat-15.16-assistenza.sql`~~ Fatto il 1 gennaio 2027: `esito: ok`, `ban_sul_server: true`. Rilanciato lo stesso giorno con «Ho sbagliato indirizzo»: `ok`, `true`
2. ~~App: inviare la cartella `app` su `main`~~ Fatto il 1 gennaio 2027
3. ~~Sito: caricare `sito/index.html` su Serverplan~~ Fatto il 1 gennaio 2027

L'ordine non è rischioso: senza script l'app funziona e il pannello dice che cosa manca.

**Provato:** 45 prove dello script su un database Postgres locale, 7 della segnalazione errori, tutte le pagine del pannello con dati finti (computer e telefono). **Da provare con dati veri:**

- [x] Script del database: `ok`, `true`
- [ ] Aprire l'app con un'ape: compare in Online con versione e telefono
- [ ] Approvare un'ape ferma: entra con la sua password
- [ ] Iscriversi con un indirizzo sbagliato, toccare «Ho sbagliato indirizzo»: l'email arriva a quello giusto
- [ ] Bannare un'ape di prova: non può pubblicare né scrivere; riabilitarla: rientra
- [ ] Eliminare un commento di prova
- [ ] Sul sito la corona si vede da amministratore e non da ape normale

## Novità della 15.15

Solo correzioni: niente di nuovo da vedere, ma i dati non si perdono più e l'app non dice «salvato» quando non è vero.

**Zaino offline**
- Un cielo scattato mentre lo zaino sta inviando non viene più cancellato.
- Se la sessione scade durante l'invio, i cieli in coda restano tutti (prima restava solo il primo).
- Un cielo «in attesa» eliminato o corretto dal feed lo è anche nello zaino: prima partiva lo stesso, com'era.
- Le schede «in attesa» non spariscono più quando il feed si ricarica.

**Salvataggi**
- Password, nome, città, foto del profilo, notifiche, genere, conferme di lettura e stelle: se il server rifiuta, torna il valore di prima. L'ape riceve un avviso (tranne per le stelle, che tornano com'erano e basta).

**Messaggi**
- Un messaggio non partito sparisce dalla chat, arriva un avviso e il testo torna nella casella. Vale per chat private, gruppi, luoghi e cieli.
- Le chat private mostrano gli ultimi 1000 messaggi (prima i primi: oltre il tetto i nuovi non si vedevano).
- Niente messaggi doppi nelle chat private e di gruppo.
- Messaggi eliminati e chat svuotate spariscono solo dopo la conferma del server.

**Cieli**
- Eliminare o modificare un cielo vale in tutte le liste: vicino, profilo, Mondo, Seguiti, storico, premio.

**Termini**
- `public/termini/index.html` è ora uguale a quella di beeweat.com (3 dicembre 2026, segnalazioni entro 48 ore), come il testo già presente dentro l'app.

### Funzioni toccate (`src/beeweat.jsx`, dove non indicato)

| Funzione | A cosa serve | Esempio |
|---|---|---|
| `updateOutbox` | Aggiunge, aggiorna o toglie singoli cieli dello zaino (sostituisce `saveOutbox`) | `updateOutbox({ remove: [cielo.ts] })` |
| `flushOutbox` | Invia i cieli dello zaino, uno alla volta, e salva subito l'esito di ognuno | parte da sola quando torna la rete |
| `changePostEverywhere` | Cambia o toglie un cielo da tutte le liste (nuova) | `changePostEverywhere(id, () => null)` |
| `sendMsg` | Invia un messaggio in qualsiasi chat; risponde `false` se non è partito | `sendMsg("place_Capri", "Ciao")` |
| `getDirectMessages` (`beeweat-supabase.js`) | Legge gli ultimi messaggi di una chat privata | `getDirectMessages(idApe, 1000)` |

**Regola per il futuro:** Supabase restituisce gli errori, non li lancia. Dopo ogni scrittura serve `.throwOnError()` oppure il controllo di `error`.

**Provato:** compilazione, 23 prove automatiche con dati finti, apertura della pagina d'ingresso. **Da provare sul telefono, con un account:**

- [ ] Modalità aereo → scatta due cieli → rete di nuovo attiva → arrivano entrambi
- [ ] Con più cieli nello zaino, scattarne un altro mentre partono: non ne manca nessuno
- [ ] Modalità aereo → messaggio in chat privata → avviso, e il testo torna nella casella
- [ ] Cambiare il nome con quello di un'altra ape → avviso, resta il nome di prima
- [ ] Eliminare un cielo dal Profilo → sparisce subito

## Novità della 15.14

**Fotocamera**
- La foto usa il mirino dentro l'app, come il video. Prima apriva l'app fotocamera del telefono, più lenta a partire.
- Le foto dal mirino sono chieste in Full HD (1920×1080); il video resta a 720p.
- Il tasto «Alta qualità» apre ancora la fotocamera del telefono (HDR, notte).
- Se il mirino non parte (permesso negato, browser vecchio), il tasto di scatto apre la fotocamera del telefono.
- I modelli AI si caricano solo dopo lo scatto: prima partivano insieme alla fotocamera.
- L'avviso «Solo natura, cielo e mare» si vede solo durante l'inquadratura.

**Bee-Eye** (`supabase/functions/bee-eye/index.ts`)
- Nuovo modello `claude-haiku-5-5`: il precedente è stato ritirato da Anthropic il 19 febbraio 2026.
- Risposta con campi garantiti e nuova condizione «Molto nuvoloso», che l'app conosceva già.
- Gli errori ora si leggono nei Logs della funzione su Supabase.

## Come provare una versione

Ogni ramo inviato su GitHub ha la sua anteprima su Vercel, da aprire con il browser del telefono. Sul computer:

```
npm install
npm run dev
```

**Attenzione:** l'anteprima usa lo stesso database dell'app online. I cieli pubblicati per prova finiscono nel feed vero.

- [ ] Android: «Scatta» → il mirino si accende subito → scatto → anteprima
- [ ] iPhone: come sopra
- [ ] «Rifai» riporta al mirino
- [ ] «Alta qualità» apre la fotocamera del telefono; annullando, il mirino si riaccende
- [ ] Passaggio Foto → Video 5″ e registrazione
- [ ] Uscita dalla schermata: la spia della fotocamera si spegne
- [ ] Foto di un cielo grigio: Bee-Eye risponde

## Come pubblicare

**Regola: prima di ogni pubblicazione si fa una copia di sicurezza.** Sul computer, nella cartella `Beeweat - tutto`, ci pensa `backup.bat`: mette tutta la cartella (app, sito, documenti) in un solo file dentro `backup`, poi rilegge la copia e la confronta con gli originali.

| Che cosa si pubblica | Come si fa la copia |
|---|---|
| App | Lanciare `backup.bat app` prima di inviare su `main`. Se la copia non riesce, non si pubblica |
| Sito | La fa da solo `pubblica-sito.bat`. Se la copia non riesce, non carica nulla |
| Niente, copia a mano | Doppio clic su `backup.bat` |

Esempio di nome: `2027-01-01-153000-app-15.22-sito.zip`, cioè data, ora, versione dell'app e motivo. Per recuperare un file si apre lo zip e lo si trascina fuori. Le copie non si cancellano da sole e contengono dati riservati: non vanno mandate a nessuno né messe su GitHub.

1. **Bee-Eye.** Si pubblica su Supabase, non con Vercel:
   ```
   supabase functions deploy bee-eye
   ```
   Poi fotografare un cielo grigio e guardare Supabase → Edge Functions → `bee-eye` → Invocations: deve comparire 200.
2. **Sito.** Unire il ramo in `main` dopo l'approvazione dei coautori: Vercel pubblica da solo. L'app Android carica il sito, quindi non serve una nuova versione sullo store.

3. **beeweat.com.** Non è su GitHub: si carica con `pubblica-sito.bat`, sul computer. Contiene la password FTP, quindi non va mai nel repository.

   | Scelta | Che cosa fa |
   |---|---|
   | 1 | Carica solo `index.html` |
   | 2 | Rimette online l'ultima `index.html` salvata |
   | 3 | Confronta il sito, mostra i file diversi e carica quelli indicati, per esempio `1,3` |

   Ogni file sostituito viene prima salvato in `copie-sito`. La scelta 3 guarda `index.html`, immagini, video e script della cartella principale, più `assistenza`, `elimina-account`, `privacy` e `termini`. Non tocca le altre cartelle, e non cancella nulla dal server.

Per tornare indietro: Vercel → Deployments → la pubblicazione precedente → Instant Rollback.

## Da fare

- [ ] Provare la 15.15 sul telefono (cinque prove qui sopra)
- [ ] Fare le prove della 15.17
- [ ] Fare le prove della 15.16
- [ ] Email di conferma: cercare un'ape rimasta fuori in Supabase → Logs → Auth e in cPanel → Track Delivery (vedi manuale)
- [ ] Pubblicare la nuova Bee-Eye su Supabase, se non è già stato fatto
- [ ] Aggiungere al repository gli script SQL citati in `LEGGIMI.md`
- [ ] Aggiornare `LEGGIMI.md` (fermo alla 14.68) e `README.md`
- [ ] Decidere se tenere pubblico il repository
