// BEEWEAT — api/geocode.js (Vercel Function) · 15.17
// Dall'indirizzo di un evento alle coordinate. Prende il posto della funzione "geocode" di Supabase, che non c'è più:
// qui si pubblica da sola insieme all'app. Cerca con OpenStreetMap (Nominatim), poi con Photon.
// L'indirizzo arriva con POST, così non resta scritto negli indirizzi web e nei registri.
// Esempio: POST { street: "Piazza Umberto I", city: "Capri" }  →  { lat: 40.55, lng: 14.24, precision: "street" }
// Se non trova nulla risponde { lat: null, lng: null }: l'app prova allora con le ricerche dal telefono.
// per confrontare i nomi delle città senza badare ad accenti e maiuscole
const plain = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const clean = v => String(v || "").replace(/\s+/g, " ").trim().slice(0, 120);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") { res.status(405).json({ error: "serve una richiesta POST" }); return; }
  // solo dalle pagine di Beeweat: il servizio non deve diventare un motore di ricerca per altri siti
  if (req.headers.origin && req.headers.origin.replace(/^https?:\/\//, "") !== req.headers.host) { res.status(403).json({ error: "origine non ammessa" }); return; }
  const street = clean(req.body?.street), city = clean(req.body?.city), text = clean(req.body?.q) || [street, city].filter(Boolean).join(", ");
  if (text.length < 2) { res.status(400).json({ error: "manca l'indirizzo" }); return; }

  // la via senza numero civico: «Via Roma 12» → «Via Roma», perché i civici spesso non sono sulla mappa
  const plainStreet = street.replace(/\b\d{5}\b/g, "").replace(/[\s,]*(n\.?|nr\.?|numero)?\s*\d+\s*[a-z]?(\/\w+)?\s*$/i, "").trim();
  const near = req.body?.near, hasNear = Number.isFinite(near?.lat) && Number.isFinite(near?.lng);
  const nominatim = params => "https://nominatim.openstreetmap.org/search?" + new URLSearchParams({ format: "jsonv2", limit: "1", "accept-language": "it", ...params });
  // i tentativi, dal più preciso al meno preciso: ci si ferma al primo che risponde
  const attempts = [
    street && city && nominatim({ street, city }),
    street && city && plainStreet && plainStreet !== street && nominatim({ street: plainStreet, city }),
    "https://photon.komoot.io/api/?" + new URLSearchParams({ q: text, limit: "1", ...(hasNear ? { lat: near.lat.toFixed(1), lon: near.lng.toFixed(1) } : {}) }),
    !street && nominatim({ q: text }),
  ].filter(Boolean);

  let answered = false;
  const limit = Date.now() + 8000;   // l'app aspetta 9 secondi
  for (const url of attempts) {
    const left = limit - Date.now(); if (left < 500) break;
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(Math.min(4000, left)), headers: { "User-Agent": "Beeweat/15 (https://beeweat.com)" } });
      if (!r.ok) continue;
      const j = await r.json(); answered = true;
      const osm = Array.isArray(j) ? j[0] : null, photon = j?.features?.[0];
      const lat = osm ? +osm.lat : photon?.geometry?.coordinates?.[1], lng = osm ? +osm.lon : photon?.geometry?.coordinates?.[0];
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      // Photon risponde sempre qualcosa: «Via Roma 12, Sorrento» diventava Bolzano. Vale solo se la città è quella chiesta
      if (photon && city && ![photon.properties?.city, photon.properties?.locality, photon.properties?.district, photon.properties?.name].some(x => plain(x) === plain(city))) continue;
      // quanto è preciso: "address" = il numero civico o il locale, "street" = la via, "city" = solo la città
      const type = osm ? osm.addresstype : photon.properties?.type, kind = osm ? osm.category : photon.properties?.osm_key;
      const precision = kind === "highway" || type === "road" || type === "street" ? "street"
        : ["city", "town", "village", "municipality", "county", "state", "district", "locality", "suburb", "hamlet", "island"].includes(type) ? "city" : "address";
      if (street && precision === "city") continue;   // si cercava una via: la sola città non basta, si prova ancora
      res.status(200).json({ lat: +lat.toFixed(5), lng: +lng.toFixed(5), precision }); return;
    } catch (_) { /* questo motore non risponde: si passa al prossimo */ }
  }
  if (answered) res.status(200).json({ lat: null, lng: null }); else res.status(502).json({ error: "nessun motore di ricerca risponde" });
}
