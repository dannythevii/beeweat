// ═══════════════════════════════════════════════════════════════════
//  BEE-EYE — il secondo parere: un occhio che capisce le scene
//  Deploy:  supabase functions deploy bee-eye
//  Chiave:  supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
// ═══════════════════════════════════════════════════════════════════
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// 15.14: il modello precedente è stato ritirato da Anthropic; quando succederà di nuovo basta cambiare questo nome.
// Elenco e date: https://platform.claude.com/docs/en/about-claude/model-deprecations
const MODEL = "claude-haiku-5-5";

// Il modulo che il giudice deve compilare: l'API garantisce questi campi, così la risposta è sempre un JSON leggibile
const VERDICT_SCHEMA = {
  type: "object",
  properties: {
    esterno: { type: "boolean" },
    cielo_visibile: { type: "boolean" },
    persone_in_primo_piano: { type: "boolean" },
    schermo_o_foto_di_foto: { type: "boolean" },
    condizione: { type: "string", enum: ["Sereno", "Poco nuvoloso", "Molto nuvoloso", "Pioggia", "Temporale", "Neve", "Nebbia", "Ventoso", "Arcobaleno"] },
    fiducia: { type: "number", description: "da 0 (nessuna certezza) a 1 (certezza piena)" },
    motivo: { type: "string", description: "breve frase in italiano" },
  },
  required: ["esterno", "cielo_visibile", "persone_in_primo_piano", "schermo_o_foto_di_foto", "condizione", "fiducia", "motivo"],
  additionalProperties: false,
};

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // solo api autenticate: il gettone di sessione va verificato
    const supa = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } }
    );
    const { data: { user } } = await supa.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "non autenticato" }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });

    const { image, hints } = await req.json();
    if (!image?.startsWith("data:image/")) return new Response(JSON.stringify({ error: "immagine mancante" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    const [meta, b64] = image.split(",");
    const mediaType = (meta.match(/data:(.*?);/) || [])[1] || "image/jpeg";

    const prompt = `Sei il moderatore fotografico di un'app meteo di comunità. Analizza la foto e compila il verdetto.
Regole: "persone_in_primo_piano" è true solo se una persona riconoscibile domina l'inquadratura; passanti piccoli e di spalle non contano. "schermo_o_foto_di_foto" è true per TV, monitor, o foto ri-fotografate. La condizione descrive il cielo/meteo visibile: un cielo coperto e grigio senza pioggia è "Molto nuvoloso". "fiducia" va da 0 a 1.${hints?.aiClass ? ` Suggerimento dell'occhio locale (non vincolante): ${hints.aiClass}.` : ""}`;

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": Deno.env.get("ANTHROPIC_API_KEY")!,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2048,   // comprende il ragionamento del modello, non solo la risposta (300 non basterebbero)
        output_config: { effort: "low", format: { type: "json_schema", schema: VERDICT_SCHEMA } },   // sforzo basso: l'app aspetta al massimo 9 secondi
        messages: [{
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: b64 } },
            { type: "text", text: prompt },
          ],
        }],
      }),
    });
    if (!r.ok) throw new Error("api " + r.status + ": " + (await r.text()).slice(0, 200));
    const out = await r.json();
    if (out.stop_reason !== "end_turn") throw new Error("risposta incompleta: " + out.stop_reason);   // rifiuto o testo troncato: niente verdetto a metà
    const verdict = JSON.parse((out.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join(""));
    return new Response(JSON.stringify({ verdict }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("bee-eye:", String(e?.message || e));   // 15.14: visibile in Supabase → Edge Functions → bee-eye → Logs
    return new Response(JSON.stringify({ error: String(e?.message || e) }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
