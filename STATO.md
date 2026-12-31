# Beeweat: stato del progetto

Aggiornato il 31 dicembre 2026. Da aggiornare a ogni versione.

| | Versione | Dove |
|---|---|---|
| Online (ramo `main`) | 15.13 | app.beeweat.com |
| In prova | 15.14 | ramo `claude/fotocamera-bee-eye` |

## Novità della 15.14 (in prova)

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

## Come provarla

Sul computer:

```
git fetch origin
git checkout claude/fotocamera-bee-eye
npm install
npm run dev
```

Sul telefono serve un indirizzo https (senza, il browser non dà la fotocamera): va bene l'anteprima di Vercel del ramo, se il progetto Vercel è collegato a GitHub.

**Attenzione:** l'anteprima usa lo stesso database dell'app online. I cieli pubblicati per prova finiscono nel feed vero.

- [ ] Android: «Scatta» → il mirino si accende subito → scatto → anteprima
- [ ] iPhone: come sopra
- [ ] «Rifai» riporta al mirino
- [ ] «Alta qualità» apre la fotocamera del telefono; annullando, il mirino si riaccende
- [ ] Passaggio Foto → Video 5″ e registrazione
- [ ] Uscita dalla schermata: la spia della fotocamera si spegne
- [ ] Foto di un cielo grigio: Bee-Eye risponde

## Come pubblicarla (in quest'ordine)

1. **Bee-Eye.** Si pubblica su Supabase, non con Vercel:
   ```
   supabase functions deploy bee-eye
   ```
   Poi fotografare un cielo grigio e guardare Supabase → Edge Functions → `bee-eye` → Invocations: deve comparire 200.
2. **Sito.** Unire il ramo in `main` dopo l'approvazione dei coautori. L'app Android carica il sito, quindi non serve una nuova versione sullo store.

## Da fare

- [ ] Prova della 15.14 su telefoni veri
- [ ] Aggiungere al repository gli script SQL citati in `LEGGIMI.md`
- [ ] Aggiornare `LEGGIMI.md` (fermo alla 14.68) e `README.md`
- [ ] Decidere se tenere pubblico il repository
