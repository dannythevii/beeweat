# Beeweat — Widget iPhone dell'area riservata (15.08)

Il widget sta dentro l'app Beeweat e mostra i dati dell'area riservata **solo a chi è amministratore**:
Panoramica (api, nuove in 7 giorni, cieli, cieli in 24 ore, segnalazioni aperte, api sospese, eventi in 30 giorni),
barre dei cieli degli ultimi 14 giorni, ultima segnalazione aperta, ultimo messaggio dell'Assistenza, ultime api iscritte.
Misure: piccola, media, grande, e sulla schermata di blocco (riga sopra l'ora e rettangolo sotto l'ora).

## Come resta privato
- Quando apri l'app con il tuo account admin, il server crea una **chiave privata per questo telefono** e la consegna al widget.
  Sul server resta solo la sua impronta (sha256), mai la chiave.
- Il widget legge i dati solo con quella chiave, e solo finché l'account è **ancora amministratore**.
- Con **Logout** la chiave si spegne. Se togli il ruolo di admin, il widget smette di ricevere dati.
- Per spegnere tutte le chiavi: in Supabase `update public.bw_widget_tokens set revoked_at = now() where revoked_at is null;`

## 1. Supabase (una volta)
SQL Editor → incolla `sql/beeweat-widget-admin.sql` → **Run**.

## 2. Sito (app.beeweat.com)
Unisci la PR: Vercel pubblica la 15.08 (`beeweat-supabase.js` + `beeweat.jsx`). Sul sito e su Android non cambia niente di visibile.

## 3. Xcode, sul Mac (`~/Desktop/beeweat-ios`, poi `npx cap open ios`)
1. **Nuovo target del widget**: File → New → Target… → **Widget Extension** → Product Name `BeeweatWidget`,
   togli la spunta a «Include Live Activity» e «Include Configuration App Intent» → Finish → se chiede «Activate scheme», **Activate**.
2. Xcode crea dei file d'esempio nella cartella `BeeweatWidget`: **cancella** `BeeweatWidget.swift` e `BeeweatWidgetBundle.swift`
   (e `BeeweatWidgetLiveActivity.swift` se c'è). Lascia `Assets.xcassets` e `Info.plist`.
3. Trascina in Xcode:
   - `BeeweatWidget/BeeweatAdminWidget.swift` → spunta solo il target **BeeweatWidgetExtension**;
   - `App/BeeweatWidgetPlugin.swift` e `App/BeeweatViewController.swift` → spunta solo il target **App**;
   - `Shared/BeeweatWidgetShared.swift` → spunta **entrambi** i target.
   Con «Copy items if needed» spuntato.
4. **App Groups** (su entrambi i target, `App` e `BeeweatWidgetExtension`): Signing & Capabilities → **+ Capability** → **App Groups** →
   **+** → `group.com.beeweat.app` (stesso nome, spuntato su tutti e due).
5. Target **BeeweatWidgetExtension** → General → **Minimum Deployments: iOS 16.0**. Team di firma: lo stesso dell'app.
   Il Bundle Identifier deve essere `com.beeweat.app.BeeweatWidget` (Xcode lo propone da solo).
6. **Main.storyboard** (cartella App): seleziona «Bridge View Controller» → Identity Inspector (a destra) → Class: `BeeweatViewController`,
   Module: `App`. Se il guscio aveva già un controller personalizzato, lascia quello e aggiungi dentro la riga
   `bridge?.registerPluginInstance(BeeweatWidgetPlugin())` in `capacitorDidLoad()`.
7. Prova sul tuo iPhone (Run). Apri l'app, entra con l'account admin, aspetta qualche secondo, poi sulla schermata Home:
   tieni premuto → **+** → cerca **Beeweat** → «Beeweat · Area riservata».
8. Per lo Store: Product → Archive con versione nuova (es. 1.2), come per la 1.1. Apple vede il widget insieme all'app.

## Se il widget dice «Apri Beeweat con il tuo account amministratore»
- L'account collegato nell'app non è admin, oppure hai fatto Logout: entra di nuovo.
- Lo SQL del punto 1 non è stato eseguito, o il sito non ha ancora la 15.08.
- App Groups diverso fra i due target (punto 4).

## File
- `sql/beeweat-widget-admin.sql` — tabella `bw_widget_tokens`, funzioni `bw_widget_token_create`, `bw_widget_token_revoke`, `bw_widget_admin`.
- `src/beeweat-supabase.js` — `syncAdminWidget()` e spegnimento al Logout.
- `src/beeweat.jsx` — chiama `syncAdminWidget` quando legge il profilo (solo nell'app iPhone).
- `ios-widget/` — i file Swift qui sopra.
