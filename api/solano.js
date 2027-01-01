// BEEWEAT — api/solano.js (Vercel Function) · 15.17
// Allerte ufficiali, rischio temporali e confronto dei modelli per BeeCast. Il telefono non può chiedere da solo a questi servizi (CORS).
//   part=alerts    allerte. In Italia da MeteoAlarm (Aeronautica Militare), per regione; altrove da Solano. In cache 15 minuti
//   part=forecast  temporali, modelli e mare da Solano, che concede un numero limitato di richieste al giorno: in cache 3 ore
//   senza part     tutte e due insieme (versioni dell'app fino alla 15.16)
// Esempio: GET /api/solano?part=alerts&lat=40.6&lng=14.2&region=Campania  →  { alerts:[{ title:"Allerta arancione · Vento", … }], errors:[] }
// Se una parte non arriva è scritta in errors ("alerts", "storm", "forecast"): un elenco vuoto vuol dire «nessuna allerta» solo se errors non la cita.
// Le coordinate arrivano già arrotondate (~10 km).

const MCP = "https://solanometeo.fr/mcp/";
const PROTO = "2025-06-18";

async function rpc(method, params, id, session, wait) {   // wait: millisecondi di attesa massima
  const h = { "Content-Type": "application/json", "Accept": "application/json, text/event-stream", "MCP-Protocol-Version": PROTO };
  if (session) h["Mcp-Session-Id"] = session;
  const r = await fetch(MCP, { method: "POST", signal: AbortSignal.timeout(wait), headers: h, body: JSON.stringify({ jsonrpc: "2.0", id, method, params }) });
  const sid = r.headers.get("mcp-session-id") || session || null;
  const ct = r.headers.get("content-type") || "";
  const txt = await r.text();
  if (!r.ok) throw new Error(`MCP ${r.status}: ${txt.slice(0, 200)}`);
  let msg = null;
  if (ct.includes("text/event-stream")) {
    for (const line of txt.split("\n")) {
      if (!line.startsWith("data:")) continue;
      try { const j = JSON.parse(line.slice(5).trim()); if (j && j.id === id) msg = j; } catch (_) {}
    }
  } else if (txt.trim()) { try { msg = JSON.parse(txt); } catch (_) {} }
  return { msg, sid };
}

async function callTool(name, args, state, wait) {
  const go = async () => {
    const { msg, sid } = await rpc("tools/call", { name, arguments: args }, state.n++, state.sid, wait);
    if (sid) state.sid = sid;
    if (!msg) throw new Error("MCP: risposta vuota");
    if (msg.error) throw Object.assign(new Error(msg.error.message || "MCP error"), { code: msg.error.code });
    const text = (msg.result?.content || []).map(c => c.text || "").join("");
    let value; try { value = JSON.parse(text); } catch (_) { return { raw: text }; }
    if (value?.error) throw Object.assign(new Error(value.error), { answered: true, quota: /capacity|quota|limit/i.test(value.error) });   // quota del giorno finita
    return value;
  };
  try { return await go(); }
  catch (e) {
    if (state.inited || e.answered || e.name === "TimeoutError") throw e;
    // alcuni server vogliono l'handshake: initialize → notifications/initialized → riprova
    const { sid } = await rpc("initialize", { protocolVersion: PROTO, capabilities: {}, clientInfo: { name: "beeweat", version: "15.17" } }, state.n++, state.sid, wait);
    if (sid) state.sid = sid;
    await rpc("notifications/initialized", {}, undefined, state.sid, wait).catch(() => {});
    state.inited = true;
    return go();
  }
}

const EVENT_IT = { Rain: "Pioggia", Thunderstorm: "Temporali", Wind: "Vento", Snow: "Neve", "Snow/Ice": "Neve e ghiaccio", Fog: "Nebbia", "Coastal event": "Mareggiate", "Coastalevent": "Mareggiate", "High temperature": "Caldo", "Low temperature": "Freddo", "Forest fire": "Incendi", Flooding: "Alluvione", Flood: "Alluvione", Avalanches: "Valanghe" };
const COLOR_IT = { Red: "rossa", Orange: "arancione", Yellow: "gialla", Jaune: "gialla", Rouge: "rossa" };
const CAT_IT = { severe: "severo", marque: "marcato", "marked": "marcato", modere: "moderato", moderate: "moderato", faible: "basso", low: "basso", nul: "nullo", none: "nullo" };
const ORG_IT = { organise: "organizzato", organised: "organizzato", multi: "multicellulare", isole: "isolato", isolated: "isolato" };

// MeteoAlarm: il numero del fenomeno → come lo scriviamo nell'app
const TYPE_IT = { 1: "Vento", 2: "Neve e ghiaccio", 3: "Temporali", 4: "Nebbia", 5: "Caldo", 6: "Freddo", 7: "Mareggiate", 8: "Incendi", 9: "Valanghe", 10: "Pioggia", 12: "Alluvione", 13: "Pioggia e alluvione" };
const LEVEL_IT = { 2: "gialla", 3: "arancione", 4: "rossa" };
// «Emilia-Romagna» ed «Emilia e Romagna» devono risultare uguali: via accenti, segni e la «e»
const plain = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\be\b/g, "").replace(/[^a-z]/g, "");
const REGIONS = ["abruzzo", "basilicata", "calabria", "campania", "emiliaromagna", "friuliveneziagiulia", "lazio", "liguria", "lombardia", "marche", "molise", "piemonte", "puglia", "sardegna", "sicilia", "toscana", "trentinoaltoadige", "umbria", "valledaosta", "veneto"];
let italy = { t: 0, warnings: null };   // l'ultimo elenco italiano: uno solo serve tutte le regioni per 10 minuti

// Le allerte in corso o in arrivo di una regione. Esempio: italianAlerts("campania") → [{ title: "Allerta arancione · Vento", onset, expires, … }]
async function italianAlerts(region) {
  if (!italy.warnings || Date.now() - italy.t > 600000) {
    const r = await fetch("https://feeds.meteoalarm.org/api/v1/warnings/feeds-italy", { signal: AbortSignal.timeout(15000), headers: { "User-Agent": "Beeweat/15 (https://beeweat.com)" } });
    const j = r.ok ? await r.json() : null;
    if (!Array.isArray(j?.warnings)) throw new Error("MeteoAlarm " + r.status);
    italy = { t: Date.now(), warnings: j.warnings };
  }
  // un avviso aggiornato o annullato cita quello di prima: il vecchio non vale più
  const replaced = new Set(italy.warnings.flatMap(w => String(w.alert?.references || "").split(/\s+/).map(x => x.split(",")[1])));
  const list = [];
  for (const { alert } of italy.warnings) {
    if (!alert || alert.status !== "Actual" || alert.msgType === "Cancel" || replaced.has(alert.identifier)) continue;
    const info = (alert.info || []).find(i => /^it/i.test(i.language || "")) || alert.info?.[0]; if (!info) continue;
    const code = name => parseInt((info.parameter || []).find(p => p.valueName === name)?.value, 10);
    const level = code("awareness_level"), type = code("awareness_type"), zone = (info.area || []).find(a => plain(a.areaDesc) === region);
    if (!zone || !(level >= 2) || Date.parse(info.expires) < Date.now()) continue;   // livello 1 = verde, nessun rischio
    list.push({ source: "MeteoAlarm", zone: zone.areaDesc, level, type, title: `Allerta ${LEVEL_IT[level] || "rossa"} · ${TYPE_IT[type] || info.event || "Avviso"}`, text: "", onset: info.onset || info.effective || null, expires: info.expires, url: info.web || null, sectors: null });
  }
  // la stessa allerta arriva divisa in più pezzi (fino a mezzanotte, da mezzanotte in poi…): i pezzi vicini diventano uno solo
  const joined = [];
  for (const a of list.sort((x, y) => Date.parse(x.onset) - Date.parse(y.onset))) {
    const before = joined.find(b => b.type === a.type && b.level === a.level && Date.parse(a.onset) <= Date.parse(b.expires) + 3600000);
    if (!before) joined.push(a); else if (Date.parse(a.expires) > Date.parse(before.expires)) before.expires = a.expires;
  }
  // una gialla tutta dentro un'arancione dello stesso fenomeno non aggiunge nulla
  return joined.filter(a => !joined.some(b => b.type === a.type && b.level > a.level && Date.parse(b.onset) <= Date.parse(a.onset) && Date.parse(b.expires) >= Date.parse(a.expires)))
    .sort((x, y) => y.level - x.level || Date.parse(x.onset) - Date.parse(y.onset));
}

export default async function handler(req, res) {
  const lat = parseFloat(req.query?.lat), lng = parseFloat(req.query?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) { res.status(400).json({ error: "lat/lng mancanti" }); return; }
  const la = Math.round(lat * 10) / 10, lo = Math.round(lng * 10) / 10;   // ~10 km: stessa risposta per tutta la zona
  const part = req.query?.part, wantsAlerts = part !== "forecast", wantsForecast = part !== "alerts";
  const region = REGIONS.find(x => plain(req.query?.region).startsWith(x));   // «Trentino-Alto Adige/Südtirol» → trentinoaltoadige
  const state = { n: 1, sid: null, inited: false };
  const out = { lat: la, lng: lo, at: new Date().toISOString(), url: `https://solanometeo.fr/?lat=${la.toFixed(4)}&lon=${lo.toFixed(4)}`, alerts: [], storm: null, models: [], sea: null, errors: [] };

  const point = { latitude: la, longitude: lo };
  const [al, st, fc] = await Promise.allSettled([
    !wantsAlerts ? null : region ? italianAlerts(region) : callTool("get_zone_alerts", point, state, 45000),   // Solano aspetta tutti i paesi: può metterci 40 secondi
    wantsForecast ? callTool("get_storm_risk", { ...point, days: 2 }, state, 12000) : null,
    wantsForecast ? callTool("get_forecast", { ...point, days: 2, include_sea_state: true }, state, 12000) : null,
  ]);

  if (wantsAlerts && region && al.status === "fulfilled") out.alerts = al.value;
  else if (wantsAlerts && al.status === "fulfilled") {
    const list = Array.isArray(al.value?.alerts) ? al.value.alerts : [];
    out.alerts = list
      .filter(a => a.provider !== "meteoalarm" || a.coarse === false)   // MeteoAlarm: solo la regione giusta, non l'Italia intera
      .map(a => {
        const m = /^(?:Red|Orange|Yellow|Green|Rouge|Jaune|Vert)?\s*(.+?)\s+Warning\s*[—-]\s*(\w+)/i.exec(a.titre || "");
        const ev = m ? (EVENT_IT[m[1]] || m[1]) : (a.titre || "Avviso");
        const col = m ? (COLOR_IT[m[2]] || m[2].toLowerCase()) : (a.niveau === "warning" ? "arancione" : "gialla");
        return {
          source: a.source || a.provider, zone: (a.zone_label && a.zone_label !== a.titre) ? a.zone_label : "", level: a.level || (a.niveau === "warning" ? 3 : 2),
          title: a.provider === "meteoam" ? a.titre : `Allerta ${col} · ${ev}`,
          text: a.texte || "", onset: a.onset || null, expires: a.expires || null, url: a.detail_url || null,
          sectors: a.secteurs || null
        };
      })
      .sort((a, b) => (b.level || 0) - (a.level || 0));
    if (!Array.isArray(al.value?.alerts) || (list.length && !out.alerts.length)) out.errors.push("alerts");   // ci sono solo avvisi generici sul paese: non si può dire «nessuna allerta»
  } else if (wantsAlerts) out.errors.push("alerts");

  if (wantsForecast && st.status === "fulfilled" && Array.isArray(st.value?.daily)) {
    out.storm = {
      scope: "ambiente a scala di bacino (~25 km): non localizza le singole celle",
      days: st.value.daily.map(d => ({ date: d.date, score: d.peak_score_0_10, category: CAT_IT[d.peak_category] || d.peak_category, organisation: ORG_IT[d.organisation] || d.organisation, peakUtc: d.peak_hour_utc, confidence: d.confidence, cape: d.cape_max, loadedCap: !!d.loaded_cap }))
    };
  } else if (wantsForecast) out.errors.push("storm");

  if (wantsForecast && fc.status === "fulfilled") {
    out.models = (fc.value?.models || []).map(m => ({ key: m.key, label: m.label, run: m.run, days: (m.daily || []).map(d => ({ date: d.date, windKt: d.wind_kt_mean, windMaxKt: d.wind_kt_max, gustKt: d.gust_kt_max, windFrom: d.wind_from, tMin: d.temp_c_min, tMax: d.temp_c_max, rainMm: d.precip_mm_total, cape: d.cape_max })) }));
    const ss = fc.value?.sea_state;
    if (ss) out.sea = { label: ss.label, days: (ss.daily || []).map(d => ({ date: d.date, hs: d.wave_hs_m_mean, hsMax: d.wave_hs_m_max, hmax: d.wave_hmax_m_max, period: d.wave_period_s_mean, from: d.wave_from })) };
  } else if (wantsForecast) out.errors.push("forecast");

  const quota = [st, fc].some(x => x.reason?.quota), failed = out.errors.length === (wantsAlerts ? 1 : 0) + (wantsForecast ? 2 : 0);
  if (quota) out.quota = true;
  // quanto resta in cache: 3 ore le previsioni riuscite, mezz'ora se la quota è finita (inutile insistere), 2 minuti se manca un pezzo
  const seconds = part === "forecast" ? (quota ? 1800 : out.errors.length ? 120 : 10800) : out.errors.includes("alerts") ? 120 : 900;
  res.setHeader("Cache-Control", failed && !quota ? "private, no-store" : `public, s-maxage=${seconds}, stale-while-revalidate=${part === "forecast" ? 3600 : 300}`);
  if (failed && !quota) { res.status(502).json({ error: "fonte non raggiungibile", errors: out.errors, detail: [al, st, fc].map(x => x.reason?.message).filter(Boolean) }); return; }
  res.status(200).json(out);
}
