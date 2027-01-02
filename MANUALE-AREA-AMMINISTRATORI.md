# Manuale dell'area amministratori

Versione 15.19. È la pagina da cui gli amministratori vedono chi è online, aiutano le api, gestiscono i contenuti e controllano che tutto funzioni.

## Come si entra

- Da beeweat.com: la **corona** in alto, accanto al tasto per uscire. La vede solo chi è amministratore.
- Dall'app: Profilo → **Area riservata**.
- Direttamente: `https://app.beeweat.com/admin.html`

Email e password sono quelle dell'app.

## Prima volta: lo script del database

Va lanciato una volta sola. Si può ripetere senza danni: non cambia i dati esistenti.

1. Supabase → **SQL Editor** → nuova query
2. Incollare tutto il contenuto di `sql/beeweat-15.16-assistenza.sql` → **Run**
3. In fondo deve comparire `esito: ok`. La colonna accanto, `ban_sul_server`, è spiegata in «Bannare un'ape». Lanciato il 1 gennaio 2027: `ok`, `true`, anche dopo l'aggiunta di «Ho sbagliato indirizzo».

Senza lo script il pannello si apre lo stesso e, dove manca qualcosa, lo dice.

## Le pagine

| Pagina | Che cosa ci trovi |
|---|---|
| Panoramica | I numeri del giorno e le statistiche. Toccando un numero si apre la pagina giusta |
| Online | Chi ha l'app aperta, con quale telefono e versione, chi ha problemi |
| Assistenza | Le chat con le api: da rispondere, in corso, risolte |
| Sistema | I servizi che funzionano e quelli fermi, gli errori incontrati dalle api |
| Api | Elenco, scheda, iscrizioni ferme, correzioni, sospensione, ban, eliminazione |
| Cieli | Correggere, premiare, archiviare, eliminare; quelli in attesa di verifica |
| Commenti | I messaggi pubblici sotto i cieli e nelle chat dei luoghi |
| Eventi | Correggere o eliminare un evento |
| Segnalazioni | Quello che le api hanno segnalato |
| Megafono | Un avviso a tutte le api |
| Amministratori | Chi amministra, chi nominare e gli inviti |

**← Torna all'app**, in alto, riporta all'app classica da ogni pagina. **Esci** invece chiude l'accesso, anche nell'app.

I numeri gialli nel menu sono le cose che aspettano: risposte, errori, iscrizioni, segnalazioni.

## Esempi

### Un'ape non riesce a iscriversi
Dafne dice che l'email di conferma non arriva.

1. **Api** → riquadro «api ferme alla conferma dell'email» → cercare Dafne.
2. Controllare l'indirizzo. Se c'è scritto `gmial.com` invece di `gmail.com`, l'email non arriverà mai: Dafne lo corregge da sola: entra con l'indirizzo sbagliato e la sua password e, nella pagina «Manca un solo passo», tocca **Ho sbagliato indirizzo**. Se non ci riesce, **Elimina**, e si iscrive di nuovo.
3. Se l'indirizzo è giusto, **Approva**. Dafne apre l'app ed entra con la sua password.

Approvate solo chi conoscete o vi ha scritto: la conferma serve a dimostrare che l'indirizzo è suo. Chi ha approvato, e quando, resta negli appunti dell'ape in Assistenza.

### Bannare un'ape
1. **Api** → **Sospendi o banna**.
2. Durata: da 1 a 365 giorni, oppure **ban: fino a quando la riabiliti**. Dalla 15.25 il limite di 365 vale anche nelle Segnalazioni e nell'app: se scrivi 500, non sospende nessuno e te lo dice.
3. Scrivere il motivo: l'ape lo legge nell'app.

Per farla rientrare: **Riabilita**. I suoi cieli e i suoi messaggi non vengono cancellati. «Elimina», invece, è definitivo.

Dalla 15.24 l'ape sospesa o bannata trova nella schermata il tasto **Fai ricorso**: vi arriva un'email su legal@beeweat.com, per esempio «Ricorso di Maia». I Termini promettono una risposta, di norma, entro 14 giorni.

Un'ape bannata potrebbe iscriversi di nuovo con un'altra email.

Lo script ha risposto `ban_sul_server: true`: nel database c'è già una regola che riguarda le api sospese, non solo nell'app.

### Rendere un'ape amministratore

Esempio: Maia deve aiutarti a gestire l'alveare.

1. **Api** → cerca «Maia» → **Scheda** → **Rendi amministratore**.
2. Scegli quando: **Subito**, oppure **Solo se accetta la proposta nell'app**.
3. **Nomina**. Maia riapre l'app e trova «Area riservata» nel Profilo.

Un amministratore vede le email delle api, può bannare, eliminare e nominare altri amministratori, e può togliere il ruolo anche a te: scegli solo persone di fiducia. Per tornare indietro, nella stessa scheda c'è **Togli admin**.

### Un'ape chiede aiuto
Maia scrive «non mi parte la foto».

1. **Assistenza** → Da rispondere → Maia.
2. Sopra la chat si legge: «app iPhone · versione 15.15 (vecchia, ora c'è la 15.16) · ultimo errore: Messaggio non inviato».
3. Toccare **Aggiornare**: il testo pronto entra nella casella, si completa e si invia.
4. A problema finito, **Segna risolta**. Se Maia riscrive, la chat torna da sola in «Da rispondere».

Gli **appunti** sopra la chat li vedono solo gli amministratori.

### Far riparare l'app a un'ape

Dalla 15.26 l'app si ripara da sola, sul telefono dell'ape. Voi non dovete intervenire e non ricevete i suoi dati.

Esempio: Maia scrive che i suoi cieli non partono.

1. **Assistenza** → la sua chat → **Riparare**: il testo pronto entra nella casella, si invia.
2. Maia apre **Profilo → Ripara l'app**. L'app si ricarica e dopo qualche secondo mostra un riepilogo:

   ```text
   Riparazione finita.
   • Versione: aggiornata dalla 15.25 alla 15.26
   • Memoria temporanea: svuotata
   • Notifiche: rinnovate
   • Cieli in attesa: nessuno
   ```

3. Se il problema resta, le chiedete di copiarvi il riepilogo in chat.

| Nel riepilogo c'è scritto | Che cosa rispondere |
|---|---|
| Notifiche: bloccate | Le sblocca lei, dalle impostazioni del telefono |
| Notifiche: spente | Profilo → Configurazione, e le attiva |
| Cieli in attesa: 2 | Partono da soli con una rete buona; se restano, guardate **Sistema** |

Una volta a settimana l'app fa da sola un controllo più leggero, alla prima apertura. Se si blocca del tutto, il tasto **Ripara l'app** c'è anche nella schermata d'errore.

### L'app di un'ape non si avvia

L'app prova da sola a ripulirsi e a ripartire. Se non basta, l'ape legge un avviso. Fatevi dire quale:

| Avviso | Che cosa fare |
|---|---|
| La rete è lenta | Aspettare o cambiare rete |
| Beeweat non risponde | Guardare **Sistema**: il guasto può essere nostro. Reinstallare non serve |
| Beeweat non riesce ad avviarsi | L'ape tocca **Pulisci tutto e riparti**, poi rientra con email e password |
| Reinstalla Beeweat | Eliminare l'app e reinstallarla dallo store |

Con la pulizia completa si perdono solo i cieli in attesa di partire. Profilo, cieli pubblicati e messaggi sono sul server. Se l'ape non ricorda la password, c'è «Password dimenticata?».

La riparazione non risolve gli errori del programma, i servizi fermi e i permessi negati: per quelli c'è la pagina **Sistema**.

### Qualcosa non va nell'app
**Sistema** → **Ricontrolla**. Accanto a ogni servizio fermo c'è scritto dove guardare.

- *funziona*, *lento* (oltre 4 secondi), *a metà* (risponde, ma mancano dati), *non risponde*.
- **Prova completa di Bee-Eye** gli fa giudicare un cielo finto. È una chiamata a pagamento, di pochissimo, e parte solo se la chiedete.
- **Errori incontrati dalle api**: «Dettagli» dice a chi è successo, quando e in quale schermata. «Risolto» toglie la riga; se l'errore torna, torna anche la riga.

Esempi:

- «Temporali e modelli» è *a metà* con la nota «richieste di oggi finite»: non c'è niente da riparare. Solano concede un numero limitato di richieste, il giorno dopo torna da solo.
- «Allerte ufficiali» *non risponde*: l'app scrive «non disponibili». Nel frattempo le allerte si leggono su meteoalarm.org.
- «Nomi dei posti» *non risponde*: gli eventi si creano lo stesso, perché l'app cerca l'indirizzo dal telefono.

### Compare «È uscita la versione …»

La pagina era aperta da prima dell'aggiornamento: i controlli che mostra possono essere vecchi. Se stai scrivendo un messaggio, invialo prima, poi tocca **Ricarica**. Si torna nella stessa pagina, aggiornata.

### Togliere un commento offensivo
**Commenti** → cercare una parola o un nome → **Elimina**. Sparisce per tutti e non si recupera. Le chat private e di gruppo qui non compaiono.

## Se l'email di conferma non arriva a molte api

Le email partono da `support@beeweat.com`, con il server di posta del sito (Serverplan). Controllato il 1 gennaio 2027: SPF e DKIM ci sono, e il server non risulta in quattro elenchi di blocco (SpamCop, Barracuda, UCEPROTECT, PSBL). Spamhaus non ha risposto.

Per capire dove si ferma l'email, prendere l'indirizzo di un'ape rimasta fuori e cercarlo in due posti:

1. **Supabase → Logs → Auth.** Se c'è un errore, l'email non è mai partita. Con «rate limit» si alza il numero in Authentication → Rate Limits; con un errore SMTP si controllano server, porta e password in Authentication → Emails → SMTP Settings.
2. **cPanel di Serverplan → Track Delivery** (Traccia consegna). Se Supabase l'ha mandata, qui si legge se è stata consegnata, rifiutata o trattenuta, e perché.

Che cosa vogliono dire i risultati più comuni:

| In Track Delivery si legge | Significato | Che cosa fare |
|---|---|---|
| `550-5.1.1 … does not exist` | L'indirizzo non esiste: l'ape l'ha scritto male | L'ape tocca **Ho sbagliato indirizzo** nell'app, oppure **Elimina** e si iscrive di nuovo |
| `retry timeout exceeded` | Il server ha riprovato per giorni e l'altro non ha mai accettato: l'ape non ha ricevuto nulla. Spesso la casella è piena | Toccare la «i» per il motivo; se l'indirizzo è giusto, **Approva** |
| Consegnata | È arrivata | Farla cercare nello spam |

Se risulta consegnata ma l'ape non la vede, è nello spam. Il server è condiviso con altri siti e la loro reputazione pesa anche sulla vostra: in quel caso conviene un servizio nato per queste email (per esempio Brevo o Resend), da impostare in Supabase al posto di Serverplan.

## Quali dati si raccolgono

| Dato | Quanto resta |
|---|---|
| Ultimo ingresso, versione, tipo di telefono, notifiche sì/no | Solo l'ultimo, finché esiste l'account |
| Errori: titolo, dettaglio tecnico, versione, telefono, schermata | 90 giorni |
| Stato dell'assistenza e appunti | Finché esiste l'account |
| Data dell'ultima riparazione | Solo sul telefono dell'ape |

L'app non aggiunge agli errori testi dei messaggi, foto o posizione, e nasconde gli indirizzi email. Tutto si cancella con l'account.

## Funzioni

### Database (`sql/beeweat-15.16-assistenza.sql`)

| Funzione | Scopo |
|---|---|
| `bw_require_admin` | Ferma chi non è amministratore; la chiamano tutte le `bw_admin_…` |
| `bw_say_hello` | L'app registra ultimo ingresso, versione e telefono |
| `bw_report_error` | L'app registra un errore, al massimo 20 all'ora per ape |
| `bw_discard_signup` | Annulla un'iscrizione mai confermata, con email e password giuste: serve a «Ho sbagliato indirizzo» |
| `bw_admin_system` | Tutti i dati di Online, Assistenza e Sistema in una sola lettura |
| `bw_admin_unconfirmed` | Le iscrizioni ferme alla conferma dell'email |
| `bw_admin_approve_bee` | Approva un'iscrizione e annota chi l'ha fatto |
| `bw_admin_close_errors` | Segna risolti gli errori con lo stesso titolo |
| `bw_admin_set_support` | Salva stato e appunti di una richiesta |
| `bw_admin_public_messages` | Elenca e cerca i messaggi pubblici |
| `bw_admin_delete_message` | Elimina un messaggio pubblico, mai uno privato |

### App e pannello

| Funzione | File | Scopo |
|---|---|---|
| `callServer` | `beeweat-supabase.js` | Chiama una funzione del database e segnala se manca lo script |
| `subscribePresence` | `beeweat-supabase.js` | Chi è online; ora dice anche chi, non solo quanti |
| `reportProblem` | `beeweat.jsx` | Manda agli amministratori un errore capitato a un'ape |
| `fixEmail` | `beeweat.jsx` | Corregge l'indirizzo sbagliato e rifà l'iscrizione con lo stesso nome |
| `platformName` | `beeweat.jsx` | Il tipo di telefono, per esempio «app iPhone» |
| `repairApp` | `beeweat.jsx` | «Ripara l'app»: svuota le copie temporanee e ricarica |
| `clean` | `index.html` | `clean(false)`: pulizia leggera; `clean(true)`: tutti i dati di Beeweat su quel telefono |
| `show` | `index.html` | Mostra l'avviso quando l'app non si avvia |
| `repairMark` | `beeweat.jsx` | Dice se l'app è appena stata riparata (ultimi 2 minuti) |
| `weeklyRepair` | `beeweat.jsx` | Controlli dopo la riparazione e una volta a settimana |
| `freshReload` | `beeweat.jsx` | Ricarica l'app senza copie vecchie; `freshReload(true)` conserva i file che controllano le foto |
| `registerWebPush` | `beeweat.jsx` | Registra il browser per le notifiche |
| `Online` | `admin.jsx` | Pagina Online |
| `Support` | `admin.jsx` | Pagina Assistenza |
| `Comments` | `admin.jsx` | Pagina Commenti |
| `System` | `admin.jsx` | Pagina Sistema; i controlli sono nell'elenco `CHECKS` |
| `BackToApp` | `admin.jsx` | Il tasto «Torna all'app» |
| `Promote` | `admin.jsx` | Finestra «Rendi amministratore», subito o con proposta |
| `isOld` | `admin.jsx` | Dice se una versione è vecchia: `isOld("15.9", "15.16")` → vero |
| `banEnd` | `admin.jsx` | Data di fine di una sospensione: `banEnd(7)`; `banEnd(0)` è il ban |
| `banText` | `admin.jsx` | La scritta accanto all'ape: «bannata» o «sospesa fino al…» |
| `showAdminLink` | `sito/index.html` | Mostra la corona solo agli amministratori |
