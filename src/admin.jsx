// ============================================================================
// BEEWEAT — Area riservata: cruscotto web degli amministratori (14.66)
// Pagina a sé (admin.html) che usa la stessa sessione e lo stesso modulo Supabase dell'app.
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as sb from "./beeweat-supabase.js";

const NIGHT = "#0B1430", NIGHT2 = "#141F45", NIGHT3 = "#1C2852", HONEY = "#F5B82E", HONEY2 = "#FFD166", INK = "#2A1A00", ELEC = "#2457D6";
const TXT = "#FFFFFF", TXT2 = "#9DA7C4", LINE = "#26304F", RED = "#F0565B", GREEN = "#3BA776";
const CONDITIONS = ["☀️ Sereno", "⛅ Poco nuvoloso", "☁️ Molto nuvoloso", "🌧️ Pioggia", "⛈️ Temporale", "❄️ Neve", "🌫️ Nebbia", "🌬️ Ventoso", "🌈 Arcobaleno"];
const CSS = `
  *{box-sizing:border-box} html,body{margin:0;background:${NIGHT};color:${TXT};font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:14px}
  a{color:${HONEY2}} button{font-family:inherit} input,select,textarea{font-family:inherit;font-size:14px;color:${TXT};background:${NIGHT3};border:1px solid ${LINE};border-radius:10px;padding:8px 10px;outline:none}
  input:focus,select:focus,textarea:focus{border-color:${HONEY}}
  .btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:10px;border:1px solid ${LINE};background:${NIGHT3};color:${TXT};font-weight:600;font-size:13px;cursor:pointer;white-space:nowrap}
  .btn:hover{border-color:${HONEY}66} .btn:disabled{opacity:.5;cursor:default}
  .btn.p{background:${HONEY};color:${INK};border-color:${HONEY}} .btn.d{color:#FFB4B6;border-color:${RED}66} .btn.d:hover{background:${RED}22}
  .btn.s{height:28px;padding:0 9px;font-size:12px}
  table{width:100%;border-collapse:collapse} th{text-align:left;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:${TXT2};font-weight:600;padding:10px 10px;border-bottom:1px solid ${LINE};position:sticky;top:0;background:${NIGHT2};z-index:1}
  td{padding:10px;border-bottom:1px solid ${LINE};vertical-align:middle} tr:hover td{background:rgba(255,255,255,.025)}
  .card{background:${NIGHT2};border:1px solid ${LINE};border-radius:16px} .muted{color:${TXT2}} .tag{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:700;background:${NIGHT3};color:${TXT2}}
  .tag.h{background:${HONEY}22;color:${HONEY2}} .tag.r{background:${RED}22;color:#FFB4B6} .tag.g{background:${GREEN}22;color:#9BE7BF} .tag.b{background:${ELEC}33;color:#BFD3FF}
  .nav{display:flex;align-items:center;gap:10px;width:100%;padding:10px 14px;border:none;background:none;color:${TXT2};font-weight:600;font-size:14px;border-radius:12px;cursor:pointer;text-align:left}
  .nav.on{background:${NIGHT3};color:${TXT}} .nav:hover{color:${TXT}} .nav .n{margin-left:auto;background:${HONEY};color:${INK};border-radius:999px;font-size:11px;padding:1px 7px}
  .ava{width:34px;height:34px;border-radius:50%;background:${NIGHT3};display:inline-flex;align-items:center;justify-content:center;font-size:16px;overflow:hidden;flex-shrink:0} .ava img{width:100%;height:100%;object-fit:cover}
  .thumb{width:56px;height:70px;border-radius:8px;object-fit:cover;background:${NIGHT3};display:block}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
  .kpi{padding:16px 18px} .kpi b{display:block;font-size:30px;font-weight:300;letter-spacing:-1px;line-height:1} .kpi span{font-size:12px;color:${TXT2}}
  .modal{position:fixed;inset:0;background:rgba(5,10,30,.7);display:flex;align-items:center;justify-content:center;z-index:50;padding:20px}
  .modal .box{width:100%;max-width:520px;max-height:90vh;overflow:auto;background:${NIGHT2};border:1px solid ${LINE};border-radius:18px;padding:20px}
  .toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:${HONEY};color:${INK};font-weight:700;padding:10px 16px;border-radius:999px;z-index:60;box-shadow:0 10px 30px rgba(0,0,0,.4)}
  .msg{max-width:72%;padding:8px 12px;border-radius:14px;font-size:13.5px;line-height:1.4;white-space:pre-wrap} .msg.me{background:${HONEY};color:${INK};margin-left:auto;border-bottom-right-radius:4px} .msg.them{background:${NIGHT3};border-bottom-left-radius:4px}
  .kpi.pick{color:${TXT};font-family:inherit;text-align:left;cursor:pointer} .kpi.pick:hover,.kpi.pick[aria-pressed="true"]{border-color:${HONEY}}
  .btn:focus-visible,.nav:focus-visible,.pick:focus-visible{outline:2px solid ${HONEY2};outline-offset:2px}
  .check{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid ${LINE}} .check:last-child{border-bottom:none}
  .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px;align-items:start}
  .dot{position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:${GREEN};border:2px solid ${NIGHT2}}
  .desk{display:grid;grid-template-columns:320px minmax(0,1fr);gap:14px;height:calc(100vh - 170px);min-height:440px} .desk .list{overflow:auto} .desk .talk{display:flex;flex-direction:column;min-height:0} .desk .back{display:none}
  @media (max-width:820px){ .side{display:none!important} .top-nav,.top-bar{display:flex!important} main{padding:16px 14px!important}
    .desk{grid-template-columns:minmax(0,1fr)} .desk .talk{display:none} .desk.chosen .list{display:none} .desk.chosen .talk{display:flex} .desk .back{display:inline-flex} }
`;
const fmt = d => { try { return new Date(d).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch (_) { return String(d || ""); } };
const ago = d => { const m = Math.round((Date.now() - new Date(d).getTime()) / 60000); if (!isFinite(m)) return ""; if (m < 1) return "adesso"; if (m < 60) return m + " min"; const h = Math.round(m / 60); if (h < 48) return h + " h"; return Math.round(h / 24) + " g"; };
const Ava = ({ p, size }) => <span className="ava" style={size ? { width: size, height: size } : null}>{p?.avatar_url && /^https?:/.test(p.avatar_url) ? <img src={p.avatar_url} alt="" /> : (p?.avatar_url && p.avatar_url.length <= 4 ? p.avatar_url : <Icon n="bees" size={18} color={TXT2} />)}</span>;
// 14.68: icone a tratto, le stesse dell'app (NavIcon della 14.34)
const Icon = ({ n, size = 18, color = "currentColor", sw = 1.9 }) => {
  const p = { stroke: color, strokeWidth: sw, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  const paths = {
    home: <><rect x="3" y="4" width="18" height="5" rx="1.5" {...p} /><rect x="3" y="12" width="18" height="8" rx="1.5" {...p} /></>,
    bees: <><ellipse cx="12" cy="14" rx="4.5" ry="6" {...p} /><path d="M9 12h6M8.5 16h7M12 8V5M10 5l2-2 2 2" {...p} /><path d="M7.5 11c-4-2-5-6-2-6s4 3 2 6zM16.5 11c4-2 5-6 2-6s-4 3-2 6z" {...p} /></>,
    reels: <><rect x="2" y="7" width="20" height="14" rx="3" {...p} /><circle cx="12" cy="14" r="3.4" {...p} /><path d="M8 7V5a1 1 0 011-1h6a1 1 0 011 1v2" {...p} /></>,
    help: <><path d="M21 11.5a8 8 0 01-11.6 7.1L4 20l1.4-5.4A8 8 0 1121 11.5z" {...p} /></>,
    flags: <><line x1="5" y1="21" x2="5" y2="4" {...p} /><path d="M5 4.5h12l-2.3 3.5L17 11.5H5z" {...p} /></>,
    events: <><rect x="3" y="5" width="18" height="16" rx="3" {...p} /><path d="M3 10h18M8 3v4M16 3v4" {...p} /></>,
    online: <><path d="M5 12.5a10 10 0 0114 0M8 15.5a6 6 0 018 0" {...p} /><circle cx="12" cy="19" r="1.2" {...p} /><path d="M2 9.5a14.5 14.5 0 0120 0" {...p} /></>,
    talk: <><path d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5" {...p} /></>,
    system: <><path d="M3 12h4l2.5-7 5 14 2.5-7h4" {...p} /></>,
    mega: <><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" {...p} /><path d="M13.7 21a2 2 0 01-3.4 0" {...p} /></>,
    admins: <><path d="M3 18h18M3 18L2 8l5 4 5-7 5 7 5-4-1 10" {...p} /></>,
    out: <><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" {...p} /></>,
    star: <polygon points="12,2.5 15,9 22,9.7 16.8,14.5 18.3,21.5 12,17.8 5.7,21.5 7.2,14.5 2,9.7 9,9" {...p} />,
    starFill: <polygon points="12,2.5 15,9 22,9.7 16.8,14.5 18.3,21.5 12,17.8 5.7,21.5 7.2,14.5 2,9.7 9,9" fill={HONEY} stroke="none" />,
    eye: <><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" {...p} /><circle cx="12" cy="12" r="3.2" {...p} /></>,
    comment: <><path d="M21 11.5a8 8 0 01-11.6 7.1L4 20l1.4-5.4A8 8 0 1121 11.5z" {...p} /></>,
    trophy: <><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v3M8 20h8M9 17h6" {...p} /></>,
    search: <><circle cx="11" cy="11" r="7" {...p} /><line x1="16.5" y1="16.5" x2="21" y2="21" {...p} /></>,
    pin: <><path d="M12 21s7-6.3 7-11a7 7 0 10-14 0c0 4.7 7 11 7 11z" {...p} /><circle cx="12" cy="10" r="2.4" {...p} /></>,
    gear: <><circle cx="12" cy="12" r="3.2" {...p} /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" {...p} /></>,
    warn: <><path d="M12 3l10 18H2zM12 10v5M12 18v.5" {...p} /></>,
    check: <><polyline points="20 6 9 17 4 12" {...p} /></>,
    close: <><line x1="6" y1="6" x2="18" y2="18" {...p} /><line x1="18" y1="6" x2="6" y2="18" {...p} /></>,
    send: <><line x1="22" y1="2" x2="11" y2="13" {...p} /><polygon points="22,2 15,22 11,13 2,9" {...p} /></>,
    sun: <><circle cx="12" cy="12" r="4" {...p} /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" {...p} /></>,
    cloud: <><path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 18z" {...p} /></>,
    rain: <><path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3" {...p} /></>,
    storm: <><path d="M7 14h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 14zM13 14l-3 5h4l-3 4" {...p} /></>,
    snow: <><path d="M12 3v18M3 12h18M6 6l12 12M18 6L6 18" {...p} /></>,
    fog: <><path d="M4 9h16M3 13h18M5 17h14" {...p} /></>,
    wind: <><path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 18h8a2 2 0 1 1-2 2" {...p} /></>,
    sunset: <><path d="M4 17h16M7 17a5 5 0 0 1 10 0M12 4v3M5 8l2 2M19 8l-2 2M2 21h20" {...p} /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", flexShrink: 0 }}>{paths[n] || <circle cx="12" cy="12" r="3" {...p} />}</svg>;
};

// ── piccoli strumenti ─────────────────────────────────────────────────────────
function useToast() { const [t, setT] = useState(null); const show = m => { setT(m); setTimeout(() => setT(null), 2600); }; return [t, show]; }
function Confirm({ title, text, danger, label, onOk, onClose, children }) {
  return <div className="modal" onClick={onClose}><div className="box" onClick={e => e.stopPropagation()}>
    <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 6 }}>{title}</div>
    {text && <div className="muted" style={{ lineHeight: 1.5, marginBottom: 14 }}>{text}</div>}
    {children}
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
      <button className="btn" onClick={onClose}>Annulla</button>
      <button className={"btn " + (danger ? "d" : "p")} onClick={onOk}>{label || "Conferma"}</button>
    </div>
  </div></div>;
}
const Err = ({ e }) => e ? <div style={{ background: RED + "22", border: `1px solid ${RED}66`, color: "#FFB4B6", borderRadius: 12, padding: "10px 12px", margin: "10px 0", fontSize: 13 }}>{String(e?.message || e)}</div> : null;

// Torna all'app. Se il pannello è stato aperto dall'app chiude questa scheda e si ritrova l'app dov'era; altrimenti apre l'app qui.
const BackToApp = ({ className = "btn s", style }) => <a href="/" className={className} style={{ textDecoration: "none", ...style }} onClick={e => {
  let fromApp = false; try { fromApp = !!window.opener && !window.opener.closed && window.opener.location.origin === location.origin; } catch (_) { /* aperto da un altro sito */ }
  if (!fromApp) return;
  e.preventDefault(); window.close(); setTimeout(() => { location.href = "/"; }, 400);   // se il telefono non lascia chiudere la scheda, l'app si apre qui
}}>← Torna all'app</a>;

// Nomina un amministratore, dalla tabella Api e dalla scheda dell'ape.
//   «subito»   → ha il ruolo appena si conferma   ·   «proposta» → lo diventa solo se accetta nell'app
// act(azione, messaggio) è quella della pagina: esegue, mostra il messaggio e ricarica i dati.
function Promote({ p, act, onClose }) {
  const [how, setHow] = useState("now");
  const promote = async () => {
    const open = (await sb.adminInvites()).filter(i => i.to_user === p.id && i.status === "pending");
    if (how === "ask") {
      if (open.length) throw new Error("questa ape ha già una proposta in attesa");
      await sb.adminInvite(p.id);
    } else {
      await sb.adminSetAdmin(p.id, true);
      if (!(await sb.getAdmins()).some(a => a.id === p.id)) throw new Error("il server non ha assegnato il ruolo: prova con la proposta");
      for (const i of open) await sb.adminRevokeInvite(i.id).catch(() => {});   // la vecchia proposta non serve più
    }
    onClose();
  };
  return <Confirm title={`Rendi ${p.name} amministratore`} label={how === "now" ? "Nomina" : "Invia la proposta"} onClose={onClose}
    text="Potrà fare tutto quello che fai tu: vedere le email delle api, bannarle o eliminarle, togliere cieli e nominare altri amministratori. Scegli solo persone di fiducia."
    onOk={() => act(promote, how === "now" ? `${p.name} è amministratore: vedrà «Area riservata» nel Profilo riaprendo l'app` : "Proposta inviata")}>
    <label className="muted" style={{ fontSize: 12 }}>Quando<select value={how} onChange={e => setHow(e.target.value)} style={{ width: "100%", marginTop: 4 }}><option value="now">Subito</option><option value="ask">Solo se accetta la proposta nell'app</option></select></label>
  </Confirm>;
}

// ── accesso ───────────────────────────────────────────────────────────────────
function Login({ onIn }) {
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  const go = async e => { e.preventDefault(); setBusy(true); setErr(null); try { await sb.loginEmail({ email, password: pw }); onIn(); } catch (x) { setErr(x); } finally { setBusy(false); } };
  return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
    <form onSubmit={go} className="card" style={{ width: "100%", maxWidth: 380, padding: 26 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}><Hex /><div><div style={{ fontWeight: 700, fontSize: 18 }}>Beeweat · Area riservata</div><div className="muted" style={{ fontSize: 12 }}>Solo amministratori dell'alveare</div></div></div>
      <label style={{ display: "block", fontSize: 12, color: TXT2, marginBottom: 6 }}>Email</label>
      <input type="email" required value={email} onChange={e => setEmail(e.target.value)} style={{ width: "100%", marginBottom: 12 }} autoComplete="username" />
      <label style={{ display: "block", fontSize: 12, color: TXT2, marginBottom: 6 }}>Password</label>
      <input type="password" required value={pw} onChange={e => setPw(e.target.value)} style={{ width: "100%" }} autoComplete="current-password" />
      <Err e={err} />
      <button className="btn p" disabled={busy} style={{ width: "100%", justifyContent: "center", marginTop: 16, height: 42 }}>{busy ? "Entro…" : "Entra"}</button>
      <div style={{ textAlign: "center", marginTop: 14 }}><BackToApp /></div>
    </form>
  </div>;
}
const Hex = () => <svg width="40" height="40" viewBox="0 0 64 64"><polygon points="32,6 55,19 55,45 32,58 9,45 9,19" fill={HONEY} /><polygon points="32,12 50,22 50,42 32,52 14,42 14,22" fill="none" stroke={INK} strokeWidth="1.5" opacity=".5" /></svg>;


// ── grafici (SVG, senza librerie) ─────────────────────────────────────────────
const C1 = HONEY, C2 = ELEC, C3 = "#7FB3FF", C4 = "#9BE7BF", C5 = "#FFB4B6", C6 = "#C9A7FF", PAL = [C1, C2, C4, C5, C6, C3, "#F2A65A", "#59B6F0", "#A0AEC0", "#E88A7A", "#B8E4FA", "#6B7FA8"];
const Card = ({ title, sub, children, style }) => <div className="card" style={{ padding: 16, minWidth: 0, ...style }}><div style={{ fontWeight: 700 }}>{title}</div>{sub && <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>{sub}</div>}{children}</div>;
const Empty = () => <div className="muted" style={{ padding: "26px 0", textAlign: "center", fontSize: 13 }}>Ancora niente in questo periodo.</div>;
function Bars({ data, x, y, h = 150, color = C1, fmt = v => v, labelEvery = 1, tip }) {   // barre verticali
  if (!data || !data.length) return <Empty />;
  const W = 600, pad = 22, bw = (W - pad * 2) / data.length, max = Math.max(1, ...data.map(d => +y(d) || 0));
  return <svg viewBox={`0 0 ${W} ${h + 34}`} style={{ width: "100%", display: "block" }}>
    {[0.5, 1].map(k => <line key={k} x1={pad} x2={W - pad} y1={h - h * k + 8} y2={h - h * k + 8} stroke={LINE} strokeDasharray="3 4" />)}
    {data.map((d, i) => { const v = +y(d) || 0, bh = v / max * h; return <g key={i}>
      <rect x={pad + i * bw + bw * 0.15} y={h + 8 - bh} width={bw * 0.7} height={Math.max(bh, v ? 2 : 0)} rx={3} fill={typeof color === "function" ? color(d, i) : color}><title>{tip ? tip(d) : `${x(d)}: ${fmt(v)}`}</title></rect>
      {v > 0 && bw > 22 && <text x={pad + i * bw + bw / 2} y={h + 4 - bh} textAnchor="middle" fontSize="10" fill={TXT2}>{fmt(v)}</text>}
      {i % labelEvery === 0 && <text x={pad + i * bw + bw / 2} y={h + 24} textAnchor="middle" fontSize={bw < 18 ? 9 : 10.5} fill={TXT2}>{x(d)}</text>}
    </g>; })}
  </svg>;
}
function HBars({ data, x, y, fmt = v => v, max: mx }) {   // barre orizzontali con etichetta
  if (!data || !data.length) return <Empty />;
  const max = mx || Math.max(1, ...data.map(d => +y(d) || 0));
  return <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{data.map((d, i) => { const v = +y(d) || 0; return <div key={i} style={{ display: "grid", gridTemplateColumns: "140px 1fr 48px", alignItems: "center", gap: 8, fontSize: 12.5 }}>
    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={x(d)}>{x(d)}</span>
    <span style={{ height: 10, background: NIGHT3, borderRadius: 5, overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${v / max * 100}%`, background: PAL[i % PAL.length], borderRadius: 5 }} /></span>
    <span className="muted" style={{ textAlign: "right" }}>{fmt(v)}</span></div>; })}</div>;
}
function Donut({ data, x, y, size = 150 }) {
  const tot = (data || []).reduce((s, d) => s + (+y(d) || 0), 0);
  if (!tot) return <Empty />;
  let a = -Math.PI / 2; const r = size / 2 - 4, cx = size / 2, cy = size / 2, ri = r * 0.62;
  const arcs = data.map((d, i) => { const v = (+y(d) || 0) / tot, a2 = a + v * Math.PI * 2; const p = (ang, rr) => [cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)]; const [x1, y1] = p(a, r), [x2, y2] = p(a2, r), [x3, y3] = p(a2, ri), [x4, y4] = p(a, ri); const lg = v > 0.5 ? 1 : 0;
    const path = v >= 0.9999 ? null : `M${x1} ${y1}A${r} ${r} 0 ${lg} 1 ${x2} ${y2}L${x3} ${y3}A${ri} ${ri} 0 ${lg} 0 ${x4} ${y4}Z`; a = a2; return { d, v, path, i }; });
  return <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
    <svg width={size} height={size} style={{ flexShrink: 0 }}>{arcs.map(k => k.path ? <path key={k.i} d={k.path} fill={PAL[k.i % PAL.length]}><title>{`${x(k.d)}: ${Math.round(k.v * 100)}%`}</title></path> : <circle key={k.i} cx={cx} cy={cy} r={(r + ri) / 2} fill="none" stroke={PAL[k.i % PAL.length]} strokeWidth={r - ri} />)}<text x={cx} y={cy + 5} textAnchor="middle" fontSize="16" fontWeight="700" fill={TXT}>{tot}</text></svg>
    <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5, minWidth: 0 }}>{arcs.map(k => <div key={k.i} style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: PAL[k.i % PAL.length], flexShrink: 0 }} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x(k.d)}</span><span className="muted" style={{ marginLeft: "auto", paddingLeft: 8 }}>{Math.round(k.v * 100)}%</span></div>)}</div>
  </div>;
}
function Lines({ series, h = 150 }) {   // più linee sulla stessa asse delle date: series = [{ name, color, data: [{d, n}] }]
  const all = [...new Set(series.flatMap(s => (s.data || []).map(p => p.d)))].sort();
  if (!all.length) return <Empty />;
  const W = 600, pad = 24, max = Math.max(1, ...series.flatMap(s => (s.data || []).map(p => +p.n || 0)));
  const X = i => pad + (all.length === 1 ? (W - pad * 2) / 2 : i * (W - pad * 2) / (all.length - 1)), Y = v => h + 8 - v / max * h;
  const lab = d => { const t = new Date(d + "T12:00:00"); return `${t.getDate()}/${t.getMonth() + 1}`; };
  const every = Math.max(1, Math.ceil(all.length / 8));
  return <div><svg viewBox={`0 0 ${W} ${h + 34}`} style={{ width: "100%", display: "block" }}>
    {[0.5, 1].map(k => <line key={k} x1={pad} x2={W - pad} y1={Y(max * k)} y2={Y(max * k)} stroke={LINE} strokeDasharray="3 4" />)}
    {series.map((s, si) => { const m = Object.fromEntries((s.data || []).map(p => [p.d, +p.n || 0])); const pts = all.map((d, i) => [X(i), Y(m[d] || 0)]); return <g key={si}><path d={pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join("")} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" />{pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="2.6" fill={s.color}><title>{`${lab(all[i])} · ${s.name}: ${m[all[i]] || 0}`}</title></circle>)}</g>; })}
    {all.map((d, i) => i % every === 0 && <text key={d} x={X(i)} y={h + 24} textAnchor="middle" fontSize="10" fill={TXT2}>{lab(d)}</text>)}
    <text x={pad} y={12} fontSize="10" fill={TXT2}>{max}</text>
  </svg><div style={{ display: "flex", gap: 14, fontSize: 12, marginTop: 4 }}>{series.map(s => <span key={s.name} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 14, height: 3, background: s.color, borderRadius: 2 }} />{s.name}</span>)}</div></div>;
}
// stima del genere dal nome (solo quando l'ape non l'ha indicato): nomi italiani in -a femminili, in -o/-e/-i maschili, con le eccezioni più comuni
const MALE_A = new Set(["andrea", "luca", "nicola", "mattia", "elia", "tobia", "luka", "mustafa", "joshua", "ezra", "isaia", "zaccaria", "geremia", "battista", "gianluca", "gianandrea", "pierluca", "giosuè"]);
const FEMALE_X = new Set(["irene", "rachele", "matilde", "alice", "beatrice", "adele", "denise", "agnese", "cloe", "noemi", "naomi", "salome", "ines", "dolores", "mercedes", "nives", "carmen", "ester", "ruth", "miriam", "karen", "ingrid", "astrid", "sharon", "jennifer", "nicole", "michelle", "giuditta", "marilyn", "dorothy", "liz", "beth", "rose", "jasmine", "celine", "lourdes", "soledad", "solange", "yasmin", "elisabeth", "elizabeth", "margareth", "margaret", "edith", "judith", "heather", "ruth"]);
const guessGender = name => { const n = String(name || "").trim().toLowerCase().split(/[\s._-]+/)[0].normalize("NFD").replace(/[̀-ͯ]/g, ""); if (!n || n.length < 2) return "?"; if (FEMALE_X.has(n)) return "f"; if (MALE_A.has(n)) return "m"; if (/a$/.test(n)) return "f"; if (/[oeiy]$/.test(n) || /[bcdfghjklmnpqrstvwxz]$/.test(n)) return "m"; return "?"; };
const DOW = ["", "lun", "mar", "mer", "gio", "ven", "sab", "dom"];
const SKY_ICON = { "☀️": "sun", "⛅": "cloud", "☁️": "cloud", "🌧️": "rain", "⛈️": "storm", "❄️": "snow", "🌫️": "fog", "🌬️": "wind", "🌈": "sunset", "🌦️": "rain", "🌨️": "snow" };
const Sky = ({ c, size = 15 }) => { const e = (c || "").split(" ")[0]; const n = SKY_ICON[e]; const l = (c || "").replace(/^[^ ]+ /, ""); return <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{n ? <Icon n={n} size={size} color={ELEC === "#2457D6" ? "#7FB3FF" : TXT} /> : null}{l || c || "—"}</span>; };
const GL = { f: "Donne", m: "Uomini", x: "Altro", "?": "Non indicato" };

function Stats({ days, setDays, profiles }) {
  const [st, setSt] = useState(null), [err, setErr] = useState(null);
  useEffect(() => { setSt(null); sb.adminStats(days).then(setSt).catch(setErr); }, [days]);
  const hours = useMemo(() => Array.from({ length: 24 }, (_, h) => ({ h, n: (st?.per_ora || []).find(x => x.h === h)?.n || 0 })), [st]);
  const dow = useMemo(() => [1, 2, 3, 4, 5, 6, 7].map(d => ({ d, n: (st?.per_dow || []).find(x => x.d === d)?.n || 0 })), [st]);
  const genere = useMemo(() => {   // dichiarato dalle api; per chi non l'ha indicato, stima dal nome
    const decl = { f: 0, m: 0, x: 0 }, est = { f: 0, m: 0, "?": 0 };
    (profiles || []).forEach(p => { const g = p.gender; if (g === "f" || g === "m" || g === "x") decl[g]++; else est[guessGender(p.name)]++; });
    return { decl, est, nDecl: decl.f + decl.m + decl.x, nEst: est.f + est.m + est["?"] };
  }, [profiles]);
  const bestHour = hours.reduce((a, b) => b.n > a.n ? b : a, hours[0]);
  const bestDow = dow.reduce((a, b) => b.n > a.n ? b : a, dow[0]);
  const totPosts = (st?.per_giorno || []).reduce((s, x) => s + x.n, 0);
  const ai = st?.ai || {}, descr = st?.descrizione || {};
  const perc = (a, b) => b ? Math.round(a / b * 100) + "%" : "—";
  return <>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "22px 0 10px", flexWrap: "wrap", gap: 10 }}>
      <div><div style={{ fontSize: 18, fontWeight: 700 }}>Cosa fa l'alveare</div><div className="muted" style={{ fontSize: 12.5 }}>Abitudini, orari, soggetti preferiti, eventi, genere: i numeri per capire chi usa Beeweat e come.</div></div>
      <div style={{ display: "flex", gap: 6 }}>{[[7, "7 giorni"], [30, "30 giorni"], [90, "3 mesi"], [365, "1 anno"]].map(([d, l]) => <button key={d} className={"btn s" + (days === d ? " p" : "")} onClick={() => setDays(d)}>{l}</button>)}</div>
    </div>
    <Err e={err} />
    {!st && !err && <div className="muted" style={{ padding: 20 }}>Calcolo…</div>}
    {st && <>
      <div className="grid" style={{ marginBottom: 14 }}>
        <div className="card kpi"><b>{totPosts}</b><span>cieli nel periodo</span></div>
        <div className="card kpi"><b>{st.attive_7 ?? "—"}</b><span>api attive negli ultimi 7 giorni{st.api ? ` (${perc(st.attive_7, st.api)})` : ""}</span></div>
        <div className="card kpi"><b>{st.attive_30 ?? "—"}</b><span>api attive negli ultimi 30 giorni{st.api ? ` (${perc(st.attive_30, st.api)})` : ""}</span></div>
        <div className="card kpi"><b>{bestHour.n ? `${bestHour.h}:00` : "—"}</b><span>l'ora in cui si fotografa di più</span></div>
        <div className="card kpi"><b>{bestDow.n ? DOW[bestDow.d] : "—"}</b><span>il giorno della settimana più attivo</span></div>
        <div className="card kpi"><b>{perc(descr.con, (descr.con || 0) + (descr.senza || 0))}</b><span>cieli con una descrizione scritta</span></div>
        <div className="card kpi"><b>{perc(ai.uguali, (ai.uguali || 0) + (ai.diversi || 0))}</b><span>condizione scelta uguale a quella vista dall'AI</span></div>
        <div className="card kpi"><b>{totPosts && (days <= 7 ? st.attive_7 : st.attive_30) ? (totPosts / Math.max(1, days <= 7 ? st.attive_7 : st.attive_30)).toFixed(1) : "—"}</b><span>cieli per ape attiva (media nel periodo)</span></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 14 }}>
        <Card title="Cieli e api attive, giorno per giorno" sub="Quanti cieli vengono pubblicati e quante api diverse li pubblicano."><Lines series={[{ name: "cieli", color: C1, data: st.per_giorno || [] }, { name: "api attive", color: C2, data: (st.per_giorno || []).map(x => ({ d: x.d, n: x.api })) }]} /></Card>
        <Card title="A che ora si fotografa il cielo" sub="Cieli per ora del giorno (ora italiana)."><Bars data={hours} x={d => d.h} y={d => d.n} color={d => d.h >= 6 && d.h < 20 ? C1 : C2} labelEvery={2} /></Card>
        <Card title="Cosa preferiscono fotografare" sub="La condizione scelta dalle api al momento dello scatto."><Donut data={(st.per_condizione || []).slice(0, 9)} x={d => (d.c || "").replace(/^[^ ]+ /, "")} y={d => d.n} /></Card>
        <Card title="I giorni della settimana" sub="Cieli pubblicati per giorno della settimana."><Bars data={dow} x={d => DOW[d.d]} y={d => d.n} color={d => d.d >= 6 ? C2 : C1} /></Card>
        <Card title="Donne e uomini" sub={genere.nDecl ? `${genere.nDecl} api lo hanno indicato nel profilo; per le altre ${genere.nEst} è una stima dal nome.` : "Nessuna ape lo ha ancora indicato nel profilo: è una stima dal nome, da prendere con le pinze."}>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            {genere.nDecl > 0 && <div><div className="muted" style={{ fontSize: 11.5, marginBottom: 6 }}>DICHIARATO</div><Donut size={120} data={["f", "m", "x"].map(g => ({ g, n: genere.decl[g] }))} x={d => GL[d.g]} y={d => d.n} /></div>}
            <div><div className="muted" style={{ fontSize: 11.5, marginBottom: 6 }}>STIMA DAL NOME</div><Donut size={120} data={["f", "m", "?"].map(g => ({ g, n: genere.est[g] }))} x={d => GL[d.g]} y={d => d.n} /></div>
          </div>
        </Card>
        <Card title="Dove si fotografa" sub="Le città con più cieli (e quante api diverse)."><HBars data={st.per_citta || []} x={d => d.c} y={d => d.n} fmt={v => v} /></Card>
        <Card title="Che eventi vanno per la maggiore" sub="Eventi pubblicati per categoria."><div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}><div style={{ flex: "1 1 220px" }}><HBars data={st.eventi_cat || []} x={d => (d.c || "").replace(/^[^ ]+ /, "")} y={d => d.n} /></div><div style={{ flex: "0 0 auto" }}><Donut size={110} data={st.eventi_kind || []} x={d => d.k === "social" ? "Social" : "Meteo"} y={d => d.n} /></div></div></Card>
        <Card title="Nuove iscrizioni per settimana" sub="Ultime 16 settimane."><Bars data={st.iscrizioni_sett || []} x={d => { const t = new Date(d.w + "T12:00:00"); return `${t.getDate()}/${t.getMonth() + 1}`; }} y={d => d.n} color={C4} /></Card>
        <Card title="Stelle e commenti, giorno per giorno" sub="Quanto l'alveare reagisce ai cieli."><Lines series={[{ name: "stelle", color: C1, data: st.stelle_giorno || [] }, { name: "commenti", color: C3, data: st.commenti_giorno || [] }]} /></Card>
        <Card title="Le api più attive" sub="Chi pubblica di più nel periodo, e quante stelle ha ricevuto."><div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{(st.top_api || []).map((p, i) => <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}><span className="muted" style={{ width: 18, textAlign: "right" }}>{i + 1}</span><span style={{ fontWeight: 600, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "pointer" }} onClick={() => location.hash = "bee/" + p.id} title="Apri la scheda">{p.name}<span className="muted" style={{ fontWeight: 400 }}> · {p.city || ""}</span></span><span className="tag h">{p.n} cieli</span><span className="tag" style={{ gap: 4 }}>{p.s} <Icon n="starFill" size={12} /></span></div>)}{!(st.top_api || []).length && <Empty />}</div></Card>
        <Card title="Temperature fotografate" sub="Quanti cieli per fascia di temperatura (°C)."><Bars data={st.temperature || []} x={d => `${d.t}–${d.t + 4}`} y={d => d.n} color={C3} /></Card>
        <Card title="Segnalazioni per motivo" sub="Cosa infastidisce le api."><HBars data={st.segnalazioni || []} x={d => d.c} y={d => d.n} /></Card>
      </div>
    </>}
  </>;
}


// ── Scheda dell'ape: le stesse statistiche della Panoramica, per una sola ape ─────────────────
function BeeCard({ id, me, toast, go, openChat, hive }) {
  const [p, setP] = useState(null), [st, setSt] = useState(null), [err, setErr] = useState(null), [days, setDays] = useState(30), [big, setBig] = useState(null);
  const [edit, setEdit] = useState(null), [ban, setBan] = useState(null), [promo, setPromo] = useState(false);
  const loadP = () => sb.adminProfiles().then(rows => setP(rows.find(x => x.id === id) || null)).catch(setErr);
  useEffect(() => { loadP(); }, [id]);
  useEffect(() => { setSt(null); sb.adminUserStats(id, days).then(setSt).catch(setErr); }, [id, days]);
  const act = async (fn, msg) => { try { await fn(); toast(msg); loadP(); } catch (e) { alert("Errore: " + (e?.message || e)); } };
  const hours = useMemo(() => Array.from({ length: 24 }, (_, h) => ({ h, n: (st?.per_ora || []).find(x => x.h === h)?.n || 0 })), [st]);
  const dow = useMemo(() => [1, 2, 3, 4, 5, 6, 7].map(d => ({ d, n: (st?.per_dow || []).find(x => x.d === d)?.n || 0 })), [st]);
  const bestHour = hours.reduce((a, b) => b.n > a.n ? b : a, hours[0]), bestDow = dow.reduce((a, b) => b.n > a.n ? b : a, dow[0]);
  const perc = (a, b) => b ? Math.round(a / b * 100) + "%" : "—";
  const banned = p?.banned_until && new Date(p.banned_until) > new Date();
  const ai = st?.ai || {}, descr = st?.descrizione || {};
  const device = (hive.sys?.dispositivi || []).find(d => d.user_id === id), here = hive.online?.[id];   // 15.16: telefono, versione e presenza
  const segnRic = (st?.segnalazioni_ricevute || []).reduce((a, x) => a + x.n, 0);
  return <>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}><button className="btn s" onClick={() => go("bees")}>← Api</button><span className="muted" style={{ fontSize: 12 }}>Scheda dell'ape</span></div>
    <Err e={err} />
    {!p ? <div className="muted">Carico…</div> : <>
      <div className="card" style={{ padding: 18, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <Ava p={p} size={64} />
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 22, fontWeight: 700, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>{p.name}{p.is_admin && <span className="tag h">admin</span>}{banned && <span className="tag r">{banText(p.banned_until)}</span>}{p.id === me.id && <span className="muted" style={{ fontSize: 13 }}>(tu)</span>}</div>
          <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>{p.city || "—"} · {p.email || "—"} · iscritta il {p.created_at ? fmt(p.created_at).slice(0, 8) : "—"}{p.gender ? ` · ${{ f: "donna", m: "uomo", x: "altro" }[p.gender] || ""}` : ""}</div>
          {banned && p.ban_reason && <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>Motivo: {p.ban_reason}</div>}
          <div style={{ fontSize: 13, marginTop: 6, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>{here && <span className="tag g">online da {ago(here)}</span>}{device && <span className="muted">{here ? "" : `vista ${ago(device.last_seen)} fa · `}{device.platform} · versione {device.app_version}{isOld(device.app_version, hive.latest) ? " (vecchia)" : ""} · notifiche {device.push ? "attive" : "spente"}</span>}{device?.ultimo_errore && <span className="tag r">{device.ultimo_errore}</span>}</div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button className="btn s" onClick={() => openChat(p)}>Scrivi</button>
          <button className="btn s" onClick={() => setEdit({ ...p })}>Correggi</button>
          {banned ? <button className="btn s" onClick={() => act(() => sb.banUser(p.id, null, null), "Ape riabilitata: può rientrare subito")}>Riabilita</button> : p.id !== me.id && <button className="btn s" onClick={() => setBan({ days: 7, reason: "" })}>Sospendi o banna</button>}
          {!p.is_admin && !banned && <button className="btn s" onClick={() => setPromo(true)}>Rendi amministratore</button>}
          {p.is_admin && p.id !== me.id && <button className="btn s" onClick={() => { if (confirm(`Togliere il ruolo di amministratore a ${p.name}?`)) act(() => sb.adminSetAdmin(p.id, false), "Ruolo tolto"); }}>Togli admin</button>}
        </div>
        {promo && <Promote p={p} act={act} onClose={() => setPromo(false)} />}
      </div>
      <div className="grid" style={{ marginTop: 14 }}>
        <div className="card kpi"><b>{st?.cieli_tot ?? "—"}</b><span>cieli in tutto{st?.primo ? ` · dal ${fmt(st.primo).slice(0, 8)}` : ""}</span></div>
        <div className="card kpi"><b>{st?.stelle_tot ?? "—"}</b><span>stelle ricevute</span></div>
        <div className="card kpi"><b>{st?.occhi_tot ?? "—"}</b><span>occhi sui suoi cieli</span></div>
        <div className="card kpi"><b>{st?.commenti_tot ?? "—"}</b><span>commenti ricevuti</span></div>
        <div className="card kpi"><b>{st?.follower ?? "—"} / {st?.seguiti ?? "—"}</b><span>follower / seguiti</span></div>
        <div className="card kpi"><b>{st?.premi ?? "—"}</b><span>foto premiate</span></div>
        <div className="card kpi"><b>{st?.eventi_tot ?? "—"}</b><span>eventi pubblicati</span></div>
        <div className="card kpi" style={segnRic ? { borderColor: RED + "66" } : null}><b>{segnRic}</b><span>segnalazioni ricevute</span></div>
        <div className="card kpi"><b>{st?.messaggi_inviati ?? "—"}</b><span>messaggi scritti</span></div>
        <div className="card kpi"><b>{st?.ultimo ? ago(st.ultimo) + " fa" : "—"}</b><span>ultimo cielo</span></div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "22px 0 10px", flexWrap: "wrap", gap: 10 }}>
        <div><div style={{ fontSize: 18, fontWeight: 700 }}>Cosa fa {p.name}</div><div className="muted" style={{ fontSize: 12.5 }}>Le abitudini di questa ape nel periodo scelto.</div></div>
        <div style={{ display: "flex", gap: 6 }}>{[[7, "7 giorni"], [30, "30 giorni"], [90, "3 mesi"], [365, "1 anno"]].map(([d, l]) => <button key={d} className={"btn s" + (days === d ? " p" : "")} onClick={() => setDays(d)}>{l}</button>)}</div>
      </div>
      {!st ? <div className="muted" style={{ padding: 20 }}>Calcolo…</div> : <>
        <div className="grid" style={{ marginBottom: 14 }}>
          <div className="card kpi"><b>{st.cieli_periodo ?? 0}</b><span>cieli nel periodo</span></div>
          <div className="card kpi"><b>{st.giorni_attivi ?? 0}</b><span>giorni in cui ha pubblicato</span></div>
          <div className="card kpi"><b>{bestHour.n ? `${bestHour.h}:00` : "—"}</b><span>l'ora in cui fotografa di più</span></div>
          <div className="card kpi"><b>{bestDow.n ? DOW[bestDow.d] : "—"}</b><span>il suo giorno più attivo</span></div>
          <div className="card kpi"><b>{perc(descr.con, (descr.con || 0) + (descr.senza || 0))}</b><span>cieli con descrizione</span></div>
          <div className="card kpi"><b>{perc(ai.uguali, (ai.uguali || 0) + (ai.diversi || 0))}</b><span>condizione uguale a quella vista dall'AI</span></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 14 }}>
          <Card title="Cieli, giorno per giorno"><Lines series={[{ name: "cieli", color: C1, data: st.per_giorno || [] }]} /></Card>
          <Card title="A che ora fotografa"><Bars data={hours} x={d => d.h} y={d => d.n} color={d => d.h >= 6 && d.h < 20 ? C1 : C2} labelEvery={2} /></Card>
          <Card title="Cosa preferisce fotografare"><Donut data={(st.per_condizione || []).slice(0, 9)} x={d => (d.c || "").replace(/^[^ ]+ /, "")} y={d => d.n} /></Card>
          <Card title="I suoi giorni della settimana"><Bars data={dow} x={d => DOW[d.d]} y={d => d.n} color={d => d.d >= 6 ? C2 : C1} /></Card>
          <Card title="Dove fotografa"><HBars data={st.per_citta || []} x={d => d.c} y={d => d.n} /></Card>
          <Card title="Stelle e commenti ricevuti, giorno per giorno"><Lines series={[{ name: "stelle", color: C1, data: st.stelle_giorno || [] }, { name: "commenti", color: C3, data: st.commenti_giorno || [] }]} /></Card>
          <Card title="Gli eventi che pubblica" sub="Per categoria, con la quota meteo/social."><div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}><div style={{ flex: "1 1 220px" }}><HBars data={st.eventi_cat || []} x={d => (d.c || "").replace(/^[^ ]+ /, "")} y={d => d.n} /></div><div style={{ flex: "0 0 auto" }}><Donut size={110} data={st.eventi_kind || []} x={d => d.k === "social" ? "Social" : "Meteo"} y={d => d.n} /></div></div></Card>
          <Card title="Temperature fotografate"><Bars data={st.temperature || []} x={d => `${d.t}–${d.t + 4}`} y={d => d.n} color={C3} /></Card>
          <Card title="Segnalazioni ricevute" sub="Sui suoi cieli, per motivo (tutto il tempo)."><HBars data={st.segnalazioni_ricevute || []} x={d => d.c} y={d => d.n} /></Card>
          <Card title="Segnalazioni fatte" sub="Quelle che ha inviato lei (tutto il tempo)."><HBars data={st.segnalazioni_fatte || []} x={d => d.c} y={d => d.n} /></Card>
          <Card title="Gli ultimi cieli" sub="Clic per vedere grande." style={{ gridColumn: "1 / -1" }}>
            {(st.recenti || []).length ? <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>{st.recenti.map(r => <div key={r.id} style={{ flex: "0 0 auto", width: 110 }}><img src={r.img} alt="" onClick={() => setBig(r)} style={{ width: 110, height: 138, objectFit: "cover", borderRadius: 10, cursor: "zoom-in", background: NIGHT3, display: "block" }} /><div style={{ fontSize: 11.5, marginTop: 4 }}><Sky c={r.cond} size={12} /></div><div className="muted" style={{ fontSize: 11 }}>{r.city || ""} · {ago(r.at)} fa</div></div>)}</div> : <Empty />}
          </Card>
        </div>
      </>}
    </>}
    {big && <div className="modal" onClick={() => setBig(null)}><img src={big.img} alt="" style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 16 }} /></div>}
    {edit && <Confirm title="Correggi l'ape" label="Salva" onClose={() => setEdit(null)} onOk={() => act(async () => { await sb.adminUpdateProfile(edit.id, { name: edit.name.trim(), city: edit.city || "" }); setEdit(null); }, "Profilo corretto")}>
      <label className="muted" style={{ fontSize: 12 }}>Nome</label><input value={edit.name || ""} onChange={e => setEdit({ ...edit, name: e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }} />
      <label className="muted" style={{ fontSize: 12 }}>Città</label><input value={edit.city || ""} onChange={e => setEdit({ ...edit, city: e.target.value })} style={{ width: "100%", marginTop: 4 }} />
    </Confirm>}
    {ban && <Confirm title={`Sospendi o banna ${p?.name}`} text="L'ape non potrà pubblicare né scrivere fino alla data indicata, o finché non la riabiliti se scegli il ban. I suoi cieli e messaggi restano." label={ban.days ? "Sospendi" : "Banna"} danger onClose={() => setBan(null)} onOk={() => act(async () => { await sb.banUser(p.id, banEnd(ban.days), ban.reason || null); setBan(null); }, ban.days ? "Ape sospesa" : "Ape bannata")}>
      <label className="muted" style={{ fontSize: 12 }}>Durata</label><select value={ban.days} onChange={e => setBan({ ...ban, days: +e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }}>{[1, 3, 7, 30, 90, 365].map(d => <option key={d} value={d}>{d} {d === 1 ? "giorno" : "giorni"}</option>)}<option value={0}>ban: fino a quando la riabiliti</option></select>
      <label className="muted" style={{ fontSize: 12 }}>Motivo (facoltativo)</label><input value={ban.reason} onChange={e => setBan({ ...ban, reason: e.target.value })} style={{ width: "100%", marginTop: 4 }} />
    </Confirm>}
  </>;
}

// ── Panoramica ────────────────────────────────────────────────────────────────
function Overview({ me, go, hive }) {
  const [o, setO] = useState(null), [err, setErr] = useState(null), [rep, setRep] = useState([]), [inv, setInv] = useState([]);
  const [days, setDays] = useState(30), [profiles, setProfiles] = useState([]);
  useEffect(() => { sb.adminOverview().then(setO).catch(setErr); sb.adminReports("open", 8).then(setRep).catch(() => {}); sb.adminInvites().then(x => setInv(x.filter(i => i.status === "pending"))).catch(() => {}); sb.adminProfiles().then(setProfiles).catch(() => {}); }, []);
  const K = ({ v, l, onClick }) => <div className="card kpi" onClick={onClick} style={onClick ? { cursor: "pointer" } : null}><b>{v ?? "—"}</b><span>{l}</span></div>;
  return <>
    <H title="Panoramica" sub={`Ciao ${me?.name || ""}, ecco l'alveare oggi.`} />
    <Err e={err} />
    <div className="grid">
      <K v={hive.online ? Object.keys(hive.online).length : "…"} l="api online adesso" onClick={() => go("online")} /><K v={hive.sys?.da_rispondere} l="api che aspettano una risposta" onClick={() => go("help")} />
      <K v={hive.sys?.errori?.length} l="tipi di errore da guardare" onClick={() => go("system")} /><K v={hive.sys?.da_approvare} l="iscrizioni da approvare" onClick={() => go("bees")} /><K v={o?.messaggi_24h ?? hive.sys?.messaggi_24h} l="messaggi nelle ultime 24 ore" />
      <K v={o?.api} l="api registrate" onClick={() => go("bees")} /><K v={o?.api_7g} l="nuove negli ultimi 7 giorni" />
      <K v={o?.cieli} l="cieli pubblicati" onClick={() => go("reels")} /><K v={o?.cieli_24h} l="cieli nelle ultime 24 ore" />
      <K v={o?.segnalazioni_aperte} l="segnalazioni aperte" onClick={() => go("flags")} /><K v={o?.sospese} l="api sospese" />
      <K v={o?.eventi_30g} l="eventi negli ultimi 30 giorni" onClick={() => go("events")} /><K v={o?.admin} l="amministratori" onClick={() => go("admins")} />
    </div>
    <div className="two" style={{ marginTop: 18 }}>
      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>Ultime segnalazioni</div>
        {rep.length === 0 ? <div className="muted">Nessuna segnalazione aperta.</div> : rep.map(r => <div key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 0", borderTop: `1px solid ${LINE}` }}>
          {r.post?.thumb_url || r.post?.image_url ? <img className="thumb" style={{ width: 36, height: 45 }} src={r.post.thumb_url || r.post.image_url} alt="" /> : <span className="thumb" style={{ width: 36, height: 45 }} />}
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13 }}><b>{r.reason || "Segnalazione"}</b> · cielo di {r.author?.name || "—"}</div><div className="muted" style={{ fontSize: 12 }}>da {r.reporter?.name || "—"} · {ago(r.created_at)} fa</div></div>
          <button className="btn s" onClick={() => go("flags")}>Apri</button>
        </div>)}
      </div>
      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>Inviti ad amministratore in attesa</div>
        {inv.length === 0 ? <div className="muted">Nessun invito in attesa.</div> : inv.map(i => <div key={i.id} className="muted" style={{ padding: "6px 0", borderTop: `1px solid ${LINE}`, fontSize: 13 }}>invito del {fmt(i.created_at)} · in attesa della risposta dell'ape</div>)}
        <div className="muted" style={{ fontSize: 12, marginTop: 10, lineHeight: 1.5 }}>Un'ape diventa amministratore solo con il consenso di entrambi: tu la proponi da «Api», lei accetta nell'app.</div>
      </div>
    </div>
    <Stats days={days} setDays={setDays} profiles={profiles} />
  </>;
}
const H = ({ title, sub, right }) => <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, marginBottom: 16, flexWrap: "wrap" }}><div><div style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-.02em" }}>{title}</div>{sub && <div className="muted" style={{ marginTop: 2 }}>{sub}</div>}</div>{right}</div>;

// ── Api ───────────────────────────────────────────────────────────────────────
function Bees({ me, toast, openChat, go, hive }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [q, setQ] = useState(""), [filter, setFilter] = useState("all");
  const [edit, setEdit] = useState(null), [ban, setBan] = useState(null), [del, setDel] = useState(null), [promo, setPromo] = useState(null);
  const [invites, setInvites] = useState([]);
  const [waiting, setWaiting] = useState([]), [approve, setApprove] = useState(null);   // 15.16: iscritte che non hanno confermato l'email
  const load = () => { sb.callServer("bw_admin_unconfirmed").then(setWaiting).catch(e => { if (!e.missing) setErr(e); }); sb.adminProfiles().then(setRows).catch(setErr); sb.adminInvites().then(setInvites).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const pending = useMemo(() => new Set(invites.filter(i => i.status === "pending").map(i => i.to_user)), [invites]);
  const list = useMemo(() => (rows || []).filter(p => {
    const s = (p.name + " " + (p.city || "") + " " + (p.email || "")).toLowerCase(); if (q && !s.includes(q.toLowerCase())) return false;
    if (filter === "banned") return p.banned_until && new Date(p.banned_until) > new Date();
    if (filter === "admin") return p.is_admin; if (filter === "new") return p.created_at && Date.now() - new Date(p.created_at) < 7 * 86400000; return true;
  }), [rows, q, filter]);
  const act = async (fn, msg) => { try { await fn(); toast(msg); load(); } catch (e) { alert("Errore: " + (e?.message || e)); } };
  return <>
    <H title="Api" sub={rows ? `${rows.length} api nell'alveare` : "Carico…"} right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <input placeholder="Cerca nome, città, email…" value={q} onChange={e => setQ(e.target.value)} style={{ width: 240 }} />
      <select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Tutte</option><option value="new">Nuove (7 giorni)</option><option value="banned">Sospese</option><option value="admin">Amministratori</option></select>
    </div>} />
    <Err e={err} />
    {hive.missing && <NeedsSql what="Per vedere e approvare le api ferme alla conferma dell'email manca ancora un pezzo." />}
    {waiting.length > 0 && <div className="card" style={{ padding: 16, marginBottom: 14, borderColor: HONEY + "88" }}>
      <div style={{ fontWeight: 700 }}>{waiting.length === 1 ? "Un'ape è ferma" : `${waiting.length} api sono ferme`} alla conferma dell'email</div>
      <div className="muted" style={{ fontSize: 13, margin: "2px 0 8px" }}>Si sono iscritte ma non possono entrare. Controlla che l'indirizzo sia scritto bene, poi rimanda l'email o approvale tu.</div>
      <div style={{ maxHeight: 290, overflow: "auto" }}>{waiting.map(p => <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: `1px solid ${LINE}`, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 220px", minWidth: 0 }}><b style={{ fontWeight: 600 }}>{p.name || "Senza nome"}</b> <span className="muted">{p.city || ""}</span><div style={{ fontSize: 13, overflowWrap: "anywhere" }}>{p.email}</div></div>
        <span className="muted" style={{ fontSize: 12.5 }}>iscritta il {fmt(p.created_at)}{p.sent_at ? ` · ultima email ${ago(p.sent_at)} fa` : " · email mai partita"}</span>
        <button className="btn s p" onClick={() => setApprove(p)}>Approva</button>
        <button className="btn s" onClick={() => act(async () => { const { error } = await sb.supabase.auth.resend({ type: "signup", email: p.email }); if (error) throw error; }, "Email rimandata a " + p.email)}>Rimanda l'email</button>
        <button className="btn s d" onClick={() => setDel({ ...p, name: p.name || p.email })}>Elimina</button>
      </div>)}</div>
    </div>}
    {approve && <Confirm title={`Approva ${approve.name || "l'ape"}`} text={`Entrerà subito con ${approve.email} e la password scelta all'iscrizione, senza confermare l'email. Fallo solo se sai che l'indirizzo è davvero suo: se è sbagliato, non potrà recuperare la password.`} label="Approva" onClose={() => setApprove(null)} onOk={() => act(async () => { const done = await sb.callServer("bw_admin_approve_bee", { p_user: approve.id }); setApprove(null); hive.reload(); if (!done) throw new Error("questa ape risulta già confermata"); }, "Ape approvata: ora può entrare")} />}
    <div className="card" style={{ overflow: "auto", maxHeight: "calc(100vh - 170px)" }}><table>
      <thead><tr><th>Ape</th><th>Email</th><th>Città</th><th>Cieli</th><th>Ultimo cielo</th><th>Iscritta</th><th>Stato</th><th></th></tr></thead>
      <tbody>{list.map(p => { const banned = p.banned_until && new Date(p.banned_until) > new Date(); return <tr key={p.id}>
        <td><div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => go("bee/" + p.id)} title="Apri la scheda"><Ava p={p} /><div><div style={{ fontWeight: 600 }}>{p.name}{p.id === me.id && <span className="muted"> (tu)</span>}</div><div className="muted" style={{ fontSize: 11 }}>scheda →</div></div></div></td>
        <td className="muted" style={{ fontSize: 12.5 }}>{p.email || "—"}</td><td>{p.city || "—"}</td><td>{p.posts_count}</td>
        <td className="muted">{p.last_post_at ? ago(p.last_post_at) + " fa" : "—"}</td><td className="muted">{p.created_at ? fmt(p.created_at).slice(0, 8) : "—"}</td>
        <td>{p.is_admin && <span className="tag h">admin</span>} {banned && <span className="tag r" title={p.ban_reason || ""}>{banText(p.banned_until)}</span>} {pending.has(p.id) && <span className="tag b">invito inviato</span>} {waiting.some(w => w.id === p.id) && <span className="tag h">email da confermare</span>}</td>
        <td style={{ whiteSpace: "nowrap" }}>
          <button className="btn s p" onClick={() => go("bee/" + p.id)}>Scheda</button>{" "}
          <button className="btn s" onClick={() => openChat(p)}>Scrivi</button>{" "}
          <button className="btn s" onClick={() => setEdit({ ...p })}>Correggi</button>{" "}
          {banned ? <button className="btn s" onClick={() => act(() => sb.banUser(p.id, null, null), "Ape riabilitata: può rientrare subito")}>Riabilita</button> : p.id !== me.id && <button className="btn s" onClick={() => setBan({ p, days: 7, reason: "" })}>Sospendi o banna</button>}{" "}
          {!p.is_admin && !banned && !waiting.some(w => w.id === p.id) && <button className="btn s" onClick={() => setPromo(p)}>Rendi amministratore</button>}
          {p.is_admin && p.id !== me.id && <button className="btn s" onClick={() => { if (confirm(`Togliere il ruolo di amministratore a ${p.name}?`)) act(() => sb.adminSetAdmin(p.id, false), "Ruolo tolto"); }}>Togli admin</button>}{" "}
          {p.id !== me.id && <button className="btn s d" onClick={() => setDel(p)}>Elimina</button>}
        </td>
      </tr>; })}</tbody>
    </table>{rows && list.length === 0 && <div className="muted" style={{ padding: 20 }}>Nessuna ape corrisponde.</div>}</div>
    {edit && <Confirm title="Correggi l'ape" label="Salva" onClose={() => setEdit(null)} onOk={() => act(async () => { await sb.adminUpdateProfile(edit.id, { name: edit.name.trim(), city: edit.city || "" }); setEdit(null); }, "Profilo corretto")}>
      <label className="muted" style={{ fontSize: 12 }}>Nome</label><input value={edit.name || ""} onChange={e => setEdit({ ...edit, name: e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }} />
      <label className="muted" style={{ fontSize: 12 }}>Città</label><input value={edit.city || ""} onChange={e => setEdit({ ...edit, city: e.target.value })} style={{ width: "100%", marginTop: 4 }} />
    </Confirm>}
    {ban && <Confirm title={`Sospendi o banna ${ban.p.name}`} text="L'ape non potrà pubblicare né scrivere fino alla data indicata, o finché non la riabiliti se scegli il ban. Vede il motivo nell'app. I suoi cieli e messaggi restano." label={ban.days ? "Sospendi" : "Banna"} danger onClose={() => setBan(null)}
      onOk={() => act(async () => { await sb.banUser(ban.p.id, banEnd(ban.days), ban.reason || null); setBan(null); }, ban.days ? "Ape sospesa" : "Ape bannata")}>
      <label className="muted" style={{ fontSize: 12 }}>Durata</label><select value={ban.days} onChange={e => setBan({ ...ban, days: +e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }}>{[1, 3, 7, 30, 90, 365].map(d => <option key={d} value={d}>{d} {d === 1 ? "giorno" : "giorni"}</option>)}<option value={0}>ban: fino a quando la riabiliti</option></select>
      <label className="muted" style={{ fontSize: 12 }}>Motivo (facoltativo)</label><input value={ban.reason} onChange={e => setBan({ ...ban, reason: e.target.value })} style={{ width: "100%", marginTop: 4 }} placeholder="Es. foto non meteo ripetute" />
    </Confirm>}
    {del && <Confirm title={`Elimina ${del.name}`} text="Elimina l'account, i cieli, i messaggi e tutto il resto. Non si torna indietro." label="Elimina definitivamente" danger onClose={() => setDel(null)} onOk={() => act(async () => { await sb.adminDeleteUser(del.id); setDel(null); }, "Ape eliminata")} />}
    {promo && <Promote p={promo} act={act} onClose={() => setPromo(null)} />}
    {invites.some(i => i.status === "pending") && <div className="card" style={{ padding: 14, marginTop: 14 }}><div style={{ fontWeight: 700, marginBottom: 6 }}>Inviti in attesa</div>{invites.filter(i => i.status === "pending").map(i => { const p = (rows || []).find(x => x.id === i.to_user); return <div key={i.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderTop: `1px solid ${LINE}` }}><span>{p?.name || i.to_user}</span><span className="muted" style={{ fontSize: 12 }}>· {fmt(i.created_at)}</span><button className="btn s" style={{ marginLeft: "auto" }} onClick={() => act(() => sb.adminRevokeInvite(i.id), "Invito ritirato")}>Ritira</button></div>; })}</div>}
  </>;
}

// ── Cieli (reel) ──────────────────────────────────────────────────────────────
function Reels({ toast, openChat }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [q, setQ] = useState(""), [edit, setEdit] = useState(null), [del, setDel] = useState(null), [award, setAward] = useState(null), [big, setBig] = useState(null);
  const [pending, setPending] = useState(false);   // 14.85: vista «in attesa di verifica» (cieli nati senza verdetto, archiviati dal gate del server)
  const [limit, setLimit] = useState(300);   // 15.16: «Mostra i più vecchi» ne aggiunge 300 alla volta (1000 è il tetto di una lettura)
  const load = () => (pending ? sb.adminPendingPosts(300) : sb.adminPosts(limit)).then(r => { setRows(r); setErr(null); }).catch(setErr);
  useEffect(() => { setRows(null); load(); }, [pending]);
  useEffect(() => { if (limit > 300) load(); }, [limit]);
  const list = useMemo(() => (rows || []).filter(p => !q || ((p.profiles?.name || "") + " " + (p.city || "") + " " + (p.caption || "") + " " + (p.condition || "")).toLowerCase().includes(q.toLowerCase())), [rows, q]);
  const act = async (fn, msg) => { try { await fn(); toast(msg); load(); } catch (e) { alert("Errore: " + (e?.message || e)); } };
  return <>
    <H title="Cieli" sub={rows ? (pending ? `${rows.length} cieli in attesa di verifica (nati senza verdetto degli occhi AI)` : `Ultimi ${rows.length} cieli pubblicati (anche archiviati)`) : "Carico…"} right={<div style={{ display: "flex", gap: 8, alignItems: "center" }}><button className={"btn s" + (pending ? "" : " p")} onClick={() => setPending(false)}>Tutti</button><button className={"btn s" + (pending ? " p" : "")} onClick={() => setPending(true)}>In attesa di verifica</button><input placeholder="Cerca ape, città, testo…" value={q} onChange={e => setQ(e.target.value)} style={{ width: 220 }} /></div>} />
    <Err e={err} />
    <div className="card" style={{ overflow: "auto", maxHeight: "calc(100vh - 170px)" }}><table>
      <thead><tr><th></th><th>Ape</th><th>Cielo</th><th>Dove</th><th>Quando</th><th><Icon n="star" size={14} /></th><th><Icon n="eye" size={14} /></th><th><Icon n="comment" size={14} /></th><th>AI</th><th></th></tr></thead>
      <tbody>{list.map(p => <tr key={p.id}>
        <td><img className="thumb" src={p.thumb_url || p.image_url} alt="" onClick={() => setBig(p)} style={{ cursor: "zoom-in" }} /></td>
        <td><div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => location.hash = "bee/" + p.user_id} title="Apri la scheda dell'ape"><Ava p={p.profiles} size={28} /><span style={{ fontWeight: 600 }}>{p.profiles?.name || "—"}</span></div></td>
        <td><div><Sky c={p.condition} />{p.temp != null && <span className="muted"> · {Math.round(p.temp)}°</span>}</div>{p.caption && <div className="muted" style={{ fontSize: 12.5, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.caption}</div>}</td>
        <td>{p.city || "—"}{p.precision === "city" && <span className="muted"> ≈</span>}</td>
        <td className="muted" style={{ whiteSpace: "nowrap" }}>{fmt(p.created_at)}{p.archived_at && <div><span className="tag">archiviato</span></div>}</td>
        <td>{p.stars_count || 0}</td><td>{p.views_count || 0}</td><td>{p.comments_count || 0}</td>
        <td className="muted" style={{ fontSize: 12 }}>{p.ai_class ? <><Sky c={p.ai_class} size={13} />{p.ai_score != null ? ` · ${Math.round(p.ai_score * 100)}%` : ""}</> : "—"}</td>
        <td style={{ whiteSpace: "nowrap" }}>
          <button className="btn s" onClick={() => setEdit({ id: p.id, caption: p.caption || "", condition: p.condition || CONDITIONS[0], city: p.city || "", img: p.image_url })}>Correggi</button>{" "}
          <button className="btn s" onClick={() => setAward({ id: p.id, message: "" })}>Premia</button>{" "}
          <button className="btn s" onClick={() => openChat({ id: p.user_id, name: p.profiles?.name, avatar_url: p.profiles?.avatar_url })}>Scrivi</button>{" "}
          {sb.adminSetArchived && (p.archived_at ? <button className="btn s" title="Torna visibile nel feed e nel radar" onClick={() => act(() => sb.adminSetArchived(p.id, false), "Cielo riattivato")}>Riattiva</button> : <button className="btn s" title="Esce da feed e radar, resta nello storico dell'ape" onClick={() => act(() => sb.adminSetArchived(p.id, true), "Cielo archiviato")}>Archivia</button>)}{" "}
          <button className="btn s d" onClick={() => setDel(p)}>Elimina</button>
        </td>
      </tr>)}</tbody>
    </table>{rows && list.length === 0 && <div className="muted" style={{ padding: 20 }}>{q ? "Nessun cielo corrisponde tra quelli caricati." : "Nessun cielo qui."}</div>}{!pending && rows?.length >= limit && limit < 1000 && <div style={{ padding: 14, textAlign: "center" }}><button className="btn" onClick={() => setLimit(Math.min(1000, limit + 300))}>Mostra i più vecchi</button></div>}</div>
    {big && <div className="modal" onClick={() => setBig(null)}><img src={big.image_url} alt="" style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 16 }} /></div>}
    {edit && <Confirm title="Correggi il cielo" label="Salva" onClose={() => setEdit(null)} onOk={() => act(async () => { await sb.updatePost(edit.id, { caption: edit.caption, condition: edit.condition, city: edit.city }); setEdit(null); }, "Cielo corretto")}>
      <label className="muted" style={{ fontSize: 12 }}>Posto (città)</label><input value={edit.city} onChange={e => setEdit({ ...edit, city: e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }} placeholder="Es. Piano di Sorrento" />
      <label className="muted" style={{ fontSize: 12 }}>Condizione</label><select value={edit.condition} onChange={e => setEdit({ ...edit, condition: e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }}>{CONDITIONS.map(c => <option key={c}>{c}</option>)}</select>
      <label className="muted" style={{ fontSize: 12 }}>Descrizione</label><textarea rows={3} value={edit.caption} onChange={e => setEdit({ ...edit, caption: e.target.value })} style={{ width: "100%", marginTop: 4 }} />
    </Confirm>}
    {award && <Confirm title="Foto premiata" text="Il cielo sale in cima al feed con la coccarda e il tuo messaggio." label="Premia" onClose={() => setAward(null)} onOk={() => act(async () => { await sb.createAward(award.id, award.message || null); setAward(null); }, "Cielo premiato")}>
      <input value={award.message} onChange={e => setAward({ ...award, message: e.target.value })} placeholder="Messaggio (facoltativo), es. «Che luce!»" style={{ width: "100%" }} />
    </Confirm>}
    {del && <Confirm title="Elimina il cielo" text={`Il cielo di ${del.profiles?.name || "—"} sparisce da feed, radar e profilo, con la foto.`} label="Elimina" danger onClose={() => setDel(null)} onOk={() => act(async () => { await sb.deletePost({ id: del.id, image_url: del.image_url, video_url: del.video_url || null }); setDel(null); }, "Cielo eliminato")} />}
  </>;
}

// ── Assistenza (chat con le api) ──────────────────────────────────────────────
const QUICK = [   // risposte pronte: si aggiungono al testo, da completare prima dell'invio
  ["Aggiornare", "Ciao! C'è una versione nuova di Beeweat: chiudi del tutto l'app e riaprila, poi dimmi se il problema c'è ancora. 🐝"],
  ["Notifiche", "Ciao! Per le notifiche apri Profilo → Notifiche e attivale su questo dispositivo. Se risultano bloccate, riattivale dalle impostazioni del telefono."],
  ["Foto rifiutata", "Ciao! La foto è stata fermata dal controllo automatico: inquadra il cielo, senza persone in primo piano né schermi, e riprova. Se succede ancora, scrivimi a che ora hai scattato."],
  ["Altre notizie", "Ciao! Per aiutarti mi serve sapere: che cosa stavi facendo, che messaggio è comparso e se succede sempre."],
];
// 15.20: manutenzione a distanza di un'ape. Serve il suo permesso, che vale un'ora: lo dà lei scrivendo dal Centro assistenza,
// oppure glielo si chiede da qui. I comandi partono solo mentre ha l'app aperta; il server li rifiuta a permesso scaduto o interrotto.
//   esempio: il rapporto dice «Cieli nello zaino: 3» → «Rispedisci i cieli» → esito «erano 3, ne restano 0»
const REPAIRS = [["rapporto", "Rileggi i dati"], ["aggiorna", "Aggiorna l'app"], ["memoria", "Svuota la memoria"], ["notifiche", "Registra le notifiche"], ["zaino", "Rispedisci i cieli"]];
function Maintenance({ bee, toast }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  const load = () => sb.callServer("bw_admin_checkups", { p_user: bee.id }).then(r => { setRows(r || []); setErr(null); }).catch(setErr);
  const last = rows?.[0], open = rows?.find(r => r.attivo), waiting = last?.stato === "chiesto", shown = open || rows?.find(r => r.rapporto);
  useEffect(() => { load(); const iv = setInterval(load, open ? 5000 : 20000); return () => clearInterval(iv); }, [bee.id, !!open]);   // più spesso durante la manutenzione
  const act = async (action, yes, no) => {
    setBusy(true);
    try { toast(await sb.callServer("bw_admin_maintenance", { p_user: bee.id, p_action: action }) ? yes : no); await load(); }
    catch (e) { alert("Errore: " + (e?.message || e)); } finally { setBusy(false); }
  };
  if (err?.missing) return <NeedsSql what="La manutenzione a distanza non è ancora attiva." file="beeweat-15.20-controllo.sql" />;
  const alarm = v => /^negat|non risponde|^non disponibili/.test(v);   // le voci che di solito spiegano il problema
  const time = d => new Date(d).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  const text = !rows ? "Manutenzione: carico…" : open ? `Manutenzione autorizzata fino alle ${time(open.fine)}. I comandi partono mentre l'ape tiene aperta l'app.`
    : waiting ? `Permesso chiesto da ${last.chiesto_da} il ${fmt(last.chiesto_il)}: l'ape lo vede quando apre l'app. Scade dopo 7 giorni.`
    : !last ? "Manutenzione: per intervenire serve il permesso dell'ape." : last.stato === "inviato" ? `Permesso finito il ${fmt(last.fine)}.`
    : last.stato === "rifiutato" ? `L'ape ha detto di no il ${fmt(last.risposto_il)}.` : last.stato === "scaduto" ? "L'ultima richiesta è scaduta senza risposta." : "L'ultima richiesta è stata ritirata.";
  return <div style={{ padding: "10px 16px", borderBottom: `1px solid ${LINE}`, fontSize: 12.5, maxHeight: "45vh", overflowY: "auto", flexShrink: 0 }}>
    <Err e={err} />
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ flex: "1 1 220px", color: open ? HONEY2 : undefined }} className={open ? "" : "muted"}>{text}</span>
      {rows && !open && <button className="btn s" disabled={busy} onClick={() => waiting ? act("ritira", "Richiesta ritirata", "L'ape ha già risposto") : act("chiedi", "Richiesta inviata", "C'è già una richiesta in attesa")}>{waiting ? "Ritira la richiesta" : "Chiedi il permesso"}</button>}
    </div>
    {open && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>{REPAIRS.map(([k, label]) => { const queued = open.comandi.some(c => c.comando === k && !c.fatto_il);
      return <button key={k} className="btn s" disabled={busy || queued} onClick={() => act(k, "Comando inviato", "Comando non partito: permesso finito o comando già in attesa")}>{queued ? label + "…" : label}</button>; })}</div>}
    {shown && <details key={shown.id} open={!!open} style={{ marginTop: 8 }}><summary style={{ cursor: "pointer" }}>Rapporto del {fmt(shown.rapporto_il)}{shown.dall_ape ? " · autorizzato dall'ape con la sua richiesta" : " · chiesto da " + shown.chiesto_da}</summary>
      {shown.comandi.map(c => <div key={c.comando + c.chiesto_il} style={{ marginTop: 5 }}><span className="muted">{time(c.chiesto_il)} · {c.da} · </span>{REPAIRS.find(([k]) => k === c.comando)[1]}: <b>{c.fatto_il ? c.esito : shown.attivo ? "in attesa dell'app…" : "non eseguito"}</b></div>)}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: "4px 16px", marginTop: 6 }}>{sb.CHECKUP_ITEMS.filter(([k]) => shown.rapporto[k] != null).map(([k, label]) => <div key={k} style={{ overflowWrap: "anywhere" }}><span className="muted">{label}: </span><b style={{ color: alarm(shown.rapporto[k]) ? HONEY2 : TXT }}>{shown.rapporto[k]}</b></div>)}</div>
    </details>}
  </div>;
}
function Support({ me, toast, initial, onConsumed, hive, go }) {
  const [msgs, setMsgs] = useState(null), [err, setErr] = useState(null), [sel, setSel] = useState(null), [text, setText] = useState(""), [profiles, setProfiles] = useState([]);
  const [filter, setFilter] = useState("todo"), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const [partial, setPartial] = useState(null);
  const load = () => sb.adminSupportMessages().then(r => { setMsgs(r); setPartial(r.__partial || null); setErr(null); }).catch(setErr);
  useEffect(() => {   // all'apertura, ogni 20 secondi, e subito quando un'ape mi scrive
    load(); sb.getProfiles().then(setProfiles).catch(() => {});
    const iv = setInterval(load, 20000); let off = null, closed = false;
    sb.subscribeDirect(me.id, load).then(u => { if (closed) u(); else off = u; }).catch(() => {});
    return () => { closed = true; clearInterval(iv); if (off) off(); };
  }, []);
  useEffect(() => { if (initial) { setSel({ id: initial.id, name: initial.name, avatar_url: initial.avatar_url }); onConsumed && onConsumed(); } }, [initial]);
  const states = hive.sys?.assistenza || {};
  // un filo per ogni ape (non amministratore): tutti i suoi messaggi con qualunque admin.
  // state: «todo» = ha scritto lei per ultima · «open» = abbiamo risposto · «done» = segnata risolta (e non ha più scritto)
  const threads = useMemo(() => {
    const m = new Map();
    (msgs || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at)).forEach(x => { const other = x.from?.is_admin ? x.to : x.from; const oid = x.from?.is_admin ? x.to_user_id : x.from_user_id; if (!oid) return; if (other?.is_admin && x.from?.is_admin) return;
      const t = m.get(oid) || { id: oid, p: other, msgs: [], last: null, waiting: 0 }; t.msgs.push(x); t.last = x; t.waiting = x.from?.is_admin ? 0 : t.waiting + 1; m.set(oid, t); });
    return [...m.values()].map(t => { const s = states[t.id], solved = s?.status === "risolta" && new Date(s.updated_at) >= new Date(t.last.created_at); return { ...t, state: solved ? "done" : t.waiting ? "todo" : "open" }; })
      .sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
  }, [msgs, states]);
  const cur = sel ? threads.find(t => t.id === sel.id) : null;
  const curMsgs = cur?.msgs || [];
  const device = (hive.sys?.dispositivi || []).find(d => d.user_id === sel?.id);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [curMsgs.length, sel?.id]);
  useEffect(() => { setText(""); setNote(states[sel?.id]?.note || ""); }, [sel?.id]);
  useEffect(() => { if (sel && curMsgs.length && me.read_receipts !== false) sb.markDirectRead(sel.id).catch(() => {}); }, [sel?.id, curMsgs.length]);   // ✓✓ dalla parte dell'ape
  const send = async () => { if (!sel || !text.trim() || busy) return; setBusy(true); try { await sb.sendDirectMessage(sel.id, text.trim()); setText(""); toast("Risposta inviata"); load(); hive.reload(); } catch (e) { alert("Messaggio non inviato: " + (e?.message || e)); } finally { setBusy(false); } };
  const save = async (status, newNote, msg) => { try { await sb.callServer("bw_admin_set_support", { p_user: sel.id, p_status: status, p_note: newNote }); toast(msg); hive.reload(); } catch (e) { alert("Errore: " + (e?.message || e)); } };
  const LABEL = { todo: ["h", "da rispondere"], open: ["b", "in corso"], done: ["g", "risolta"] };
  const shown = threads.filter(t => filter === "all" || t.state === filter);
  return <>
    <H title="Assistenza" sub="Le chat delle api con gli amministratori. Rispondi da qui: l'ape riceve il messaggio nell'app, a tuo nome." right={<select aria-label="Nuova chat" value={sel?.id || ""} onChange={e => { const p = profiles.find(x => x.id === e.target.value); if (p) setSel(p); }} style={{ maxWidth: 260 }}><option value="">Nuova chat con un'ape…</option>{profiles.map(p => <option key={p.id} value={p.id}>{p.name} · {p.city || ""}</option>)}</select>} />
    <Err e={err} />
    {hive.missing && <NeedsSql what="La chat funziona; per segnare le richieste risolte e tenere gli appunti manca ancora un pezzo." />}
    {partial && <div style={{ background: HONEY + "22", border: `1px solid ${HONEY}66`, color: HONEY2, borderRadius: 12, padding: "10px 12px", margin: "10px 0", fontSize: 13 }}>Vedi solo le tue chat: la funzione del server non risponde ({partial}). Lancia <b>beeweat-14.66-cruscotto.sql</b> in Supabase per vedere anche le chat degli altri amministratori.</div>}
    <div className={"desk" + (sel ? " chosen" : "")}>
      <div className="card list">
        <div style={{ display: "flex", gap: 4, padding: 10, flexWrap: "wrap", borderBottom: `1px solid ${LINE}` }}>{[["todo", "Da rispondere"], ["open", "In corso"], ["done", "Risolte"], ["all", "Tutte"]].map(([k, l]) => <button key={k} className={"btn s" + (filter === k ? " p" : "")} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}{k !== "all" && ` ${threads.filter(t => t.state === k).length}`}</button>)}</div>
        {shown.length === 0 && <div className="muted" style={{ padding: 16 }}>{!msgs ? "Carico…" : filter === "todo" ? "Hai risposto a tutte le api." : "Nessuna richiesta qui."}</div>}
        {shown.map(t => <button key={t.id} className="nav" style={{ borderRadius: 0, padding: "12px 14px", borderBottom: `1px solid ${LINE}`, background: sel?.id === t.id ? NIGHT3 : "none", color: TXT }} onClick={() => setSel({ id: t.id, name: t.p?.name, avatar_url: t.p?.avatar_url })}>
          <span style={{ position: "relative" }}><Ava p={t.p} />{hive.online?.[t.id] && <span className="dot" title="Online adesso" />}</span><div style={{ flex: 1, minWidth: 0 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.p?.name || "—"}</span><span className="muted" style={{ fontSize: 12 }}>{ago(t.last.created_at)}</span></div><div className="muted" style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.last.from?.is_admin ? (t.last.from_user_id === me.id ? "Tu: " : t.last.from?.name + ": ") : ""}{t.last.text}</div></div>{t.state === "todo" && <span className="n">{t.waiting}</span>}
        </button>)}
      </div>
      <div className="card talk">
        {!sel ? <div className="muted" style={{ margin: "auto", padding: 20 }}>Scegli una chat dall'elenco, o un'ape dal menu in alto.</div> : <>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: `1px solid ${LINE}`, flexWrap: "wrap" }}><button className="btn s back" onClick={() => setSel(null)}>← Chat</button><Ava p={sel} /><b style={{ cursor: "pointer" }} onClick={() => go("bee/" + sel.id)} title="Apri la scheda">{sel.name}</b>{hive.online?.[sel.id] && <span className="tag g">online</span>}{cur && <span className={"tag " + LABEL[cur.state][0]}>{LABEL[cur.state][1]}</span>}
            {cur && !hive.missing && <button className="btn s" style={{ marginLeft: "auto" }} onClick={() => cur.state === "done" ? save("aperta", null, "Richiesta riaperta") : save("risolta", null, "Richiesta risolta")}>{cur.state === "done" ? "Riapri" : "Segna risolta"}</button>}</div>
          <div style={{ padding: "10px 16px", borderBottom: `1px solid ${LINE}`, fontSize: 12.5, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {device ? <span className="muted" style={{ flex: "1 1 220px" }}>{device.platform} · versione {device.app_version}{isOld(device.app_version, hive.latest) && <b style={{ color: HONEY2 }}> (vecchia, ora c'è la {hive.latest})</b>} · notifiche {device.push ? "attive" : "spente"}{device.ultimo_errore && <><br />Ultimo errore: <span style={{ color: TXT }}>{device.ultimo_errore}</span></>}</span> : <span className="muted" style={{ flex: "1 1 220px" }}>Telefono e versione non ancora noti: arrivano al prossimo ingresso dell'ape.</span>}
            {!hive.missing && <input aria-label="Appunti degli amministratori" placeholder="Appunti (li vedono solo gli amministratori)" value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }} onBlur={() => { if (note !== (states[sel.id]?.note || "")) save(null, note, "Appunti salvati"); }} style={{ flex: "1 1 240px", fontSize: 13 }} />}
          </div>
          <Maintenance key={sel.id} bee={sel} toast={toast} />
          <div style={{ flex: 1, overflow: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 8, minHeight: 160 }}>
            {curMsgs.length === 0 && <div className="muted">Nessun messaggio ancora.</div>}
            {curMsgs.map(x => <div key={x.id} className={"msg " + (x.from?.is_admin ? "me" : "them")}>{x.text}<div style={{ fontSize: 11.5, opacity: .75, marginTop: 3 }}>{x.from?.is_admin ? (x.from_user_id === me.id ? "tu" : x.from?.name) + " · " : ""}{fmt(x.created_at)}</div></div>)}
            <div ref={endRef} />
          </div>
          <div style={{ padding: 12, borderTop: `1px solid ${LINE}` }}>
            <div style={{ display: "flex", gap: 6, overflowX: "auto", marginBottom: 8 }}>{QUICK.map(([l, t]) => <button key={l} className="btn s" title={t} onClick={() => setText(x => x.trim() ? x.trim() + "\n" + t : t)}>{l}</button>)}</div>
            <div style={{ display: "flex", gap: 8 }}><textarea aria-label="Risposta" rows={3} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} placeholder="Scrivi la risposta… (Ctrl+Invio per inviare)" style={{ flex: 1, resize: "none", minWidth: 0 }} /><button className="btn p" onClick={send} disabled={!text.trim() || busy}>{busy ? "Invio…" : "Invia"}</button></div>
          </div>
        </>}
      </div>
    </div>
  </>;
}

// ── Segnalazioni ──────────────────────────────────────────────────────────────
function Flags({ toast }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [status, setStatus] = useState("open"), [big, setBig] = useState(null);
  const load = () => sb.adminReports(status, 300).then(setRows).catch(setErr);
  useEffect(() => { load(); }, [status]);
  const act = async (fn, msg) => { try { await fn(); toast(msg); load(); } catch (e) { alert("Errore: " + (e?.message || e)); } };
  return <>
    <H title="Segnalazioni" sub="Quello che le api segnalano con il tasto «Segnala», e ogni blocco di un'ape (riga «blocco»). Decidi tu: tutto a posto, elimina il cielo, sospendi l'ape." right={<select value={status} onChange={e => setStatus(e.target.value)}><option value="open">Aperte</option><option value="resolved">Gestite</option><option value="dismissed">Archiviate</option><option value="all">Tutte</option></select>} />
    <Err e={err} />
    <div className="card" style={{ overflow: "auto", maxHeight: "calc(100vh - 170px)" }}><table>
      <thead><tr><th></th><th>Motivo</th><th>Cielo di / ape</th><th>Segnalato da</th><th>Quando</th><th>Stato</th><th></th></tr></thead>
      <tbody>{(rows || []).map(r => <tr key={r.id}>
        <td>{r.post ? <img className="thumb" src={r.post.thumb_url || r.post.image_url} alt="" onClick={() => setBig(r.post)} style={{ cursor: "zoom-in" }} /> : (r.target_user_id ? <span className="tag h">blocco</span> : <span className="tag">cielo rimosso</span>)}</td>
        <td><b>{r.reason || "—"}</b>{r.note && <div className="muted" style={{ fontSize: 12.5 }}>{r.note}</div>}{r.post?.caption && <div className="muted" style={{ fontSize: 12, maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>«{r.post.caption}»</div>}</td>
        <td>{r.author?.name || "—"}{r.author?.banned_until && new Date(r.author.banned_until) > new Date() && <div><span className="tag r">sospesa</span></div>}</td>
        <td>{r.reporter?.name || "—"}</td><td className="muted" style={{ whiteSpace: "nowrap" }}>{fmt(r.created_at)}</td>
        <td>{r.status === "open" ? <span className="tag h">aperta</span> : r.status === "resolved" ? <span className="tag g">gestita{r.outcome ? " · " + r.outcome : ""}</span> : <span className="tag">archiviata</span>}</td>
        <td style={{ whiteSpace: "nowrap" }}>{r.status === "open" && <>
          <button className="btn s" onClick={() => act(() => sb.adminResolveReport(r.id, "dismissed", "tutto a posto"), "Segnalazione archiviata")}>Tutto a posto</button>{" "}
          {r.post && <button className="btn s d" onClick={() => { if (confirm("Eliminare il cielo segnalato?")) act(async () => { await sb.deletePost({ id: r.post.id, image_url: r.post.image_url }); await sb.adminResolveReport(r.id, "resolved", "cielo eliminato"); }, "Cielo eliminato"); }}>Elimina cielo</button>}{" "}
          {r.author && <button className="btn s d" onClick={() => { const d = prompt("Sospendere " + r.author.name + " per quanti giorni? (da 1 a 365)", "7"); if (d === null) return; const n = +d; if (!(Number.isInteger(n) && n >= 1 && n <= 365)) return alert("Non ho sospeso nessuno: scrivi un numero intero da 1 a 365, per esempio 7. Per il ban usa Api → Sospendi o banna."); /* 15.25: i Termini dicono al massimo 1 anno */ act(async () => { await sb.banUser(r.author.id, new Date(Date.now() + n * 86400000).toISOString(), r.reason || "segnalazione"); await sb.adminResolveReport(r.id, "resolved", `ape sospesa ${n} g`); }, "Ape sospesa"); }}>Sospendi ape</button>}
        </>}</td>
      </tr>)}</tbody>
    </table>{rows && rows.length === 0 && <div className="muted" style={{ padding: 20 }}>Niente qui.</div>}</div>
    {big && <div className="modal" onClick={() => setBig(null)}><img src={big.image_url} alt="" style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 16 }} /></div>}
  </>;
}

// ── Eventi ────────────────────────────────────────────────────────────────────
function Events({ toast, openChat }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [edit, setEdit] = useState(null);
  const load = () => sb.getEvents(300).then(setRows).catch(setErr);
  useEffect(() => { load(); }, []);
  const act = async (fn, msg) => { try { await fn(); toast(msg); load(); } catch (e) { alert("Errore: " + (e?.message || e)); } };
  return <>
    <H title="Eventi" sub="Segnalazioni meteo e eventi social pubblicati dalle api." />
    <Err e={err} />
    <div className="card" style={{ overflow: "auto", maxHeight: "calc(100vh - 170px)" }}><table>
      <thead><tr><th>Tipo</th><th>Titolo</th><th>Luogo</th><th>Ape</th><th>Quando</th><th>Fine</th><th></th></tr></thead>
      <tbody>{(rows || []).map(e => <tr key={e.id}>
        <td><span className={"tag " + (e.kind === "social" ? "h" : "b")}><Icon n={e.kind === "social" ? "events" : "warn"} size={12} /> {e.kind === "social" ? "social" : "meteo"}</span></td>
        <td><b>{e.title}</b>{e.cat && <div className="muted" style={{ fontSize: 12 }}>{String(e.cat).replace(/^[^ ]+ /, "")}</div>}</td><td>{e.place || "—"}</td><td>{e.profiles?.name || "—"}</td>
        <td className="muted" style={{ whiteSpace: "nowrap" }}>{fmt(e.starts_at || e.created_at)}</td><td className="muted">{e.ends ? String(e.ends).slice(0, 16) : "—"}</td>
        <td style={{ whiteSpace: "nowrap" }}><button className="btn s" onClick={() => setEdit({ ...e })}>Correggi</button>{" "}{e.user_id && <button className="btn s" onClick={() => openChat({ id: e.user_id, name: e.profiles?.name, avatar_url: e.profiles?.avatar_url })}>Scrivi</button>}{" "}<button className="btn s d" onClick={() => { if (confirm("Eliminare l'evento «" + e.title + "»?")) act(() => sb.deleteEvent(e.id), "Evento eliminato"); }}>Elimina</button></td>
      </tr>)}</tbody>
    </table>{rows && rows.length === 0 && <div className="muted" style={{ padding: 20 }}>Nessun evento.</div>}</div>
    {edit && <Confirm title="Correggi l'evento" label="Salva" onClose={() => setEdit(null)} onOk={() => act(async () => { await sb.updateEvent(edit.id, { title: edit.title, place: edit.place, description: edit.description, ends: edit.ends }); setEdit(null); }, "Evento corretto")}>
      {[["title", "Titolo"], ["place", "Luogo"], ["ends", "Fine (data/ora)"], ["description", "Descrizione"]].map(([k, l]) => <div key={k} style={{ marginBottom: 10 }}><label className="muted" style={{ fontSize: 12 }}>{l}</label>{k === "description" ? <textarea rows={3} value={edit[k] || ""} onChange={ev => setEdit({ ...edit, [k]: ev.target.value })} style={{ width: "100%", marginTop: 4 }} /> : <input value={edit[k] || ""} onChange={ev => setEdit({ ...edit, [k]: ev.target.value })} style={{ width: "100%", marginTop: 4 }} />}</div>)}
    </Confirm>}
  </>;
}

// ── Salute dell'alveare (15.16) ───────────────────────────────────────────────
// `hive` è l'oggetto che la radice passa alle pagine: { online, sys, missing, latest, reload }
//   online  = { "<id ape>": ora di arrivo } oppure null finché il tempo reale non risponde
//   sys     = quello che restituisce bw_admin_system (dispositivi, errori, assistenza, da_rispondere)
//   missing = true se lo script SQL non è ancora stato lanciato · latest = versione pubblicata, es. "15.16"
const isOld = (v, latest) => !!v && !!latest && v.localeCompare(latest, undefined, { numeric: true }) < 0;   // isOld("15.9", "15.16") → true
const NeedsSql = ({ what, file = "beeweat-15.16-assistenza.sql" }) => <div style={{ background: HONEY + "22", border: `1px solid ${HONEY}66`, color: HONEY2, borderRadius: 12, padding: "10px 12px", margin: "0 0 14px", fontSize: 13, lineHeight: 1.5 }}>{what} Serve uno script da lanciare una volta sola: Supabase → SQL Editor → incolla <b>sql/{file}</b> → Run, poi ricarica questa pagina.</div>;
// Sospensione: una data di fine; il ban è la stessa cosa con una data lontanissima, così anche le versioni vecchie dell'app lo rispettano.
const FOREVER = "2999-12-31T00:00:00.000Z";
const banEnd = days => days ? new Date(Date.now() + days * 86400000).toISOString() : FOREVER;                             // banEnd(7) → fra una settimana, banEnd(0) → finché un amministratore non preme «Riabilita»
const banText = until => new Date(until).getFullYear() > 2900 ? "bannata" : "sospesa fino al " + fmt(until);
const KIND = { avviso: ["h", "avviso all'ape"], guasto: ["b", "errore interno"], blocco: ["r", "app bloccata"] };

// ── Online: chi c'è adesso e chi ha bisogno di una mano ───────────────────────
function Online({ me, hive, openChat, go }) {
  const [profiles, setProfiles] = useState(null), [err, setErr] = useState(null), [filter, setFilter] = useState("online"), [q, setQ] = useState("");
  useEffect(() => { sb.adminProfiles().then(setProfiles).catch(setErr); }, []);
  const { online, sys, latest, missing } = hive;
  // una riga per ape: il profilo, più quello che si sa del suo telefono, più la presenza dal vivo
  const rows = useMemo(() => {
    const devices = Object.fromEntries((sys?.dispositivi || []).map(d => [d.user_id, d]));
    return (profiles || []).map(p => { const d = devices[p.id] || {}; const since = online?.[p.id] || null;
      const week = d.last_seen && Date.now() - new Date(d.last_seen) < 7 * 86400000;
      return { ...p, d, since, help: !!d.errori_24h || (!!(since || week) && isOld(d.app_version, latest)), at: since ? Infinity : d.last_seen ? new Date(d.last_seen).getTime() : 0 };
    }).sort((a, b) => b.at - a.at || a.name.localeCompare(b.name));
  }, [profiles, online, sys, latest]);
  const seen = h => rows.filter(r => r.since || (r.d.last_seen && Date.now() - new Date(r.d.last_seen) < h * 3600000)).length;
  const list = rows.filter(r => (filter === "online" ? r.since : filter === "help" ? r.help : filter === "day" ? r.at > Date.now() - 86400000 : true) && (!q || (r.name + " " + (r.city || "")).toLowerCase().includes(q.toLowerCase())));
  return <>
    <H title="Online" sub="Chi ha Beeweat aperta adesso, con quale telefono e versione, e chi sta incontrando problemi." right={<input placeholder="Cerca nome o città…" value={q} onChange={e => setQ(e.target.value)} style={{ width: 220 }} />} />
    <Err e={err} />
    {missing && <NeedsSql what="Vedi chi è online, ma non ancora versione, telefono, ultimo ingresso ed errori." />}
    <div className="grid" style={{ marginBottom: 14 }}>
      {[["online", online ? Object.keys(online).length : "…", "online adesso"], ["day", missing ? "—" : seen(24), "passate nelle ultime 24 ore"], ["help", missing ? "—" : rows.filter(r => r.help).length, "con errori oggi o versione vecchia"], ["all", rows.length, "api in tutto"]].map(([k, n, l]) =>
        <button key={k} className="card kpi pick" aria-pressed={filter === k} onClick={() => setFilter(k)}><b>{n}</b><span>{l}</span></button>)}
    </div>
    <div className="card" style={{ overflow: "auto", maxHeight: "calc(100vh - 290px)", minHeight: 200 }}><table>
      <thead><tr><th>Ape</th><th>Quando</th><th>Telefono</th><th>Versione</th><th>Notifiche</th><th>Problemi</th><th></th></tr></thead>
      <tbody>{list.map(r => <tr key={r.id}>
        <td><div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => go("bee/" + r.id)} title="Apri la scheda"><Ava p={r} /><div><div style={{ fontWeight: 600 }}>{r.name}{r.id === me.id && <span className="muted"> (tu)</span>}</div><div className="muted" style={{ fontSize: 12 }}>{r.city || "—"}</div></div></div></td>
        <td style={{ whiteSpace: "nowrap" }}>{r.since ? <span className="tag g">online da {ago(r.since)}</span> : <span className="muted">{r.d.last_seen ? ago(r.d.last_seen) + " fa" : "—"}</span>}</td>
        <td>{r.d.platform || <span className="muted">—</span>}{r.d.platform && !r.d.installed && <div className="muted" style={{ fontSize: 12 }}>dal browser</div>}</td>
        <td>{r.d.app_version ? <span className={"tag" + (isOld(r.d.app_version, latest) ? " h" : "")} title={isOld(r.d.app_version, latest) ? "La versione pubblicata è la " + latest : "Aggiornata"}>{r.d.app_version}</span> : <span className="muted">—</span>}</td>
        <td className="muted">{r.d.platform ? (r.d.push ? "attive" : "spente") : "—"}</td>
        <td>{r.d.ultimo_errore ? <><span className={"tag" + (r.d.errori_24h ? " r" : "")}>{r.d.errori_24h ? `${r.d.errori_24h} oggi` : "nei giorni scorsi"}</span><div className="muted" style={{ fontSize: 12, maxWidth: 220 }}>{r.d.ultimo_errore}</div></> : <span className="muted">—</span>}</td>
        <td style={{ whiteSpace: "nowrap" }}>{r.id !== me.id && <button className={"btn s" + (r.help ? " p" : "")} onClick={() => openChat(r)}>Scrivi</button>}</td>
      </tr>)}</tbody>
    </table>{list.length === 0 && <div className="muted" style={{ padding: 20 }}>{!profiles && !err ? "Carico…" : filter === "online" ? "Nessuna ape online in questo momento." : filter === "help" ? "Nessuna ape in difficoltà." : "Nessuna ape corrisponde."}</div>}</div>
  </>;
}

// ── Commenti: i messaggi pubblici sotto i cieli e nelle chat dei luoghi ───────
function Comments({ toast, openChat }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [q, setQ] = useState(""), [del, setDel] = useState(null), [more, setMore] = useState(true);
  const PAGE = 100, asked = useRef(0);
  const load = async older => {   // older = true: aggiunge i più vecchi in fondo; altrimenti ricomincia dai più recenti
    const turn = ++asked.current;
    try {
      const got = await sb.callServer("bw_admin_public_messages", { p_limit: PAGE, p_before: older ? rows[rows.length - 1].created_at : null, p_search: q.trim() });
      if (turn !== asked.current) return;   // intanto la ricerca è cambiata: questa risposta è vecchia
      setRows(older ? [...rows, ...got] : got); setMore(got.length === PAGE); setErr(null);
    } catch (e) { if (turn === asked.current) setErr(e); }
  };
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [q]);   // mentre si scrive si aspetta un attimo
  return <>
    <H title="Commenti" sub="I messaggi pubblici: sotto i cieli e nelle chat dei luoghi. Le chat private e di gruppo qui non compaiono." right={<input placeholder="Cerca testo, ape, luogo…" value={q} onChange={e => setQ(e.target.value)} style={{ width: 240 }} />} />
    {err?.missing ? <NeedsSql what="La gestione dei commenti non è ancora attiva." /> : <Err e={err} />}
    {!err && <div className="card" style={{ overflow: "auto", maxHeight: "calc(100vh - 170px)" }}><table>
      <thead><tr><th>Ape</th><th>Messaggio</th><th>Dove</th><th>Quando</th><th></th></tr></thead>
      <tbody>{(rows || []).map(m => <tr key={m.id}>
        <td><div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => location.hash = "bee/" + m.user_id} title="Apri la scheda dell'ape"><Ava p={m} size={28} /><div><b style={{ fontWeight: 600 }}>{m.name || "—"}</b>{m.banned_until && new Date(m.banned_until) > new Date() && <div><span className="tag r">sospesa</span></div>}</div></div></td>
        <td style={{ maxWidth: 420, overflowWrap: "anywhere", lineHeight: 1.45 }}>{m.text}</td>
        <td><div style={{ display: "flex", alignItems: "center", gap: 8 }}>{m.post_img ? <img className="thumb" style={{ width: 32, height: 40 }} src={m.post_img} alt="" /> : null}<span>{m.scope === "place" ? <>Chat di {m.place}</> : <>Cielo di {m.post_author || "—"}<div className="muted" style={{ fontSize: 12 }}>{m.post_city || ""}</div></>}</span></div></td>
        <td className="muted" style={{ whiteSpace: "nowrap" }}>{fmt(m.created_at)}</td>
        <td style={{ whiteSpace: "nowrap" }}><button className="btn s" onClick={() => openChat({ id: m.user_id, name: m.name, avatar_url: m.avatar_url })}>Scrivi</button>{" "}<button className="btn s d" onClick={() => setDel(m)}>Elimina</button></td>
      </tr>)}</tbody>
    </table>
      {rows === null && <div className="muted" style={{ padding: 20 }}>Carico…</div>}
      {rows?.length === 0 && <div className="muted" style={{ padding: 20 }}>{q ? "Nessun messaggio corrisponde." : "Nessun commento pubblicato."}</div>}
      {rows?.length > 0 && more && <div style={{ padding: 14, textAlign: "center" }}><button className="btn" onClick={() => load(true)}>Mostra i più vecchi</button></div>}
    </div>}
    {del && <Confirm title="Elimina il messaggio" text={`«${del.text}» di ${del.name || "—"} sparisce per tutti. Non si torna indietro.`} label="Elimina" danger onClose={() => setDel(null)} onOk={async () => {
      try { const gone = await sb.callServer("bw_admin_delete_message", { p_id: String(del.id) }); setRows(rs => rs.filter(x => x.id !== del.id)); toast(gone ? "Messaggio eliminato" : "Il messaggio non c'era già più"); setDel(null); } catch (e) { alert("Errore: " + (e?.message || e)); }
    }} />}
  </>;
}

// ── Sistema: i servizi rispondono? quali errori vedono le api? ────────────────
// Ogni controllo: [nome, a cosa serve, che cosa fare se non va, prova]. La prova riesce restituendo una nota (anche vuota),
// { partial: "…" } se funziona a metà, oppure fallisce con un errore.
const getJson = async (url, signal) => { const r = await fetch(url, { cache: "no-store", signal }); const j = await r.json().catch(() => null); if (!r.ok || j?.error) throw new Error(j?.error || "risponde " + r.status); return j; };
const edgeAlive = async name => {   // chiamata vuota: se la funzione dice «manca l'immagine» vuol dire che è viva, e non si spende nulla
  const { error } = await sb.supabase.functions.invoke(name, { body: {} });
  const status = error?.context?.status;
  if (error && !(status >= 400 && status < 500 && ![401, 403, 404].includes(status))) throw new Error(status ? "risponde " + status : "non raggiungibile");
  return "";
};
const CHECKS = [
  ["Database", "profili, cieli, messaggi", "Supabase → controlla che il progetto non sia in pausa.", async () => { await sb.getUserCount(); return ""; }],
  ["Archivio foto", "le immagini dei cieli", "Supabase → Storage: controlla spazio e traffico del piano.", async signal => { const { data, error } = await sb.supabase.from("posts").select("image_url").order("created_at", { ascending: false }).limit(1); if (error) throw error; if (!data?.[0]?.image_url) return "nessuna foto da provare"; const r = await fetch(data[0].image_url, { method: "HEAD", cache: "no-store", signal }); if (!r.ok) throw new Error("risponde " + r.status); return ""; }],
  ["Bee-Eye", "il giudizio sulle foto incerte", "Supabase → Edge Functions → bee-eye → Logs.", () => edgeAlive("bee-eye")],
  ["Nomi dei posti", "indirizzi degli eventi", "Vercel → Logs → /api/geocode. Intanto l'app cerca dal telefono.", async () => { const c = await sb.geocode({ street: "Piazza Umberto I", city: "Capri" }); return c ? "" : { partial: "risponde ma non trova un indirizzo di prova" }; }],
  ["Previsioni", "BeeCast e Radar (Open-Meteo)", "Servizio esterno: di solito torna da solo.", async signal => { await getJson("https://api.open-meteo.com/v1/forecast?latitude=40.63&longitude=14.38&current=temperature_2m", signal); return ""; }],
  ["Radar della pioggia", "strato Pioggia (RainViewer)", "Servizio esterno: lo strato resta spento, il resto funziona.", async signal => { const j = await getJson("https://api.rainviewer.com/public/weather-maps.json", signal); return j?.radar?.past?.length ? "" : { partial: "nessuna immagine disponibile" }; }],
  ["Allerte ufficiali", "avvisi per regione (MeteoAlarm)", "Vercel → Logs → /api/solano: il formato della fonte può essere cambiato. L'app scrive «non disponibili».", async signal => { await getJson("/api/solano?part=alerts&lat=40.6&lng=14.4&region=Campania", signal); return ""; }],
  ["Temporali e modelli", "riquadro in BeeCast (Solano)", "Servizio esterno: l'app nasconde il riquadro, il resto funziona.", async signal => { const j = await getJson("/api/solano?part=forecast&lat=40.6&lng=14.4", signal); return j.quota ? { partial: "richieste di oggi finite, torna domani" } : j.errors?.length ? { partial: "non arrivano: " + j.errors.join(", ") } : ""; }],
  ["Anidride carbonica", "il valore di CO₂", "Vercel → Logs → /api/co2. È un dato accessorio.", async signal => { await getJson("/api/co2", signal); return ""; }],
  ["Sito beeweat.com", "globo, privacy, assistenza", "Serverplan → controlla hosting e dominio.", async signal => { await fetch("https://beeweat.com/", { mode: "no-cors", cache: "no-store", signal }); return ""; }],
];
function System({ hive, toast, go, openChat }) {
  const [checks, setChecks] = useState({}), [pending, setPending] = useState(null), [open, setOpen] = useState(null), [eye, setEye] = useState(null);
  const run = () => CHECKS.forEach(async ([name, , , test]) => {   // tutti insieme; ognuno ha 12 secondi
    setChecks(c => ({ ...c, [name]: null }));
    const t0 = performance.now(), stop = new AbortController(); let timer, result;
    try { const note = await Promise.race([test(stop.signal), new Promise((_, no) => { timer = setTimeout(() => { stop.abort(); no(new Error("nessuna risposta in 12 secondi")); }, 12000); })]); result = { state: note?.partial ? "partial" : performance.now() - t0 > 4000 ? "slow" : "ok", note: note?.partial || note }; }
    catch (e) { result = { state: "ko", note: String(e?.message || e) }; }
    clearTimeout(timer);
    setChecks(c => ({ ...c, [name]: { ...result, ms: Math.round(performance.now() - t0) } }));
  });
  useEffect(() => { run(); sb.adminPendingPosts(300).then(r => setPending(r.length)).catch(() => {}); }, []);
  const testEye = async () => {   // prova completa: un finto cielo azzurro disegnato qui; è una chiamata a pagamento (pochi millesimi), perciò parte solo a richiesta
    setEye("…");
    try { const c = document.createElement("canvas"); c.width = 320; c.height = 240; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 240); g.addColorStop(0, "#2f7fd6"); g.addColorStop(1, "#cfe6fb"); x.fillStyle = g; x.fillRect(0, 0, 320, 240); const v = await sb.beeEye(c.toDataURL("image/jpeg", .8), {}); setEye(v ? `Bee-Eye ha risposto: ${v.condizione}, ${v.motivo || ""}` : "Bee-Eye ha risposto senza verdetto."); }
    catch (e) { setEye("Bee-Eye non giudica: " + (e?.message || e)); }
  };
  const { sys, missing, latest, online } = hive, errors = sys?.errori || [], done = Object.values(checks).filter(Boolean);
  const bad = done.filter(c => c.state !== "ok").length + (online ? 0 : 1);
  const LOOK = { ok: ["g", "funziona"], slow: ["h", "lento"], partial: ["h", "a metà"], ko: ["r", "non risponde"] };
  const versions = Object.entries((sys?.dispositivi || []).filter(d => Date.now() - new Date(d.last_seen) < 30 * 86400000).reduce((m, d) => { const k = d.app_version || "?"; m[k] = (m[k] || 0) + 1; return m; }, {})).map(([v, n]) => ({ v, n })).sort((a, b) => b.v.localeCompare(a.v, undefined, { numeric: true }));
  const phones = Object.entries((sys?.dispositivi || []).reduce((m, d) => { const k = d.platform || "?"; m[k] = (m[k] || 0) + 1; return m; }, {})).map(([p, n]) => ({ p, n })).sort((a, b) => b.n - a.n);
  const Row = ({ name, what, fix, c }) => { const [tone, word] = c ? LOOK[c.state] : ["", "provo…"]; return <div className="check"><div style={{ flex: 1, minWidth: 0 }}><b style={{ fontWeight: 600 }}>{name}</b> <span className="muted" style={{ fontSize: 12.5 }}>{what}</span>{c && c.state !== "ok" && <div style={{ fontSize: 12.5, marginTop: 3, lineHeight: 1.45 }}>{c.note && <>{c.note}. </>}<span className="muted">{fix}</span></div>}</div>{c?.ms != null && <span className="muted" style={{ fontSize: 12 }}>{c.ms < 1000 ? c.ms + " ms" : (c.ms / 1000).toFixed(1) + " s"}</span>}<span className={"tag " + tone}>{word}</span></div>; };
  return <>
    <H title="Sistema" sub={done.length < CHECKS.length ? "Controllo i servizi…" : bad ? `${bad} ${bad === 1 ? "servizio ha" : "servizi hanno"} bisogno di attenzione.` : "Tutti i servizi rispondono."} right={<button className="btn p" onClick={() => { run(); hive.reload(); }}>Ricontrolla</button>} />
    {missing && <NeedsSql what="I controlli dei servizi funzionano già; gli errori delle api e le versioni in uso non ancora." />}
    <div className="two">
      <div className="card" style={{ padding: "6px 16px" }}>
        {CHECKS.map(([name, what, fix]) => <Row key={name} name={name} what={what} fix={fix} c={checks[name]} />)}
        <Row name="Tempo reale" what="chat e presenze dal vivo" fix="Supabase → Realtime. Le chat si aggiornano comunque ogni 20 secondi." c={online ? { state: "ok" } : hive.waited ? { state: "ko", note: "il canale non si è aperto" } : null} />
        <div className="check" style={{ flexWrap: "wrap" }}><button className="btn s" disabled={eye === "…"} onClick={testEye}>{eye === "…" ? "Aspetto il verdetto…" : "Prova completa di Bee-Eye"}</button>{eye && eye !== "…" && <span style={{ fontSize: 12.5, flex: 1, minWidth: 180 }}>{eye}</span>}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))" }}>
          <div className="card kpi"><b>{latest || "…"}</b><span>versione pubblicata</span></div>
          <button className="card kpi pick" onClick={() => go("reels")}><b>{pending ?? "…"}</b><span>cieli in attesa di verifica</span></button>
          <div className="card kpi"><b>{sys?.messaggi_24h ?? "—"}</b><span>messaggi nelle ultime 24 ore</span></div>
        </div>
        <Card title="Versioni in uso" sub={`Api viste negli ultimi 30 giorni${latest ? `; la pubblicata è la ${latest}` : ""}.`}><HBars data={versions} x={d => d.v} y={d => d.n} /></Card>
        <Card title="Con che cosa si collegano" sub="L'ultimo telefono o computer usato da ogni ape."><HBars data={phones} x={d => d.p} y={d => d.n} /></Card>
      </div>
    </div>
    <div style={{ fontSize: 18, fontWeight: 700, margin: "24px 0 4px" }}>Errori incontrati dalle api</div>
    <div className="muted" style={{ marginBottom: 10 }}>Arrivano da soli dall'app, raccolti per tipo. «Risolto» li toglie dall'elenco; se si ripresentano, tornano.</div>
    <div className="card" style={{ overflow: "auto" }}>{missing || !sys ? <div className="muted" style={{ padding: 20 }}>{missing ? "Disponibili dopo lo script SQL." : "Carico…"}</div> : errors.length === 0 ? <div className="muted" style={{ padding: 20 }}>Nessun errore aperto.</div> : <table>
      <thead><tr><th>Errore</th><th>Volte</th><th>Api</th><th>Ultima volta</th><th>Versioni</th><th></th></tr></thead>
      <tbody>{errors.map(e => <React.Fragment key={e.title}><tr>
        <td><b style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{e.title}</b><div style={{ marginTop: 4 }}><span className={"tag " + (KIND[e.kind] || KIND.guasto)[0]}>{(KIND[e.kind] || KIND.guasto)[1]}</span></div></td>
        <td>{e.n}</td><td>{e.api}</td><td className="muted" style={{ whiteSpace: "nowrap" }}>{ago(e.ultima)} fa</td><td className="muted">{(e.versioni || []).join(", ")}</td>
        <td style={{ whiteSpace: "nowrap" }}><button className="btn s" aria-expanded={open === e.title} onClick={() => setOpen(open === e.title ? null : e.title)}>{open === e.title ? "Chiudi" : "Dettagli"}</button>{" "}<button className="btn s" onClick={async () => { try { await sb.callServer("bw_admin_close_errors", { p_title: e.title }); toast("Errore segnato come risolto"); hive.reload(); } catch (x) { alert("Errore: " + (x?.message || x)); } }}>Risolto</button></td>
      </tr>{open === e.title && <tr><td colSpan={6} style={{ background: NIGHT }}>{(e.esempi || []).map((x, i) => <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "8px 0", borderTop: i ? `1px solid ${LINE}` : "none" }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13 }}><b style={{ fontWeight: 600 }}>{x.name || "—"}</b> <span className="muted">{fmt(x.at)} · {x.platform} · {x.app_version}{x.screen ? " · schermata " + x.screen : ""}</span></div>{x.detail && <div className="muted" style={{ fontSize: 12.5, marginTop: 3, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 120, overflow: "auto" }}>{x.detail}</div>}</div><button className="btn s" onClick={() => openChat({ id: x.user_id, name: x.name })}>Scrivi</button></div>)}</td></tr>}</React.Fragment>)}</tbody>
    </table>}</div>
  </>;
}

// ── Megafono ──────────────────────────────────────────────────────────────────
function Megaphone({ toast }) {
  const [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const send = async () => { if (!text.trim()) return; if (!confirm("Inviare l'avviso a TUTTE le api?")) return; setBusy(true); try { const n = await sb.adminBroadcast(text.trim()); toast(`Avviso inviato a ${n} api`); setText(""); } catch (e) { alert("Errore: " + (e?.message || e)); } finally { setBusy(false); } };
  return <>
    <H title="Megafono" sub="Un avviso a tutte le api, nella campanella dell'app." />
    <div className="card" style={{ padding: 18, maxWidth: 640 }}>
      <textarea rows={5} value={text} onChange={e => setText(e.target.value)} placeholder="Es. Stasera manutenzione dalle 23 alle 24: lo zaino conserva i cieli, partono dopo." style={{ width: "100%" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}><span className="muted" style={{ fontSize: 12 }}>{text.length} caratteri</span><button className="btn p" disabled={busy || !text.trim()} onClick={send}>Invia a tutte le api</button></div>
    </div>
  </>;
}

// ── Amministratori ────────────────────────────────────────────────────────────
function Admins({ me, toast, go }) {
  const [rows, setRows] = useState([]), [inv, setInv] = useState([]);
  const load = () => { sb.getAdmins().then(setRows).catch(() => {}); sb.adminInvites().then(setInv).catch(() => {}); };
  useEffect(() => { load(); }, []);
  return <>
    <H title="Amministratori" sub="Chi tiene in piedi l'alveare. Per aggiungerne uno: «Api», cerca l'ape, «Rendi amministratore»." right={<button className="btn p" onClick={() => go("bees")}>Aggiungi</button>} />
    <div className="card" style={{ maxWidth: 720 }}>{rows.map(p => <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderBottom: `1px solid ${LINE}` }}><Ava p={p} /><div style={{ flex: 1 }}><b>{p.name}</b>{p.id === me.id && <span className="muted"> (tu)</span>}<div className="muted" style={{ fontSize: 12 }}>{p.city || ""}</div></div>{p.id !== me.id && <button className="btn s" onClick={async () => { if (!confirm(`Togliere il ruolo a ${p.name}?`)) return; try { await sb.adminSetAdmin(p.id, false); toast("Ruolo tolto"); load(); } catch (e) { alert("Errore: " + (e?.message || e)); } }}>Togli ruolo</button>}</div>)}</div>
    <div className="card" style={{ maxWidth: 720, marginTop: 14, padding: 16 }}><div style={{ fontWeight: 700, marginBottom: 8 }}>Storico inviti</div>{inv.length === 0 ? <div className="muted">Nessun invito.</div> : inv.map(i => <div key={i.id} className="muted" style={{ fontSize: 13, padding: "6px 0", borderTop: `1px solid ${LINE}` }}>{fmt(i.created_at)} · <span className={"tag " + (i.status === "accepted" ? "g" : i.status === "pending" ? "h" : "")}>{{ pending: "in attesa", accepted: "accettato", declined: "rifiutato", revoked: "ritirato" }[i.status] || i.status}</span>{i.answered_at && ` · risposta ${fmt(i.answered_at)}`}</div>)}</div>
  </>;
}

// ── radice ────────────────────────────────────────────────────────────────────
const NAV = [["home", "Panoramica"], ["online", "Online"], ["help", "Assistenza"], ["system", "Sistema"], ["bees", "Api"], ["reels", "Cieli"], ["talk", "Commenti"], ["events", "Eventi"], ["flags", "Segnalazioni"], ["mega", "Megafono"], ["admins", "Amministratori"]];
function Admin() {
  const [state, setState] = useState("loading");   // loading | login | denied | ok
  const [me, setMe] = useState(null);
  const [view, setView] = useState(() => (location.hash || "#home").slice(1));
  const [toast, showToast] = useToast();
  const [openFlags, setOpenFlags] = useState(0);
  const [chatWith, setChatWith] = useState(null);
  // 15.16: lo stato di salute, condiviso da tutte le pagine (vedi «Salute dell'alveare»)
  const [online, setOnline] = useState(null), [sys, setSys] = useState(null), [missing, setMissing] = useState(false), [latest, setLatest] = useState(null), [opened, setOpened] = useState(null), [waited, setWaited] = useState(false);
  const reload = () => {
    sb.callServer("bw_admin_system").then(s => { setSys(s); setMissing(false); }).catch(e => { if (e.missing) setMissing(true); else console.warn("stato del sistema:", e.message); });
    fetch("/version.json?t=" + Date.now(), { cache: "no-store" }).then(r => r.json()).then(j => { if (j.v) { setLatest(j.v); setOpened(v => v || j.v); } }).catch(() => {});
  };   // opened = la versione che c'era quando si è aperta la pagina. Esempio: opened "15.17", latest "15.18" → compare «È uscita la 15.18»
  useEffect(() => {
    if (state !== "ok") return;
    reload();
    const iv = setInterval(() => { if (!document.hidden) reload(); }, 60000), t = setTimeout(() => setWaited(true), 12000);   // dopo 12 secondi il tempo reale è dato per fermo
    let off = null, closed = false;
    sb.subscribePresence(me.id, (_, bees) => setOnline(Object.fromEntries(Object.entries(bees).map(([id, seen]) => [id, Math.min(...seen.map(x => x.at || Date.now()))])))).then(u => { if (closed) u(); else off = u; }).catch(() => {});
    return () => { closed = true; clearInterval(iv); clearTimeout(t); if (off) off(); };
  }, [state]);
  const hive = { online, sys, missing, latest, waited, reload };
  const badge = { flags: openFlags, bees: sys?.da_approvare || 0, help: sys?.da_rispondere || 0, system: sys?.errori?.length || 0 };   // i numeri accanto alle voci del menu
  const check = async () => {
    try {
      const { data: { session } } = await sb.supabase.auth.getSession();
      if (!session) { setState("login"); return; }
      const p = await sb.getCurrentProfile();
      if (!p?.is_admin) { setMe(p); setState("denied"); return; }
      setMe(p); setState("ok");
      sb.adminReports("open", 1).then(r => setOpenFlags(r.length)).catch(() => {});
      sb.adminOverview().then(o => setOpenFlags(o?.segnalazioni_aperte || 0)).catch(() => {});
    } catch (e) { setState("login"); }
  };
  useEffect(() => { check(); }, []);
  useEffect(() => { if ((location.hash || "#home").slice(1) !== view) location.hash = view; }, [view]);
  useEffect(() => { const h = () => setView((location.hash || "#home").slice(1)); window.addEventListener("hashchange", h); return () => window.removeEventListener("hashchange", h); }, []);
  const go = v => setView(v);
  const openChat = p => { setChatWith(p); setView("help"); };
  if (state === "loading") return <><style>{CSS}</style><div className="muted" style={{ padding: 40 }}>Un attimo…</div></>;
  if (state === "login") return <><style>{CSS}</style><Login onIn={check} /></>;
  if (state === "denied") return <><style>{CSS}</style><div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}><div className="card" style={{ padding: 26, maxWidth: 420, textAlign: "center" }}><Hex /><div style={{ fontWeight: 700, fontSize: 18, marginTop: 10 }}>Area riservata</div><div className="muted" style={{ marginTop: 6, lineHeight: 1.5 }}>Ciao {me?.name}: questo cruscotto è solo per gli amministratori dell'alveare.</div><button className="btn" style={{ marginTop: 16 }} onClick={async () => { await sb.logout(); setState("login"); }}>Esci</button> <BackToApp className="btn" style={{ marginTop: 16 }} /></div></div></>;
  const page = { home: <Overview me={me} go={go} hive={hive} />, online: <Online me={me} hive={hive} openChat={openChat} go={go} />, talk: <Comments toast={showToast} openChat={openChat} />, system: <System hive={hive} toast={showToast} go={go} openChat={openChat} />, bees: <Bees me={me} toast={showToast} openChat={openChat} go={go} hive={hive} />, reels: <Reels toast={showToast} openChat={openChat} />, help: <Support me={me} toast={showToast} initial={chatWith} onConsumed={() => setChatWith(null)} hive={hive} go={go} />, flags: <Flags toast={showToast} />, events: <Events toast={showToast} openChat={openChat} />, mega: <Megaphone toast={showToast} />, admins: <Admins go={go} me={me} toast={showToast} /> }[view] || (view.startsWith("bee/") ? <BeeCard id={view.slice(4)} me={me} toast={showToast} go={go} openChat={openChat} hive={hive} /> : <Overview me={me} go={go} hive={hive} />);
  return <>
    <style>{CSS}</style>
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside className="side" style={{ width: 230, flexShrink: 0, borderRight: `1px solid ${LINE}`, padding: 16, display: "flex", flexDirection: "column", gap: 4, position: "sticky", top: 0, height: "100vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 8px 16px" }}><Hex /><div><div style={{ fontWeight: 700 }}>Beeweat</div><div className="muted" style={{ fontSize: 11.5 }}>Area riservata{opened && ` · ${opened}`}</div></div></div>
        <BackToApp style={{ justifyContent: "center", marginBottom: 8, flexShrink: 0 }} />
        {NAV.map(([k, l]) => <button key={k} className={"nav" + (view === k || (k === "bees" && view.startsWith("bee/")) ? " on" : "")} onClick={() => go(k)}><Icon n={k} /><span>{l}</span>{badge[k] > 0 && <span className="n">{badge[k]}</span>}</button>)}
        <div style={{ marginTop: "auto", padding: 8, display: "flex", alignItems: "center", gap: 10 }}><Ava p={me} /><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis" }}>{me?.name}</div><div className="muted" style={{ fontSize: 11 }}>amministratore</div></div><button className="btn s" title="Esci" onClick={async () => { await sb.logout(); setState("login"); }}><Icon n="out" /></button></div>
      </aside>
      <main style={{ flex: 1, minWidth: 0, padding: "22px 26px" }}>
        <div className="top-bar" style={{ display: "none", justifyContent: "space-between", marginBottom: 10 }}><BackToApp /><button className="btn s" onClick={async () => { await sb.logout(); setState("login"); }}>Esci</button></div>
        <div className="top-nav" style={{ display: "none", gap: 6, overflowX: "auto", marginBottom: 14 }}>{NAV.map(([k, l]) => <button key={k} className={"btn s" + (view === k ? " p" : "")} onClick={() => go(k)}>{l}{badge[k] > 0 && ` · ${badge[k]}`}</button>)}</div>
        {opened !== latest && <div role="status" className="card" style={{ position: "sticky", top: 10, zIndex: 20, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "10px 14px", marginBottom: 14, borderColor: HONEY2 }}>
          <span style={{ flex: "1 1 220px", lineHeight: 1.45 }}><b>È uscita la versione {latest}.</b> <span className="muted">Questa pagina è ancora la {opened}: ricarica per vedere controlli e dati giusti.</span></span>
          <button className="btn p" onClick={() => location.reload()}>Ricarica</button>
        </div>}
        {page}
      </main>
    </div>
    {toast && <div className="toast">{toast}</div>}
  </>;
}
createRoot(document.getElementById("root")).render(<Admin />);
