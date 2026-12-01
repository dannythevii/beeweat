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
  @media (max-width:820px){ .side{display:none} .top-nav{display:flex!important} }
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
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 14 }}>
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
function BeeCard({ id, me, toast, go, openChat }) {
  const [p, setP] = useState(null), [st, setSt] = useState(null), [err, setErr] = useState(null), [days, setDays] = useState(30), [big, setBig] = useState(null);
  const [edit, setEdit] = useState(null), [ban, setBan] = useState(null);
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
  const segnRic = (st?.segnalazioni_ricevute || []).reduce((a, x) => a + x.n, 0);
  return <>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}><button className="btn s" onClick={() => go("bees")}>← Api</button><span className="muted" style={{ fontSize: 12 }}>Scheda dell'ape</span></div>
    <Err e={err} />
    {!p ? <div className="muted">Carico…</div> : <>
      <div className="card" style={{ padding: 18, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <Ava p={p} size={64} />
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 22, fontWeight: 700, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>{p.name}{p.is_admin && <span className="tag h">admin</span>}{banned && <span className="tag r">sospesa fino al {fmt(p.banned_until)}</span>}{p.id === me.id && <span className="muted" style={{ fontSize: 13 }}>(tu)</span>}</div>
          <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>{p.city || "—"} · {p.email || "—"} · iscritta il {p.created_at ? fmt(p.created_at).slice(0, 8) : "—"}{p.gender ? ` · ${{ f: "donna", m: "uomo", x: "altro" }[p.gender] || ""}` : ""}</div>
          {banned && p.ban_reason && <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>Motivo: {p.ban_reason}</div>}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button className="btn s" onClick={() => openChat(p)}>Scrivi</button>
          <button className="btn s" onClick={() => setEdit({ ...p })}>Correggi</button>
          {banned ? <button className="btn s" onClick={() => act(() => sb.banUser(p.id, null, null), "Sospensione tolta")}>Riattiva</button> : <button className="btn s" onClick={() => setBan({ days: 7, reason: "" })}>Sospendi</button>}
        </div>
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
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 14 }}>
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
    {ban && <Confirm title={`Sospendi ${p?.name}`} label="Sospendi" danger onClose={() => setBan(null)} onOk={() => act(async () => { await sb.banUser(p.id, new Date(Date.now() + ban.days * 86400000).toISOString(), ban.reason || null); setBan(null); }, "Ape sospesa")}>
      <label className="muted" style={{ fontSize: 12 }}>Durata</label><select value={ban.days} onChange={e => setBan({ ...ban, days: +e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }}>{[1, 3, 7, 30, 90, 365].map(d => <option key={d} value={d}>{d} {d === 1 ? "giorno" : "giorni"}</option>)}</select>
      <label className="muted" style={{ fontSize: 12 }}>Motivo (facoltativo)</label><input value={ban.reason} onChange={e => setBan({ ...ban, reason: e.target.value })} style={{ width: "100%", marginTop: 4 }} />
    </Confirm>}
  </>;
}

// ── Panoramica ────────────────────────────────────────────────────────────────
function Overview({ me, go }) {
  const [o, setO] = useState(null), [err, setErr] = useState(null), [rep, setRep] = useState([]), [inv, setInv] = useState([]);
  const [days, setDays] = useState(30), [profiles, setProfiles] = useState([]);
  useEffect(() => { sb.adminOverview().then(setO).catch(setErr); sb.adminReports("open", 8).then(setRep).catch(() => {}); sb.adminInvites().then(x => setInv(x.filter(i => i.status === "pending"))).catch(() => {}); sb.adminProfiles().then(setProfiles).catch(() => {}); }, []);
  const K = ({ v, l, onClick }) => <div className="card kpi" onClick={onClick} style={onClick ? { cursor: "pointer" } : null}><b>{v ?? "—"}</b><span>{l}</span></div>;
  return <>
    <H title="Panoramica" sub={`Ciao ${me?.name || ""}, ecco l'alveare oggi.`} />
    <Err e={err} />
    <div className="grid">
      <K v={o?.api} l="api registrate" onClick={() => go("bees")} /><K v={o?.api_7g} l="nuove negli ultimi 7 giorni" />
      <K v={o?.cieli} l="cieli pubblicati" onClick={() => go("reels")} /><K v={o?.cieli_24h} l="cieli nelle ultime 24 ore" />
      <K v={o?.segnalazioni_aperte} l="segnalazioni aperte" onClick={() => go("flags")} /><K v={o?.sospese} l="api sospese" />
      <K v={o?.eventi_30g} l="eventi negli ultimi 30 giorni" onClick={() => go("events")} /><K v={o?.admin} l="amministratori" onClick={() => go("admins")} />
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 18 }}>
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
function Bees({ me, toast, openChat, go }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [q, setQ] = useState(""), [filter, setFilter] = useState("all");
  const [edit, setEdit] = useState(null), [ban, setBan] = useState(null), [del, setDel] = useState(null), [promo, setPromo] = useState(null);
  const [invites, setInvites] = useState([]);
  const load = () => { sb.adminProfiles().then(setRows).catch(setErr); sb.adminInvites().then(setInvites).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const pending = useMemo(() => new Set(invites.filter(i => i.status === "pending").map(i => i.to_user)), [invites]);
  const list = useMemo(() => (rows || []).filter(p => {
    const s = (p.name + " " + (p.city || "") + " " + (p.email || "")).toLowerCase(); if (q && !s.includes(q.toLowerCase())) return false;
    if (filter === "banned") return p.banned_until && new Date(p.banned_until) > new Date();
    if (filter === "admin") return p.is_admin; if (filter === "new") return p.created_at && Date.now() - new Date(p.created_at) < 7 * 86400000; return true;
  }), [rows, q, filter]);
  const act = async (fn, msg) => { try { await fn(); toast(msg); load(); } catch (e) { alert("Errore: " + (e?.message || e)); } };
  return <>
    <H title="Api" sub={rows ? `${rows.length} api nell'alveare` : "Carico…"} right={<div style={{ display: "flex", gap: 8 }}>
      <input placeholder="Cerca nome, città, email…" value={q} onChange={e => setQ(e.target.value)} style={{ width: 240 }} />
      <select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Tutte</option><option value="new">Nuove (7 giorni)</option><option value="banned">Sospese</option><option value="admin">Amministratori</option></select>
    </div>} />
    <Err e={err} />
    <div className="card" style={{ overflow: "auto", maxHeight: "calc(100vh - 170px)" }}><table>
      <thead><tr><th>Ape</th><th>Email</th><th>Città</th><th>Cieli</th><th>Ultimo cielo</th><th>Iscritta</th><th>Stato</th><th></th></tr></thead>
      <tbody>{list.map(p => { const banned = p.banned_until && new Date(p.banned_until) > new Date(); return <tr key={p.id}>
        <td><div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => go("bee/" + p.id)} title="Apri la scheda"><Ava p={p} /><div><div style={{ fontWeight: 600 }}>{p.name}{p.id === me.id && <span className="muted"> (tu)</span>}</div><div className="muted" style={{ fontSize: 11 }}>scheda →</div></div></div></td>
        <td className="muted" style={{ fontSize: 12.5 }}>{p.email || "—"}</td><td>{p.city || "—"}</td><td>{p.posts_count}</td>
        <td className="muted">{p.last_post_at ? ago(p.last_post_at) + " fa" : "—"}</td><td className="muted">{p.created_at ? fmt(p.created_at).slice(0, 8) : "—"}</td>
        <td>{p.is_admin && <span className="tag h">admin</span>} {banned && <span className="tag r" title={p.ban_reason || ""}>sospesa fino al {fmt(p.banned_until)}</span>} {pending.has(p.id) && <span className="tag b">invito inviato</span>}</td>
        <td style={{ whiteSpace: "nowrap" }}>
          <button className="btn s p" onClick={() => go("bee/" + p.id)}>Scheda</button>{" "}
          <button className="btn s" onClick={() => openChat(p)}>Scrivi</button>{" "}
          <button className="btn s" onClick={() => setEdit({ ...p })}>Correggi</button>{" "}
          {banned ? <button className="btn s" onClick={() => act(() => sb.banUser(p.id, null, null), "Sospensione tolta")}>Riattiva</button> : <button className="btn s" onClick={() => setBan({ p, days: 7, reason: "" })}>Sospendi</button>}{" "}
          {!p.is_admin && !pending.has(p.id) && <button className="btn s" onClick={() => setPromo(p)}>Rendi admin</button>}
          {p.is_admin && p.id !== me.id && <button className="btn s" onClick={() => { if (confirm(`Togliere il ruolo di amministratore a ${p.name}?`)) act(() => sb.adminSetAdmin(p.id, false), "Ruolo tolto"); }}>Togli admin</button>}{" "}
          {p.id !== me.id && <button className="btn s d" onClick={() => setDel(p)}>Elimina</button>}
        </td>
      </tr>; })}</tbody>
    </table>{rows && list.length === 0 && <div className="muted" style={{ padding: 20 }}>Nessuna ape corrisponde.</div>}</div>
    {edit && <Confirm title="Correggi l'ape" label="Salva" onClose={() => setEdit(null)} onOk={() => act(async () => { await sb.adminUpdateProfile(edit.id, { name: edit.name.trim(), city: edit.city || "" }); setEdit(null); }, "Profilo corretto")}>
      <label className="muted" style={{ fontSize: 12 }}>Nome</label><input value={edit.name || ""} onChange={e => setEdit({ ...edit, name: e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }} />
      <label className="muted" style={{ fontSize: 12 }}>Città</label><input value={edit.city || ""} onChange={e => setEdit({ ...edit, city: e.target.value })} style={{ width: "100%", marginTop: 4 }} />
    </Confirm>}
    {ban && <Confirm title={`Sospendi ${ban.p.name}`} text="L'ape non potrà pubblicare né scrivere fino alla data indicata. Vede il motivo nell'app." label="Sospendi" danger onClose={() => setBan(null)}
      onOk={() => act(async () => { await sb.banUser(ban.p.id, new Date(Date.now() + ban.days * 86400000).toISOString(), ban.reason || null); setBan(null); }, "Ape sospesa")}>
      <label className="muted" style={{ fontSize: 12 }}>Durata</label><select value={ban.days} onChange={e => setBan({ ...ban, days: +e.target.value })} style={{ width: "100%", margin: "4px 0 10px" }}>{[1, 3, 7, 30, 90, 365].map(d => <option key={d} value={d}>{d} {d === 1 ? "giorno" : "giorni"}</option>)}</select>
      <label className="muted" style={{ fontSize: 12 }}>Motivo (facoltativo)</label><input value={ban.reason} onChange={e => setBan({ ...ban, reason: e.target.value })} style={{ width: "100%", marginTop: 4 }} placeholder="Es. foto non meteo ripetute" />
    </Confirm>}
    {del && <Confirm title={`Elimina ${del.name}`} text="Elimina l'account, i cieli, i messaggi e tutto il resto. Non si torna indietro." label="Elimina definitivamente" danger onClose={() => setDel(null)} onOk={() => act(async () => { await sb.adminDeleteUser(del.id); setDel(null); }, "Ape eliminata")} />}
    {promo && <Confirm title={`Proporre ${promo.name} come amministratore?`} text="L'ape riceverà la proposta nell'app e diventerà amministratore solo se accetta. Puoi ritirare l'invito finché non risponde." label="Invia la proposta" onClose={() => setPromo(null)} onOk={() => act(async () => { await sb.adminInvite(promo.id); setPromo(null); }, "Proposta inviata")} />}
    {invites.some(i => i.status === "pending") && <div className="card" style={{ padding: 14, marginTop: 14 }}><div style={{ fontWeight: 700, marginBottom: 6 }}>Inviti in attesa</div>{invites.filter(i => i.status === "pending").map(i => { const p = (rows || []).find(x => x.id === i.to_user); return <div key={i.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderTop: `1px solid ${LINE}` }}><span>{p?.name || i.to_user}</span><span className="muted" style={{ fontSize: 12 }}>· {fmt(i.created_at)}</span><button className="btn s" style={{ marginLeft: "auto" }} onClick={() => act(() => sb.adminRevokeInvite(i.id), "Invito ritirato")}>Ritira</button></div>; })}</div>}
  </>;
}

// ── Cieli (reel) ──────────────────────────────────────────────────────────────
function Reels({ toast }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [q, setQ] = useState(""), [edit, setEdit] = useState(null), [del, setDel] = useState(null), [award, setAward] = useState(null), [big, setBig] = useState(null);
  const [pending, setPending] = useState(false);   // 14.85: vista «in attesa di verifica» (cieli nati senza verdetto, archiviati dal gate del server)
  const load = () => (pending ? sb.adminPendingPosts(300) : sb.adminPosts(300)).then(r => { setRows(r); setErr(null); }).catch(setErr);
  useEffect(() => { setRows(null); load(); }, [pending]);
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
          {sb.adminSetArchived && (p.archived_at ? <button className="btn s" title="Torna visibile nel feed e nel radar" onClick={() => act(() => sb.adminSetArchived(p.id, false), "Cielo riattivato")}>Riattiva</button> : <button className="btn s" title="Esce da feed e radar, resta nello storico dell'ape" onClick={() => act(() => sb.adminSetArchived(p.id, true), "Cielo archiviato")}>Archivia</button>)}{" "}
          <button className="btn s d" onClick={() => setDel(p)}>Elimina</button>
        </td>
      </tr>)}</tbody>
    </table></div>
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
function Support({ me, toast, initial, onConsumed }) {
  const [msgs, setMsgs] = useState(null), [err, setErr] = useState(null), [sel, setSel] = useState(null), [text, setText] = useState(""), [profiles, setProfiles] = useState([]);
  const endRef = useRef(null);
  const [partial, setPartial] = useState(null);
  const load = () => sb.adminSupportMessages().then(r => { setMsgs(r); setPartial(r.__partial || null); setErr(null); }).catch(setErr);
  useEffect(() => { load(); sb.getProfiles().then(setProfiles).catch(() => {}); const iv = setInterval(load, 20000); return () => clearInterval(iv); }, []);
  useEffect(() => { if (initial) { setSel({ id: initial.id, name: initial.name, avatar_url: initial.avatar_url }); onConsumed && onConsumed(); } }, [initial]);
  // un filo per ogni ape (non amministratore): tutti i suoi messaggi con qualunque admin
  const threads = useMemo(() => {
    const m = new Map();
    (msgs || []).forEach(x => { const other = x.from?.is_admin ? x.to : x.from; const oid = x.from?.is_admin ? x.to_user_id : x.from_user_id; if (!oid) return; if (other?.is_admin && x.from?.is_admin) return;
      const t = m.get(oid) || { id: oid, p: other, msgs: [], last: null, unread: 0 }; t.msgs.push(x); if (!t.last || x.created_at > t.last.created_at) t.last = x; if (!x.from?.is_admin && !x.read_at && !x.read) t.unread++; m.set(oid, t); });
    return [...m.values()].sort((a, b) => (b.last?.created_at || "").localeCompare(a.last?.created_at || ""));
  }, [msgs]);
  const cur = sel ? threads.find(t => t.id === sel.id) : null;
  const curMsgs = (cur?.msgs || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [curMsgs.length, sel?.id]);
  const send = async () => { if (!sel || !text.trim()) return; try { await sb.sendDirectMessage(sel.id, text.trim()); setText(""); toast("Risposta inviata"); load(); } catch (e) { alert("Errore: " + (e?.message || e)); } };
  return <>
    <H title="Assistenza" sub="Le chat delle api con gli amministratori. Rispondi da qui: l'ape riceve il messaggio nell'app, a tuo nome." right={<select value={sel?.id || ""} onChange={e => { const p = profiles.find(x => x.id === e.target.value); if (p) setSel(p); }}><option value="">Nuova chat con un'ape…</option>{profiles.map(p => <option key={p.id} value={p.id}>{p.name} · {p.city || ""}</option>)}</select>} />
    <Err e={err} />
    {partial && <div style={{ background: HONEY + "22", border: `1px solid ${HONEY}66`, color: HONEY2, borderRadius: 12, padding: "10px 12px", margin: "10px 0", fontSize: 13 }}>Vedi solo le tue chat: la funzione del server non risponde ({partial}). Lancia <b>beeweat-14.66-cruscotto.sql</b> in Supabase per vedere anche le chat degli altri amministratori.</div>}
    <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 14, height: "calc(100vh - 170px)" }}>
      <div className="card" style={{ overflow: "auto" }}>
        {threads.length === 0 && <div className="muted" style={{ padding: 16 }}>{msgs ? "Nessuna richiesta finora." : "Carico…"}</div>}
        {threads.map(t => <button key={t.id} className="nav" style={{ borderRadius: 0, padding: "12px 14px", borderBottom: `1px solid ${LINE}`, background: sel?.id === t.id ? NIGHT3 : "none", color: TXT }} onClick={() => setSel({ id: t.id, name: t.p?.name, avatar_url: t.p?.avatar_url })}>
          <Ava p={t.p} /><div style={{ flex: 1, minWidth: 0 }}><div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ fontWeight: 600 }}>{t.p?.name || "—"}</span><span className="muted" style={{ fontSize: 11 }}>{ago(t.last.created_at)}</span></div><div className="muted" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.last.from?.is_admin ? "Tu: " : ""}{t.last.text}</div></div>{t.unread > 0 && <span className="n">{t.unread}</span>}
        </button>)}
      </div>
      <div className="card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        {!sel ? <div className="muted" style={{ margin: "auto" }}>Scegli una chat a sinistra, o un'ape dal menu in alto.</div> : <>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: `1px solid ${LINE}` }}><Ava p={sel} /><b>{sel.name}</b></div>
          <div style={{ flex: 1, overflow: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
            {curMsgs.length === 0 && <div className="muted">Nessun messaggio ancora.</div>}
            {curMsgs.map(x => <div key={x.id} className={"msg " + (x.from?.is_admin ? "me" : "them")}>{x.text}<div style={{ fontSize: 10.5, opacity: .7, marginTop: 3 }}>{x.from?.is_admin ? (x.from_user_id === me.id ? "tu" : x.from?.name) + " · " : ""}{fmt(x.created_at)}</div></div>)}
            <div ref={endRef} />
          </div>
          <div style={{ display: "flex", gap: 8, padding: 12, borderTop: `1px solid ${LINE}` }}><textarea rows={2} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} placeholder="Scrivi la risposta… (Ctrl+Invio per inviare)" style={{ flex: 1, resize: "none" }} /><button className="btn p" onClick={send} disabled={!text.trim()}>Invia</button></div>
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
          {r.author && <button className="btn s d" onClick={() => { const d = prompt("Sospendere " + r.author.name + " per quanti giorni?", "7"); const n = +d; if (n > 0) act(async () => { await sb.banUser(r.author.id, new Date(Date.now() + n * 86400000).toISOString(), r.reason || "segnalazione"); await sb.adminResolveReport(r.id, "resolved", `ape sospesa ${n} g`); }, "Ape sospesa"); }}>Sospendi ape</button>}
        </>}</td>
      </tr>)}</tbody>
    </table>{rows && rows.length === 0 && <div className="muted" style={{ padding: 20 }}>Niente qui.</div>}</div>
    {big && <div className="modal" onClick={() => setBig(null)}><img src={big.image_url} alt="" style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 16 }} /></div>}
  </>;
}

// ── Eventi ────────────────────────────────────────────────────────────────────
function Events({ toast }) {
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
        <td style={{ whiteSpace: "nowrap" }}><button className="btn s" onClick={() => setEdit({ ...e })}>Correggi</button>{" "}<button className="btn s d" onClick={() => { if (confirm("Eliminare l'evento «" + e.title + "»?")) act(() => sb.deleteEvent(e.id), "Evento eliminato"); }}>Elimina</button></td>
      </tr>)}</tbody>
    </table>{rows && rows.length === 0 && <div className="muted" style={{ padding: 20 }}>Nessun evento.</div>}</div>
    {edit && <Confirm title="Correggi l'evento" label="Salva" onClose={() => setEdit(null)} onOk={() => act(async () => { await sb.updateEvent(edit.id, { title: edit.title, place: edit.place, description: edit.description, ends: edit.ends }); setEdit(null); }, "Evento corretto")}>
      {[["title", "Titolo"], ["place", "Luogo"], ["ends", "Fine (data/ora)"], ["description", "Descrizione"]].map(([k, l]) => <div key={k} style={{ marginBottom: 10 }}><label className="muted" style={{ fontSize: 12 }}>{l}</label>{k === "description" ? <textarea rows={3} value={edit[k] || ""} onChange={ev => setEdit({ ...edit, [k]: ev.target.value })} style={{ width: "100%", marginTop: 4 }} /> : <input value={edit[k] || ""} onChange={ev => setEdit({ ...edit, [k]: ev.target.value })} style={{ width: "100%", marginTop: 4 }} />}</div>)}
    </Confirm>}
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
function Admins({ me, toast }) {
  const [rows, setRows] = useState([]), [inv, setInv] = useState([]);
  const load = () => { sb.getAdmins().then(setRows).catch(() => {}); sb.adminInvites().then(setInv).catch(() => {}); };
  useEffect(() => { load(); }, []);
  return <>
    <H title="Amministratori" sub="Chi tiene in piedi l'alveare. Per aggiungerne uno: «Api» → «Rendi admin» → l'ape accetta nell'app." />
    <div className="card" style={{ maxWidth: 720 }}>{rows.map(p => <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderBottom: `1px solid ${LINE}` }}><Ava p={p} /><div style={{ flex: 1 }}><b>{p.name}</b>{p.id === me.id && <span className="muted"> (tu)</span>}<div className="muted" style={{ fontSize: 12 }}>{p.city || ""}</div></div>{p.id !== me.id && <button className="btn s" onClick={async () => { if (!confirm(`Togliere il ruolo a ${p.name}?`)) return; try { await sb.adminSetAdmin(p.id, false); toast("Ruolo tolto"); load(); } catch (e) { alert("Errore: " + (e?.message || e)); } }}>Togli ruolo</button>}</div>)}</div>
    <div className="card" style={{ maxWidth: 720, marginTop: 14, padding: 16 }}><div style={{ fontWeight: 700, marginBottom: 8 }}>Storico inviti</div>{inv.length === 0 ? <div className="muted">Nessun invito.</div> : inv.map(i => <div key={i.id} className="muted" style={{ fontSize: 13, padding: "6px 0", borderTop: `1px solid ${LINE}` }}>{fmt(i.created_at)} · <span className={"tag " + (i.status === "accepted" ? "g" : i.status === "pending" ? "h" : "")}>{{ pending: "in attesa", accepted: "accettato", declined: "rifiutato", revoked: "ritirato" }[i.status] || i.status}</span>{i.answered_at && ` · risposta ${fmt(i.answered_at)}`}</div>)}</div>
  </>;
}

// ── radice ────────────────────────────────────────────────────────────────────
const NAV = [["home", "Panoramica"], ["bees", "Api"], ["reels", "Cieli"], ["help", "Assistenza"], ["flags", "Segnalazioni"], ["events", "Eventi"], ["mega", "Megafono"], ["admins", "Amministratori"]];
function Admin() {
  const [state, setState] = useState("loading");   // loading | login | denied | ok
  const [me, setMe] = useState(null);
  const [view, setView] = useState(() => (location.hash || "#home").slice(1));
  const [toast, showToast] = useToast();
  const [openFlags, setOpenFlags] = useState(0);
  const [chatWith, setChatWith] = useState(null);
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
  if (state === "denied") return <><style>{CSS}</style><div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}><div className="card" style={{ padding: 26, maxWidth: 420, textAlign: "center" }}><Hex /><div style={{ fontWeight: 700, fontSize: 18, marginTop: 10 }}>Area riservata</div><div className="muted" style={{ marginTop: 6, lineHeight: 1.5 }}>Ciao {me?.name}: questo cruscotto è solo per gli amministratori dell'alveare.</div><button className="btn" style={{ marginTop: 16 }} onClick={async () => { await sb.logout(); setState("login"); }}>Esci</button></div></div></>;
  const page = { home: <Overview me={me} go={go} />, bees: <Bees me={me} toast={showToast} openChat={openChat} go={go} />, reels: <Reels toast={showToast} />, help: <Support me={me} toast={showToast} initial={chatWith} onConsumed={() => setChatWith(null)} />, flags: <Flags toast={showToast} />, events: <Events toast={showToast} />, mega: <Megaphone toast={showToast} />, admins: <Admins me={me} toast={showToast} /> }[view] || (view.startsWith("bee/") ? <BeeCard id={view.slice(4)} me={me} toast={showToast} go={go} openChat={openChat} /> : <Overview me={me} go={go} />);
  return <>
    <style>{CSS}</style>
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside className="side" style={{ width: 230, flexShrink: 0, borderRight: `1px solid ${LINE}`, padding: 16, display: "flex", flexDirection: "column", gap: 4, position: "sticky", top: 0, height: "100vh" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 8px 16px" }}><Hex /><div><div style={{ fontWeight: 700 }}>Beeweat</div><div className="muted" style={{ fontSize: 11.5 }}>Area riservata</div></div></div>
        {NAV.map(([k, l]) => <button key={k} className={"nav" + (view === k || (k === "bees" && view.startsWith("bee/")) ? " on" : "")} onClick={() => go(k)}><Icon n={k} /><span>{l}</span>{k === "flags" && openFlags > 0 && <span className="n">{openFlags}</span>}</button>)}
        <div style={{ marginTop: "auto", padding: 8, display: "flex", alignItems: "center", gap: 10 }}><Ava p={me} /><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis" }}>{me?.name}</div><div className="muted" style={{ fontSize: 11 }}>amministratore</div></div><button className="btn s" title="Esci" onClick={async () => { await sb.logout(); setState("login"); }}><Icon n="out" /></button></div>
        <a href="/" className="muted" style={{ fontSize: 12, padding: "0 8px 4px", textDecoration: "none" }}>← Torna all'app</a>
      </aside>
      <main style={{ flex: 1, minWidth: 0, padding: "22px 26px" }}>
        <div className="top-nav" style={{ display: "none", gap: 6, overflowX: "auto", marginBottom: 14 }}>{NAV.map(([k, l]) => <button key={k} className={"btn s" + (view === k ? " p" : "")} onClick={() => go(k)}>{l}</button>)}</div>
        {page}
      </main>
    </div>
    {toast && <div className="toast">{toast}</div>}
  </>;
}
createRoot(document.getElementById("root")).render(<Admin />);
