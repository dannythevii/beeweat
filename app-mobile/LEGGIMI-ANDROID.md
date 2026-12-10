# Beeweat per Android — compilazione con GitHub

Identificativo: com.beeweat.app (uguale all'app iPhone). L'app apre https://app.beeweat.com come quella iPhone.

## Cosa c'è
- `app-mobile/android/` — progetto Android creato con Capacitor (permessi: fotocamera, posizione, notifiche).
- `.github/workflows/android-beeweat.yml` (nella radice del repository) — istruzioni per GitHub: compila il file .aab firmato.
- `chiave-android/` (solo sul Mac, mai nel repository: è pubblico) — chiave di caricamento (upload key) e password. NON va su GitHub (è in .gitignore). Conservala con una copia di riserva.

## Secrets del repository (Settings → Secrets and variables → Actions)
- BEEWEAT_KEYSTORE_BASE64 — il file beeweat-upload.jks in base64
- BEEWEAT_KEYSTORE_PASSWORD, BEEWEAT_KEY_PASSWORD — dalla PASSWORD.txt
- BEEWEAT_KEY_ALIAS — beeweat-upload

## Compilare
GitHub → Actions → «Beeweat Android» → Run workflow → versione (es. 1.0).
A fine esecuzione, in fondo alla pagina, «Artifacts»: scarica lo zip, dentro c'è app-release.aab.
Caricalo su Play Console → Test interno → Crea release → Carica.
Il numero di build cresce da solo a ogni compilazione.

## Notifiche
Su Android servono Firebase (file google-services.json in android/app/) e l'invio via FCM su Supabase: da fare.
Fino ad allora non attivare le notifiche dal Profilo nell'app Android.
