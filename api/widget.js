// BEEWEAT — api/widget.js (Vercel Function)
// Numeri d'insieme dell'area riservata per il widget iPhone «Beeweat Panoramica».
// Chiama la funzione Supabase bw_widget_panoramica() (sql/beeweat-widget-panoramica.sql):
// solo conteggi e andamento a 14 giorni, nessun dato personale. Cache 5 minuti.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../src/beeweat-config.js";

let cache = { t: 0, body: null };

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  try {
    if (cache.body && Date.now() - cache.t < 5 * 60 * 1000) return res.status(200).json(cache.body);
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/bw_widget_panoramica`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: "{}",
    });
    if (!r.ok) throw new Error("Supabase " + r.status);
    const body = await r.json();
    if (!body || typeof body.api !== "number") throw new Error("risposta inattesa");
    cache = { t: Date.now(), body };
    return res.status(200).json(body);
  } catch (e) {
    if (cache.body) return res.status(200).json({ ...cache.body, stale: true });
    return res.status(503).json({ error: String(e?.message || e) });
  }
}
