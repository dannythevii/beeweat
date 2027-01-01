# Beeweat: stato del progetto

Aggiornato il 1 gennaio 2027. Da aggiornare a ogni versione.

| | Versione | Dove |
|---|---|---|
| Online (ramo `main`) | 15.15 | app.beeweat.com |
| Precedente, per tornare indietro | 15.14 | commit `afa40e3` |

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

1. **Bee-Eye.** Si pubblica su Supabase, non con Vercel:
   ```
   supabase functions deploy bee-eye
   ```
   Poi fotografare un cielo grigio e guardare Supabase → Edge Functions → `bee-eye` → Invocations: deve comparire 200.
2. **Sito.** Unire il ramo in `main` dopo l'approvazione dei coautori: Vercel pubblica da solo. L'app Android carica il sito, quindi non serve una nuova versione sullo store.

Per tornare indietro: Vercel → Deployments → la pubblicazione precedente → Instant Rollback.

## Da fare

- [ ] Provare la 15.15 sul telefono (cinque prove qui sopra)
- [ ] Pubblicare la nuova Bee-Eye su Supabase, se non è già stato fatto
- [ ] Aggiungere al repository gli script SQL citati in `LEGGIMI.md`
- [ ] Aggiornare `LEGGIMI.md` (fermo alla 14.68) e `README.md`
- [ ] Decidere se tenere pubblico il repository
