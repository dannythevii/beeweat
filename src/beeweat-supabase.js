// ============================================================================
// BEEWEAT — Modulo di integrazione con Supabase
// ----------------------------------------------------------------------------
// Le chiavi vivono in beeweat-config.js: questo file NON va più modificato
// quando arrivano gli aggiornamenti.
// ============================================================================

import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./beeweat-config.js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
// 14.70: l'utente collegato, letto dalla sessione già sul telefono: nessuna richiesta al server.
// (auth.getUser() fa una richiesta a ogni chiamata e passa da un lucchetto del browser: 20 chiamate insieme = secondi persi)
export async function authUser() {
  try { const { data: { session } } = await supabase.auth.getSession(); return { data: { user: session?.user || null } }; }
  catch (_) { return { data: { user: null } }; }
}

// ── Foto premiata 🏅: gli admin premiano, tutti vedono l'annuncio ────────────
export async function createAward(postId, message) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { data, error } = await supabase.from("awards")
    .insert({ post_id: postId, awarded_by: user.id, message: message || null }).select().single();
  if (error) throw error; return data;
}
export async function getLatestAward() {
  const { data, error } = await supabase.from("awards").select("*")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error; return data || null;
}
// ── Storico: i reel archiviati di un'ape (foto su beeweat.com, righe qui) ────
export async function getArchivedPosts(userId) {
  const { data, error } = await supabase.from("posts")
    .select("*").eq("user_id", userId).not("archived_at", "is", null)
    .order("created_at", { ascending: false }).limit(2000);
  if (error) throw error;
  return attachProfiles(await enrichCounts(data || []));
}
// ── Un singolo cielo per id (per aprire l'avviso sul post giusto) ────────────
export async function getPostById(id) {
  const { data, error } = await supabase.from("posts").select("*").eq("id", id).single();
  if (error) throw error;
  const [row] = await attachProfiles([data]);
  return row;
}
// ── Bee-Eye: il secondo parere in cloud sui casi incerti ─────────────────────
export async function beeEye(imageDataUrl, hints) {
  const { data, error } = await supabase.functions.invoke("bee-eye", { body: { image: imageDataUrl, hints } });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data?.verdict || null;
}

// ── Geocodifica dal server (api/geocode.js su Vercel): via + città → coordinate, senza i blocchi del telefono ──
export async function geocode(args) {
  const answer = await fetch("/api/geocode", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!answer.ok) throw new Error("geocode " + answer.status);
  const data = await answer.json();
  if (!Number.isFinite(data?.lat) || !Number.isFinite(data?.lng)) return null;   // non trovato
  return { lat: data.lat, lng: data.lng, precision: data.precision || null };
}

// ── Feed mondiale: gli ultimi cieli di tutto il pianeta ──────────────────────
// Arricchisce righe-post con i conteggi veri (stelle, occhi, commenti, mia stella)
async function enrichCounts(rows) {
  const ids = (rows || []).map(r => r.id);
  if (!ids.length) return rows || [];
  // via veloce: il database conta e manda solo i totali (beeweat-indici.sql); se manca, si scende alla via classica
  try {
    const { data: cnt, error } = await supabase.rpc("post_counts", { p_ids: ids });
    if (!error && Array.isArray(cnt)) {
      const m = {}; cnt.forEach(c => { m[c.post_id] = c; });
      rows.forEach(r => { const c = m[r.id] || {}; r.stars_count = c.stars_count || 0; r.views_count = c.views_count || 0; r.comments_count = c.comments_count || 0; r.starred_by_me = !!c.starred_by_me; });
      return rows;
    }
  } catch (_) {}
  const [st, vw, cm, me] = await Promise.all([
    supabase.from("stars").select("post_id").in("post_id", ids),
    supabase.from("post_views").select("post_id").in("post_id", ids),
    supabase.from("messages").select("post_id").eq("scope", "post").in("post_id", ids),
    authUser(),
  ]);
  const tally = q => (q?.data || []).reduce((m, r) => (m[r.post_id] = (m[r.post_id] || 0) + 1, m), {});
  const sc = tally(st), vc = tally(vw), cc = tally(cm);
  let mine = new Set();
  const uid = me?.data?.user?.id;
  if (uid) {
    const { data: ms } = await supabase.from("stars").select("post_id").eq("user_id", uid).in("post_id", ids);
    mine = new Set((ms || []).map(r => r.post_id));
  }
  rows.forEach(r => { r.stars_count = sc[r.id] || 0; r.views_count = vc[r.id] || 0; r.comments_count = cc[r.id] || 0; r.starred_by_me = mine.has(r.id); });
  return rows;
}
export async function getWorldFeed(limit = 100) {
  const { data, error } = await supabase.from("posts")
    .select("*").is("archived_at", null).order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return attachProfiles(await enrichCounts(data || []));
}
// Il censimento dell'alveare: quanti cieli in tutto il mondo
export async function getWorldCount() {
  const { count, error } = await supabase.from("posts").select("id", { count: "exact", head: true }).is("archived_at", null);
  if (error) throw error;
  return count || 0;
}
// ── Amministrazione: correzione nome/città di un'ape ─────────────────────────
// 14.81: passa dalla funzione del server (controllo del ruolo lato database); se l'SQL 14.81 non è ancora stato lanciato, aggiornamento diretto come prima
const rpcMissing = e => /function .* does not exist|Could not find the function|PGRST202/i.test(String(e?.message || e?.code || e));
export async function adminUpdateProfile(userId, { name, city }) {
  const { error } = await supabase.rpc("admin_update_profile", { p_user: userId, p_name: name ?? null, p_city: city ?? null });
  if (!error) return;
  if (!rpcMissing(error)) throw error;
  const patch = {};
  if (name !== undefined) patch.name = name;
  if (city !== undefined) patch.city = city;
  const { error: e2 } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (e2) throw e2;
}
// ── Gli amministratori (per il Centro assistenza) ────────────────────────────
export async function getAdmins() {
  const { data, error } = await supabase.from("profiles").select("id,name,city,avatar_url").eq("is_admin", true).order("name");
  if (error) throw error; return data || [];
}
// ── Megafono: messaggio degli admin a tutte le api ───────────────────────────
export async function adminBroadcast(text) {
  const { data, error } = await supabase.rpc("admin_broadcast", { p_text: text });
  if (error) throw error;
  return data || 0;
}

// ── Gruppi: rinomina ed eliminazione (proprietario o amministratore) ─────────
export async function updateGroup(groupId, { name }) {
  const { error } = await supabase.from("groups").update({ name }).eq("id", groupId);
  if (error) throw error;
}
export async function deleteGroup(groupId) {
  const { error } = await supabase.from("groups").delete().eq("id", groupId);
  if (error) throw error;
}

// ── Eventi (persistenti e condivisi) ─────────────────────────────────────────
export async function getEvents(limit = 200) {
  const { data, error } = await supabase.from("events")
    .select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return attachProfiles(data || []);
}
export async function createEvent(ev) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  let image_url = null;
  if (ev.file) { try { image_url = await uploadPhoto(ev.file); } catch (e) { console.warn("foto evento:", e?.message || e); } }   // la foto dell'evento, se c'è
  const { data, error } = await supabase.from("events").insert({
    user_id: user.id, type: ev.type ?? null, cat: ev.cat ?? null, title: ev.title,
    place: ev.place ?? null, sev: ev.sev ?? null, lat: ev.lat ?? null, lng: ev.lng ?? null,
    ends: ev.ends ?? null, image_url,
    kind: ev.kind || "meteo", description: ev.description ?? null, starts_at: ev.startsAt ?? null,
    address: ev.address ?? null, link: ev.link ?? null, contact: ev.contact ?? null,
  }).select().single();
  if (error) throw error; return data;
}
export async function updateEvent(id, patch) {
  const allowed = {};
  for (const k of ["type", "cat", "title", "place", "sev", "lat", "lng", "ends", "kind", "description", "starts_at", "address", "link", "contact", "image_url"])
    if (patch[k] !== undefined) allowed[k] = patch[k];
  const { error } = await supabase.from("events").update(allowed).eq("id", id);
  if (error) throw error;
}
export async function deleteEvent(id) {
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) throw error;
}

// ── Lungo raggio: post di un utente / di una città, ovunque nel mondo ────────
async function attachProfiles(rows) {
  const ids = [...new Set((rows || []).map(r => r.user_id))];
  if (ids.length) {
    const { data: profs } = await supabase.from("profiles").select("id, name, avatar_url, city").in("id", ids);
    const pm = Object.fromEntries((profs || []).map(p => [p.id, p]));
    (rows || []).forEach(r => { r.profiles = pm[r.user_id] || null; });
  }
  return rows || [];
}
export async function getPostsByUser(userId, limit = 30) {
  const { data, error } = await supabase.from("posts")
    .select("*").eq("user_id", userId).is("archived_at", null)
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return attachProfiles(await enrichCounts(data));
}
export async function getPostsByCity(city, limit = 30) {
  const { data, error } = await supabase.from("posts")
    .select("*").ilike("city", city).is("archived_at", null)
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return attachProfiles(await enrichCounts(data));
}
export async function searchCities(q, limit = 60) {
  const { data, error } = await supabase.from("posts")
    .select("city, lat, lng")
    .ilike("city", "%" + q + "%")
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  const seen = {};
  for (const r of data || []) {
    const k = (r.city || "").trim().toLowerCase();
    if (!k) continue;
    if (!seen[k]) seen[k] = { city: r.city, lat: r.lat, lng: r.lng, count: 0 };
    seen[k].count++;
  }
  return Object.values(seen);
}

// ── Modifica post (autore o amministratore) ──────────────────────────────────
export async function updatePost(postId, { caption, condition, city }) {
  const patch = {};
  if (caption !== undefined) patch.caption = caption;
  if (city !== undefined) patch.city = city;   // 14.73: il cruscotto corregge anche il posto
  if (condition !== undefined) patch.condition = condition;
  const { error } = await supabase.from("posts").update(patch).eq("id", postId);
  if (error) throw error;
}

// ── Cancellazione post (autore o amministratore; decidono le regole RLS) ─────
export async function deletePost(post) {
  const { error } = await supabase.from("posts").delete().eq("id", post.id);
  if (error) throw error;
  // best effort: rimozione del file dallo storage (se il percorso è ricavabile)
  try {
    const m = String(post.img || post.image_url || "").split("/object/public/posts/")[1];
    if (m) await supabase.storage.from("posts").remove([decodeURIComponent(m)]);
  } catch (_) {}
  try {   // 14.80: anche il video, se c'era
    const v = String(post.video || post.video_url || "").split("/object/public/videos/")[1];
    if (v) await supabase.storage.from("videos").remove([decodeURIComponent(v)]);
  } catch (_) {}
}

// ── Push (Web Push VAPID) e posizione per le allerte ─────────────────────────
export async function savePushSub(sub) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const k = sub.keys || {};
  const { error } = await supabase.from("push_subs").upsert(
    { user_id: user.id, endpoint: sub.endpoint, p256dh: k.p256dh, auth: k.auth },
    { onConflict: "endpoint" });
  if (error) throw error;
}
// 14.99 — notifiche native: l'app iPhone registra il proprio indirizzo APNs (un telefono = un'ape alla volta)
export async function saveDeviceToken(token, platform = "ios") {
  if (!token) return;
  const { error } = await supabase.rpc("register_device_token", { p_token: token, p_platform: platform });
  if (error) throw error;
}
export async function removeDeviceToken(token) {
  if (!token) return;
  const { error } = await supabase.rpc("unregister_device_token", { p_token: token });
  if (error) throw error;
}
export async function saveMyLocation(lat, lng) {
  const { data: { user } } = await authUser();
  if (!user) return;
  await supabase.from("user_location").upsert(
    { user_id: user.id, lat, lng, updated_at: new Date().toISOString() },
    { onConflict: "user_id" });
}

// 15.06: la regione accanto alla zona (serve alla sentinella delle allerte ufficiali). Se la colonna non c'è ancora, pazienza.
export async function saveMyRegion(region) {
  const { data: { user } } = await authUser();
  if (!user || !region) return;
  await supabase.from("user_location").update({ region }).eq("user_id", user.id);
}
// 15.06: un'allerta vista dal telefono finisce in campanella (e da lì parte la notifica). true = scritta ora, false = c'era già.
export async function selfAlert(key, text) {
  const { data, error } = await supabase.rpc("bw_self_alert", { p_key: String(key).slice(0, 300), p_text: String(text).slice(0, 240) });
  if (error) throw error;
  return data === true;
}

// ── Cancellazione messaggi (singolo o intera chat diretta) ───────────────────
export async function deleteMessage(id) {
  const { error } = await supabase.from("messages").delete().eq("id", id);
  if (error) throw error;
}
export async function clearDirectChat(otherId) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { error } = await supabase.from("messages").delete()
    .eq("scope", "direct")
    .or(`and(from_user_id.eq.${user.id},to_user_id.eq.${otherId}),and(from_user_id.eq.${otherId},to_user_id.eq.${user.id})`);
  if (error) throw error;
}

// ── Gestione avvisi ───────────────────────────────────────────────────────────
export async function markNotifRead(id) {
  await supabase.from("notifications").update({ read: true }).eq("id", id);
}
export async function markAllNotifsRead() {
  const { data: { user } } = await authUser();
  if (!user) return;
  await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
}
export async function deleteNotification(id) {
  await supabase.from("notifications").delete().eq("id", id);
}

// ── Amministrazione: ban/sblocco utenti ──────────────────────────────────────
export async function banUser(userId, until, reason) {
  const { error } = await supabase.rpc("admin_ban_user", { p_user: userId, p_until: until, p_reason: reason });   // 14.81: sul server
  if (!error) return;
  if (!rpcMissing(error)) throw error;
  const { error: e2 } = await supabase.from("profiles")
    .update({ banned_until: until, ban_reason: reason }).eq("id", userId);
  if (e2) throw e2;
}

// ── 14.81: «Blocca utente» — chi blocco non vedo più (cieli, commenti, messaggi) e nessuno dei due scrive all'altro ──
export async function getMyBlocks() {
  const { data: { user } } = await authUser();
  if (!user) return [];
  const { data, error } = await supabase.from("blocks").select("blocked_id").eq("blocker_id", user.id);
  if (error) { if (/relation .*blocks.* does not exist|PGRST205/i.test(error.message || "")) return []; throw error; }   // SQL 14.81 non ancora lanciato
  return (data || []).map(r => r.blocked_id);
}
export async function setBlock(userId, on) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  if (!userId || userId === user.id) throw new Error("Utente non valido");
  if (on) {
    const { error } = await supabase.from("blocks").upsert({ blocker_id: user.id, blocked_id: userId }, { onConflict: "blocker_id,blocked_id" });
    if (error) throw error;
  } else {
    const { error } = await supabase.from("blocks").delete().eq("blocker_id", user.id).eq("blocked_id", userId);
    if (error) throw error;
  }
  return !!on;
}

// ── Visualizzazioni dei post (una per utente) ────────────────────────────────
export async function registerView(postId) {
  const { data: { user } } = await authUser();
  if (!user) return;
  await supabase.from("post_views").upsert(
    { post_id: postId, user_id: user.id },
    { onConflict: "post_id,user_id", ignoreDuplicates: true });
}

// ── Chat pubbliche dei luoghi ─────────────────────────────────────────────────
export async function getPlaceMessages(place, limit = 50) {
  const { data, error } = await supabase.from("messages")
    .select("id, text, from_user_id, created_at")
    .eq("scope", "place").eq("place", place)
    .order("created_at", { ascending: false }).limit(limit);   // 14.89: gli ULTIMI messaggi (prima prendeva i primi 50: oltre quella soglia i nuovi non comparivano)
  if (error) throw error;
  const rows = (data || []).reverse();
  const ids = [...new Set(rows.map(r => r.from_user_id))];
  if (ids.length) {
    const { data: profs } = await supabase.from("profiles").select("id,name").in("id", ids);
    const pm = Object.fromEntries((profs || []).map(p => [p.id, p]));
    rows.forEach(r => { r.profiles = pm[r.from_user_id] || null; });
  }
  return rows;
}
export async function sendPlaceMessage(place, text) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { data, error } = await supabase.from("messages")
    .insert({ scope: "place", place, from_user_id: user.id, text })
    .select().single();
  if (error) throw error; return data;
}
export async function subscribePlaceChat(place, onNew) {
  await authRealtime();
  const ch = supabase.channel("place:" + place)
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `place=eq.${place}` },
      payload => onNew(payload.new))
    .subscribe();
  return () => supabase.removeChannel(ch);
}

// ── Amministrazione: eliminazione totale di un utente ────────────────────────
export async function adminDeleteUser(userId) {
  try { await purgeUserFiles(userId); } catch (e) { console.warn("pulizia file:", e?.message || e); }   // 14.86: anche i file dell'ape eliminata
  const { error } = await supabase.rpc("admin_delete_user", { target: userId });
  if (error) throw error;
}

// ── Gruppi ────────────────────────────────────────────────────────────────────
export async function getMyGroups() {
  const { data, error } = await supabase.from("groups").select("id, name, owner_id");
  if (error) throw error;
  const ids = (data || []).map(g => g.id);
  let members = [];
  if (ids.length) {
    const { data: gm, error: e2 } = await supabase.from("group_members")
      .select("group_id, user_id").in("group_id", ids);
    if (e2) throw e2; members = gm || [];
  }
  return { groups: data || [], members };
}
export async function createGroup(name, memberIds) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { data: g, error } = await supabase.from("groups")
    .insert({ name, owner_id: user.id }).select().single();
  if (error) throw error;
  const rows = [...new Set([user.id, ...(memberIds || [])])].map(uid => ({ group_id: g.id, user_id: uid }));
  const { error: e2 } = await supabase.from("group_members").insert(rows);
  if (e2) throw e2;
  return g;
}
export async function updateGroupMembers(groupId, addIds, removeIds) {
  if (addIds?.length) {
    const { error } = await supabase.from("group_members")
      .insert(addIds.map(uid => ({ group_id: groupId, user_id: uid })));
    if (error) throw error;
  }
  if (removeIds?.length) {
    const { error } = await supabase.from("group_members").delete()
      .eq("group_id", groupId).in("user_id", removeIds);
    if (error) throw error;
  }
}
export async function getGroupMessages(groupId, limit = 50) {
  const { data, error } = await supabase.from("messages")
    .select("id, text, from_user_id, created_at")
    .eq("scope", "group").eq("group_id", groupId)
    .order("created_at", { ascending: false }).limit(limit);   // 14.89: gli ULTIMI messaggi (prima prendeva i primi 50: oltre quella soglia i nuovi non comparivano)
  if (error) throw error;
  const rows = (data || []).reverse();
  const ids = [...new Set(rows.map(r => r.from_user_id))];
  if (ids.length) {
    const { data: profs } = await supabase.from("profiles").select("id,name").in("id", ids);
    const pm = Object.fromEntries((profs || []).map(p => [p.id, p]));
    rows.forEach(r => { r.profiles = pm[r.from_user_id] || null; });
  }
  return rows;
}
export async function sendGroupMessage(groupId, text) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { data, error } = await supabase.from("messages")
    .insert({ scope: "group", group_id: groupId, from_user_id: user.id, text })
    .select().single();
  if (error) throw error; return data;
}
export async function subscribeGroupChat(groupId, onNew) {
  await authRealtime();
  const ch = supabase.channel("group:" + groupId)
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `group_id=eq.${groupId}` },
      payload => onNew(payload.new))
    .subscribe();
  return () => supabase.removeChannel(ch);
}

// ── Seguiti / Follower ────────────────────────────────────────────────────────
export async function getMyFollows() {
  const { data: { user } } = await authUser();
  if (!user) return [];
  const { data, error } = await supabase.from("follows").select("followed_id").eq("follower_id", user.id);
  if (error) throw error; return (data || []).map(r => r.followed_id);
}
export async function getMyFollowers() {
  const { data: { user } } = await authUser();
  if (!user) return [];
  const { data, error } = await supabase.from("follows").select("follower_id").eq("followed_id", user.id);
  if (error) throw error; return (data || []).map(r => r.follower_id);
}
export async function setFollow(followedId, on) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  if (on) {
    const { error } = await supabase.from("follows")
      .upsert({ follower_id: user.id, followed_id: followedId }, { onConflict: "follower_id,followed_id", ignoreDuplicates: true });
    if (error) throw error;
  } else {
    const { error } = await supabase.from("follows").delete()
      .eq("follower_id", user.id).eq("followed_id", followedId);
    if (error) throw error;
  }
}

// ── Notifiche in-app ──────────────────────────────────────────────────────────
export async function getNotifications(limit = 30) {
  const { data, error } = await supabase.from("notifications").select("*")
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error; return data || [];
}
export async function markDirectNotifsRead(fromId) {
  const { data: { user } } = await authUser();
  if (!user) return;
  await supabase.from("notifications").update({ read: true })
    .eq("user_id", user.id).eq("type", "direct").eq("from_user_id", fromId);
}
export async function subscribeNotifications(myId, onEvent) {
  await authRealtime();
  const ch = supabase.channel("notif-" + myId)
    .on("postgres_changes",
      { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${myId}` },
      payload => onEvent(payload.eventType, payload.new, payload.old))
    .subscribe();
  return () => supabase.removeChannel(ch);
}

// ── Profili e chat dirette ────────────────────────────────────────────────────
// Quante api nell'alveare (per lo splash)
export async function getUserCount() {
  const { count, error } = await supabase.from("profiles").select("id", { count: "exact", head: true });
  if (error) throw error; return count || 0;
}
// 15.16: chiama una funzione del database e fa arrivare l'errore a chi la usa. Esempio:
//   const stato = await callServer("bw_admin_system");
// `missing` è true sull'errore se lo script SQL che crea la funzione non è ancora stato lanciato.
export async function callServer(name, params = {}) {
  const { data, error } = await supabase.rpc(name, params);
  if (error) throw Object.assign(new Error(error.message || String(error)), { missing: rpcMissing(error) });
  return data;
}
// 15.20: le voci del controllo tecnico, nell'ordine in cui si leggono. Le usano l'app (che cosa parte) e il pannello (che cosa è arrivato);
// il server scarta tutto ciò che non è in questo elenco (bw_answer_checkup). Per aggiungerne una va cambiato anche lo script SQL.
export const CHECKUP_ITEMS = [["versione", "Versione"], ["telefono", "Telefono"], ["sistema", "Sistema"], ["rete", "Rete"], ["fotocamera", "Fotocamera"],
  ["posizione", "Permesso posizione"], ["notifiche", "Notifiche"], ["spazio", "Spazio libero"], ["zaino", "Cieli nello zaino"], ["errori", "Ultimi errori"]];
// Chi è online adesso (presence): leggero, una sola stanza per tutti. onCount riceve quante api e (15.16) chi sono: { "<id ape>": [{ at }] }
export async function subscribePresence(myId, onCount) {
  await authRealtime();
  const ch = supabase.channel("bw-online", { config: { presence: { key: myId } } });
  ch.on("presence", { event: "sync" }, () => { try { const bees = ch.presenceState(); onCount(Object.keys(bees).length, bees); } catch (_) {} })
    .subscribe(async status => { if (status === "SUBSCRIBED") { try { await ch.track({ at: Date.now() }); } catch (_) {} } });
  return () => supabase.removeChannel(ch);
}
export async function getProfiles() {
  const { data, error } = await supabase.from("profiles").select("id,name,city,avatar_url").order("name");
  if (error) throw error;
  const profs = data || [];
  try {                                   // le stelle: quanti post vivi ha ciascuna ape (contati dal database)
    let tally = null;
    try { const { data: c, error } = await supabase.rpc("profile_post_counts"); if (!error && Array.isArray(c)) { tally = {}; c.forEach(x => { tally[x.user_id] = x.posts_count; }); } } catch (_) {}
    if (!tally) {                         // via classica se la funzione non c'è ancora
      const { data: rows } = await supabase.from("posts").select("user_id").is("archived_at", null);
      tally = (rows || []).reduce((m, r) => (m[r.user_id] = (m[r.user_id] || 0) + 1, m), {});
    }
    profs.forEach(p => { p.posts_count = tally[p.id] || 0; });
  } catch (_) {}
  return profs;
}
// Post vivi di una singola ape (per il grado sul profilo)
export async function getUserPostCount(userId) {
  const { count, error } = await supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", userId).is("archived_at", null);   // 14.83: come getProfiles, senza gli archiviati: stesso grado ovunque
  if (error) throw error;
  return count || 0;
}
// 15.15: si leggono gli ULTIMI messaggi, poi si rimettono in ordine di tempo. Prima si partiva dal più vecchio:
// oltre il tetto di righe di Supabase (di norma 1000) i messaggi nuovi non comparivano più.
export async function getDirectMessages(otherId, limit = 1000) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { data, error } = await supabase.from("messages").select("*")
    .eq("scope", "direct")
    .or(`and(from_user_id.eq.${user.id},to_user_id.eq.${otherId}),and(from_user_id.eq.${otherId},to_user_id.eq.${user.id})`)
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error; return (data || []).reverse();
}
// 15.11: l'elenco delle chat private, come su WhatsApp: per ogni ape l'ultimo messaggio e quanti aspettano di essere letti
export async function getDirectInbox() {
  const { data: { user } } = await authUser();
  if (!user) return [];
  const { data, error } = await supabase.from("messages").select("id,from_user_id,to_user_id,text,created_at,read_at")
    .eq("scope", "direct").or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`)
    .order("created_at", { ascending: false }).limit(600);
  if (error) throw error;
  const by = new Map();
  for (const m of data || []) {
    const other = m.from_user_id === user.id ? m.to_user_id : m.from_user_id;
    if (!other) continue;
    let c = by.get(other);
    if (!c) { c = { id: other, text: m.text || "", at: m.created_at, mine: m.from_user_id === user.id, unread: 0 }; by.set(other, c); }
    if (m.to_user_id === user.id && !m.read_at) c.unread++;
  }
  return [...by.values()];
}
export async function sendDirectMessage(toId, text) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { data, error } = await supabase.from("messages")
    .insert({ scope: "direct", from_user_id: user.id, to_user_id: toId, text })
    .select().single();
  if (error) throw error; return data;
}
export async function subscribeDirect(myId, onMessage, onRead) {
  await authRealtime();
  const ch = supabase.channel("direct-" + myId)
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `to_user_id=eq.${myId}` },
      payload => { if (payload.new?.scope === "direct") onMessage(payload.new); })
    .on("postgres_changes",                                             // i miei messaggi che vengono consegnati/letti
      { event: "UPDATE", schema: "public", table: "messages", filter: `from_user_id=eq.${myId}` },
      payload => { if (payload.new?.scope === "direct" && onRead) onRead(payload.new); })
    .subscribe();
  return () => supabase.removeChannel(ch);
}
// Segno come CONSEGNATI tutti i messaggi arrivati a me (✓✓ bianche dalla parte di chi scrive)
export async function markAllDelivered() {
  const { data: { user } } = await authUser();
  if (!user) return;
  await supabase.from("messages").update({ delivered_at: new Date().toISOString() })
    .eq("scope", "direct").eq("to_user_id", user.id).is("delivered_at", null);
}
// Segno come letti i messaggi che X mi ha scritto (spunta ✓✓ dalla sua parte)
export async function markDirectRead(fromId) {
  const { data: { user } } = await authUser();
  if (!user) return;
  await supabase.from("messages").update({ read_at: new Date().toISOString() })
    .eq("scope", "direct").eq("to_user_id", user.id).eq("from_user_id", fromId).is("read_at", null);
}
// Preferenza: conferma di lettura sì/no
export async function setReadReceipts(on) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { error } = await supabase.from("profiles").update({ read_receipts: !!on }).eq("id", user.id);
  if (error) throw error;
}

// true quando le chiavi qui sopra sono state compilate (attiva il login reale nell'app)
export const isConfigured = !SUPABASE_URL.includes("IL-TUO-PROGETTO") && !SUPABASE_ANON_KEY.includes("INCOLLA") && !SUPABASE_ANON_KEY.startsWith("LA-TUA");

// I canali realtime devono "presentarsi" con il token dell'utente,
// altrimenti le regole RLS (es. chat dirette private) non consegnano gli eventi.
async function authRealtime() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) supabase.realtime.setAuth(session.access_token);
  } catch (_) {}
}
try {
  supabase.auth.onAuthStateChange((_e, session) => {
    try { supabase.realtime.setAuth(session?.access_token ?? SUPABASE_ANON_KEY); } catch (_) {}
  });
} catch (_) {}

// ============================================================================
// AUTENTICAZIONE
// ============================================================================

// Registrazione con email + password (name e city finiscono nei metadati → profilo)
export async function nameTaken(name) {
  const { data } = await supabase.from("profiles").select("id").ilike("name", (name || "").trim()).limit(1);
  return !!(data && data.length);
}
export async function registerEmail({ email, password, name, city }) {
  if (name) {   // 14.70: controllo rapido; se il server tarda, si va avanti (il nome resta comunque unico lato database)
    let taken = false; try { taken = await Promise.race([nameTaken(name), new Promise(r => setTimeout(() => r(false), 4000))]); } catch (_) {}
    if (taken) throw new Error("Questo nome è già usato da un'altra ape 🐝 — scegline uno diverso.");
  }
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { name, city } },
  });
  if (error) {
    if (/already|registered|exists/i.test(error.message || ""))
      throw new Error("Esiste già un account con questa email. Accedi, oppure usa \"Password dimenticata?\".");
    throw error;
  }
  // con la conferma email attiva, Supabase non svela le email esistenti: le riconosciamo così
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
    throw new Error("Esiste già un account con questa email. Accedi, oppure usa \"Password dimenticata?\".");
  return data.user;
}

// Accesso con email + password
export async function loginEmail({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

// Accesso social: provider = 'google' | 'apple' | 'facebook'
export async function loginSocial(provider) {
  const { data, error } = await supabase.auth.signInWithOAuth({ provider });
  if (error) throw error;
  return data;
}

// Recupero password: invia l'email con il link sicuro (gestito da Supabase)
export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin, // il link riporta all'app, che chiede la nuova password
  });
  if (error) throw error;
  return true;
}

// 15.08 — Widget iPhone dell'area riservata (solo app iPhone con il guscio che ha il plugin «BeeweatWidget»).
// L'admin collegato riceve dal server una chiave privata per questo telefono; il guscio la tiene nello spazio
// condiviso con il widget. Il widget legge i dati con bw_widget_admin(chiave). All'uscita la chiave si spegne.
const widgetNative = (method, args = {}) => {
  const C = typeof window !== "undefined" ? window.Capacitor : null;
  if (!C || !C.isNativePlatform || !C.isNativePlatform() || !C.nativePromise) return Promise.reject(new Error("no-native"));
  return C.nativePromise("BeeweatWidget", method, args);
};
export async function syncAdminWidget(isAdmin) {
  let st; try { st = await widgetNative("status"); } catch (_) { return "unsupported"; }   // sito, Android o guscio senza widget
  if (!st || !st.device) return "unsupported";
  if (!isAdmin) {
    if (st.hasToken) { try { await supabase.rpc("bw_widget_token_revoke", { p_device: st.device }); } catch (_) {} await widgetNative("clear").catch(() => {}); }
    return "off";
  }
  if (st.hasToken) return "on";
  const { data, error } = await supabase.rpc("bw_widget_token_create", { p_device: st.device });
  if (error) throw error;
  await widgetNative("setToken", { token: data, url: SUPABASE_URL, key: SUPABASE_ANON_KEY });
  return "on";
}

export async function logout() {
  try { const t = localStorage.getItem("bw_devtok"); if (t) await removeDeviceToken(t); } catch (_) {}   // 14.99: chi esce non riceve più notifiche su questo telefono
  try { await syncAdminWidget(false); } catch (_) {}   // 15.08: il widget dell'area riservata si spegne su questo telefono
  // 15.06: si esce SOLO da questo dispositivo. Prima l'uscita valeva per tutti (iPhone, Android, sito):
  // bastava uscire da uno per ritrovarsi fuori anche sugli altri, con email e password da riscrivere.
  await supabase.auth.signOut({ scope: "local" });
}

// Utente corrente + suo profilo
export async function getCurrentProfile() {
  const { data: { user } } = await authUser();
  if (!user) return null;
  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (error) throw error;
  // 14.87: genere e motivo della sospensione non stanno più nel profilo pubblico: arrivano dalla funzione riservata
  try { const { data: pv, error: e2 } = await supabase.rpc("my_private"); if (!e2 && pv) { if (pv.gender != null) data.gender = pv.gender; if (pv.ban_reason != null) data.ban_reason = pv.ban_reason; } } catch (_) {}
  return data;
}

// ============================================================================
// FOTO (Storage)  — carica nel bucket "posts" e restituisce l'URL pubblico
// ============================================================================
export async function uploadPhoto(file) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const path = `${user.id}/${Date.now()}.jpg`;
  const { error } = await supabase.storage.from("posts").upload(path, file, {
    contentType: file.type || "image/jpeg",
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from("posts").getPublicUrl(path);
  return data.publicUrl;
}

// ============================================================================
// VIDEO (Storage) — 14.80: i 5 secondi di «cielo in movimento» nel bucket "videos", separato dalle foto
// ============================================================================
export const VIDEO_MAX_BYTES = 20 * 1024 * 1024;
export async function uploadVideo(blob) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  if (!blob || !blob.size) throw new Error("Video vuoto");
  if (blob.size > VIDEO_MAX_BYTES) throw new Error("Video troppo pesante (oltre 20 MB)");
  // iPhone a volte consegna il file senza tipo dichiarato: qui si assegna sempre, altrimenti lo storage lo rifiuta
  const type = (blob.type || "").split(";")[0] || "video/mp4";
  const ext = /webm/.test(type) ? "webm" : /quicktime/.test(type) ? "mov" : "mp4";
  const path = `${user.id}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("videos").upload(path, blob, { contentType: type, upsert: false, cacheControl: "31536000" });
  if (error) throw error;
  const { data } = supabase.storage.from("videos").getPublicUrl(path);
  return data.publicUrl;
}

// ============================================================================
// POST
// ============================================================================

// Crea un post: prima carica la foto (e il video, se c'è), poi salva il record
export async function createPost({ file, video, caption, condition, lat, lng, camDeg, camDir, city, aiClass, aiScore, temp, precision, createdAt }) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const image_url = await uploadPhoto(file);
  let video_url = null;
  if (video) {   // 14.80: il movimento è un arricchimento — se il video non sale, il cielo parte comunque come foto
    try { video_url = await uploadVideo(video); } catch (e) { console.warn("video:", e?.message || e); }
  }
  const row = {
    user_id: user.id, image_url, video_url, caption, condition, lat, lng, is_live: true,
    cam_deg: camDeg ?? null, cam_dir: camDir ?? null, city: city ?? null, ai_class: aiClass ?? null, ai_score: aiScore ?? null, temp: (temp === null || temp === undefined || temp === "") ? null : Number(temp),
    precision: precision ?? null,                       // "gps" | "city" (beeweat-privacy-posizione.sql)
  };
  if (createdAt) row.created_at = createdAt;            // 14.29: zaino → ora dello scatto, non della spedizione
  let { data, error } = await supabase.from("posts").insert(row).select().single();
  if (error && /video_url/i.test(error.message || "")) {   // 14.80: SQL del video non ancora lanciato: il cielo parte come foto
    delete row.video_url;
    ({ data, error } = await supabase.from("posts").insert(row).select().single());
  }
  if (error && /precision/i.test(error.message || "")) {   // colonna non ancora creata: si pubblica lo stesso, senza il dato
    delete row.precision;
    ({ data, error } = await supabase.from("posts").insert(row).select().single());
  }
  if (error && row.created_at && /created_at/i.test(error.message || "")) {   // se il server rifiuta la data: si pubblica con "adesso"
    delete row.created_at;
    ({ data, error } = await supabase.from("posts").insert(row).select().single());
  }
  if (error) throw error;
  return data;
}

// Feed per prossimità (usa la funzione SQL feed_nearby)
export async function getFeedNearby({ lat, lng, radiusKm = 10 }) {
  const { data, error } = await supabase.rpc("feed_nearby", {
    p_lat: lat, p_lng: lng, p_radius_km: radiusKm,
  });
  if (error) throw error;
  return data;
}

// I miei post
export async function getMyPosts() {
  const { data: { user } } = await authUser();
  if (!user) return [];
  const { data, error } = await supabase.from("posts")
    .select("*").eq("user_id", user.id).order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

// ============================================================================
// STELLE / LIKE  (metti o togli)
// ============================================================================
export async function toggleStar(postId) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  // 15.15: .throwOnError() fa arrivare l'errore a chi chiama: senza, una stella rifiutata sembrava salvata
  const { data: existing } = await supabase.from("stars")
    .select("post_id").eq("post_id", postId).eq("user_id", user.id).maybeSingle().throwOnError();
  if (existing) {
    await supabase.from("stars").delete().eq("post_id", postId).eq("user_id", user.id).throwOnError();
    return false; // rimosso
  } else {
    await supabase.from("stars").insert({ post_id: postId, user_id: user.id }).throwOnError();
    return true;  // aggiunto
  }
}

// ============================================================================
export async function getEventsNearby({ lat, lng, radiusKm = 10 }) {
  // Esempio: filtro lato client se non crei una funzione dedicata.
  const { data, error } = await supabase.from("events").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data; // (opzionale) filtra per distanza nel client, o crea una RPC come feed_nearby
}

// ============================================================================
// CHAT PUBBLICA DEL POST  (realtime)
// ============================================================================

// Carica gli ultimi messaggi della chat pubblica di un post
export async function getPostMessages(postId, limit = 50) {
  const { data, error } = await supabase.from("messages")
    .select("id, text, from_user_id, created_at")
    .eq("scope", "post").eq("post_id", postId)
    .order("created_at", { ascending: false }).limit(limit);   // 14.89: gli ULTIMI messaggi (prima prendeva i primi 50: oltre quella soglia i nuovi non comparivano)
  if (error) throw error;
  const rows = (data || []).reverse();
  // nomi dei mittenti risolti a parte (la join diretta è ambigua: mittente/destinatario)
  const ids = [...new Set(rows.map(r => r.from_user_id))];
  if (ids.length) {
    const { data: profs } = await supabase.from("profiles").select("id,name,avatar_url").in("id", ids);
    const pm = Object.fromEntries((profs || []).map(p => [p.id, p]));
    rows.forEach(r => { r.profiles = pm[r.from_user_id] || null; });
  }
  return rows;
}

// Invia un messaggio nella chat pubblica del post
export async function sendPostMessage(postId, text) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { data, error } = await supabase.from("messages").insert({
    scope: "post", post_id: postId, from_user_id: user.id, text,
  }).select().single();
  if (error) throw error;
  return data;
}

// Ascolta in tempo reale i nuovi messaggi del post. Restituisce una funzione per disiscriversi.
export async function subscribePostChat(postId, onNew) {
  await authRealtime();
  const channel = supabase
    .channel(`post:${postId}`)
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `post_id=eq.${postId}` },
      payload => onNew(payload.new))
    .subscribe();
  return () => supabase.removeChannel(channel);
}

// ============================================================================
// NOTIFICHE  (preferenze + token + posizione)
// ============================================================================
export async function saveNotifPrefs(prefs) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { error } = await supabase.from("notification_prefs")
    .upsert({ user_id: user.id, ...prefs });
  if (error) throw error;
  return true;
}

export async function updateMyLocation(lat, lng) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { error } = await supabase.from("user_location")
    .upsert({ user_id: user.id, lat, lng, updated_at: new Date().toISOString() });
  if (error) throw error;
  return true;
}

// ============================================================================
// ESEMPIO D'USO (commentato)
// ----------------------------------------------------------------------------
// import { loginEmail, createPost, getFeedNearby, subscribePostChat } from "./beeweat-supabase";
//
// await loginEmail({ email, password });
// const post = await createPost({ file, caption: "Bel sole!", condition: "☀️ Sereno", lat, lng });
// const feed = await getFeedNearby({ lat, lng, radiusKm: 10 });
// const unsubscribe = subscribePostChat(post.id, (msg) => console.log("nuovo:", msg));
// // ... quando chiudi la chat: unsubscribe();
// ============================================================================

// ============================================================================
// 14.66 — AREA RISERVATA (cruscotto web degli amministratori) e segnalazioni
// ============================================================================
// Segnalazione dal tasto «Segnala» (prima restava solo sul telefono)
export async function createReport(postId, reason, note) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { error } = await supabase.from("reports").insert({ post_id: postId, reporter_id: user.id, reason: reason || null, note: note || null });
  if (error && /reports_one_per_bee|duplicate key/i.test(error.message || "")) return;   // 14.81: già segnalato da questa ape: va bene così
  if (error) throw error;
}
export async function adminReports(status = "open", limit = 300) {
  let q = supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(limit);
  if (status && status !== "all") q = q.eq("status", status);
  const { data, error } = await q; if (error) throw error;
  const rows = data || [];
  const pids = [...new Set(rows.map(r => r.post_id).filter(Boolean))];
  const uids = [...new Set(rows.map(r => r.reporter_id).filter(Boolean))];
  const tids = [...new Set(rows.map(r => r.target_user_id).filter(Boolean))];   // 14.97: segnalazioni nate da un blocco («Ape bloccata»)
  const [{ data: posts }, { data: profs }] = await Promise.all([
    pids.length ? supabase.from("posts").select("id,user_id,image_url,thumb_url,caption,condition,city,created_at,archived_at").in("id", pids) : { data: [] },
    uids.length ? supabase.from("profiles").select("id,name,avatar_url").in("id", uids) : { data: [] },
  ]);
  const pm = Object.fromEntries((posts || []).map(p => [p.id, p])), um = Object.fromEntries((profs || []).map(p => [p.id, p]));
  const authors = [...new Set((posts || []).map(p => p.user_id))];
  const { data: aprofs } = authors.length ? await supabase.from("profiles").select("id,name,avatar_url,banned_until").in("id", authors) : { data: [] };
  const am = Object.fromEntries((aprofs || []).map(p => [p.id, p]));
  const { data: tprofs } = tids.length ? await supabase.from("profiles").select("id,name,avatar_url,banned_until").in("id", tids) : { data: [] };
  const tm = Object.fromEntries((tprofs || []).map(p => [p.id, p]));
  rows.forEach(r => { r.post = pm[r.post_id] || null; r.reporter = um[r.reporter_id] || null; r.author = r.post ? (am[r.post.user_id] || null) : (r.target_user_id ? (tm[r.target_user_id] || null) : null); });
  return rows;
}
export async function adminResolveReport(id, status, outcome) {
  const { data: { user } } = await authUser();
  const { error } = await supabase.from("reports").update({ status, outcome: outcome || null, handled_by: user?.id || null, handled_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}
// Api (con email, cieli, sospensione) — solo amministratori
export async function adminProfiles() {
  const { data, error } = await supabase.rpc("admin_list_profiles");
  if (error) throw error; return data || [];
}
export async function adminOverview() {
  const { data, error } = await supabase.rpc("admin_overview");
  if (error) throw error; return data || null;
}
// Cieli recenti (anche archiviati), con autore e numeri
export async function adminPosts(limit = 200) {
  const { data, error } = await supabase.from("posts").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return attachProfiles(await enrichCounts(data || []));
}
// 14.85: cieli nati senza verdetto (gate del server) — in attesa di una decisione dell'amministratore
export async function adminPendingPosts(limit = 100) {
  const { data, error } = await supabase.rpc("admin_pending_posts", { p_limit: limit });
  if (error) { if (rpcMissing(error)) return []; throw error; }
  return attachProfiles(await enrichCounts(data || []));
}
export async function adminSetArchived(postId, archived) {
  const { error } = await supabase.rpc("admin_set_archived", { p_post: String(postId), p_archived: !!archived });
  if (error) throw error;
}
// Assistenza: tutte le chat dirette tra api e amministratori
export async function adminSupportMessages() {
  let rows = null, rpcErr = null;
  try { const { data, error } = await supabase.rpc("admin_support_messages", { p_limit: 2000 }); if (error) throw error; rows = data || []; } catch (e) { rpcErr = e; }
  if (!rows) {   // 14.67: senza la funzione sul server (SQL non ancora lanciato) si leggono almeno le chat dell'admin collegato
    const { data: { user } } = await authUser();
    if (!user) throw rpcErr || new Error("Utente non autenticato");
    const { data, error } = await supabase.from("messages").select("*").eq("scope", "direct").or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`).order("created_at", { ascending: false }).limit(2000);
    if (error) throw rpcErr || error;
    rows = data || []; rows.__partial = String(rpcErr?.message || rpcErr || "funzione admin_support_messages assente");
  }
  const ids = [...new Set(rows.flatMap(m => [m.from_user_id, m.to_user_id]).filter(Boolean))];
  const { data: profs } = ids.length ? await supabase.from("profiles").select("id,name,avatar_url,city,is_admin").in("id", ids) : { data: [] };
  const pm = Object.fromEntries((profs || []).map(p => [p.id, p]));
  rows.forEach(m => { m.from = pm[m.from_user_id] || null; m.to = pm[m.to_user_id] || null; });
  return rows;
}
// Inviti ad amministratore
export async function adminInvite(toUser) {
  const { data: { user } } = await authUser();
  if (!user) throw new Error("Utente non autenticato");
  const { error } = await supabase.from("admin_invites").insert({ from_admin: user.id, to_user: toUser });
  if (error) throw error;
}
export async function adminInvites() {
  const { data, error } = await supabase.from("admin_invites").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) throw error; return data || [];
}
export async function adminRevokeInvite(id) {
  const { error } = await supabase.from("admin_invites").update({ status: "revoked", answered_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}
export async function adminSetAdmin(target, on) {
  const { error } = await supabase.rpc("admin_set_admin", { p_target: target, p_on: on });
  if (error) throw error;
}
// L'ape: c'è un invito in attesa per me?
export async function myAdminInvite() {
  const { data: { user } } = await authUser();
  if (!user) return null;
  const { data, error } = await supabase.from("admin_invites").select("*").eq("to_user", user.id).eq("status", "pending").order("created_at", { ascending: false }).limit(1);
  if (error) return null;
  const inv = (data || [])[0]; if (!inv) return null;
  try { const { data: p } = await supabase.from("profiles").select("name").eq("id", inv.from_admin).single(); inv.from_name = p?.name || "un amministratore"; } catch (_) { inv.from_name = "un amministratore"; }
  return inv;
}
export async function answerAdminInvite(id, accept) {
  const { data, error } = await supabase.rpc("answer_admin_invite", { p_id: id, p_accept: !!accept });
  if (error) throw error; return !!data;
}
// 14.67: statistiche per il cruscotto e genere (facoltativo) dell'ape
export async function adminStats(days = 30) {
  const { data, error } = await supabase.rpc("admin_stats", { p_days: days });
  if (error) throw error; return data || null;
}
export async function setMyGender(g) {
  const { error } = await supabase.rpc("set_my_gender", { p_g: g || null });
  if (error) throw error;
}
// 14.71: scheda personalizzata di un'ape (cruscotto)
export async function adminUserStats(userId, days = 30) {
  const { data, error } = await supabase.rpc("admin_user_stats", { p_user: userId, p_days: days });
  if (error) throw error; return data || null;
}
// 14.74: l'ape elimina da sola il proprio account (richiesto dagli store)
// 14.86: i file veri (foto, video, avatar) si cancellano dallo storage con la sua API: il database da solo toglie al più i riferimenti.
// Tutto ciò che sta nella cartella <id>/ dei bucket dell'app; a pagine di 100, finché la cartella è vuota. Restituisce quanti file ha tolto.
export const USER_BUCKETS = ["posts", "videos", "avatars"];
export async function purgeUserFiles(userId) {
  if (!userId) return 0;
  let removed = 0;
  for (const bucket of USER_BUCKETS) {
    for (let round = 0; round < 200; round++) {   // tetto di sicurezza: 20.000 file per bucket
      const { data, error } = await supabase.storage.from(bucket).list(userId, { limit: 100, offset: 0 });
      if (error || !data || !data.length) break;                         // bucket assente o cartella vuota
      const paths = data.filter(f => f && f.name && f.id !== null).map(f => `${userId}/${f.name}`);
      if (!paths.length) break;
      const { data: gone, error: e2 } = await supabase.storage.from(bucket).remove(paths);
      if (e2 || !gone || !gone.length) break;                            // regole che non lo consentono: ci si ferma, senza girare a vuoto
      removed += gone.length;
    }
  }
  return removed;
}
export async function deleteMyAccount() {
  const { data: { user } } = await authUser();
  if (user) { try { await purgeUserFiles(user.id); } catch (e) { console.warn("pulizia file:", e?.message || e); } }   // prima i file, finché l'ape è ancora collegata
  const { error } = await supabase.rpc("delete_my_account");
  if (error) throw error;
  try { await supabase.auth.signOut(); } catch (_) {}
  return true;
}
