import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { VAPID_PUBLIC_KEY } from "./beeweat-config.js";
import { installTranslator, getLang, getLangChoice, setLangChoice } from "./beeweat-lang.js";   // 14.75: doppia lingua
const LOCALE = () => getLang() === "en" ? "en-GB" : "it-IT";   // 14.84: date e ore nella lingua scelta
const monthName = i => { const n = new Date(2000, i, 1).toLocaleDateString(LOCALE(), { month: "long" }); return n.charAt(0).toUpperCase() + n.slice(1); };
installTranslator();

// ─── PALETTE (dai mockup) ─────────────────────────────────────────────────────
const APP_VERSION = "15.25";
// 14.99 — dentro l'app iPhone (guscio Capacitor) le notifiche passano da Apple, non dal browser
const isNativeApp = () => { try { const C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform() && C.nativePromise); } catch (_) { return false; } };
// 15.09: l'app Android (guscio Capacitor): lì lo schermo passa sotto i tasti di sistema
const isAndroidApp = () => { try { const C = window.Capacitor; if (!isNativeApp()) return false; return (C.getPlatform && C.getPlatform() === "android") || /Android/i.test(navigator.userAgent || ""); } catch (_) { return false; } };
// ─── 15.16: BUON FUNZIONAMENTO ────────────────────────────────────────────────
// I problemi che le api incontrano arrivano da soli nell'Area riservata (Sistema), senza chiedere uno screenshot.
// Viaggiano: titolo, dettaglio tecnico, versione, tipo di telefono e schermata. Mai testi, foto o posizione.
const health = { server: null, screen: "", sent: new Map() };   // modulo Supabase, schermata aperta, problemi già segnalati
const platformName = () => isNativeApp() ? (isAndroidApp() ? "app Android" : "app iPhone") : /iPhone|iPad|iPod/i.test(navigator.userAgent) ? "web iPhone" : /Android/i.test(navigator.userAgent) ? "web Android" : "web computer";
// Esempio: reportProblem("avviso", "Messaggio non inviato", errore)
// kind: «avviso» = l'ape ha visto un messaggio · «guasto» = errore interno, l'app continua · «blocco» = schermata d'errore
function reportProblem(kind, title, err) {
  try {
    const detail = String(err?.message || err || "").replace(/[^\s@]+@[^\s@]+/g, "‹email›");
    if (!health.server?.isConfigured || !navigator.onLine) return;                                          // senza rete non è un guasto dell'app
    if (/ResizeObserver|Script error|AbortError|aborted|interrupted by|NotAllowedError/i.test(title + " " + detail)) return;   // rumore del browser
    if (Date.now() - (health.sent.get(title) || 0) < 10 * 60000 || health.sent.size >= 15) return;          // lo stesso al massimo ogni 10 minuti, 15 tipi per apertura
    health.sent.set(title, Date.now());
    health.server.callServer("bw_report_error", { p_kind: kind, p_title: title, p_detail: detail, p_version: APP_VERSION, p_platform: platformName(), p_screen: health.screen }).catch(() => {});
  } catch (_) {}   // chi segnala un errore non deve mai crearne un altro
}
if (typeof window !== "undefined") {
  window.addEventListener("error", e => { if (e.message) reportProblem("guasto", String(e.message).slice(0, 150), e.error?.stack || e.message); });
  window.addEventListener("unhandledrejection", e => reportProblem("guasto", String(e.reason?.message || e.reason || "promessa non gestita").slice(0, 150), e.reason?.stack || e.reason));
}
const urlB64ToU8 = b64 => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
};
// 14.34: tema notte (tavole del 14 ottobre). Miele solo per le azioni, blu elettrico per tutto il meteo.
const NIGHT   = "#0B1430";   // fondo
const NIGHT2  = "#141F45";   // card e pannelli
const NIGHT3  = "#1C2852";   // superfici rialzate, campi, pulsanti secondari
const HONEY   = "#F5B82E";   // azione principale, voce attiva, stelle
const HONEY2  = "#FFD166";   // miele chiaro (testo miele su fondo scuro)
const INK     = "#2A1A00";   // testo scuro sopra il miele
const ELEC    = "#2457D6";   // blu elettrico: meteo, Reel precedenti
const HBLUE   = NIGHT3;      // (nome storico) pulsanti e chip blu → superfici rialzate
const HBLUE2  = NIGHT2;      // (nome storico) card dentro la testata
const PANEL_A = NIGHT2;
const PANEL_B = NIGHT2;
const NAV     = NIGHT;       // barra inferiore
const NAVACT  = HONEY;       // voce menu attiva
const GREYP   = NIGHT2;
const ACCENT  = HONEY;
const BODY    = NIGHT;
const CARD    = NIGHT2;
const TXT      = "#FFFFFF";   // testo
const TXT2     = "#9DA7C4";   // testo secondario
const LINE      = "#26304F";  // bordi
const WHITE     = "#FFFFFF";
const RED       = "#F0565B";
const STAR      = HONEY;
const MIST      = "rgba(255,255,255,.10)";   // chip e pulsanti in vetro sopra le foto

// ─── ICONE METEO (linea bianca) ───────────────────────────────────────────────
const WIcon = ({ name, size = 30, color = WHITE, sw = 2 }) => {
  const p = { stroke: color, strokeWidth: sw, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  const sun = (
    <>
      <circle cx="12" cy="12" r="4.2" {...p} />
      {[...Array(8)].map((_, i) => {
        const a = (Math.PI / 4) * i, r1 = 7, r2 = 9.6;
        return <line key={i} x1={12 + r1 * Math.cos(a)} y1={12 + r1 * Math.sin(a)} x2={12 + r2 * Math.cos(a)} y2={12 + r2 * Math.sin(a)} {...p} />;
      })}
    </>
  );
  const paths = {
    sun,
    thermo: <><path d="M14 14.8V4a2 2 0 10-4 0v10.8a4.5 4.5 0 104 0z" {...p} /><line x1="12" y1="9" x2="12" y2="15" {...p} /></>,
    drop: <><path d="M9 3.5C6.5 7 5 9.5 5 12a4 4 0 008 0c0-2.5-1.5-5-4-8.5z" {...p} transform="translate(-1,1) scale(0.85)" /><path d="M16 9c-1.4 2-2.2 3.4-2.2 4.8a2.3 2.3 0 004.6 0c0-1.4-.8-2.8-2.4-4.8z" {...p} /></>,
    compass: <><circle cx="12" cy="12" r="9.2" {...p} /><polygon points="12,5.5 14.8,13 12,11.4 9.2,13" fill={color} stroke="none" /></>,
    chat: <><path d="M21 11.5a8 8 0 01-11.6 7.1L4 20l1.4-5.4A8 8 0 1121 11.5z" {...p} /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", flexShrink: 0 }}>{paths[name]}</svg>;
};

// ─── ICONE NAV / UI ───────────────────────────────────────────────────────────
const NavIcon = ({ name, size = 24, color = WHITE, sw = 1.9 }) => {
  const p = { stroke: color, strokeWidth: sw, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  const hexPts = (cx, cy, r) => [...Array(6)].map((_, i) => { const a = Math.PI / 180 * (60 * i - 90); return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  const paths = {
    vicini: <><path d="M12 21s7-6.3 7-11a7 7 0 10-14 0c0 4.7 7 11 7 11z" {...p} /><circle cx="12" cy="10" r="2.4" {...p} /></>,
    preferiti: <><polygon points={hexPts(12, 12, 9)} {...p} />{[...Array(6)].map((_, i) => { const a = Math.PI / 180 * (60 * i - 90); return <line key={i} x1={12 + 5 * Math.cos(a)} y1={12 + 5 * Math.sin(a)} x2={12 + 9 * Math.cos(a)} y2={12 + 9 * Math.sin(a)} {...p} />; })}<polygon points={hexPts(12, 12, 4)} fill={color} stroke="none" /></>,
    feed: <><rect x="3" y="4" width="18" height="5" rx="1.5" {...p} /><rect x="3" y="12" width="18" height="8" rx="1.5" {...p} /></>,
    eventi: <><rect x="5" y="3" width="14" height="18" rx="2" {...p} /><line x1="8.5" y1="8" x2="15.5" y2="8" {...p} /><line x1="8.5" y1="12" x2="15.5" y2="12" {...p} /><line x1="8.5" y1="16" x2="13" y2="16" {...p} /></>,
    contatti: <><circle cx="9" cy="8" r="3.2" {...p} /><path d="M3.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5" {...p} /><circle cx="17" cy="7.5" r="2.5" {...p} /><path d="M16 14.6c2.6.2 4.5 2.1 4.5 4.9" {...p} /></>,
    camera: <><rect x="2" y="7" width="20" height="14" rx="3" {...p} /><circle cx="12" cy="14" r="3.4" {...p} /><path d="M8 7V5a1 1 0 011-1h6a1 1 0 011 1v2" {...p} /></>,
    plus: <><line x1="12" y1="5" x2="12" y2="19" {...p} /><line x1="5" y1="12" x2="19" y2="12" {...p} /></>,
    back: <><path d="M15 18l-6-6 6-6" {...p} /></>,
    check: <><polyline points="20 6 9 17 4 12" {...p} /></>,
    star: <polygon points="12,2.5 15,9 22,9.7 16.8,14.5 18.3,21.5 12,17.8 5.7,21.5 7.2,14.5 2,9.7 9,9" stroke={color} strokeWidth={sw} fill="none" />,
    starFill: <polygon points="12,2.5 15,9 22,9.7 16.8,14.5 18.3,21.5 12,17.8 5.7,21.5 7.2,14.5 2,9.7 9,9" fill={STAR} stroke="none" />,
    starSolid: <polygon points="12,2.5 15,9 22,9.7 16.8,14.5 18.3,21.5 12,17.8 5.7,21.5 7.2,14.5 2,9.7 9,9" fill={color} stroke="none" />,   // 14.42: piena, nel colore chiesto
    commentFill: <path d="M21 11.5a8 8 0 01-11.6 7.1L4 20l1.4-5.4A8 8 0 1121 11.5z" fill={color} stroke="none" />,
    pinFill: <><path d="M12 21s7-6.3 7-11a7 7 0 10-14 0c0 4.7 7 11 7 11z" fill={color} stroke="none" /><circle cx="12" cy="10" r="2.4" fill={NIGHT} stroke="none" /></>,
    send: <><line x1="22" y1="2" x2="11" y2="13" {...p} /><polygon points="22,2 15,22 11,13 2,9" {...p} /></>,
    flip: <><path d="M1 4v6h6M23 20v-6h-6" {...p} /><path d="M20.5 9A9 9 0 005.6 5.6L1 10M23 14l-4.6 4.4A9 9 0 013.5 15" {...p} /></>,
    grid: <><rect x="4" y="4" width="16" height="16" rx="2" {...p} /><line x1="9.3" y1="4" x2="9.3" y2="20" {...p} /><line x1="14.7" y1="4" x2="14.7" y2="20" {...p} /><line x1="4" y1="9.3" x2="20" y2="9.3" {...p} /><line x1="4" y1="14.7" x2="20" y2="14.7" {...p} /></>,
    edit: <><path d="M17 3a2.4 2.4 0 013.4 3.4L8 18.8 3 20l1.2-5L17 3z" {...p} /></>,
    trash: <><polyline points="3 6 5 6 21 6" {...p} /><path d="M19 6v13a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" {...p} /><line x1="10" y1="11" x2="10" y2="16.5" {...p} /><line x1="14" y1="11" x2="14" y2="16.5" {...p} /></>,
    capture: <><circle cx="12" cy="12" r="8" {...p} /><circle cx="12" cy="12" r="3" fill={color} stroke="none" /></>,
    pin: <><path d="M12 21s7-6.3 7-11a7 7 0 10-14 0c0 4.7 7 11 7 11z" {...p} /><circle cx="12" cy="10" r="2.4" {...p} /></>,
    eye: <><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" {...p} /><circle cx="12" cy="12" r="3.2" {...p} /></>,
    locate: <><circle cx="12" cy="12" r="3" {...p} /><circle cx="12" cy="12" r="8" {...p} /><line x1="12" y1="1" x2="12" y2="4" {...p} /><line x1="12" y1="20" x2="12" y2="23" {...p} /><line x1="1" y1="12" x2="4" y2="12" {...p} /><line x1="20" y1="12" x2="23" y2="12" {...p} /></>,
    logout: <><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" {...p} /></>,
    comment: <><path d="M21 11.5a8 8 0 01-11.6 7.1L4 20l1.4-5.4A8 8 0 1121 11.5z" {...p} /></>,
    heart: <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" {...p} />,
    heartFill: <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#EF4D6A" stroke="none" />,
    search: <><circle cx="11" cy="11" r="7" {...p} /><line x1="16.5" y1="16.5" x2="21" y2="21" {...p} /></>,
    close: <><line x1="6" y1="6" x2="18" y2="18" {...p} /><line x1="18" y1="6" x2="6" y2="18" {...p} /></>,
    groups: <><circle cx="8" cy="8" r="3.3" {...p} /><path d="M2.5 20c0-3.3 2.6-5.6 5.5-5.6 1.5 0 2.9.6 3.9 1.6" {...p} /><line x1="18" y1="5" x2="18" y2="11" {...p} /><line x1="15" y1="8" x2="21" y2="8" {...p} /></>,
    bell: <><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" {...p} /><path d="M13.7 21a2 2 0 01-3.4 0" {...p} /></>,
    chevron: <><path d="M9 6l6 6-6 6" {...p} /></>,
    party: <><path d="M4 20l5-14 9 9z" {...p} /><path d="M14 4l1 2M19 5l-2 2M20 11h-2M9 6l4 1" {...p} /></>,   // 14.61: categorie social
    disco: <><circle cx="12" cy="13" r="7" {...p} /><path d="M12 6V3M5 13h14M12 6v14M7.5 8.5c3 2 6 2 9 0M7.5 17.5c3-2 6-2 9 0" {...p} /></>,
    ribbon: <><circle cx="12" cy="9" r="5" {...p} /><path d="M9 13l-2 8 5-3 5 3-2-8" {...p} /></>,
    music: <><path d="M9 18V6l10-2v12" {...p} /><circle cx="6.5" cy="18" r="2.5" {...p} /><circle cx="16.5" cy="16" r="2.5" {...p} /></>,
    cocktail: <><path d="M4 4h16l-8 9z" {...p} /><path d="M12 13v7M8 20h8M8 8h8" {...p} /></>,
    theater: <><path d="M3 5c3 1.5 6 1.5 9 0v7a4.5 4.5 0 01-9 0z" {...p} /><path d="M12 9c3 1.5 6 1.5 9 0v7a4.5 4.5 0 01-9 0z" {...p} /><path d="M5.5 8.5h1M9 8.5h1M14.5 12.5h1M18 12.5h1" {...p} /></>,
    tent: <><path d="M3 20h18L12 4z" {...p} /><path d="M12 20v-6M8 20l4-6 4 6" {...p} /></>,
    ball: <><circle cx="12" cy="12" r="9" {...p} /><path d="M12 3v18M3 12h18M6 6c3 3 9 3 12 0M6 18c3-3 9-3 12 0" {...p} /></>,
    food: <><path d="M5 3v7a2.5 2.5 0 005 0V3M7.5 3v18" {...p} /><path d="M17.5 3c-2.5 1-3.5 4-3.5 7v3h3.5v8" {...p} /></>,
    flag: <><line x1="5" y1="21" x2="5" y2="4" {...p} /><path d="M5 4.5h12l-2.3 3.5L17 11.5H5z" {...p} /></>,
    beecast: <><path d="M12 3.2l6.2 3.6v7.2L12 17.6l-6.2-3.6V6.8z" {...p} /><line x1="12" y1="17.6" x2="12" y2="21" {...p} /><line x1="5.8" y1="6.8" x2="3" y2="5.2" {...p} /><line x1="18.2" y1="6.8" x2="21" y2="5.2" {...p} /></>,
    clock: <><circle cx="12" cy="12" r="9" {...p} /><polyline points="12,7 12,12 16,14" {...p} /></>,
    // 14.34: set unico a tratto per la nuova grafica
    radar: <><circle cx="12" cy="12" r="9" {...p} /><circle cx="12" cy="12" r="4" {...p} /><path d="M12 3v3M12 18v3" {...p} /></>,
    cast: <><path d="M4 17a8 8 0 0 1 16 0" {...p} /><path d="M8 17a4 4 0 0 1 8 0" {...p} /><circle cx="12" cy="17" r="1" fill={color} stroke="none" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" {...p} /><path d="M3 10h18M8 3v4M16 3v4" {...p} /></>,
    globe: <><circle cx="12" cy="12" r="9" {...p} /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" {...p} /></>,
    bee: <><ellipse cx="12" cy="14" rx="4.5" ry="6" {...p} /><path d="M9 12h6M8.5 16h7M12 8V5M10 5l2-2 2 2" {...p} /><path d="M7.5 11c-4-2-5-6-2-6s4 3 2 6zM16.5 11c4-2 5-6 2-6s-4 3-2 6z" {...p} /></>,
    share: <><circle cx="18" cy="5" r="2.6" {...p} /><circle cx="6" cy="12" r="2.6" {...p} /><circle cx="18" cy="19" r="2.6" {...p} /><path d="M8.3 10.7l7.4-4.3M8.3 13.3l7.4 4.3" {...p} /></>,   // 14.69: tre punti collegati
    trophy: <><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v3M8 20h8M9 17h6" {...p} /></>,
    crown: <><path d="M3 18h18M3 18L2 8l5 4 5-7 5 7 5-4-1 10" {...p} /></>,
    sunset: <><path d="M4 17h16M7 17a5 5 0 0 1 10 0M12 4v3M5 8l2 2M19 8l-2 2M2 21h20" {...p} /></>,
    cloud: <><path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 18z" {...p} /></>,
    waves: <><path d="M2 10c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" {...p} /></>,
    rain: <><path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3" {...p} /></>,
    bolt: <><path d="M13 2L5 13h6l-1 9 9-12h-6z" {...p} /></>,
    wind: <><path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 18h8a2 2 0 1 1-2 2" {...p} /></>,
    storm: <><path d="M7 14h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 14zM13 14l-3 5h4l-3 4" {...p} /></>,
    bag: <><path d="M6 9a6 6 0 0 1 12 0v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM9 9V6a3 3 0 0 1 6 0v3M8 14h8" {...p} /></>,
    warn: <><path d="M12 3l10 18H2zM12 10v5M12 18v.5" {...p} /></>,
    hexplus: <><polygon points={hexPts(12, 12, 10)} fill={HONEY} stroke="none" /><path d="M8.5 12h7M12 8.5v7" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" /></>,
    sun: <><circle cx="12" cy="12" r="4" {...p} /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" {...p} /></>,
    snow: <><path d="M12 3v18M3 12h18M6 6l12 12M18 6L6 18" {...p} /></>,
    fog: <><path d="M4 9h16M3 13h18M5 17h14" {...p} /></>,
    thermo: <><path d="M14 14.8V4a2 2 0 10-4 0v10.8a4.5 4.5 0 104 0z" {...p} /><line x1="12" y1="9" x2="12" y2="15" {...p} /></>,
    download: <><path d="M12 3v12M7 10l5 5 5-5M4 21h16" {...p} /></>,
    undo: <><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" {...p} /></>,
    motion: <><rect x="3" y="6" width="13" height="12" rx="2.5" {...p} /><path d="M16 10.5l5-2.5v8l-5-2.5" {...p} /></>,   // 14.80: cielo in movimento (videocamera a tratto)
    play: <><path d="M8 5.5v13l10-6.5z" {...p} /></>,
    block: <><circle cx="12" cy="12" r="8.5" {...p} /><line x1="6" y1="6" x2="18" y2="18" {...p} /></>,   // 14.81: blocca utente
    shield: <><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z" {...p} /><path d="M9.5 12l1.8 1.8L15 10" {...p} /></>,
    doc: <><path d="M7 3h7l5 5v13H7z" {...p} /><path d="M14 3v5h5M10 13h6M10 17h6" {...p} /></>,
    gear:<><circle cx="12" cy="12" r="3.2" {...p} /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" {...p} /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", flexShrink: 0 }}>{paths[name]}</svg>;
};

// ─── LOGO ───────────────────────────────────────────────────────────────────
function BeeweatLogo({ size = 150 }) {
  const cx = 100, cy = 100;
  const sat = [[100, 38], [154, 69], [154, 131], [100, 162], [46, 131], [46, 69]];
  const hex = (cx, cy, r) => { let d = ""; for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 90); d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1); } return d + "Z"; };
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ display: "block", filter: `drop-shadow(0 10px 24px ${HBLUE}55)` }}>
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#3B7DD8" /><stop offset="100%" stopColor="#1B4E96" /></linearGradient>
        <linearGradient id="honey" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFE08A" /><stop offset="100%" stopColor="#F2A63C" /></linearGradient>
        <radialGradient id="sun" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.9" /><stop offset="100%" stopColor="#FFE9A8" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="4" y="4" width="192" height="192" rx="44" fill="url(#bg)" />
      <circle cx={cx} cy={cy} r="70" fill="url(#sun)" />
      {sat.map((s, i) => <line key={i} x1={cx} y1={cy} x2={s[0]} y2={s[1]} stroke="#7FC6F0" strokeWidth="3.5" strokeLinecap="round" />)}
      {sat.map((s, i) => <path key={"h" + i} d={hex(s[0], s[1], 13)} fill="url(#honey)" />)}
      <path d={hex(cx, cy, 39)} fill="url(#honey)" />
      <path d={hex(cx, cy, 39)} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
    </svg>
  );
}
const FacebookIcon = ({ size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="#fff"><path d="M22 12a10 10 0 10-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0022 12z" /></svg>;
const GoogleIcon = ({ size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0012 23z" /><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 010-4.2V7.06H2.18a11 11 0 000 9.88l3.66-2.84z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" /></svg>;
const MailIcon = ({ size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></svg>;
const AppleIcon = ({ size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="#fff"><path d="M16.36 12.78c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.71-3.19-1.73-1.36-.14-2.65.8-3.34.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.62 1.1 8.79.73 1.06 1.6 2.25 2.74 2.21 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.71.71 2.88.69 1.19-.02 1.94-1.08 2.67-2.15.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.32-.89-2.34-3.53zM14.13 6.13c.61-.74 1.02-1.77.91-2.79-.88.04-1.94.59-2.57 1.32-.56.65-1.06 1.7-.93 2.7.98.08 1.98-.5 2.59-1.23z" /></svg>;

// ─── AVATAR (emoji o immagine) ────────────────────────────────────────────────
// ── Gradi dell'alveare: una stella ogni 20 post vivi ─────────────────────────
const STAR_STEP = 20;
const beeStars = n => Math.min(5, Math.floor((n || 0) / STAR_STEP));
const BEE_RANKS = ["New Bee", "Scout Bee", "Worker Bee", "Guard Bee", "Royal Bee", "Queen Bee"];
const beeRank = n => BEE_RANKS[beeStars(n)];

function UserAvatar({ src, size = 44, ring = true, stars = 0 }) {
  const isImg = typeof src === "string" && (src.startsWith("data:") || src.startsWith("http"));
  const common = { width: size, height: size, borderRadius: "50%", flexShrink: 0, border: ring ? `2px solid ${LINE}` : "none" };
  if (stars > 0) {
    const inner = isImg
      ? <img src={src} alt="" style={{ ...common, objectFit: "cover", display: "block" }} />
      : <div style={{ ...common, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.55, background: "linear-gradient(135deg,#1C2852,#141F45)" }}>{src}</div>;
    return (
      <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
        {inner}
        <div title={`${beeRank(stars * STAR_STEP)} · ${stars} ${stars === 1 ? "stella" : "stelle"}`}
          style={{ position: "absolute", right: -2, bottom: -2, background: CARD, color: TXT, borderRadius: 9, padding: size >= 56 ? "1px 6px" : "0 4px", fontSize: Math.max(8.5, size * 0.2), fontWeight: 700, lineHeight: 1.5, border: `1.5px solid ${HONEY}`, boxShadow: "0 1px 4px rgba(0,0,0,.18)", fontFamily: "'Inter',sans-serif", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 1 }}>
          <span style={{ color: ACCENT }}>★</span>{stars}
        </div>
      </div>
    );
  }
  if (isImg) return <img src={src} alt="" style={{ ...common, objectFit: "cover", display: "block" }} />;
  return <div style={{ ...common, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.55, background: "linear-gradient(135deg,#1C2852,#141F45)" }}>{src || <NavIcon name="contatti" size={size * 0.55} color={TXT} />}</div>;
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const CITY = "Sorrento";
const WEATHER = { condition: "☀️ Sereno", temp: "24°", hi: "26°", lo: "19°", humidity: "73%", wind: "NNW" };
// Codici meteo WMO (standard Open-Meteo) → emoji + etichetta italiana
const WMO = c => {
  if (c === 0) return { e: "☀️", l: "Sereno" };
  if (c <= 2) return { e: "⛅", l: "Poco nuvoloso" };
  if (c === 3) return { e: "☁️", l: "Coperto" };
  if (c === 45 || c === 48) return { e: "🌫️", l: "Nebbia" };
  if (c <= 57) return { e: "🌦️", l: "Pioviggine" };
  if (c <= 67) return { e: "🌧️", l: "Pioggia" };
  if (c <= 77) return { e: "🌨️", l: "Neve" };
  if (c <= 82) return { e: "🌦️", l: "Rovesci" };
  if (c <= 86) return { e: "🌨️", l: "Neve" };
  return { e: "⛈️", l: "Temporale" };
};
const moonPhase = () => {
  const synodic = 29.530588853;
  const days = (Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  const age = ((days % synodic) + synodic) % synodic;
  const idx = Math.round(age / (synodic / 8)) % 8;
  const phases = [["🌑", "Luna nuova"], ["🌒", "Crescente"], ["🌓", "Primo quarto"], ["🌔", "Gibbosa cresc."], ["🌕", "Luna piena"], ["🌖", "Gibbosa cal."], ["🌗", "Ultimo quarto"], ["🌘", "Calante"]];
  return { e: phases[idx][0], l: phases[idx][1] };
};
// Data+ora dei post: "oggi · 16:37", "ieri · 09:12", "31/07 · 18:45"
const fmtPostTime = ts => {
  const d = new Date(ts), now = new Date();
  const time = d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return "oggi · " + time;
  const yest = new Date(now); yest.setDate(now.getDate() - 1);
  if (d.toDateString() === yest.toDateString()) return "ieri · " + time;
  return d.toLocaleDateString(LOCALE(), { day: "2-digit", month: "2-digit" }) + " · " + time;
};
// Rintocco Beeweat per il banner in-app (doppia nota, sintetizzata al volo)
let _bwAudio = null;
const playChime = () => {
  try {
    _bwAudio = _bwAudio || new (window.AudioContext || window.webkitAudioContext)();
    if (_bwAudio.state === "suspended") _bwAudio.resume();
    const t = _bwAudio.currentTime;
    [[880, 0], [1318.5, 0.13]].forEach(([f, off]) => {
      const o = _bwAudio.createOscillator(), g = _bwAudio.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + off);
      g.gain.exponentialRampToValueAtTime(0.16, t + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.34);
      o.connect(g); g.connect(_bwAudio.destination);
      o.start(t + off); o.stop(t + off + 0.38);
    });
  } catch (_) {}
};
// Distanza (km) e direzione (gradi) tra due coordinate — matematica del grande cerchio
// ── Privacy della posizione: sul server arriva sempre e solo la zona (~1 km), mai il punto esatto ──
const blurCoords = (lat, lng) => ({ lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 });
// Posizione approssimativa dalla rete (api/geo.js su Vercel legge la città dall'indirizzo IP): niente permessi, niente popup
const fetchNetGeo = async () => {
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch("/api/geo", { signal: ctrl.signal, cache: "no-store" }); clearTimeout(t);
    if (!r.ok || r.status === 204) return null;
    const j = await r.json();
    if (!Number.isFinite(+j?.lat) || !Number.isFinite(+j?.lng)) return null;
    return { lat: +j.lat, lng: +j.lng, city: j.city || "", approx: true };
  } catch (_) { return null; }
};
const haversine = (a, b) => {
  const R = Math.PI / 180;
  const dLat = (b.lat - a.lat) * R, dLng = (b.lng - a.lng) * R;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};
// 14.83: un evento è vivo finché non è passata la sua scadenza; una scadenza scritta come sola data vale fino alla fine di quel giorno (ora locale)
// 15.13: la data dell'evento (non quella di pubblicazione); chi non ne ha una resta in coda, nell'ordine di prima
const evWhen = e => { const t = e && e.startsAt ? new Date(e.startsAt).getTime() : NaN; return isNaN(t) ? 8.64e15 : t; };
const eventAlive = e => { if (!e || !e.ends) return true; const end = /^\d{4}-\d{2}-\d{2}$/.test(e.ends) ? new Date(e.ends + "T23:59:59") : new Date(e.ends); return isNaN(end) ? true : end.getTime() >= Date.now(); };
// 14.85: i seguiti sono {uid, name}: si confronta per id quando c'è, per nome solo come ripiego (dati senza id)
const isFol = (list, who) => { if (!list || !who) return false; const uid = who.uid || who.id || null, name = who.user || who.name || null; return list.some(f => (uid && f.uid === uid) || (!uid && name && f.name === name) || (!f.uid && name && f.name === name)); };
const bearingDeg = (a, b) => {
  const R = Math.PI / 180;
  const y = Math.sin((b.lng - a.lng) * R) * Math.cos(b.lat * R);
  const x = Math.cos(a.lat * R) * Math.sin(b.lat * R) - Math.sin(a.lat * R) * Math.cos(b.lat * R) * Math.cos((b.lng - a.lng) * R);
  return Math.round((Math.atan2(y, x) / R + 360) % 360);
};
// "capri" e "Capri" sono lo stesso posto: normalizzazione con iniziali maiuscole
const titleCase = s => (s || "").trim().replace(/\S+/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase());
// Geocodifica inversa: coordinate → nome città (per battezzare i post col posto vero)
// Memoria per punto (~100 m): lo stesso posto non si chiede due volte ai motori (meno rifiuti per troppe richieste)
const REVERSE_CACHE = new Map();
const reverseCity = (lat, lng) => {
  const key = (+lat).toFixed(3) + "," + (+lng).toFixed(3);
  if (REVERSE_CACHE.has(key)) return REVERSE_CACHE.get(key);
  const p = reverseCityRaw(...key.split(",")).then(   // 15.23: escono solo le coordinate arrotondate a ~100 m, mai il punto esatto. Esempio: 40.551234 → 40.551
    n => { if (!n) REVERSE_CACHE.delete(key); return n; }, () => { REVERSE_CACHE.delete(key); return null; });
  REVERSE_CACHE.set(key, p);
  return p;
};
// 14.73: prima OpenStreetMap (conosce i comuni italiani: Piano di Sorrento è Piano di Sorrento), poi Photon,
// e solo per ultimo BigDataCloud, che sulla costiera rispondeva «Positano» a chilometri di distanza.
const _fetchT = (url, ms = 6000) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return fetch(url, { signal: c.signal }).finally(() => clearTimeout(t)); };
const reverseCityRaw = async (lat, lng) => {
  try {   // 1 · OpenStreetMap (Nominatim): il comune
    const r3 = await _fetchT(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&lat=${lat}&lon=${lng}&accept-language=it`);
    const j3 = await r3.json();
    const a = j3?.address || {};
    const n3 = a.city || a.town || a.village || a.municipality || null;
    if (n3) return n3;
  } catch (_) {}
  try {   // 2 · Photon (dati OpenStreetMap)
    const r2 = await _fetchT(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=it`);
    const j2 = await r2.json();
    const p = j2?.features?.[0]?.properties;
    const n2 = p?.city || p?.town || p?.village || p?.name || null;
    if (n2) return n2;
  } catch (_) {}
  try {   // 3 · BigDataCloud, solo se gli altri tacciono
    const r = await _fetchT(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=it`);
    const j = await r.json();
    return j.city || j.locality || j.principalSubdivision || null;
  } catch (_) { return null; }
};
// Geocodifica diretta: nome città → coordinate (Open-Meteo, gratuita senza chiavi)
const geocodeCity = async name => {
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=it&format=json`);
    const j = await r.json();
    const g = j?.results?.[0];
    return g ? { lat: g.latitude, lng: g.longitude } : null;
  } catch (_) { return null; }
};
const WDIR16 = d => ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSO","SO","OSO","O","ONO","NO","NNO"][Math.round(((d % 360) / 22.5)) % 16];
const CONDITIONS = ["☀️ Sereno", "⛅ Poco nuvoloso", "☁️ Molto nuvoloso", "🌧️ Pioggia", "⛈️ Temporale", "❄️ Neve", "🌫️ Nebbia", "🌬️ Ventoso", "🌈 Arcobaleno"];
const BEE_CLOUD_MAP = { "Sereno": "☀️ Sereno", "Poco nuvoloso": "⛅ Poco nuvoloso", "Molto nuvoloso": "☁️ Molto nuvoloso", "Coperto": "☁️ Molto nuvoloso", "Nuvoloso": "☁️ Molto nuvoloso", "Pioggia": "🌧️ Pioggia", "Temporale": "⛈️ Temporale", "Neve": "❄️ Neve", "Nebbia": "🌫️ Nebbia", "Ventoso": "🌬️ Ventoso", "Arcobaleno": "🌈 Arcobaleno" };

// ─── OCCHI AI DELL'ALVEARE: moderazione + classifica del cielo (nel telefono) ──
let _aiModelsP = null;
const _breath = ms => new Promise(r => setTimeout(r, ms));
// 14.88: mentre il mirino è dal vivo (video) i modelli AI aspettano: scaricarli e compilarli con la fotocamera accesa bloccava il telefono
let _camLive = false;
// 15.05: anche mentre l'ape scrive (descrizione, chat) i modelli aspettano: caricarli in quel momento bloccava la tastiera
const _typing = () => { try { const a = document.activeElement; return !!a && (a.tagName === "TEXTAREA" || a.tagName === "INPUT"); } catch (_) { return false; } };
let _aiReady = false;   // 15.05: gli occhi locali sono pronti all'uso
const _whenCamIdle = async () => { while (_camLive || _typing()) await _breath(400); };   // 14.72: una pausa tra un modello e l'altro: il telefono respira
const loadAIModels = (gentle = false) => {
  if (_aiModelsP) return _aiModelsP;
  _aiModelsP = (async () => {
    if (gentle) await _whenCamIdle();
    const tf = await import("https://esm.sh/@tensorflow/tfjs@4.20.0");
    await tf.ready();
    if (gentle) {   // in sordina: uno alla volta, con respiro — e mai con il mirino acceso (14.88)
      await _whenCamIdle(); const cocoSsd = await import("https://esm.sh/@tensorflow-models/coco-ssd@2.2.3"); await _breath(200);
      await _whenCamIdle(); const detector = await cocoSsd.load({ base: "lite_mobilenet_v2" }); await _breath(400);
      await _whenCamIdle(); const nsfwjs = await import("https://esm.sh/nsfwjs@4.2.0"); await _breath(200);
      await _whenCamIdle(); const nsfw = await nsfwjs.load(); await _breath(400);
      await _whenCamIdle(); const mobilenetMod = await import("https://esm.sh/@tensorflow-models/mobilenet@2.1.1"); await _breath(200);
      await _whenCamIdle(); const scenes = await mobilenetMod.load({ version: 2, alpha: 0.5 });
      return { detector, nsfw, scenes };
    }
    const [cocoSsd, nsfwjs, mobilenetMod] = await Promise.all([
      import("https://esm.sh/@tensorflow-models/coco-ssd@2.2.3"),
      import("https://esm.sh/nsfwjs@4.2.0"),
      import("https://esm.sh/@tensorflow-models/mobilenet@2.1.1"),
    ]);
    const [detector, nsfw, scenes] = await Promise.all([
      cocoSsd.load({ base: "lite_mobilenet_v2" }),
      nsfwjs.load(),
      mobilenetMod.load({ version: 2, alpha: 0.5 }),
    ]);
    return { detector, nsfw, scenes };
  })();
  _aiModelsP.then(() => { _aiReady = true; }, () => { _aiModelsP = null; });
  return _aiModelsP;
};

const classifySky = canvas => {
  try {
    const w = 64, h = 64, c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    // analizzo solo la FASCIA ALTA del fotogramma (45%): lì vive il cielo,
    // così mare, strade e terrazze non ingannano più il giudizio
    ctx.drawImage(canvas, 0, 0, canvas.width, Math.max(1, Math.round(canvas.height * 0.45)), 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let blue = 0, grey = 0, dark = 0, warm = 0, bright = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx === 0 ? 0 : (mx - mn) / mx;
      n++;
      if (lum > 190) bright++;
      if (lum < 60) dark++;
      if (b > r + 18 && b > g + 6 && lum > 90) blue++;
      if (sat < 0.16 && lum >= 60 && lum <= 190) grey++;
      if (r > b + 25 && lum > 100) warm++;
    }
    let lumSum = 0;
    for (let i = 0; i < d.length; i += 4) lumSum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const meanLum = lumSum / n;
    const p = x => x / n;
    let cls, score;
    if (p(dark) > 0.5) { cls = "⛈️ Temporale"; score = p(dark); }
    else if (p(blue) > 0.45) { cls = "☀️ Sereno"; score = p(blue); }
    else if (p(warm) > 0.3) { cls = "☀️ Sereno"; score = p(warm); }
    else if (p(grey) > 0.55) {
      cls = p(bright) > 0.25 ? "🌫️ Nebbia" : "🌧️ Pioggia"; score = p(grey);
      if (cls === "🌫️ Nebbia") {
        // controprova sul terreno (metà bassa): la nebbia mangia ombre e colori, il controluce no
        const w2 = 64, h2 = 32, c2 = document.createElement("canvas");
        c2.width = w2; c2.height = h2;
        c2.getContext("2d").drawImage(canvas, 0, Math.round(canvas.height * 0.5), canvas.width, Math.round(canvas.height * 0.5), 0, 0, w2, h2);
        const d2 = c2.getContext("2d").getImageData(0, 0, w2, h2).data;
        let dk = 0, sat = 0, n2 = 0;
        for (let i = 0; i < d2.length; i += 4) {
          const r = d2[i], g = d2[i + 1], b = d2[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          n2++; if (lum < 70) dk++; if (mx > 0 && (mx - mn) / mx > 0.35) sat++;
        }
        if (dk / n2 > 0.12 || sat / n2 > 0.18) { cls = "☀️ Sereno"; score = 0.55; }   // ombre dure o colori vivi = sole in controluce
      }
    }
    else if (p(blue) > 0.18) { cls = "⛅ Poco nuvoloso"; score = 0.5 + p(blue) / 2; }
    else { cls = "☁️ Molto nuvoloso"; score = 0.45; }   // 14.30: senza azzurro è coperto
    return { cls, score: Math.min(0.95, Math.round(score * 100) / 100),
             stats: { blue: p(blue), grey: p(grey), dark: p(dark), warm: p(warm), bright: p(bright), meanLum } };
  } catch (_) { return null; }
};

// oggetti che tradiscono un interno o un soggetto ravvicinato: non è meteo
const INDOOR_OBJECTS = ["dining table", "bowl", "cup", "bottle", "wine glass", "fork", "knife", "spoon", "banana", "apple", "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair", "couch", "bed", "tv", "laptop", "mouse", "remote", "keyboard", "cell phone", "book", "refrigerator", "microwave", "oven", "toaster", "sink", "toilet", "vase", "scissors", "teddy bear", "clock"];
// Oggetti che vivono SOLO al chiuso: questi contraddicono un cielo anche quando il cielo c'è.
// Sedie, tavolini, bicchieri, vasi e l'orologio del campanile stanno anche in piazzetta: con cielo visibile non fanno testo.
const HARD_INDOOR_OBJECTS = ["couch", "bed", "tv", "laptop", "mouse", "remote", "keyboard", "refrigerator", "microwave", "oven", "toaster", "sink", "toilet", "teddy bear"];
// scene da esterno riconosciute da MobileNet: cieli, mare, orizzonti, paesaggi
const OUTDOOR_RX = /alp|seashore|lakesid|cliff|promontor|volcano|valley|geyser|sandbar|breakwater|pier|dock|lighthous|castle|church|monaster|palace|fountain|suspension bridge|viaduct|street|park bench|balloon|parachut|airship|wing|kite|windmill|barn|boathous|patio|picket fence|worm fence|stone wall|dam|megalith|obelisk|flagpole|maypole|water tower|beacon|catamaran|canoe|gondola|speedboat|liner|container ship|schooner|trimaran|yawl|sail|mountain|snow|coral reef|dome|bell cote|mosque|stupa|triumphal/i;
// schermi e display: la loro foto non è mai cielo vero
const SCREEN_RX = /television|monitor|screen|home theater|desktop computer|laptop|notebook computer|cellular telephone|ipod|oscilloscope|projector/i;
const SCREEN_OBJECTS = ["tv", "laptop", "cell phone"];

// Frazione di pelle nell'inquadratura (firma cromatica degli incarnati)
const skinRatio = canvas => {
  try {
    const w = 64, h = 64, c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(canvas, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let skin = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      n++;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (r > 95 && g > 40 && b > 20 && mx - mn > 15 && Math.abs(r - g) > 15 && r > g && r > b) skin++;
    }
    return skin / n;
  } catch (_) { return 0; }
};

// Statistiche cromatiche di una fascia alta dell'immagine (frazione dell'altezza)
const skyBand = (canvas, frac) => {
  try {
    const w = 64, h = 64, c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(canvas, 0, 0, canvas.width, Math.max(1, Math.round(canvas.height * frac)), 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let blue = 0, grey = 0, dark = 0, warm = 0, bright = 0, lumSum = 0, n = 0;
    let roughSum = 0, rn = 0, prevLum = null;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx === 0 ? 0 : (mx - mn) / mx;
      n++; lumSum += lum;
      const col = (i / 4) % w;
      if (col > 0 && prevLum !== null) { roughSum += Math.abs(lum - prevLum); rn++; }
      prevLum = lum;
      if (lum > 190) bright++;
      if (lum < 60) dark++;
      if (b > r + 18 && b > g + 6 && lum > 90) blue++;
      if (sat < 0.16 && lum >= 60 && lum <= 190) grey++;
      if (r > b + 25 && lum > 100) warm++;
    }
    const p = x => x / n;
    return { blue: p(blue), grey: p(grey), dark: p(dark), warm: p(warm), bright: p(bright), meanLum: lumSum / n, rough: rn ? roughSum / rn : 0 };
  } catch (_) { return null; }
};
// Maschera del cielo: partendo dal bordo alto, mi espando dove il colore scorre liscio.
// Trova il cielo anche in uno spicchio tra i palazzi, e il meteo si legge SOLO lì.
const skyMask = canvas => {
  try {
    const w = 96, h = 72, c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(canvas, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const lum = new Float32Array(w * h), R = new Uint8Array(w * h), G = new Uint8Array(w * h), B = new Uint8Array(w * h);
    for (let i = 0, px = 0; i < d.length; i += 4, px++) {
      R[px] = d[i]; G[px] = d[i + 1]; B[px] = d[i + 2];
      lum[px] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    }
    const mask = new Uint8Array(w * h);
    const queue = [];
    for (let x = 0; x < w; x++) { mask[x] = 1; queue.push(x); }   // semi: tutta la prima riga
    const TOL_L = 15, TOL_C = 20;
    const similar = (a, b) => Math.abs(lum[a] - lum[b]) < TOL_L &&
      Math.abs(R[a] - R[b]) < TOL_C && Math.abs(G[a] - G[b]) < TOL_C && Math.abs(B[a] - B[b]) < TOL_C;
    while (queue.length) {
      const p = queue.pop();
      const x = p % w, y = (p / w) | 0;
      const nb = [];
      if (x > 0) nb.push(p - 1);
      if (x < w - 1) nb.push(p + 1);
      if (y < h - 1) nb.push(p + w);
      if (y > 0) nb.push(p - w);
      for (const q of nb) if (!mask[q] && similar(p, q)) { mask[q] = 1; queue.push(q); }
    }
    // statistiche SOLO sui pixel del cielo trovato
    let n = 0, blue = 0, cloud = 0, warm = 0, dark = 0, bright = 0, lumSum = 0;
    for (let p = 0; p < w * h; p++) {
      if (!mask[p]) continue;
      n++;
      const r = R[p], g = G[p], b = B[p], L = lum[p];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx === 0 ? 0 : (mx - mn) / mx;
      lumSum += L;
      if (L > 190) bright++;
      if (L < 60) dark++;
      if (b > r + 14 && b >= g && L > 85) blue++;
      if (sat < 0.18 && L > 150) cloud++;                          // nuvole: chiare e sbiancate
      if (r > b + 22 && L > 110) warm++;
    }
    if (!n) return null;
    const frac = n / (w * h), pp = x => x / n;
    // tastometro fine: la trama (tessuti, intonaci) si sente ad alta risoluzione, il cielo resta liscio
    let microRough = 0;
    try {
      const W2 = 224, H2 = 168, c2 = document.createElement("canvas");
      c2.width = W2; c2.height = H2;
      const x2 = c2.getContext("2d");
      x2.drawImage(canvas, 0, 0, W2, H2);
      const d2 = x2.getImageData(0, 0, W2, H2).data;
      let rs = 0, rn2 = 0, prev = null;
      for (let y2 = 0; y2 < H2; y2++) for (let x = 0; x < W2; x++) {
        const mp = ((y2 / H2 * h) | 0) * w + ((x / W2 * w) | 0);
        const i2 = (y2 * W2 + x) * 4;
        const L2 = 0.299 * d2[i2] + 0.587 * d2[i2 + 1] + 0.114 * d2[i2 + 2];
        if (x > 0 && prev !== null && mask[mp]) { rs += Math.abs(L2 - prev); rn2++; }
        prev = L2;
      }
      microRough = rn2 ? rs / rn2 : 0;
    } catch (_) {}
    // gradiente verticale: il cielo schiarisce (o scurisce) verso l'orizzonte, un muro resta piatto
    let topSum = 0, topN = 0, botSum = 0, botN = 0;
    for (let p = 0; p < w * h; p++) {
      if (!mask[p]) continue;
      const y = (p / w) | 0;
      if (y < h * 0.25) { topSum += lum[p]; topN++; }
      else if (y > h * 0.6) { botSum += lum[p]; botN++; }
    }
    const gradient = (topN && botN) ? Math.abs(topSum / topN - botSum / botN) : 99;
    return { frac, blue: pp(blue), cloud: pp(cloud), warm: pp(warm), dark: pp(dark), bright: pp(bright), meanLum: lumSum / n, microRough, gradient };
  } catch (_) { return null; }
};
// Grana dell'intera immagine ad alta risoluzione: asfalto, ghiaia, intonaco tradiscono qui
const fineRough = canvas => {
  try {
    const W = 224, H = 168, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.drawImage(canvas, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    let sum = 0, n = 0, prev = null;
    for (let y = 0; y < H; y++) { prev = null;
      for (let i = 0; i < W; i++) {
        const k = (y * W + i) * 4;
        const L = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
        if (prev !== null) { sum += Math.abs(L - prev); n++; }
        prev = L;
      }
    }
    return n ? sum / n : 0;
  } catch (_) { return 0; }
};
// Punti-luce artificiali: conta gli abbagli piccoli e separati (faretti, lampade, flare)
const pointLights = canvas => {
  try {
    const w = 96, h = 72, c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(canvas, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const hot = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < d.length; i += 4, p++)
      if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] > 246) hot[p] = 1;
    const seen = new Uint8Array(w * h);
    let clusters = 0, maxSize = 0;
    for (let p = 0; p < w * h; p++) {
      if (!hot[p] || seen[p]) continue;
      let size = 0; const q = [p]; seen[p] = 1;
      while (q.length) {
        const u = q.pop(); size++;
        const x = u % w, y = (u / w) | 0;
        for (const v of [u - 1, u + 1, u - w, u + w]) {
          if (v < 0 || v >= w * h) continue;
          const vx = v % w;
          if (Math.abs(vx - x) > 1) continue;
          if (hot[v] && !seen[v]) { seen[v] = 1; q.push(v); }
        }
      }
      clusters++; if (size > maxSize) maxSize = size;
    }
    return { clusters, maxSize };
  } catch (_) { return { clusters: 0, maxSize: 0 }; }
};
// Il meteo letto dentro la maschera del cielo
const classifyFromMask = m => {
  if (!m) return null;
  if (m.dark > 0.6) return { cls: "⛈️ Temporale", score: Math.min(0.95, m.dark) };
  if (m.warm > 0.4) return { cls: "☀️ Sereno", score: 0.7 };                       // alba/tramonto
  if (m.blue > 0.6 && m.cloud < 0.25) return { cls: "☀️ Sereno", score: Math.min(0.95, m.blue) };
  if (m.blue > 0.2) return { cls: "⛅ Poco nuvoloso", score: 0.55 + m.cloud / 3 };
  if (m.cloud > 0.55 && m.dark > 0.3) return { cls: "🌧️ Pioggia", score: Math.min(0.9, m.cloud) };        // coperto E scuro: pioggia
  if (m.cloud > 0.55 && m.meanLum > 200) return { cls: "🌫️ Nebbia", score: Math.min(0.9, m.cloud) };      // coperto E lattiginoso: nebbia
  if (m.cloud > 0.35 || m.blue < 0.08) return { cls: "☁️ Molto nuvoloso", score: 0.55 + Math.min(0.3, m.cloud / 3) };   // 14.30: coperto, grigio, niente azzurro
  return { cls: "⛅ Poco nuvoloso", score: 0.45 };
};

// Le firme autentiche del cielo (azzurro, coperto luminoso, alba/tramonto, notte, pallido lattiginoso)
// versione severa: il buio vale come "notte" solo se è davvero notte
const hasSkySignatureStrict = (st, isNight) => !!st && (
  (st.blue > 0.30 && st.rough < 16) ||
  (st.grey > 0.45 && st.meanLum > 165 && st.rough < 11) ||
  (st.warm > 0.35 && st.meanLum > 150 && st.rough < 11) ||
  (st.dark > 0.65 && isNight && st.rough < 12) ||
  (st.bright > 0.35 && st.rough < 10)
);
const hasSkySignature = st => !!st && (
  (st.blue > 0.30 && st.rough < 16) ||
  (st.grey > 0.45 && st.meanLum > 165 && st.rough < 11) ||
  (st.warm > 0.35 && st.meanLum > 150 && st.rough < 11) ||
  st.dark > 0.65 ||
  (st.bright > 0.35 && st.rough < 10)
);

const analyzePhoto = async fullCanvas => {
  const { detector, nsfw, scenes } = await loadAIModels(true);   // 15.05: sempre in sordina, un modello alla volta
  // miniatura di analisi: 384px bastano ai modelli, e i tempi crollano
  const MAXW = 384;
  let canvas = fullCanvas;
  if (fullCanvas.width > MAXW) {
    const k = MAXW / fullCanvas.width;
    canvas = document.createElement("canvas");
    canvas.width = MAXW; canvas.height = Math.max(1, Math.round(fullCanvas.height * k));
    canvas.getContext("2d").drawImage(fullCanvas, 0, 0, canvas.width, canvas.height);
  }
  const [dets, nsfwRes, preds] = await Promise.all([
    detector.detect(canvas), nsfw.classify(canvas), scenes.classify(canvas, 7),
  ]);
  const nsfwOf = n => (nsfwRes.find(x => x.className === n) || {}).probability || 0;
  const bad = nsfwOf("Porn") + nsfwOf("Hentai");                      // solo il contenuto esplicito boccia da solo
  if (bad > 0.6) return { block: true, reason: "Contenuto non adatto rilevato. Beeweat è per il cielo. 🌤️", cls: "nsfw", score: Math.round(bad * 100) / 100 };
  const sexySuspect = nsfwOf("Sexy") > 0.6 && bad <= 0.6;            // pelle al sole in terrazza: dubbio lieve, decide Bee-Eye (o passa)
  // Persone: bloccano solo se RICONOSCIBILI (vicine); i passanti lontani nel paesaggio sono benvenuti
  const areaOf = x => (x.bbox ? (x.bbox[2] * x.bbox[3]) / (canvas.width * canvas.height) : 1);
  const person = dets.find(x => x.class === "person" && x.score > 0.55 && areaOf(x) > 0.07);
  if (person) return { block: true, reason: "Persona in primo piano rilevata: per la privacy, le persone vanno bene solo da lontano, come parte del paesaggio. 📷", cls: "person", score: Math.round(person.score * 100) / 100 };
  const skin = skinRatio(canvas);
  // Pelle: tufo, travertino e facciate ocra hanno la stessa cromia. Da sola non boccia più:
  //  - con un indizio di persona (anche debole) → bocciata;
  //  - senza → sospetto "skinSuspect", che va al secondo parere di Bee-Eye (una facciata la riconosce).
  const weakPerson = dets.some(x => x.class === "person" && x.score > 0.25 && areaOf(x) > 0.02);
  const humanHint = preds.some(p => /\b(face|person|people|man|woman|girl|boy|child|baby|hand|arm|selfie|portrait)\b/i.test(p.className || ""));
  if (skin > 0.28 && (weakPerson || humanHint))
    return { block: true, reason: `Sembra esserci pelle in primissimo piano (${Math.round(skin * 100)}% dell'inquadratura): per privacy e pertinenza, inquadra il cielo. 📷`, cls: "skin", score: Math.round(skin * 100) / 100 };
  // Schermi e display: sempre bocciati (il cielo in TV non è il tuo cielo)
  const screenObj = dets.find(x => SCREEN_OBJECTS.includes(x.class) && x.score > 0.45);
  const screenPred = preds.slice(0, 3).find(p => SCREEN_RX.test(p.className) && p.probability > 0.15);
  if (screenObj || screenPred) {
    const what = screenObj ? screenObj.class : screenPred.className.split(",")[0];
    return { block: true, reason: `Sembra la foto di uno schermo (rilevato: ${what}) 📺 — su Beeweat va il cielo vero, visto coi tuoi occhi.`, cls: "screen", score: Math.round((screenObj?.score || screenPred.probability) * 100) / 100 };
  }
  // È davvero una foto del cielo/paesaggio? Il cielo AUTENTICO assolve case, cupole e terrazze.
  const sky = classifySky(canvas);
  const mask = skyMask(canvas);
  const maskGood = mask && mask.frac >= 0.05 && mask.microRough < 10;   // cielo trovato: liscio anche da vicino (le trame tradiscono)
  const warmSky = !!(maskGood && mask.warm > 0.25);   // tramonto/alba: il cielo stesso è color pesca
  const skinSuspect = skin > 0.28 && !warmSky;        // colore-pelle senza persona: monumento? viso di profilo? decide Bee-Eye (ma non per i tramonti)
  const grain = fineRough(canvas);                                      // grana di tutta la foto: asfalto/ghiaia/intonaco
  const hourN = new Date().getHours();
  const isNightNow = hourN >= 21 || hourN <= 5;
  const bandOk = grain < 12 && (
    hasSkySignatureStrict(skyBand(canvas, 0.45), isNightNow) ||
    hasSkySignatureStrict(skyBand(canvas, 0.22), isNightNow)
  );
  const skyEvidence = maskGood || bandOk;
  const indoorObj = dets.find(x => INDOOR_OBJECTS.includes(x.class) && x.score > 0.5);
  const outdoorHit = preds.some(p => OUTDOOR_RX.test(p.className));
  const confidentNotOutdoor = !outdoorHit && preds[0] && preds[0].probability > 0.25;
  if (!skyEvidence && (indoorObj || confidentNotOutdoor)) {
    const what = indoorObj ? indoorObj.class : preds[0].className.split(",")[0];
    return { block: true, reason: `Questa non sembra una foto del cielo (rilevato: ${what}). Inquadra cielo, orizzonte o paesaggio. 🌤️`, cls: "not_sky", score: Math.round((indoorObj?.score || preds[0].probability) * 100) / 100 };
  }
  if (!skyEvidence)
    return { block: true, reason: "Non vedo cielo nell'inquadratura: alza un po' l'obiettivo e fai entrare più cielo nella foto. 🌤️", cls: "not_sky", score: sky?.score || null };
  const fine = maskGood ? classifyFromMask(mask) : null;            // il giudizio fine, se il cielo è stato trovato
  const cls = fine?.cls || sky?.cls || null;
  const score = fine?.score || sky?.score || null;
  // CONFLITTO: la maschera dice "cielo" ma la scena grida "interno" (TV, quadri, mobili),
  // oppure la LUCE tradisce: più punti abbaglianti separati = faretti/lampade (il sole è uno solo),
  // o un "cielo luminoso" a notte fonda = assurdo d'orologio.
  const lights = pointLights(canvas);
  const hourNow = new Date().getHours();
  const isDaytime = hourNow >= 6 && hourNow <= 20;
  // i riflessi del sole di giorno su foglie/vetri imitano i faretti: non è luce artificiale
  // la flaggo solo se è buio O se la scena non è esterna (outdoorHit la disinnesca di giorno)
  const artificialLight = lights.clusters >= 2 && lights.maxSize <= 55
    && !(isDaytime && outdoorHit)           // scena esterna di giorno → flare solare, non lampade
    && !(isDaytime && mask && mask.blue > 0.15) // cielo azzurro visibile → sole, non faretti
    && !(maskGood && mask.warm > 0.25);      // tramonto/alba: il sole basso abbaglia, non sono lampade
  const toMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ""); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  const sun = (typeof window !== "undefined" && window.__bwSun) || null;
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const sr = toMin(sun?.sunrise), ss = toMin(sun?.sunset);
  const isDark = (sr != null && ss != null) ? (nowMin > ss + 40 || nowMin < sr - 40) : (hourNow >= 22 || hourNow <= 4);   // 14.51: alba/tramonto veri del posto
  const nightBright = isDark && mask && mask.meanLum > 140 && mask.dark < 0.5;
  if (nightBright && !(maskGood && mask.blue > 0.3))
    return { block: true, reason: "È buio a quest'ora: un cielo così chiaro non torna. Sembra un interno o una luce artificiale. 🌙", cls: "not_sky", score: null };
  const indoorNoBlue = !!(maskGood && mask.blue < 0.10 && !warmSky && !outdoorHit && confidentNotOutdoor);   // 14.51: soffitti, pareti, tende
  // muro/superficie uniforme: riempie tutto, senza azzurro e senza il gradiente naturale del cielo
  const uniformWall = !!(mask && mask.frac > 0.8 && mask.blue < 0.12 && mask.gradient < 6);
  // col cielo trovato, solo gli oggetti da chiuso vero contraddicono la scena (una sedia di bar no)
  const hardIndoorObj = dets.find(x => HARD_INDOOR_OBJECTS.includes(x.class) && x.score > 0.5);
  // e la scena "non esterna" di MobileNet vale solo se il cielo non domina l'inquadratura
  const skyDominant = maskGood && mask.frac >= 0.2 && mask.blue > 0.15;
  const conflict = !!(maskGood && (hardIndoorObj || (confidentNotOutdoor && !skyDominant) || artificialLight || nightBright || uniformWall || indoorNoBlue)) || skinSuspect || sexySuspect;
  const hardConflict = !!(hardIndoorObj || indoorNoBlue || uniformWall);   // 14.51: qui Bee-Eye deve essere molto sicuro per assolvere
  const conflictWhat = !conflict ? null
    : sexySuspect && !hardIndoorObj ? "molto colore-pelle nell'inquadratura"
    : skinSuspect && !(hardIndoorObj || confidentNotOutdoor) ? "molto colore-pelle nell'inquadratura"
    : hardIndoorObj ? hardIndoorObj.class
    : artificialLight ? "luci artificiali"
    : nightBright ? "cielo troppo luminoso per quest'ora"
    : uniformWall ? "superficie uniforme, non un cielo"
    : preds[0]?.className?.split(",")[0];
  // 14.55: un cielo coperto e una parete bianca hanno la stessa cromia: senza azzurro e senza il caldo del tramonto, decide sempre Bee-Eye
  const needsJudge = !!(maskGood && mask.blue < 0.12 && !warmSky);
  return { block: false, reason: null, cls, score, suggest: cls, conflict, conflictWhat, hardConflict, needsJudge };
};

const AVA_W = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&h=120&fit=crop";
const AVA_M = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop";
// ── INTERRUTTORE PROVE: metti false in produzione per disattivare la foto demo ──
const TEST_MODE = true;
const CAPRI_PHOTO = "data:image/jpeg;base64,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";
// foto demo solo per le prove quando la fotocamera non è accessibile
const DEMO_PHOTOS = [
  CAPRI_PHOTO,
  "https://images.unsplash.com/photo-1601297183305-6df142704ea2?w=700&h=560&fit=crop",
  "https://images.unsplash.com/photo-1500740516770-92bd004b996e?w=700&h=560&fit=crop",
  "https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=700&h=560&fit=crop",
  "https://images.unsplash.com/photo-1419833173245-f59e1b93f9ee?w=700&h=560&fit=crop",
];

const INITIAL_POSTS = [
  { id: 1, user: "Umberto Nats", ava: AVA_W, time: "15:35", city: "Capri", dist: 2, bearing: 40, cond: "☀️ Sereno", stars: 73, starred: false, comments: 350, views: 285, shares: 12, img: CAPRI_PHOTO, caption: "Tramonto spettacolare sul golfo di Capri 🌅 cielo rosa e mare calmo, una serata perfetta!" },
  { id: 2, user: "Sofia Greco", ava: AVA_M, time: "14:10", city: "Capri", dist: 6, bearing: 150, cond: "⛅ Poco nuvoloso", stars: 41, starred: false, comments: 96, views: 130, shares: 3, img: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=700&h=560&fit=crop", caption: "Cielo che cambia velocemente sul golfo, nuvole in arrivo da sud-ovest 🌤️" },
  { id: 3, user: "Luca Marino", ava: AVA_M, time: "12:48", city: "Massa Lubrense", dist: 9, bearing: 250, cond: "🌧️ Pioggia", stars: 18, starred: true, comments: 24, views: 62, shares: 1, img: "https://images.unsplash.com/photo-1428592953211-077101b2021b?w=700&h=560&fit=crop", caption: "Pioggia leggera ma costante qui sulla costa ☔" },
];

const PEOPLE = [
  { id: 11, name: "Umberto Nats", ava: AVA_W, city: "Capri" },
  { id: 12, name: "Sofia Greco", ava: AVA_M, city: "Napoli" },
  { id: 13, name: "Luca Marino", ava: AVA_M, city: "Salerno" },
  { id: 14, name: "Elena Vitale", ava: AVA_W, city: "Amalfi" },
];

const INITIAL_EVENTS = [
  { id: 21, type: "⛈️", title: "Forte temporale in arrivo", place: "Napoli", dist: 14, time: "30 min fa", user: "Luca Marino", sev: "Alta", lat: 40.8518, lng: 14.2681 },
  { id: 22, type: "🌊", title: "Mareggiata sulla costa", place: "Amalfi", dist: 22, time: "1 h fa", user: "Elena Vitale", sev: "Media", lat: 40.6340, lng: 14.6027 },
  { id: 23, type: "🌬️", title: "Raffiche di vento intense", place: "Sorrento", dist: 3, time: "2 h fa", user: "Umberto Nats", sev: "Bassa", lat: 40.6263, lng: 14.3757 },
  { id: 24, type: "🎉", title: "Festa sul lungomare", place: "Capri", dist: 5, time: "20 min fa", user: "Elena Vitale", sev: "Bassa", lat: 40.6310, lng: 14.4920, cat: "🎉 Party" },
];
const BASE_COORDS = { lat: 40.6263, lng: 14.3757 };

const EVENT_TYPES = ["— Nessun evento —", "⛈️ Temporale", "🌊 Mareggiata", "🌬️ Vento forte", "🌨️ Neve", "🔥 Caldo estremo", "🌫️ Nebbia fitta", "⚠️ Attenzione", "🚨 Incidente", "🚑 Soccorso"];
const EVENT_CATEGORIES = ["— Nessuna categoria —", "🎉 Party", "🪩 Disco dance", "🎀 Inaugurazione", "🎶 Concerto", "🍸 Aperitivo", "🎭 Spettacolo", "🎪 Festa / Sagra", "🏟️ Evento sportivo", "🍽️ Cena / Food", "🛎️ Servizi / Noleggio"];
// 14.90: un evento social dura al massimo una settimana. Senza «Fino al» vale come prima (il giorno dell'evento e la notte dopo).
const SOCIAL_MAX_DAYS = 7;
const _ymd = d => { const p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const socialMaxDate = startsAt => { const d = new Date(startsAt); return isNaN(d) ? "" : _ymd(new Date(d.getTime() + SOCIAL_MAX_DAYS * 86400000)); };
const socialMinDate = startsAt => { const d = new Date(startsAt); return isNaN(d) ? "" : _ymd(d); };
const socialEnds = (startsAt, until) => {
  const d = new Date(startsAt); if (isNaN(d)) return null;
  const def = new Date(d.getTime() + 36 * 3600 * 1000).toISOString().slice(0, 10);
  if (!until || !/^\d{4}-\d{2}-\d{2}$/.test(until)) return def;
  const min = socialMinDate(startsAt), max = socialMaxDate(startsAt);
  return until < min ? def : until > max ? max : until;
};
const socialUntilLabel = e => {   // «fino al 24/11» solo se l'evento dura oltre il suo giorno
  if (!e || !e.startsAt || !e.ends) return "";
  const end = String(e.ends).slice(0, 10), d = new Date(e.startsAt); if (isNaN(d) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return "";
  if (end <= _ymd(new Date(d.getTime() + 86400000))) return "";
  const [, m, g] = end.split("-"); return ` · fino al ${g}/${m}`;
};
// luoghi vicini mostrati in Contatti (chat pubbliche + eventi per luogo)
const NEARBY_PLACES = [
  { id: 1, name: "Sorrento", dist: 0.2, chats: 194, events: 0 },
  { id: 2, name: "Priora", dist: 1.4, chats: 330, events: 5 },
  { id: 3, name: "Massa Lubrense", dist: 1.9, chats: 800, events: 100 },
  { id: 4, name: "Pontone", dist: 2, chats: 50, events: 55 },
  { id: 5, name: "Montecorbo", dist: 2.3, chats: 250, events: 32 },
  { id: 6, name: "Cepano", dist: 2.6, chats: 100, events: 10 },
  { id: 7, name: "Arorella", dist: 2.8, chats: 330, events: 25 },
];

// ─── STYLES ─────────────────────────────────────────────────────────────────
const G = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body, #root { height: 100%; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
  body { background: ${BODY}; color: ${TXT}; font-family: 'Inter',sans-serif; overflow: hidden; height: 100vh; height: 100dvh; -webkit-font-smoothing: antialiased; }
  /* 15.06: su Android la pagina passa sotto i tasti di sistema (triangolo, cerchio, quadrato) e sotto la barra dell'ora:
     lo spazio giusto lo comunica l'app Android nelle variabili --safe-area-inset-*; su iPhone resta quello di sempre. */
  :root { --bw-sab: max(env(safe-area-inset-bottom, 0px), var(--safe-area-inset-bottom, 0px)); --bw-sat: max(env(safe-area-inset-top, 0px), var(--safe-area-inset-top, 0px)); }
  /* 15.09: su Android tutta l'app si ferma sopra i tasti di sistema (lo fa la cornice), quindi le singole schermate non aggiungono altro spazio */
  html.bw-android { --bw-sab: 0px; }
  .safe-top { padding-top: var(--bw-sat, env(safe-area-inset-top, 0px)); }
  .safe-bottom { padding-bottom: var(--bw-sab, env(safe-area-inset-bottom, 0px)); }
  ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: ${TXT2}66; border-radius: 4px; }
  #root, body { max-width: 100vw; overflow-x: hidden; }
  html, body { touch-action: pan-x pan-y; }
  @media (orientation: landscape) and (max-height: 520px) { .bw-rotate-guard { display: flex !important; } }
  @keyframes fadeUp { from { opacity:0; transform:translateY(14px);} to { opacity:1; transform:translateY(0);} }
  @keyframes pop { 0%{transform:scale(1)} 45%{transform:scale(1.55) rotate(-8deg)} 100%{transform:scale(1)} }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
  @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
  @keyframes ping { 0%{transform:scale(.6);opacity:.8} 80%,100%{transform:scale(2.4);opacity:0} }
  @keyframes drop { 0%{transform:translateY(-40px);opacity:0} 60%{transform:translateY(4px);opacity:1} 100%{transform:translateY(0)} }
  .fade-up { animation: fadeUp .3s ease-out both; }
  /* 14.39: feed a pagine intere */
  .bw-reel { scroll-snap-type: y mandatory; overscroll-behavior-y: contain; scrollbar-width: none; }
  .bw-reel::-webkit-scrollbar { display: none; }
  .bw-reel > * { scroll-snap-align: start; scroll-snap-stop: always; }
  .star-pop { animation: pop .3s ease-out both; }
  @keyframes shimmer { 0%{opacity:.55} 50%{opacity:1} 100%{opacity:.55} }
  .bw-skel { background: #1C2852; animation: shimmer 1.4s ease-in-out infinite; }
  /* 14.18: chi ha chiesto meno movimento non vede animazioni (resta solo il cambio di stato) */
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
    .bw-skel { animation: none; opacity: .8; }
  }
  /* 14.18: anello di messa a fuoco visibile da tastiera (non al tocco) */
  :focus { outline: none; }
  input, textarea, select { font-size: max(16px, 1em); }   /* 14.45: sotto i 16 px iOS zooma la pagina a ogni tocco nel campo */
  :focus-visible { outline: 3px solid ${ACCENT}; outline-offset: 2px; border-radius: 6px; }
  input:focus-visible, textarea:focus-visible, select:focus-visible { outline-offset: 0; }
  input, textarea, select { font-family: 'Inter',sans-serif; }
  input::placeholder, textarea::placeholder { color: ${TXT2}; }
  input[type=range] { -webkit-appearance:none; appearance:none; height:44px; padding:19.5px 0; background:${LINE}; background-clip:content-box !important; border-radius:5px; outline:none; cursor:pointer; }   /* 14.23: la riga si vede anche senza stile inline */   /* 14.22: presa 44 px, riga 5 px */
  input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:28px; height:28px; border-radius:9px; background:${ACCENT}; border:3px solid ${NIGHT}; box-shadow:0 2px 6px rgba(0,0,0,.35); cursor:pointer; }
  input[type=range]::-moz-range-thumb { width:22px; height:22px; border-radius:8px; background:${ACCENT}; border:3px solid ${NIGHT}; cursor:pointer; }
  select option { background: ${NIGHT2}; color: ${TXT}; }
  input[type=date], input[type=time], input[type=datetime-local] { color-scheme: dark; }
`;

// ─── INFORMATIVA PRIVACY ──────────────────────────────────────────────────────
// 14.91: Informativa approvata dal legale (documento del 10/11/2026), italiano + traduzione inglese di cortesia. Stesso testo della pagina beeweat.com/privacy/
// 15.21: aggiunta la manutenzione a distanza (punti 2, 3, 6, 9, 10, 11). 15.22: ultimo ingresso ed errori (2, 6, 9), MeteoAlarm (8).
// 15.23: testo confrontato con ciò che fa il codice (assistenza, posizione, città, fornitori, memoria del telefono). Le righe dalla 15.21 in poi NON sono state lette da un legale.
const PRIVACY_IT = [
  { h: "1. Titolare del trattamento e contatti", p: "Il titolare del trattamento è Umberto Natalizio, persona fisica, con domicilio in via Matermania n. 6, 80073 Capri (NA), codice fiscale NTLMRT67B04F839F («Beeweat», «noi»).\nPer qualsiasi richiesta sui tuoi dati personali scrivi a privacy@beeweat.com. Per le questioni legali e sui Termini scrivi a legal@beeweat.com.\nQuesta informativa è resa ai sensi degli articoli 13 e 14 del Regolamento (UE) 2016/679 (GDPR) e vale per l'app Beeweat sul web (beeweat.com, app.beeweat.com) e per le app scaricate dagli store. Le parole dell'app (ape, alveare, cielo, Raggio, zaino, occhi dell'alveare, Bee-Eye) hanno il significato dato al punto 1 dei Termini." },
  { h: "2. Quali dati trattiamo", p: "Trattiamo solo i dati che servono a far funzionare Beeweat. Non compriamo dati da terzi e non ti profiliamo per la pubblicità.\n• Email e password (cifrata): li inserisci alla registrazione; servono a creare e proteggere l'account.\n• Nome dell'ape, città, immagine del profilo: sono pubblici; servono a mostrarti alle altre api. Nome e immagine li scegli tu; la città segue il posto in cui usi l'app, finché non la scrivi tu dal Profilo (punto 4).\n• Genere (facoltativo): lo indichi tu nel Profilo, se vuoi; serve solo a statistiche aggregate (punto 7).\n• Cieli (foto, video di 5 secondi senza audio, descrizione, condizione, temperatura, direzione della bussola, ora): li crei tu con Scatta; sono il servizio stesso: feed, Radar, BeeCast.\n• Posizione: viene dal GPS del telefono, con il tuo permesso; all'apertura l'app usa anche una zona approssimativa ricavata dall'indirizzo IP. Serve a mettere il cielo sulla mappa e a mostrarti ciò che hai intorno; viene arrotondata prima di lasciare il telefono (punto 4).\n• Messaggi e commenti: li scrivi tu nelle chat dirette, di gruppo, dei luoghi e sotto i cieli; servono a farli arrivare ai destinatari.\n• Stelle, visualizzazioni, seguiti, blocchi, segnalazioni: nascono dall'uso dell'app; servono a far funzionare il social e la moderazione.\n• Eventi: li pubblichi tu, con luogo ed eventuali contatti; servono a mostrarli nel Raggio.\n• Preferenze (Raggio, lingua, notifiche, conferma di lettura): le imposti tu; servono a ricordare le tue scelte.\n• Dati tecnici (indirizzo IP, tipo di dispositivo e browser, data e ora degli accessi, token per le notifiche push): li genera il collegamento; servono a sicurezza, diagnosi dei guasti, invio delle notifiche.\n• Ultimo ingresso ed errori dell'app: a ogni ingresso, e poi ogni 10 minuti mentre usi l'app, registriamo data e ora, versione dell'app, tipo di telefono, se l'app è installata e se le notifiche sono attive; quando qualcosa non funziona registriamo anche l'errore (titolo e dettaglio tecnico, schermata, ora). Servono all'assistenza e a correggere i guasti.\n• Assistenza: le richieste che scrivi al Centro assistenza, il loro stato e gli appunti che gli amministratori prendono per seguirle; servono ad aiutarti.\n• Collegamento in corso: chi ha l'app aperta in questo momento; serve a contare le api presenti e all'assistenza.\n• Dati della manutenzione a distanza (versione dell'app, telefono, sistema e browser, rete, permessi concessi o negati, spazio libero, numero di cieli in attesa, ultimi errori dell'app): arrivano agli amministratori solo se lo autorizzi, per 1 ora; servono a risolvere un problema della tua app (punto 10).\nEmail, password, nome dell'ape e città servono per avere un account: senza non possiamo crearlo. Gli altri dati dipendono da come usi l'app.\nNon chiediamo e non vogliamo dati sulla salute, sulle opinioni o altri dati particolari: non inserirli in descrizioni, messaggi o eventi." },
  { h: "3. Perché li trattiamo e su quale base giuridica", p: "• Creare l'account e fornirti il servizio (pubblicare cieli, feed, Radar, BeeCast, chat, eventi, notifiche che hai scelto): esecuzione del contratto, cioè i Termini (art. 6.1.b GDPR).\n• Usare fotocamera e posizione del telefono: il permesso che dai tramite il sistema operativo, revocabile quando vuoi; senza posizione non si pubblica, perché il cielo nel posto in cui sei è l'oggetto del servizio (art. 6.1.b).\n• Controllo automatico delle foto, moderazione, segnalazioni, blocchi, sospensioni: esecuzione del contratto e legittimo interesse a tenere l'alveare sicuro e fatto di cieli veri (art. 6.1.b e 6.1.f).\n• Statistiche aggregate sull'uso dell'app, compresa la stima del genere dal nome (punto 7): legittimo interesse a capire e migliorare il servizio (art. 6.1.f).\n• Assistenza e correzione dei guasti (ultimo ingresso, collegamento in corso, errori dell'app, appunti degli amministratori): legittimo interesse ad aiutarti e a far funzionare l'app (art. 6.1.f). Puoi opporti (punto 11).\n• Indicazione facoltativa del genere: il tuo consenso, che revochi togliendo l'indicazione dal Profilo (art. 6.1.a).\n• Manutenzione a distanza: il tuo consenso, chiesto ogni volta, che revochi toccando «Interrompi» (art. 6.1.a).\n• Sicurezza, prevenzione di abusi e accessi non autorizzati: legittimo interesse (art. 6.1.f).\n• Rispondere alle autorità e conservare ciò che la legge impone: obbligo legale (art. 6.1.c).\nNon prendiamo decisioni che producono effetti giuridici su di te con mezzi soltanto automatici: il controllo delle foto decide solo se un cielo può partire, e sospensioni o chiusure dell'account sono sempre decise da una persona (punto 5).\nNon usiamo i tuoi dati per pubblicità mirata e non li vendiamo." },
  { h: "4. Posizione, fotocamera e video", p: "Posizione. Beeweat chiede la posizione del telefono all'apertura e la usa per mostrarti feed, Radar e BeeCast del punto in cui sei e per collocare i cieli che pubblichi. Prima di lasciare il telefono le coordinate vengono arrotondate a circa 1 km: sul nostro server e sulla mappa arriva solo la zona, mai il punto esatto, mai la tua casa. Nel Radar la tua posizione è mostrata solo a te.\nPer inviarti gli avvisi di maltempo vicino a te conserviamo sul server la tua ultima zona, aggiornata quando usi l'app con quegli avvisi attivi.\nNome del posto. Il nome (per esempio «Capri») è ricavato dalle coordinate tramite i servizi di terzi del punto 8. Per non confondere due paesi vicini, a loro le coordinate arrivano arrotondate a circa 100 metri, insieme all'indirizzo IP e senza nome né email.\nZona dalla rete. All'apertura Vercel ricava dall'indirizzo IP una zona approssimativa: serve a mostrarti qualcosa prima che il GPS risponda, o se non lo consenti. La usiamo come le altre zone e non ne teniamo uno storico.\nCittà del profilo. È pubblica e si aggiorna da sola con il posto in cui usi l'app. Se preferisci una città fissa, scrivila dal Profilo: su quel telefono non cambierà più da sola.\nFotocamera. L'app usa la fotocamera solo quando apri Scatta. Non accede all'archivio fotografico del telefono e non usa mai il microfono: i video sono di 5 secondi e senza audio.\nCome togliere i permessi. Posizione e fotocamera si revocano dalle impostazioni del telefono o del browser. Senza fotocamera non puoi scattare; senza posizione non puoi pubblicare, ma il resto dell'app resta usabile.\nBussola. Se lo consenti, l'app legge l'orientamento del telefono per annotare verso dove guarda la fotocamera (per esempio «NE»). Il dato viaggia con il cielo." },
  { h: "5. Controllo automatico delle foto, intelligenza artificiale e moderazione", p: "Ogni cielo passa un controllo automatico prima di partire, in due livelli.\n• Sul telefono (occhi dell'alveare). Modelli di riconoscimento delle immagini girano dentro l'app e cercano persone in primo piano, interni, schermi, nudità e la presenza di cielo. La foto non lascia il telefono per questo controllo.\n• Sul nostro server (Bee-Eye), solo nei casi dubbi. Una miniatura della foto, insieme alla condizione scelta, alla descrizione e al dato meteo del posto, viene inviata a un servizio di intelligenza artificiale fornito da Anthropic. Non inviamo nome, email né posizione. Il servizio risponde se si vede un cielo vero e con quale condizione; non usiamo la risposta per altro.\nIl risultato è un verdetto che viaggia con il cielo. Il database rifiuta i cieli con verdetto negativo e tiene fuori dal feed, in attesa di una verifica degli amministratori, quelli arrivati senza verdetto. Nel video viene controllato il primo fotogramma.\nIl controllo può sbagliare. Se un cielo viene rifiutato vedi il motivo e puoi rifarlo; se pensi che il rifiuto sia ingiusto, scrivici dal Centro assistenza e lo guarda una persona.\nModerazione umana. Gli amministratori vedono i cieli pubblicati, le segnalazioni ricevute e, per ogni ape, i numeri della sua attività. Possono correggere, premiare, archiviare o rimuovere un contenuto e sospendere o chiudere un account secondo i Termini. Queste decisioni non sono mai prese solo da un sistema automatico." },
  { h: "6. Chi vede cosa", p: "• Nome dell'ape, città, immagine del profilo, grado, numero di cieli e di stelle: tutte le api.\n• Cieli (foto, video, descrizione, zona, ora, temperatura): tutte le api, nei reel pubblici per il mese in corso e il precedente, poi nel tuo storico consultabile dal Profilo; chi riceve un link condiviso fuori dall'app.\n• Commenti sotto un cielo, chat dei luoghi, eventi: tutte le api.\n• Chat dirette e di gruppo: solo i partecipanti.\n• Chi segui e chi ti segue: tu, nelle tue liste; l'ape seguita riceve un avviso.\n• Chi hai bloccato: solo tu e gli amministratori; l'ape bloccata non viene avvisata.\n• Chi ha segnalato un contenuto: solo gli amministratori, mai l'ape segnalata.\n• Email: solo gli amministratori, per l'assistenza e la gestione dell'account.\n• Ultimo ingresso, errori dell'app e appunti di assistenza: solo gli amministratori.\n• Chi è collegato in questo momento: gli amministratori; le altre api vedono solo quante sono.\n• Genere indicato: nessuna ape; gli amministratori lo vedono nella scheda dell'ape e nelle statistiche.\n• Dati della manutenzione a distanza: solo gli amministratori.\n• Posizione esatta: nessuno; sul server arriva solo la zona di circa 1 km.\nGli amministratori leggono una chat diretta solo quando una delle due api scrive a un amministratore dal Centro assistenza, oppure nei limiti necessari a verificare una segnalazione o un obbligo di legge.\nSe blocchi un'ape non vedi più i suoi cieli, commenti e messaggi, e nessuno dei due può scrivere all'altro." },
  { h: "7. Statistiche e indicazione del genere", p: "Usiamo i dati dell'app in forma aggregata per capire come viene usata: quanti cieli, a che ora, con quale tempo, in quali città, quante iscrizioni. Queste statistiche non identificano nessuno.\nNel Profilo puoi indicare, se vuoi, se sei donna, uomo o altro. Serve solo alle statistiche dell'alveare, non è mostrato alle altre api e puoi toglierlo quando vuoi.\nPer chi non lo indica, le statistiche sul genere usano una stima ricavata dal nome dell'ape. È dichiarata come stima, serve solo al totale dell'alveare e non viene salvata nel profilo della singola ape.\nDai cieli pubblicati ricaviamo dati meteorologici aggregati (condizione osservata, zona, ora) per l'avviso di maltempo in avvicinamento di BeeCast." },
  { h: "8. Fornitori di servizi e trasferimenti fuori dall'UE", p: "Per funzionare, Beeweat si appoggia ai fornitori qui sotto. Quelli che trattano dati personali per nostro conto agiscono come responsabili del trattamento.\n• Supabase — database, autenticazione, archiviazione di foto e video, tempo reale. Riceve i dati dell'account e i contenuti.\n• Vercel — pubblicazione dell'app (app.beeweat.com). Riceve indirizzo IP e richieste tecniche; dall'indirizzo IP ricava la zona approssimativa (punto 4).\n• Serverplan — sito beeweat.com e caselle di posta. Riceve l'indirizzo IP e le email che ci scrivi.\n• Anthropic (Bee-Eye) — verifica delle foto dubbie. Riceve miniatura della foto, condizione scelta, descrizione e dato meteo del posto; né nome né posizione.\n• Open-Meteo — temperatura allo scatto, previsioni, mare, nuvole. Riceve coordinate arrotondate e indirizzo IP.\n• MeteoAlarm (meteoalarm.org) — allerte ufficiali in Italia. Le chiede il nostro server: non riceve dati personali.\n• Solano (solanometeo.fr) — allerte ufficiali fuori dall'Italia, rischio temporali. Riceve coordinate arrotondate.\n• OpenStreetMap / Nominatim, Photon, BigDataCloud — nome del posto dalle coordinate; ricerca dell'indirizzo di un evento. Ricevono le coordinate arrotondate a circa 100 metri o l'indirizzo cercato, e l'indirizzo IP.\n• Google Maps — mappa nel dettaglio di un evento e link «Apri in Google Maps». Riceve coordinate dell'evento, indirizzo IP, eventuali cookie di Google.\n• RainViewer, EUMETSAT, Esri — radar pioggia e immagini satellitari. Ricevono richieste di mappa e indirizzo IP.\n• NOAA — CO₂ nell'aria in BeeCast. Non riceve dati personali.\n• esm.sh, unpkg, jsDelivr — caricamento dei modelli di controllo foto, della mappa degli eventi e di parti del sito. Ricevono l'indirizzo IP.\n• Google (Fonts e Cloud Storage) — caratteri di scrittura dell'app e del sito, modelli di controllo foto. Riceve l'indirizzo IP.\n• Apple, Google — store e notifiche push. Ricevono i token di notifica.\nAlcuni di questi fornitori hanno sede o server fuori dallo Spazio Economico Europeo, in particolare negli Stati Uniti. In quel caso il trasferimento avviene verso soggetti aderenti al Data Privacy Framework UE-USA o sulla base delle Clausole Contrattuali Standard della Commissione europea. Per sapere quale garanzia vale per un fornitore, e averne una copia, scrivi a privacy@beeweat.com." },
  { h: "9. Per quanto tempo conserviamo i dati", p: "• Account e profilo: finché l'account esiste.\n• Cieli (foto e video): nei reel pubblici per il mese in corso e il precedente; poi nel tuo storico personale finché l'account esiste o finché non li elimini.\n• Messaggi: finché l'account esiste o finché non li cancelli; se svuoti una chat diretta sparisce anche per l'altra ape.\n• Eventi: fino alla scadenza e poi finché l'account esiste, salvo che tu li elimini.\n• Ultima zona per gli avvisi: sovrascritta a ogni uso dell'app; eliminata con l'account.\n• Ultimo ingresso: sovrascritto a ogni ingresso; eliminato con l'account.\n• Errori dell'app: 90 giorni; eliminati prima se elimini l'account.\n• Appunti di assistenza: finché l'account esiste, o finché un amministratore non li cancella.\n• Collegamento in corso: non viene conservato, finisce quando chiudi l'app.\n• Segnalazioni e contenuti segnalati: fino alla fine della verifica e per il tempo necessario a gestire eventuali contestazioni.\n• Sospensioni: per la loro durata e per lo storico dell'account.\n• Log tecnici dei fornitori: secondo i tempi di ciascun fornitore.\n• Manutenzione a distanza (dati tecnici, interventi eseguiti e chi li ha chiesti): 1 giorno dalla fine del permesso. Una richiesta a cui non rispondi scade dopo 7 giorni e si cancella il giorno dopo.\n• Statistiche aggregate: senza limite, perché non contengono dati personali.\nQuando elimini un cielo la rimozione è immediata. Quando elimini l'account dal Profilo («Elimina account») cancelliamo profilo, cieli, foto e video, messaggi, stelle, seguiti, blocchi, eventi, preferenze e iscrizioni alle notifiche. Restano solo le statistiche aggregate e i dati che la legge ci impone di conservare, oltre ai tempi tecnici di rotazione delle copie di sicurezza." },
  { h: "10. Memoria sul dispositivo, notifiche e manutenzione a distanza", p: "Beeweat non usa cookie di profilazione né strumenti di tracciamento pubblicitario.\nSul tuo telefono l'app salva, nella memoria del browser, solo ciò che le serve per funzionare: la sessione di accesso, l'ultima email usata per entrare, le tue preferenze (Raggio, lingua, luoghi seguiti), la tua ultima posizione, una copia degli ultimi cieli per aprirsi subito anche senza rete e lo zaino con i cieli in attesa di partire. Questi dati restano sul dispositivo. Uscendo dall'account si chiude la sessione; per cancellare anche il resto elimina i dati del sito dalle impostazioni del browser, o disinstalla l'app. Se elimini l'account, l'app li cancella dal telefono che stai usando.\nLa mappa di Google nel dettaglio di un evento può impostare cookie di Google, alle condizioni di Google.\nLe notifiche (stelle, commenti, messaggi, avvisi di maltempo, avvisi degli amministratori) richiedono il permesso del sistema. Per inviarle conserviamo un identificativo del tuo dispositivo fornito da Apple, Google o dal browser. Le scegli e le spegni dal Profilo; spegnendole l'identificativo non viene più usato.\nManutenzione a distanza. Se l'app ti dà problemi puoi autorizzare gli amministratori a fare manutenzione per 1 ora: lo decidi tu scrivendo dal Centro assistenza, oppure rispondendo a una loro richiesta. Senza il tuo sì non parte nulla, e prima di decidere vedi i dati che riceveranno (punto 2).\nIn quell'ora, e solo mentre tieni aperta l'app, gli amministratori possono rileggere quei dati, aggiornare l'app, svuotarne la memoria temporanea, registrare di nuovo le notifiche e far ripartire i cieli che hai già pubblicato e sono in attesa. Per questa via non vedono messaggi, foto, posizione, password o contatti e non possono agire a tuo nome. Puoi fermare tutto in ogni momento toccando «Interrompi». La manutenzione a distanza non sarà attiva prima del 20 gennaio 2027." },
  { h: "11. I tuoi diritti", p: "Puoi esercitare in ogni momento i diritti che il GDPR ti riconosce. Molti li eserciti da solo, dentro l'app.\n• Accesso e copia dei dati (artt. 15 e 20): scrivi a privacy@beeweat.com; ti mandiamo i dati che ti riguardano, compresi i tuoi contenuti e gli eventuali appunti di assistenza, in un formato leggibile.\n• Rettifica (art. 16): nome, città, immagine e genere si cambiano dal Profilo; descrizione e condizione di un cielo dal cielo stesso.\n• Cancellazione (art. 17): un cielo o un messaggio si eliminano dall'app; l'intero account da Profilo → «Elimina account», o scrivendoci.\n• Limitazione e opposizione (artt. 18 e 21): scrivi a privacy@beeweat.com, in particolare per i dati trattati in base al legittimo interesse: statistiche, ultimo ingresso, errori dell'app, appunti di assistenza.\n• Revoca del consenso: permessi di fotocamera, posizione e notifiche dalle impostazioni del telefono; genere dal Profilo; manutenzione a distanza con «Interrompi».\n• Intervento umano sul controllo automatico (art. 22): dal Centro assistenza, «Chat con gli amministratori».\nRispondiamo entro un mese dalla richiesta. Possiamo chiederti di confermare la tua identità scrivendoci dall'email dell'account.\nSe ritieni che il trattamento violi la legge puoi proporre reclamo al Garante per la protezione dei dati personali (garanteprivacy.it) o all'autorità del Paese UE in cui vivi." },
  { h: "12. Minori", p: "Beeweat è riservata a chi ha almeno 14 anni, l'età del consenso digitale in Italia; se lo store o la legge del tuo Paese fissano un'età più alta, vale quella. Non raccogliamo consapevolmente dati di chi è più giovane: se scopriamo un account di un minore di 14 anni lo chiudiamo e ne cancelliamo i dati. Un genitore che ritiene che il figlio si sia iscritto può scriverci a privacy@beeweat.com." },
  { h: "13. Sicurezza", p: "Proteggiamo i dati con misure tecniche e organizzative adeguate al rischio.\n• Le password sono conservate solo in forma cifrata dal servizio di autenticazione; noi non le vediamo.\n• Tutte le comunicazioni tra l'app e i server sono cifrate (HTTPS).\n• Il database applica regole di accesso riga per riga: ogni ape scrive solo a proprio nome, le chat dirette sono leggibili solo dai due partecipanti, le funzioni di amministrazione controllano il ruolo sul server.\n• Limiti di frequenza su cieli, messaggi, eventi e segnalazioni contro gli abusi.\n• L'accesso all'area riservata è limitato agli amministratori.\nNessun sistema è sicuro al cento per cento. In caso di violazione dei dati che comporti un rischio per te, ti avvisiamo e informiamo il Garante nei tempi previsti dalla legge." },
  { h: "14. Modifiche e contatti", p: "Aggiorniamo questa informativa quando cambiano l'app, la legge o i fornitori. Le modifiche rilevanti vengono annunciate nell'app almeno 15 giorni prima. La versione in vigore è sempre consultabile dal Profilo (Impostazioni → Centro assistenza) e su beeweat.com.\n• Dati personali: privacy@beeweat.com\n• Termini e questioni legali: legal@beeweat.com\n• Assistenza: dal Profilo, Centro assistenza, «Chat con gli amministratori»\n• Titolare: Umberto Natalizio, via Matermania n. 6, 80073 Capri (NA)\nUltimo aggiornamento: 1 gennaio 2027 (manutenzione a distanza: punti 2, 3, 6, 9, 10 e 11; assistenza, ultimo ingresso ed errori dell'app: punti 2, 3, 6, 9 e 11; posizione e città del profilo: punti 2 e 4; fornitori: punto 8; memoria del telefono: punto 10). Versione dell'app di riferimento: 15.23." },
];
const PRIVACY_EN = [
  { h: "1. Data controller and contacts", p: "The data controller is Umberto Natalizio, a natural person, domiciled at via Matermania 6, 80073 Capri (NA), Italy, tax code NTLMRT67B04F839F (“Beeweat”, “we”).\nFor any request about your personal data write to privacy@beeweat.com. For legal matters and the Terms write to legal@beeweat.com.\nThis policy is provided under Articles 13 and 14 of Regulation (EU) 2016/679 (GDPR) and applies to the Beeweat app on the web (beeweat.com, app.beeweat.com) and to the apps downloaded from the stores. The app's words (bee, hive, sky, Range, backpack, eyes of the hive, Bee-Eye) have the meaning given in section 1 of the Terms. This English version is a courtesy translation: if it differs from the Italian text, the Italian text prevails." },
  { h: "2. What data we process", p: "We process only the data needed to make Beeweat work. We do not buy data from third parties and we do not profile you for advertising.\n• Email and password (encrypted): you enter them when you sign up; they are used to create and protect the account.\n• Bee name, town, profile picture: they are public; they show you to the other bees. You choose the name and the picture; the town follows the place where you use the app, until you write it yourself in the Profile (section 4).\n• Gender (optional): you state it in the Profile, if you wish; used only for aggregate statistics (section 7).\n• Skies (photo, 5-second video without audio, caption, condition, temperature, compass direction, time): you create them with Shoot; they are the service itself: feed, Radar, BeeCast.\n• Location: it comes from the phone's GPS, with your permission; on opening, the app also uses an approximate area derived from the IP address. It places the sky on the map and shows you what is around you; it is rounded before leaving the phone (section 4).\n• Messages and comments: you write them in direct, group and place chats and under the skies; they are used to deliver them to the recipients.\n• Stars, views, follows, blocks, reports: they arise from using the app; they make the social features and moderation work.\n• Events: you publish them, with a place and any contact details; they are shown within the Range.\n• Preferences (Range, language, notifications, read receipts): you set them; they remember your choices.\n• Technical data (IP address, device and browser type, date and time of access, push notification tokens): generated by the connection; used for security, troubleshooting and sending notifications.\n• Last access and app errors: at each access, and then every 10 minutes while you use the app, we record date and time, app version, type of phone, whether the app is installed and whether notifications are on; when something does not work we also record the error (title and technical detail, screen, time). Used for support and to fix faults.\n• Support: the requests you write to the Help Centre, their status and the notes the administrators take to follow them up; used to help you.\n• Current connection: who has the app open at this moment; used to count the bees present and for support.\n• Remote maintenance data (app version, phone, system and browser, network, permissions granted or denied, free space, number of skies waiting, latest app errors): they reach the administrators only if you authorise it, for 1 hour; used to solve a problem with your app (section 10).\nEmail, password, bee name and town are needed to have an account: without them we cannot create it. The other data depend on how you use the app.\nWe do not ask for and do not want health data, opinions or other special categories of data: do not put them in captions, messages or events." },
  { h: "3. Why we process them and on what legal basis", p: "• Creating the account and providing the service (publishing skies, feed, Radar, BeeCast, chats, events, the notifications you chose): performance of the contract, i.e. the Terms (Art. 6.1.b GDPR).\n• Using the phone's camera and location: the permission you give through the operating system, which you can withdraw at any time; without location you cannot publish, because the sky in the place where you are is the object of the service (Art. 6.1.b).\n• Automatic photo check, moderation, reports, blocks, suspensions: performance of the contract and legitimate interest in keeping the hive safe and made of real skies (Art. 6.1.b and 6.1.f).\n• Aggregate statistics on the use of the app, including the estimate of gender from the name (section 7): legitimate interest in understanding and improving the service (Art. 6.1.f).\n• Support and fixing faults (last access, current connection, app errors, administrators' notes): legitimate interest in helping you and keeping the app working (Art. 6.1.f). You can object (section 11).\n• Optional indication of gender: your consent, which you withdraw by removing it from the Profile (Art. 6.1.a).\n• Remote maintenance: your consent, asked every time, which you withdraw by tapping “Stop” (Art. 6.1.a).\n• Security, prevention of abuse and unauthorised access: legitimate interest (Art. 6.1.f).\n• Answering the authorities and keeping what the law requires: legal obligation (Art. 6.1.c).\nWe do not take decisions that produce legal effects on you by solely automated means: the photo check only decides whether a sky can be sent, and suspensions or account closures are always decided by a person (section 5).\nWe do not use your data for targeted advertising and we do not sell them." },
  { h: "4. Location, camera and video", p: "Location. Beeweat asks for the phone's location on opening and uses it to show you the feed, Radar and BeeCast for where you are and to place the skies you publish. Before leaving the phone, the coordinates are rounded to about 1 km: only the area reaches our server and the map, never the exact point, never your home. In the Radar your position is shown only to you.\nTo send you bad-weather alerts near you we keep your last area on the server, updated when you use the app with those alerts on.\nPlace name. The name (for example “Capri”) is derived from the coordinates through the third-party services in section 8. So as not to confuse two neighbouring towns, they receive the coordinates rounded to about 100 metres, together with the IP address and without name or email.\nArea from the network. On opening, Vercel derives an approximate area from the IP address: it lets us show you something before the GPS answers, or if you do not allow it. We use it like the other areas and keep no history of it.\nProfile town. It is public and updates by itself with the place where you use the app. If you prefer a fixed town, write it in the Profile: on that phone it will no longer change by itself.\nCamera. The app uses the camera only when you open Shoot. It does not access the phone's photo library and never uses the microphone: videos are 5 seconds long and have no audio.\nHow to remove permissions. Location and camera are withdrawn from the phone or browser settings. Without the camera you cannot shoot; without location you cannot publish, but the rest of the app remains usable.\nCompass. If you allow it, the app reads the phone's orientation to note where the camera is pointing (for example “NE”). This travels with the sky." },
  { h: "5. Automatic photo check, artificial intelligence and moderation", p: "Every sky goes through an automatic check before being sent, in two levels.\n• On the phone (eyes of the hive). Image recognition models run inside the app and look for people in the foreground, interiors, screens, nudity and the presence of sky. The photo does not leave the phone for this check.\n• On our server (Bee-Eye), only in doubtful cases. A thumbnail of the photo, together with the chosen condition, the caption and the weather data for the place, is sent to an artificial intelligence service provided by Anthropic. We do not send name, email or location. The service answers whether a real sky is visible and with what condition; we do not use the answer for anything else.\nThe result is a verdict that travels with the sky. The database rejects skies with a negative verdict and keeps out of the feed, pending a check by the administrators, those that arrive without a verdict. For videos the first frame is checked.\nThe check can be wrong. If a sky is rejected you see the reason and can retake it; if you think the rejection is unfair, write to us from the Help Centre and a person will look at it.\nHuman moderation. Administrators see the published skies, the reports received and, for each bee, the figures of its activity. They can correct, award, archive or remove content and suspend or close an account under the Terms. These decisions are never taken by an automatic system alone." },
  { h: "6. Who sees what", p: "• Bee name, town, profile picture, rank, number of skies and stars: all bees.\n• Skies (photo, video, caption, area, time, temperature): all bees, in the public reels for the current month and the previous one, then in your history available from the Profile; anyone who receives a link shared outside the app.\n• Comments under a sky, place chats, events: all bees.\n• Direct and group chats: only the participants.\n• Who you follow and who follows you: you, in your lists; the bee you follow receives a notice.\n• Who you have blocked: only you and the administrators; the blocked bee is not notified.\n• Who reported a piece of content: only the administrators, never the reported bee.\n• Email: only the administrators, for support and account management.\n• Last access, app errors and support notes: only the administrators.\n• Who is connected at this moment: the administrators; the other bees see only how many there are.\n• Stated gender: no bee; administrators see it in the bee's record and in the statistics.\n• Remote maintenance data: only the administrators.\n• Exact location: nobody; only the area of about 1 km reaches the server.\nAdministrators read a direct chat only when one of the two bees writes to an administrator from the Help Centre, or within the limits needed to check a report or comply with a legal obligation.\nIf you block a bee you no longer see its skies, comments and messages, and neither of you can write to the other." },
  { h: "7. Statistics and indication of gender", p: "We use the app's data in aggregate form to understand how it is used: how many skies, at what time, in what weather, in which towns, how many sign-ups. These statistics identify no one.\nIn the Profile you can state, if you wish, whether you are a woman, a man or other. It is used only for the hive's statistics, it is not shown to the other bees and you can remove it whenever you want.\nFor those who do not state it, gender statistics use an estimate derived from the bee's name. It is declared as an estimate, is used only for the hive's total and is not saved in the individual bee's profile.\nFrom the published skies we derive aggregate weather data (observed condition, area, time) for BeeCast's approaching bad-weather alert." },
  { h: "8. Service providers and transfers outside the EU", p: "To work, Beeweat relies on the providers below. Those that process personal data on our behalf act as data processors.\n• Supabase — database, authentication, storage of photos and videos, realtime. Receives account data and content.\n• Vercel — publication of the app (app.beeweat.com). Receives IP address and technical requests; from the IP address it derives the approximate area (section 4).\n• Serverplan — beeweat.com website and mailboxes. Receives the IP address and the emails you write to us.\n• Anthropic (Bee-Eye) — check of doubtful photos. Receives the photo thumbnail, chosen condition, caption and weather data for the place; neither name nor location.\n• Open-Meteo — temperature at the time of the shot, forecasts, sea, clouds. Receives rounded coordinates and IP address.\n• MeteoAlarm (meteoalarm.org) — official alerts in Italy. Our server asks for them: it receives no personal data.\n• Solano (solanometeo.fr) — official alerts outside Italy, thunderstorm risk. Receives rounded coordinates.\n• OpenStreetMap / Nominatim, Photon, BigDataCloud — place name from coordinates; search for an event's address. They receive the coordinates rounded to about 100 metres or the address searched, and the IP address.\n• Google Maps — map in an event's detail and the “Open in Google Maps” link. Receives the event's coordinates, IP address, any Google cookies.\n• RainViewer, EUMETSAT, Esri — rain radar and satellite imagery. They receive map requests and IP address.\n• NOAA — CO₂ in the air in BeeCast. Receives no personal data.\n• esm.sh, unpkg, jsDelivr — loading of the photo-check models, the events map and parts of the website. They receive the IP address.\n• Google (Fonts and Cloud Storage) — typefaces of the app and the website, photo-check models. Receives the IP address.\n• Apple, Google — stores and push notifications. They receive notification tokens.\nSome of these providers are based or have servers outside the European Economic Area, in particular in the United States. In that case the transfer is made to entities adhering to the EU-US Data Privacy Framework or on the basis of the European Commission's Standard Contractual Clauses. To know which safeguard applies to a provider, and to have a copy of it, write to privacy@beeweat.com." },
  { h: "9. How long we keep the data", p: "• Account and profile: as long as the account exists.\n• Skies (photos and videos): in the public reels for the current month and the previous one; then in your personal history as long as the account exists or until you delete them.\n• Messages: as long as the account exists or until you delete them; if you clear a direct chat it disappears for the other bee too.\n• Events: until they expire and then as long as the account exists, unless you delete them.\n• Last area for alerts: overwritten every time you use the app; deleted with the account.\n• Last access: overwritten at each access; deleted with the account.\n• App errors: 90 days; deleted earlier if you delete the account.\n• Support notes: as long as the account exists, or until an administrator deletes them.\n• Current connection: not kept, it ends when you close the app.\n• Reports and reported content: until the check is completed and for the time needed to handle any disputes.\n• Suspensions: for their duration and for the account's history.\n• Providers' technical logs: according to each provider's retention times.\n• Remote maintenance (technical data, work done and who requested it): 1 day from the end of the permission. A request you do not answer expires after 7 days and is deleted the following day.\n• Aggregate statistics: without limit, because they contain no personal data.\nWhen you delete a sky, removal is immediate. When you delete the account from the Profile (“Delete account”) we delete profile, skies, photos and videos, messages, stars, follows, blocks, events, preferences and notification subscriptions. Only aggregate statistics and the data the law requires us to keep remain, plus the technical rotation time of backups." },
  { h: "10. Storage on the device, notifications and remote maintenance", p: "Beeweat uses no profiling cookies and no advertising tracking tools.\nOn your phone the app saves, in the browser's storage, only what it needs to work: the login session, the last email used to log in, your preferences (Range, language, followed places), your last position, a copy of the latest skies so it opens at once even without a connection, and the backpack with the skies waiting to be sent. These data stay on the device. Logging out closes the session; to delete the rest as well, clear the site's data from the browser settings or uninstall the app. If you delete the account, the app deletes them from the phone you are using.\nThe Google map in an event's detail may set Google cookies, under Google's terms.\nNotifications (stars, comments, messages, bad-weather alerts, notices from the administrators) require the system's permission. To send them we keep an identifier of your device provided by Apple, Google or the browser. You choose them and turn them off from the Profile; once turned off, the identifier is no longer used.\nRemote maintenance. If the app gives you trouble you can authorise the administrators to do maintenance for 1 hour: you decide, by writing from the Help Centre or by answering a request from them. Without your yes nothing is sent, and before deciding you see the data they will receive (section 2).\nDuring that hour, and only while you keep the app open, the administrators can re-read those data, update the app, clear its temporary memory, register notifications again and resend the skies you have already published that are waiting. In this way they cannot see messages, photos, location, passwords or contacts, and they cannot act on your behalf. You can stop everything at any time by tapping “Stop”. Remote maintenance will not be active before 20 January 2027." },
  { h: "11. Your rights", p: "You can exercise at any time the rights the GDPR gives you. Many of them you exercise yourself, inside the app.\n• Access and copy of the data (Arts. 15 and 20): write to privacy@beeweat.com; we will send you the data concerning you, including your content and any support notes, in a readable format.\n• Rectification (Art. 16): name, town, picture and gender are changed from the Profile; a sky's caption and condition from the sky itself.\n• Erasure (Art. 17): a sky or a message is deleted from the app; the whole account from Profile → “Delete account”, or by writing to us.\n• Restriction and objection (Arts. 18 and 21): write to privacy@beeweat.com, in particular for the data processed on the basis of legitimate interest: statistics, last access, app errors, support notes.\n• Withdrawal of consent: camera, location and notification permissions from the phone settings; gender from the Profile; remote maintenance with “Stop”.\n• Human intervention on the automatic check (Art. 22): from the Help Centre, “Chat with the administrators”.\nWe reply within one month of the request. We may ask you to confirm your identity by writing to us from the account's email.\nIf you believe the processing breaks the law you can lodge a complaint with the Italian Data Protection Authority (garanteprivacy.it) or with the authority of the EU country where you live." },
  { h: "12. Minors", p: "Beeweat is reserved for people aged 14 or over, the age of digital consent in Italy; if the store or the law of your country sets a higher age, that one applies. We do not knowingly collect data from younger people: if we discover an account belonging to a child under 14 we close it and delete its data. A parent who believes their child has signed up can write to us at privacy@beeweat.com." },
  { h: "13. Security", p: "We protect the data with technical and organisational measures appropriate to the risk.\n• Passwords are stored only in encrypted form by the authentication service; we do not see them.\n• All communications between the app and the servers are encrypted (HTTPS).\n• The database applies row-level access rules: each bee writes only in its own name, direct chats can be read only by the two participants, administration functions check the role on the server.\n• Rate limits on skies, messages, events and reports against abuse.\n• Access to the reserved area is limited to administrators.\nNo system is one hundred per cent secure. In the event of a data breach that involves a risk for you, we will notify you and inform the Data Protection Authority within the time set by law." },
  { h: "14. Changes and contacts", p: "We update this policy when the app, the law or the providers change. Significant changes are announced in the app at least 15 days in advance. The version in force is always available from the Profile (Settings → Help Centre) and on beeweat.com.\n• Personal data: privacy@beeweat.com\n• Terms and legal matters: legal@beeweat.com\n• Support: from the Profile, Help Centre, “Chat with the administrators”\n• Controller: Umberto Natalizio, via Matermania 6, 80073 Capri (NA), Italy\nLast updated: 1 January 2027 (remote maintenance: sections 2, 3, 6, 9, 10 and 11; support, last access and app errors: sections 2, 3, 6, 9 and 11; location and profile town: sections 2 and 4; providers: section 8; phone storage: section 10). Reference app version: 15.23." },
];
const privacyFor = () => getLang() === "en" ? PRIVACY_EN : PRIVACY_IT;

// ─── TERMINI DI SERVIZIO ──────────────────────────────────────────────────────
// 14.82: Termini di Servizio definitivi, rivisti dal legale (10/11/2026). Testo di Beeweat: la versione inglese è qui sotto, non passa dal traduttore automatico.
// 15.24: ban senza data di fine e ricorso (8), coordinate (6), servizi di terzi (12), allineati a ciò che fa l'app. Queste righe NON sono state lette da un legale.
const TERMS_IT = [
  { h: "1. Chi siamo e definizioni", p: "Beeweat («l'App» o «il Servizio») è offerta da Umberto Natalizio, persona fisica, con domicilio in Capri (NA), via Matermania n. 6, codice fiscale NTLMRT67B04F839F, email legal@beeweat.com («Beeweat», «noi»). Il Servizio è disponibile come applicazione web su beeweat.com e app.beeweat.com e come app per iOS e Android scaricabile dagli store.\nIn questi Termini usiamo le parole dell'App:\n• Ape (o utente): la persona registrata.\n• Alveare: la comunità di tutte le api.\n• Cielo (o post): una foto del cielo — oppure un video di 5 secondi senza audio, accompagnato dalla sua foto — scattati al momento e pubblicati con posizione, condizione meteo, temperatura e, se vuoi, una descrizione.\n• Stella: l'apprezzamento che un'ape dà a un cielo. Occhi: le visualizzazioni. Foto premiata: un cielo scelto dagli amministratori.\n• Occhi dell'alveare e Bee-Eye: i controlli automatici sulle foto (sul telefono e sul server) descritti al punto 7.\n• Raggio: la distanza, da 10 a 100 km o «Mondo», che decide cosa vedi nel feed, nel radar e negli eventi.\n• Zaino: la coda sul telefono dove un cielo aspetta la connessione per partire.\n• Amministratori: le persone che gestiscono l'alveare dall'area riservata.\nUsando l'App accetti integralmente questi Termini e l'Informativa sulla privacy, che ne fa parte. Se non li accetti, non usare l'App." },
  { h: "2. Il Servizio", p: "Beeweat è un social del meteo fatto dalle persone: ogni ape fotografa il cielo che ha sopra, adesso, e l'alveare vede il tempo com'è davvero. Il Servizio è gratuito e comprende:\n• Feed: i cieli pubblicati nel tuo Raggio, in tutto il mondo o dalle api che segui, con stelle, commenti pubblici, condivisione e segnalazione.\n• Scatta: la pubblicazione di un cielo, foto o video di 5 secondi senza audio, solo con la fotocamera al momento dello scatto. Non è possibile caricare foto dall'archivio del telefono.\n• Radar: la mappa dei cieli e degli eventi intorno a te nelle ultime 6 ore.\n• BeeCast: previsioni, stato del mare, sole e luna, qualità dell'aria, allerte ufficiali di terzi e l'avviso di maltempo in avvicinamento, calcolato dai cieli pubblicati dalle api.\n• Eventi: segnalazioni meteo (temporali, mareggiate, strade chiuse) ed eventi social (feste, concerti, sagre) pubblicati dalle api.\n• BeeWorld: le api, i luoghi e i gruppi; chat dirette, chat di gruppo e chat dei luoghi.\n• Profilo: i tuoi cieli, archivio mese per mese, stelle, grado, seguiti e follower, impostazioni.\n• Zaino: se manca la rete, il cielo resta sul telefono e parte da solo al ritorno della connessione, dopo il controllo del punto 7.\nPossiamo aggiungere, modificare o togliere funzioni in qualsiasi momento, anche per esigenze tecniche o di sicurezza. Le funzioni che dipendono da servizi di terzi (punto 12) possono mancare quando quei servizi non rispondono." },
  { h: "3. Account ed età minima", p: "Per usare Beeweat serve un account: email, password, nome dell'ape e città. Il nome dell'ape è pubblico e dev'essere unico; puoi cambiarlo dal Profilo. Puoi registrarti anche con Google, Apple o Facebook, se disponibili.\nDevi avere almeno 14 anni. Se hai meno di 14 anni non puoi registrarti; se lo scopriamo, chiudiamo l'account. Gli store possono imporre un'età minima diversa: in quel caso vale quella.\nTi impegni a dare dati veritieri, a tenere riservata la password e a non cedere l'account ad altri. Sei responsabile di tutto ciò che avviene con il tuo account; se sospetti un accesso non autorizzato, cambia subito la password («Password dimenticata?») e scrivici dal Centro assistenza. Un'ape può avere un solo account." },
  { h: "4. Regole di condotta e contenuti vietati", p: "Beeweat è un posto per il cielo, il mare e la natura. Non è consentito pubblicare o inviare:\n• foto che non siano cielo, mare, natura o paesaggio scattati al momento: niente interni, schermi, foto di foto, oggetti, selfie;\n• persone riconoscibili in primo piano, e in ogni caso minori riconoscibili, senza il loro consenso;\n• contenuti illeciti, osceni, violenti, discriminatori, diffamatori, che incitano all'odio o che violano diritti altrui (privacy, immagine, diritto d'autore);\n• spam, pubblicità non autorizzata, link ingannevoli, informazioni meteo volutamente false o allarmistiche;\n• molestie, minacce o insistenze verso altre api, nelle chat o nei commenti;\n• tentativi di aggirare i controlli dell'App (posizione falsa, foto non in tempo reale, più account, automatismi) o di accedere a dati e sistemi non tuoi.\nLa descrizione di un cielo, la condizione scelta e la temperatura devono corrispondere a ciò che vedi. Le segnalazioni con il tasto «Segnala» vanno usate per contenuti che violano queste regole, non per disaccordi o antipatie: segnalazioni ripetute in malafede sono esse stesse una violazione." },
  { h: "5. I tuoi contenuti", p: "Resti titolare di ciò che pubblichi: foto, descrizioni, commenti, messaggi, eventi. Ci concedi una licenza non esclusiva, gratuita, valida in tutto il mondo per ospitare, mostrare, ridimensionare, distribuire e condividere questi contenuti dentro il Servizio, sul sito beeweat.com e nelle sue anteprime, e per ricavarne statistiche aggregate (quanti cieli, dove, a che ora, con quale tempo). La licenza dura finché il contenuto esiste nel Servizio. Non vendiamo i tuoi contenuti a terzi e non li usiamo in pubblicità senza chiedertelo.\nCiclo di vita di un cielo. Un cielo è un'osservazione di adesso:\n• resta sul Radar per 6 ore;\n• resta nei reel pubblici (il feed) per il mese in corso e per quello precedente;\n• poi esce dai reel pubblici e passa nel tuo storico personale («Reel precedenti», mese per mese), consultabile dal Profilo, dove resta finché esiste il tuo account o finché non lo elimini tu.\nStelle, occhi e commenti ricevuti restano acquisiti nel tuo grado anche se elimini il cielo. Puoi eliminare un tuo cielo in qualsiasi momento, con rimozione immediata; gli amministratori possono correggerne condizione, descrizione o posto, premiarlo o rimuoverlo.\nUn contenuto segnalato può essere conservato oltre questi termini fino alla fine della verifica; se la legge lo richiede, lo conserviamo e lo mettiamo a disposizione delle autorità.\nQuando condividi un cielo fuori dall'App (link beeweat.com), chi riceve il link vede foto, descrizione, nome dell'ape e posto." },
  { h: "6. Fotocamera, posizione e dati meteo", p: "Fotocamera. L'App usa la fotocamera (mai il microfono) solo quando apri Scatta. Foto e video si fanno al momento; l'App non accede all'archivio fotografico del telefono. Il permesso lo dà il sistema operativo e puoi revocarlo quando vuoi.\nPosizione. Per pubblicare un cielo serve la posizione del telefono: è il senso stesso di Beeweat (feed, Radar e BeeCast lavorano sul punto in cui sei). Le coordinate vengono arrotondate sul telefono a circa 1 km prima di partire: sul server e sulla mappa arriva solo la zona, mai il punto esatto, mai la tua casa. Il nome del posto (es. «Piano di Sorrento») è ricavato dalle coordinate con servizi di terzi, che le ricevono arrotondate a circa 100 metri, e può essere corretto. Senza posizione non si pubblica; il resto dell'App resta usabile. Nel Radar la tua posizione è mostrata solo a te.\nDati meteo. Temperatura allo scatto, previsioni, stato del mare, sole e luna, CO₂ e allerte ufficiali vengono da fonti pubbliche di terzi (punto 12) e sono indicativi: non garantiamo esattezza, completezza o tempestività. Puoi correggere a mano la temperatura di un tuo cielo. L'avviso di maltempo in avvicinamento di BeeCast nasce dai cieli pubblicati dalle api nel tuo Raggio: è un'osservazione collaborativa, non una previsione professionale." },
  { h: "7. Controllo automatico delle foto e moderazione", p: "Ogni cielo, prima di partire, passa un controllo in quattro passi: il modello meteo del posto, la tua descrizione, la condizione che hai scelto e la foto. La foto è analizzata da sistemi automatici («occhi dell'alveare») che girano sul telefono: riconoscono oggetti, scene, nudità e interni. Nei casi dubbi una miniatura della foto viene inviata a Bee-Eye, un servizio di intelligenza artificiale sul nostro server, che decide se si vede un cielo vero e con quale condizione. Questo trattamento è automatico ed è necessario per il Servizio: senza, Beeweat si riempirebbe di foto che non sono cieli.\nUn cielo può essere rifiutato dal controllo (interni, persone in primo piano, schermi, buio con cielo chiaro, foto non coerenti con l'ora o il posto). In quel caso vedi il motivo e puoi rifare la foto. Il controllo può sbagliare: se ritieni che un rifiuto sia ingiusto, scrivici dal Centro assistenza.\nI cieli pubblicati e tutti i contenuti possono essere rivisti anche da persone: gli amministratori possono correggere, premiare, rimuovere contenuti e sospendere o chiudere account secondo questi Termini. Le decisioni di moderazione non sono prese solo da un sistema automatico quando comportano la sospensione o la chiusura dell'account." },
  { h: "8. Segnalazioni, sospensioni e ricorso", p: "Ogni ape può segnalare un cielo con il tasto «Segnala» indicando il motivo. La segnalazione arriva agli amministratori. I contenuti che appaiono gravi (minori, nudità, violenza, minacce, molestie) vengono rimossi senza ritardo; le altre segnalazioni sono esaminate di norma entro 48 ore. Gli amministratori possono archiviare la segnalazione, rimuovere il cielo, sospendere l'ape. Chi segnala non viene mostrato all'ape segnalata.\nMessaggi, commenti ed eventi che violano queste regole si segnalano dal Centro assistenza («Chat con gli amministratori») o scrivendo a support@beeweat.com.\nBlocco. Puoi bloccare un'ape dal suo profilo o quando la segnali: non vedrai più i suoi cieli, commenti e messaggi, e nessuno dei due potrà scrivere all'altro. Puoi sbloccarla quando vuoi dallo stesso profilo. Quando blocchi un'ape, gli amministratori ricevono un avviso per poter controllare i suoi contenuti.\nIn caso di violazione possiamo, a seconda della gravità:\n• rimuovere il contenuto;\n• sospendere l'account da 1 giorno a 1 anno;\n• bannare l'account, cioè sospenderlo senza una data di fine, finché un amministratore non lo riabilita;\n• chiudere l'account, con eliminazione di cieli, messaggi e dati collegati.\nDurante una sospensione o un ban non puoi usare l'App: quando entri vedi il motivo, la durata e come fare ricorso. L'account, i cieli e i messaggi non vengono eliminati. Per avere i tuoi dati o chiudere l'account scrivi a privacy@beeweat.com.\nPer violazioni gravi o ripetute (minori, contenuti illeciti, molestie, tentativi di aggirare i controlli) possiamo bannare o chiudere l'account subito e senza preavviso.\nRicorso. Se ritieni ingiusta una rimozione, una sospensione, un ban o una chiusura, puoi scriverci entro 30 giorni a legal@beeweat.com, spiegando le ragioni. Se puoi entrare nell'App, va bene anche il Centro assistenza («Chat con gli amministratori»). Rispondiamo di norma entro 14 giorni. Se risiedi nell'Unione europea, conservi inoltre i diritti previsti dal Regolamento (UE) 2022/2065 (Digital Services Act), compreso il ricorso a un organismo di risoluzione extragiudiziale delle controversie." },
  { h: "9. Chat, gruppi e notifiche", p: "L'App offre chat dirette tra api, chat di gruppo, chat dei luoghi e chat pubbliche sotto ogni cielo. Le chat pubbliche e dei luoghi sono visibili a tutti; le chat dirette e di gruppo solo ai partecipanti. Gli amministratori possono accedere alle chat dirette solo quando una delle due api scrive a un amministratore (Centro assistenza) o nei limiti necessari a verificare una segnalazione o un obbligo di legge.\nLa conferma di lettura (doppia spunta) si può disattivare dal Profilo. Puoi cancellare i tuoi messaggi e svuotare una chat diretta; il messaggio sparisce anche per l'altra ape.\nLe notifiche (stelle, commenti, messaggi, allerte di maltempo, avvisi degli amministratori) richiedono il permesso del sistema; le scegli e le spegni dal Profilo. Il «Megafono» è un avviso che gli amministratori inviano a tutte le api per comunicazioni di servizio: non è pubblicità." },
  { h: "10. Stelle, premi, gradi e statistiche", p: "Le stelle sono apprezzamenti tra api, uno per cielo. Il grado (da Worker Bee a Regina dell'alveare) dipende dal numero di cieli pubblicati ed è un riconoscimento simbolico: non dà diritti, non ha valore economico e possiamo cambiarne le soglie. La foto premiata è scelta dagli amministratori a loro discrezione e sale in cima al feed con una coccarda e un messaggio.\nUsiamo i dati dell'App in forma aggregata per capire come viene usata e migliorarla: quanti cieli, a che ora, con quale tempo, in quali città, quali eventi, quante iscrizioni, come reagisce l'alveare. Gli amministratori vedono anche, per ogni ape, i numeri della sua attività (cieli, stelle, segnalazioni, ultimo cielo) per gestire la comunità.\nNel Profilo puoi indicare, se vuoi, se sei donna, uomo o altro: serve solo alle statistiche dell'alveare, non è mai mostrato alle altre api e puoi toglierlo quando vuoi. Senza questa indicazione, le statistiche sul genere si basano su una stima dal nome, dichiarata come tale e mai riferita alla singola ape." },
  { h: "11. Eventi e allerte: non sono allerte ufficiali", p: "Gli eventi meteo (temporali, mareggiate, strade chiuse, incidenti, soccorso), gli eventi social e l'avviso di maltempo in avvicinamento sono creati dalle api o calcolati dai loro cieli, a titolo informativo e collaborativo. Non sono allerte ufficiali e non sostituiscono Protezione Civile, Capitanerie, Comuni o servizi meteorologici. In caso di pericolo chiama il 112 e segui le indicazioni delle autorità. Le allerte ufficiali mostrate in BeeCast sono riportate da fonti di terzi (punto 12) così come arrivano, con possibile ritardo.\nChi pubblica un evento social (festa, concerto, sagra) è responsabile della correttezza di data, luogo e contatti; Beeweat non organizza gli eventi e non risponde del loro svolgimento." },
  { h: "12. Servizi di terzi", p: "Per funzionare, l'App si appoggia a servizi di terzi, ciascuno con le proprie condizioni e informative:\n• Supabase — database, autenticazione, archiviazione di foto e video, notifiche in tempo reale — i dati dell'account e i contenuti\n• Vercel — pubblicazione dell'App (app.beeweat.com) — indirizzo IP e richieste tecniche\n• Serverplan — sito beeweat.com e caselle di posta — indirizzo IP e le email che ci scrivi\n• Open-Meteo — temperatura allo scatto, previsioni, stato del mare, copertura nuvolosa — coordinate arrotondate e indirizzo IP\n• MeteoAlarm (meteoalarm.org) — allerte ufficiali in Italia — nessun dato personale\n• Solano (solanometeo.fr) — allerte ufficiali fuori dall'Italia, rischio temporali, modelli a confronto — coordinate arrotondate\n• NOAA (Mauna Loa) — CO₂ nell'aria in BeeCast — nessun dato personale\n• OpenStreetMap / Nominatim, Photon, BigDataCloud — nome del posto dalle coordinate, ricerca dell'indirizzo di un evento — coordinate arrotondate a circa 100 metri o indirizzo cercato, e indirizzo IP\n• Google Maps — mappa nel dettaglio di un evento — coordinate dell'evento, indirizzo IP, eventuali cookie di Google\n• RainViewer, EUMETSAT — radar pioggia e immagini satellitari nell'App e sul sito — richieste di mappa e indirizzo IP\n• Esri — immagini satellitari del globo del sito — richieste di mappa e indirizzo IP\n• Bee-Eye (servizio AI sul nostro server, basato su un fornitore di modelli di intelligenza artificiale: Anthropic) — verifica delle foto dubbie — una miniatura della foto, con condizione scelta, descrizione e dato meteo del posto, senza nome né posizione\n• esm.sh, unpkg, jsDelivr — modelli di controllo foto, eseguiti sul telefono, mappa degli eventi e parti del sito — indirizzo IP; per questi controlli la foto non lascia il telefono\n• Google (Fonts e Cloud Storage) — caratteri di scrittura e modelli di controllo foto — indirizzo IP\n• Apple, Google — store e notifiche push — token di notifica\nNon rispondiamo della disponibilità o dell'esattezza di questi servizi. Se uno di essi cambia o chiude, la funzione corrispondente può mancare o cambiare." },
  { h: "13. App scaricata dagli store", p: "Se usi Beeweat scaricata da App Store o Google Play valgono anche le condizioni dello store. In particolare:\n• questi Termini sono tra te e Beeweat, non con Apple o Google; Apple e Google non sono responsabili dell'App, della sua manutenzione o assistenza, né di reclami tuoi o di terzi sull'App;\n• la licenza d'uso dell'App è personale, non trasferibile, limitata ai dispositivi che possiedi o controlli e alle regole d'uso dello store;\n• in caso di difetto dell'App, puoi chiedere allo store il rimborso dell'eventuale prezzo pagato (Beeweat è gratuita); ogni altra responsabilità è di Beeweat nei limiti del punto 15;\n• Apple e Google sono terzi beneficiari di questi Termini e possono farli valere nei tuoi confronti;\n• dichiari di non trovarti in un Paese sottoposto a embargo e di non essere in liste di soggetti vietati.\nL'App può aggiornarsi da sola; alcune versioni vecchie possono smettere di funzionare." },
  { h: "14. Proprietà intellettuale", p: "Il nome Beeweat, il logo (l'esagono miele), la grafica, i testi, il software dell'App, del sito e dell'area riservata, le parole dell'alveare e il modo in cui i cieli vengono controllati e presentati sono di Beeweat o dei suoi licenzianti e sono protetti dalle leggi sulla proprietà intellettuale. Non puoi copiarli, modificarli, decompilarli, rivenderli o usarli per un servizio concorrente. I dati meteo, le mappe e le immagini satellitari restano dei rispettivi titolari (punto 12). I contenuti delle api restano delle api (punto 5)." },
  { h: "15. Garanzie e responsabilità", p: "Beeweat è gratuita ed è fornita «così com'è» e «come disponibile». Non garantiamo che funzioni senza interruzioni o errori, che i cieli, i dati meteo, gli eventi e gli avvisi siano esatti, completi o tempestivi, né che i controlli automatici blocchino ogni contenuto non conforme.\nNei limiti consentiti dalla legge, Beeweat non risponde di danni indiretti o consequenziali derivanti dall'uso o dall'impossibilità di usare il Servizio, dalle decisioni prese sulla base di cieli, previsioni, eventi o avvisi, dai contenuti e dalle condotte di altre api, dalla perdita di cieli nello zaino o di dati per cause tecniche, né dall'indisponibilità dei servizi di terzi. Nulla in questi Termini esclude o limita la responsabilità per dolo o colpa grave, o i diritti che la legge riconosce ai consumatori e che non possono essere derogati.\nUsi l'App a tuo rischio quando sei all'aperto: guarda il cielo vero, non il telefono, se le condizioni sono pericolose." },
  { h: "16. Durata, recesso e chiusura dell'account", p: "Questi Termini valgono finché usi l'App. Puoi uscire quando vuoi con il Logout e chiudere l'account dal Profilo («Elimina account») o scrivendoci a privacy@beeweat.com: l'account, i cieli, i messaggi, le stelle e le impostazioni vengono eliminati; restano, in forma anonima e aggregata, le statistiche dell'alveare, e per il tempo richiesto dalla legge i dati che dobbiamo conservare.\nPossiamo chiudere il Servizio, in tutto o in parte, con un preavviso di almeno 30 giorni nell'App, salvo cause di forza maggiore o obblighi di legge. Possiamo chiudere il tuo account nei casi del punto 8, o per inattività prolungata (oltre 24 mesi senza accessi) dopo un avviso via email.\nEssendo il Servizio gratuito, non si applicano le norme sul diritto di ripensamento dei contratti a titolo oneroso." },
  { h: "17. Modifiche, legge applicabile, foro e contatti", p: "Possiamo aggiornare questi Termini quando cambiano l'App, la legge o i servizi di terzi. Le modifiche rilevanti vengono annunciate nell'App (Megafono o schermata all'apertura) almeno 15 giorni prima; se continui a usare Beeweat dopo quella data accetti la versione nuova, altrimenti puoi chiudere l'account. La versione in vigore è sempre consultabile nel Profilo e su beeweat.com, con la data dell'ultimo aggiornamento.\nQuesti Termini sono regolati dalla legge italiana. Per le controversie con un consumatore residente nell'Unione europea è competente il giudice del luogo di residenza o domicilio del consumatore, e resta possibile la risoluzione alternativa delle controversie (per l'Italia, le procedure previste dal Codice del consumo). In ogni altro caso è competente in via esclusiva il Foro di Napoli. Se una clausola fosse invalida, le altre restano in vigore.\nContatti\n• Termini e questioni legali: legal@beeweat.com\n• Dati personali: privacy@beeweat.com\n• Assistenza: dal Profilo, Centro assistenza, «Chat con gli amministratori»\n• Sede: via Matermania n. 6, 80073 Capri (NA)\nNovità di questa versione: posizione (punto 6), ban e ricorso (punto 8), servizi di terzi (punto 12). Valgono dal 20 gennaio 2027; fino ad allora vale la versione del 3 dicembre 2026.\nUltimo aggiornamento: 1 gennaio 2027. Versione dell'App di riferimento: 15.24." }
];
// Traduzione di cortesia: in caso di dubbio prevale l'italiano (lo dice il punto 1).
const TERMS_EN = [
  { h: "1. Who we are and definitions", p: "Beeweat (\"the App\" or \"the Service\") is offered by Umberto Natalizio, a natural person, domiciled in Capri (NA), Italy, via Matermania 6, tax code NTLMRT67B04F839F, email legal@beeweat.com (\"Beeweat\", \"we\"). The Service is available as a web application at beeweat.com and app.beeweat.com and as an iOS and Android app downloadable from the stores.\nIn these Terms we use the App's own words:\n• Bee (or user): the registered person.\n• Hive: the community of all bees.\n• Sky (or post): a photo of the sky — or a 5-second video without sound, together with its photo — taken right now and published with location, weather condition, temperature and, if you wish, a description.\n• Star: the appreciation one bee gives to a sky. Eyes: the views. Awarded photo: a sky chosen by the administrators.\n• Eyes of the hive and Bee-Eye: the automatic checks on photos (on the phone and on the server) described in point 7.\n• Radius: the distance, from 10 to 100 km or \"World\", that decides what you see in the feed, on the radar and in events.\n• Backpack: the queue on the phone where a sky waits for a connection before leaving.\n• Administrators: the people who run the hive from the reserved area.\nBy using the App you fully accept these Terms and the Privacy Policy, which is part of them. If you do not accept them, do not use the App.\nThis English text is a courtesy translation: in case of doubt the Italian version prevails." },
  { h: "2. The Service", p: "Beeweat is a weather social network made by people: every bee photographs the sky above them, right now, and the hive sees the weather as it really is. The Service is free and includes:\n• Feed: the skies published within your Radius, worldwide or by the bees you follow, with stars, public comments, sharing and reporting.\n• Shoot: publishing a sky, photo or 5-second video without sound, only with the camera at the moment of shooting. Uploading photos from the phone's library is not possible.\n• Radar: the map of skies and events around you in the last 6 hours.\n• BeeCast: forecasts, sea state, sun and moon, air quality, official third-party alerts and the warning of approaching bad weather, computed from the skies published by bees.\n• Events: weather reports (storms, sea storms, closed roads) and social events (parties, concerts, festivals) published by bees.\n• BeeWorld: bees, places and groups; direct chats, group chats and place chats.\n• Profile: your skies, month-by-month archive, stars, rank, following and followers, settings.\n• Backpack: if there is no network, the sky stays on the phone and leaves by itself when the connection returns, after the check in point 7.\nWe may add, change or remove features at any time, also for technical or security reasons. Features that depend on third-party services (point 12) may be missing when those services do not respond." },
  { h: "3. Account and minimum age", p: "To use Beeweat you need an account: email, password, bee name and city. The bee name is public and must be unique; you can change it from the Profile. You can also sign up with Google, Apple or Facebook, where available.\nYou must be at least 14 years old. If you are under 14 you cannot register; if we find out, we close the account. The stores may impose a different minimum age: in that case it applies.\nYou undertake to give truthful data, to keep your password confidential and not to hand your account over to others. You are responsible for everything that happens with your account; if you suspect unauthorised access, change your password right away (\"Forgot password?\") and write to us from the Help Center. A bee may have only one account." },
  { h: "4. Rules of conduct and prohibited content", p: "Beeweat is a place for the sky, the sea and nature. It is not allowed to publish or send:\n• photos that are not sky, sea, nature or landscape taken right now: no interiors, screens, photos of photos, objects, selfies;\n• recognisable people in the foreground, and in any case recognisable minors, without their consent;\n• unlawful, obscene, violent, discriminatory or defamatory content, content inciting hatred or violating the rights of others (privacy, image, copyright);\n• spam, unauthorised advertising, misleading links, deliberately false or alarmist weather information;\n• harassment, threats or persistent unwanted contact towards other bees, in chats or comments;\n• attempts to bypass the App's checks (fake location, photos not taken in real time, multiple accounts, automation) or to access data and systems that are not yours.\nThe description of a sky, the chosen condition and the temperature must match what you see. Reports made with the \"Report\" button are for content that breaks these rules, not for disagreements or dislikes: repeated bad-faith reports are themselves a violation." },
  { h: "5. Your content", p: "You remain the owner of what you publish: photos, descriptions, comments, messages, events. You grant us a non-exclusive, free, worldwide licence to host, display, resize, distribute and share this content within the Service, on the beeweat.com website and its previews, and to derive aggregate statistics from it (how many skies, where, at what time, with what weather). The licence lasts as long as the content exists in the Service. We do not sell your content to third parties and we do not use it in advertising without asking you.\nLife cycle of a sky. A sky is an observation of now:\n• it stays on the Radar for 6 hours;\n• it stays in the public reels (the feed) for the current month and the previous one;\n• then it leaves the public reels and moves to your personal archive (\"Previous reels\", month by month), available from the Profile, where it remains as long as your account exists or until you delete it.\nStars, eyes and comments received remain counted in your rank even if you delete the sky. You can delete one of your skies at any time, with immediate removal; administrators can correct its condition, description or place, award it or remove it.\nReported content may be kept beyond these terms until the review is complete; where the law requires it, we keep it and make it available to the authorities.\nWhen you share a sky outside the App (beeweat.com link), whoever receives the link sees the photo, description, bee name and place." },
  { h: "6. Camera, location and weather data", p: "Camera. The App uses the camera (never the microphone) only when you open Shoot. Photos and videos are taken right now; the App does not access the phone's photo library. Permission is granted by the operating system and you can revoke it at any time.\nLocation. To publish a sky the phone's location is needed: it is the very meaning of Beeweat (feed, Radar and BeeCast work on the point where you are). Coordinates are rounded on the phone to about 1 km before leaving: only the area reaches the server and the map, never the exact point, never your home. The place name (e.g. \"Piano di Sorrento\") is derived from the coordinates through third-party services, which receive them rounded to about 100 metres, and may be corrected. Without location you cannot publish; the rest of the App remains usable. On the Radar your position is shown only to you.\nWeather data. Temperature at shooting time, forecasts, sea state, sun and moon, CO₂ and official alerts come from public third-party sources (point 12) and are indicative: we do not guarantee accuracy, completeness or timeliness. You can manually correct the temperature of one of your skies. BeeCast's warning of approaching bad weather comes from the skies published by bees within your Radius: it is a collaborative observation, not a professional forecast." },
  { h: "7. Automatic photo checks and moderation", p: "Before leaving, every sky passes a four-step check: the weather model of the place, your description, the condition you chose and the photo. The photo is analysed by automatic systems (\"eyes of the hive\") running on the phone: they recognise objects, scenes, nudity and interiors. In doubtful cases a thumbnail of the photo is sent to Bee-Eye, an artificial-intelligence service on our server, which decides whether a real sky is visible and with what condition. This processing is automatic and necessary for the Service: without it, Beeweat would fill up with photos that are not skies.\nA sky may be rejected by the check (interiors, people in the foreground, screens, darkness with a bright sky, photos inconsistent with the time or place). In that case you see the reason and can retake the photo. The check can make mistakes: if you believe a rejection is unfair, write to us from the Help Center.\nPublished skies and all content may also be reviewed by people: administrators can correct, award, remove content and suspend or close accounts under these Terms. Moderation decisions are not taken solely by an automatic system when they involve suspending or closing the account." },
  { h: "8. Reports, suspensions and appeals", p: "Every bee can report a sky with the \"Report\" button, stating the reason. The report reaches the administrators. Content that appears serious (minors, nudity, violence, threats, harassment) is removed without delay; other reports are normally reviewed within 48 hours. The administrators may dismiss the report, remove the sky, or suspend the bee. The reporter is not shown to the reported bee.\nMessages, comments and events that break these rules can be reported from the Help Center (\"Chat with the administrators\") or by writing to support@beeweat.com.\nBlocking. You can block a bee from their profile or when you report them: you will no longer see their skies, comments and messages, and neither of you will be able to write to the other. You can unblock them at any time from the same profile. When you block a bee, the administrators receive a notice so that they can review that bee's content.\nIn case of violation we may, depending on severity:\n• remove the content;\n• suspend the account from 1 day to 1 year;\n• ban the account, that is, suspend it with no end date, until an administrator reinstates it;\n• close the account, deleting skies, messages and related data.\nDuring a suspension or a ban you cannot use the App: when you log in you see the reason, the duration and how to appeal. The account, skies and messages are not deleted. To get your data or close the account write to privacy@beeweat.com.\nFor serious or repeated violations (minors, unlawful content, harassment, attempts to bypass the checks) we may ban or close the account immediately and without notice.\nAppeal. If you believe a removal, suspension, ban or closure is unfair, you can write to us within 30 days at legal@beeweat.com, explaining your reasons. If you can log in to the App, the Help Center (\"Chat with the administrators\") is fine too. We normally reply within 14 days. If you reside in the European Union, you also retain the rights provided by Regulation (EU) 2022/2065 (Digital Services Act), including recourse to an out-of-court dispute settlement body." },
  { h: "9. Chats, groups and notifications", p: "The App offers direct chats between bees, group chats, place chats and public chats under every sky. Public and place chats are visible to everyone; direct and group chats only to the participants. Administrators may access direct chats only when one of the two bees writes to an administrator (Help Center) or to the extent necessary to verify a report or a legal obligation.\nRead receipts (double tick) can be turned off from the Profile. You can delete your messages and empty a direct chat; the message disappears for the other bee too.\nNotifications (stars, comments, messages, bad-weather alerts, administrators' notices) require the system's permission; you choose and turn them off from the Profile. The \"Megaphone\" is a notice the administrators send to all bees for service communications: it is not advertising." },
  { h: "10. Stars, awards, ranks and statistics", p: "Stars are appreciations between bees, one per sky. The rank (from Worker Bee to Queen of the hive) depends on the number of skies published and is a symbolic recognition: it grants no rights, has no economic value and we may change its thresholds. The awarded photo is chosen by the administrators at their discretion and rises to the top of the feed with a rosette and a message.\nWe use the App's data in aggregate form to understand how it is used and improve it: how many skies, at what time, with what weather, in which cities, which events, how many sign-ups, how the hive reacts. Administrators also see, for each bee, the figures of their activity (skies, stars, reports, last sky) in order to manage the community.\nIn the Profile you may indicate, if you wish, whether you are a woman, a man or other: it is used only for the hive's statistics, is never shown to other bees and can be removed at any time. Without this indication, gender statistics are based on an estimate from the name, declared as such and never attributed to the individual bee." },
  { h: "11. Events and alerts: they are not official alerts", p: "Weather events (storms, sea storms, closed roads, accidents, rescue), social events and the warning of approaching bad weather are created by bees or computed from their skies, for informational and collaborative purposes. They are not official alerts and do not replace Civil Protection, harbour authorities, municipalities or weather services. In case of danger call 112 and follow the authorities' instructions. The official alerts shown in BeeCast are reported from third-party sources (point 12) as they arrive, possibly with delay.\nWhoever publishes a social event (party, concert, festival) is responsible for the correctness of date, place and contacts; Beeweat does not organise the events and is not liable for how they take place." },
  { h: "12. Third-party services", p: "To work, the App relies on third-party services, each with its own terms and policies:\n• Supabase — database, authentication, storage of photos and videos, real-time notifications — receives account data and content\n• Vercel — publishing of the App (app.beeweat.com) — receives IP address and technical requests\n• Serverplan — beeweat.com website and mailboxes — receives IP address and the emails you write to us\n• Open-Meteo — temperature at shooting time, forecasts, sea state, cloud cover — receives rounded coordinates and IP address\n• MeteoAlarm (meteoalarm.org) — official alerts in Italy — no personal data\n• Solano (solanometeo.fr) — official alerts outside Italy, storm risk, model comparison — receives rounded coordinates\n• NOAA (Mauna Loa) — CO₂ in the air in BeeCast — no personal data\n• OpenStreetMap / Nominatim, Photon, BigDataCloud — place name from coordinates, search for an event's address — receive coordinates rounded to about 100 metres or the address searched, and IP address\n• Google Maps — map in an event's detail — receives the event's coordinates, IP address, any Google cookies\n• RainViewer, EUMETSAT — rain radar and satellite images in the App and on the website — receive map requests and IP address\n• Esri — satellite imagery of the website globe — receives map requests and IP address\n• Bee-Eye (AI service on our server, based on an artificial-intelligence model provider: Anthropic) — verification of doubtful photos — receives a thumbnail of the photo, with the chosen condition, the description and the weather data for the place, without name or location\n• esm.sh, unpkg, jsDelivr — photo-check models, run on the phone, events map and parts of the website — receive IP address; for these checks the photo does not leave the phone\n• Google (Fonts and Cloud Storage) — typefaces and photo-check models — receives IP address\n• Apple, Google — stores and push notifications — receive notification tokens\nWe are not responsible for the availability or accuracy of these services. If one of them changes or closes, the corresponding feature may be missing or change." },
  { h: "13. App downloaded from the stores", p: "If you use Beeweat downloaded from the App Store or Google Play, the store's terms also apply. In particular:\n• these Terms are between you and Beeweat, not with Apple or Google; Apple and Google are not responsible for the App, its maintenance or support, nor for claims by you or third parties about the App;\n• the licence to use the App is personal, non-transferable, limited to the devices you own or control and to the store's usage rules;\n• in case of a defect in the App, you may ask the store to refund any price paid (Beeweat is free); any other liability lies with Beeweat within the limits of point 15;\n• Apple and Google are third-party beneficiaries of these Terms and may enforce them against you;\n• you declare that you are not located in a country under embargo and are not on any list of prohibited parties.\nThe App may update itself; some old versions may stop working." },
  { h: "14. Intellectual property", p: "The Beeweat name, the logo (the honey hexagon), the graphics, texts, software of the App, the website and the reserved area, the words of the hive and the way skies are checked and presented belong to Beeweat or its licensors and are protected by intellectual-property laws. You may not copy, modify, decompile, resell them or use them for a competing service. Weather data, maps and satellite images remain the property of their respective owners (point 12). Bees' content remains the bees' (point 5)." },
  { h: "15. Warranties and liability", p: "Beeweat is free and is provided \"as is\" and \"as available\". We do not guarantee that it works without interruptions or errors, that skies, weather data, events and warnings are accurate, complete or timely, nor that the automatic checks block every non-compliant content.\nTo the extent permitted by law, Beeweat is not liable for indirect or consequential damages arising from the use of or inability to use the Service, from decisions taken on the basis of skies, forecasts, events or warnings, from the content and conduct of other bees, from the loss of skies in the backpack or of data for technical reasons, nor from the unavailability of third-party services. Nothing in these Terms excludes or limits liability for wilful misconduct or gross negligence, or the rights the law grants to consumers that cannot be waived.\nYou use the App at your own risk when outdoors: look at the real sky, not the phone, if conditions are dangerous." },
  { h: "16. Duration, withdrawal and account closure", p: "These Terms apply as long as you use the App. You can leave at any time with Logout and close your account from the Profile (\"Delete account\") or by writing to privacy@beeweat.com: the account, skies, messages, stars and settings are deleted; the hive's statistics remain in anonymous, aggregate form, and the data we must keep remain for the time required by law.\nWe may close the Service, in whole or in part, with at least 30 days' notice in the App, except in cases of force majeure or legal obligations. We may close your account in the cases of point 8, or for prolonged inactivity (more than 24 months without access) after an email notice.\nSince the Service is free, the rules on the right of withdrawal for paid contracts do not apply." },
  { h: "17. Changes, applicable law, jurisdiction and contacts", p: "We may update these Terms when the App, the law or third-party services change. Significant changes are announced in the App (Megaphone or opening screen) at least 15 days in advance; if you keep using Beeweat after that date you accept the new version, otherwise you can close your account. The version in force can always be consulted in the Profile and on beeweat.com, with the date of the last update.\nThese Terms are governed by Italian law. For disputes with a consumer residing in the European Union, the court of the consumer's place of residence or domicile has jurisdiction, and alternative dispute resolution remains possible (for Italy, the procedures provided by the Consumer Code). In any other case the Court of Naples has exclusive jurisdiction. If a clause were invalid, the others remain in force.\nContacts\n• Terms and legal matters: legal@beeweat.com\n• Personal data: privacy@beeweat.com\n• Support: from the Profile, Help Center, \"Chat with the administrators\"\n• Registered address: via Matermania 6, 80073 Capri (NA), Italy\nWhat is new in this version: location (point 6), bans and appeals (point 8), third-party services (point 12). These changes apply from 20 January 2027; until then the version of 3 December 2026 applies.\nLast updated: 1 January 2027. Reference App version: 15.24." }
];
const termsFor = () => getLang() === "en" ? TERMS_EN : TERMS_IT;   // 14.82: segue la lingua scelta nel Profilo

function LegalDoc({ title, intro, sections, onClose, onAccept }) {
  return (
    <div style={{ position: "absolute", inset: 0, background: CARD, zIndex: 80, display: "flex", flexDirection: "column" }}>
      <div style={{ background: HBLUE, color: "#fff", padding: "14px 16px", paddingTop: "calc(14px + var(--bw-sat, env(safe-area-inset-top, 0px)))", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <button onClick={onClose} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>
        <span style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 18 }}>{title}</span>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "18px 18px 8px" }}>
        {intro && <div style={{ fontSize: 13, color: TXT2, lineHeight: 1.5, marginBottom: 16 }}>{intro}</div>}
        {sections.map((s, i) => (
          <div key={i} style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 14.5, color: TXT, marginBottom: 5 }}>{s.h}</div>
            <div data-notr="1" style={{ fontSize: 13.5, color: TXT, lineHeight: 1.55, whiteSpace: "pre-line" }}>{s.p}</div>
          </div>
        ))}
      </div>
      {onAccept && (
        <div style={{ padding: "12px 16px", paddingBottom: "calc(16px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", borderTop: `1px solid ${LINE}`, flexShrink: 0 }}>
          <button onClick={onAccept} style={{ width: "100%", padding: 14, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Ho letto e accetto</button>
        </div>
      )}
    </div>
  );
}

// ─── AUTH ───────────────────────────────────────────────────────────────────
function AuthScreen({ onLogin, sb }) {
  const [userCount, setUserCount] = useState(null);
  useEffect(() => { if (sb?.isConfigured && sb.getUserCount) sb.getUserCount().then(setUserCount).catch(() => {}); }, [sb]);
  const [view, setView] = useState("welcome");
  const [mode, setMode] = useState(() => { try { return localStorage.getItem("bw_last_email") ? "login" : "register"; } catch (_) { return "register"; } });
  const [form, setForm] = useState(() => { let em = ""; try { em = localStorage.getItem("bw_last_email") || ""; } catch (_) {} return { name: "", city: "", email: em, password: "" }; });   // 15.06: l'email dell'ultimo accesso resta scritta
  const [accepted, setAccepted] = useState(false);
  const [legal, setLegal] = useState(null); // null | "privacy" | "terms"
  const [warn, setWarn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authErr, setAuthErr] = useState(null);
  const [info, setInfo] = useState(null);
  const [recoverEmail, setRecoverEmail] = useState("");
  const [recoverSent, setRecoverSent] = useState(false);
  const [mailMsg, setMailMsg] = useState(null);   // 15.10: pagina «Conferma la tua email»
  const [resent, setResent] = useState(null);
  const [newEmail, setNewEmail] = useState(null);   // 15.16: «Ho sbagliato indirizzo»: null = casella chiusa
  const HINTS = { name: "Come vuoi farti chiamare", city: "Es. Capri", email: "nome@esempio.it", password: type => type === "password" ? "Almeno 8 caratteri" : "" };   // 14.22
  const inp = (ph, k, type = "text") => <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
    <span style={{ fontSize: 12, fontWeight: 600, color: TXT2, letterSpacing: ".04em", textTransform: "uppercase" }}>{ph}</span>
    <input type={type} inputMode={k === "email" ? "email" : undefined} autoCapitalize={k === "email" || k === "password" ? "none" : "words"} autoCorrect="off" spellCheck={false} enterKeyHint={k === "password" ? "go" : "next"} onKeyDown={k === "password" ? (e => { if (e.key === "Enter") handleEmail(); }) : undefined} placeholder={k === "password" ? HINTS.password(type) : (HINTS[k] || "")} value={form[k]} autoComplete={k === "email" ? (mode === "register" ? "email" : "username") : k === "password" ? (mode === "register" ? "new-password" : "current-password") : k === "name" ? "name" : k === "city" ? "address-level2" : "off"} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} style={{ width: "100%", background: NIGHT3, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "13px 16px", minHeight: 46, color: TXT, fontSize: 16 }} onFocus={e => e.target.style.borderColor = HONEY} onBlur={e => e.target.style.borderColor = LINE} />
  </label>;
  const handleEmail = async () => {
    if (mode === "register" && !accepted) { setWarn(true); return; }
    if (!form.email || !form.password) return;
    if (mode === "register" && form.password.length < 8) { setAuthErr("La password deve avere almeno 8 caratteri."); return; }   // 14.83: promessi 8, ora controllati
    setAuthErr(null); setInfo(null);
    // Se Supabase è configurato → autenticazione reale; altrimenti demo locale
    if (sb?.isConfigured) {
      setBusy(true);
      const T = (p, ms = 25000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);   // 14.51
      try {
        if (mode === "register") {
          await T(sb.registerEmail({ email: form.email, password: form.password, name: form.name || "Utente Bee", city: form.city || null }));
          // Se la conferma email non è richiesta, si entra subito; altrimenti si mostra l'avviso
          try {
            await T(sb.loginEmail({ email: form.email, password: form.password }));
            onLogin({ name: form.name || "Utente Bee", city: form.city || "" });   // 14.70: dentro subito
            return;
          } catch (_) {
            setInfo(null); setMode("login"); setView("confirm");   // 15.10: una pagina intera che spiega cosa fare
          }
        } else {
          await T(sb.loginEmail({ email: form.email, password: form.password }));
          try { localStorage.setItem("bw_last_email", form.email.trim()); } catch (_) {}
          let cached = null; try { cached = JSON.parse(localStorage.getItem("bw_profile") || "null"); } catch (_) {}   // 14.70: dentro subito, il profilo vero arriva un attimo dopo
          onLogin({ name: cached?.name || form.name || "Utente Bee", city: cached?.city || form.city || "", avatar: cached?.avatar || "🌤️" });
        }
      } catch (e) {
        let m = e?.message || e?.error_description || e?.msg || "";
        if (m === "timeout") { setAuthErr("Il server non risponde. Controlla la connessione e riprova tra qualche secondo."); setBusy(false); return; }   // 14.51
        if (!m || m === "{}") { try { m = JSON.stringify(e, Object.getOwnPropertyNames(e || {})); } catch (_) { m = String(e); } }
        setAuthErr(m.includes("Invalid login") ? "Email o password errati." : /confirm/i.test(m) ? (setTimeout(() => setView("confirm"), 0), "Devi prima confermare l'email: controlla la posta.") : m.includes("already registered") ? "Email già registrata: prova ad accedere." : /fetch|network/i.test(m) ? "Impossibile raggiungere il server: controlla che il progetto Supabase sia attivo (non in pausa) e l'URL delle chiavi." : "Errore: " + m);
      } finally { setBusy(false); }
    } else {
      onLogin({ name: form.name || "Utente Bee", city: form.city || "" });
    }
  };

  if (view === "welcome") return (
    <div style={{ height: "100%", width: "100%", background: "linear-gradient(180deg,#0B1430 0%,#141F45 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 28px", position: "relative", overflow: "hidden" }}>
      {/* motivo a nido d'ape soffuso */}
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.06, pointerEvents: "none" }} aria-hidden="true">
        <defs><pattern id="comb" width="56" height="48" patternUnits="userSpaceOnUse" patternTransform="scale(1)">
          <path d="M14 0 L42 0 L56 24 L42 48 L14 48 L0 24 Z" fill="none" stroke={TXT} strokeWidth="2" />
        </pattern></defs>
        <rect width="100%" height="100%" fill="url(#comb)" />
      </svg>
      <div className="fade-up" style={{ textAlign: "center", marginBottom: 60, position: "relative" }}>
        <div style={{ display: "inline-block", animation: "float 3.5s ease-in-out infinite" }}><BeeweatLogo size={150} /></div>
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 44, letterSpacing: ".02em", color: TXT, marginTop: 14, lineHeight: 1 }}>BEEWEAT</div>
        <div style={{ fontSize: 15, color: TXT, marginTop: 8, fontWeight: 600, fontStyle: "italic", letterSpacing: ".02em" }}>Mille occhi, un solo cielo.</div>
        <div style={{ fontSize: 13.5, color: TXT2, marginTop: 8, fontWeight: 500, lineHeight: 1.5 }}>Solo cielo, mare e natura, scattati adesso.</div>
        {userCount != null && <div style={{ fontSize: 13.5, color: TXT, marginTop: 10, fontWeight: 700 }}>🐝 {userCount} api nell'alveare</div>}
        <div style={{ fontSize: 12, color: TXT2, marginTop: 6 }}>v{APP_VERSION}</div>
      </div>
      <div className="fade-up" style={{ width: "100%", maxWidth: 320, display: "flex", flexDirection: "column", gap: 16, animationDelay: ".05s", position: "relative" }}>
        <button onClick={() => { setView("email"); setMode("register"); }} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: 15, borderRadius: 10, border: "none", cursor: "pointer", background: ACCENT, color: INK, fontWeight: 600, fontSize: 15, fontFamily: "'Inter',sans-serif" }}><MailIcon /> Entra usando la tua Email</button>
        <div style={{ fontSize: 12, color: TXT2, textAlign: "center", lineHeight: 1.45, marginTop: 2 }}>Continuando accetti i <span onClick={() => setLegal("terms")} style={{ color: TXT, fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}>Termini di Servizio</span> e l'<span onClick={() => setLegal("privacy")} style={{ color: TXT, fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}>Informativa sulla Privacy</span>.</div>
      </div>
      {legal === "privacy" && <LegalDoc title="Informativa sulla Privacy" intro="Beeweat tiene alla tua privacy. Di seguito trovi l'informativa completa sul trattamento dei dati personali ai sensi del Regolamento (UE) 2016/679 (GDPR)." sections={privacyFor()} onClose={() => setLegal(null)} onAccept={() => { setAccepted(true); setWarn(false); setLegal(null); }} />}
      {legal === "terms" && <LegalDoc title="Termini di Servizio" intro="Leggi i termini che regolano l'uso di Beeweat." sections={termsFor()} onClose={() => setLegal(null)} onAccept={() => { setAccepted(true); setWarn(false); setLegal(null); }} />}
    </div>
  );

  // ── RECUPERO PASSWORD ──
  // 15.10: dopo l'iscrizione molte api non capivano che bisogna confermare l'email. Ora c'è una pagina dedicata:
  // dice cosa fare, apre il programma di posta e, a conferma fatta, fa entrare senza riscrivere email e password.
  const mailTarget = () => {
    const ua = navigator.userAgent || ""; const dom = (form.email.split("@")[1] || "").toLowerCase();
    if (/iPhone|iPad|iPod/i.test(ua)) return "message://";
    if (/Android/i.test(ua)) return isNativeApp() ? (/gmail|googlemail/.test(dom) || !dom ? "https://mail.google.com/mail/" : "mailto:") : "intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_EMAIL;end";
    if (/gmail|googlemail/.test(dom)) return "https://mail.google.com/mail/";
    if (/outlook|hotmail|live\.|msn\./.test(dom)) return "https://outlook.live.com/mail/";
    if (/yahoo/.test(dom)) return "https://mail.yahoo.com/";
    if (/libero|virgilio/.test(dom)) return "https://mail.libero.it/";
    if (/icloud|me\.com|mac\.com/.test(dom)) return "https://www.icloud.com/mail";
    return "mailto:";
  };
  const openMail = () => {
    setMailMsg("Beeweat sta per aprire il programma di posta…");
    setTimeout(() => { try { const u = mailTarget(); if (/^https:/.test(u) && !isNativeApp()) window.open(u, "_blank", "noopener"); else window.location.href = u; } catch (_) {} setMailMsg("Apri l'email di Beeweat e tocca «Conferma la mia email». Poi torna qui."); }, 1300);
  };
  const resendMail = async () => {
    if (!sb?.isConfigured || resent === "wait") return;
    setResent("wait");
    try { const { error } = await sb.supabase.auth.resend({ type: "signup", email: form.email.trim() }); if (error) throw error; setResent("ok"); }
    catch (e) { setResent(null); setMailMsg(/rate|seconds|limit/i.test(String(e?.message || e)) ? "Hai appena chiesto un'email: aspetta un minuto e riprova." : "Non sono riuscito a rimandare l'email. Riprova tra poco."); }
  };
  // 15.16: chi ha scritto male l'indirizzo lo corregge da solo. L'iscrizione sbagliata viene annullata (così il nome torna libero)
  // e rifatta uguale con l'indirizzo giusto. Esempio: maia@gmial.com → maia@gmail.com, stesso nome e stessa password.
  const fixEmail = async () => {
    const right = (newEmail || "").trim();
    if (!sb?.isConfigured || busy) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(right)) { setMailMsg("Questo indirizzo non sembra completo: ricontrollalo."); return; }
    if (right.toLowerCase() === form.email.trim().toLowerCase()) { setMailMsg("È lo stesso indirizzo di prima: correggilo, poi premi il tasto."); return; }
    setBusy(true); setMailMsg(null);
    let old = null, discarded = false;
    try {
      try { old = await sb.callServer("bw_discard_signup", { p_email: form.email, p_password: form.password }); discarded = !!old; if (!old) throw new Error("iscrizione non trovata"); }
      catch (e) { if (!e.missing) throw e; }   // senza lo script sul server si prova lo stesso con una nuova iscrizione
      const bee = { name: old?.name || form.name || "Utente Bee", city: old?.city || form.city || "" };
      setForm(f => ({ ...f, ...bee }));
      await sb.registerEmail({ email: right, password: form.password, name: bee.name, city: bee.city || null });
      setForm(f => ({ ...f, email: right })); setNewEmail(null); setResent(null);
      setMailMsg("Indirizzo corretto: ti abbiamo mandato una nuova email.");
    } catch (e) {
      const m = String(e?.message || e);
      if (discarded) {   // la vecchia iscrizione non c'è più: si riparte dal modulo, già compilato con l'indirizzo giusto
        setForm(f => ({ ...f, email: right })); setNewEmail(null); setMode("register"); setView("email");
        setAuthErr(/rate|seconds|limit/i.test(m) ? "Troppe richieste: aspetta un minuto e premi di nuovo Entra." : /già/.test(m) ? m : "L'indirizzo è corretto ma l'email non è partita: premi di nuovo Entra.");
      } else setMailMsg(/fetch|network/i.test(m) ? "Connessione assente: controlla la rete e riprova." : /già/.test(m) ? m : "Non riesco a correggerlo da qui: scrivi a support@beeweat.com.");
    } finally { setBusy(false); }
  };
  const enterAfterConfirm = async () => {
    if (!sb?.isConfigured || busy) return;
    setBusy(true); setMailMsg(null);
    try {
      await sb.loginEmail({ email: form.email, password: form.password });
      try { localStorage.setItem("bw_last_email", form.email.trim()); } catch (_) {}
      onLogin({ name: form.name || "Utente Bee", city: form.city || "" });
    } catch (e) {
      const m = String(e?.message || e);
      setMailMsg(/confirm/i.test(m) ? "L'email non risulta ancora confermata. Apri la posta, tocca «Conferma la mia email» e riprova." : /fetch|network/i.test(m) ? "Connessione assente: controlla la rete e riprova." : "Non riesco a farti entrare da qui: torna all'accesso e inserisci email e password.");
    } finally { setBusy(false); }
  };
  if (view === "confirm") return (
    <div style={{ height: "100%", width: "100%", background: "linear-gradient(180deg,#0B1430 0%,#141F45 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px 22px", overflow: "auto" }}>
      <div className="fade-up" style={{ background: CARD, border: `1px solid ${LINE}`, borderRadius: 24, padding: "28px 22px 22px", width: "100%", maxWidth: 360, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}><div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(245,184,46,.16)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>✉️</div></div>
        <div style={{ fontWeight: 700, fontSize: 20, color: TXT, marginBottom: 8 }}>Manca un solo passo</div>
        <div style={{ fontSize: 14.5, color: TXT, lineHeight: 1.55 }}>Ti abbiamo mandato un'email a<br /><b data-notr="1" style={{ color: HONEY2, wordBreak: "break-all" }}>{form.email}</b></div>
        <div style={{ fontSize: 14, color: TXT2, lineHeight: 1.55, marginTop: 10 }}>Aprila e tocca il tasto <b style={{ color: TXT }}>«Conferma la mia email»</b>. Senza questa conferma non puoi entrare in Beeweat.</div>
        <button onClick={openMail} style={{ width: "100%", marginTop: 18, padding: 15, minHeight: 50, borderRadius: 14, border: "none", cursor: "pointer", background: HONEY, color: INK, fontWeight: 700, fontSize: 15.5, fontFamily: "'Inter',sans-serif" }}>Apri la posta</button>
        {mailMsg && <div role="status" style={{ fontSize: 13, color: HONEY2, fontWeight: 600, lineHeight: 1.45, marginTop: 10 }}>{mailMsg}</div>}
        <button onClick={enterAfterConfirm} disabled={busy} style={{ width: "100%", marginTop: 10, padding: 14, minHeight: 48, borderRadius: 14, border: `1.5px solid ${HONEY}`, cursor: "pointer", background: "transparent", color: HONEY2, fontWeight: 700, fontSize: 14.5, fontFamily: "'Inter',sans-serif" }}>{busy ? "Attendere…" : "Ho confermato: entra"}</button>
        {newEmail !== null && <div style={{ marginTop: 14, textAlign: "left" }}>
          <label style={{ fontSize: 13, color: TXT2, fontWeight: 600 }}>L'indirizzo giusto
            <input type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus value={newEmail} onChange={e => setNewEmail(e.target.value)} onKeyDown={e => { if (e.key === "Enter") fixEmail(); }} style={{ width: "100%", marginTop: 6, background: NIGHT3, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "12px 14px", color: TXT, fontSize: 16 }} /></label>
          <button onClick={fixEmail} disabled={busy} style={{ width: "100%", marginTop: 8, padding: 12, minHeight: 46, borderRadius: 12, border: "none", cursor: "pointer", background: NIGHT3, color: TXT, fontWeight: 700, fontSize: 14, fontFamily: "'Inter',sans-serif" }}>{busy ? "Attendere…" : "Correggi e rimanda l'email"}</button>
        </div>}
        <div style={{ fontSize: 12.5, color: TXT2, lineHeight: 1.5, marginTop: 16 }}>Non la trovi? Guarda nello spam o nella posta indesiderata.</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 10, flexWrap: "wrap" }}>
          <button onClick={resendMail} style={{ background: "none", border: "none", minHeight: 44, color: TXT, fontWeight: 600, fontSize: 13, textDecoration: "underline", cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{resent === "ok" ? "Email rimandata ✓" : resent === "wait" ? "Invio…" : "Rimanda l'email"}</button>
          <button onClick={() => { setNewEmail(newEmail === null ? form.email : null); setMailMsg(null); }} aria-expanded={newEmail !== null} style={{ background: "none", border: "none", minHeight: 44, color: TXT, fontWeight: 600, fontSize: 13, textDecoration: "underline", cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Ho sbagliato indirizzo</button>
          <button onClick={() => { setView("email"); setMode("login"); setMailMsg(null); setNewEmail(null); }} style={{ background: "none", border: "none", minHeight: 44, color: TXT2, fontWeight: 600, fontSize: 13, textDecoration: "underline", cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Torna all'accesso</button>
        </div>
      </div>
    </div>
  );
  if (view === "recover") return (
    <div style={{ height: "100%", width: "100%", background: `linear-gradient(160deg, ${BODY}, #B8E0F7)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "auto", position: "relative", padding: "20px 0" }}>
      <button onClick={() => { setView("email"); setMode("login"); setRecoverSent(false); }} style={{ position: "absolute", top: 20, left: 20, background: CARD, border: `1.5px solid ${LINE}`, borderRadius: 12, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><NavIcon name="back" size={23} color={TXT} /></button>
      <div className="fade-up" style={{ textAlign: "center", marginBottom: 22 }}><span style={{ display: "inline-block" }}><BeeweatLogo size={84} /></span><div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 26, color: HONEY2, marginTop: 8 }}>BEEWEAT</div></div>
      <div className="fade-up" style={{ background: CARD, borderRadius: 24, padding: "26px 28px", width: 340, boxShadow: `0 20px 60px ${HBLUE}22`, animationDelay: ".05s" }}>
        {!recoverSent ? (
          <>
            <div style={{ fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 6 }}>Reimposta la password</div>
            <div style={{ fontSize: 13, color: TXT2, lineHeight: 1.5, marginBottom: 16 }}>Inserisci l'email del tuo account: ti invieremo un link sicuro per reimpostare la password.</div>
            <input type="email" placeholder="La tua email" value={recoverEmail} onChange={e => setRecoverEmail(e.target.value)} style={{ width: "100%", background: NIGHT3, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "12px 16px", color: TXT, fontSize: 16, marginBottom: 14 }} onFocus={e => e.target.style.borderColor = HONEY} onBlur={e => e.target.style.borderColor = LINE} />
            <button onClick={async () => { if (!recoverEmail.trim()) return; try { if (sb?.isConfigured) await sb.resetPassword(recoverEmail.trim()); } catch (_) {} setRecoverSent(true); }} style={{ width: "100%", padding: 14, borderRadius: 12, border: "none", cursor: "pointer", background: `${HBLUE}`, color: "#fff", fontWeight: 600, fontSize: 14, fontFamily: "'Inter',sans-serif", opacity: recoverEmail.trim() ? 1 : .6 }}>Invia link di reimpostazione</button>
          </>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><div style={{ width: 56, height: 56, borderRadius: "50%", background: "#3BA77618", display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="check" size={28} color="#3BA776" sw={2.4} /></div></div>
            <div style={{ fontWeight: 700, fontSize: 17, color: TXT, textAlign: "center", marginBottom: 8 }}>Controlla la tua email</div>
            <div style={{ fontSize: 13, color: TXT2, lineHeight: 1.55, textAlign: "center" }}>Se <b>{recoverEmail}</b> è associata a un account Beeweat, riceverai un'email con un <b>link sicuro</b> per reimpostare la password.<br /><br />Il link è valido per <b>30 minuti</b>, è utilizzabile una sola volta e funziona solo dal dispositivo da cui lo apri. Controlla anche lo spam.</div>
            <button onClick={() => { setView("email"); setMode("login"); setRecoverSent(false); }} style={{ width: "100%", marginTop: 18, padding: 13, borderRadius: 12, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Torna all'accesso</button>
          </>
        )}
      </div>
      <div style={{ fontSize: 12, color: TXT2, textAlign: "center", marginTop: 14, maxWidth: 300, lineHeight: 1.5 }}>Per la tua sicurezza non comunichiamo se un'email è registrata o meno.</div>
    </div>
  );

  return (
    <div style={{ height: "100%", width: "100%", background: `linear-gradient(160deg, ${BODY}, #B8E0F7)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "auto", position: "relative", padding: "20px 0" }}>
      <button onClick={() => setView("welcome")} aria-label="Torna indietro" title="Indietro" style={{ position: "absolute", top: 18, left: 18, background: CARD, border: `1.5px solid ${LINE}`, borderRadius: 12, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><NavIcon name="back" size={23} color={TXT} /></button>
      <div className="fade-up" style={{ textAlign: "center", marginBottom: 22 }}><span style={{ display: "inline-block" }}><BeeweatLogo size={84} /></span><div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 26, color: HONEY2, marginTop: 8 }}>BEEWEAT</div></div>
      <div className="fade-up" style={{ background: CARD, borderRadius: 24, padding: "26px 28px", width: 340, boxShadow: `0 20px 60px ${HBLUE}22`, animationDelay: ".05s" }}>
        <div style={{ display: "flex", marginBottom: 20, background: BODY, borderRadius: 12, padding: 4 }}>{["login", "register"].map(m => <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} style={{ flex: 1, padding: 9, minHeight: 44, borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 600, fontSize: 13, fontFamily: "'Inter',sans-serif", background: mode === m ? NIGHT3 : "transparent", color: mode === m ? TXT : TXT2, boxShadow: mode === m ? `0 2px 8px ${HBLUE}22` : "none" }}>{m === "login" ? "Accedi" : "Registrati"}</button>)}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode === "register" && <>{inp("Il tuo nome", "name")}{inp("La tua città", "city")}</>}
          {inp("Email", "email", "email")}{inp("Password", "password", "password")}
          {mode === "register" && (
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginTop: 2 }}>
              <button onClick={() => { setAccepted(a => !a); setWarn(false); }} role="checkbox" aria-checked={accepted} aria-label="Ho letto e accetto i Termini di Servizio e l'Informativa sulla Privacy" style={{ flexShrink: 0, width: 44, height: 44, margin: "-10px -10px -10px -11px", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>{/* 14.22: presa 44 px, casella 24 px */}
                <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: 6, border: `2px solid ${warn && !accepted ? RED : accepted ? HONEY : LINE}`, background: accepted ? HBLUE : NIGHT3, display: "flex", alignItems: "center", justifyContent: "center" }}>{accepted && <NavIcon name="check" size={14} color="#fff" sw={3} />}</span>
              </button>
              <div style={{ fontSize: 12.5, color: TXT2, lineHeight: 1.45 }}>
                Ho letto e accetto i <span onClick={() => setLegal("terms")} style={{ color: TXT, fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}>Termini di Servizio</span> e l'<span onClick={() => setLegal("privacy")} style={{ color: TXT, fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}>Informativa sulla Privacy</span>.
              </div>
            </div>
          )}
          {warn && mode === "register" && !accepted && <div style={{ fontSize: 12, color: RED }}>Per registrarti devi accettare i Termini di Servizio e l'informativa sulla privacy.</div>}
          {mode === "login" && <div style={{ textAlign: "right", marginTop: -4 }}><span onClick={() => { setRecoverEmail(form.email); setRecoverSent(false); setView("recover"); }} style={{ fontSize: 12.5, color: TXT, fontWeight: 600, cursor: "pointer" }}>Password dimenticata?</span></div>}
          {authErr && <div style={{ color: RED, fontSize: 12.5, fontWeight: 600 }}>{authErr}</div>}
          {info && <div style={{ color: "#3BA776", fontSize: 12.5, fontWeight: 600 }}>{info}</div>}
          <button onClick={handleEmail} disabled={busy} style={{ width: "100%", marginTop: 4, padding: 14, borderRadius: 12, border: "none", cursor: "pointer", background: HONEY, color: INK, fontWeight: 700, fontSize: 14, fontFamily: "'Inter',sans-serif", letterSpacing: ".08em", opacity: mode === "register" && !accepted ? .6 : 1 }}>{busy ? "Attendere…" : "Entra"}</button>
          {mode === "register" && <div style={{ fontSize: 12, color: TXT2, textAlign: "center", lineHeight: 1.4 }}>Servizio non destinato a minori di 14 anni.</div>}
        </div>
      </div>
      {legal === "privacy" && <LegalDoc title="Informativa sulla Privacy" intro="Beeweat tiene alla tua privacy. Di seguito trovi l'informativa completa sul trattamento dei dati personali ai sensi del Regolamento (UE) 2016/679 (GDPR)." sections={privacyFor()} onClose={() => setLegal(null)} onAccept={() => { setAccepted(true); setWarn(false); setLegal(null); }} />}
      {legal === "terms" && <LegalDoc title="Termini di Servizio" intro="Leggi i termini che regolano l'uso di Beeweat." sections={termsFor()} onClose={() => setLegal(null)} onAccept={() => { setAccepted(true); setWarn(false); setLegal(null); }} />}
    </div>
  );
}

// ─── HEADER ─────────────────────────────────────────────────────────────────
function Header({ title, left, right, overlay }) {   // 14.40: nel Feed la testata galleggia sulla foto
  return (
    <div style={{ ...(overlay ? { position: "absolute", top: 0, left: 0, right: 0, zIndex: 20, background: "linear-gradient(to bottom, rgba(5,10,30,.75), rgba(5,10,30,0))" } : {}), background: overlay ? "linear-gradient(to bottom, rgba(5,10,30,.78), rgba(5,10,30,0))" : NIGHT, color: "#fff", padding: "12px 16px 10px", paddingTop: "calc(12px + var(--bw-sat, env(safe-area-inset-top, 0px)))", display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 56, flexShrink: 0 }}>{/* 14.34: testata notte */}
      <div style={{ minWidth: 72, display: "flex", justifyContent: "flex-start" }}>{left}</div>
      <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 22, letterSpacing: "-.02em", flex: 1, textAlign: "center", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{title}</div>
      <div style={{ minWidth: 72, display: "flex", justifyContent: "flex-end" }}>{right}</div>
    </div>
  );
}

// ─── WEATHER PANEL ────────────────────────────────────────────────────────────
function WeatherPanel({ commentCount, wx, onOpenChat }) {
  const W = wx || WEATHER;
  const M = ({ icon, children }) => <div style={{ flex: "1 1 auto", display: "flex", alignItems: "center", gap: 5, borderRadius: 11, background: HBLUE, padding: "5px 8px", fontSize: 12, minWidth: 0 }}>{/* 14.33: niente troncature a 375 px */}<WIcon name={icon} size={16} color="#8FD3FF" sw={2} /><span style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{children}</span></div>;
  return (
    <div style={{ background: NIGHT, padding: "0 14px 10px", flexShrink: 0 }}>
      <div style={{ background: NIGHT2, color: "#fff", borderRadius: 20, padding: "9px 14px 10px", display: "flex", flexDirection: "column", gap: 7, border: `1px solid ${LINE}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 40, fontWeight: 700, lineHeight: .9, letterSpacing: "-.03em" }}>{W.temp}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, paddingBottom: 2 }}>
              <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{W.condition.replace(/^[^ ]+ /, "")}</div>
              <div style={{ fontSize: 12, color: TXT2, whiteSpace: "nowrap" }} title={W.feels != null ? `Temperatura percepita ${W.feels}°` : undefined}>max {W.hi} · min {W.lo}{W.feels != null ? ` · perc. ${W.feels}°` : ` · ${new Date().toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" })}`}</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 30, lineHeight: 1 }}>{W.condition.split(" ")[0]}</span>
            <button onClick={onOpenChat} title="Chat pubblica del posto" aria-label={`Apri la chat del posto (${commentCount} messaggi)`} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700, height: 44, backgroundColor: ACCENT, backgroundClip: "padding-box", color: INK, border: "8px solid transparent", borderRadius: 18, padding: "0 8px", margin: "-8px -8px -8px 0", cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{/* 14.33: presa 44, aspetto 28 */}<WIcon name="chat" size={13} color={INK} sw={2.2} /><span>{commentCount}</span></button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <M icon="drop">{W.humidity}</M>
          <M icon="compass">{W.wind}{W.windKmh != null ? ` ${W.windKmh} km/h` : ""}</M>
          {W.pressure && <M icon="thermo"><span title={W.pressure.delta != null ? `${W.pressure.delta >= 0 ? "+" : ""}${W.pressure.delta.toFixed(1)} hPa in 3 ore` : "pressione"}>{W.pressure.hpa} <span style={{ color: W.pressure.trend === "↓" ? "#FFB3A7" : W.pressure.trend === "↑" ? "#B9F0C8" : TXT2 }}>{W.pressure.trend}</span></span></M>}{/* 14.26: pressione con tendenza */}
          {W.sea ? <M icon="thermo">{W.sea.state} · {W.sea.wave}</M> : !W.pressure ? <M icon="thermo">{W.hi}/{W.lo}</M> : null}
        </div>
      </div>
    </div>
  );
}

// ─── RADAR SLIDER ─────────────────────────────────────────────────────────────
const GlobeIcon = ({ size = 14, color = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" />
    <ellipse cx="12" cy="12" rx="4" ry="9" />
    <path d="M3.5 9h17M3.5 15h17" />
  </svg>
);
const WorldBtn = ({ on, onClick, h = 30 }) => (
  <button onClick={onClick} title="Tutto il mondo" aria-label={on ? "Torna ai cieli vicini" : "Mostra tutto il mondo"} aria-pressed={on} style={{ height: 44, padding: "0 12px", borderRadius: 10 + (44 - h) / 2, border: `${(44 - h) / 2}px solid transparent`, backgroundClip: "padding-box", backgroundColor: on ? ACCENT : NIGHT3, cursor: "pointer", fontSize: 13, fontWeight: 700, color: on ? INK : TXT, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexShrink: 0, fontFamily: "'Inter',sans-serif", boxShadow: on ? "none" : `inset 0 0 0 1px ${LINE}`, transition: "background .15s, color .15s" }}>{/* 14.34: superficie notte da spento, miele da acceso */}
    <NavIcon name="globe" size={14} color={on ? INK : TXT} sw={2} /> {on ? "Mondo ✓" : "Mondo"}
  </button>
);

// Doppio passo del radar: nel primo km si scala di 100 m, poi di km in km
const idxToKm = i => (i <= 9 ? (i + 1) / 10 : i - 8);          // 0..9 → 0,1..1,0 km · 10..108 → 2..100 km
const kmToIdx = k => (k <= 1 ? Math.round(k * 10) - 1 : Math.round(k) + 8);
// 14.39: pillola "◎ 25 km ▾" e foglietto del Raggio — uguali in Feed, Radar, BeeWorld ed Eventi
function RaggioPill({ km, open, onClick, dark }) {
  return (
    <button onClick={onClick} aria-expanded={open} aria-label={`Raggio ${km} km, apri le opzioni`} style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 44, padding: "0 13px", borderRadius: 999, background: open ? HONEY : dark ? "rgba(0,0,0,.5)" : "rgba(36,87,214,.6)", border: open ? "none" : "1px solid rgba(143,193,236,.5)", color: open ? INK : "#fff", fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer", flexShrink: 0, backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}>
      <NavIcon name="radar" size={14} color={open ? INK : "#fff"} sw={2.2} />{km} km <NavIcon name="chevron" size={12} color={open ? INK : "#fff"} sw={2.4} />
    </button>
  );
}
function RaggioMenu({ km, setKm, count, countLabel, worldOn, onToggleWorld, followedOn, onToggleFollowed, rain6, onOpenCast, placeChat, onOpenPlaceChat, onOpenRadar, onClose, anchor }) {
  const dlg = useDialog(onClose, "Raggio");
  const Sw = ({ on }) => <span aria-hidden="true" style={{ marginLeft: "auto", width: 36, height: 20, borderRadius: 10, background: on ? HONEY : "rgba(255,255,255,.14)", position: "relative", flexShrink: 0, transition: "background .15s" }}><span style={{ position: "absolute", top: 2, left: 2, transform: on ? "translateX(16px)" : "none", width: 16, height: 16, borderRadius: "50%", background: on ? INK : "rgba(255,255,255,.6)", transition: "transform .15s ease-out" }} /></span>;
  const Opt = ({ icon, label, right, onClick, role, checked, border = true }) => (
    <button onClick={onClick} role={role} aria-checked={checked} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 6px", minHeight: 44, background: "none", border: "none", borderTop: border ? "1px solid rgba(255,255,255,.08)" : "none", color: "#fff", fontFamily: "'Inter',sans-serif", fontSize: 13, fontWeight: 600, cursor: "pointer", textAlign: "left" }}>
      <NavIcon name={icon} size={16} color={HONEY2} sw={2} /><span style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>{right}
    </button>
  );
  const rainMsg = (() => { if (!rain6 || !rain6.length) return null; const f = rain6.findIndex(r => (r.mm || 0) >= 0.2 || (r.pop != null && r.pop >= 60)); return f < 0 ? "niente pioggia" : f === 0 ? "pioggia adesso" : `pioggia tra ~${f} h`; })();
  const pos = anchor === "rail" ? { right: 66, bottom: "calc(230px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))" } : { right: 14, top: 104 };
  return (
    <>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 58, background: "rgba(0,0,0,.28)" }} />
      <div ref={dlg} className="fade-up" style={{ position: "absolute", ...pos, zIndex: 59, width: 256, background: "rgba(10,16,40,.92)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", border: "1px solid rgba(255,255,255,.14)", borderRadius: 20, padding: "12px 12px 4px", color: "#fff", boxShadow: "0 20px 50px rgba(0,0,0,.5)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, color: TXT2, letterSpacing: ".5px", textTransform: "uppercase" }}>Raggio<span style={{ color: "#fff", textTransform: "none", letterSpacing: 0 }}>{km} km{count != null ? ` · ${count} ${countLabel || "cieli"}` : ""}</span></div>
        <div role="group" aria-label="Raggio in chilometri" style={{ display: "flex", gap: 5, margin: "8px 0 10px" }}>
          {KM_STEPS.map(v => { const on = km === v && !worldOn; return <button key={v} onClick={() => { setKm(v); if (worldOn && onToggleWorld) onToggleWorld(); }} aria-pressed={on} style={{ flex: 1, height: 44, borderRadius: 12, border: on ? "none" : "1px solid rgba(255,255,255,.1)", background: on ? HONEY : "rgba(255,255,255,.08)", color: on ? INK : "#fff", fontFamily: "'Inter',sans-serif", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{v}</button>; })}
        </div>
        {onToggleWorld && <Opt icon="globe" label="Tutto il mondo" role="switch" checked={!!worldOn} onClick={onToggleWorld} right={<Sw on={!!worldOn} />} />}
        {onToggleFollowed && <Opt icon="bee" label="Solo api che seguo" role="switch" checked={!!followedOn} onClick={onToggleFollowed} right={<Sw on={!!followedOn} />} />}
        {onOpenCast && rainMsg && <Opt icon="rain" label="Prossime 6 h" onClick={() => { onClose(); onOpenCast(); }} right={<span style={{ marginLeft: "auto", fontSize: 12, color: TXT2, fontWeight: 600, whiteSpace: "nowrap" }}>{rainMsg} ›</span>} />}
        {onOpenPlaceChat && <Opt icon="comment" label={`Chat di ${placeChat || "qui"}`} onClick={() => { onClose(); onOpenPlaceChat(); }} right={<span style={{ marginLeft: "auto", fontSize: 12, color: TXT2, fontWeight: 600 }}>›</span>} />}
        {onOpenRadar && <Opt icon="radar" label="Apri il Radar" onClick={() => { onClose(); onOpenRadar(); }} right={<span style={{ marginLeft: "auto", fontSize: 12, color: TXT2, fontWeight: 600 }}>›</span>} />}
      </div>
    </>
  );
}
// 14.34: il Raggio è uno solo per tutta l'app (Feed, Radar, BeeWorld, Eventi): tre pillole, niente cursore
const KM_STEPS = [10, 25, 50, 100];   // 14.35: fino a 100 km
const snapKm = v => KM_STEPS.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a, KM_STEPS[0]);
function RadarBar({ km, setKm }) {
  return (
    <div role="group" aria-label="Raggio" style={{ background: NIGHT, padding: "6px 16px 30px", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>{/* sotto resta lo spazio del bottone miele */}
      <span style={{ fontSize: 12, fontWeight: 700, color: TXT2, whiteSpace: "nowrap", marginRight: 4 }}>Raggio</span>
      {KM_STEPS.map(v => { const on = km === v; return (
        <button key={v} onClick={() => setKm(v)} aria-pressed={on} style={{ flex: 1, height: 44, border: on ? "none" : `1px solid ${LINE}`, borderRadius: 14, background: on ? HONEY : NIGHT3, color: on ? INK : TXT, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer", transition: "background .15s, color .15s" }}>{v} km</button>
      ); })}
    </div>
  );
}

// ─── BOTTOM NAV ───────────────────────────────────────────────────────────────
function BottomNav({ tab, setTab, onPlus, overlay }) {   // 14.40: nel Feed la barra galleggia sulla foto
  // 14.1: cinque voci fisse. Al centro il bottone miele è il Feed; dentro il Feed diventa la fotocamera.
  const tabs = [   // 14.34: icone a tratto unico della nuova grafica
    { id: "vicini", icon: "radar", label: "Radar" },
    { id: "beecast", icon: "cast", label: "BeeCast" },
    { id: "eventi", icon: "calendar", label: "Eventi" },
    { id: "contatti", icon: "globe", label: "BeeWorld" },
  ];
  const onFeed = tab === "feed";
  const Tab = t => {
    const a = tab === t.id;
    return (
      <button key={t.id} onClick={() => setTab(t.id)} aria-label={t.label} aria-current={a ? "page" : undefined} style={{ flex: 1, minWidth: 0, minHeight: 50, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, background: "none", border: "none", cursor: "pointer", padding: "4px 0" }}>{/* 14.18: tocco ≥ 44 px */}
        <NavIcon name={t.icon} size={24} color={a ? HONEY2 : TXT2} sw={a ? 2 : 1.8} />
        <span style={{ fontSize: 12, fontWeight: a ? 700 : 600, color: a ? HONEY2 : TXT2, letterSpacing: ".2px" }}>{t.label}</span>
      </button>
    );
  };
  return (
    <div style={{ display: "flex", alignItems: "center", background: overlay ? "linear-gradient(to top, rgba(5,10,30,.96) 0%, rgba(5,10,30,.82) 60%, rgba(5,10,30,0) 100%)" : NAV, minHeight: 66, padding: (overlay ? "18px" : "8px") + " 6px calc(6px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))" /* 15.07: un valore solo. Prima, cambiando pagina, il margine in basso si azzerava e la barra finiva sotto i tasti di sistema */, flexShrink: 0, borderTop: overlay ? "none" : `1px solid ${LINE}`, ...(overlay ? { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 20 } : {}) }}>
      {tabs.slice(0, 2).map(Tab)}
      <button onClick={() => (onFeed && onPlus ? onPlus() : setTab("feed"))} title={onFeed && onPlus ? "Nuovo cielo" : "Feed"} aria-label={onFeed && onPlus ? "Scatta un nuovo cielo" : "Apri il feed"} style={{ flex: 1, minWidth: 0, minHeight: 50, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, background: "none", border: "none", cursor: "pointer", padding: "4px 0" }}>
        <span style={{ width: 64, height: 64, marginTop: -34, display: "flex", alignItems: "center", justifyContent: "center", filter: "drop-shadow(0 10px 22px rgba(245,184,46,.45))" }}>{/* 14.34: esagono miele */}
          <svg width="64" height="64" viewBox="0 0 64 64" style={{ display: "block" }}>
            <polygon points="32,6 55,19 55,45 32,58 9,45 9,19" fill={HONEY} />
            <polygon points="32,12 50,22 50,42 32,52 14,42 14,22" fill="none" stroke={HONEY2} strokeWidth="1.5" opacity=".7" />
            {onFeed && onPlus
              ? <g transform="translate(19 19)"><rect x="2" y="7" width="22" height="15" rx="3.5" fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" /><circle cx="13" cy="14.5" r="4" fill="none" stroke={INK} strokeWidth="2.4" /><path d="M9 7V5a1 1 0 011-1h6a1 1 0 011 1v2" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></g>
              : <path d="M24 32h16M32 24v16" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />}
          </svg>
        </span>
        <span style={{ fontSize: 12, fontWeight: 700, color: HONEY2, letterSpacing: ".2px" }}>{onFeed && onPlus ? "Scatta" : "Feed"}</span>
      </button>
      {tabs.slice(2).map(Tab)}
    </div>
  );
}

// 14.19: un modale che si comporta bene da tastiera e con lo screen reader.
// Uso: const dlg = useDialog(onClose, "Nome del modale");  →  <div ref={dlg} …>
const DIALOGS = [];   // pila dei modali aperti: Escape chiude solo quello in cima
function useDialog(onClose, label, active = true) {
  const ref = useRef(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    const el = ref.current; if (!el || !active) return;
    const prev = document.activeElement;
    DIALOGS.push(el);
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    if (label && !el.hasAttribute("aria-label")) el.setAttribute("aria-label", label);
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    const SEL = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
    const focusables = () => [...el.querySelectorAll(SEL)].filter(n => n.offsetParent !== null || n === document.activeElement);
    const t = setTimeout(() => {   // fuoco iniziale: Annulla/Chiudi (scelta sicura), altrimenti il primo controllo
      if (el.contains(document.activeElement)) return;
      const f = focusables();
      const safe = f.find(n => /annulla|chiudi|indietro|più tardi|non ora|solo la mia città/i.test((n.textContent || "") + " " + (n.getAttribute("aria-label") || "") + " " + (n.title || "")));
      (safe || f[0] || el).focus({ preventScroll: true });
    }, 40);
    const onKey = e => {
      if (DIALOGS[DIALOGS.length - 1] !== el) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeRef.current && closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const f = focusables(); if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey ? (a === first || !el.contains(a)) : (a === last || !el.contains(a))) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t); document.removeEventListener("keydown", onKey, true);
      const i = DIALOGS.lastIndexOf(el); if (i >= 0) DIALOGS.splice(i, 1);
      if (prev && typeof prev.focus === "function" && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, [active]);
  return ref;
}

// ─── SEGNALAZIONE CONTENUTO ───────────────────────────────────────────────────
const REPORT_REASONS = ["Contenuto inappropriato", "Persone in primo piano", "Spam o pubblicità", "Foto non meteo", "Altro"];
function ReportModal({ post, onSubmit, onClose, canBlock }) {
  const dlg = useDialog(onClose, "Segnala contenuto");
  const [reason, setReason] = useState(null);
  const [sent, setSent] = useState(false);
  const [alsoBlock, setAlsoBlock] = useState(false);   // 14.81: blocca anche l'autore
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(20,40,65,.5)", display: "flex", alignItems: "flex-end", zIndex: 60 }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ width: "100%", background: CARD, borderRadius: "20px 20px 0 0", padding: "20px 16px 24px" }}>
        {!sent ? (
          <>
            <div style={{ fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 4 }}>Segnala il contenuto</div>
            <div style={{ fontSize: 13, color: TXT2, marginBottom: 14 }}>Perché vuoi segnalare il post di {post.user}?</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              {REPORT_REASONS.map(r => (
                <button key={r} onClick={() => setReason(r)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 12, border: `1.5px solid ${reason === r ? HONEY : LINE}`, background: reason === r ? MIST : NIGHT3, cursor: "pointer", textAlign: "left", fontSize: 14, color: TXT, fontFamily: "'Inter',sans-serif", fontWeight: 500 }}>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${reason === r ? HONEY : LINE}`, background: reason === r ? HBLUE : NIGHT3, flexShrink: 0 }} />{r}
                </button>
              ))}
            </div>
            {canBlock && <button onClick={() => setAlsoBlock(b => !b)} role="checkbox" aria-checked={alsoBlock} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 12px", marginBottom: 12, borderRadius: 12, border: `1px solid ${alsoBlock ? RED + "88" : LINE}`, background: alsoBlock ? "rgba(240,86,91,.12)" : NIGHT3, color: TXT, cursor: "pointer", textAlign: "left", fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
              <span style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${alsoBlock ? "#FFB4B6" : LINE}`, background: alsoBlock ? RED : "none", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{alsoBlock && <NavIcon name="check" size={13} color="#fff" sw={3} />}</span>
              <span><b>Blocca anche {post.user}</b><span style={{ color: TXT2 }}> — non vedrai più i suoi cieli e messaggi, e non potrà scriverti.</span></span>
            </button>}{/* 14.81 */}
            <button onClick={() => { if (reason) { onSubmit(post, reason, alsoBlock); setSent(true); } }} disabled={!reason} style={{ width: "100%", padding: 14, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", opacity: reason ? 1 : .5 }}>Invia segnalazione</button>
          </>
        ) : (
          <div style={{ textAlign: "center", padding: "10px 0 4px" }}>
            <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#3BA77618", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><NavIcon name="check" size={28} color="#3BA776" sw={2.4} /></div>
            <div style={{ fontWeight: 700, fontSize: 17, color: TXT, marginBottom: 6 }}>Segnalazione inviata</div>
            <div style={{ fontSize: 13, color: TXT2, lineHeight: 1.5, marginBottom: 16 }}>Grazie. Il contenuto è ora <b>in revisione</b> e verrà controllato dal nostro sistema di moderazione.{alsoBlock && <> <b data-notr="1">{post.user}</b> è stata bloccata: la sblocchi dal suo profilo quando vuoi.</>}</div>
            <button onClick={onClose} style={{ width: "100%", padding: 13, borderRadius: 12, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Chiudi</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── POST CARD ────────────────────────────────────────────────────────────────
// ── Il pre-invito: spiega con calore PERCHÉ serve un permesso, prima della finestra fredda del sistema ──
// 14.74: «Elimina account» — spiega cosa sparisce, chiede di scrivere ELIMINA, poi cancella tutto sul server
// 14.85: foglio di immissione al posto di window.prompt (che nelle app native può non comparire): titolo, testo, uno o più campi, Annulla/Conferma
function InputSheet({ title, text, fields, confirmLabel = "Conferma", danger, onConfirm, onClose }) {
  const dlg = useDialog(onClose, title);
  const [vals, setVals] = useState(() => Object.fromEntries((fields || []).map(f => [f.k, f.value ?? ""])));
  const [err, setErr] = useState(null);
  const firstRef = useRef(null);
  useEffect(() => { const t = setTimeout(() => { try { firstRef.current?.focus(); } catch (_) {} }, 80); return () => clearTimeout(t); }, []);
  const submit = () => {
    for (const f of fields || []) { const v = String(vals[f.k] ?? "").trim(); if (f.required && !v) { setErr(f.requiredMsg || "Campo obbligatorio."); return; } if (f.min && v.length < f.min) { setErr(f.minMsg || `Almeno ${f.min} caratteri.`); return; }
      if (f.between && !(/^\d+$/.test(v) && +v >= f.between[0] && +v <= f.between[1])) { setErr(`Scrivi un numero intero da ${f.between[0]} a ${f.between[1]}.`); return; } }   // 15.25: between: [0, 365] → «10» passa; «500», «1.5» e la casella vuota no
    onConfirm(Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])));
  };
  const inputStyle = { width: "100%", background: NIGHT3, border: `1px solid ${LINE}`, borderRadius: 12, padding: "12px 14px", fontSize: 15, color: TXT, outline: "none", fontFamily: "'Inter',sans-serif", boxSizing: "border-box" };
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(8,14,24,.6)", display: "flex", alignItems: "flex-end", zIndex: 70 }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ width: "100%", background: CARD, borderRadius: "20px 20px 0 0", padding: "20px 16px calc(20px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))" }}>
        <div style={{ fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 4 }}>{title}</div>
        {text && <div style={{ fontSize: 13, color: TXT2, lineHeight: 1.45, marginBottom: 14, whiteSpace: "pre-line" }}>{text}</div>}
        {(fields || []).map((f, i) => (
          <label key={f.k} style={{ display: "block", marginBottom: 12 }}>
            {f.label && <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: TXT2, letterSpacing: ".04em", textTransform: "uppercase", marginBottom: 6 }}>{f.label}</span>}
            {f.type === "textarea"
              ? <textarea ref={i === 0 ? firstRef : undefined} rows={f.rows || 3} value={vals[f.k]} placeholder={f.placeholder || ""} onChange={e => { setVals(v => ({ ...v, [f.k]: e.target.value })); setErr(null); }} onFocus={e => keepInView(e.target)} style={{ ...inputStyle, resize: "none", lineHeight: 1.45 }} />
              : <input ref={i === 0 ? firstRef : undefined} type={f.type || "text"} inputMode={f.inputMode} value={vals[f.k]} placeholder={f.placeholder || ""} autoComplete={f.type === "password" ? "new-password" : "off"} onChange={e => { setVals(v => ({ ...v, [f.k]: e.target.value })); setErr(null); }} onFocus={e => keepInView(e.target)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); submit(); } }} style={inputStyle} />}
            {f.hint && <span data-notr={f.hintNotr ? "1" : undefined} style={{ display: "block", fontSize: 12, color: TXT2, marginTop: 5, lineHeight: 1.4 }}>{f.hint}</span>}
          </label>
        ))}
        {err && <div role="alert" style={{ fontSize: 13, color: "#FFB4B6", marginBottom: 10 }}>{err}</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 13, borderRadius: 12, border: `1.5px solid ${LINE}`, background: "none", color: TXT, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Annulla</button>
          <button onClick={submit} style={{ flex: 1.4, padding: 13, borderRadius: 12, border: "none", background: danger ? RED : HONEY, color: danger ? "#fff" : INK, fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
function DeleteAccountSheet({ user, onConfirm, onClose }) {
  const dlg = useDialog(onClose, "Elimina account");
  const [txt, setTxt] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(null);
  const ok = txt.trim().toUpperCase() === "ELIMINA";
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(5,10,30,.72)", display: "flex", alignItems: "flex-end", zIndex: 90 }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ width: "100%", background: CARD, borderRadius: "22px 22px 0 0", padding: "20px 18px calc(22px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))" }}>
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 19, color: TXT, marginBottom: 6 }}>Eliminare l'account di {user?.name}?</div>
        <div style={{ fontSize: 13.5, color: TXT2, lineHeight: 1.5, marginBottom: 12 }}>È definitivo e immediato. Spariscono per sempre:</div>
        <ul style={{ margin: "0 0 14px", paddingLeft: 18, color: TXT, fontSize: 13.5, lineHeight: 1.6 }}>
          <li>il profilo, l'email e la password</li>
          <li>tutti i tuoi cieli con le foto, le stelle e i commenti ricevuti</li>
          <li>i messaggi, le chat e i gruppi che hai creato</li>
          <li>gli eventi pubblicati, i seguiti e i follower</li>
        </ul>
        <div style={{ fontSize: 12.5, color: TXT2, lineHeight: 1.5, marginBottom: 12 }}>Restano solo i numeri anonimi delle statistiche dell'alveare. Non si può annullare: per tornare dovrai registrarti di nuovo.</div>
        <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: TXT2, letterSpacing: ".04em", textTransform: "uppercase", marginBottom: 6 }}>Per confermare scrivi ELIMINA</label>
        <input value={txt} onChange={e => setTxt(e.target.value)} autoCapitalize="characters" autoCorrect="off" placeholder="ELIMINA" style={{ width: "100%", minHeight: 46, background: NIGHT3, border: `1.5px solid ${ok ? RED : LINE}`, borderRadius: 14, padding: "0 14px", color: TXT, fontSize: 16, fontWeight: 700, letterSpacing: ".08em", outline: "none", boxSizing: "border-box" }} />
        {err && <div style={{ marginTop: 10, fontSize: 13, color: "#FFB4B6", lineHeight: 1.45 }}>{err}</div>}
        <button disabled={!ok || busy} onClick={async () => { setBusy(true); setErr(null); try { await onConfirm(); } catch (e) { setErr("Non sono riuscito a eliminare l'account: " + (e?.message || e) + ". Riprova, o scrivici dal Centro assistenza."); setBusy(false); } }}
          style={{ width: "100%", marginTop: 14, minHeight: 50, borderRadius: 16, border: "none", background: ok ? RED : NIGHT3, color: ok ? "#fff" : TXT2, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 15, cursor: ok ? "pointer" : "default" }}>{busy ? "Elimino…" : "Elimina definitivamente"}</button>
        <button onClick={onClose} style={{ width: "100%", marginTop: 8, minHeight: 44, borderRadius: 16, border: `1.5px solid ${LINE}`, background: "none", color: TXT, fontFamily: "'Inter',sans-serif", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Annulla, tengo l'account</button>
      </div>
    </div>
  );
}
function PermissionInvite({ emoji, title, lines, cta, onAccept, onLater, laterLabel, sheet, icon = "pin", intro, outro }) {
  const dlg = useDialog(onLater || onAccept, "Invito");
  if (sheet) return (   // 14.3: foglio dal basso (invito posizione allo scatto)
    <div style={{ position: "fixed", inset: 0, zIndex: 70, background: "rgba(10,30,60,.55)", display: "flex", alignItems: "flex-end" }}>
      <div ref={dlg} className="fade-up" style={{ width: "100%", maxHeight: "94%", overflowY: "auto", background: CARD, borderRadius: "28px 28px 0 0", padding: "14px 22px calc(28px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", display: "flex", flexDirection: "column", gap: 14, boxShadow: "0 -10px 30px rgba(0,0,0,.25)", fontFamily: "'Inter',sans-serif" }}>
        <div style={{ width: 44, height: 5, borderRadius: 3, background: LINE, alignSelf: "center" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name={icon} size={28} color={TXT} sw={2.2} /></div>
          <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 21, fontWeight: 700, color: TXT, lineHeight: 1.15 }}>{title}</div>
        </div>
        {intro && <div style={{ fontSize: 14, lineHeight: 1.5, color: TXT }}>{intro}</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: intro ? 5 : 8, fontSize: 13.5, lineHeight: 1.5, color: TXT }}>
          {lines.map((l, i) => <div key={i} style={{ display: "flex", gap: 8 }}><span style={{ color: TXT, fontWeight: 700, minWidth: intro ? 140 : 12, flexShrink: 0 }}>{l[0]}</span><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{l[1]}</span></div>)}
        </div>
        {outro && <div style={{ fontSize: 13, lineHeight: 1.5, color: TXT2 }}>{outro}</div>}
        <button onClick={onAccept} style={{ height: 52, borderRadius: 16, border: "none", background: HBLUE, color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>{cta}</button>
        {onLater && <button onClick={onLater} style={{ height: 44, borderRadius: 16, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontFamily: "'Inter',sans-serif", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>{laterLabel || "Più tardi"}</button>}
      </div>
    </div>
  );
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 70, background: "rgba(10,30,60,.62)", display: "flex", alignItems: "center", justifyContent: "center", padding: 22 }}>
      <div ref={dlg} className="fade-up" style={{ width: "100%", maxWidth: 340, background: CARD, borderRadius: 22, padding: "26px 22px 20px", textAlign: "center", boxShadow: "0 18px 50px rgba(0,0,0,.35)", fontFamily: "'Inter',sans-serif" }}>
        <div style={{ fontSize: 54, lineHeight: 1 }}>{emoji}</div>
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 19, color: TXT, marginTop: 12 }}>{title}</div>
        <div style={{ fontSize: 14.5, color: TXT, lineHeight: 1.55, marginTop: 10, textAlign: "left" }}>
          {lines.map((l, i) => <div key={i} style={{ display: "flex", gap: 8, marginTop: i ? 6 : 0 }}><span>{l[0]}</span><span>{l[1]}</span></div>)}
        </div>
        <button onClick={onAccept} style={{ marginTop: 18, width: "100%", padding: 13, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{cta}</button>
        {onLater && <button onClick={onLater} style={{ marginTop: 8, width: "100%", padding: 10, borderRadius: 12, border: "none", background: "none", color: TXT2, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{laterLabel || "Più tardi"}</button>}
        <div style={{ fontSize: 12, color: TXT2, marginTop: 8 }}>Al prossimo passo il telefono ti chiederà conferma: tocca <b>Consenti</b> 🐝</div>
      </div>
    </div>
  );
}
// Ricarica l'app saltando ogni copia vecchia: la usano l'avviso «È pronta Beeweat…» e la manutenzione a distanza
async function freshReload() {
  try { if ("caches" in window) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } } catch (_) {}
  try {
    const regs = navigator.serviceWorker?.getRegistrations ? await navigator.serviceWorker.getRegistrations() : [];
    for (const r of regs) { try { await r.update(); if (r.waiting) r.waiting.postMessage({ type: "SKIP_WAITING" }); } catch (_) {} }
  } catch (_) {}
  try { await fetch(window.location.pathname, { cache: "reload" }); } catch (_) {}   // rinfresca index.html nella cache HTTP
  window.location.replace(window.location.pathname + "?u=" + Date.now());
}
// ── 15.20: Controllo tecnico e manutenzione, solo con il permesso dell'ape ────
// Le misure si fanno sul telefono e restano lì finché l'ape non tocca «Autorizzo per 1 ora». Due strade portano qui:
//   1. lo chiede un amministratore dall'Area riservata;  2. lo autorizza l'ape mentre scrive al Centro assistenza.
// countWaiting: quanti cieli aspettano nello zaino. Esempio di risultato: { versione: "15.20", fotocamera: "negata", zaino: "2", … }
async function technicalReport(countWaiting) {
  const permission = async name => { try { return { granted: "concessa", denied: "negata" }[(await navigator.permissions.query({ name })).state] || "non ancora chiesta"; } catch (_) { return "non leggibile"; } };
  const ua = navigator.userAgent, os = /(iPhone|CPU) OS (\d+)/.exec(ua) ? "iOS " + /OS (\d+)/.exec(ua)[1] : /Android (\d+)/.exec(ua)?.[0] || (/Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : "altro");
  const browser = [["SamsungBrowser", "Samsung"], ["Edg", "Edge"], ["FxiOS", "Firefox"], ["Firefox", "Firefox"], ["CriOS", "Chrome"], ["Chrome", "Chrome"], ["Version", "Safari"]].map(([key, name]) => { const m = new RegExp(key + "[A-Za-z]*/(\\d+)").exec(ua); return m && `${name} ${m[1]}`; }).find(Boolean);
  let net = "non risponde"; const start = performance.now();
  try { await _fetchT("/version.json?t=" + Date.now(), 6000); net = `risponde in ${Math.round(performance.now() - start)} ms`; } catch (_) {}
  if (navigator.connection?.effectiveType) net = navigator.connection.effectiveType + " · " + net;
  let space = "non leggibile"; try { const { quota, usage } = await navigator.storage.estimate(); const free = Math.round((quota - usage) / 1048576); space = free < 1024 ? free + " MB" : Math.round(free / 1024) + " GB"; } catch (_) {}
  let push = "non disponibili"; try { push = localStorage.getItem("bw_devtok") ? "attive" : typeof Notification === "undefined" ? push : { granted: "attive", denied: "negate" }[Notification.permission] || "non ancora chieste"; } catch (_) {}
  return { versione: APP_VERSION, telefono: platformName(), sistema: browser ? `${os} · ${browser}` : os, rete: net, fotocamera: await permission("camera"), posizione: await permission("geolocation"),
    notifiche: push, spazio: space, zaino: String(await countWaiting().catch(() => "?")), errori: [...health.sent.keys()].slice(-3).map(t => t.slice(0, 90)).join(" · ") || "nessuno" };
}
// La finestra del consenso: l'ape vede ESATTAMENTE che cosa parte e che cosa potranno fare gli amministratori nell'ora che segue.
//   request: { id, by, report } — id null = l'ha autorizzato l'ape dal Centro assistenza, by = a chi sta scrivendo
function TechnicalCheck({ sb, request, onClose, onAllowed }) {
  const answer = async yes => {
    onClose();
    try {
      const done = yes || request.id ? await sb.callServer("bw_answer_checkup", { p_id: request.id, p_report: yes ? request.report : null }) : false;
      if (yes && done) onAllowed();
      // il messaggio fa comparire la richiesta tra quelle «da rispondere» del pannello
      if (yes && done && request.admin) await sb.sendDirectMessage(request.admin.id, "🔧 Ho un problema con l'app: ti autorizzo alla manutenzione per un'ora.").catch(() => {});
      if (yes) alert(!done ? (request.id ? "La richiesta non è più valida: non è partito nulla." : "Oggi hai già dato molte autorizzazioni: scrivi pure in chat.") : request.admin ? "Manutenzione autorizzata per un'ora. Tieni aperta l'app e scrivi che cosa succede." : "Manutenzione autorizzata per un'ora. Tieni aperta l'app.");
    } catch (e) { if (yes) failAlert("Autorizzazione non inviata", e, request.admin ? "Puoi comunque scrivere in chat." : "Riaprendo l'app potrai riprovare."); }
    if (request.admin) request.openChat();   // dal Centro assistenza si va in chat comunque, anche con «No, grazie»
  };
  return <PermissionInvite sheet icon="gear" title="Manutenzione dell'app"
    intro={<>{request.admin ? <><span>Autorizzi</span> <b data-notr="1">{request.by}</b> <span>e gli altri amministratori a fare manutenzione sulla tua app per 1 ora.</span></>
      : <><b data-notr="1">{request.by}</b> <span>ti chiede di fare manutenzione sulla tua app per 1 ora.</span></>}{" "}
      <span>Potranno aggiornarla, svuotare la memoria temporanea, registrare di nuovo le notifiche, rispedire i cieli in attesa e rileggere questi dati:</span></>}
    lines={sb.CHECKUP_ITEMS.map(([key, label]) => [label, request.report[key]])}
    outro="Non vedono messaggi, foto, posizione, password o contatti e non possono agire a tuo nome. Puoi interrompere quando vuoi; tutto si cancella il giorno dopo."
    cta="Autorizzo per 1 ora" onAccept={() => answer(true)} onLater={() => answer(false)} laterLabel="No, grazie" />;
}
// ── Il sipario dorato: annuncio della foto premiata all'apertura dell'app ─────
function AwardModal({ post, message, onClose, onOpen }) {
  const dlg = useDialog(onClose, "Foto premiata");
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 60, background: "rgba(10,30,60,.66)", display: "flex", alignItems: "center", justifyContent: "center", padding: 22 }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ width: "100%", maxWidth: 340, background: CARD, borderRadius: 22, padding: "26px 20px 20px", textAlign: "center", boxShadow: `0 0 0 6px ${ACCENT}44, 0 18px 50px rgba(0,0,0,.35)`, border: `2px solid ${ACCENT}`, fontFamily: "'Inter',sans-serif" }}>
        <div style={{ fontSize: 58, lineHeight: 1, filter: "drop-shadow(0 4px 10px rgba(240,185,41,.55))" }}>🏅</div>
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 13, letterSpacing: ".14em", color: "#B8860B", marginTop: 10 }}>FOTO PREMIATA</div>
        <div style={{ fontSize: 16.5, color: TXT, lineHeight: 1.45, marginTop: 8 }}>
          La foto migliore è stata scattata da <b data-notr="1" style={{ color: TXT }}><span data-notr="1">{post.user}</span></b>
          {post.city ? <> a <b data-notr="1" style={{ color: TXT }}><span data-notr="1">{post.city}</span></b></> : null}
        </div>
        {message && <div style={{ fontSize: 13.5, color: TXT2, marginTop: 6, fontStyle: "italic" }}>«{message}»</div>}
        <button onClick={onOpen} title="Apri il post premiato" style={{ display: "block", width: "100%", marginTop: 14, padding: 0, border: `3px solid ${ACCENT}`, borderRadius: 16, overflow: "hidden", background: "#000", cursor: "pointer", boxShadow: "0 6px 18px rgba(0,0,0,.25)" }}>
          <img src={post.img} alt="" style={{ width: "100%", height: 190, objectFit: "cover", display: "block" }} />
        </button>
        <div style={{ fontSize: 12, color: TXT2, marginTop: 8 }}>Tocca la foto per vedere il post 🐝</div>
        <button onClick={onClose} style={{ marginTop: 14, width: "100%", padding: 12, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 700, fontSize: 14.5, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Complimenti! 🎉</button>
      </div>
    </div>
  );
}
function EditPostModal({ post, onSave, onClose, onDelete, onAward }) {
  const dlg = useDialog(onClose, "Modifica cielo");
  const [caption, setCaption] = useState(post.caption || "");
  const [cond, setCond] = useState(post.cond || CONDITIONS[0]);
  const [city, setCity] = useState(post.city || "");
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(10,18,30,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 18 }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ background: CARD, borderRadius: 18, padding: 18, width: "100%", maxWidth: 400, boxShadow: "0 16px 44px rgba(0,0,0,.28)" }}>
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 17, color: TXT, marginBottom: 12 }}>Modifica post</div>
        <textarea value={caption} onChange={e => setCaption(e.target.value)} placeholder="Descrivi il meteo…" rows={3} style={{ width: "100%", background: BODY, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "11px 14px", fontSize: 14, color: TXT, outline: "none", resize: "none", fontFamily: "'Inter',sans-serif", marginBottom: 10 }} />
        <select value={cond} onChange={e => setCond(e.target.value)} style={{ width: "100%", background: BODY, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "11px 14px", fontSize: 14, color: TXT, outline: "none", marginBottom: 14, fontFamily: "'Inter',sans-serif" }}>
          {CONDITIONS.map(c => <option key={c}>{c}</option>)}
        </select>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <NavIcon name="pin" size={16} color={TXT} sw={2} />
          <input value={city} onChange={e => setCity(e.target.value)} placeholder="Città del post (es. Sorrento)" style={{ flex: 1, background: BODY, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "11px 14px", fontSize: 14, color: TXT, outline: "none", fontFamily: "'Inter',sans-serif" }} />
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 12, borderRadius: 12, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Annulla</button>
          <button onClick={() => onSave({ caption: caption.trim(), cond, city: titleCase(city) || post.city || "" })} style={{ flex: 1, padding: 12, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Salva</button>
        </div>
        {onAward && <button onClick={() => { const m = window.prompt("🏅 Premiare questa foto? Messaggio facoltativo per l'annuncio (Annulla per non premiare):", ""); if (m !== null) onAward(m.trim()); }} style={{ width: "100%", marginTop: 10, padding: 12, borderRadius: 12, border: `1.5px solid ${ACCENT}`, background: ACCENT + "22", color: "#8A5A12", fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>🏅 Premia questa foto (annuncio a tutte le api)</button>}
        {onDelete && <button onClick={() => { if (window.confirm("Eliminare definitivamente questo post?")) onDelete(); }} style={{ width: "100%", marginTop: 10, padding: 12, borderRadius: 12, border: "1.5px solid #E5484D55", background: "#E5484D0E", color: "#C43C41", fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}><NavIcon name="trash" size={15} color="#C43C41" sw={2} /> Cancella elemento</button>}
      </div>
    </div>
  );
}

function EditEventModal({ ev, onSave, onDelete, onClose, geo, onGeocode }) {
  const dlg = useDialog(onClose, "Modifica evento");
  const isSocial = (ev.kind || "meteo") === "social";
  const [title, setTitle] = useState(ev.title || "");
  const [type, setType] = useState((ev.type && EVENT_TYPES.find(t => t.startsWith(ev.type))) || EVENT_TYPES[1]);
  const [cat, setCat] = useState(ev.cat || EVENT_CATEGORIES[1]);
  const [sev, setSev] = useState(ev.sev || "Media");
  const [ends, setEnds] = useState(ev.ends || new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState(ev.description || "");
  const toLocal = iso => { if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return ""; const p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  const [startsAt, setStartsAt] = useState(toLocal(ev.startsAt));
  const [until, setUntil] = useState(isSocial && ev.startsAt && socialUntilLabel(ev) ? String(ev.ends).slice(0, 10) : "");   // 14.90
  const [link, setLink] = useState(ev.link || "");
  const [contact, setContact] = useState(ev.contact || "");
  const initialAddr = useMemo(() => { const a = parseAddress(ev.address || ""); if (!a.city) a.city = ev.place || ""; return a; }, []);
  const [addr, setAddr] = useState(initialAddr);
  const [coords, setCoords] = useState(null);
  const [geoState, setGeoState] = useState("idle");
  const [precision, setPrecision] = useState(null);
  const [saving, setSaving] = useState(false);
  const addrChanged = addressString(addr) !== addressString(initialAddr);
  const find = async () => {
    const q = addressString(addr); if (!q) { setGeoState("idle"); return null; }
    setGeoState("searching");
    const near = geo ? { lat: +geo.lat.toFixed(2), lng: +geo.lng.toFixed(2) } : (ev.lat != null ? { lat: ev.lat, lng: ev.lng } : null);
    const c = await geocodeAddress(q, near, { street: streetLine(addr), city: addr.city.trim(), cloud: onGeocode });
    if (c) { setCoords({ lat: c.lat, lng: c.lng }); setPrecision(c.precision || "address"); setGeoState("found"); return c; }
    setCoords(null); setPrecision(null); setGeoState("notfound"); return null;
  };
  const save = async () => {
    if (!title.trim()) { alert("Il titolo è obbligatorio."); return; }
    if (isSocial && !startsAt) { alert("Serve la data e l'ora dell'evento."); return; }
    setSaving(true);
    let c = coords;
    if (!c && addrChanged) c = await find();
    setSaving(false);
    const patch = { title: title.trim(), place: addr.city.trim() || ev.place || "", address: addressString(addr), ends };
    if (isSocial) Object.assign(patch, { cat, description: description.trim(), startsAt: new Date(startsAt).toISOString(), link: link.trim(), contact: contact.trim(), ends: socialEnds(startsAt, until) });
    else Object.assign(patch, { type: type.split(" ")[0], sev });
    if (c) { patch.lat = c.lat; patch.lng = c.lng; }
    onSave(patch);
  };
  const F = { ...inputStyle, marginBottom: 10 };
  const L = { ...labelStyle };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(10,18,30,.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ background: CARD, borderRadius: "20px 20px 0 0", padding: "18px 18px 24px", width: "100%", maxWidth: 480, maxHeight: "92%", overflowY: "auto", boxShadow: "0 -8px 34px rgba(0,0,0,.25)", fontFamily: "'Inter',sans-serif" }}>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: LINE, margin: "0 auto 14px" }} />
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 12 }}>{isSocial ? "Modifica evento social 🎉" : "Modifica evento meteo ⛈️"}</div>
        <div style={L}>Titolo</div>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Titolo" style={F} />
        {isSocial ? (
          <>
            <div style={L}>Categoria</div>
            <select value={cat} onChange={e => setCat(e.target.value)} style={F}>{EVENT_CATEGORIES.slice(1).map(c => <option key={c}>{c}</option>)}</select>
            <div style={L}>Descrizione dell'evento</div>
            <textarea rows={4} value={description} onChange={e => setDescription(e.target.value)} style={{ ...F, resize: "vertical", lineHeight: 1.5 }} />
            <div style={L}>Data e ora</div>
            <input type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} style={F} />
            <div style={L}>Fino al (facoltativo)</div>
            <input type="date" value={until} min={startsAt ? socialMinDate(startsAt) : undefined} max={startsAt ? socialMaxDate(startsAt) : undefined} onChange={e => setUntil(e.target.value)} style={F} />
            <div style={{ fontSize: 12, color: TXT2, marginTop: 5, lineHeight: 1.4 }}>Un evento social resta visibile al massimo una settimana dall'inizio.</div>
          </>
        ) : (
          <>
            <div style={L}>Tipo</div>
            <select value={type} onChange={e => setType(e.target.value)} style={F}>{EVENT_TYPES.slice(1).map(t => <option key={t}>{t}</option>)}</select>
            <div style={L}>Severità</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>{["Bassa", "Media", "Alta"].map(x => <button key={x} onClick={() => setSev(x)} style={{ flex: 1, padding: 10, borderRadius: 10, border: `1.5px solid ${sev === x ? HONEY : LINE}`, background: sev === x ? MIST : NIGHT3, color: sev === x ? TXT : TXT2, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{x}</button>)}</div>
            <div style={L}>Valido fino a</div>
            <input type="date" value={ends} onChange={e => setEnds(e.target.value)} style={F} />
          </>
        )}
        <div style={{ marginBottom: 10 }}>
          <AddressFields a={addr} onChange={v => { setAddr(v); setCoords(null); setGeoState("idle"); }} onFind={find} geoState={geoState} precision={precision} coords={coords} keepText="Posto non trovato sulla mappa: la spilla resta dov'era (l'indirizzo scritto viene salvato)" />
        </div>
        {isSocial && <>
          <div style={L}>Link di info (facoltativo)</div>
          <input inputMode="url" value={link} onChange={e => setLink(e.target.value)} placeholder="https://…" style={F} />
          <div style={L}>Contatto di chi propone l'evento</div>
          <input value={contact} onChange={e => setContact(e.target.value)} placeholder="Telefono, WhatsApp o email" style={F} />
        </>}
        <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 12, borderRadius: 12, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Annulla</button>
          <button onClick={save} disabled={saving} style={{ flex: 1, padding: 12, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", opacity: saving ? .7 : 1 }}>{saving ? "Cerco la posizione…" : "Salva modifiche"}</button>
        </div>
        <button onClick={() => { if (window.confirm(`Eliminare definitivamente l'evento "${ev.title}"?\nNon si può annullare.`)) onDelete(); }} style={{ width: "100%", marginTop: 10, padding: 12, borderRadius: 12, border: "1.5px solid #E5484D55", background: "#E5484D0E", color: "#C43C41", fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}><NavIcon name="trash" size={15} color="#C43C41" sw={2} /> Elimina evento</button>
      </div>
    </div>
  );
}

function PhotoViewer({ src: src0, caption: caption0, onClose, items, index = 0 }) {
  const dlg = useDialog(onClose, "Foto a schermo intero");
  const [saved, setSaved] = useState(false);
  // 14.50: più foto → scorrimento verticale a scatti, una per schermata
  const list = items && items.length ? items : [{ src: src0, caption: caption0 }];
  const [cur, setCur] = useState(Math.min(index, list.length - 1));
  const reelRef = useRef(null); const rafRef = useRef(0);
  useEffect(() => { const el = reelRef.current; if (el && el.clientHeight) el.scrollTop = el.clientHeight * cur; }, []);
  // 15.10: misure in pixel dell'area della foto, così il tasto di chiusura sta esattamente sull'angolo della foto
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const m = () => { const el = reelRef.current; if (el) setBox({ w: Math.max(0, el.clientWidth - 16), h: el.clientHeight }); };
    m(); window.addEventListener("resize", m); const t = setTimeout(m, 300);
    return () => { window.removeEventListener("resize", m); clearTimeout(t); };
  }, []);
  const fit = { maxWidth: box.w || "100%", maxHeight: box.h || "100%", objectFit: "contain", borderRadius: 10, display: "block" };
  const onReelScroll = () => { if (rafRef.current) return; rafRef.current = requestAnimationFrame(() => { rafRef.current = 0; const el = reelRef.current; if (!el || !el.clientHeight) return; const i = Math.round(el.scrollTop / el.clientHeight); setCur(c => c === i ? c : i); }); };
  const src = list[cur]?.src || src0, caption = list[cur]?.caption ?? caption0;
  const save = async () => {
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], `beeweat_${Date.now()}.jpg`, { type: blob.type || "image/jpeg" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Beeweat" });   // foglio nativo → "Salva immagine"
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = file.name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      setSaved(true); setTimeout(() => setSaved(false), 2500);
    } catch (_) {}
  };
  return (
    <div ref={dlg} onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(8,14,24,.94)", display: "flex", flexDirection: "column" }}>
      <div style={{ height: "calc(10px + var(--bw-sat, env(safe-area-inset-top, 0px)))", flexShrink: 0 }} />
      <div ref={reelRef} onScroll={onReelScroll} className="scr bw-reel" style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        {list.map((it, i) => (
          <div key={it.id || i} style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 8px", contain: "strict" }}>
            {Math.abs(i - cur) <= 1 && (
              <div onClick={e => e.stopPropagation()} style={{ position: "relative", display: "inline-block", lineHeight: 0 }}>
                {it.video && i === cur
                  ? <video src={it.video} poster={it.src} muted loop playsInline autoPlay preload="auto" disablePictureInPicture style={fit} />   // 14.80: il cielo in movimento si rivede qui
                  : <img src={it.src} alt="" decoding="async" style={fit} />}
                {/* 15.10: il tasto di chiusura sta sulla foto, in alto a destra */}
                <button onClick={onClose} aria-label="Chiudi la foto" title="Chiudi" style={{ position: "absolute", top: 8, right: 8, background: "rgba(8,14,24,.62)", border: "1px solid rgba(255,255,255,.35)", width: 44, height: 44, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}><NavIcon name="close" size={20} color="#fff" sw={2.4} /></button>
              </div>)}
          </div>
        ))}
      </div>
      <div onClick={e => e.stopPropagation()} style={{ padding: "14px 16px calc(18px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))" }}>
        {list.length > 1 && <div style={{ color: TXT2, fontSize: 12, fontWeight: 700, textAlign: "center", marginBottom: 6 }}>{cur + 1} / {list.length}</div>}
        {caption && <div data-notr="1" style={{ color: "#C9D8E8", fontSize: 13.5, textAlign: "center", marginBottom: 12 }}>{caption}</div>}
        <button onClick={save} style={{ width: "100%", padding: 14, borderRadius: 14, border: "none", background: saved ? "#3BA776" : NIGHT3, color: saved ? "#fff" : TXT, fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{saved ? "✓ Fatto" : "Condividi"}</button>
      </div>
    </div>
  );
}

function HiveReading({ post, modelCond }) {   // 14.28
  const r = ratePost(post, modelCond); if (!r) return null;
  const col = r.reliability === "alta" ? "#2E9E63" : r.reliability === "media" ? "#B8860B" : TXT2;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 12, color: TXT2 }} title={`Foto: ${r.photo ? r.photo.cls : "—"} · Testo: ${r.text ? r.text.cls : "—"} · Scelta: ${r.choice ? r.choice.cls : "—"}${modelCond ? ` · Modello: ${modelCond}` : ""}`}>
      <NavIcon name="bee" size={14} color={HONEY2} sw={1.8} />
      <span><b style={{ color: TXT }}>{r.cls}</b> · {Math.round(r.agree * 100)}% <span style={{ color: col, fontWeight: 600 }}>{r.reliability}</span></span>
      <span style={{ display: "inline-flex", gap: 4 }}>
        {r.marks.map(m => <span key={m.k} style={{ padding: "1px 6px", borderRadius: 8, background: !m.has ? LINE + "66" : m.ok ? "#2E9E6318" : "#E8700A18", color: !m.has ? TXT2 : m.ok ? "#2E9E63" : "#E8700A", fontWeight: 600 }}>{m.k} {!m.has ? "–" : m.ok ? "✓" : "✗"}</span>)}
        {r.modelOk != null && <span style={{ padding: "1px 6px", borderRadius: 8, background: r.modelOk ? "#2E9E6318" : "#E8700A18", color: r.modelOk ? "#2E9E63" : "#E8700A", fontWeight: 600 }}>modello {r.modelOk ? "✓" : "✗"}</span>}
      </span>
    </div>
  );
}
// 14.45: la card da condividere — foto 4:5, fascia scura in basso con autore, condizione, commento e beeweat.com
async function shareCard(post, line) {
  const im = await new Promise((res, rej) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = rej; i.src = post.img; });
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
  x.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
  const g = x.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, "rgba(5,10,30,0)"); g.addColorStop(1, "rgba(5,10,30,.92)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#fff"; x.textBaseline = "alphabetic";
  const wrap = (t, maxW, font, lh, y, max) => { x.font = font; const words = String(t).split(/\s+/); let l = "", n = 0; for (const w of words) { const tt = l ? l + " " + w : w; if (x.measureText(tt).width > maxW && l) { x.fillText(l, 60, y); y += lh; l = w; if (++n >= max - 1) { l += "…"; break; } } else l = tt; } if (l) { x.fillText(l, 60, y); y += lh; } return y; };
  let y = H - 290;
  x.font = "600 40px Inter, system-ui, sans-serif"; x.fillText(line, 60, y); y += 62;
  if (post.caption) { x.fillStyle = "rgba(255,255,255,.92)"; y = wrap(post.caption, W - 120, "500 44px Inter, system-ui, sans-serif", 56, y, 3); }
  // esagono miele + beeweat.com
  const hx = 60 + 26, hy = H - 72; x.fillStyle = HONEY; x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 90); x[i ? "lineTo" : "moveTo"](hx + 26 * Math.cos(a), hy + 26 * Math.sin(a)); } x.closePath(); x.fill();
  x.fillStyle = INK; x.font = "700 22px Inter, system-ui, sans-serif"; x.textAlign = "center"; x.fillText("bw", hx, hy + 8); x.textAlign = "left";
  x.fillStyle = HONEY2; x.font = "700 34px Inter, system-ui, sans-serif"; x.fillText("beeweat.com", 60 + 68, hy + 12);
  const blob = await new Promise(res => c.toBlob(res, "image/jpeg", .9)); if (!blob) throw new Error("card");
  return new File([blob], "beeweat-cielo.jpg", { type: "image/jpeg" });
}
// 14.89: i video del feed si scaricano per intero in memoria e solo allora partono: niente scatti mentre la rete rincorre la riproduzione.
// Piccola dispensa degli ultimi 8 (un video pesa 2–3 MB); il cielo vicino a quello a schermo si prepara in anticipo.
const _vidCache = new Map();   // url → { p: Promise<objectURL|null>, u: objectURL|null }
const videoBlobUrl = url => {
  if (!url) return Promise.resolve(null);
  if (/^(blob:|data:)/.test(url)) return Promise.resolve(url);
  let e = _vidCache.get(url);
  if (e) { _vidCache.delete(url); _vidCache.set(url, e); return e.p; }
  e = { u: null, p: null };
  e.p = fetch(url).then(r => { if (!r.ok) throw new Error("http " + r.status); return r.blob(); })
    .then(b => { e.u = URL.createObjectURL(b); return e.u; })
    .catch(() => { _vidCache.delete(url); return null; });
  _vidCache.set(url, e);
  while (_vidCache.size > 8) { const k = _vidCache.keys().next().value; const o = _vidCache.get(k); _vidCache.delete(k); if (o && o.u) { const u = o.u; setTimeout(() => { try { URL.revokeObjectURL(u); } catch (_) {} }, 30000); } }
  return e.p;
};
function useVideoBlob(url, want) {
  const [src, setSrc] = useState(() => { const e = url && _vidCache.get(url); return (e && e.u) || null; });
  useEffect(() => {
    if (!url || !want) return;
    let alive = true;
    videoBlobUrl(url).then(u => { if (alive) setSrc(u || url); });   // se lo scarico non riesce, si torna al collegamento diretto
    return () => { alive = false; };
  }, [url, want]);
  return src;
}
// 14.44: la scheda si ridisegna solo se cambiano i dati che mostra (i callback arrivano stabili da FeedScreen)
const POST_KEYS = ["id", "img", "thumb", "video", "user", "ava", "uid", "city", "time", "ts", "cond", "temp", "stars", "starred", "comments", "views", "caption", "aiClass", "aiScore", "awarded", "awardMsg", "pending", "checking", "sending", "mine", "dist", "precision", "stars_rank"];
const postEq = (a, b) => a === b || (!!a && !!b && POST_KEYS.every(k => a[k] === b[k]));
const PostCard = React.memo(PostCardInner, (p, n) => postEq(p.post, n.post) && p.isFollowing === n.isFollowing && p.reported === n.reported && p.canDelete === n.canDelete && p.focused === n.focused && p.modelCond === n.modelCond && p.raggioOpen === n.raggioOpen && p.km === n.km && p.active === n.active && p.near === n.near);
function PostCardInner({ post, onStar, onChat, onOpenUser, isFollowing, onFollow, onReport, reported, onView, onOpenPhoto, canDelete, onDelete, onEdit, focused, modelCond, onOpenRaggio, raggioOpen, km, active, near, onRetry }) {
  // 14.39: un cielo per schermata (tavola del 15 ottobre) — colonna delle azioni a destra, didascalia in basso a sinistra
  const [anim, setAnim] = useState(false);
  const cardRef = useRef(null);
  useEffect(() => {
    if (!onView || !cardRef.current || typeof IntersectionObserver === "undefined") return;
    let t = null;   // 14.44: l'occhio si registra quando la scheda è ferma da mezzo secondo, non durante lo scorrimento
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!t) t = setTimeout(() => { onView(post.id); io.disconnect(); }, 500); } else if (t) { clearTimeout(t); t = null; } }), { threshold: 0.6 });
    io.observe(cardRef.current);
    return () => { io.disconnect(); if (t) clearTimeout(t); };
  }, []);
  const like = e => { e.stopPropagation(); if (post.mine) return; setAnim(true); setTimeout(() => setAnim(false), 360); onStar(post.id); };
  const condLabel = skyLabel(post.cond);
  const r = ratePost(post, modelCond);
  const canShare = typeof navigator !== "undefined" && !!navigator.share;
  const share = async e => {   // 14.45: una card (foto, autore, condizione, commento, beeweat.com) + testo con il link
    e.stopPropagation();
    const line = `${post.user} · ${post.city || "qui"} · ${condLabel}${post.temp != null && Number.isFinite(post.temp) ? ` ${Math.round(post.temp)}°` : ""}`;
    const text = `${line}${post.caption ? `\n«${post.caption}»` : ""}\nIl cielo di adesso, visto dalle api di Beeweat → https://beeweat.com`;
    try {
      const file = await shareCard(post, line).catch(() => null);
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Beeweat", text }); return; }
      await navigator.share({ title: "Beeweat", text, url: "https://beeweat.com" });
    } catch (_) {}
  };
  const glass = { width: 46, height: 46, borderRadius: "50%", background: "rgba(0,0,0,.45)", border: "1px solid rgba(255,255,255,.3)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0 };
  const Rail = ({ label, sub, children, onClick, title, aria, pressed, style }) => (
    <button onClick={onClick} title={title} aria-label={aria || title} aria-pressed={pressed} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "none", border: "none", padding: 0, minWidth: 46, minHeight: 46, cursor: onClick ? "pointer" : "default", color: "#fff", fontSize: 12, fontWeight: 700, fontFamily: "'Inter',sans-serif", textShadow: "0 1px 6px rgba(0,0,0,.5)" }}>
      <span style={{ ...glass, ...(style || {}) }}>{children}</span>{label != null && <span>{label}</span>}{sub && <span style={{ fontSize: 12, color: HONEY2, marginTop: -2 }}>{sub}</span>}
    </button>
  );
  const chip = { display: "inline-flex", alignItems: "center", gap: 5, height: 26, padding: "0 9px", borderRadius: 999, background: "rgba(0,0,0,.55)", border: "1px solid rgba(255,255,255,.22)", color: "#fff", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" };   // 14.44: niente sfocatura (costa sullo scorrimento)
  // 14.80: cielo in movimento — il video (5 s, muto, a ciclo) parte da solo solo quando la scheda è a schermo; altrove resta la foto
  const vidRef = useRef(null);
  const vidSrc = useVideoBlob(post.video, active || near);   // 14.89: pronto in memoria prima di partire
  useEffect(() => {
    const v = vidRef.current; if (!v) return;
    if (active && !document.hidden) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    else { try { v.pause(); } catch (_) {} }
  }, [active, post.video, vidSrc]);
  useEffect(() => {   // in secondo piano il video si ferma (batteria e dati)
    if (!post.video) return;
    const onVis = () => { const v = vidRef.current; if (!v) return; if (document.hidden) { try { v.pause(); } catch (_) {} } else if (active) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [active, post.video]);
  return (
    <div ref={cardRef} id={"post-" + post.id} style={{ position: "relative", height: "100%", minHeight: "100%", width: "100%", overflow: "hidden", background: NIGHT3, contain: "layout paint", boxShadow: focused ? `inset 0 0 0 3px ${HONEY}` : "none", transition: "box-shadow .3s" }}>
      <img src={post.img} alt="" decoding="async" loading={active ? "eager" : "lazy"} fetchPriority={active ? "high" : "low"} onClick={() => onOpenPhoto && onOpenPhoto(post)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block", cursor: onOpenPhoto ? "zoom-in" : "default" }} />
      {post.video && active && vidSrc && <video ref={vidRef} src={vidSrc} poster={post.img} muted loop playsInline autoPlay preload="auto" disablePictureInPicture onClick={() => onOpenPhoto && onOpenPhoto(post)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block", background: "transparent", cursor: onOpenPhoto ? "zoom-in" : "default" }} />}      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(to bottom, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 50%, rgba(5,10,30,.92) 100%)" }} />
      {/* in alto: premio, stato, temperatura */}
      <div style={{ position: "absolute", top: "calc(172px + var(--bw-sat, env(safe-area-inset-top, 0px)))", left: 14, right: 90, display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>{/* 14.41: sotto meteo e pillole */}
        {post.awarded && <span style={{ ...chip, background: HONEY, color: INK, height: 28 }}><NavIcon name="trophy" size={13} color={INK} sw={2.2} />Foto premiata{post.awardMsg ? ` · «${post.awardMsg}»` : ""}</span>}
        {reported && <span style={chip}><NavIcon name="flag" size={12} color="#fff" sw={2.2} />In revisione</span>}
        {post.pending && <span onClick={() => onRetry && onRetry()} style={{ ...chip, background: HONEY, color: INK, pointerEvents: "auto", cursor: "pointer" }}><NavIcon name={post.checking ? "search" : "bag"} size={12} color={INK} sw={2.2} />{post.checking ? "controllo" : "in attesa · tocca per riprovare"}</span>}
        {post.sending && <span style={{ ...chip, background: HONEY, color: INK }}>invio…</span>}
      </div>

      {/* COLONNA DELLE AZIONI */}
      <div style={{ position: "absolute", right: 10, bottom: "calc(96px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>{/* 14.40: sopra la barra */}
        <button onClick={() => onOpenUser && !post.mine && onOpenUser(post)} aria-label={post.mine ? "Il tuo cielo" : `Profilo di ${post.user}`} style={{ position: "relative", width: 52, height: 52, borderRadius: "50%", padding: 2.5, background: `linear-gradient(135deg, ${HONEY}, #FF7A59)`, border: "none", cursor: onOpenUser && !post.mine ? "pointer" : "default", marginBottom: 6 }}>
          <span style={{ display: "block", width: "100%", height: "100%", borderRadius: "50%", border: `2.5px solid ${NIGHT}`, overflow: "hidden", background: NIGHT3 }}><UserAvatar src={post.ava} size={42} ring={false} /></span>
          {onFollow && !post.mine && <span onClick={e => { e.stopPropagation(); onFollow({ uid: post.uid, name: post.user }); }} role="button" aria-label={isFollowing ? "Smetti di seguire" : "Segui"} title={isFollowing ? "Seguito" : "Segui"} style={{ position: "absolute", left: "50%", bottom: -12, transform: "translateX(-50%)", width: 28, height: 28, borderRadius: "50%", background: isFollowing ? "#4ADE80" : HONEY, border: `2px solid ${NIGHT}`, display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name={isFollowing ? "check" : "plus"} size={14} color={INK} sw={3} /></span>}
        </button>
        <Rail onClick={post.mine ? undefined : like} title={post.mine ? "Le stelle ricevute" : post.starred ? "Togli la stella" : "Metti una stella"} pressed={post.mine ? undefined : !!post.starred} label={post.stars} style={post.mine ? {} : { background: post.starred ? HONEY : "rgba(0,0,0,.35)", border: post.starred ? "none" : "1px solid rgba(255,255,255,.3)", boxShadow: post.starred ? `0 8px 22px ${HONEY}66` : "none" }}>
          <span className={anim ? "star-pop" : ""} style={{ display: "flex" }}><NavIcon name="starSolid" size={22} color={post.starred ? INK : "#fff"} /></span>
        </Rail>
        {/* 15.06: chat del cielo → numeretto rosso in alto a destra del cerchietto, come sulla campanella */}
        <Rail onClick={onChat ? e => { e.stopPropagation(); onChat(post); } : undefined} title="Apri la chat del cielo" aria={post.comments > 0 ? `Apri la chat del cielo: ${post.comments} messaggi` : "Apri la chat del cielo: nessun messaggio"} style={{ position: "relative", ...(post.comments > 0 ? { background: HONEY, border: "none", boxShadow: `0 8px 22px ${HONEY}66` } : {}) }}>
          <NavIcon name="commentFill" size={20} color={post.comments > 0 ? INK : "#fff"} />
          {post.comments > 0 && <span style={{ position: "absolute", top: -5, right: -5, minWidth: 20, height: 20, padding: "0 5px", boxSizing: "border-box", borderRadius: 10, background: "#E5484D", color: "#fff", border: `2px solid ${NIGHT}`, fontSize: 12, fontWeight: 700, lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center", textShadow: "none", fontFamily: "'Inter',sans-serif" }}>{post.comments > 99 ? "99+" : post.comments}</span>}
        </Rail>
        {!post.mine && post.dist != null && Number.isFinite(post.dist) && post.dist > 0 && <Rail title={`A ${post.dist} km da te`} label={`${post.dist} km`}><NavIcon name="pinFill" size={20} color="#fff" /></Rail>}
        {canShare && <Rail onClick={share} title="Condividi"><NavIcon name="share" size={20} color="#fff" sw={2} /></Rail>}
        {onReport && !post.mine && <Rail onClick={e => { e.stopPropagation(); onReport(post); }} title="Segnala" aria={reported ? "Segnalato, in revisione" : "Segnala questo cielo"} style={{ width: 44, height: 44 }}><NavIcon name="flag" size={17} color={reported ? "#FF9A9A" : "#fff"} sw={2} /></Rail>}
        {onEdit && canDelete && <Rail onClick={e => { e.stopPropagation(); onEdit(post); }} title="Modifica post" aria="Modifica questo cielo" style={{ width: 44, height: 44 }}><NavIcon name="edit" size={17} color="#fff" sw={2} /></Rail>}
        {onOpenRaggio && <Rail onClick={e => { e.stopPropagation(); onOpenRaggio(); }} title="Raggio e filtri" aria={`Raggio ${km} km: apri le opzioni`} pressed={!!raggioOpen} label="Radar" sub={`${km} km`} style={{ background: raggioOpen ? HONEY : "rgba(36,87,214,.55)", border: raggioOpen ? "none" : "1px solid rgba(143,193,236,.5)" }}><NavIcon name="radar" size={22} color={raggioOpen ? INK : "#fff"} sw={2} /></Rail>}
      </div>
      {/* DIDASCALIA */}
      <div style={{ position: "absolute", left: 14, right: 66, bottom: "calc(96px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", color: "#fff", textShadow: "0 1px 6px rgba(0,0,0,.5)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span onClick={() => onOpenUser && !post.mine && onOpenUser(post)} style={{ fontWeight: 700, fontSize: 16, cursor: onOpenUser && !post.mine ? "pointer" : "default" }}><span data-notr="1">{post.user}</span></span>
          {post.stars_rank > 0 && <span style={{ fontSize: 12, fontWeight: 600, color: HONEY2, background: "rgba(245,184,46,.16)", padding: "2px 7px", borderRadius: 999 }}>{beeRank(post.stars_rank * STAR_STEP)}</span>}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,.8)" }}><NavIcon name="starFill" size={12} />{post.stars}<span style={{ margin: "0 2px" }}>·</span><NavIcon name="eye" size={13} color="rgba(255,255,255,.8)" sw={2} />{post.views}</span>{/* 14.42: accanto al nome */}
        </div>
        <div style={{ fontSize: 12, fontWeight: 500, color: "rgba(255,255,255,.78)", marginTop: 2, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}><span data-notr="1">{post.city}</span>{post.precision === "city" ? " ≈" : ""}{post.time ? ` · ${post.time}` : ""}<span>·</span><NavIcon name={skyIcon(post.cond)} size={12} color="#fff" sw={2.2} />{condLabel}{post.temp != null && Number.isFinite(post.temp) ? ` ${Math.round(post.temp)}°` : ""}{post.video && <span title="Video di 5 secondi" aria-label="Cielo in video" style={{ display: "inline-flex", alignItems: "center", gap: 3, marginLeft: 2, color: HONEY2 }}><NavIcon name="motion" size={13} color={HONEY2} sw={2.2} />5″</span>}{post.aiClass && <span title={r ? `Verificato dagli occhi dell'alveare · ${skyLabel(r.cls)} · ${Math.round(r.agree * 100)}% ${r.reliability}` : "Verificato dagli occhi dell'alveare"} aria-label="Cielo verificato" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, borderRadius: "50%", background: HONEY, marginLeft: 2 }}><NavIcon name="check" size={10} color={INK} sw={3} /></span>}</div>{/* 14.44: una spunta al posto delle due etichette */}
        {post.caption && <div data-notr="1" style={{ marginTop: 8, fontSize: 14.5, lineHeight: 1.35, fontWeight: 500, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere", wordBreak: "break-word" }}><span data-notr="1">{post.caption}</span></div>}
      </div>
    </div>
  );
}

// 14.18: errore per persone — titolo breve, una via d'uscita, dettaglio tecnico solo se lo chiedi (copiato negli appunti)
function failAlert(title, err, hint) {
  const detail = (err && (err.message || (typeof err === "string" ? err : JSON.stringify(err)))) || "";
  try { console.warn(title, err); } catch (_) {}
  reportProblem("avviso", title, detail);   // 15.16: gli amministratori lo vedono in Area riservata → Sistema
  const msg = `${title}.\n${hint || "Riprova tra poco."}`;
  if (!detail || !navigator.clipboard?.writeText) { alert(msg); return; }
  if (confirm(msg + "\n\nCopiare i dettagli tecnici per l'assistenza?")) navigator.clipboard.writeText(`Beeweat ${APP_VERSION} — ${title}\n${detail}`).catch(() => {});
}
// 14.28: LETTURA DELL'ALVEARE — tre letture per ogni cielo, poi la media
//   foto (occhi AI allo scatto, incrociata col modello) · descrizione (parole) · scelta del tipo di cielo
const SKY_KEYS = [
  ["⛈️ Temporale", /\b(temporal|tuon|fulmin|lamp[io]|saett|grandin|nubifrag|bomba d'acqua)/i],
  ["🌧️ Pioggia", /\b(piov|piogg|acquazzon|scrosc|rovesc|diluvi|bagnat|goccio|pioviggin|ombrell)/i],
  ["❄️ Neve", /\b(nev[ea]|nevic|fiocch|ghiacci|gelat)/i],
  ["🌫️ Nebbia", /\b(nebbi|fosch|brum|caligin|nuvole basse)/i],
  ["🌈 Arcobaleno", /\b(arcobalen)/i],
  ["🌬️ Ventoso", /\b(vent[oi]|raffic|libecci|maestral|sciroc|tramontan|grecal|ponent|levant|burrasc|mare mosso|mareggiat)/i],
  ["☀️ Sereno", /\b(seren|sole|soleggiat|limpid|azzurr|ters[ao]|cielo pulit|bel tempo|splend|cald[oa] e sole)/i],
  ["☁️ Molto nuvoloso", /\b(copert|grigi|plumbe|nuvolon|molto nuvol|tutto nuvol|cielo chius|cappa|strat)/i],
  ["⛅ Poco nuvoloso", /\b(nuvol|nube|nubi|velat|cumul|cirr|qualche nuv)/i],
];
const skyEmoji = c => (c || "").split(" ")[0];
// 14.36: icona a tratto per ogni condizione (l'emoji resta nei dati, non nell'interfaccia)
const SKY_ICON = { "☀️": "sun", "⛅": "cloud", "☁️": "cloud", "🌧️": "rain", "⛈️": "storm", "❄️": "snow", "🌫️": "fog", "🌬️": "wind", "🌈": "sunset", "🌦️": "rain", "🌨️": "snow" };
const skyIcon = c => SKY_ICON[skyEmoji(c)] || "cloud";
const skyLabel = c => (c || "").replace(/^[^ ]+ /, "");
// 14.38: icona a tratto per la categoria di un evento (dall'emoji salvata nel dato)
const EV_ICON = { "⛈️": "storm", "⛈": "storm", "🌧️": "rain", "🌧": "rain", "🌊": "waves", "💨": "wind", "🌬️": "wind", "🌬": "wind", "❄️": "snow", "🌫️": "fog", "⚠️": "warn", "🔥": "warn", "🚨": "warn", "🎉": "party", "🪩": "disco", "🎀": "ribbon", "🎶": "music", "🎵": "music", "🍸": "cocktail", "🍷": "cocktail", "🎭": "theater", "🎪": "tent", "🏟️": "ball", "🏟": "ball", "⚽": "ball", "🏃": "ball", "🍽️": "food", "🍽": "food", "📍": "pin" };
const evIcon = e => EV_ICON[(e?.type || (e?.cat || "").split(" ")[0] || "").trim()] || ((e?.kind || "meteo") === "social" ? "calendar" : "warn");
const readCaption = text => {
  const t = (text || "").trim(); if (!t) return null;
  for (const [cls, rx] of SKY_KEYS) if (rx.test(t)) return { cls, conf: 0.6 };
  return null;
};
// valutazione di un cielo: { cls, agree (0..1), reliability, photo, text, choice, modelOk }
const ratePost = (p, modelCond) => {
  const photo = p.aiClass && CONDITIONS.includes(p.aiClass) ? { cls: p.aiClass, conf: Math.max(0.3, Math.min(1, p.aiScore || 0.6)) } : null;
  const text = readCaption(p.caption);
  const choice = p.cond ? { cls: p.cond, conf: 0.6 } : null;
  const votes = {}; let total = 0;
  const add = (r, w) => { if (!r) return; const wt = w * r.conf; votes[r.cls] = (votes[r.cls] || 0) + wt; total += wt; };
  add(photo, 0.45); add(text, 0.35); add(choice, 0.2);   // due letture umane concordi battono una foto incerta
  if (!total) return null;
  const [cls, best] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  const agree = best / total;                                          // la "media": quanto le letture concordano sulla vincente
  const n = [photo, text, choice].filter(Boolean).length;
  const reliability = n >= 3 && agree >= 0.75 ? "alta" : n >= 2 && agree >= 0.55 ? "media" : "bassa";
  const modelOk = modelCond ? skyEmoji(modelCond) === skyEmoji(cls) : null;   // incrocio col modello matematico
  return { cls, agree, reliability, n, photo, text, choice, modelOk,
    marks: [["foto", photo], ["testo", text], ["scelta", choice]].map(([k, r]) => ({ k, has: !!r, ok: !!r && r.cls === cls })) };
};

// ─── FEED ─────────────────────────────────────────────────────────────────────
// 14.35: la riga delle api che hanno scattato nel raggio (una per ape, il cielo più recente)
function NearBees({ posts, onOpenUser, onShoot, onOpenPost }) {
  const seen = new Set(); const bees = [];
  for (const p of posts) { if (p.mine || seen.has(p.user)) continue; seen.add(p.user); bees.push(p); if (bees.length >= 12) break; }
  const Ring = ({ p }) => (
    <button onClick={() => (onOpenPost ? onOpenPost(p) : onOpenUser && onOpenUser(p))} aria-label={`Cielo di ${p.user}`} style={{ flex: "0 0 auto", width: 64, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
      <span style={{ position: "relative", width: 58, height: 58, borderRadius: "50%", padding: 3, background: `linear-gradient(135deg, ${HONEY}, #FF7A59)` }}>
        <span style={{ display: "block", width: "100%", height: "100%", borderRadius: "50%", border: `3px solid ${NIGHT}`, overflow: "hidden", background: NIGHT3 }}>
          {p.img ? <img src={p.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <UserAvatar src={p.ava} size={46} ring={false} />}
        </span>
        {p.temp != null && Number.isFinite(p.temp) && <span style={{ position: "absolute", right: -4, bottom: -2, background: NIGHT, border: `1.5px solid ${LINE}`, color: TXT, fontSize: 12, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{Math.round(p.temp)}°</span>}
      </span>
      <span style={{ fontSize: 12, fontWeight: 600, color: TXT2, maxWidth: 64, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(p.user || "").split(" ")[0]}</span>
    </button>
  );
  return (
    <div style={{ display: "flex", gap: 10, overflowX: "auto", margin: "0 -14px 12px", padding: "2px 14px", scrollbarWidth: "none" }}>
      {onShoot && <button onClick={onShoot} aria-label="Scatta il tuo cielo" style={{ flex: "0 0 auto", width: 64, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
        <span style={{ width: 58, height: 58, borderRadius: "50%", background: MIST, border: `1.5px dashed ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="plus" size={22} color={HONEY2} sw={2.2} /></span>
        <span style={{ fontSize: 12, fontWeight: 600, color: TXT2 }}>Il tuo cielo</span>
      </button>}
      {bees.map(p => <Ring key={p.id} p={p} />)}
      {bees.length === 0 && <div style={{ alignSelf: "center", fontSize: 12, color: TXT2, paddingLeft: 4 }}>Nessun'ape ha ancora scattato qui: tocca a te.</div>}
    </div>
  );
}
// 14.35: la striscia radar mini — pioggia nelle prossime 6 ore, tocco → BeeCast
function RainStrip({ rain6, onOpen }) {
  if (!rain6 || !rain6.length) return null;
  const first = rain6.findIndex(r => (r.mm || 0) >= 0.2 || (r.pop != null && r.pop >= 60));
  const msg = first < 0 ? "Niente pioggia in vista" : first === 0 ? "Pioggia adesso" : first === 1 ? "Pioggia tra ~1 h" : `Pioggia tra ~${first} h`;
  const col = mm => mm >= 4 ? "linear-gradient(to top,#7B4DFF,#C9A7FF)" : mm >= 1 ? "linear-gradient(to top,#2E7CF6,#8FD0FF)" : mm >= 0.2 ? "linear-gradient(to top,#2E7CF6aa,#8FD0FFaa)" : "rgba(255,255,255,.14)";
  return (
    <button onClick={onOpen} aria-label={`Prossime 6 ore: ${msg}. Apri BeeCast`} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, background: MIST, border: `1px solid ${LINE}`, borderRadius: 14, padding: "8px 10px 8px 12px", marginBottom: 12, cursor: "pointer", textAlign: "left" }}>
      <span style={{ flex: "0 0 auto" }}><span style={{ display: "block", fontSize: 12, fontWeight: 700, color: TXT2 }}>Prossime 6 h</span><span style={{ display: "block", fontSize: 12, fontWeight: 700, color: TXT, whiteSpace: "nowrap" }}>{msg}</span></span>
      <span style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 3, height: 18 }}>
        {rain6.map((r, i) => { const h = Math.max(4, Math.min(18, 4 + (r.mm || 0) * 3.5)); return <span key={i} title={`${r.h} · ${(r.mm || 0).toFixed(1)} mm${r.pop != null ? ` · ${r.pop}%` : ""}`} style={{ flex: 1, height: h, borderRadius: 2, background: col(r.mm || 0) }} />; })}
      </span>
      <NavIcon name="chevron" size={16} color={HONEY2} sw={2.2} />
    </button>
  );
}
function FeedSkeleton() {   // 14.39: una pagina "in arrivo"
  return <div aria-live="polite" aria-busy="true" role="status" style={{ height: "100%", position: "relative" }}>
    <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Lettura del cielo in corso</span>
    <div className="bw-skel" style={{ position: "absolute", inset: 0 }} />
    <div style={{ position: "absolute", left: 14, bottom: 30, right: 90 }}><div className="bw-skel" style={{ height: 16, width: "40%", borderRadius: 8, background: "rgba(255,255,255,.12)" }} /><div className="bw-skel" style={{ height: 12, width: "70%", borderRadius: 6, marginTop: 10, background: "rgba(255,255,255,.1)" }} /></div>
  </div>;
}
function FeedScreen({ onRetry, posts, km, setKm, onStar, onChat, onOpenUser, following, onFollow, onReport, reported, onView, onOpenPhoto, isAdmin, onDelete, onEdit, loading, worldOn, onToggleWorld, worldCount, focusId, onWiden, onShoot, modelCond, rain6, onOpenCast, onOpenRadar, followedOn, onToggleFollowed, onlineCount, placeName, placeExact, onOpenPlaceChat, wx, homeKey }) {   // 14.40: wx per il meteo del posto · 14.42: placeExact = nome trovato sul punto GPS
  const [slow, setSlow] = useState(false);
  useEffect(() => { if (!loading) { setSlow(false); return; } const t = setTimeout(() => setSlow(true), 150); return () => clearTimeout(t); }, [loading]);
  const [rg, setRg] = useState(false);
  const visible = useMemo(() => (worldOn || followedOn ? posts : posts.filter(p => p.dist <= km || p.id === focusId || p.awarded)).filter(p => !followedOn || p.mine || p.followed || isFol(following, p)), [posts, worldOn, km, focusId, followedOn, following]);   // 14.48: Seguiti senza raggio   // faro e premiata entrano anche fuori raggio
  // 14.44: i callback passano da un ref, così le schede restano memoizzate e ricevono sempre la funzione più recente
  const H = useRef({}); H.current = { onStar, onChat, onOpenUser, onFollow, onReport, onView, onOpenPhoto, onDelete, onEdit, onRetry };
  const S = useMemo(() => Object.fromEntries(Object.keys(H.current).map(k => [k, (...a) => H.current[k] && H.current[k](...a)])), []);
  const toggleRg = useCallback(() => setRg(v => !v), []);
  const reelRef = useRef(null); const rafRef = useRef(0);
  const [cur, setCur] = useState(0);   // indice della scheda a schermo: si montano solo questa e le due vicine
  const onReelScroll = () => { if (rafRef.current) return; rafRef.current = requestAnimationFrame(() => { rafRef.current = 0; const el = reelRef.current; if (!el || !el.clientHeight) return; const i = Math.round(el.scrollTop / el.clientHeight); setCur(c => c === i ? c : i); }); };
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);
  useEffect(() => { if (!homeKey) return; const el = reelRef.current; if (el) el.scrollTo({ top: 0, behavior: "instant" }); setCur(0); setRg(false); }, [homeKey]);   // 14.56
  useEffect(() => {   // 14.45: le foto dei quattro cieli successivi (e dei due precedenti) entrano in cache prima che servano
    const urls = []; for (let d = 1; d <= 4; d++) { const a = visible[cur + d], b = d <= 2 ? visible[cur - d] : null; if (a?.img) urls.push(a.img); if (b?.img) urls.push(b.img); }
    const imgs = urls.map(u => { const im = new Image(); im.decoding = "async"; im.src = u; return im; });
    return () => imgs.forEach(im => { im.src = ""; });
  }, [cur, visible]);
  const menu = rg && <RaggioMenu anchor="rail" km={km} setKm={setKm} count={visible.length} worldOn={worldOn} onToggleWorld={onToggleWorld} followedOn={followedOn} onToggleFollowed={onToggleFollowed} rain6={rain6} onOpenCast={onOpenCast} placeChat={placeName} onOpenPlaceChat={onOpenPlaceChat} onOpenRadar={onOpenRadar} onClose={() => setRg(false)} />;
  const pill = { display: "inline-flex", alignItems: "center", gap: 5, height: 28, padding: "0 10px", borderRadius: 999, background: "rgba(0,0,0,.55)", border: "1px solid rgba(255,255,255,.22)", color: "#fff", fontSize: 12, fontWeight: 700 };
  // 14.63: il meteo in alto è quello del post a schermo (temperatura e condizione misurate allo scatto); il modello del tuo punto resta per max/min e vento
  const curPost = visible[cur] || visible[0] || null;
  const curTemp = curPost && curPost.temp != null && Number.isFinite(curPost.temp) ? `${Math.round(curPost.temp)}°` : null;
  const pills = (   /* 14.41: meteo del posto e pillole, tutto a sinistra */
    <div style={{ position: "absolute", top: "calc(64px + var(--bw-sat, env(safe-area-inset-top, 0px)))", left: 14, right: 90, zIndex: 5, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,.45)", pointerEvents: "none" }}>
      {(wx || curTemp) && (<>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>{/* 14.42: condizione e vento accanto alla temperatura */}
          <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 44, fontWeight: 300, letterSpacing: "-2px", lineHeight: 1 }}>{curTemp || (wx ? wx.temp : "—")}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13, fontWeight: 700 }}><NavIcon name={skyIcon(curPost?.cond || wx?.condition)} size={14} color="#fff" sw={2.2} />{skyLabel(curPost?.cond || wx?.condition)}</div>
            {wx && wx.windKmh != null && <div style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,.85)" }}><NavIcon name="wind" size={13} color="#fff" sw={2.2} />{wx.windKmh} km/h{wx.wind ? ` ${wx.wind}` : ""}</div>}
          </div>
        </div>
        <div style={{ fontSize: 12, fontWeight: 500, color: "rgba(255,255,255,.75)", marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
          {curTemp ? <><NavIcon name="pin" size={11} color="rgba(255,255,255,.75)" sw={2.4} />{curPost.city || "qui"}{curPost.precision === "city" ? " ≈" : ""}<span>·</span>allo scatto{curPost.time && curPost.time !== "adesso" ? ` · ${curPost.time}` : ""}</> : <>max {wx?.hi} · min {wx?.lo}{placeName ? <><span>·</span><NavIcon name="pin" size={11} color="rgba(255,255,255,.75)" sw={2.4} />{placeName}{placeExact ? "" : " ≈"}</> : null}</>}
        </div>
      </>)}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: wx ? 8 : 0, textShadow: "none" }}>
        <span style={pill}>{/* 14.44: una pillola sola */}{onlineCount != null && <><span style={{ width: 7, height: 7, borderRadius: "50%", background: "#4ADE80", boxShadow: "0 0 0 3px rgba(74,222,128,.25)" }} />{onlineCount} api<span style={{ opacity: .6, margin: "0 2px" }}>·</span></>}<NavIcon name="pin" size={11} color="#fff" sw={2.4} />{worldOn ? "tutto il mondo" : `entro ${km} km`}</span>
      </div>
    </div>
  );
  if (visible.length === 0) {
    return (
      <div style={{ flex: 1, position: "relative", background: BODY, overflow: "hidden" }}>
        {pills}
        {loading ? (slow ? <FeedSkeleton /> : null) : (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <div style={{ width: "100%", background: CARD, border: `1px solid ${LINE}`, borderRadius: 24, textAlign: "center", padding: "32px 20px 26px", color: TXT2 }}>
              <div style={{ marginBottom: 10, display: "flex", justifyContent: "center" }}><NavIcon name="locate" size={44} color={TXT2} sw={1.6} /></div>
              <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 4 }}>{followedOn ? "Nessun cielo dalle api che segui" : worldOn ? "Nessun cielo nel mondo, per ora" : `Nessun cielo entro ${km} km`}</div>
              <div style={{ fontSize: 13.5, lineHeight: 1.45, marginBottom: 16 }}>{followedOn ? "Togli il filtro o segui qualche ape in più." : worldOn ? "Appena un'ape pubblica, compare qui." : "Allarga il raggio per vedere i cieli delle api più lontane, oppure pubblica tu il primo."}</div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                {followedOn && onToggleFollowed && <button onClick={onToggleFollowed} style={{ height: 46, padding: "0 18px", borderRadius: 22, border: "none", background: HBLUE, color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Tutte le api</button>}
                {!followedOn && !worldOn && onWiden && km < 100 && <button onClick={() => onWiden(KM_STEPS.find(v => v > km) || 100)} style={{ height: 46, padding: "0 18px", borderRadius: 22, border: "none", background: HBLUE, color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Allarga a {KM_STEPS.find(v => v > km) || 100} km</button>}
                {onShoot && <button onClick={onShoot} style={{ height: 46, padding: "0 18px", borderRadius: 22, border: "none", background: HONEY, color: INK, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Scatta un cielo</button>}
              </div>
            </div>
          </div>
        )}
        <div style={{ position: "absolute", right: 10, bottom: "calc(96px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", zIndex: 5 }}><RaggioPill km={worldOn ? "∞" : km} open={rg} onClick={() => setRg(v => !v)} dark /></div>
        {menu}
      </div>
    );
  }
  return (
    <div style={{ flex: 1, position: "relative", overflow: "hidden", background: BODY }}>
      {pills}
      <div ref={reelRef} onScroll={onReelScroll} className="scr bw-reel" style={{ position: "absolute", inset: 0, overflowY: "auto" }}>
        {visible.map((p, i) => <div key={p.id} style={{ height: "100%", contain: "strict" }}>{Math.abs(i - cur) <= 2 ? <PostCard post={p} km={km} active={i === cur} near={Math.abs(i - cur) === 1} onRetry={S.onRetry} onOpenRaggio={toggleRg} raggioOpen={rg} onStar={S.onStar} onChat={S.onChat} onOpenUser={S.onOpenUser} isFollowing={isFol(following, p)} onFollow={S.onFollow} onReport={S.onReport} reported={!!reported?.includes(p.id)} onView={S.onView} onOpenPhoto={S.onOpenPhoto} canDelete={!!(p.mine || isAdmin)} onDelete={S.onDelete} onEdit={S.onEdit} focused={p.id === focusId} modelCond={modelCond} /> : null}</div>)}
      </div>
      {menu}
    </div>
  );
}

// ─── BEECAST (previsione collaborativa 12h) ───────────────────────────────────
// 14.94: allerte ufficiali della TUA zona. Il servizio risponde con tutte le regioni che toccano il riquadro (da Capri: Campania,
// ma anche Lazio, Molise, Puglia): se una delle allerte regionali è della tua regione, restano solo quelle; le scadute spariscono.
const _normReg = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\be\b/g, "").replace(/[^a-z]/g, "");   // «Emilia e Romagna» = «Emilia-Romagna»
const reverseRegion = async (lat, lng) => {   // la regione (es. «Campania») dalla zona di ~1 km; in memoria per zona
  const key = "bw_reg_" + (+lat).toFixed(1) + "," + (+lng).toFixed(1);
  try { const c = localStorage.getItem(key); if (c) return c; } catch (_) {}
  try {
    const r = await _fetchT(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${(+lat).toFixed(2)}&longitude=${(+lng).toFixed(2)}&localityLanguage=it`);
    const j = await r.json(); const reg = j?.principalSubdivision || "";
    if (reg) { try { localStorage.setItem(key, reg); } catch (_) {} }
    return reg || null;
  } catch (_) { return null; }
};
const officialAlerts = (solano, region) => {
  const now = Date.now();
  let list = (solano?.alerts || []).filter(a => a && a.title && !(a.expires && new Date(a.expires).getTime() < now));
  const reg = _normReg(region);
  if (reg) {
    const mine = a => { const z = _normReg(a.zone); return !!z && (z === reg || z.includes(reg) || reg.includes(z)); };
    if (list.some(a => a.source === "MeteoAlarm" && mine(a))) list = list.filter(a => a.source !== "MeteoAlarm" || mine(a));
  }
  return list.slice().sort((a, b) => (b.level || 0) - (a.level || 0));
};
// quando vale un'allerta: « · dal 02/01 07:00 fino al 03/01 00:59»; il «dal» c'è solo se deve ancora cominciare
const officialWhen = a => {
  const day = iso => { const d = new Date(iso); return `${d.toLocaleDateString(LOCALE(), { day: "2-digit", month: "2-digit" })} ${d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" })}`; };
  return (new Date(a.onset) > new Date() ? ` · dal ${day(a.onset)}` : "") + (a.expires && !isNaN(new Date(a.expires)) ? ` · fino al ${day(a.expires)}` : "");
};
const officialLine = a => {   // «Allerta gialla · Vento · Campania · fino al 03/01 12:59»
  if (!a) return "";
  const until = officialWhen(a);
  return `${a.title}${a.zone ? " · " + a.zone : (a.text && a.source !== "MeteoAlarm" ? " · " + a.text : "")}${until}`;
};
// 14.25: allerte ufficiali, rischio temporali e modelli a confronto — dati Solano (solanometeo.fr)
function SolanoCard({ solano }) {
  const lvColor = l => l >= 4 ? "#C62828" : l === 3 ? "#E8700A" : "#D9A400";
  const dayLabel = date => { const t = new Date(); const d = new Date(date + "T12:00:00"); const diff = Math.round((d - new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12)) / 86400000); return diff === 0 ? "oggi" : diff === 1 ? "domani" : d.toLocaleDateString(LOCALE(), { weekday: "short" }); };
  const peakLocal = iso => { if (!iso) return ""; const d = new Date(iso + (iso.endsWith("Z") ? "" : "Z")); return isNaN(d) ? "" : d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" }); };
  const CARDST = { background: NIGHT2, borderRadius: 22, border: `1px solid ${LINE}`, boxShadow: "0 6px 20px rgba(0,0,0,.25)", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 };
  if (solano === undefined) return <div style={CARDST}><div className="bw-skel" style={{ height: 16, width: "60%", borderRadius: 8 }} /><div className="bw-skel" style={{ height: 14, width: "85%", borderRadius: 7 }} /></div>;
  const storm = solano.storm?.days || [];
  const today = solano.models?.[0]?.days?.[0]?.date;
  const sea = solano.sea?.days?.[0];
  return (
    <div style={CARDST}>
      {!solano.alerts   // le allerte non sono arrivate: mai scrivere «nessuna allerta»
        ? <div style={{ color: TXT2, fontSize: 13 }}>Allerte ufficiali non disponibili in questo momento. Riprova tra poco.</div>
        : solano.alerts.length === 0
        ? <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, color: TXT }}><span style={{ width: 10, height: 10, borderRadius: 5, background: "#2E9E63", flexShrink: 0 }} /><b>Nessuna allerta ufficiale</b>&nbsp;per questa zona</div>
        : solano.alerts.map((a, i) => (
          <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <span style={{ width: 10, height: 10, borderRadius: 5, background: lvColor(a.level), marginTop: 5, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: TXT }}>{a.title}{a.zone ? <span style={{ fontWeight: 500, color: TXT2 }}> · {a.zone}</span> : null}</div>
              <div style={{ fontSize: 12, color: TXT2, lineHeight: 1.4 }}>{a.source}{officialWhen(a)}{a.sectors ? ` · ${a.sectors.join(", ")}` : ""}{a.text && a.source !== "MeteoAlarm" ? ` — ${a.text}` : ""}</div>
            </div>
          </div>
        ))}
      {storm.length > 0 && (
        <div style={{ borderTop: `1px solid ${LINE}`, paddingTop: 10, display: "flex", gap: 8 }}>
          {storm.map(d => (
            <div key={d.date} style={{ flex: 1, background: BODY, borderRadius: 14, padding: "8px 10px" }}>
              <div style={{ fontSize: 12, color: TXT2, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" }}>Temporali {dayLabel(d.date)}</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}><span style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 22, color: d.score >= 7 ? "#C62828" : d.score >= 4 ? "#E8700A" : TXT }}>{Number(d.score).toFixed(1).replace(".", ",")}</span><span style={{ fontSize: 12, color: TXT2 }}>/10 · {d.category}</span></div>
              <div style={{ fontSize: 12, color: TXT2 }}>{d.organisation ? d.organisation + " · " : ""}picco verso le {peakLocal(d.peakUtc)}{d.confidence ? ` · fiducia ${d.confidence === "high" ? "alta" : d.confidence === "medium" ? "media" : "bassa"}` : ""}</div>
            </div>
          ))}
        </div>
      )}
      {solano.models?.length > 0 && (
        <div style={{ borderTop: `1px solid ${LINE}`, paddingTop: 10 }}>
          <div style={{ fontSize: 12, color: TXT2, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em", marginBottom: 6 }}>Modelli a confronto · {today ? dayLabel(today) : "oggi"}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {solano.models.map(m => { const d = m.days?.[0]; if (!d) return null; return (
              <div key={m.key} style={{ display: "flex", flexDirection: "column", fontSize: 13, color: TXT }}>
                <span style={{ fontWeight: 600 }}>{m.label}</span>
                <span style={{ color: TXT2, fontSize: 12 }}>pioggia {d.rainMm != null ? `${Math.round(d.rainMm)} mm` : "—"} · vento {d.windFrom || ""} {d.windKt != null ? Math.round(d.windKt) : "—"} kn · raffiche {d.gustKt != null ? Math.round(d.gustKt) : "—"} kn{d.tMin != null && d.tMax != null ? ` · ${Math.round(d.tMin)}–${Math.round(d.tMax)}°` : ""}</span>
              </div>
            ); })}
            {sea && <div style={{ display: "flex", flexDirection: "column", fontSize: 13, color: TXT }}><span style={{ fontWeight: 600 }}>Mare · {solano.sea.label}</span><span style={{ color: TXT2, fontSize: 12 }}>onda {sea.hs != null ? sea.hs.toFixed(1).replace(".", ",") : "—"} m (max {sea.hmax != null ? sea.hmax.toFixed(1).replace(".", ",") : "—"}) da {sea.from || "—"}</span></div>}
          </div>
        </div>
      )}
      <a href={solano.url} target="_blank" rel="noopener" style={{ fontSize: 12, color: TXT2, textDecoration: "none", display: "flex", alignItems: "center", gap: 6, minHeight: 44, margin: "-6px 0 -10px" }}>Fonte: <b style={{ color: TXT }}>Solano</b> · MeteoAlarm · MeteoAM · modelli internazionali <NavIcon name="chevron" size={14} color={TXT2} sw={2.2} /></a>
    </div>
  );
}
function BeeCastScreen({ km, wxHours, wxSea, wxSky, sense, onArmAlert, onDisarmAlert, alertArmed, solano, wxDays, co2, official }) {
  const RAW = sense && sense.raw ? sense.raw : null;   // 14.11
  const S = sense || { text: "In ascolto del cielo…", conf: "In attesa di foto", photos: 0, why: `Nessuna foto della community nelle ultime 3 ore entro ${km} km. Appena qualcuno pubblica, BeeCast confronta le osservazioni reali con i modelli e corregge la previsione.` };
  const OFF = (official || [])[0] || null;   // 14.94: l'allerta ufficiale più alta in vigore per la zona
  const offAL = OFF ? { icon: "⚠️", title: officialLine(OFF), dir: `${OFF.source === "MeteoAlarm" ? "Protezione Civile · MeteoAlarm" : OFF.source || "fonte ufficiale"}${official.length > 1 ? ` · altre ${official.length - 1} qui sotto` : ""}`, photos: 0, speed: null, conf: "—", official: true } : null;
  const AL = sense
    ? (sense.alert || offAL || { icon: "🌤️", title: "Nessun maltempo osservato in avvicinamento", dir: "osservazioni nel raggio", photos: sense.photos, speed: null, conf: sense.conf.replace("Affidabilità ", "") })
    : (offAL || { icon: "🐝", title: "Allerte di prossimità", dir: "si attivano con le foto della community", photos: 0, speed: null, conf: "—" });
  const [alertOn, setAlertOn] = useState(!!alertArmed);
  useEffect(() => { setAlertOn(!!alertArmed); }, [alertArmed]);
  const [toast, setToast] = useState(false);
  const armAlert = () => {
    if (alertOn) { if (onDisarmAlert) onDisarmAlert(); setAlertOn(false); return; }   // secondo tocco: spegne
    if (onArmAlert) onArmAlert();
    setAlertOn(true); setToast(true);
    setTimeout(() => setToast(false), 4200);
  };
  const SEA = { state: "Dato non disponibile", wave: null, scale: 0 };   // 14.83: senza il modello non si inventa il mare
  const WaveIcon = () => {
    const p = { stroke: "#fff", strokeWidth: 1.7, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };   // 14.40: bianco
    return (
      <svg width="30" height="30" viewBox="0 0 24 24" style={{ display: "block" }}>
        <path d="M2 9c1.6 0 1.6-1.6 3.2-1.6S6.8 9 8.4 9 10 7.4 11.6 7.4 13.2 9 14.8 9s1.6-1.6 3.2-1.6S19.6 9 22 9" {...p} />
        <path d="M2 14c1.6 0 1.6-1.6 3.2-1.6S6.8 14 8.4 14 10 12.4 11.6 12.4 13.2 14 14.8 14s1.6-1.6 3.2-1.6S19.6 14 22 14" {...p} />
        <path d="M2 19c1.6 0 1.6-1.6 3.2-1.6S6.8 19 8.4 19 10 17.4 11.6 17.4 13.2 19 14.8 19s1.6-1.6 3.2-1.6S19.6 19 22 19" {...p} />
      </svg>
    );
  };
  // effemeridi simulate (nel backend: calcolate da lat/lon e data, es. libreria SunCalc)
  const SkyIcon = ({ kind }) => {
    const p = { stroke: "#fff", strokeWidth: 1.6, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };   // 14.40: bianco
    if (kind === "moon") return <svg width="30" height="30" viewBox="0 0 24 24" style={{ display: "block", margin: "0 auto" }}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" {...p} /></svg>;
    if (kind === "sunrise" || kind === "sunset")
      return (
        <svg width="30" height="30" viewBox="0 0 24 24" style={{ display: "block", margin: "0 auto" }}>
          <path d="M6 15a6 6 0 0112 0" {...p} />
          <line x1="2" y1="19" x2="22" y2="19" {...p} />
          {[[12, 4.5, 12, 7.5], [4.8, 8.2, 6.6, 9.6], [19.2, 8.2, 17.4, 9.6]].map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} {...p} />)}
          {kind === "sunrise"
            ? <polyline points="9.5,12 12,9.5 14.5,12" {...p} />
            : <polyline points="9.5,10 12,12.5 14.5,10" {...p} />}
        </svg>
      );
    // luna (sorgere/calare): mezzaluna + freccia su/giù
    return (
      <svg width="30" height="30" viewBox="0 0 24 24" style={{ display: "block", margin: "0 auto" }}>
        <path d="M15.5 14.5A6 6 0 018.2 5.6a6.5 6.5 0 107.3 8.9z" {...p} />
        {kind === "moonrise"
          ? <polyline points="18.5,10 20.5,7.5 22.5,10" {...p} />
          : <polyline points="18.5,7.5 20.5,10 22.5,7.5" {...p} />}
      </svg>
    );
  };
  const SKY = wxSky ? [
    { kind: "sunrise", label: "Alba", time: wxSky.sunrise || "—" },
    { kind: "sunset", label: "Tramonto", time: wxSky.sunset || "—" },
    { kind: "moon", label: wxSky.moon?.l || "Luna", time: wxSky.moon?.e || "🌙" },
  ] : [   // 14.83: senza dato, un trattino (prima: orari inventati)
    { kind: "sunrise", label: "Alba", time: "—" },
    { kind: "sunset", label: "Tramonto", time: "—" },
    { kind: "moon", label: "Luna", time: "" },
  ];
  // 14.83: niente ore inventate — se il modello non risponde, la striscia lo dice
  return (
    <div className="scr" style={{ flex: 1, overflowY: "auto", background: BODY, padding: "0 16px 16px" }}>{/* 14.9 */}
      {/* riquadro principale: dentro la testata blu */}
      <div style={{ margin: "0 -16px 0", padding: "4px 16px 14px", background: HBLUE }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: TXT2, letterSpacing: ".06em", textTransform: "uppercase", marginBottom: 10 }}>Previsione collaborativa · {km} km</div>
        <div style={{ background: HBLUE2, color: "#fff", borderRadius: 20, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>{/* 14.11: schema a numeri */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: HBLUE, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, flexShrink: 0 }}>{RAW ? (RAW.incoming ? "🌧️" : RAW.domCond.split(" ")[0]) : "🐝"}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, letterSpacing: ".06em", textTransform: "uppercase" }}>{RAW ? (RAW.incoming ? (RAW.incoming.observed ? "Maltempo nei dintorni" : "Maltempo in avvicinamento") : "Lo dice la community") : "BeeCast"}</div>
              <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 20, fontWeight: 700, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{RAW ? (RAW.incoming ? (RAW.incoming.observed ? `${RAW.incoming.cond} a ${RAW.incoming.dist} km` : `da ${RAW.incoming.dir} · ~${RAW.incoming.etaMin} min`) : RAW.domCond.replace(/^[^ ]+ /, "")) : "In ascolto del cielo…"}</div>
            </div>
            <span style={{ fontSize: 12, background: RAW ? (RAW.conf === "alta" ? "#2E9E63" : RAW.conf === "media" ? ACCENT : HBLUE) : HBLUE, borderRadius: 12, padding: "5px 10px", fontWeight: 700, color: RAW && RAW.conf === "media" ? TXT : "#fff", flexShrink: 0, textTransform: "capitalize" }}>{RAW ? RAW.conf : "—"}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 }}>
            {[
              { v: RAW ? RAW.count : 0, l: "foto · 3 h" },
              { v: RAW ? `${RAW.share}%` : "—", l: "concordi" },
              { v: RAW && RAW.model ? (RAW.agree ? "✓" : "✗") : "—", l: RAW && RAW.model ? (RAW.agree ? "modello ok" : "modello corretto") : "modello" },
            ].map((t, i) => (
              <div key={i} style={{ borderRadius: 12, background: HBLUE, padding: "8px 6px", display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 20, fontWeight: 700, color: i === 2 && RAW && RAW.model ? (RAW.agree ? "#7FE0A8" : ACCENT) : "#fff", lineHeight: 1.1 }}>{t.v}</div>
                <div style={{ fontSize: 12, color: TXT2, fontWeight: 600, whiteSpace: "nowrap" }}>{t.l}</div>
              </div>
            ))}
          </div>
          {RAW && RAW.incoming && <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 }}>
            {(RAW.incoming.observed ? [{ v: RAW.incoming.n, l: "foto maltempo" }, { v: `${RAW.incoming.minsAgo}′`, l: "fa" }, { v: RAW.incoming.city || "—", l: "dove" }] : [{ v: RAW.incoming.n, l: "foto maltempo" }, { v: RAW.incoming.dir, l: "sopravento" }, { v: `${RAW.incoming.speed}`, l: "km/h vento" }]).map((t, i) => (
              <div key={i} style={{ borderRadius: 12, background: "#D9482B", padding: "8px 6px", display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 20, fontWeight: 700, lineHeight: 1.1 }}>{t.v}</div>
                <div style={{ fontSize: 12, color: "#FBD5CC", fontWeight: 600, whiteSpace: "nowrap" }}>{t.l}</div>
              </div>
            ))}
          </div>}
          {RAW && RAW.model && <div style={{ fontSize: 12, color: TXT2 }}>Modello: {RAW.model}{RAW.agree ? " · confermato dalle foto" : " · le foto raccontano altro"}</div>}
          {!RAW && <div style={{ fontSize: 12, color: "#D6E4F3", lineHeight: 1.45 }}>Nessuna foto nelle ultime 3 ore entro {km} km: appena qualcuno pubblica, i numeri si accendono.</div>}
        </div>
      </div>

      {/* allerta di prossimità (dalle foto della community) */}
      <div style={{ marginTop: 14, background: CARD, borderRadius: 22, boxShadow: "0 6px 20px rgba(18,60,107,.10)", padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{ width: 58, height: 58, borderRadius: 16, background: ACCENT, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, flexShrink: 0 }}>{AL.icon}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            {sense && sense.alert && <div style={{ fontSize: 12, fontWeight: 700, color: "#D9482B", letterSpacing: ".06em", textTransform: "uppercase" }}>{sense.raw?.incoming?.observed ? "Maltempo nei dintorni" : "Maltempo in avvicinamento"}</div>}
            {AL.official && <div style={{ fontSize: 12, fontWeight: 700, color: "#E8700A", letterSpacing: ".06em", textTransform: "uppercase" }}>Allerta ufficiale in corso</div>}
            {sense && sense.alert && OFF && <div style={{ fontSize: 12, color: TXT2, marginTop: 2 }}>In più, allerta ufficiale: <span data-notr="1">{officialLine(OFF)}</span></div>}
            <div data-notr={AL.official ? "1" : undefined} style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 16, color: TXT, lineHeight: 1.2, marginTop: 2 }}>{AL.title}</div>
            <div style={{ fontSize: 12, color: TXT2, marginTop: 2 }}>{AL.dir}{AL.photos ? ` · ${AL.photos} foto` : ""}{AL.conf !== "—" ? ` · affidabilità ${AL.conf}` : ""}</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ flex: 1, fontSize: 12, color: TXT2, lineHeight: 1.4 }}>{AL.speed ? `Fenomeno in avvicinamento a ~${AL.speed} km/h. ` : ""}Vuoi essere avvisato quando BeeCast rileva maltempo vicino a te?</div>
          <button onClick={armAlert} aria-pressed={!!alertOn} style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 6, height: 44, padding: "0 16px", borderRadius: 22, border: "none", background: alertOn ? "#2E9E63" : ACCENT, color: alertOn ? "#fff" : TXT, fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>
            <NavIcon name={alertOn ? "check" : "bell"} size={15} color={alertOn ? "#fff" : TXT} sw={2.2} />{alertOn ? "Allerte attive" : "Avvisami"}
          </button>
        </div>
      </div>

      {/* 14.83: conferma dell'avviso armato (prima: una finta notifica push con «0 foto») */}
      {toast && (
        <div className="fade-up" style={{ position: "fixed", left: 12, right: 12, margin: "0 auto", bottom: 96, zIndex: 90, maxWidth: 360, background: "#1E2A3A", color: "#fff", borderRadius: 14, padding: "12px 14px", boxShadow: "0 8px 26px rgba(0,0,0,.35)", display: "flex", alignItems: "center", gap: 11 }}>
          <span style={{ fontSize: 22 }}>{AL.icon}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>Avviso di maltempo attivo</div>
            <div style={{ fontSize: 12, opacity: .9, marginTop: 1 }}>Ti avvisiamo se le api nel tuo raggio ({km} km) fotografano pioggia o temporale in avvicinamento.</div>
          </div>
        </div>
      )}

      {/* 14.25: allerte ufficiali e rischio temporali (Solano) */}
      <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", margin: "16px 2px 8px" }}>Allerte ufficiali · rischio temporali</div>
      <SolanoCard solano={solano?.alerts ? { ...solano, alerts: official } : solano} />

      {/* prossime 12 ore */}
      <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", margin: "16px 2px 8px" }}>Prossime 12 ore</div>
      <div style={{ background: CARD, borderRadius: 22, boxShadow: "0 6px 20px rgba(18,60,107,.10)", padding: "12px 6px", display: "flex", overflowX: "auto", gap: 2, scrollbarWidth: "none" }}>
        {!wxHours && <div style={{ flex: 1, textAlign: "center", padding: "10px 6px", fontSize: 12.5, color: TXT2 }}>Previsione oraria non disponibile in questo momento</div>}
        {(wxHours || []).map((x, i) => (
          <div key={i} style={{ minWidth: 52, textAlign: "center", padding: "4px 2px" }}>
            <div style={{ fontSize: 12, color: TXT2, fontWeight: 600 }}>{x.h}</div>
            <div style={{ fontSize: 22, margin: "4px 0" }}>{x.e}</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: TXT, fontFamily: "'Inter',sans-serif" }}>{x.t}°</div>
          </div>
        ))}
      </div>

      {/* 14.26: prossimi 7 giorni (Open-Meteo) — 15.01: ordine allerte · 12 ore · 7 giorni · mare · sole e luna */}
      {wxDays && wxDays.length > 0 && <>
        <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", margin: "16px 2px 8px" }}>Prossimi 7 giorni</div>
        <div style={{ background: CARD, borderRadius: 22, border: `1px solid ${LINE}`, boxShadow: "0 6px 20px rgba(18,60,107,.10)", padding: "12px 6px", display: "flex", overflowX: "auto", gap: 2, scrollbarWidth: "none" }}>
          {wxDays.map((d, i) => (
            <div key={d.date} style={{ minWidth: 84, flex: "0 0 auto", textAlign: "center", padding: "4px 2px", borderRadius: 14, background: i === 0 ? MIST : "transparent" }}>
              <div style={{ fontSize: 12, color: TXT2, fontWeight: 600 }}>{d.dow}{i > 1 ? ` ${d.dnum}` : ""}</div>
              <div style={{ fontSize: 24, lineHeight: "30px", margin: "2px 0" }} title={d.l}>{d.e}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: TXT }}>{d.hi}° <span style={{ color: TXT2, fontWeight: 500 }}>{d.lo}°</span></div>
              <div style={{ fontSize: 12, color: d.rain >= 1 ? TXT : TXT2, fontWeight: d.rain >= 10 ? 700 : 500 }}>{d.rain != null && d.rain >= 0.5 ? `${Math.round(d.rain)} mm${d.pop != null ? ` · ${d.pop}%` : ""}` : d.pop != null && d.pop >= 20 ? `${d.pop}%` : "—"}</div>
              <div style={{ fontSize: 12, color: TXT2 }}>{d.wind != null ? `${d.wind} km/h` : ""}</div>
            </div>
          ))}
        </div>
      </>}

      {/* stato del mare */}
      <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", margin: "16px 2px 8px" }}>Stato del mare</div>
      <div style={{ background: CARD, borderRadius: 22, boxShadow: "0 6px 20px rgba(18,60,107,.10)", padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><WaveIcon /></div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 17, color: TXT }}>{(wxSea || SEA).state}</div>
            <div style={{ fontSize: 12.5, color: TXT2, marginTop: 1 }}>
              {wxSea
                ? <>Onda {wxSea.wave} da {wxSea.dir}{wxSea.period ? ` · periodo ${wxSea.period}` : ""}{wxSea.sst ? ` · mare ${wxSea.sst}` : ""}</>
                : <>Il modello del mare non risponde: riprova tra poco</>}
            </div>
          </div>
          <div style={{ textAlign: "right", fontSize: 12, color: TXT2 }}>{wxSea ? <>modello<br />Copernicus</> : <>—</>}</div>
        </div>
        {/* scala Douglas semplificata */}
        <div style={{ display: "flex", gap: 4, marginTop: 10 }}>
          {["Calmo", "Poco mosso", "Mosso", "Molto mosso", "Agitato"].map((s, i) => (
            <div key={s} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ height: 7, borderRadius: 4, background: i <= (wxSea || SEA).scale - 1 ? ACCENT : "rgba(255,255,255,.12)" }} />
              <div style={{ fontSize: 12, lineHeight: 1.1, color: i === (wxSea || SEA).scale - 1 ? TXT : TXT2, fontWeight: i === (wxSea || SEA).scale - 1 ? 700 : 500, marginTop: 4, textAlign: "center", whiteSpace: "pre-line" }}>{s.replace(" ", "\n")}</div>
            </div>
          ))}
        </div>
      </div>

      {/* sole e luna */}
      <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", margin: "16px 2px 8px" }}>Sole e luna</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
        {SKY.map((s, i) => (
          <div key={i} style={{ background: CARD, borderRadius: 22, boxShadow: "0 6px 20px rgba(18,60,107,.10)", textAlign: "center", padding: "12px 6px" }}>
            <SkyIcon kind={s.kind} />{/* 14.40: anche la luna a tratto, bianca */}
            <div style={{ fontSize: 15, fontWeight: 700, color: TXT, fontFamily: "'Inter',sans-serif", marginTop: 3 }}>{s.kind === "moon" ? (wxSky?.moon?.l ? "" : "") : s.time}</div>
            <div style={{ fontSize: 12, color: TXT2, marginTop: 1 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* 14.53: anidride carbonica (NOAA, Mauna Loa) */}
      {co2 !== null && <>
        <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", margin: "16px 2px 8px" }}>Anidride carbonica nell'aria</div>
        <div style={{ background: CARD, borderRadius: 22, boxShadow: "0 6px 20px rgba(18,60,107,.10)", padding: 14 }}>
          {!co2 ? <div style={{ fontSize: 13, color: TXT2 }}>Leggo il dato di Mauna Loa…</div> : (() => {
            const fmt = v => v == null ? "—" : v.toFixed(1).replace(".", ",");
            const d30 = co2.ago30 ? co2.ppm - co2.ago30.ppm : null, d1y = co2.ago365 != null ? co2.ppm - co2.ago365 : null, d10 = co2.ago10y != null ? co2.ppm - co2.ago10y : null;
            const sign = v => v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1).replace(".", ",");
            const col = v => v == null ? TXT2 : v > 0 ? "#FFB4B6" : v < 0 ? "#9BE7BF" : TXT2;
            const when = (() => { const d = new Date(co2.date + "T12:00:00"); return isNaN(d) ? co2.date : d.toLocaleDateString(LOCALE(), { day: "numeric", month: "long" }); })();
            const Cmp = ({ label, v, base }) => (
              <div style={{ flex: 1, minWidth: 0, background: MIST, borderRadius: 14, padding: "8px 6px", textAlign: "center" }}>
                <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 15, color: col(v) }}>{sign(v)}</div>
                <div style={{ fontSize: 12, color: TXT2, marginTop: 2 }}>{label}</div>
                <div style={{ fontSize: 12, color: TXT2, opacity: .8 }}>{base != null ? `${fmt(base)} ppm` : "—"}</div>
              </div>
            );
            return <>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 13, color: HONEY2, letterSpacing: "-.02em" }}>CO₂</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 24, color: TXT, lineHeight: 1 }}>{fmt(co2.ppm)} <span style={{ fontSize: 13, fontWeight: 600, color: TXT2 }}>ppm</span></div>
                  <div style={{ fontSize: 12.5, color: TXT2, marginTop: 4 }}>Mauna Loa, settimana del {when}{co2.stale ? " · dato in cache" : ""}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                <Cmp label="30 giorni fa" v={d30} base={co2.ago30?.ppm} />
                <Cmp label="1 anno fa" v={d1y} base={co2.ago365} />
                <Cmp label="10 anni fa" v={d10} base={co2.ago10y} />
              </div>
              <div style={{ fontSize: 12, color: TXT2, marginTop: 8, lineHeight: 1.4 }}>Parti per milione nell'aria pulita del Pacifico, misurate dall'Osservatorio di Mauna Loa (NOAA): il riferimento mondiale dal 1958.{co2.since1800 != null ? ` Rispetto al 1800: +${fmt(co2.since1800)} ppm.` : ""}</div>
            </>; })()}
        </div>
      </>}

      {/* come funziona */}
      <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", margin: "16px 2px 8px" }}>Come funziona</div>
      <div style={{ background: CARD, borderRadius: 22, boxShadow: "0 6px 20px rgba(18,60,107,.10)", padding: 14, fontSize: 13, color: TXT, lineHeight: 1.55 }}>
        BeeCast analizza le <b>foto della community</b> entro <b>{km} km</b> ({S.photos} nelle ultime ore), riconosce le condizioni reali — incluso lo <b>stato del mare</b> nelle foto della costa — e la loro direzione di spostamento, e le incrocia con i <b>modelli meteo e marini</b> per correggere la previsione delle prossime 12 ore.
        <div style={{ fontSize: 12, color: TXT2, marginTop: 8, lineHeight: 1.4 }}>Stima collaborativa indicativa, non è un'allerta ufficiale. Più foto ci sono, più è accurata.</div>
      </div>
    </div>
  );
}

// ─── VICINI (mappa radar) ───────────────────────────────────────────────────
// ── 14.78: strati meteo veri sul disco del Radar: pioggia (radar RainViewer, animata), nuvole (modello Open-Meteo,
//    prossime ore), satellite (Meteosat via EUMETView, ultime 2 ore). Tutto in scala con il raggio scelto. ───────────
const RV_API = "https://api.rainviewer.com/public/weather-maps.json";
const EUMET_WMS = "https://view.eumetsat.int/geoserver/wms";
const SAT_LAYERS = { day: ["mtg_fd:rgb_truecolour", "msg_fes:rgb_naturalenhncd", "msg_fes:rgb_naturalcolor"], night: ["mtg_fd:ir105", "msg_fes:ir108", "msg_fes:rgb_naturalenhncd"] };
const _mercPx = (lat, lng, z) => { const n = 256 * Math.pow(2, z), r = lat * Math.PI / 180; return { x: (lng + 180) / 360 * n, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n }; };
const _hhmm = t => new Date(t).toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" });
const _bbox = (point, km) => { const geo = blurCoords(point.lat, point.lng);   // 15.23: il riquadro parte dalla zona (~1 km): dal suo centro non si risale al punto esatto
  const dLat = km / 111.32, dLng = km / (111.32 * Math.max(0.2, Math.cos(geo.lat * Math.PI / 180))); return { lat0: geo.lat - dLat, lat1: geo.lat + dLat, lng0: geo.lng - dLng, lng1: geo.lng + dLng }; };

// Pioggia: le piastrelle RainViewer che coprono il disco, in scala; 10 fotogrammi (70 min passati + 30 min previsti)
async function rvFrames(geo, km, R) {
  const d = await (await fetch(RV_API)).json();
  const list = [...(d.radar?.past || []).slice(-7), ...(d.radar?.nowcast || []).slice(0, 3)];
  if (!list.length) return [];
  const want = (2 * km * 1000) / 600;   // metri per pixel desiderati: il disco ≈ 600 px
  const z = Math.max(3, Math.min(7, Math.round(Math.log2(156543.03 * Math.cos(geo.lat * Math.PI / 180) / want))));   // 14.79: RainViewer arriva a zoom 7
  const mpp = 156543.03 * Math.cos(geo.lat * Math.PI / 180) / Math.pow(2, z);
  const c = _mercPx(geo.lat, geo.lng, z), rpx = km * 1000 / mpp, k = R / rpx, n = Math.pow(2, z);
  const tx0 = Math.floor((c.x - rpx) / 256), tx1 = Math.floor((c.x + rpx) / 256), ty0 = Math.max(0, Math.floor((c.y - rpx) / 256)), ty1 = Math.min(n - 1, Math.floor((c.y + rpx) / 256));
  const tiles = []; for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) tiles.push({ tx: ((tx % n) + n) % n, ty, x: (tx * 256 - c.x) * k, y: (ty * 256 - c.y) * k, s: 256 * k });
  if (tiles.length > 36) return [];   // raggio enorme: non ha senso
  return list.map(f => ({ time: f.time * 1000, nowcast: (d.radar?.nowcast || []).includes(f), imgs: tiles.map(t => ({ ...t, href: `${d.host}${f.path}/256/${z}/${t.tx}/${t.ty}/2/1_1.png` })) }));
}
// Nuvole: copertura nuvolosa del modello su una griglia 9×9 dentro il disco, ora dopo ora (1 h passata + 6 future)
async function cloudFrames(geo, km, R) {
  const b = _bbox(geo, km), N = 9, lats = [], lngs = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { lats.push((b.lat1 - (b.lat1 - b.lat0) * j / (N - 1)).toFixed(3)); lngs.push((b.lng0 + (b.lng1 - b.lng0) * i / (N - 1)).toFixed(3)); }
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lats.join(",")}&longitude=${lngs.join(",")}&hourly=cloud_cover&past_hours=1&forecast_hours=6&timezone=auto`);
  if (!r.ok) throw new Error("Open-Meteo " + r.status);
  const d = await r.json(), arr = Array.isArray(d) ? d : [d]; if (!arr[0]?.hourly) return [];
  const times = arr[0].hourly.time, out = [];
  for (let h = 0; h < times.length; h++) {
    const c = document.createElement("canvas"); c.width = c.height = N; const img = c.getContext("2d").createImageData(N, N);
    for (let k = 0; k < N * N; k++) { const cc = arr[k]?.hourly?.cloud_cover?.[h] || 0, o = k * 4; img.data[o] = 255; img.data[o + 1] = 255; img.data[o + 2] = 255; img.data[o + 3] = Math.round(Math.max(0, cc - 15) / 85 * 210); }
    c.getContext("2d").putImageData(img, 0, 0);
    const big = document.createElement("canvas"); big.width = big.height = 256; const bx = big.getContext("2d"); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = "high"; bx.drawImage(c, -256 / (N - 1) / 2, -256 / (N - 1) / 2, 256 * N / (N - 1), 256 * N / (N - 1));
    out.push({ time: new Date(times[h]).getTime(), model: true, imgs: [{ x: -R, y: -R, s: 2 * R, href: big.toDataURL("image/png") }] });
  }
  return out;
}
// Satellite: Meteosat (EUMETView WMS), un'immagine quadrata in chilometri sul disco; ultime 2 ore a passi di 15 min
function satFrames(geo, km, R, isDay) {
  const b = _bbox(geo, km), layers = isDay === false ? SAT_LAYERS.night : SAT_LAYERS.day;
  const url = (layer, t) => `${EUMET_WMS}?service=WMS&version=1.3.0&request=GetMap&layers=${encodeURIComponent(layer)}&styles=&crs=EPSG:4326&bbox=${b.lat0.toFixed(4)},${b.lng0.toFixed(4)},${b.lat1.toFixed(4)},${b.lng1.toFixed(4)}&width=512&height=512&format=image/png&transparent=true${t ? "&time=" + encodeURIComponent(new Date(t).toISOString().replace(/\.\d{3}Z$/, ".000Z")) : ""}`;
  const now = Date.now(), q = 15 * 60000, last = Math.floor((now - 20 * 60000) / q) * q;   // l'ultima immagine disponibile è di ~20 min fa
  const times = []; for (let i = 7; i >= 0; i--) times.push(last - i * q);
  return { layers, frames: times.map(t => ({ time: t, sat: true, imgs: [{ x: -R, y: -R, s: 2 * R, href: null, urls: layers.map(l => url(l, t)) }] })) };
}
function useRadarLayers(geo, km, R, on, isDay) {
  const [data, setData] = useState({ rain: [], clouds: [], sat: [], err: {} });
  const [idx, setIdx] = useState(0), [playing, setPlaying] = useState(true);
  const key = `${geo?.lat?.toFixed(3)},${geo?.lng?.toFixed(3)},${km}`;
  useEffect(() => {
    if (!geo || !(on.rain || on.clouds || on.sat)) return;
    let dead = false;
    const put = (k, v) => { if (!dead) setData(d => ({ ...d, [k]: v })); };
    const fail = (k, e) => { if (!dead) setData(d => ({ ...d, [k]: [], err: { ...d.err, [k]: e?.message || "non disponibile" } })); };
    if (on.rain) rvFrames(geo, km, R).then(f => put("rain", f)).catch(e => fail("rain", e));
    if (on.clouds) cloudFrames(geo, km, R).then(f => put("clouds", f)).catch(e => fail("clouds", e));
    if (on.sat) {
      const { frames } = satFrames(geo, km, R, isDay);
      // provo gli strati in ordine sul fotogramma più recente: il primo che carica vale per tutti
      (async () => {
        const f0 = frames[frames.length - 1].imgs[0];
        let li = -1;
        for (let i = 0; i < f0.urls.length && li < 0; i++) { const ok = await new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth > 1); im.onerror = () => res(false); im.src = f0.urls[i]; }); if (ok) li = i; }
        if (li < 0) return fail("sat", new Error("satellite non raggiungibile"));
        const good = [];
        for (const fr of frames) { const u = fr.imgs[0].urls[li]; const ok = await new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth > 1); im.onerror = () => res(false); im.src = u; }); if (ok) good.push({ ...fr, imgs: [{ ...fr.imgs[0], href: u }] }); }
        if (!good.length) return fail("sat", new Error("nessuna immagine satellite"));
        put("sat", good);
      })();
    }
    return () => { dead = true; };
  }, [key, on.rain, on.clouds, on.sat]);
  const n = Math.max(on.rain ? data.rain.length : 0, on.clouds ? data.clouds.length : 0, on.sat ? data.sat.length : 0);
  useEffect(() => { if (!playing || n < 2) return; const t = setInterval(() => setIdx(i => (i + 1) % n), 650); return () => clearInterval(t); }, [playing, n]);
  useEffect(() => { setIdx(0); }, [key]);
  const pick = (arr) => arr.length ? arr[Math.min(arr.length - 1, Math.round(idx / Math.max(1, n - 1) * (arr.length - 1)))] : null;
  return { rain: on.rain ? pick(data.rain) : null, clouds: on.clouds ? pick(data.clouds) : null, sat: on.sat ? pick(data.sat) : null, err: data.err, idx, n, playing, setPlaying, has: { rain: data.rain.length, clouds: data.clouds.length, sat: data.sat.length } };
}
function RadarLayerImgs({ frame, cx, cy, opacity }) {
  if (!frame) return null;
  return <g opacity={opacity} style={{ pointerEvents: "none", imageRendering: "auto" }}>{frame.imgs.map((t, i) => t.href ? <image key={i} href={t.href} x={cx + t.x} y={cy + t.y} width={t.s} height={t.s} preserveAspectRatio="none" style={{ imageRendering: "auto" }} /> : null)}</g>;
}
function ViciniScreen({ geo, posts, events, km, setKm, onChat, onEvent, onOpenUser, following, onFollow, onOpenPost, wx, onOpenCast }) {   // 14.38: wx e BeeCast per il pannello sotto il disco
  const [rg, setRg] = useState(false);   // 14.39: menu del Raggio
  const [sel, setSel] = useState(null);
  const [vb, setVb] = useState({ x: 0, y: 0, w: 320, h: 320 });
  const svgRef = useRef(null);
  const selRef = useRef(null);
  const vbRef = useRef(vb); vbRef.current = vb;
  const gest = useRef(null);
  const MINW = 90, MAXW = 320, PAN_THRESHOLD = 8;
  const zoomed = Math.round(vb.w) !== 320;

  useEffect(() => { if (sel) selRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [sel]);

  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const toSvg = (cx, cy, base) => { const r = el.getBoundingClientRect(); return { x: base.x + (cx - r.left) / r.width * base.w, y: base.y + (cy - r.top) / r.height * base.h }; };
    const clampW = w => Math.min(MAXW, Math.max(MINW, w));
    const onStart = e => {
      if (e.touches.length === 2) {
        const m = { cx: (e.touches[0].clientX + e.touches[1].clientX) / 2, cy: (e.touches[0].clientY + e.touches[1].clientY) / 2 };
        gest.current = { mode: "pinch", startVB: { ...vbRef.current }, startDist: dist(e.touches), mid: toSvg(m.cx, m.cy, vbRef.current) };
      } else if (e.touches.length === 1 && Math.round(vbRef.current.w) !== 320) {
        // pan possibile solo se già zoomato; parte solo dopo una soglia di movimento
        gest.current = { mode: "pan", startVB: { ...vbRef.current }, sx: e.touches[0].clientX, sy: e.touches[0].clientY, active: false };
      } else {
        gest.current = null; // vista intera: lascia passare il tap sui cerchi
      }
    };
    const onMove = e => {
      const g = gest.current; if (!g) return;
      const r = el.getBoundingClientRect();
      if (g.mode === "pinch" && e.touches.length === 2) {
        e.preventDefault();
        const s = dist(e.touches) / g.startDist;
        const newW = clampW(g.startVB.w / s), k = newW / g.startVB.w;
        setVb({ x: g.mid.x - (g.mid.x - g.startVB.x) * k, y: g.mid.y - (g.mid.y - g.startVB.y) * k, w: newW, h: newW });
      } else if (g.mode === "pan" && e.touches.length === 1) {
        const ddx = e.touches[0].clientX - g.sx, ddy = e.touches[0].clientY - g.sy;
        if (!g.active && Math.hypot(ddx, ddy) < PAN_THRESHOLD) return; // sotto soglia: non è un trascinamento → consenti il tap
        g.active = true;
        e.preventDefault();
        const dx = ddx / r.width * g.startVB.w, dy = ddy / r.height * g.startVB.h;
        setVb({ x: g.startVB.x - dx, y: g.startVB.y - dy, w: g.startVB.w, h: g.startVB.h });
      }
    };
    const onEnd = e => { gest.current = (e.touches.length === 1 && Math.round(vbRef.current.w) !== 320) ? { mode: "pan", startVB: { ...vbRef.current }, sx: e.touches[0].clientX, sy: e.touches[0].clientY, active: false } : null; };
    const onWheel = e => {
      e.preventDefault();
      const r = el.getBoundingClientRect(), b = vbRef.current;
      const M = { x: b.x + (e.clientX - r.left) / r.width * b.w, y: b.y + (e.clientY - r.top) / r.height * b.h };
      const newW = clampW(b.w * (e.deltaY < 0 ? 0.9 : 1.1)), k = newW / b.w;
      setVb({ x: M.x - (M.x - b.x) * k, y: M.y - (M.y - b.y) * k, w: newW, h: newW });
    };
    el.addEventListener("touchstart", onStart, { passive: false });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { el.removeEventListener("touchstart", onStart); el.removeEventListener("touchmove", onMove); el.removeEventListener("touchend", onEnd); el.removeEventListener("wheel", onWheel); };
  }, []);

  const SIX_H = 6 * 3600 * 1000;
  const nowMs = Date.now();
  const allWeather = posts.filter(p => p.dist <= km && (nowMs - new Date(p.ts).getTime()) <= SIX_H);   // solo le ultime 6 ore: il radar dice il tempo di ADESSO
  const allEvents = (events || []).filter(e => e.dist <= km && eventAlive(e));   // 14.83: stessa regola di scadenza di Eventi
  const [view, setView] = useState("meteo");   // 14.7: Meteo | Eventi
  const showWx = allWeather.filter(() => view === "meteo"), showEv = allEvents.filter(e => (e.kind === "social") === (view === "eventi"));   // 14.96: le allerte meteo (temporali, mareggiate…) stanno con i Cieli; in «Social» solo gli eventi social
  const nSocialEv = allEvents.filter(e => e.kind === "social").length, nMeteoEv = allEvents.length - nSocialEv;   // 14.95: allerte (eventi meteo) ed eventi social si contano separati
  const R = 150, cx = 160, cy = 160;
  const [lay, setLay] = useState(() => { try { return { rain: true, clouds: false, sat: false, ...JSON.parse(localStorage.getItem("bw_radar_layers") || "{}") }; } catch (_) { return { rain: true, clouds: false, sat: false }; } });   // 14.78
  const toggleLay = k => setLay(v => { const n = { ...v, [k]: !v[k] }; try { localStorage.setItem("bw_radar_layers", JSON.stringify(n)); } catch (_) {} return n; });
  const hourNowR = new Date().getHours();
  const LY = useRadarLayers(geo, km, R, lay, hourNowR >= 7 && hourNowR <= 17);
  const layFrame = LY.sat || LY.rain || LY.clouds;
  const layLabel = !(lay.rain || lay.clouds || lay.sat) ? null : !layFrame ? "carico…" : (layFrame.nowcast ? "previsto · " : layFrame.model ? "modello · " : layFrame.sat ? "satellite · " : "radar · ") + _hhmm(layFrame.time);
  // 14.24: spille nello stesso punto (coordinate arrotondate a ~1 km) → un gruppo con "×N"
  const wxGroups = (() => {
    const gs = [];
    const sorted = showWx.slice().sort((a, b) => new Date(b.ts) - new Date(a.ts));   // il più recente comanda il gruppo
    sorted.forEach(p => {
      const a = (p.bearing - 90) * Math.PI / 180, r = (p.dist / km) * R;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      const g = gs.find(q => Math.hypot(q.x - x, q.y - y) < 16);
      if (g) g.items.push(p); else gs.push({ x, y, items: [p] });
    });
    return gs;
  })();
  const selGroup = sel ? wxGroups.find(g => g.items.some(p => p.id === sel.id)) : null;
  const selIdx = selGroup ? selGroup.items.findIndex(p => p.id === sel.id) : -1;
  const stepSel = d => { if (!selGroup) return; const n = selGroup.items.length; setSel(selGroup.items[(selIdx + d + n) % n]); };
  const bearingOf = e => (e.bearing != null ? e.bearing : (geo && e.lat != null && e.lng != null ? bearingDeg(geo, { lat: +e.lat, lng: +e.lng }) : 0));   // 14.83: dalla posizione dell'ape (prima: da Sorrento, direzione sbagliata per tutti)
  const dirName = b => { const n = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"]; return n[Math.round(((b % 360) + 360) % 360 / 45) % 8]; };
  const agoText = ts => { const m = Math.max(0, Math.round((nowMs - new Date(ts).getTime()) / 60000)); return m < 60 ? `${m} min fa` : `${Math.floor(m / 60)} h fa`; };
  const zoomIn = () => setVb(v => { const w = Math.max(MINW, v.w / 1.6); const c = { x: v.x + v.w / 2, y: v.y + v.h / 2 }; return { x: c.x - w / 2, y: c.y - w / 2, w, h: w }; });
  const idx = kmToIdx(km), pct = (idx / 108) * 100;
  const kmLabel = km < 1 ? `${Math.round(km * 1000)} m` : `${km} km`;
  return (
    <div className="scr" style={{ flex: 1, overflowY: "auto", background: BODY, padding: "0 16px 16px" }}>{/* 14.5 */}
      {/* testata del radar: ultime 6 ore · conteggio · raggio */}
      <div style={{ margin: "0 -16px 14px", padding: "4px 16px 12px", background: NIGHT, color: "#fff", display: "flex", flexDirection: "column", gap: 10 }}>{/* 14.38 */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12.5, fontWeight: 700, color: TXT }}>
            <span style={{ width: 7, height: 7, borderRadius: 4, background: allWeather.length + allEvents.length ? "#4ADE80" : TXT2, boxShadow: allWeather.length + allEvents.length ? "0 0 0 3px rgba(74,222,128,.25)" : "none" }} /><span>{allWeather.length} {allWeather.length === 1 ? "cielo" : "cieli"} · {nMeteoEv} {nMeteoEv === 1 ? "allerta" : "allerte"}{nSocialEv > 0 ? <> · {nSocialEv} {nSocialEv === 1 ? "evento" : "eventi"}</> : null}</span><span style={{ color: TXT2, fontWeight: 600 }}>· ultime 6 ore</span>
          </div>
          <RaggioPill km={km} open={rg} onClick={() => setRg(v => !v)} />{/* 14.39 */}
        </div>
        {rg && <RaggioMenu km={km} setKm={setKm} count={allWeather.length} onOpenCast={onOpenCast} rain6={wx?.rain6} onClose={() => setRg(false)} />}
        <div style={{ display: "flex", gap: 4, padding: 4, borderRadius: 16, background: NIGHT2, border: `1px solid ${LINE}` }}>
          {[["meteo", `Cieli · ${allWeather.length + nMeteoEv}`, "cloud"], ["eventi", `Social · ${nSocialEv}`, "bee"]].map(([id, label, ic]) => (
            <button key={id} onClick={() => { setView(id); setSel(null); }} aria-pressed={view === id} style={{ flex: 1, height: 44, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 12, border: "none", background: view === id ? HONEY : "transparent", color: view === id ? INK : TXT2, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}><NavIcon name={ic} size={16} color={view === id ? INK : TXT2} sw={2} />{label}</button>
          ))}
        </div>
      </div>
      {/* disco */}
      <div style={{ position: "relative", background: NIGHT2, borderRadius: 26, padding: 10, border: `1px solid ${LINE}`, boxShadow: "0 14px 36px rgba(0,0,0,.4)", overflow: "hidden" }}>{/* 14.38: disco notte */}
        <svg ref={svgRef} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} style={{ width: "100%", display: "block", touchAction: "none", cursor: zoomed ? "grab" : "default" }}>
          <defs>
            <radialGradient id="bwsweep" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#2457D6" stopOpacity=".55" /><stop offset="100%" stopColor="#2457D6" stopOpacity="0" /></radialGradient>
            <clipPath id="bwdisk"><circle cx={cx} cy={cy} r={R} /></clipPath>
          </defs>
          <circle cx={cx} cy={cy} r={R} fill="url(#bwsweep)" />
          <g clipPath="url(#bwdisk)">{/* 14.78: satellite sotto, poi nuvole del modello, poi la pioggia del radar */}
            <RadarLayerImgs frame={LY.sat} cx={cx} cy={cy} opacity={0.85} />
            <RadarLayerImgs frame={LY.clouds} cx={cx} cy={cy} opacity={0.7} />
            <RadarLayerImgs frame={LY.rain} cx={cx} cy={cy} opacity={0.9} />
          </g>
          <path d={`M${cx} ${cy}L${cx} ${cy - R}A${R} ${R} 0 0 1 ${(cx + R * Math.sin(Math.PI / 4)).toFixed(1)} ${(cy - R * Math.cos(Math.PI / 4)).toFixed(1)}z`} fill={HONEY} opacity=".12" />
          {[0.33, 0.66, 1].map((f, i) => <circle key={i} cx={cx} cy={cy} r={R * f} fill="none" stroke="rgba(255,255,255,.22)" strokeWidth={f === 1 ? 1.2 : 1} strokeDasharray={f === 1 ? undefined : "4 5"} />)}
          <line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="rgba(255,255,255,.1)" strokeWidth="1" />
          <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="rgba(255,255,255,.1)" strokeWidth="1" />
          <text x={cx - 6} y={cy - R + 13} fill="#fff" fontSize="12" fontWeight="700" textAnchor="end" fontFamily="Inter">N</text>
          {[0.33, 0.66, 1].map((f, i) => <text key={i} x={cx + 5} y={cy - R * f + 14} fill={TXT2} fontSize="11" fontWeight="600" fontFamily="Inter">{km < 1 ? `${Math.round(km * f * 1000)} m` : `${Math.round(km * f)} km`}</text>)}
          {/* io */}
          <circle cx={cx} cy={cy} r="18" fill="#4F8BFF" opacity="0.3"><animate attributeName="r" values="10;26" dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.5;0" dur="2s" repeatCount="indefinite" /></circle>
          <circle cx={cx} cy={cy} r="7" fill="#4F8BFF" stroke="#fff" strokeWidth="2.5" />
          {/* cieli (ultime 6 ore) */}
          {wxGroups.map(g => {
            // 14.27: stesso punto → spille a ventaglio (anello di raggio crescente col numero; oltre 8 un secondo anello)
            const n = g.items.length;
            const place = i => {
              if (n === 1) return { x: g.x, y: g.y, r: 16 };
              const ring = i < 8 ? 0 : 1, k = ring === 0 ? Math.min(n, 8) : n - 8, j = ring === 0 ? i : i - 8;
              const rad = ring === 0 ? (n <= 3 ? 18 : n <= 5 ? 22 : 27) : 50;
              const a = -Math.PI / 2 + (2 * Math.PI * j) / k;
              return { x: g.x + rad * Math.cos(a), y: g.y + rad * Math.sin(a), r: n <= 3 ? 15 : 13 };
            };
            return (
              <g key={g.items[0].id}>
                {n > 1 && <circle cx={g.x} cy={g.y} r={n <= 3 ? 18 : n <= 5 ? 22 : 27} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1" strokeDasharray="3 3" />}
                {g.items.map((p, i) => {
                  const { x, y, r } = place(i);
                  const on = sel && sel.id === p.id;
                  const rr = on ? r + 3 : r, src = p.thumb || p.img;   // 14.38: la spilla è la foto del cielo
                  return (
                    <g key={p.id} onClick={() => setSel(on ? null : p)} style={{ cursor: "pointer" }}>
                      {on && <circle cx={x} cy={y} r={r + 8} fill={HONEY} opacity=".35" />}
                      <circle cx={x} cy={y} r={rr + 2} fill={on ? HONEY : "#fff"} />
                      {src ? <><clipPath id={"bwcp-" + p.id}><circle cx={x} cy={y} r={rr} /></clipPath><image href={src} x={x - rr} y={y - rr} width={rr * 2} height={rr * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#bwcp-${p.id})`} style={{ pointerEvents: "none" }} /></> : <circle cx={x} cy={y} r={rr} fill={NIGHT3} />}
                      {p.temp != null && Number.isFinite(p.temp) && <g style={{ pointerEvents: "none" }}><rect x={x + rr - 14} y={y - rr - 6} width="22" height="12" rx="6" fill={NIGHT} stroke="rgba(255,255,255,.3)" strokeWidth=".8" /><text x={x + rr - 3} y={y - rr + 3.2} fontSize="8" fontWeight="800" fill="#fff" textAnchor="middle" fontFamily="Inter">{Math.round(p.temp)}°</text></g>}
                    </g>
                  );
                })}
              </g>
            );
          })}
          {/* allerte: bordo corallo */}
          {showEv.map(e => {
            const a = (bearingOf(e) - 90) * Math.PI / 180, r = (e.dist / km) * R;
            const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
            return (
              <g key={"ev" + e.id} onClick={() => onEvent && onEvent(e)} style={{ cursor: "pointer" }}>{/* 14.38: allerta in blu elettrico */}
                <circle cx={x} cy={y} r="22" fill={(e.kind || "meteo") === "social" ? HONEY : ELEC} opacity=".25" />
                <circle cx={x} cy={y} r="15" fill={(e.kind || "meteo") === "social" ? HONEY : ELEC} stroke="#fff" strokeWidth="2" />
                <svg x={x - 9} y={y - 9} width="18" height="18" style={{ pointerEvents: "none" }}>{/* 14.60: l'icona del tipo di evento */}<NavIcon name={evIcon(e)} size={18} color={(e.kind || "meteo") === "social" ? INK : "#fff"} sw={2.2} /></svg>
              </g>
            );
          })}
        </svg>
        <div style={{ position: "absolute", left: 18, bottom: 18, display: "flex", gap: 6 }}>
          <span style={{ height: 24, padding: "0 9px", borderRadius: 12, background: MIST, color: "#fff", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 9, height: 9, borderRadius: 5, background: "#fff" }} />cielo</span>
          <span style={{ height: 24, padding: "0 9px", borderRadius: 12, background: MIST, color: "#fff", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 9, height: 9, borderRadius: 5, background: ELEC }} />allerta</span>
          {nSocialEv > 0 && <span style={{ height: 24, padding: "0 9px", borderRadius: 12, background: MIST, color: "#fff", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 9, height: 9, borderRadius: 5, background: HONEY }} />evento</span>}
        </div>
        <button onClick={zoomed ? () => setVb({ x: 0, y: 0, w: 320, h: 320 }) : zoomIn} title={zoomed ? "Vista intera" : "Zoom"} aria-label={zoomed ? "Torna alla vista intera" : "Ingrandisci il radar"} style={{ position: "absolute", right: 14, bottom: 14, width: 44, height: 44, borderRadius: 22, border: `1px solid ${LINE}`, background: MIST, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 20, fontWeight: 600, lineHeight: 1, fontFamily: "'Inter',sans-serif" }}>{zoomed ? "−" : "+"}</button>
      </div>
      {/* 14.78: strati meteo sul disco */}
      <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        {[["rain", "Pioggia", "rain"], ["clouds", "Nuvole", "cloud"], ["sat", "Satellite", "globe"]].map(([k, l, ic]) => (
          <button key={k} onClick={() => toggleLay(k)} aria-pressed={!!lay[k]} title={LY.err[k] ? LY.err[k] : l} style={{ height: 34, padding: "0 11px", borderRadius: 17, border: lay[k] ? "none" : `1px solid ${LINE}`, background: lay[k] ? HONEY : "transparent", color: lay[k] ? INK : TXT, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 12.5, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", opacity: lay[k] && LY.err[k] ? .55 : 1 }}>
            <NavIcon name={ic} size={15} color={lay[k] ? INK : TXT} sw={2} />{l}{lay[k] && LY.err[k] ? " ✗" : ""}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        {layLabel && <span style={{ fontSize: 12, color: TXT2, fontWeight: 600, whiteSpace: "nowrap" }}>{layLabel}</span>}
        {LY.n > 1 && <button onClick={() => LY.setPlaying(p => !p)} aria-label={LY.playing ? "Pausa" : "Riproduci"} title={LY.playing ? "Pausa" : "Riproduci"} style={{ width: 34, height: 34, borderRadius: 17, border: `1px solid ${LINE}`, background: MIST, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 13 }}>{LY.playing ? "❚❚" : "▶"}</button>}
      </div>
      {lay.sat && km < 25 && <div style={{ marginTop: 6, fontSize: 12, color: TXT2 }}>Il satellite vede a ~4 km per pixel: con un raggio sotto i 25 km mostra poco. Allarga il raggio per vederlo bene.</div>}
      {/* 14.38: il pannello "adesso" e la pioggia delle prossime 6 ore */}
      {wx && (
        <div style={{ marginTop: 12, background: NIGHT2, border: `1px solid ${LINE}`, borderRadius: 22, padding: "14px 14px 12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 40, fontWeight: 300, letterSpacing: "-2px", lineHeight: 1, color: TXT }}>{wx.temp}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: TXT, display: "flex", alignItems: "center", gap: 6 }}><NavIcon name={skyIcon(wx.condition)} size={16} color="#fff" sw={2} />{skyLabel(wx.condition)} adesso</div>
              <div style={{ fontSize: 12, color: TXT2, fontWeight: 500 }}>max {wx.hi} · min {wx.lo}{wx.feels != null ? ` · percepita ${wx.feels}°` : ""}</div>
            </div>
          </div>
          {wx.rain6 && wx.rain6.length > 0 && <div style={{ marginTop: 12 }}><RainStrip rain6={wx.rain6} onOpen={onOpenCast} /></div>}
          <div style={{ display: "flex", gap: 8, marginTop: wx.rain6 && wx.rain6.length ? 0 : 12 }}>
            {[["Vento", `${wx.windKmh != null ? wx.windKmh + " km/h" : wx.wind}`], ["Onda", wx.sea ? wx.sea.wave : "—"], ["Mare", wx.sea ? (wx.sea.sst || wx.sea.state) : "—"], ["Cieli vicini", String(allWeather.length)]].map(([l, v]) => (
              <div key={l} style={{ flex: 1, minWidth: 0, background: MIST, borderRadius: 14, padding: "8px 10px" }}><div style={{ fontSize: 12, fontWeight: 700, color: TXT2 }}>{l}</div><div style={{ fontSize: 14, fontWeight: 700, color: TXT, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{v}</div></div>
            ))}
          </div>
        </div>
      )}
      {/* cielo toccato */}
      {sel
        ? <div ref={selRef} className="fade-up" onClick={() => onOpenPost && onOpenPost(sel)} style={{ marginTop: 12, borderRadius: 20, background: NIGHT2, padding: 12, display: "flex", gap: 12, alignItems: "center", boxShadow: `0 0 0 2px ${HONEY}, 0 10px 30px ${HONEY}33`, cursor: "pointer" }}>
            <div style={{ width: 72, height: 72, borderRadius: 14, overflow: "hidden", background: NIGHT3, flexShrink: 0 }}><img src={sel.thumb || sel.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /></div>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}><span onClick={e => { if (onOpenUser && !sel.mine) { e.stopPropagation(); onOpenUser(sel); } }} style={{ fontWeight: 700, fontSize: 15, color: TXT, cursor: onOpenUser && !sel.mine ? "pointer" : "default", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sel.user}</span>{sel.stars_rank > 0 && <span style={{ fontSize: 12, color: HONEY2, letterSpacing: ".04em" }}>{"★".repeat(sel.stars_rank)}</span>}</div>
              <div style={{ fontSize: 12.5, color: TXT }}><b>{sel.cond.replace(/^[^ ]+ /, "")}{sel.temp != null && Number.isFinite(sel.temp) ? ` · ${Math.round(sel.temp)}°` : ""}</b>{sel.dir ? ` · verso ${sel.dir.label}` : (sel.bearing != null ? ` · verso ${dirName(sel.bearing)}` : "")}</div>
              <div style={{ fontSize: 12, color: TXT2 }}>{sel.city} · {sel.dist} km · {agoText(sel.ts)}</div>
            </div>
            {selGroup && selGroup.items.length > 1 && <div onClick={e => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, flexShrink: 0 }}>{/* 14.24: più cieli nello stesso punto */}
              <button onClick={() => stepSel(-1)} aria-label="Cielo precedente in questo punto" style={{ width: 44, height: 30, border: "none", background: "none", cursor: "pointer", color: TXT, fontSize: 18, fontWeight: 700, lineHeight: 1 }}>‹</button>
              <span style={{ fontSize: 12, fontWeight: 700, color: TXT2, whiteSpace: "nowrap" }}>{selIdx + 1}/{selGroup.items.length}</span>
              <button onClick={() => stepSel(1)} aria-label="Cielo successivo in questo punto" style={{ width: 44, height: 30, border: "none", background: "none", cursor: "pointer", color: TXT, fontSize: 18, fontWeight: 700, lineHeight: 1 }}>›</button>
            </div>}
            <button onClick={e => { e.stopPropagation(); onOpenPost && onOpenPost(sel); }} title="Vai al cielo nel Feed" aria-label="Apri questo cielo nel Feed" style={{ width: 44, height: 44, borderRadius: 22, border: "none", background: HONEY, color: INK, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}><NavIcon name="chevron" size={20} color={INK} sw={2.4} /></button>
          </div>
        : <div style={{ textAlign: "center", color: TXT2, fontSize: 12, marginTop: 12 }}>Tocca un cielo per i dettagli · i cieli dello stesso punto stanno in cerchio · pizzica per zoomare</div>}
    </div>
  );
}

// ─── EVENTI ─────────────────────────────────────────────────────────────────
function EventiScreen({ events, km, setKm, onOpenRadar, onOpen, userName, myUid, isAdmin, onEditEnds, focusId, onOpenPhoto, me, view, onView }) {
  const [rg, setRg] = useState(false);   // 14.39
  const sevColor = { Alta: "#FF8A8A", Media: "#FFC46B", Bassa: "#7CE0A9" };   // 14.38: toni leggibili sul notte
  const [inf, setInf] = useState(false);
  const setView = v => onView && onView(v);   // Eventi meteo | Eventi social — la vista vive in AppInner (13.9)
  const alive = events.filter(eventAlive);   // 14.83: stessa regola del Radar
  const visible = alive.filter(e =>
    (inf || e.dist <= km) &&
    ((view === "social") === ((e.kind || "meteo") === "social")))
    .slice().sort((a, b) => evWhen(a) - evWhen(b) || new Date(b.ts || 0) - new Date(a.ts || 0));   // 15.13: per data dell'evento, il più vicino in alto
  const avaOf = name => (PEOPLE.find(p => p.name === name) || {}).ava || null;
  return (
    <div className="scr" style={{ flex: 1, overflowY: "auto", background: BODY, padding: "14px 14px" }}>
      <div style={{ margin: "-14px -14px 12px", padding: "0 16px 12px", background: NIGHT }}><div style={{ display: "flex", gap: 4, padding: 4, borderRadius: 16, background: NIGHT2, border: `1px solid ${LINE}` }}>{/* 14.38 */}
        {[["meteo", "Meteo", "rain"], ["social", "Social", "bee"]].map(([id, label, ic]) => (
          <button key={id} onClick={() => setView(id)} aria-pressed={view === id} style={{ flex: 1, height: 44, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 12, border: "none", background: view === id ? HONEY : "transparent", color: view === id ? INK : TXT2, fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}><NavIcon name={ic} size={16} color={view === id ? INK : TXT2} sw={2} />{label}</button>
        ))}
      </div></div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, position: "relative" }}>
        <span style={{ fontSize: 12, color: TXT2, fontWeight: 500 }}>{`${visible.length} eventi ${view === "social" ? "social" : "meteo"} ${inf ? "in tutto il mondo" : `entro ${km} km`}`}</span>
        {setKm ? <RaggioPill km={inf ? "∞" : km} open={rg} onClick={() => setRg(v => !v)} /> : <WorldBtn on={inf} onClick={() => setInf(v => !v)} h={28} />}{/* 14.39 */}
      </div>
      {rg && <RaggioMenu km={km} setKm={setKm} count={visible.length} countLabel="eventi" worldOn={inf} onToggleWorld={() => setInf(v => !v)} onOpenRadar={onOpenRadar} onClose={() => setRg(false)} />}
      {view === "social" && <SocialMap events={visible} me={me} onPick={onOpen} />}
      {visible.length === 0 && (   /* 14.33: stato vuoto con un'azione */
        <div style={{ background: CARD, border: `1px solid ${LINE}`, borderRadius: 22, padding: "30px 20px 24px", textAlign: "center", color: TXT2, marginBottom: 12 }}>
          <div style={{ marginBottom: 8, display: "flex", justifyContent: "center" }}><NavIcon name={view === "social" ? "groups" : "beecast"} size={36} color={TXT} sw={1.7} /></div>
          <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 17, color: TXT, marginBottom: 4 }}>{inf ? `Nessun evento ${view === "social" ? "social" : "meteo"} nel mondo, per ora` : `Nessun evento ${view === "social" ? "social" : "meteo"} entro ${km} km`}</div>
          <div style={{ fontSize: 13.5, lineHeight: 1.45, marginBottom: 14 }}>{view === "social" ? "Allarga lo sguardo, oppure crea tu il primo con il tasto Nuovo in alto." : "Nessuna segnalazione attiva vicino a te: buon segno. Con il tasto Nuovo in alto puoi segnalarne una."}</div>
          {!inf && <button onClick={() => setInf(true)} style={{ height: 44, padding: "0 18px", borderRadius: 22, border: "none", background: HBLUE, color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Mostra tutto il mondo</button>}
        </div>
      )}
      {visible.map(e => view === "social" ? <SocialEventCard key={e.id} e={e} onOpen={onOpen} focused={e.id === focusId} canEdit={!!(isAdmin || (e.uid ? (myUid && e.uid === myUid) : e.user === userName))} onEdit={onEditEnds} /> : (
        <div key={e.id} id={"event-" + e.id} className="fade-up" onClick={() => onOpen(e)} style={{ background: NIGHT2, borderRadius: 22, padding: 12, marginBottom: 10, border: `1px solid ${e.id === focusId ? "rgba(79,139,255,.7)" : LINE}`, boxShadow: e.id === focusId ? "0 0 0 3px rgba(79,139,255,.18), 0 14px 34px rgba(79,139,255,.15)" : "none", cursor: "pointer", transition: "box-shadow .3s" }}>{/* 14.38: card meteo */}
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ width: 54, alignSelf: "stretch", minHeight: 72, borderRadius: 16, background: "rgba(36,87,214,.22)", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, flexShrink: 0, border: `1px solid ${sevColor[e.sev] ? sevColor[e.sev] + "66" : "rgba(79,139,255,.3)"}` }}>
              <NavIcon name={evIcon(e)} size={24} color={sevColor[e.sev] || "#9CC1FF"} sw={1.9} />
              {e.sev && <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".06em", color: sevColor[e.sev] || "#9CC1FF" }}>{(e.sev || "").toUpperCase()}</div>}
            </div>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#9CC1FF", letterSpacing: ".06em", textTransform: "uppercase" }}>{e.cat ? e.cat.replace(/^[^ ]+ /, "") : "Segnalazione meteo"}</div>
              <div data-notr="1" style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 17, color: TXT, lineHeight: 1.2 }}><span data-notr="1">{e.title}</span></div>
              <div style={{ fontSize: 12.5, color: TXT2 }}>{e.time}{e.ends ? ` · fino al ${e.ends.split("-").reverse().join("/")}` : ""}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, color: TXT2 }}><NavIcon name="pin" size={13} color={TXT2} /> <span data-notr="1">{e.place}</span>{e.dist != null && e.dist < 999 ? ` · ${e.dist} km` : ""}</div>
            </div>
            {e.img && <button onClick={ev => { ev.stopPropagation(); onOpenPhoto && onOpenPhoto({ img: e.img, caption: `${e.title}${e.place ? " · " + e.place : ""}` }); }} title="Apri la foto" style={{ padding: 0, border: "none", borderRadius: 14, overflow: "hidden", background: "#000", cursor: "pointer", width: 64, height: 84, flexShrink: 0 }}>
              <img src={e.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            </button>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
            <NavIcon name="bee" size={14} color={HONEY2} sw={1.8} />
            <span style={{ flex: 1, fontSize: 12, color: TXT2 }}>segnalato da <b style={{ color: TXT }}>{e.user}</b></span>
            <ShareBtn e={e} />
            {(isAdmin || (e.uid ? (myUid && e.uid === myUid) : e.user === userName)) && <button onClick={ev => { ev.stopPropagation(); onEditEnds(e); }} title="Modifica evento" style={{ background: MIST, border: "none", borderRadius: 10, cursor: "pointer", padding: 7, display: "flex" }}><NavIcon name="edit" size={16} color={TXT} sw={1.9} /></button>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── CONTATTI ──────────────────────────────────────────────────────────────
function ContattiScreen({ contacts, groups, km, setKm, onOpenRadar, onChat, onOpenGroup, onOpenPlace, onOpenPlaceEvents, people, favs, toggleFav, nearPlaces, onOpenUser, onOpenSelf, worldOn, onToggleWorld, worldPlaces, contactDist, isAdminG, onEditGroup, following, onFollowUser, placeFavs, onTogglePlaceFav, onlineCount }) {
  const [favQ, setFavQ] = useState("");
  const [q, setQ] = useState("");
  const [sub, setSub] = useState("contatti"); // "contatti" | "preferiti"
  const [rg, setRg] = useState(false);   // 14.39: menu del Raggio
  const ql = q.trim().toLowerCase();
  const inf = !!worldOn;
  const inRange = c => c.me || inf || (contactDist && contactDist[c.id] !== undefined && contactDist[c.id] <= km);
  const list = contacts.filter(inRange)
    .filter(c => !ql || c.name.toLowerCase().includes(ql) || c.city.toLowerCase().includes(ql))
    .slice().sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0) || a.name.localeCompare(b.name, "it"));
  const nearShown = (nearPlaces || []).filter(p => p.dist <= km);
  const places = (inf
    ? [...nearShown, ...(worldPlaces || []).filter(w => !nearShown.some(x => x.name === w.name))]   // il Mondo si AGGIUNGE ai vicini
    : nearShown)
    .slice().sort((a, b) => inf ? a.name.localeCompare(b.name, "it") : a.dist - b.dist);
  const fmt = d => (d % 1 === 0 ? String(d) : String(d).replace(".", ",")) + " km";
  const favList = (people || []).filter(p => isFol(following, p));
  const followedPlaces = (placeFavs || []).map(nm =>
    (nearPlaces || []).find(x => x.name === nm) || (worldPlaces || []).find(x => x.name === nm) || { name: nm, dist: null });
  const FavRow = ({ p }) => {
    const on = isFol(following, p);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", borderBottom: `1px solid ${LINE}` }}>
        <div onClick={() => onOpenUser && onOpenUser(p)} style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, minWidth: 0, cursor: "pointer" }}>
          <UserAvatar src={p.ava} size={50} stars={beeStars(p.postsCount)} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div data-notr="1" style={{ fontSize: 16, fontWeight: 600, color: TXT }}><span data-notr="1">{p.name}</span></div>
            <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13, color: TXT2 }}><NavIcon name="pin" size={13} color={TXT2} /> <span data-notr="1">{p.city}</span></div>
          </div>
        </div>
        <button onClick={() => onFollowUser && onFollowUser(p)} style={{ background: "none", border: "none", cursor: "pointer" }}><NavIcon name={on ? "starFill" : "star"} size={26} color={on ? STAR : TXT2} /></button>
      </div>
    );
  };
  return (
    <div className="scr" style={{ flex: 1, overflowY: "auto", background: BODY }}>{/* 14.6 */}
      <div style={{ padding: "4px 16px 12px", background: NIGHT, display: "flex", flexDirection: "column", gap: 10 }}>{/* 14.38 */}
        <div style={{ display: "flex", gap: 4, padding: 4, borderRadius: 16, background: NIGHT2, border: `1px solid ${LINE}` }}>
          {[["contatti", "BeePaper"], ["preferiti", "Seguiti"], ["gruppi", "Gruppi"]].map(([id, label]) => (
            <button key={id} onClick={() => setSub(id)} aria-pressed={sub === id} style={{ flex: 1, height: 44, borderRadius: 12, border: "none", background: sub === id ? HONEY : "transparent", color: sub === id ? INK : TXT2, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{label}</button>
          ))}
        </div>
        {sub === "contatti" && <div style={{ display: "flex", alignItems: "center", gap: 10, height: 46, padding: "0 8px 0 14px", borderRadius: 23, background: NIGHT2, border: `1px solid ${LINE}` }}>
          <NavIcon name="search" size={18} color={TXT2} sw={2.4} />
          <input value={q} onChange={e => setQ(e.target.value)} type="search" aria-label="Cerca api, luoghi e città" placeholder={inf ? "Cerca in tutto il mondo…" : "Cerca api, luoghi, città"} style={{ flex: 1, minWidth: 0, minHeight: 44, border: "none", outline: "none", background: "none", fontSize: 14, color: "#fff", fontFamily: "'Inter',sans-serif" }} />
          {q && <button onClick={() => setQ("")} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", padding: 0 }}><NavIcon name="close" size={15} color={TXT2} sw={2.2} /></button>}
          {setKm ? <RaggioPill km={inf ? "∞" : km} open={rg} onClick={() => setRg(v => !v)} /> : <WorldBtn on={inf} onClick={onToggleWorld} h={30} />}{/* 14.39 */}
        </div>}
      </div>
      {rg && <RaggioMenu km={km} setKm={setKm} count={list.filter(c => !c.me).length} countLabel="api" worldOn={inf} onToggleWorld={onToggleWorld} onOpenRadar={onOpenRadar} onClose={() => setRg(false)} />}
      <div style={{ display: "none" }}>
        {[].map(([id, label]) => (
          <button key={id} onClick={() => setSub(id)} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 0 8px", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 16, color: sub === id ? TXT : TXT2, borderBottom: `3px solid ${sub === id ? ACCENT : "transparent"}` }}>{label}</button>
        ))}
      </div>

      {sub === "preferiti" ? (
        <div style={{ margin: 16, background: CARD, borderRadius: 18, boxShadow: "0 4px 14px rgba(18,60,107,.08)", overflow: "hidden", paddingBottom: 6 }}>
          <div style={{ padding: "10px 16px 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: CARD, borderRadius: 12, padding: "9px 12px", border: `1px solid ${LINE}` }}>
              <NavIcon name="search" size={17} color={TXT2} />
              <input value={favQ} onChange={e => setFavQ(e.target.value)} placeholder="Cerca tra le api…" style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: 14, color: TXT, fontFamily: "'Inter',sans-serif" }} />
              {favQ && <button onClick={() => setFavQ("")} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", padding: 0 }}><NavIcon name="close" size={16} color={TXT2} sw={2.2} /></button>}
            </div>
          </div>
          <div style={{ padding: "14px 16px 8px", fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>Api che segui ({favList.length})</div>
          {favList.length === 0 ? <div style={{ padding: "20px 16px", color: TXT2, fontSize: 14 }}>Non segui ancora nessuna ape — trovale nella lista sotto.</div> : favList.map(p => <FavRow key={p.id} p={p} />)}
          <div style={{ padding: "18px 16px 8px", fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>Luoghi che segui ({followedPlaces.length})</div>
          {followedPlaces.length === 0 ? <div style={{ padding: "4px 16px 14px", color: TXT2, fontSize: 13.5 }}>Nessun luogo seguito — tocca la stella sui luoghi in BeePaper.</div> : followedPlaces.map(pl => (
            <div key={pl.name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderBottom: `1px solid ${LINE}` }}>
              <div onClick={() => onOpenPlace(pl)} style={{ flex: 1, minWidth: 0, cursor: "pointer" }}>
                <div data-notr="1" style={{ fontSize: 16, fontWeight: 600, color: TXT }}><span data-notr="1">{pl.name}</span></div>
                {pl.dist != null && <div style={{ fontSize: 12.5, color: TXT2, display: "flex", alignItems: "center", gap: 4 }}><NavIcon name="pin" size={12} color={TXT2} sw={2.2} />{pl.dist} km da te</div>}
              </div>
              <button onClick={() => onTogglePlaceFav(pl.name)} style={{ background: "none", border: "none", cursor: "pointer" }}><NavIcon name="starFill" size={24} color={STAR} /></button>
            </div>
          ))}
          <div style={{ padding: "18px 16px 8px", fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>Tutti gli utenti</div>
          {(people || []).filter(p => !favQ.trim() || (p.name || "").toLowerCase().includes(favQ.trim().toLowerCase()) || (p.city || "").toLowerCase().includes(favQ.trim().toLowerCase())).map(p => <FavRow key={p.id} p={p} />)}
        </div>
      ) : sub === "gruppi" ? (
        <div style={{ margin: 16, background: CARD, borderRadius: 18, boxShadow: "0 4px 14px rgba(18,60,107,.08)", overflow: "hidden", paddingBottom: 6 }}>
          <div style={{ padding: "14px 16px 8px", fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>I tuoi gruppi ({(groups || []).length})</div>
          {(!groups || groups.length === 0)
            ? <div style={{ padding: "26px 16px", color: TXT2, fontSize: 14, textAlign: "center" }}>Nessun gruppo ancora.<br />Creane uno con il + in alto a destra.</div>
            : groups.map(g => (
              <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 16px", borderBottom: `1px solid ${LINE}` }}>
                {(isAdminG || g.mine) && <button onClick={() => onEditGroup(g)} title="Modifica gruppo" style={{ background: "none", border: "none", cursor: "pointer", padding: 2, display: "flex", flexShrink: 0 }}><NavIcon name="edit" size={16} color={TXT} sw={1.9} /></button>}
                <div onClick={() => onOpenGroup(g)} style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, cursor: "pointer", minWidth: 0 }}>
                <div style={{ width: 50, height: 50, borderRadius: "50%", background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="groups" size={26} color={TXT} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div data-notr="1" style={{ fontSize: 16, fontWeight: 600, color: TXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span data-notr="1">{g.name}</span></div>
                  <div style={{ fontSize: 12.5, color: TXT2, marginTop: 1 }}>{g.members.length} membri · {g.members.slice(0, 3).map(id => ((contacts || []).find(c => c.id === id) || {}).name || "").filter(Boolean).join(", ")}{g.members.length > 3 ? "…" : ""}</div>
                </div>
                <NavIcon name="chevron" size={18} color={TXT2} sw={2} />
              </div>
              </div>
            ))}
        </div>
      ) : (
        <>

      {/* luoghi vicini come chip: tocca = chat del luogo · ★ segui · 📅 eventi */}
      {!ql && (places.length > 0 || inf) && (
        <div style={{ padding: "14px 0 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px 8px" }}><div style={{ fontSize: 15, fontWeight: 700, color: TXT }}>Dove brilla l'alveare</div><div style={{ fontSize: 12, fontWeight: 600, color: TXT2 }}>{inf ? "tutto il mondo" : `entro ${km} km`}</div></div>
          <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 16px 4px", scrollbarWidth: "none" }}>{/* 14.38: luoghi come card */}
            {places.map((p, i) => { const on = (placeFavs || []).includes(p.name); const SK = ["linear-gradient(170deg,#0B1A3F,#2B3F7A 45%,#E88A7A 80%,#F6C98B)", "linear-gradient(180deg,#1C7BD8,#59B6F0 60%,#B8E4FA)", "linear-gradient(180deg,#2E1F5E,#C04A6E 55%,#F2A65A)", "linear-gradient(180deg,#5B6B8C,#9AA7BE 50%,#D9DEE8)", "linear-gradient(180deg,#0E2A5C,#1F4C9E 50%,#8FC1EC)"]; return (
              <div key={p.id || p.name} onClick={() => onOpenPlace(p)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpenPlace(p); } }} aria-label={`Apri ${p.name}`} style={{ position: "relative", flex: "0 0 124px", height: 128, borderRadius: 18, overflow: "hidden", background: SK[i % SK.length], cursor: "pointer" }}>{/* 14.45: tutta la card */}
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(5,10,30,.9), rgba(5,10,30,0) 60%)" }} />
                <button onClick={e => { e.stopPropagation(); onTogglePlaceFav && onTogglePlaceFav(p.name); }} title="Segui questo luogo" aria-pressed={on} style={{ position: "absolute", top: 4, left: 4, width: 44, height: 44, borderRadius: "50%", background: "rgba(0,0,0,.35)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name={on ? "starFill" : "star"} size={14} color={on ? HONEY : "#fff"} sw={2} /></button>
                {p.dist != null && <span style={{ position: "absolute", top: 8, right: 8, fontSize: 12, fontWeight: 700, color: "#fff", background: "rgba(0,0,0,.4)", padding: "3px 7px", borderRadius: 999 }}>{fmt(p.dist)}</span>}
                <button onClick={e => { e.stopPropagation(); onOpenPlace(p); }} tabIndex={-1} style={{ position: "absolute", left: 0, right: 0, bottom: 0, minHeight: 44, padding: "0 10px 9px", background: "none", border: "none", cursor: "pointer", textAlign: "left", color: "#fff", fontFamily: "'Inter',sans-serif" }}>
                  <div data-notr="1" style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><span data-notr="1">{p.name}</span></div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: "rgba(255,255,255,.75)", marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>{p.events > 0 ? <span onClick={ev => { ev.stopPropagation(); onOpenPlaceEvents(p); }} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><NavIcon name="calendar" size={11} color="rgba(255,255,255,.85)" sw={2.2} />{p.events} {p.events === 1 ? "evento" : "eventi"}</span> : "chat del posto"}</div>
                </button>
              </div>
            ); })}
          </div>
        </div>
      )}

      {!ql && <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 16px 8px" }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>Le api</div>
        <div style={{ fontSize: 12, color: TXT2, display: "flex", alignItems: "center", gap: 6 }}>{contacts.length} nell'alveare{onlineCount != null ? <><span style={{ width: 7, height: 7, borderRadius: "50%", background: "#4ADE80", boxShadow: "0 0 0 3px rgba(74,222,128,.25)" }} /><b style={{ color: TXT }}>{onlineCount} in volo</b></> : null}</div>
      </div>}
      {list.length === 0
        ? <div style={{ margin: "8px 16px 16px", background: CARD, border: `1px solid ${LINE}`, borderRadius: 22, padding: "30px 20px 24px", textAlign: "center", color: TXT2 }}>{/* 14.33: stato vuoto con un'azione */}
            <div style={{ marginBottom: 8, display: "flex", justifyContent: "center" }}><NavIcon name="contatti" size={36} color={TXT} sw={1.7} /></div>
            <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 17, color: TXT, marginBottom: 4 }}>{ql ? `Nessuna ape per «${q.trim()}»` : inf ? "Nessuna ape nel mondo, per ora" : `Nessuna ape entro ${km} km`}</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.45, marginBottom: 14 }}>{ql ? "Prova con il nome o la città scritti per esteso." : "Allarga il raggio o guarda tutto il mondo: le api non mancano."}</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
              {ql && <button onClick={() => setQ("")} style={{ height: 44, padding: "0 18px", borderRadius: 22, border: `1.5px solid ${HONEY}`, background: CARD, color: TXT, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Cancella la ricerca</button>}
              {!inf && onToggleWorld && <button onClick={onToggleWorld} style={{ height: 44, padding: "0 18px", borderRadius: 22, border: "none", background: HBLUE, color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Mostra tutto il mondo</button>}
            </div>
          </div>
        : <div style={{ padding: "0 16px 16px", display: "flex", flexDirection: "column", gap: 8 }}>{list.map(c => { const st = beeStars(c.postsCount); const on = isFol(following, c); return (
          <div key={c.id} onClick={() => c.me ? (onOpenSelf && onOpenSelf()) : (onOpenUser && onOpenUser(c))} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 20, background: NIGHT2, cursor: "pointer", border: `1px solid ${c.me ? HONEY + "88" : LINE}` }}>{/* 14.38 */}
            <span style={{ borderRadius: "50%", padding: 2, background: on ? `linear-gradient(135deg, ${HONEY}, #FF7A59)` : "transparent" }}><UserAvatar src={c.ava} size={46} stars={0} ring={!on} /></span>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}><span data-notr="1" style={{ fontWeight: 700, fontSize: 15, color: TXT, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><span data-notr="1">{c.name}</span></span>{st > 0 && <span style={{ fontSize: 12, color: HONEY2, letterSpacing: ".04em", flexShrink: 0 }}>{"★".repeat(st)}</span>}{c.me && <span style={{ height: 18, padding: "0 7px", borderRadius: 9, background: MIST, color: TXT, fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", flexShrink: 0 }}>TU</span>}</div>
              <div style={{ fontSize: 12.5, color: TXT2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleCase(c.city)}{c.postsCount != null ? ` · ${c.postsCount} ${c.postsCount === 1 ? "cielo" : "cieli"}` : ""} · {beeRank(c.postsCount)}</div>
            </div>
            {!c.me && onFollowUser && <button onClick={e => { e.stopPropagation(); onFollowUser(c); }} aria-pressed={isFol(following, c)} style={{ height: 44, padding: "0 14px", borderRadius: 22, border: on ? `1px solid ${LINE}` : "none", background: on ? "transparent" : HONEY, color: on ? TXT : INK, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 12, cursor: "pointer", flexShrink: 0 }}>{on ? "Seguito" : "Segui"}</button>}
            {!c.me && <button onClick={e => { e.stopPropagation(); onChat(c); }} title="Chat" aria-label={`Scrivi a ${c.name}`} style={{ width: 44, height: 44, borderRadius: 22, background: MIST, border: `1px solid ${LINE}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="comment" size={18} color={TXT} sw={2} /></button>}
            {c.me && <NavIcon name="chevron" size={18} color={TXT2} sw={2.2} />}
          </div>
        ); })}</div>}
      </>
      )}
    </div>
  );
}

// ─── CREA GRUPPO ──────────────────────────────────────────────────────────────
function CreateGroupModal({ contacts, onCreate, onClose }) {
  const dlg = useDialog(onClose, "Nuovo gruppo");
  const [name, setName] = useState("");
  const [sel, setSel] = useState([]);
  const toggle = id => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const submit = () => { if (!name.trim() || sel.length === 0) return; onCreate({ name: name.trim(), members: sel }); };
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(20,40,65,.5)", display: "flex", alignItems: "flex-end", zIndex: 50 }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ width: "100%", background: CARD, borderRadius: "20px 20px 0 0", padding: "20px 16px 24px", maxHeight: "78%", display: "flex", flexDirection: "column" }}>
        <div style={{ fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 14 }}>Nuovo gruppo</div>
        <input placeholder="Nome del gruppo" value={name} onChange={e => setName(e.target.value)} style={{ background: BODY, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "12px 14px", fontSize: 14, color: TXT, outline: "none", marginBottom: 14 }} />
        <div style={{ fontSize: 12, fontWeight: 600, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Seleziona i membri ({sel.length}) · tu sei incluso automaticamente</div>
        <div style={{ flex: 1, overflowY: "auto", marginBottom: 14 }}>
          {contacts.filter(c => !c.me).length === 0 ? <div style={{ color: TXT2, fontSize: 14, padding: "10px 0" }}>Servono altri utenti registrati per formare un gruppo.</div> : contacts.filter(c => !c.me).map(c => {
            const on = sel.includes(c.id);
            return (
              <div key={c.id} onClick={() => toggle(c.id)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 4px", cursor: "pointer", borderBottom: `1px solid ${LINE}` }}>
                <UserAvatar src={c.ava} size={42} />
                <div style={{ flex: 1 }}><div data-notr="1" style={{ fontWeight: 600, color: TXT }}>{c.name}</div><div data-notr="1" style={{ fontSize: 12, color: TXT2 }}><span data-notr="1">{c.city}</span></div></div>
                <div style={{ width: 24, height: 24, borderRadius: 7, border: `2px solid ${on ? HONEY : LINE}`, background: on ? HBLUE : NIGHT3, display: "flex", alignItems: "center", justifyContent: "center" }}>{on && <NavIcon name="check" size={14} color="#fff" sw={3} />}</div>
              </div>
            );
          })}
        </div>
        <button onClick={submit} disabled={!name.trim() || sel.length === 0} style={{ padding: 14, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif", opacity: (!name.trim() || sel.length === 0) ? .5 : 1 }}>Crea gruppo</button>
      </div>
    </div>
  );
}

// ─── CHAT 1-A-1 ───────────────────────────────────────────────────────────────
function ChatView({ contact, msgs, onSend, onBack, group, contacts, onUpdateGroup, onDeleteMsg, onClearChat }) {
  const who = group ? `il gruppo “${group.name}”` : contact.public ? "la chat pubblica" : contact.name.split(" ")[0];   // 14.20: le conferme dicono con chi
  const clearAll = () => { if (window.confirm(`Svuotare la conversazione con ${who}?\nI messaggi saranno eliminati per entrambi.`)) onClearChat(); };
  const askDelete = m => { if (window.confirm(`Eliminare il messaggio «${String(m.text || "").slice(0, 60)}${String(m.text || "").length > 60 ? "…" : ""}»?`)) onDeleteMsg(m); };
  const [text, setText] = useState("");
  const [manage, setManage] = useState(false);
  const ref = useRef(null);
  const reduceMotion = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; } };
  useEffect(() => { ref.current?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth" }); }, [msgs]);
  const dlg = useDialog(() => setManage(false), "Membri del gruppo", manage);   // il foglio nasce dopo: l'hook si attiva quando `manage` è vero
  const send = async () => {   // 15.15: se l'invio non riesce (false) il testo torna nella casella, salvo che l'ape stia già scrivendo altro
    const message = text.trim(); if (!message) return;
    setText("");
    if ((await onSend(message)) === false) setText(now => now || message);
  };
  const members = group ? group.members.map(id => (contacts || []).find(c => c.id === id)).filter(Boolean) : [];
  const toggleMember = id => {
    const m = group.members.includes(id) ? group.members.filter(x => x !== id) : [...group.members, id];
    onUpdateGroup(group.id, m);
  };
  return (
    <>
      <Header title={<span style={{ display: "inline-flex", alignItems: "center", gap: 10, maxWidth: "100%" }}>{/* 14.37: avatar, nome e città in testata */}
          {contact.public ? <span style={{ width: 38, height: 38, borderRadius: "50%", background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="globe" size={20} color={HONEY2} sw={1.9} /></span> : group ? <span style={{ width: 38, height: 38, borderRadius: "50%", background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="groups" size={20} color={HONEY2} sw={1.9} /></span> : <UserAvatar src={contact.ava} size={38} ring={false} />}
          <span style={{ minWidth: 0, textAlign: "left", lineHeight: 1.1 }}><span style={{ display: "block", fontSize: 16, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{group ? group.name : contact.public ? contact.name : contact.name.split(" ")[0]}</span>{(contact.city || contact.sub || group) && <span style={{ display: "block", fontSize: 12, fontWeight: 500, color: TXT2, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{group ? `${group.members.length} api` : contact.city || contact.sub}</span>}</span>
        </span>} left={<button onClick={onBack} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", width: 44, height: 44, margin: "0 -8px" }}><NavIcon name="back" size={26} color="#fff" /></button>} right={<span style={{ display: "flex", alignItems: "center", gap: 6 }}>{onClearChat && <button onClick={clearAll} title="Svuota la conversazione" aria-label="Svuota la conversazione" style={{ background: MIST, border: `1px solid ${LINE}`, width: 44, height: 44, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="trash" size={16} color="#fff" sw={2} /></button>}</span>} />

      {/* banner chat pubblica */}
      {contact.public && (
        <div style={{ background: CARD, borderBottom: `1px solid ${LINE}`, padding: "10px 14px", flexShrink: 0, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="globe" size={18} color={HONEY2} /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: TXT }}>Chat pubblica · visibile a tutti</div>
            {contact.sub && <div style={{ fontSize: 12, color: TXT2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{contact.sub}</div>}
          </div>
        </div>
      )}

      {/* barra membri del gruppo */}
      {group && (
        <div style={{ background: CARD, borderBottom: `1px solid ${LINE}`, padding: "10px 12px", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, overflowX: "auto" }}>
            {members.map(m => (
              <div key={m.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, minWidth: 56 }}>
                <UserAvatar src={m.ava} size={36} />
                <span style={{ fontSize: 12, color: TXT2, maxWidth: 56, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name.split(" ")[0]}</span>
              </div>
            ))}
            <button onClick={() => setManage(true)} aria-label="Gestisci i membri del gruppo" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, minWidth: 56, minHeight: 44, background: "none", border: "none", cursor: "pointer" }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: MIST, border: `1.5px dashed ${HONEY}66`, display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="plus" size={18} color={TXT} sw={2.2} /></div>
              <span style={{ fontSize: 12, color: TXT, fontWeight: 600 }}>Gestisci</span>
            </button>
          </div>
        </div>
      )}

      <div role="log" aria-live="polite" aria-label="Messaggi" style={{ flex: 1, overflowY: "auto", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10, background: BODY }}>
        {msgs.length === 0 && (   /* 14.20: stato vuoto */
          <div style={{ margin: "auto 0", background: CARD, border: `1px solid ${LINE}`, borderRadius: 18, padding: "26px 18px", textAlign: "center", color: TXT2 }}>
            <div style={{ marginBottom: 8, display: "flex", justifyContent: "center" }}><NavIcon name="comment" size={34} color={TXT} sw={1.8} /></div>
            <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 17, color: TXT, marginBottom: 4 }}>{contact.public ? "Nessun messaggio, per ora" : group ? `Il gruppo “${group.name}” è appena nato` : `Ancora niente con ${who}`}</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.45 }}>{contact.public ? "Racconta com'è il cielo qui adesso: lo leggono tutte le api del posto." : "Scrivi il primo messaggio qui sotto."}</div>
          </div>
        )}
        {msgs.map((m, mi) => (
          <div key={m.id} style={{ display: "flex", flexDirection: "column", alignItems: m.me ? "flex-end" : "flex-start" }} onContextMenu={e => { if (onDeleteMsg) { e.preventDefault(); askDelete(m); } }}>
            {!m.me && (group || contact.public) && m.who && <span data-notr="1" style={{ fontSize: 12, color: TXT, fontWeight: 600, margin: "0 0 2px 6px" }}>{m.who}</span>}
            <div style={{ maxWidth: "78%", background: m.me ? `linear-gradient(135deg, ${HONEY}, #E89A1C)` : NIGHT3, color: m.me ? INK : TXT, borderRadius: m.me ? "18px 18px 6px 18px" : "18px 18px 18px 6px", padding: "10px 13px", fontSize: 15.5, lineHeight: 1.4, fontWeight: m.me ? 500 : 400, overflowWrap: "anywhere" }}>{/* 14.37 */}<span data-notr="1">{m.text}</span><div style={{ fontSize: 12, opacity: .75, marginTop: 4, display: "flex", gap: 6, justifyContent: "flex-end", alignItems: "center", fontWeight: 600 }}>{m.time}{m.me && !group && !contact.public && <span title={m.readAt ? "Letto" : m.deliveredAt ? "Consegnato" : "Inviato"} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><span style={{ fontWeight: 700, letterSpacing: "-1px", fontSize: 12, color: m.readAt ? "#7A4A00" : INK, opacity: (m.readAt || m.deliveredAt) ? 1 : .6 }}>{(m.readAt || m.deliveredAt) ? "✓✓" : "✓"}</span>{mi === msgs.length - 1 && <span style={{ fontSize: 12, fontWeight: 700 }}>{m.readAt ? "Letto" : m.deliveredAt ? "Consegnato" : "Inviato"}</span>}</span>}{onDeleteMsg && m.me && <button onClick={e => { e.stopPropagation(); askDelete(m); }} aria-label="Elimina il messaggio" title="Elimina" style={{ cursor: "pointer", opacity: .7, display: "inline-flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, margin: "-10px -12px -10px -4px", background: "none", border: "none", color: "inherit" }}><NavIcon name="trash" size={13} color={m.me ? INK : TXT2} sw={2} /></button>}</div></div>
          </div>
        ))}
        <div ref={ref} />
      </div>
      <div style={{ padding: "10px 14px", paddingBottom: "calc(10px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", background: NIGHT, borderTop: `1px solid ${LINE}`, display: "flex", gap: 8, alignItems: "flex-end", flexShrink: 0 }}>{/* 14.37: compositore a pillola */}
        <textarea rows={1} onFocus={() => setTimeout(() => ref.current?.scrollIntoView({ behavior: "auto" }), 350)} placeholder={`Scrivi a ${group ? group.name : contact.public ? "tutti" : contact.name.split(" ")[0]}…`} aria-label="Messaggio" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} style={{ flex: 1, background: NIGHT3, border: `1px solid ${LINE}`, borderRadius: 22, padding: "12px 16px", minHeight: 46, fontSize: 16, resize: "none", outline: "none", color: TXT, lineHeight: 1.35 }} />
        <button onClick={send} aria-label="Invia il messaggio" title="Invia" style={{ width: 46, height: 46, borderRadius: "50%", background: text.trim() ? HONEY : NIGHT3, border: text.trim() ? "none" : `1px solid ${LINE}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "background .15s" }}><NavIcon name="send" size={18} color={text.trim() ? INK : TXT2} sw={2} /></button>
      </div>

      {/* gestione membri */}
      {manage && group && (
        <div onClick={() => setManage(false)} style={{ position: "absolute", inset: 0, background: "rgba(20,40,65,.5)", display: "flex", alignItems: "flex-end", zIndex: 60 }}>
          <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ width: "100%", background: CARD, borderRadius: "20px 20px 0 0", padding: "20px 16px 24px", maxHeight: "78%", display: "flex", flexDirection: "column" }}>
            <div style={{ fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 4 }}>Membri di “{group.name}”</div>
            <div style={{ fontSize: 12, color: TXT2, marginBottom: 14 }}>Tocca per aggiungere o rimuovere dai contatti</div>
            <div style={{ flex: 1, overflowY: "auto" }}>
              {(contacts || []).length === 0 ? <div style={{ color: TXT2, fontSize: 14 }}>Nessun contatto disponibile.</div> : (contacts || []).map(c => {
                const on = group.members.includes(c.id);
                return (
                  <button key={c.id} onClick={() => toggleMember(c.id)} role="checkbox" aria-checked={on} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "9px 4px", minHeight: 56, cursor: "pointer", borderBottom: `1px solid ${LINE}`, background: "none", border: "none", textAlign: "left", fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
                    <UserAvatar src={c.ava} size={42} />
                    <div style={{ flex: 1 }}><div data-notr="1" style={{ fontWeight: 600, color: TXT }}>{c.name}</div><div data-notr="1" style={{ fontSize: 12, color: TXT2 }}><span data-notr="1">{c.city}</span></div></div>
                    <div aria-hidden="true" style={{ width: 24, height: 24, borderRadius: 7, border: `2px solid ${on ? HONEY : LINE}`, background: on ? HBLUE : NIGHT3, display: "flex", alignItems: "center", justifyContent: "center" }}>{on && <NavIcon name="check" size={14} color="#fff" sw={3} />}</div>
                  </button>
                );
              })}
            </div>
            <button onClick={() => setManage(false)} style={{ marginTop: 14, padding: 13, minHeight: 46, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Chiudi</button>
          </div>
        </div>
      )}
    </>
  );
}

// ─── CAMERA / POST ────────────────────────────────────────────────────────────
// Temperatura attuale nel punto dello scatto (Open-Meteo, ~1 km di precisione)
const fetchTempAt = async (lat, lng, atMs = null) => {
  try {
    // 14.29: con `atMs` (ora dello scatto, zaino) si legge l'ora giusta tra le ore passate, non "adesso"
    if (atMs && Math.abs(Date.now() - atMs) > 20 * 60000 && Date.now() - atMs < 6 * 86400000) {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${(+lat).toFixed(2)}&longitude=${(+lng).toFixed(2)}&hourly=temperature_2m&past_days=6&forecast_days=1&timezone=auto`);
      const j = await r.json();
      const times = j?.hourly?.time || [], temps = j?.hourly?.temperature_2m || [];
      let best = -1, bd = Infinity;
      times.forEach((t, i) => { const d = Math.abs(new Date(t).getTime() - atMs); if (d < bd) { bd = d; best = i; } });
      if (best >= 0 && typeof temps[best] === "number") return Math.round(temps[best]);
    }
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${(+lat).toFixed(2)}&longitude=${(+lng).toFixed(2)}&current=temperature_2m&timezone=auto`);
    const j = await r.json();
    const t = j?.current?.temperature_2m;
    return typeof t === "number" ? Math.round(t) : null;
  } catch (_) { return null; }
};
// 14.64: con la tastiera aperta il contenitore si accorcia (Frame); il campo attivo va riportato in vista, tenendo conto della scala
const keepInView = el => {
  const go = () => { try {
    const sc = el.closest("[data-scroll]"); if (!sc) return;
    const r = el.getBoundingClientRect(), cr = sc.getBoundingClientRect(); const k = cr.width / (sc.clientWidth || 1) || 1;
    const vv = window.visualViewport; const visBottom = Math.min(cr.bottom, vv ? vv.offsetTop + vv.height : window.innerHeight);
    const delta = r.bottom + 16 * k - visBottom;
    if (delta > 0) sc.scrollTop += delta / k;
  } catch (_) {} };
  [60, 250, 500, 900].forEach(ms => setTimeout(go, ms));
};
function CameraView({ onPost, onBack, geoReal, geoApprox, onAskGeo, onCityOnly, geoOff, locName, onCloudCheck, geo, pendingShot, onShotConsumed, modelCond }) {
  const [temp, setTemp] = useState("");          // "" = sconosciuta; si compila da sola allo scatto, l'ape può ritoccarla
  useEffect(() => {
    if (!geo) return;
    let alive = true;
    fetchTempAt(geo.lat, geo.lng).then(t => { if (alive && t !== null) setTemp(v => v === "" ? String(t) : v); });
    return () => { alive = false; };
  }, [geo?.lat, geo?.lng]);
  const videoRef = useRef(null), canvasRef = useRef(null), streamRef = useRef(null);
  const [streaming, setStreaming] = useState(false), [captured, setCaptured] = useState(null);
  const [caption, setCaption] = useState(""), [cond, setCond] = useState(() => (modelCond && CONDITIONS.includes(modelCond)) ? modelCond : CONDITIONS[0]);   // 14.62: parte dal modello
  const condByBee = useRef(false);   // 14.77: l'ape ha scelto (tocco sulla condizione o parola nella descrizione): gli occhi AI non la cambiano
  const pickCond = c => { condByBee.current = true; setCond(c); };
  const suggestCond = c => { if (!condByBee.current && CONDITIONS.includes(c)) setCond(c); };
  const CAPTION_COND = [[/piov|pioggia|acquazzon|rovesc|scrosc|diluvi|grandin/i, "🌧️ Pioggia"], [/temporal|tuon|fulmin|lamp[io]|saett/i, "⛈️ Temporale"], [/\bnev[ea]|nevic|fiocch/i, "❄️ Neve"], [/nebbia|foschia|caligine/i, "🌫️ Nebbia"], [/\bvent[oi]|raffic|bufera|libeccio|maestral|tramontan|scirocc|grecal|ponent/i, "🌬️ Ventoso"], [/arcobalen/i, "🌈 Arcobaleno"]];
  const condFromCaption = t => { for (const [re, c] of CAPTION_COND) if (re.test(t || "")) return c; return null; };
  const [err, setErr] = useState(null), [facing, setFacing] = useState("environment"), [posting, setPosting] = useState(false);
  // ── fotocamera pro: zoom (hardware o digitale), torcia, griglia ──
  const [zoom, setZoom] = useState(1);
  const [zoomCaps, setZoomCaps] = useState(null);   // {min,max,step} se lo zoom hardware esiste
  const [torchAvail, setTorchAvail] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [grid, setGrid] = useState(false);
  const [format, setFormat] = useState("std");     // std | wide (16:9) | pano (21:9)
  const FORMAT_AR = { std: null, wide: 16 / 9, pano: 21 / 9 };
  const pinchRef = useRef(null);
  const maxZoom = zoomCaps ? Math.min(zoomCaps.max, 8) : 5;
  const applyZoom = z => {
    const cl = Math.max(1, Math.min(maxZoom, z));
    setZoom(cl);
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (zoomCaps && track) track.applyConstraints({ advanced: [{ zoom: cl }] }).catch(() => {});
  };
  const toggleTorch = () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track) return;
    const next = !torchOn;
    track.applyConstraints({ advanced: [{ torch: next }] }).then(() => setTorchOn(next)).catch(() => {});
  };
  const onPinchStart = e => { if (e.touches?.length === 2) { const [a, b] = e.touches; pinchRef.current = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: zoom }; } };
  const onPinchMove = e => {
    if (e.touches?.length === 2 && pinchRef.current) {
      const [a, b] = e.touches;
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      applyZoom(pinchRef.current.z * (d / pinchRef.current.d));
    }
  };
  const onPinchEnd = () => { pinchRef.current = null; };
  // bussola: direzione della fotocamera (gradi 0-360, 0 = Nord)
  const oriRef = useRef({ h: 0, t: 0 });   // 14.88: ultimo valore di bussola passato allo schermo
  const [heading, setHeading] = useState(40);      // valore demo di partenza
  const [headingReal, setHeadingReal] = useState(false);
  const [shotDir, setShotDir] = useState(null);    // direzione congelata allo scatto
  const DIRS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  // iOS: i sensori di movimento richiedono un permesso esplicito, attivabile solo da un tocco
  const canAskSensor = typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function";
  const askSensor = async () => { try { await DeviceOrientationEvent.requestPermission(); } catch (_) {} };
  const dirLabel = h => DIRS[Math.round(((h % 360) + 360) % 360 / 45) % 8];
  useEffect(() => {
    const onOri = e => {
      let h = null;
      if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;      // iOS
      else if (typeof e.alpha === "number") h = 360 - e.alpha;                          // standard
      if (h != null && !isNaN(h)) {   // 14.88: al massimo 8 volte al secondo e solo se cambia di almeno 2°
        const v = ((h % 360) + 360) % 360, now = Date.now(), last = oriRef.current;
        const d = Math.abs(v - last.h), diff = Math.min(d, 360 - d);
        if (!last.t || (now - last.t > 120 && diff >= 2)) { oriRef.current = { h: v, t: now }; setHeading(v); setHeadingReal(true); }
      }
    };
    window.addEventListener("deviceorientationabsolute", onOri, true);
    window.addEventListener("deviceorientation", onOri, true);
    return () => { window.removeEventListener("deviceorientationabsolute", onOri, true); window.removeEventListener("deviceorientation", onOri, true); };
  }, []);
  const Compass = ({ h }) => (
    <div onClick={askSensor} style={{ position: "absolute", top: 12, right: 14, width: 62, textAlign: "center", cursor: "pointer" }}>
      <div style={{ width: 54, height: 54, margin: "0 auto", borderRadius: "50%", background: "rgba(0,0,0,.38)", border: "1.5px solid rgba(255,255,255,.65)", position: "relative" }}>
        {/* rosa dei venti che ruota: il Nord segue il mondo reale */}
        <div style={{ position: "absolute", inset: 0, transform: `rotate(${-h}deg)`, transition: "transform .25s ease-out" }}>
          <span style={{ position: "absolute", top: 1, left: "50%", transform: "translateX(-50%)", fontSize: 12, fontWeight: 700, color: "#FF5A5A", lineHeight: 1 }}>N</span>
          <span style={{ position: "absolute", bottom: 2, left: "50%", transform: "translateX(-50%)", fontSize: 12, fontWeight: 700, color: "#fff" }}>S</span>
          <span style={{ position: "absolute", left: 4, top: "50%", transform: "translateY(-50%)", fontSize: 12, fontWeight: 700, color: "#fff" }}>O</span>
          <span style={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)", fontSize: 12, fontWeight: 700, color: "#fff" }}>E</span>
        </div>
        {/* indicatore fisso: dove punta la fotocamera */}
        <div style={{ position: "absolute", top: -1, left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: `7px solid ${ACCENT}` }} />
      </div>
      <div style={{ marginTop: 3, fontSize: 12, fontWeight: 700, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,.6)", letterSpacing: ".04em" }}>{dirLabel(h)} · {Math.round(h)}°{!headingReal && <span style={{ fontWeight: 600, opacity: .85 }}> {canAskSensor ? "tocca 👆" : "demo"}</span>}</div>
    </div>
  );
  // 15.14: il mirino dell'app serve sia per la foto sia per il video (prima la foto apriva sempre l'app fotocamera del telefono, lenta a partire)
  const [mode, setMode] = useState("photo");          // photo | video
  const startSeq = useRef(0);   // 15.14: ogni accensione ha il suo numero; se nel frattempo si cambia modo o si esce, quella vecchia si spegne da sé
  const stopCam = () => { startSeq.current++; if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; setStreaming(false); };
  const start = useCallback(async () => {
    stopCam();
    const my = startSeq.current;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErr({ kind: "unsupported", msg: "Questo browser non dà accesso alla fotocamera. Succede nei browser interni di WhatsApp, Instagram o Facebook: apri app.beeweat.com direttamente in Safari o Chrome (tocca ⋯ → \"Apri nel browser\")." });
        return;
      }
      const [w, h] = mode === "photo" ? [1920, 1080] : [1280, 720];   // foto: Full HD · video: 720p a 30 fps, più leggero per la ripresa su iPhone (14.88)
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: w }, height: { ideal: h }, frameRate: { ideal: 30, max: 30 } }, audio: false });
      if (my !== startSeq.current) { s.getTracks().forEach(t => t.stop()); return; }   // accensione superata: la fotocamera non resta accesa di nascosto
      try { localStorage.setItem("bw_cam_ok", "1"); } catch (_) {}   // sì ricevuto: l'invito non serve più
      streamRef.current = s; if (videoRef.current) { videoRef.current.srcObject = s; videoRef.current.play()?.catch(() => {}); } setStreaming(true); setErr(e => e?.kind === "rec" ? e : null);   // l'avviso «non registra video» resta leggibile
      // capacità del sensore: zoom hardware e torcia (dove il dispositivo le espone)
      setZoom(1); setTorchOn(false);
      try {
        const caps = s.getVideoTracks()[0].getCapabilities?.() || {};
        setZoomCaps(caps.zoom && caps.zoom.max > 1 ? { min: caps.zoom.min || 1, max: caps.zoom.max, step: caps.zoom.step || 0.1 } : null);
        setTorchAvail(!!caps.torch);
      } catch (_) { setZoomCaps(null); setTorchAvail(false); }
    } catch (e) {
      if (my !== startSeq.current) return;
      const name = e?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError")
        setErr({ kind: "denied", msg: "Permesso fotocamera negato (ora o in passato). Riattivalo: icona 🔒 nella barra dell'indirizzo → Autorizzazioni → Fotocamera → Consenti. Su iPhone: Impostazioni → Safari → Fotocamera → Consenti." });
      else if (name === "NotFoundError")
        setErr({ kind: "nocam", msg: "Nessuna fotocamera trovata su questo dispositivo." });
      else if (name === "NotReadableError")
        setErr({ kind: "busy", msg: "La fotocamera è occupata da un'altra app: chiudila e riprova." });
      else
        setErr({ kind: "err", msg: "Fotocamera non avviabile: " + (e?.message || name || "errore sconosciuto") });
    }
  }, [facing, mode]);
  const [camInvite, setCamInvite] = useState(false);   // fotocamera nativa: il telefono chiede il permesso da sé
  const acceptCamInvite = () => setCamInvite(false);
  const [flash, setFlash] = useState(false);
  // ── 14.80: CIELO IN MOVIMENTO — 5 secondi di video, muto, registrato nel mirino dell'app ──
  // La foto resta la base del cielo (copertina = primo fotogramma, stessa verifica degli occhi dell'alveare); il video è un arricchimento.
  // Dove il browser non registra (vecchi browser, app dentro la cornice di beeweat.com) la pillola «Movimento» non compare.
  // 15.14: la stessa condizione vale per il mirino della foto; dove manca, la foto usa come prima la fotocamera del telefono.
  const canVideo = useMemo(() => { try { return typeof MediaRecorder !== "undefined" && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.self === window.top; } catch (_) { return false; } }, []);
  const [recording, setRecording] = useState(false);
  const [recMs, setRecMs] = useState(0);              // avanzamento 0‥5000 per l'anello attorno allo scatto
  const [videoBlob, setVideoBlob] = useState(null), [videoUrl, setVideoUrl] = useState(null);
  const recRef = useRef(null), chunksRef = useRef([]), recTickRef = useRef(null), recSafetyRef = useRef(null), recCoverRef = useRef(null);
  const VIDEO_MS = 5000;
  const pickMime = () => ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (_) { return false; } }) || "";
  const clearRecTimers = () => { if (recTickRef.current) { clearInterval(recTickRef.current); recTickRef.current = null; } if (recSafetyRef.current) { clearTimeout(recSafetyRef.current); recSafetyRef.current = null; } };
  const stopRec = () => { const rec = recRef.current; if (rec && rec.state !== "inactive") { try { rec.stop(); } catch (_) {} } };
  const dropVideo = () => { setVideoBlob(null); setVideoUrl(u => { if (u) { try { URL.revokeObjectURL(u); } catch (_) {} } return null; }); };
  const startRec = () => {
    const s = streamRef.current, v = videoRef.current, c = canvasRef.current;
    if (!s || !v || !c || recording || !v.videoWidth) { if (!s) start(); return; }
    // copertina: il primo istante, nel canvas che gli occhi dell'alveare analizzano
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    recCoverRef.current = c.toDataURL("image/jpeg", .85);
    preRef.current = null;   // 14.88: gli occhi dell'alveare guardano la copertina DOPO la ripresa, non durante (bloccava il telefono)
    const mime = pickMime();
    let rec = null;
    try { rec = new MediaRecorder(s, mime ? { mimeType: mime, videoBitsPerSecond: 3500000 } : { videoBitsPerSecond: 3500000 }); }
    catch (_) { try { rec = new MediaRecorder(s); } catch (e2) { setErr({ kind: "rec", msg: "Questo telefono non registra video dal browser: scatta una foto." }); setMode("photo"); return; } }
    chunksRef.current = []; recRef.current = rec;
    let t0 = 0;
    const begin = () => {   // il conto alla rovescia parte dal via vero del registratore, non dal tocco
      if (t0) return; t0 = Date.now(); setRecording(true); setRecMs(0);
      recTickRef.current = setInterval(() => { const ms = Date.now() - t0; setRecMs(Math.min(VIDEO_MS, ms)); if (ms >= VIDEO_MS) stopRec(); }, 50);
    };
    rec.onstart = begin;
    rec.ondataavailable = e => { if (e.data && e.data.size) chunksRef.current.push(e.data); };
    rec.onerror = () => stopRec();
    rec.onstop = () => {
      clearRecTimers();
      const type = ((rec.mimeType || mime || "video/mp4").split(";")[0] || "video/mp4").trim();   // iPhone a volte non dichiara il tipo: si assegna qui (era il «non caricava»)
      const blob = new Blob(chunksRef.current, { type });
      chunksRef.current = []; recRef.current = null;
      setRecording(false); setRecMs(0);
      if (blob.size < 15000) { setErr({ kind: "rec", msg: "La registrazione è venuta vuota: tocca di nuovo il tasto e tieni il telefono fermo per 5 secondi." }); return; }
      streamRef.current?.getTracks().forEach(t => t.stop()); setStreaming(false);
      let rm = false; try { rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) {}
      if (!rm) { setFlash(true); setTimeout(() => setFlash(false), 140); }
      setVideoBlob(blob); setVideoUrl(URL.createObjectURL(blob));
      setCaptured(recCoverRef.current); setShotDir({ deg: Math.round(heading), label: dirLabel(heading) });
      try { localStorage.setItem("bw_cam_ok", "1"); } catch (_) {}
      preAnalyze(canvasRef.current, 600);   // 14.88: solo ora che la fotocamera è spenta gli occhi guardano la copertina
    };
    try { rec.start(); } catch (_) { setErr({ kind: "rec", msg: "Registrazione non avviabile: riprova." }); recRef.current = null; return; }
    setErr(null);
    if (rec.state === "recording") begin();                                   // browser che non emettono «start»
    setTimeout(() => {   // 14.88: se dopo 2 secondi il registratore non è partito, lo si dice (con i dettagli utili all'assistenza) invece di restare muti
      if (recRef.current !== rec || t0) return;
      const tr = s.getVideoTracks()[0];
      try { rec.stop(); } catch (_) {}
      recRef.current = null; clearRecTimers();
      setErr({ kind: "rec", msg: `Il video non parte su questo telefono. Scatta una foto, oppure riprova tra un momento. (registratore: ${rec.state || "?"} · formato: ${mime || "predefinito"} · fotocamera: ${tr ? tr.readyState : "assente"})` });
    }, 2000);
    recSafetyRef.current = setTimeout(() => { if (recRef.current === rec) stopRec(); }, VIDEO_MS + 2500);   // paracadute: in ogni caso si chiude
  };
  const onShutterVideo = () => {
    if (recording) { if (recMs >= 1000) stopRec(); return; }   // un secondo tocco dopo almeno 1 s chiude prima
    startRec();
  };
  useEffect(() => {   // 15.14: mirino acceso finché non si scatta; allo scatto, al cambio di modo e all'uscita si spegne
    if (canVideo && !captured) start();
    return () => { clearRecTimers(); stopCam(); };
  }, [mode, captured, facing]);
  useEffect(() => {   // 15.14: tornando nell'app (o dalle Impostazioni) il mirino spento dal telefono si riaccende
    const onVis = () => {
      const track = streamRef.current?.getVideoTracks()[0];
      if (document.visibilityState === "visible" && canVideo && !captured && (!track || track.readyState === "ended")) start();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [captured, start]);
  useEffect(() => () => { clearRecTimers(); if (videoUrl) { try { URL.revokeObjectURL(videoUrl); } catch (_) {} } }, []);
  const camBusy = canVideo && !captured && (streaming || !err);   // mirino acceso o in accensione: i modelli AI aspettano (14.88, 15.14 anche per la foto)
  useEffect(() => { _camLive = camBusy; return () => { _camLive = false; }; }, [camBusy]);
  const capture = () => { const v = videoRef.current, c = canvasRef.current; if (!v || !c || !v.videoWidth) return;   // foto dal mirino: il fotogramma inquadrato
    let rm = false; try { rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) {}
    if (!rm) { setFlash(true); setTimeout(() => setFlash(false), 140); }   // 14.21: niente lampo bianco se l'utente chiede meno movimento
    const dz = zoomCaps ? 1 : zoom;               // zoom digitale: ritaglio reale del fotogramma
    let sw = v.videoWidth / dz, sh = v.videoHeight / dz;
    const ar = FORMAT_AR[format];                 // formato scelto: ritaglio centrato (16:9 / pano 21:9)
    if (ar) { if (sw / sh > ar) sw = sh * ar; else sh = sw / ar; }
    c.width = Math.round(sw); c.height = Math.round(sh);
    c.getContext("2d").drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height); setErr(null); setCaptured(c.toDataURL("image/jpeg", .85)); setShotDir({ deg: Math.round(heading), label: dirLabel(heading) });
    preAnalyze(c, 400); };   // il mirino si spegne da solo appena c'è lo scatto
  const [ai, setAi] = useState(null);
  const aiSeqRef = useRef(0);
  const preRef = useRef(null);   // 14.64: analisi locale avviata allo scatto { canvasKey, p }
  const CLOUD_MAP = { "Sereno": "☀️ Sereno", "Poco nuvoloso": "⛅ Poco nuvoloso", "Molto nuvoloso": "☁️ Molto nuvoloso", "Coperto": "☁️ Molto nuvoloso", "Nuvoloso": "☁️ Molto nuvoloso", "Pioggia": "🌧️ Pioggia", "Temporale": "⛈️ Temporale", "Neve": "❄️ Neve", "Nebbia": "🌫️ Nebbia", "Ventoso": "🌬️ Ventoso", "Arcobaleno": "🌈 Arcobaleno" };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
  // Avvia l'analisi locale dello scatto in sordina, un attimo dopo l'anteprima (14.64, 14.76): vale per mirino, video e fotocamera del telefono
  const preAnalyze = (c, ms) => {
    const key = c.width + "x" + c.height + ":" + Date.now(); c.__bwKey = key;
    preRef.current = { key, p: new Promise((res, rej) => setTimeout(() => withTimeout(analyzePhoto(c), 12000).then(res, rej), ms)) };
    preRef.current.p.catch(() => {});
  };
  const cloudCheck = onCloudCheck ? ((img, hints) => withTimeout(onCloudCheck(img, hints), 9000).catch(() => null)) : null;   // Bee-Eye risponde entro 9 s o passa la mano
  const famOf = x => (x || "").trim().split(" ")[0];   // 14.62: la "famiglia" di una condizione è la sua icona
  const runAI = (ctx = {}) => {
    const c = canvasRef.current; if (!c) return;
    const my = ++aiSeqRef.current;                     // ogni analisi ha il suo numero
    const hintsCtx = { modello: ctx.model || null, descrizione: (ctx.caption || "").slice(0, 300) || null, scelta: ctx.cond || null, descrizioneLetta: (() => { try { const t = readCaption(ctx.caption || ""); return t ? t.cls : null; } catch (_) { return null; } })() };
    if (!navigator.onLine) { setAi({ offline: true }); return; }   // senza rete: si pubblica nello zaino, controllo al rientro
    setAi({ checking: true });
    const pre = preRef.current && preRef.current.key === c.__bwKey ? preRef.current.p : null;   // 14.64: verdetto già in lavorazione dallo scatto
    // 15.05: se gli occhi locali non sono ancora pronti (prima volta dopo l'installazione), non si aspetta: dopo 3,5 s giudica Bee-Eye
    const localP = pre || withTimeout(analyzePhoto(c), 12000); localP.catch(() => {});
    (_aiReady ? localP : Promise.race([localP, new Promise((_, rej) => setTimeout(() => rej(new Error("notready")), 3500))])).then(async v => {
      if (aiSeqRef.current !== my) return;             // verdetto di uno scatto passato: ignorato
      // ── CASCATA: sui casi incerti si chiede il secondo parere a Bee-Eye ──
      const uncertain = onCloudCheck && (
        (v.block && v.cls === "not_sky") ||            // bocciata per "niente cielo": forse l'occhio fine si sbaglia
        (!v.block && (!v.score || v.score < 0.6)) ||   // approvata ma con poca convinzione
        (!v.block && v.conflict) ||                    // cielo E interno insieme: serve un giudice che capisca la scena
        (!v.block && v.needsJudge) ||                  // 14.55: grigio senza azzurro (coperto? o parete?)
        (!v.block && ctx.cond && v.cls && famOf(v.cls) !== famOf(ctx.cond))   // 14.62: la scelta dell'ape non torna con la foto: giudica Bee-Eye
      );
      if (!uncertain) {
        if (!v.block && v.conflict) {                  // conflitto ma niente giudice: vince la prudenza
          setAi({ block: true, reason: `Questa sembra una scena d'interni (rilevato: ${v.conflictWhat || "ambiente chiuso"}). Inquadra il cielo vero. 🌤️`, cls: "not_sky" });
          return;
        }
        setAi(v);
        if (!v.block && v.suggest) suggestCond(v.suggest);
        return;
      }
      setAi({ ...v, checking: true, secondOpinion: true });
      try {
        const t = document.createElement("canvas");
        const k = Math.min(1, 384 / c.width);
        t.width = Math.round(c.width * k); t.height = Math.round(c.height * k);
        t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
        const verdict = await cloudCheck(t.toDataURL("image/jpeg", 0.8), { aiClass: v.cls, dubbio: v.conflictWhat || (v.block ? v.reason : null), ...hintsCtx });
        if (aiSeqRef.current !== my) return;
        if (!verdict && v.needsJudge && !v.conflict) { setAi({ block: true, reason: "Non riesco a confermare che sia cielo (l'occhio dell'alveare non risponde). Riprova tra un momento, o inquadra più cielo. 🌤️", cls: "not_sky" }); return; }   // 14.55
        if (!verdict) {
          const soft = v.conflict && /luci artificiali|colore-pelle/.test(v.conflictWhat || "");
          if (v.conflict && !soft) { setAi({ block: true, reason: `Questa sembra una scena d'interni (rilevato: ${v.conflictWhat || "ambiente chiuso"}). Inquadra il cielo vero. 🌤️`, cls: "not_sky" }); return; }
          setAi({ ...v, conflict: false }); if (!v.block && v.suggest) suggestCond(v.suggest); return;   // giudice muto, dubbio lieve: vale l'occhio locale
        }
        if (verdict.persone_in_primo_piano)
          setAi({ block: true, reason: "Bee-Eye 👁️: c'è una persona in primo piano. Inquadra il cielo, non le persone.", cls: "person" });
        else if (verdict.schermo_o_foto_di_foto)
          setAi({ block: true, reason: "Bee-Eye 👁️: sembra uno schermo o una foto ri-fotografata. Serve il cielo vero. 📵", cls: "screen" });
        else if (v.hardConflict && !(verdict.cielo_visibile && (verdict.fiducia || 0) >= 0.8))   // 14.51
          setAi({ block: true, reason: `Questa sembra una scena d'interni (rilevato: ${v.conflictWhat || "ambiente chiuso"}). Inquadra il cielo vero. 🌤️`, cls: "not_sky" });
        else if (v.needsJudge && !(verdict.cielo_visibile && (verdict.fiducia || 0) >= 0.7))   // 14.55: grigio senza azzurro, Bee-Eye non vede cielo con sicurezza
          setAi({ block: true, reason: "Bee-Eye 👁️: non vedo un cielo vero, sembra una parete o un soffitto. Inquadra il cielo. 🌤️", cls: "not_sky" });
        else if (verdict.cielo_visibile || verdict.esterno) {
          const cls = CLOUD_MAP[verdict.condizione] || v.cls || "⛅ Poco nuvoloso";
          setAi({ block: false, reason: null, cls, score: verdict.fiducia || 0.7, suggest: cls, byCloud: true });
          suggestCond(cls);
          if (verdict.mare_visibile && verdict.stato_mare) setCaption(c => c || `Mare ${verdict.stato_mare}`);   // l'occhio che legge le onde
        } else
          setAi({ block: true, reason: "Bee-Eye 👁️: " + (verdict.motivo || "non vedo cielo nell'inquadratura. Alza l'obiettivo. 🌤️"), cls: "not_sky" });
      } catch (_) {
        if (aiSeqRef.current === my) {
          const soft = v.conflict && /luci artificiali|colore-pelle/.test(v.conflictWhat || "");
          if (v.conflict && !soft) setAi({ block: true, reason: "Questa sembra una scena d'interni. Inquadra il cielo vero. 🌤️", cls: "not_sky" });
          else { setAi({ ...v, conflict: false }); if (!v.block && v.suggest) suggestCond(v.suggest); }
        }
      }
    }).catch(async e => {
      if (aiSeqRef.current !== my) return;
      console.warn("AI:", e?.message || e);
      if (!navigator.onLine) { setAi({ offline: true }); return; }
      if (e?.message === "timeout" && _aiReady) { setAi({ offline: true, slow: true }); return; }   // analisi troppo lenta: si pubblica, controllo in coda (15.05: se gli occhi non erano pronti, prima si prova Bee-Eye)
      if (onCloudCheck) {                                  // occhi locali indisponibili ma rete c'è: giudica Bee-Eye
        try {
          setAi({ checking: true, secondOpinion: true });
          const t = document.createElement("canvas");
          const k = Math.min(1, 384 / c.width);
          t.width = Math.round(c.width * k); t.height = Math.round(c.height * k);
          t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
          const verdict = await cloudCheck(t.toDataURL("image/jpeg", 0.8), { ...hintsCtx });
          if (aiSeqRef.current !== my) return;
          if (verdict) {
            if (verdict.persone_in_primo_piano)
              setAi({ block: true, reason: "Bee-Eye 👁️: c'è una persona in primo piano. Inquadra il cielo, non le persone.", cls: "person" });
            else if (verdict.schermo_o_foto_di_foto)
              setAi({ block: true, reason: "Bee-Eye 👁️: sembra uno schermo o una foto ri-fotografata. Serve il cielo vero. 📵", cls: "screen" });
            else if (verdict.cielo_visibile || verdict.esterno) {
              const cls = CLOUD_MAP[verdict.condizione] || "⛅ Poco nuvoloso";
              setAi({ block: false, reason: null, cls, score: verdict.fiducia || 0.7, suggest: cls, byCloud: true });
              suggestCond(cls);
              if (verdict.mare_visibile && verdict.stato_mare) setCaption(cc => cc || `Mare ${verdict.stato_mare}`);
            } else
              setAi({ block: true, reason: "Bee-Eye 👁️: " + (verdict.motivo || "non vedo cielo nell'inquadratura. 🌤️"), cls: "not_sky" });
            return;
          }
        } catch (_) {}
        if (!navigator.onLine) { setAi({ offline: true }); return; }
      }
      if (e?.message === "notready" || e?.message === "timeout") { setAi({ offline: true, slow: true }); return; }   // 15.05: occhi non pronti e Bee-Eye muto: si pubblica, controllo in coda
      setAi({ error: true });
    });
  };
  const shotRef = useRef(null);
  const onNativeShot = e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => {
      try {
        const c = canvasRef.current; if (!c) return;
        const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));   // dimensione ragionevole per analisi e upload
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        setCaptured(c.toDataURL("image/jpeg", .85));
        setShotDir({ deg: Math.round(heading), label: dirLabel(heading) });
        try { localStorage.setItem("bw_cam_ok", "1"); } catch (_) {}
        preAnalyze(c, 400);
      } finally { URL.revokeObjectURL(url); }
    };
    im.onerror = () => { URL.revokeObjectURL(url); alert("Foto non leggibile.\nScatta di nuovo."); };
    im.src = url;
  };
  // 15.14: per la qualità massima (HDR, notte) resta la fotocamera del telefono; il mirino si spegne prima, così non se la contendono
  const openPhoneCam = () => { const inp = shotRef.current; if (!inp) return; stopCam(); inp.oncancel = () => start(); inp.click(); };
  const retake = () => { aiSeqRef.current++; setCaptured(null); setAi(null); setArmed(false); setStep(0); setPosting(false); dropVideo(); if (!canVideo) setTimeout(() => shotRef.current?.click(), 50); };   // con il mirino basta tornare all'inquadratura
  useEffect(() => { if (pendingShot) { onNativeShot({ target: { files: [pendingShot], value: "" } }); onShotConsumed && onShotConsumed(); } }, [pendingShot]);   // 14.47: scatto già fatto dal tocco su «Scatta»
  const [hint, setHint] = useState(true);   // 14.47: l'avviso resta 20 secondi, poi sparisce
  useEffect(() => { const t = setTimeout(() => setHint(false), 20000); return () => clearTimeout(t); }, []);
  useEffect(() => {   // blocco in verticale mentre la fotocamera è aperta (Android; il web su iPhone non lo consente)
    try { screen.orientation?.lock?.("portrait").catch(() => {}); } catch (_) {}
    // 15.14: niente più modelli AI all'apertura (rallentavano la fotocamera): li carica preAnalyze, dopo lo scatto
    return () => { try { screen.orientation?.unlock?.(); } catch (_) {} };
  }, []);
  const [saved, setSaved] = useState(false);
  const savePhoto = async () => {
    try {
      const blob = videoBlob || await (await fetch(captured)).blob();   // 14.80: con il movimento si salva il video
      const file = videoBlob ? new File([blob], `beeweat_${Date.now()}.${/webm/.test(blob.type) ? "webm" : "mp4"}`, { type: blob.type || "video/mp4" }) : new File([blob], `beeweat_${Date.now()}.jpg`, { type: "image/jpeg" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Beeweat" });   // iOS/Android: "Salva immagine" → galleria
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = file.name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      setSaved(true); setTimeout(() => setSaved(false), 2500);
    } catch (_) {}
  };
  // Il verdetto è pronto solo se gli occhi hanno finito e approvato; altrimenti la foto parte lo stesso
  // e il controllo continua in coda (zaino) — l'ape non aspetta più.
  const verdictReady = !!ai && !ai.checking && !ai.block && !ai.error && !ai.offline;
  const canPublish = !!captured && geoReal && !posting && !ai?.block;   // 14.65: solo con la posizione del telefono
  // Invito GPS: una sola volta, al primo cielo, e solo se l'ape non ha mai risposto (né spento il GPS dal Profilo)
  const [geoAsk, setGeoAsk] = useState(false);
  const [geoWait, setGeoWait] = useState(true);   // 14.65
  useEffect(() => { if (!captured) return; setGeoWait(true); const t = setTimeout(() => setGeoWait(false), 8000); return () => clearTimeout(t); }, [captured]);
  useEffect(() => {
    if (!captured || geoReal || !navigator.geolocation) return;
    onAskGeo && onAskGeo();                                   // 14.65: il GPS parte comunque; l'invito spiega solo la prima volta
    let asked = false; try { asked = localStorage.getItem("bw_geo_invited") === "1"; } catch (_) {}
    if (!asked) setGeoAsk(true);
  }, [captured, geoReal]);
  // 14.62: «Pubblica» → 1 modello · 2 descrizione · 3 scelta · 4 foto (+ Bee-Eye se serve) → poi il post parte
  const [armed, setArmed] = useState(false);
  const [step, setStep] = useState(0);
  const publish = () => {
    if (!canPublish) return;
    let c = cond;
    if (!condByBee.current) { const fc = condFromCaption(caption); if (fc) { c = fc; pickCond(fc); } }   // 14.77: «piove» nella descrizione → Pioggia
    setPosting(true); setArmed(true); setStep(1);
    setTimeout(() => setStep(2), 120); setTimeout(() => setStep(3), 240);
    setTimeout(() => { setStep(4); runAI({ model: modelCond, caption, cond: c }); }, 360);   // 14.64: passi più rapidi, la foto è già analizzata
  };
  useEffect(() => { if (ai?.block && !armed) setAi(null); }, [cond, caption]);   // 14.62: ritenta dopo una modifica
  useEffect(() => {
    if (!armed || !ai || ai.checking) return;
    setArmed(false); setStep(0);
    if (ai.block) { setPosting(false); return; }          // bocciato: resta qui, con il motivo
    const ok = !ai.error && !ai.offline;
    const tn = temp === "" ? null : Number(temp);
    onPost({ img: captured, video: videoBlob || null, caption, cond, dir: shotDir, aiClass: ok ? (ai.cls || null) : null, aiScore: ok ? (ai.score || null) : null, temp: Number.isFinite(tn) && tn > -60 && tn < 60 ? tn : null, deferred: !ok });
  }, [ai, armed]);
  // 14.36: chip di stato sul tema notte (un'icona a tratto, niente emoji)
  const Chip = ({ icon, tone, onClick, children }) => {
    const T = { info: [MIST, TXT, HONEY + "44"], warn: ["rgba(245,184,46,.14)", HONEY2, HONEY + "66"], bad: ["rgba(240,86,91,.14)", "#FFB4B6", "#F0565B66"], ok: ["rgba(59,167,118,.16)", "#9BE7BF", "#3BA77666"] }[tone || "info"];
    return <div onClick={onClick} style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 12px", borderRadius: 14, marginBottom: 10, fontSize: 12.5, lineHeight: 1.45, background: T[0], color: T[1], border: `1px solid ${T[2]}`, cursor: onClick ? "pointer" : "default" }}><span style={{ flexShrink: 0, marginTop: 1 }}><NavIcon name={icon} size={16} color={T[1]} sw={2} /></span><span>{children}</span></div>;
  };
  const GeoChip = () => geoReal ? null : (geoApprox && geoWait) ? (
    <Chip icon="pin" tone="info"><b>Posizione del telefono in arrivo…</b> — il cielo parte appena c'è (zona di ~1 km, mai la casa).{onAskGeo && <> Se il telefono non chiede nulla: <b onClick={onAskGeo} style={{ cursor: "pointer", textDecoration: "underline" }}>riprova</b>.</>}</Chip>
  ) : (
    <Chip icon="pin" tone="bad"><b>Posizione non rilevata</b> — serve almeno la città, oppure la posizione del telefono.{" "}
      {/iPhone|iPad/i.test(navigator.userAgent)
        ? <>Su iPhone: <b>Impostazioni → Privacy → Localizzazione → Siti web Safari → "Mentre usi l'app"</b>, poi <b>Impostazioni → Safari → Posizione → "Chiedi"</b>, quindi ricarica Beeweat e tocca Consenti. Ancora meglio: installa l'app (Condividi → Aggiungi alla schermata Home).</>
        : <>Consenti la geolocalizzazione al sito (icona del lucchetto nella barra → Posizione → Consenti, poi ricarica).</>}
    </Chip>
  );
  const OfflineChip = () => ai?.offline ? (
    <Chip icon="bag" tone="warn">{ai?.slow ? <><b>L'analisi sta impiegando troppo</b> — pubblica pure: il controllo continua dietro le quinte e la foto parte da sola tra pochi istanti.</> : <><b>Sei senza rete</b> — pubblica pure: la foto va nello zaino, sarà controllata e spedita da sola al ritorno della linea.</>}</Chip>
  ) : null;
  const AiChip0 = () => ai?.checking && ai?.secondOpinion ? (
    <Chip icon="eye" tone="info">Caso difficile: sto chiedendo il <b>secondo parere</b> a Bee-Eye…</Chip>
  ) : null;
  const AiChip = () => !ai ? null : ai.error ? (
    <Chip icon="warn" tone="warn" onClick={() => runAI({ model: modelCond, caption, cond })}>Occhi AI non disponibili in questo momento. <b>Puoi pubblicare lo stesso</b>: il controllo avverrà in coda, dietro le quinte (o tocca qui per riprovare subito).</Chip>
  ) : (
    <Chip icon={ai.checking ? "eye" : ai.block ? "close" : "check"} tone={ai.checking ? "info" : ai.block ? "bad" : "ok"}>{ai.checking ? <>Gli occhi dell'alveare stanno guardando la foto… <b>puoi pubblicare subito</b>: il controllo continua da solo dietro le quinte.</> : ai.block ? ai.reason : `Foto approvata${ai.cls ? ` · sembra ${skyLabel(ai.cls)}` : ""}${ai.score ? ` (${Math.round(ai.score * 100)}%)` : ""}`}</Chip>
  );
  return (
    <>
      <Header title="Nuovo cielo" left={<button onClick={onBack} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "0 -8px" }}><NavIcon name="back" size={26} color="#fff" /></button>}
        right={<span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, background: MIST, border: `1px solid ${LINE}`, padding: "6px 10px", borderRadius: 999, color: TXT, whiteSpace: "nowrap" }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: "#4ADE80", boxShadow: "0 0 0 3px rgba(74,222,128,.25)" }} />In diretta</span>} />
      {geoAsk && <PermissionInvite sheet emoji="📍" title="Dove mettiamo la tua foto?"
        lines={[["1", "Con la posizione del telefono finisce sul punto giusto della mappa."],
                ["2", "Beeweat vede solo la zona (circa 1 km), mai la tua casa."]]}
        cta="Attiva la posizione" onAccept={() => { setGeoAsk(false); onAskGeo && onAskGeo(); }} />}
      {camInvite && <PermissionInvite emoji="📸" title="Apri gli occhi dell'alveare"
        lines={[["☁️", "Ogni cielo che fotografi diventa meteo vero per tutti — la nuvola che vedi tu, nessun satellite la vede così."],
                ["⚡", "Solo scatti dal vivo: niente foto dall'archivio, così ogni cielo è autentico e di adesso."],
                ["🔒", "La fotocamera si accende solo quando la apri tu, mai di nascosto."]]}
        cta="Apri la fotocamera 📸" onAccept={acceptCamInvite} onLater={onBack} />}
      {flash && <div style={{ position: "fixed", inset: 0, zIndex: 450, background: "#fff", opacity: .85, pointerEvents: "none" }} />}
      <div className="bw-rotate-guard" style={{ position: "fixed", inset: 0, zIndex: 500, background: NIGHT, color: "#fff", display: "none", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, textAlign: "center", padding: 30 }}>
        <NavIcon name="camera" size={44} color={HONEY2} sw={1.6} />
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 18 }}>Ruota il telefono in verticale</div>
        <div style={{ fontSize: 13.5, opacity: .85, lineHeight: 1.5 }}>Le foto di Beeweat si scattano in verticale: il cielo ha bisogno d'altezza.</div>
      </div>
      <input ref={shotRef} type="file" accept="image/*" capture="environment" onChange={onNativeShot} style={{ display: "none" }} />
      <canvas ref={canvasRef} style={{ display: "none" }} />
      {hint && !captured && !err && <div role="status" onClick={() => setHint(false)} className="fade-up" style={{ position: "absolute", left: 18, right: 18, bottom: "calc(206px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", zIndex: 40, background: "rgba(10,16,40,.86)", border: `1px solid rgba(255,255,255,.16)`, borderRadius: 16, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, color: "#fff", boxShadow: "0 10px 30px rgba(0,0,0,.35)" }}>{/* 14.47: in basso, 20 secondi · 15.14: solo mentre si inquadra, mai sopra un errore o la scelta del cielo */}
        <span style={{ width: 36, height: 36, borderRadius: 11, background: "rgba(245,184,46,.18)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="eye" size={18} color={HONEY2} sw={2} /></span>
        <span style={{ fontSize: 12.5, lineHeight: 1.35 }}><b style={{ display: "block", fontSize: 13.5 }}>Solo natura, cielo e mare</b><span style={{ color: "rgba(255,255,255,.75)" }}>Scattato adesso, dal vivo. Le foto con persone in primo piano vengono scartate dagli occhi dell'alveare.</span></span>
      </div>}
      {!captured ? (
        /* ── PRIMA DELLO SCATTO: il mirino di Beeweat ── */
        <div onTouchStart={streaming ? onPinchStart : undefined} onTouchMove={streaming ? onPinchMove : undefined} onTouchEnd={streaming ? onPinchEnd : undefined} style={{ flex: 1, position: "relative", overflow: "hidden", background: "linear-gradient(180deg,#1E4FA8 0%,#5C9BE3 42%,#F6C98B 86%,#F08A5D 100%)", display: "flex", flexDirection: "column" }}>
          {canVideo && <video ref={videoRef} autoPlay muted playsInline style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", background: "#000", transform: zoomCaps ? "none" : `scale(${zoom})`, transformOrigin: "center", opacity: streaming ? 1 : 0, transition: "opacity .15s" }} />}{/* mirino dal vivo: video (14.80) e foto (15.14) */}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(5,10,30,.45), rgba(5,10,30,0) 30%, rgba(5,10,30,0) 55%, rgba(5,10,30,.9))" }} />
          {streaming && <Compass h={heading} />}
          {mode === "video" && recording && <div role="status" style={{ position: "absolute", top: 22, left: "50%", transform: "translateX(-50%)", display: "inline-flex", alignItems: "center", gap: 7, background: "rgba(0,0,0,.5)", color: "#fff", fontSize: 13, fontWeight: 700, borderRadius: 999, padding: "6px 12px" }}><span style={{ width: 9, height: 9, borderRadius: "50%", background: "#F0565B", boxShadow: "0 0 0 3px rgba(240,86,91,.35)" }} />{(Math.max(0, VIDEO_MS - recMs) / 1000).toFixed(1)} s</div>}
          <div style={{ position: "absolute", left: 18, top: 22, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,.35)" }}>
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 72, fontWeight: 300, letterSpacing: "-4px", lineHeight: 1 }}>{temp !== "" ? `${Math.round(+temp)}°` : "—"}</div>
            <div style={{ marginTop: 6, fontSize: 13.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}><NavIcon name="pin" size={14} color="#fff" sw={2.2} />{locName || "La tua zona"}</div>
            <div style={{ fontSize: 12, fontWeight: 500, color: "rgba(255,255,255,.75)", marginTop: 3 }}>{geoReal ? "≈ zona di 1 km · mai la tua casa" : geoApprox ? "solo la città (≈)" : "posizione: la chiediamo allo scatto"}</div>
          </div>
          <div style={{ marginTop: "auto", padding: "0 18px 22px", position: "relative", zIndex: 1 }}>
            {err && <Chip icon="warn" tone="bad">{err.msg}</Chip>}
            {canVideo && !recording && <div role="radiogroup" aria-label="Foto o video" style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 12 }}>{/* 14.80: selettore Foto · Movimento */}
              {[["photo", "camera", "Foto"], ["video", "motion", "Video 5″"]].map(([k, ic, lb]) => { const on = mode === k; return (
                <button key={k} role="radio" aria-checked={on} onClick={() => { setErr(null); setMode(k); }} style={{ height: 34, padding: "0 14px", borderRadius: 999, border: on ? "none" : "1px solid rgba(255,255,255,.28)", background: on ? HONEY : "rgba(0,0,0,.35)", color: on ? INK : "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 12.5, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}><NavIcon name={ic} size={15} color={on ? INK : "#fff"} sw={2.1} />{lb}</button>
              ); })}
            </div>}
            <div style={{ textAlign: "center", fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,.75)", marginBottom: 12 }}>{mode === "video" ? (recording ? "Tieni il telefono fermo: si ferma da solo a 5 secondi" : "Video di 5 secondi · senza audio") : canVideo && (streaming || !err) ? "Foto dal vivo · mai dall'archivio" : "Si apre la fotocamera del telefono · mai dall'archivio"}</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 26px" }}>
              <button onClick={onBack} aria-label="Annulla" title="Annulla" style={{ width: 48, height: 48, borderRadius: "50%", background: "rgba(255,255,255,.14)", border: "1px solid rgba(255,255,255,.16)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><NavIcon name="close" size={20} color="#fff" sw={2} /></button>
              {mode === "video" ? (
                <button onClick={onShutterVideo} disabled={!streaming} aria-label={recording ? "Ferma la registrazione" : "Registra un video di 5 secondi"} title={recording ? "Ferma" : "Registra"} style={{ position: "relative", width: 84, height: 84, borderRadius: "50%", border: "4px solid rgba(255,255,255,.9)", background: "transparent", padding: 0, cursor: streaming ? "pointer" : "wait", display: "flex", alignItems: "center", justifyContent: "center", opacity: streaming ? 1 : .6 }}>
                  {/* anello di avanzamento: si riempie in 5 secondi */}
                  <svg width="84" height="84" viewBox="0 0 84 84" style={{ position: "absolute", inset: -4, pointerEvents: "none", transform: "rotate(-90deg)" }}><circle cx="42" cy="42" r="40" fill="none" stroke={HONEY} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 40}`} strokeDashoffset={`${2 * Math.PI * 40 * (1 - recMs / VIDEO_MS)}`} style={{ transition: recording ? "stroke-dashoffset .06s linear" : "none", opacity: recording ? 1 : 0 }} /></svg>
                  <span style={{ width: recording ? 34 : 64, height: recording ? 34 : 64, borderRadius: recording ? 9 : "50%", background: recording ? "#F0565B" : "radial-gradient(circle at 35% 30%,#FFE08A,#F5B82E 60%,#E89A1C)", boxShadow: recording ? "0 0 0 6px rgba(240,86,91,.25)" : "0 10px 30px rgba(245,184,46,.5)", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .2s ease" }}>{!recording && <NavIcon name="motion" size={26} color={INK} sw={2.2} />}</span>
                </button>
              ) : (
                /* 15.14: con il mirino acceso scatta subito; se il mirino manca o non parte, apre la fotocamera del telefono */
                <button onClick={streaming ? capture : openPhoneCam} disabled={camBusy && !streaming} aria-label="Scatta il cielo" title="Scatta" style={{ width: 84, height: 84, borderRadius: "50%", border: "4px solid rgba(255,255,255,.9)", background: "transparent", padding: 0, cursor: "pointer", opacity: camBusy && !streaming ? .6 : 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ width: 64, height: 64, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%,#FFE08A,#F5B82E 60%,#E89A1C)", boxShadow: "0 10px 30px rgba(245,184,46,.5)", display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="camera" size={26} color={INK} sw={2.2} /></span>
                </button>
              )}
              {mode === "video" && streaming && !recording
                ? <button onClick={() => setFacing(f => f === "environment" ? "user" : "environment")} aria-label="Gira la fotocamera" title="Gira la fotocamera" style={{ width: 48, height: 48, borderRadius: "50%", background: "rgba(255,255,255,.14)", border: "1px solid rgba(255,255,255,.16)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><NavIcon name="flip" size={20} color="#fff" sw={2} /></button>
                : mode === "photo" && canVideo
                ? <button onClick={openPhoneCam} aria-label="Fotocamera del telefono" title="Fotocamera del telefono" style={{ position: "relative", width: 48, height: 48, borderRadius: "50%", background: "rgba(255,255,255,.14)", border: "1px solid rgba(255,255,255,.16)", color: "#fff", padding: 0, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><NavIcon name="camera" size={20} color="#fff" sw={2} /><span style={{ position: "absolute", top: 50, left: "50%", transform: "translateX(-50%)", fontFamily: "'Inter',sans-serif", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>Alta qualità</span></button>
                : <span style={{ width: 48, height: 48, borderRadius: "50%", background: "rgba(255,255,255,.14)", border: "1px solid rgba(255,255,255,.16)", display: "flex", alignItems: "center", justifyContent: "center" }} title="Lo zaino: le foto in attesa partono da sole"><NavIcon name="bag" size={20} color="#fff" sw={2} /></span>}
            </div>
          </div>
        </div>
      ) : (
        /* ── DOPO LO SCATTO: anteprima e pubblicazione ── */
        <div data-scroll="1" style={{ flex: 1, overflowY: "auto", background: BODY }}>
          <div style={{ margin: "12px 14px 0", borderRadius: 24, overflow: "hidden", background: NIGHT3, position: "relative", aspectRatio: "4 / 5", boxShadow: "0 14px 36px rgba(0,0,0,.4)" }}>
            {videoUrl ? <video src={videoUrl} poster={captured} autoPlay muted loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                      : <img src={captured} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
            <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(to bottom, rgba(0,0,0,.35), rgba(0,0,0,0) 30%, rgba(0,0,0,0) 60%, rgba(5,10,30,.8))" }} />
            {videoUrl && <div style={{ position: "absolute", top: 12, left: 14, display: "inline-flex", alignItems: "center", gap: 5, background: "rgba(0,0,0,.5)", color: "#fff", fontSize: 12, fontWeight: 700, borderRadius: 20, padding: "4px 10px" }}><NavIcon name="motion" size={13} color="#fff" sw={2.2} />Video · 5″</div>}
            {typeof captured === "string" && captured.startsWith("http") && <div style={{ position: "absolute", top: 12, left: 14, background: "rgba(0,0,0,.5)", color: "#fff", fontSize: 12, fontWeight: 700, letterSpacing: ".1em", borderRadius: 20, padding: "4px 10px" }}>DEMO</div>}
            <div style={{ position: "absolute", top: 14, right: 14, textAlign: "right", color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,.45)" }}>
              <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 44, fontWeight: 300, letterSpacing: "-2px", lineHeight: 1 }}>{temp !== "" ? `${Math.round(+temp)}°` : ""}</div>
              {shotDir && <div style={{ marginTop: 4, display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 600, background: "rgba(0,0,0,.35)", padding: "4px 9px", borderRadius: 999 }}><WIcon name="compass" size={12} color="#fff" sw={2.2} />{shotDir.label} · {shotDir.deg}°</div>}
            </div>
            <div style={{ position: "absolute", left: 12, right: 12, bottom: 12, background: "rgba(10,16,40,.6)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 16, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10, color: "#fff" }}>
              <span style={{ width: 36, height: 36, borderRadius: 11, background: ai?.block ? "rgba(240,86,91,.25)" : "rgba(245,184,46,.18)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name={ai?.block ? "close" : ai && !ai.checking && !ai.error && !ai.offline ? "check" : "eye"} size={18} color={ai?.block ? "#FFB4B6" : HONEY2} sw={2.2} /></span>
              <span style={{ fontSize: 12, lineHeight: 1.35, minWidth: 0 }}>
                <b style={{ display: "block", fontSize: 12.5 }}>{armed ? `Controllo ${step}/4 · ${["", "modello del posto", "la tua descrizione", "la condizione scelta", "la foto (occhi dell'alveare)"][step]}` : !ai ? "Occhi dell'alveare: pronti" : ai.checking ? "Occhi dell'alveare al lavoro" : ai.block ? "Questo cielo non passa" : ai.error ? "Occhi AI non disponibili" : ai.offline ? "Senza rete: va nello zaino" : "Sembra proprio un cielo"}</b>
                <span style={{ color: "rgba(255,255,255,.72)" }}>{armed ? "Un attimo: il cielo parte appena il controllo è finito." : !ai ? "Scegli la condizione, scrivi se vuoi, poi Pubblica: controllo modello, descrizione, scelta e foto, e il cielo parte." : ai.checking ? "Cielo, mare, natura… il controllo continua da solo." : ai.block ? ai.reason : ai.error ? "Puoi pubblicare lo stesso: il controllo avverrà in coda." : ai.offline ? "Parte da sola al ritorno della linea." : `${ai.cls ? skyLabel(ai.cls) : "Approvata"}${ai.score ? ` · ${Math.round(ai.score * 100)}%` : ""} — puoi pubblicare subito.`}</span>
              </span>
              {(armed || ai?.checking) && <span style={{ position: "absolute", left: 12, right: 12, bottom: 0, height: 3, borderRadius: 3, overflow: "hidden", background: "rgba(255,255,255,.12)" }}><span className="bw-skel" style={{ display: "block", height: "100%", width: "68%", background: `linear-gradient(90deg,${HONEY},${HONEY2})` }} /></span>}
            </div>
          </div>
          <div style={{ padding: "14px 14px 20px" }}>
            {/* umore del cielo: chip orizzontali al posto del menu */}
            <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, letterSpacing: ".04em", textTransform: "uppercase", marginBottom: 8 }}>Che cielo è</div>
            <div role="radiogroup" aria-label="Condizione" style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -14px 14px", padding: "2px 14px", scrollbarWidth: "none" }}>
              {CONDITIONS.map(c => { const on = cond === c; return (
                <button key={c} role="radio" aria-checked={on} onClick={() => pickCond(c)} style={{ flex: "0 0 auto", height: 38, padding: "0 13px", borderRadius: 999, border: on ? "none" : `1px solid ${LINE}`, background: on ? HONEY : NIGHT3, color: on ? INK : TXT, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 12.5, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}><NavIcon name={skyIcon(c)} size={15} color={on ? INK : TXT2} sw={2} />{skyLabel(c)}</button>
              ); })}
            </div>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: TXT2, letterSpacing: ".04em", textTransform: "uppercase" }}>Descrizione <span style={{ fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>(facoltativa)</span></span>
              <textarea rows={2} placeholder="Es. nuvole basse sul mare, vento da nord" value={caption} onFocus={e => keepInView(e.target)} onChange={e => setCaption(e.target.value)} style={{ background: NIGHT3, border: `1px solid ${LINE}`, borderRadius: 14, padding: "12px 14px", fontSize: 14, resize: "none", outline: "none", color: TXT, lineHeight: 1.5, width: "100%" }} />
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: 10, background: NIGHT3, border: `1px solid ${LINE}`, borderRadius: 14, padding: "9px 12px", marginBottom: 12 }}>
              <NavIcon name="thermo" size={18} color={HONEY2} sw={2} />
              <span style={{ flex: 1, fontSize: 13, color: TXT2 }}>Temperatura {temp === "" ? "(in arrivo…)" : "· automatica, puoi correggerla"}</span>
              <input type="number" inputMode="numeric" value={temp} onFocus={e => keepInView(e.target)} onChange={e => setTemp(e.target.value)} placeholder="—" aria-label="Temperatura in gradi" style={{ width: 58, minHeight: 32, textAlign: "right", border: "none", outline: "none", background: "none", fontSize: 17, fontWeight: 700, color: TXT, fontFamily: "'Inter',sans-serif" }} />
              <span style={{ fontSize: 16, fontWeight: 700, color: TXT }}>°</span>
            </div>
            <GeoChip />
            <OfflineChip />
            <AiChip0 />
            {ai?.error && <AiChip />}
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={retake} aria-label="Rifai la foto" title="Rifai" style={{ width: 50, minHeight: 50, borderRadius: 16, border: `1px solid ${LINE}`, background: NIGHT3, color: TXT, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="undo" size={20} color={TXT} sw={2} /></button>
              <button onClick={savePhoto} title="Salva nel telefono" aria-label={saved ? "Foto salvata nel telefono" : "Salva la foto nel telefono"} style={{ width: 50, minHeight: 50, borderRadius: 16, border: `1px solid ${saved ? "#3BA776" : LINE}`, background: saved ? "rgba(59,167,118,.16)" : NIGHT3, color: saved ? "#9BE7BF" : TXT, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name={saved ? "check" : "download"} size={20} color={saved ? "#9BE7BF" : TXT} sw={2} /></button>
              <button onClick={() => { if (!geoReal) { onAskGeo && onAskGeo(); setGeoAsk(true); return; } publish(); }} disabled={posting || !!ai?.block} aria-disabled={!canPublish} style={{ flex: 1, minHeight: 50, borderRadius: 16, border: "none", background: ai?.block ? NIGHT3 : HONEY, color: ai?.block ? TXT2 : INK, fontWeight: 700, fontSize: 15, cursor: (posting || ai?.block) ? "not-allowed" : "pointer", opacity: posting ? .6 : 1, fontFamily: "'Inter',sans-serif", boxShadow: ai?.block ? "none" : `0 10px 26px ${HONEY}55`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {!geoReal && <NavIcon name="pin" size={17} color={INK} sw={2.2} />}{ai?.offline && !ai?.slow && geoReal && <NavIcon name="bag" size={17} color={INK} sw={2.2} />}
                {posting ? (armed ? `Controllo ${step}/4…` : "Pubblicazione…") : !geoReal ? "Serve la posizione" : ai?.block ? "Non pubblicabile" : "Pubblica ora"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── PROFILE ──────────────────────────────────────────────────────────────────
// 14.83: righe e tessere del Profilo definite fuori dal componente (prima: ricreate a ogni render → il <select> Lingua perdeva il fuoco su iPhone, gli interruttori non animavano, le miniature si ricaricavano)
const ProfileRow = ({ icon, title, sub, onClick, right, border = true, honey, control }) => (
    <div onClick={control ? undefined : onClick} role={control ? undefined : right === undefined ? "button" : "switch"} tabIndex={control ? undefined : 0} onKeyDown={control || !onClick ? undefined : e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }} aria-checked={control || right === undefined ? undefined : !!right} style={{ width: "100%", background: "transparent", border: "none", borderBottom: border ? `1px solid ${LINE}` : "none", padding: "13px 14px", display: "flex", alignItems: "center", gap: 12, cursor: control ? "default" : "pointer", fontFamily: "'Inter',sans-serif" }}>
      <div style={{ width: 38, height: 38, borderRadius: 12, background: honey ? "rgba(245,184,46,.16)" : MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{typeof icon === "string" ? <NavIcon name={icon} size={20} color={honey ? HONEY2 : TXT} sw={1.9} /> : icon}</div>
      <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14.5, color: TXT }}>{title}</div>
        <div style={{ fontSize: 12, color: TXT2, lineHeight: 1.35 }}>{sub}</div>
      </div>
      {control ? control : right === undefined ? <NavIcon name="chevron" size={18} color={TXT2} sw={2.2} /> : (
        <div style={{ width: 44, height: 26, borderRadius: 13, background: right ? HONEY : NIGHT3, border: right ? "none" : `1px solid ${LINE}`, position: "relative", transition: "background .2s", flexShrink: 0 }}>
          <div style={{ position: "absolute", top: 3, left: 3, transform: right ? "translateX(18px)" : "none", width: 20, height: 20, borderRadius: "50%", background: right ? INK : TXT2, transition: "transform .2s ease-out" }} />
        </div>
      )}
    </div>
  );
const ProfileTile = ({ p, big, list, onOpenPhoto }) => {
    const d = p.ts ? new Date(p.ts) : null; const when = d && !isNaN(d) ? `${d.toLocaleDateString(LOCALE(), { day: "2-digit", month: "2-digit" })} · ${d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" })}` : (p.time || "");
    return (
      <button onClick={() => onOpenPhoto && onOpenPhoto({ ...p, caption: `${when}${p.city ? " · " + p.city : ""}${p.caption ? " — " + p.caption : ""}` }, list)} aria-label={`Apri il cielo del ${when.replace(" · ", " alle ")}${p.city ? " a " + p.city : ""}`} style={{ position: "relative", gridColumn: big ? "span 2" : undefined, gridRow: big ? "span 2" : undefined, aspectRatio: "1 / 1", borderRadius: 14, overflow: "hidden", background: NIGHT3, cursor: "pointer", border: "none", padding: 0, width: "100%" }}>   /* 14.43: anche la grande è quadrata */
        <img src={p.thumb || p.img} alt="" loading="lazy" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        {p.awarded && <span style={{ position: "absolute", left: 7, top: 7, width: 24, height: 24, borderRadius: "50%", background: HONEY, display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="trophy" size={13} color={INK} sw={2.2} /></span>}
        {p.temp != null && Number.isFinite(p.temp) && <span style={{ position: "absolute", right: 7, top: 7, fontSize: 12, fontWeight: 700, color: "#fff", background: "rgba(0,0,0,.42)", padding: "3px 6px", borderRadius: 999 }}>{Math.round(p.temp)}°</span>}
        <span style={{ position: "absolute", left: 7, bottom: 7, display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, fontWeight: 700, color: HONEY2, background: "rgba(0,0,0,.42)", padding: "3px 7px", borderRadius: 999 }}><NavIcon name="starFill" size={10} />{p.stars}</span>
        {big && when && <span style={{ position: "absolute", right: 7, bottom: 7, fontSize: 12, fontWeight: 700, color: "#fff", background: "rgba(0,0,0,.42)", padding: "3px 7px", borderRadius: 999 }}>{when}</span>}
      </button>
    );
  };

// 15.11: «Chat private» — l'elenco delle api con cui ci si è scritti, la più recente in alto
function InboxView({ rows, loading, unreadBy, onOpen, onBack, people }) {
  const [q, setQ] = useState("");   // 15.13: ricerca di un'ape in cima all'elenco
  const ql = q.trim().toLowerCase();
  const allRows = rows;
  const others = ql ? (people || []).filter(p => p.id && (p.name || "").toLowerCase().includes(ql) && !allRows.some(r => r.id === p.id)).slice().sort((a, b) => a.name.localeCompare(b.name, "it")).slice(0, 40) : [];
  rows = ql ? allRows.filter(r => (r.name || "").toLowerCase().includes(ql)) : allRows;
  const when = at => { const d = new Date(at); if (isNaN(d)) return ""; const now = new Date(); const same = d.toDateString() === now.toDateString(); return same ? d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString(LOCALE(), { day: "2-digit", month: "2-digit" }); };
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: BODY }}>
      <Header title="Chat con le api" left={<button onClick={onBack} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0 }}><NavIcon name="back" size={26} color="#fff" sw={2.2} /></button>} />
      <div className="scr" style={{ flex: 1, minHeight: 0, overflowY: "auto", paddingBottom: "calc(16px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))" }}>
        <div style={{ position: "sticky", top: 0, zIndex: 2, padding: "10px 16px", background: BODY }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: CARD, borderRadius: 12, padding: "0 12px", minHeight: 44, border: `1px solid ${LINE}` }}>
            <NavIcon name="search" size={17} color={TXT2} />
            <input value={q} onChange={e => setQ(e.target.value)} type="search" enterKeyHint="search" autoCapitalize="none" autoCorrect="off" aria-label="Cerca un'ape" placeholder="Cerca un'ape…" style={{ flex: 1, minWidth: 0, height: 44, border: "none", outline: "none", background: "none", fontSize: 16, color: TXT, fontFamily: "'Inter',sans-serif" }} />
            {q && <button onClick={() => setQ("")} aria-label="Cancella la ricerca" style={{ background: "none", border: "none", cursor: "pointer", color: TXT2, fontSize: 20, lineHeight: 1, width: 36, height: 44, padding: 0 }}>×</button>}
          </div>
        </div>
        {ql && rows.length === 0 && others.length === 0 && <div style={{ padding: "34px 26px", textAlign: "center", color: TXT2, fontSize: 14, lineHeight: 1.55 }}>Nessuna ape con questo nome.</div>}
        {ql ? null : rows.length === 0
          ? <div style={{ padding: "44px 26px", textAlign: "center", color: TXT2, fontSize: 14, lineHeight: 1.55 }}>{loading ? "Carico le chat…" : <>Nessuna chat privata per ora.<br />Per scrivere a un'ape apri il suo profilo e tocca «Scrivi».</>}</div>
          : null}
        {rows.map(r => { const n = unreadBy[r.id] || 0; return (
            <button key={r.id} onClick={() => onOpen(r)} aria-label={n > 0 ? `Chat con ${r.name}: ${n} da leggere` : `Chat con ${r.name}`} style={{ width: "100%", display: "flex", alignItems: "center", gap: 13, padding: "12px 16px", minHeight: 70, background: n > 0 ? HBLUE + "0C" : "transparent", border: "none", borderBottom: `1px solid ${LINE}`, cursor: "pointer", textAlign: "left", fontFamily: "'Inter',sans-serif" }}>
              <UserAvatar src={r.ava} size={50} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <b data-notr="1" style={{ flex: 1, minWidth: 0, fontSize: 15.5, color: TXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</b>
                  <span style={{ fontSize: 12, color: n > 0 ? HONEY2 : TXT2, fontWeight: n > 0 ? 700 : 500, flexShrink: 0 }}>{when(r.at)}</span>
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 3 }}>
                  <span data-notr="1" style={{ flex: 1, minWidth: 0, fontSize: 13.5, color: n > 0 ? TXT : TXT2, fontWeight: n > 0 ? 600 : 400, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.mine ? "Tu: " : ""}{r.text}</span>
                  {n > 0 && <span style={{ minWidth: 22, height: 22, padding: "0 6px", boxSizing: "border-box", borderRadius: 11, background: "#E5484D", color: "#fff", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{n > 99 ? "99+" : n}</span>}
                </span>
              </span>
            </button>); })}
        {others.length > 0 && <div style={{ padding: "14px 16px 6px", fontSize: 12, fontWeight: 700, letterSpacing: ".06em", color: TXT2, textTransform: "uppercase" }}>Altre api</div>}
        {others.map(p => (
          <button key={p.id} onClick={() => onOpen(p)} aria-label={`Scrivi a ${p.name}`} style={{ width: "100%", display: "flex", alignItems: "center", gap: 13, padding: "10px 16px", minHeight: 64, background: "transparent", border: "none", borderBottom: `1px solid ${LINE}`, cursor: "pointer", textAlign: "left", fontFamily: "'Inter',sans-serif" }}>
            <UserAvatar src={p.ava} size={44} />
            <b data-notr="1" style={{ flex: 1, minWidth: 0, fontSize: 15, color: TXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</b>
            <span style={{ fontSize: 13, fontWeight: 700, color: HONEY2, flexShrink: 0 }}>Scrivi</span>
          </button>))}
      </div>
    </div>
  );
}

function ProfileView({ onOpenInbox, dmUnread = 0, onDeleteAccount, onGender, user, posts, onLogout, onBack, onAvatar, onOpenNotif, notif, onDelete, onEdit, followingList, followersList, onFollow, following, onOpenPhoto, onRename, onRenameCity, isAdmin, onBroadcast, onToggleReceipts, postsCount, onArchive, onlineCount, geoPrecise, onToggleGeo, km, setKm }) {
  // 14.37: tavola 4 — copertina con l'ultimo cielo, grado, statistiche, Raggio, griglia
  const [followTab, setFollowTab] = useState(null);
  const mine = posts.filter(p => p.mine).slice().sort((a, b) => new Date(b.ts) - new Date(a.ts));
  const nMine = (typeof postsCount === "number" && postsCount >= mine.length) ? postsCount : mine.length;   // il conteggio vero dal database
  const stars = mine.reduce((s, p) => s + p.stars, 0);
  const rank = beeStars(nMine);
  const [editing, setEditing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const cover = mine[0]?.img || null;
  const now = new Date(), thisMonth = mine.filter(p => { const d = new Date(p.ts); return !isNaN(d) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); });
  const shown = thisMonth.slice(0, 8);                    // 14.46: il mese in corso; il resto sta dietro la tessera «+N»
  const rest = Math.max(0, nMine - shown.length);
  return (
    <>
      <div style={{ flex: 1, overflowY: "auto", background: BODY, position: "relative" }}>
        {/* COPERTINA: l'ultimo cielo */}
        <div style={{ position: "relative", height: 230, paddingTop: "var(--bw-sat, env(safe-area-inset-top, 0px))", boxSizing: "content-box", background: cover ? NIGHT3 : "linear-gradient(180deg,#2E1F5E 0%,#C04A6E 60%,#F2A65A 100%)", overflow: "hidden" }}>
          {cover && <img src={cover} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to bottom, rgba(0,0,0,.3), rgba(0,0,0,0) 35%, ${NIGHT} 100%)` }} />
          <button onClick={onBack} title="Indietro" aria-label="Torna indietro" style={{ position: "absolute", top: "calc(12px + var(--bw-sat, env(safe-area-inset-top, 0px)))", left: 14, width: 44, height: 44, borderRadius: "50%", border: "1px solid rgba(255,255,255,.14)", background: "rgba(0,0,0,.35)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><NavIcon name="back" size={22} color="#fff" /></button>
          <button onClick={onOpenNotif} title="Impostazioni" aria-label="Apri le impostazioni" style={{ position: "absolute", top: "calc(12px + var(--bw-sat, env(safe-area-inset-top, 0px)))", right: 14, width: 44, height: 44, borderRadius: "50%", border: "1px solid rgba(255,255,255,.14)", background: "rgba(0,0,0,.35)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><NavIcon name="gear" size={20} color="#fff" sw={1.9} /></button>
        </div>
        {/* IDENTITÀ */}
        <div style={{ padding: "0 18px", marginTop: -58, position: "relative", display: "flex", alignItems: "flex-end", gap: 14 }}>
          <button onClick={() => setEditing(true)} aria-label="Cambia la foto del profilo" title="Cambia avatar" style={{ position: "relative", padding: 0, border: "none", background: "none", cursor: "pointer", flexShrink: 0 }}>
            <div style={{ width: 92, height: 92, borderRadius: 30, background: NIGHT2, border: `3px solid ${NIGHT}`, boxShadow: `0 0 0 2px ${HONEY}, 0 10px 30px rgba(0,0,0,.45)`, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <UserAvatar src={user.avatar} size={86} ring={false} />
            </div>
            <div title={`${beeRank(nMine)}`} style={{ position: "absolute", right: -8, bottom: -8, width: 34, height: 34, borderRadius: "50%", background: HONEY, border: `3px solid ${NIGHT}`, display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name={rank >= 5 ? "crown" : "bee"} size={17} color={INK} sw={2} /></div>
          </button>
          <div style={{ flex: 1, minWidth: 0, paddingBottom: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div data-notr="1" style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 24, letterSpacing: "-.6px", color: TXT, lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><span data-notr="1">{user.name}</span></div>
              {isAdmin && <span style={{ height: 20, padding: "0 7px", borderRadius: 10, background: MIST, color: TXT, fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", letterSpacing: ".06em", flexShrink: 0 }}>ADMIN</span>}
              {onRename && <button onClick={onRename} title="Modifica nome" aria-label="Modifica il nome" style={{ width: 44, height: 44, borderRadius: "50%", border: "none", background: MIST, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="edit" size={14} color={TXT} sw={2} /></button>}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, color: TXT2, marginTop: 6, fontWeight: 500 }}><NavIcon name="pin" size={12} color={TXT2} sw={2.2} /><span data-notr="1">{user.city}</span>{onRenameCity && <button onClick={onRenameCity} title="Modifica città" aria-label="Modifica la città" style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-14px 0 -14px -8px" }}><NavIcon name="edit" size={12} color={TXT2} sw={2} /></button>}</div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 6, fontSize: 12, fontWeight: 700, color: HONEY2, background: "rgba(245,184,46,.14)", padding: "4px 9px", borderRadius: 999 }}><NavIcon name={rank >= 5 ? "crown" : "starFill"} size={12} color={HONEY2} sw={2} />{beeRank(nMine)} · {stars} {stars === 1 ? "stella" : "stelle"}</div>
          </div>
        </div>
        {/* STATISTICHE */}
        <div style={{ display: "flex", margin: "16px 16px 0", background: NIGHT2, border: `1px solid ${LINE}`, borderRadius: 22, padding: "12px 4px" }}>
          {[{ l: "Cieli", v: nMine }, { l: "Stelle", v: stars, honey: true }, { l: "Seguiti", v: (followingList || []).length, tab: "Seguiti" }, { l: "Follower", v: (followersList || []).length, tab: "Follower" }].map((x, i) => (
            <button key={x.l} onClick={x.tab ? () => setFollowTab(t => t === x.tab ? null : x.tab) : undefined} aria-expanded={x.tab ? followTab === x.tab : undefined} style={{ flex: 1, background: followTab && followTab === x.tab ? MIST : "transparent", border: "none", borderLeft: i ? `1px solid ${LINE}` : "none", borderRadius: 12, padding: "4px 0", cursor: x.tab ? "pointer" : "default", fontFamily: "'Inter',sans-serif" }}>
              <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 22, letterSpacing: "-.5px", color: x.honey ? HONEY2 : TXT }}>{x.v}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".5px" }}>{x.l}</div>
            </button>
          ))}
        </div>
        {followTab && (
          <div style={{ background: NIGHT2, borderRadius: 18, border: `1px solid ${LINE}`, margin: "10px 16px 0", overflow: "hidden" }}>
            {((followTab === "Seguiti" ? followingList : followersList) || []).length === 0
              ? <div style={{ padding: "18px 16px", color: TXT2, fontSize: 13.5, textAlign: "center" }}>{followTab === "Seguiti" ? "Non segui ancora nessuno." : "Nessun follower per ora — pubblica bei cieli!"}</div>
              : (followTab === "Seguiti" ? followingList : followersList).map(c => (
                <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderBottom: `1px solid ${LINE}` }}>
                  <UserAvatar src={c.ava} size={38} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div data-notr="1" style={{ fontWeight: 600, fontSize: 14, color: TXT }}><span data-notr="1">{c.name}</span></div>
                    {c.city && <div data-notr="1" style={{ fontSize: 12, color: TXT2 }}><span data-notr="1">{c.city}</span></div>}
                  </div>
                  {onFollow && <button onClick={() => onFollow(c)} style={{ fontSize: 12, fontWeight: 700, fontFamily: "'Inter',sans-serif", height: 32, padding: "0 12px", borderRadius: 16, cursor: "pointer", border: isFol(following, c) ? `1px solid ${LINE}` : "none", background: isFol(following, c) ? "transparent" : HONEY, color: isFol(following, c) ? TXT : INK }}>{isFol(following, c) ? "Seguito" : "Segui"}</button>}
                </div>
              ))}
          </div>
        )}
        {/* AZIONI */}
        {/* 15.12: «Chat private» in evidenza, sopra «Tutti i cieli» e «Impostazioni» */}
        {onOpenInbox && <button onClick={onOpenInbox} aria-label={dmUnread > 0 ? `Chat con le api: ${dmUnread} messaggi da leggere` : "Apri le chat con le api"} style={{ position: "relative", width: "calc(100% - 32px)", minHeight: 50, margin: "12px 16px 0", borderRadius: 14, border: "none", background: HONEY, color: INK, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, boxShadow: `0 8px 22px ${HONEY}44` }}><NavIcon name="commentFill" size={19} color={INK} />Chat con le api{dmUnread > 0 && <span style={{ minWidth: 22, height: 22, padding: "0 6px", boxSizing: "border-box", borderRadius: 11, background: "#E5484D", color: "#fff", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center", border: `2px solid ${HONEY}` }}>{dmUnread > 99 ? "99+" : dmUnread}</span>}</button>}
        <div style={{ display: "flex", gap: 8, margin: "10px 16px 0" }}>
          {onArchive && <button onClick={onArchive} aria-label="Apri tutti i tuoi cieli, mese per mese" style={{ flex: 1, height: 44, borderRadius: 14, border: "none", background: ELEC, color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}>Tutti i cieli</button>}
          <button onClick={onOpenNotif} style={{ flex: 1, height: 44, borderRadius: 14, border: `1px solid ${LINE}`, background: NIGHT3, color: TXT, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><NavIcon name="gear" size={16} color={TXT} sw={2} />Impostazioni</button>
        </div>
        {/* RAGGIO */}
        {setKm && <div role="group" aria-label="Raggio" style={{ display: "flex", alignItems: "center", gap: 6, margin: "10px 16px 0", background: MIST, border: `1px solid ${LINE}`, borderRadius: 14, padding: "6px 8px 6px 12px" }}>
          <NavIcon name="pin" size={14} color={TXT2} sw={2.2} /><span style={{ fontSize: 13, fontWeight: 700, color: TXT, marginRight: 4 }}>Raggio</span>
          {KM_STEPS.map(v => { const on = km === v; return <button key={v} onClick={() => setKm(v)} aria-pressed={on} style={{ flex: 1, height: 44, borderRadius: 12, border: "none", background: on ? HONEY : "transparent", color: on ? INK : TXT2, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{v}</button>; })}
          <span style={{ fontSize: 12, color: TXT2, fontWeight: 600 }}>km</span>
        </div>}
        {/* I MIEI CIELI */}
        <div style={{ padding: "16px 16px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, letterSpacing: ".06em", textTransform: "uppercase" }}>I miei cieli · {new Date().toLocaleDateString(LOCALE(), { month: "long" })}</div>
            {onArchive && nMine > 0 && <button onClick={onArchive} style={{ background: "none", border: "none", padding: "0 4px", minHeight: 36, fontSize: 12, fontWeight: 700, color: HONEY2, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Tutti ({nMine})</button>}
          </div>
          {nMine === 0
            ? <div style={{ background: NIGHT2, border: `1px solid ${LINE}`, borderRadius: 18, padding: "22px 16px", textAlign: "center", color: TXT2, fontSize: 13, marginBottom: 12 }}>Nessun cielo ancora — scatta il tuo meteo!</div>
            : <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gridAutoRows: "minmax(0, 1fr)", gap: 6, marginBottom: 12 }}>
                {shown.map((p, k) => <ProfileTile onOpenPhoto={onOpenPhoto} key={p.id} p={p} big={k === 0 && shown.length > 1} list={shown} />)}
                {rest > 0 && <button onClick={onArchive} aria-label={`Altri ${rest} cieli: apri tutti i tuoi cieli`} style={{ aspectRatio: "1 / 1", borderRadius: 14, border: `1px dashed ${HONEY}88`, background: "rgba(245,184,46,.08)", color: HONEY2, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, fontFamily: "'Inter',sans-serif", padding: 0, width: "100%" }}>{/* 14.46: quante ne restano */}
                  <span style={{ fontSize: 22, fontWeight: 700, lineHeight: 1 }}>+{rest}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: TXT2 }}>{shown.length ? "altri cieli" : "tutti i cieli"}</span>
                </button>}
              </div>}
          {/* IMPOSTAZIONI */}
          <div style={{ background: NIGHT2, border: `1px solid ${LINE}`, borderRadius: 18, overflow: "hidden" }}>
            <ProfileRow icon="bell" title="Configurazione" sub={notif?.enabled ? `Avvisi attivi · entro ${notif.radiusKm} km` : "Avvisi disattivati"} onClick={onOpenNotif} />
            <ProfileRow icon="globe" title="Lingua" sub={(getLangChoice() ? ({ it: "Italiano", en: "English" }[getLangChoice()]) : "Automatica") + " · " + (getLang() === "it" ? "Italiano" : "English")} control={<select value={getLangChoice()} onChange={e => { setLangChoice(e.target.value); setTimeout(() => window.location.reload(), 150); }} aria-label="Lingua" style={{ background: NIGHT3, color: TXT, border: `1px solid ${LINE}`, borderRadius: 10, padding: "6px 8px", fontFamily: "'Inter',sans-serif", fontSize: 13 }}><option value="">Automatica</option><option value="it">Italiano</option><option value="en">English</option></select>} />
            {onGender && <ProfileRow icon="bee" title="Chi sei" sub={({ f: "Donna", m: "Uomo", x: "Altro" }[user.gender] || "Non indicato") + " · facoltativo, serve solo alle statistiche dell'alveare, mai mostrato"} control={<select value={user.gender || ""} onChange={e => onGender(e.target.value || null)} aria-label="Chi sei" style={{ background: NIGHT3, color: TXT, border: `1px solid ${LINE}`, borderRadius: 10, padding: "6px 8px", fontFamily: "'Inter',sans-serif", fontSize: 13 }}><option value="">—</option><option value="f">Donna</option><option value="m">Uomo</option><option value="x">Altro</option></select>} />}
            {onToggleReceipts && <ProfileRow icon={<span style={{ fontSize: 15, fontWeight: 700, color: TXT, letterSpacing: "-1px" }}>✓✓</span>} title="Conferma di lettura" sub={user.readReceipts !== false ? "Attiva · chi ti scrive vede quando hai letto" : "Disattivata · nessuna spunta di lettura"} onClick={() => onToggleReceipts(!(user.readReceipts !== false))} right={user.readReceipts !== false} />}
            <ProfileRow icon="pin" title="Posizione precisa" sub="Sempre attiva · zona di ~1 km, mai la casa. Se il telefono la nega: Impostazioni → Safari → Posizione → Consenti" border={false} />
          </div>
          {isAdmin && onlineCount != null && <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, fontSize: 13, color: TXT2 }}><span style={{ width: 9, height: 9, borderRadius: "50%", background: "#4ADE80", display: "inline-block" }} /> <b style={{ color: TXT }}>{onlineCount}</b> api online adesso</div>}
          {isAdmin && <div style={{ background: NIGHT2, border: `1px solid ${HONEY}55`, borderRadius: 18, overflow: "hidden", marginTop: 10 }}>
            <ProfileRow icon="gear" honey title="Area riservata" sub="Il cruscotto degli amministratori: api, cieli, assistenza, segnalazioni" onClick={() => { try { window.open("/admin.html", "_blank"); } catch (_) { location.href = "/admin.html"; } }} />
            <ProfileRow icon="bell" honey title="Messaggio all'alveare" sub="Invia un avviso a tutte le api (solo admin)" onClick={onBroadcast} border={false} />
          </div>}
          <button onClick={onLogout} style={{ width: "100%", marginTop: 12, padding: 13, minHeight: 46, borderRadius: 14, border: `1px solid ${RED}55`, background: "rgba(240,86,91,.08)", color: "#FFB4B6", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "'Inter',sans-serif" }}><NavIcon name="logout" size={16} color="#FFB4B6" /> Logout</button>
          {onDeleteAccount && <button onClick={onDeleteAccount} style={{ width: "100%", marginTop: 10, padding: 12, minHeight: 44, borderRadius: 14, border: "none", background: "none", color: "#FFB4B6", fontWeight: 600, fontSize: 13.5, cursor: "pointer", fontFamily: "'Inter',sans-serif", opacity: .85 }}>Elimina il mio account</button>}{/* 14.74 */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, color: TXT2, fontSize: 12.5, fontWeight: 600, marginTop: 14, paddingBottom: "calc(24px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", letterSpacing: ".03em" }}><NavIcon name="bee" size={14} color={HONEY2} sw={1.8} />Beeweat v{APP_VERSION}</div>
        </div>
      </div>
      {editing && <AvatarEditor current={user.avatar} onPick={a => { onAvatar(a); setEditing(false); }} onClose={() => setEditing(false)} />}
    </>
  );
}

// ─── PAGINA PUBBLICA DI UN UTENTE (con i suoi post) ───────────────────────────
const UserTile = ({ p, big, list, onOpenPhoto, onStar }) => {
    const d = p.ts ? new Date(p.ts) : null; const when = d && !isNaN(d) ? `${d.toLocaleDateString(LOCALE(), { day: "2-digit", month: "2-digit" })} · ${d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" })}` : (p.time || "");
    return (
      <div style={{ position: "relative", gridColumn: big ? "span 2" : undefined, gridRow: big ? "span 2" : undefined, aspectRatio: big ? undefined : "1 / 1", borderRadius: 14, overflow: "hidden", background: NIGHT3, minHeight: big ? 0 : undefined }}>
        <button onClick={() => onOpenPhoto && onOpenPhoto({ ...p, caption: `${when}${p.city ? " · " + p.city : ""}${p.caption ? " — " + p.caption : ""}` }, list)} aria-label={`Apri il cielo del ${when}`} style={{ position: "absolute", inset: 0, border: "none", padding: 0, background: "none", cursor: "pointer" }}><img src={p.thumb || p.img} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /></button>
        {p.awarded && <span style={{ position: "absolute", left: 7, top: 7, width: 24, height: 24, borderRadius: "50%", background: HONEY, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}><NavIcon name="trophy" size={13} color={INK} sw={2.2} /></span>}
        {p.temp != null && Number.isFinite(p.temp) && <span style={{ position: "absolute", right: 7, top: 7, fontSize: 12, fontWeight: 700, color: "#fff", background: "rgba(0,0,0,.42)", padding: "3px 6px", borderRadius: 999, pointerEvents: "none" }}>{Math.round(p.temp)}°</span>}
        <button onClick={e => { e.stopPropagation(); onStar && onStar(p.id); }} aria-pressed={!!p.starred} aria-label={p.starred ? "Togli la stella" : "Metti una stella"} style={{ position: "absolute", left: 7, bottom: 7, display: "inline-flex", alignItems: "center", gap: 3, height: 24, padding: "0 8px", borderRadius: 999, border: "none", fontSize: 12, fontWeight: 700, color: p.starred ? INK : HONEY2, background: p.starred ? HONEY : "rgba(0,0,0,.42)", cursor: onStar ? "pointer" : "default", fontFamily: "'Inter',sans-serif" }}><NavIcon name={p.starred ? "starFill" : "star"} size={11} color={p.starred ? INK : HONEY2} sw={2.4} />{p.stars}</button>
        {big && when && <span style={{ position: "absolute", right: 7, bottom: 7, fontSize: 12, fontWeight: 700, color: "#fff", background: "rgba(0,0,0,.42)", padding: "3px 7px", borderRadius: 999, pointerEvents: "none" }}>{when}</span>}
      </div>
    );
  };
const UserBtn = ({ onClick, children, honey, danger, outline }) => <button onClick={onClick} style={{ flex: 1, minWidth: 0, height: 44, borderRadius: 14, border: outline ? `1px solid ${danger ? RED + "66" : LINE}` : "none", background: honey ? HONEY : danger && !outline ? RED : NIGHT3, color: honey ? INK : danger && outline ? "#FFB4B6" : "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, whiteSpace: "nowrap" }}>{children}</button>;

function UserProfileView({ profile, posts, events, isFollowing, onFollow, onBack, onChat, onPostChat, onOpenEvent, isAdmin, onBan, onEdit, onDeleteUser, onOpenPhoto, onStar, onAdminEdit, onView, onAllSkies, isBlocked, onBlock }) {   // 14.81: isBlocked/onBlock
  // 14.40: come il tuo Profilo — copertina, avatar, grado, statistiche, Scrivi · Segui, griglia dei cieli
  const mine = posts.filter(p => (profile.uid && p.uid) ? p.uid === profile.uid : p.user === profile.name).slice().sort((a, b) => new Date(b.ts) - new Date(a.ts));   // 14.83: per id, gli omonimi non si mescolano
  const nPosts = profile.postsCount ?? mine.length;
  const rank = beeStars(nPosts);
  const myEvents = (events || []).filter(e => (profile.uid && e.uid) ? e.uid === profile.uid : e.user === profile.name);   // 14.85: per id
  const totStars = mine.reduce((s, p) => s + (p.stars || 0), 0);
  const cover = mine[0]?.img || null;
  return (
    <>
      <div style={{ flex: 1, overflowY: "auto", background: BODY, position: "relative" }}>
        <div style={{ position: "relative", height: 230, paddingTop: "var(--bw-sat, env(safe-area-inset-top, 0px))", boxSizing: "content-box", background: cover ? NIGHT3 : "linear-gradient(180deg,#0E2A5C 0%,#1F4C9E 50%,#8FC1EC 100%)", overflow: "hidden" }}>
          {cover && <img src={cover} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to bottom, rgba(0,0,0,.3), rgba(0,0,0,0) 35%, ${NIGHT} 100%)` }} />
          <button onClick={onBack} title="Indietro" aria-label="Torna indietro" style={{ position: "absolute", top: "calc(12px + var(--bw-sat, env(safe-area-inset-top, 0px)))", left: 14, width: 44, height: 44, borderRadius: "50%", border: "1px solid rgba(255,255,255,.14)", background: "rgba(0,0,0,.35)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><NavIcon name="back" size={22} color="#fff" /></button>
        </div>
        <div style={{ padding: "0 18px", marginTop: -58, position: "relative", display: "flex", alignItems: "flex-end", gap: 14 }}>
          <div style={{ position: "relative", flexShrink: 0 }}>
            <div style={{ width: 92, height: 92, borderRadius: 30, background: NIGHT2, border: `3px solid ${NIGHT}`, boxShadow: `0 0 0 2px ${HONEY}, 0 10px 30px rgba(0,0,0,.45)`, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}><UserAvatar src={profile.ava} size={86} ring={false} /></div>
            <div title={beeRank(nPosts)} style={{ position: "absolute", right: -8, bottom: -8, width: 34, height: 34, borderRadius: "50%", background: HONEY, border: `3px solid ${NIGHT}`, display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name={rank >= 5 ? "crown" : "bee"} size={17} color={INK} sw={2} /></div>
          </div>
          <div style={{ flex: 1, minWidth: 0, paddingBottom: 4 }}>
            <div data-notr="1" style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 24, letterSpacing: "-.6px", color: TXT, lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><span data-notr="1">{profile.name}</span></div>
            <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, color: TXT2, marginTop: 6, fontWeight: 500 }}><NavIcon name="pin" size={12} color={TXT2} sw={2.2} /><span data-notr="1">{profile.city}</span></div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 6, fontSize: 12, fontWeight: 700, color: HONEY2, background: "rgba(245,184,46,.14)", padding: "4px 9px", borderRadius: 999 }}><NavIcon name={rank >= 5 ? "crown" : "starFill"} size={12} color={HONEY2} sw={2} />{beeRank(nPosts)} · {totStars} {totStars === 1 ? "stella" : "stelle"}</div>
          </div>
        </div>
        <div style={{ display: "flex", margin: "16px 16px 0", background: NIGHT2, border: `1px solid ${LINE}`, borderRadius: 22, padding: "12px 4px" }}>
          {[{ l: "Cieli", v: nPosts }, { l: "Stelle", v: totStars, honey: true }, { l: "Eventi", v: myEvents.length }].map((x, i) => (
            <div key={x.l} style={{ flex: 1, textAlign: "center", borderLeft: i ? `1px solid ${LINE}` : "none" }}>
              <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 22, letterSpacing: "-.5px", color: x.honey ? HONEY2 : TXT }}>{x.v}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".5px" }}>{x.l}</div>
            </div>
          ))}
        </div>
        {isBlocked ? (   // 14.81: ape bloccata — niente Scrivi/Segui, solo la via per sbloccare
          <div style={{ margin: "10px 16px 0", padding: "12px 14px", borderRadius: 14, background: "rgba(240,86,91,.12)", border: `1px solid ${RED}55`, display: "flex", alignItems: "center", gap: 10 }}>
            <NavIcon name="block" size={18} color="#FFB4B6" sw={2.2} />
            <div style={{ flex: 1, minWidth: 0, fontSize: 13, color: TXT, lineHeight: 1.4 }}><b>Hai bloccato questa ape.</b> Non vedi i suoi cieli e i suoi messaggi, e lei non può scriverti.</div>
            <button onClick={() => onBlock && onBlock(profile, false)} style={{ height: 36, padding: "0 12px", borderRadius: 10, border: `1px solid ${LINE}`, background: NIGHT3, color: TXT, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif", flexShrink: 0 }}>Sblocca</button>
          </div>
        ) : (
        <div style={{ display: "flex", gap: 8, margin: "10px 16px 0" }}>
          <UserBtn onClick={() => onChat(profile)} honey><NavIcon name="comment" size={16} color={INK} sw={2.2} />Scrivi</UserBtn>
          <UserBtn onClick={() => onFollow(profile)} outline={!!isFollowing}>{isFollowing ? <><NavIcon name="check" size={16} color="#fff" sw={2.4} />Seguito</> : <><NavIcon name="plus" size={16} color="#fff" sw={2.4} />Segui</>}</UserBtn>
          {onBlock && profile.uid && <button onClick={() => { if (confirm(`Bloccare ${profile.name}?\n\nNon vedrai più i suoi cieli, commenti e messaggi, e lei non potrà scriverti. Puoi sbloccarla quando vuoi da questa pagina.`)) onBlock(profile, true); }} aria-label={`Blocca ${profile.name}`} title="Blocca" style={{ width: 44, height: 44, borderRadius: 14, border: `1px solid ${RED}66`, background: NIGHT3, color: "#FFB4B6", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="block" size={18} color="#FFB4B6" sw={2.2} /></button>}{/* 14.81 */}
        </div>
        )}
        {isAdmin && <div style={{ display: "flex", gap: 8, margin: "8px 16px 0" }}>
          <UserBtn onClick={() => onAdminEdit && onAdminEdit(profile)} outline><NavIcon name="edit" size={15} color="#fff" sw={2} />Correggi</UserBtn>
          <UserBtn onClick={() => onBan && onBan(profile)} outline danger>Sospendi</UserBtn>
          <UserBtn onClick={() => onDeleteUser && onDeleteUser(profile)} danger>Elimina</UserBtn>
        </div>}
        {myEvents.length > 0 && (
          <div style={{ padding: "16px 16px 0" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Eventi pubblicati</div>
            {myEvents.map(e => (
              <button key={e.id} onClick={() => onOpenEvent && onOpenEvent(e)} style={{ width: "100%", textAlign: "left", background: NIGHT2, border: `1px solid ${LINE}`, borderRadius: 16, padding: "11px 12px", marginBottom: 8, cursor: "pointer", display: "flex", alignItems: "center", gap: 12, fontFamily: "'Inter',sans-serif" }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(36,87,214,.22)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name={evIcon(e)} size={20} color="#9CC1FF" sw={1.9} /></span>
                <span style={{ flex: 1, minWidth: 0 }}><span data-notr="1" style={{ display: "block", fontWeight: 700, fontSize: 14.5, color: TXT, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.title}</span><span style={{ display: "block", fontSize: 12, color: TXT2, marginTop: 1 }}><span data-notr="1">{e.place}</span>{e.time ? ` · ${e.time}` : ""}</span></span>
                {e.sev && <span style={{ fontSize: 12, fontWeight: 700, color: "#9CC1FF", background: "rgba(36,87,214,.3)", borderRadius: 999, padding: "4px 9px", flexShrink: 0 }}>{e.sev}</span>}
              </button>
            ))}
          </div>
        )}
        <div style={{ padding: "16px 16px 24px" }}>
          {(() => {   // 14.49: come il tuo profilo — il mese in corso e una tessera «+N» per tutti gli altri
            const now = new Date(), month = mine.filter(p => { const d = new Date(p.ts); return !isNaN(d) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); });
            const shown = month.slice(0, 8), rest = Math.max(0, nPosts - shown.length);
            return <>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, letterSpacing: ".06em", textTransform: "uppercase" }}>I suoi cieli · {now.toLocaleDateString(LOCALE(), { month: "long" })}</div>
                {onAllSkies && nPosts > 0 && <button onClick={onAllSkies} style={{ background: "none", border: "none", padding: "0 4px", minHeight: 36, fontSize: 12, fontWeight: 700, color: HONEY2, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Tutti ({nPosts})</button>}
              </div>
              {nPosts === 0 && shown.length === 0
                ? <div style={{ background: NIGHT2, border: `1px solid ${LINE}`, borderRadius: 18, padding: "22px 16px", textAlign: "center", color: TXT2, fontSize: 13 }}>Nessun cielo da mostrare.</div>
                : <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gridAutoRows: "minmax(0, 1fr)", gap: 6 }}>
                    {shown.map((p, k) => <UserTile onOpenPhoto={onOpenPhoto} onStar={onStar} key={p.id} p={p} big={k === 0 && shown.length > 1} list={shown} />)}
                    {rest > 0 && onAllSkies && <button onClick={onAllSkies} aria-label={`Altri ${rest} cieli: apri tutti i cieli di ${profile.name}`} style={{ aspectRatio: "1 / 1", borderRadius: 14, border: `1px dashed ${HONEY}88`, background: "rgba(245,184,46,.08)", color: HONEY2, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, fontFamily: "'Inter',sans-serif", padding: 0, width: "100%" }}>
                      <span style={{ fontSize: 22, fontWeight: 700, lineHeight: 1 }}>+{rest}</span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: TXT2 }}>{shown.length ? "altri cieli" : "tutti i cieli"}</span>
                    </button>}
                  </div>}
            </>; })()}
        </div>
      </div>
    </>
  );
}

// ─── ADD CONTACT MODAL ──────────────────────────────────────────────────────
function AddContactModal({ people, contacts, onAdd, onClose }) {
  const dlg = useDialog(onClose, "Aggiungi contatto");
  const available = people.filter(p => !contacts.some(c => c.id === p.id));
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(20,40,65,.5)", display: "flex", alignItems: "flex-end", zIndex: 50 }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ width: "100%", background: CARD, borderRadius: "20px 20px 0 0", padding: "20px 16px 28px", maxHeight: "70%", overflowY: "auto" }}>
        <div style={{ fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 14 }}>Aggiungi contatto</div>
        {available.length === 0 ? <div style={{ color: TXT2, fontSize: 14, padding: "10px 0" }}>Hai già aggiunto tutti gli utenti disponibili 🎉</div> : available.map(p => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 0", borderBottom: `1px solid ${LINE}` }}>
            <img src={p.ava} style={{ width: 46, height: 46, borderRadius: "50%", objectFit: "cover" }} alt="" />
            <div style={{ flex: 1 }}><div data-notr="1" style={{ fontWeight: 600, color: TXT }}>{p.name}</div><div data-notr="1" style={{ fontSize: 12, color: TXT2 }}><span data-notr="1">{p.city}</span></div></div>
            <button onClick={() => onAdd(p)} style={{ width: 36, height: 36, borderRadius: "50%", background: HBLUE, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="plus" size={18} color="#fff" sw={2.4} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ADD EVENT MODAL ──────────────────────────────────────────────────────────
// ── Mappa (OpenStreetMap via Leaflet, caricato al bisogno) per gli eventi social ──
// 14.93 (sicurezza): la mappa degli eventi scrive titolo e categoria come HTML — vanno resi innocui prima, altrimenti un titolo
// costruito apposta eseguirebbe codice nel telefono di chi guarda la mappa.
const escHtml = v => String(v ?? "").replace(/[&<>"'`]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" }[c]));
let _leafletP = null;
const ensureLeaflet = () => {
  if (window.L) return Promise.resolve(window.L);
  if (_leafletP) return _leafletP;
  _leafletP = new Promise((res, rej) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"; css.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="; css.crossOrigin = "anonymous"; document.head.appendChild(css);   // 14.93: impronta del file, se cambia non si carica
    const sc = document.createElement("script"); sc.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"; sc.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="; sc.crossOrigin = "anonymous"; sc.onload = () => res(window.L); sc.onerror = rej; document.head.appendChild(sc);
  });
  return _leafletP;
};
function SocialMap({ events, me, onPick }) {
  const ref = useRef(null); const mapRef = useRef(null);
  useEffect(() => {
    let alive = true;
    ensureLeaflet().then(L => {
      if (!alive || !ref.current) return;
      if (!mapRef.current) {
        mapRef.current = L.map(ref.current, { zoomControl: false, attributionControl: true }).setView(me ? [me.lat, me.lng] : [41.9, 12.5], me ? 12 : 5);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(mapRef.current);
      }
      const map = mapRef.current;
      if (map._bwLayer) map.removeLayer(map._bwLayer);
      const layer = L.layerGroup().addTo(map); map._bwLayer = layer;
      if (me) { L.circleMarker([me.lat, me.lng], { radius: 14, color: "#123C6B", weight: 0, fillColor: "#123C6B", fillOpacity: .18 }).addTo(layer); L.circleMarker([me.lat, me.lng], { radius: 8, color: "#fff", weight: 3, fillColor: "#123C6B", fillOpacity: 1 }).addTo(layer).bindTooltip("Tu"); }
      const pts = [];
      events.forEach(e => {
        if (e.lat == null) return;
        const icon = L.divIcon({ className: "", html: `<div style="width:42px;height:42px;border-radius:50%;background:#fff;border:3px solid #123C6B;display:flex;align-items:center;justify-content:center;font-size:19px;box-shadow:0 4px 10px rgba(0,0,0,.22)">${escHtml(Array.from((e.cat || "🎉").split(" ")[0]).slice(0, 4).join(""))}</div>`, iconSize: [42, 42], iconAnchor: [21, 21] });
        L.marker([e.lat, e.lng], { icon }).addTo(layer).on("click", () => onPick && onPick(e)).bindTooltip(escHtml(e.title));
        pts.push([e.lat, e.lng]);
      });
      if (me) pts.push([me.lat, me.lng]);
      if (pts.length > 1) map.fitBounds(pts, { padding: [28, 28], maxZoom: 14 });
      setTimeout(() => map.invalidateSize(), 60);
    }).catch(() => {});
    return () => { alive = false; };
  }, [events, me?.lat, me?.lng]);
  useEffect(() => () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } }, []);
  return <div ref={ref} style={{ height: 220, borderRadius: 16, overflow: "hidden", boxShadow: `0 2px 14px ${HBLUE}1A`, background: NIGHT3, marginBottom: 12, position: "relative", zIndex: 0, isolation: "isolate" }} />;
}
// ── Condividi un evento: foglio nativo (WhatsApp, Messaggi…) o, in mancanza, copia negli appunti (14.12) ──
const shareEvent = async e => {
  const social = (e.kind || "meteo") === "social";
  const when = social ? (e.startsAt ? fmtWhen(e.startsAt) : "") : (e.time || "") + (e.ends ? ` · fino al ${String(e.ends).split("-").reverse().join("/")}` : "");
  const lines = [
    `${social ? "🎉" : (e.type || "⛈️")} ${e.title}`,
    when ? `🗓️ ${when}` : null,
    (e.address || e.place) ? `📍 ${e.address || e.place}` : null,
    e.description ? e.description : null,
    e.link ? e.link : null,
    e.contact ? `Contatto: ${e.contact}` : null,
    "— su Beeweat 🐝 " + (typeof location !== "undefined" ? location.origin : "https://beeweat.com"),
  ].filter(Boolean);
  const text = lines.join("\n");
  // 14.13: la foto intera dell'evento viaggia insieme al testo (dove il telefono lo permette)
  let files = [];
  if (e.img) {
    try {
      const blob = await (await fetch(e.img)).blob();
      const f = new File([blob], `beeweat_evento_${Date.now()}.jpg`, { type: blob.type || "image/jpeg" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) files = [f];
    } catch (_) {}
  }
  try {
    if (navigator.share) { await navigator.share(files.length ? { title: e.title, text, files } : { title: e.title, text }); return "shared"; }
  } catch (err) {
    if (err && err.name === "AbortError") return "cancel";
    if (files.length) { try { await navigator.share({ title: e.title, text }); return "shared"; } catch (e2) { if (e2 && e2.name === "AbortError") return "cancel"; } }   // senza foto, se il foglio rifiuta i file
  }
  try { await navigator.clipboard.writeText(text); alert("Testo dell'evento copiato: incollalo dove vuoi 📋"); return "copied"; } catch (_) {}
  try { window.prompt("Copia il testo dell'evento:", text); } catch (_) {}
  return "prompt";
};
const ShareBtn = ({ e, dark }) => (
  <button onClick={ev => { ev.stopPropagation(); shareEvent(e); }} title="Condividi l'evento" aria-label={`Condividi l'evento ${e.title || ""}`.trim()} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, height: 44, padding: "0 16px", borderRadius: 22, border: "none", background: dark ? HBLUE : ACCENT, color: dark ? "#fff" : TXT, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 12.5, cursor: "pointer", flexShrink: 0 }}>
    <NavIcon name="send" size={15} color={dark ? "#fff" : TXT} sw={2.2} />Condividi
  </button>
);
const fmtWhen = iso => { if (!iso) return ""; const d = new Date(iso); return d.toLocaleDateString(LOCALE(), { weekday: "short", day: "numeric", month: "short" }) + " · " + d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" }); };
function SocialEventCard({ e, onOpen, focused, canEdit, onEdit }) {
  const [more, setMore] = useState(false);
  return (
    <div id={"event-" + e.id} className="fade-up" style={{ background: CARD, borderRadius: 22, padding: 14, marginBottom: 12, boxShadow: focused ? `0 0 0 4px ${ACCENT}33, 0 6px 20px ${ACCENT}55` : "0 6px 20px rgba(18,60,107,.10)", border: focused ? `2px solid ${ACCENT}` : "none" }}>{/* 14.0b */}
      <div style={{ display: "flex", gap: 12 }}>
        {e.startsAt
          ? <div style={{ width: 58, alignSelf: "stretch", minHeight: 76, borderRadius: 16, background: ACCENT, color: INK, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em" }}>{new Date(e.startsAt).toLocaleDateString(LOCALE(), { weekday: "short" }).replace(".", "").toUpperCase()}</div>
              <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 28, fontWeight: 700, lineHeight: 1 }}>{new Date(e.startsAt).getDate()}</div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{new Date(e.startsAt).toLocaleDateString(LOCALE(), { month: "short" }).replace(".", "").toUpperCase()}</div>
            </div>
          : <div style={{ width: 58, minHeight: 76, borderRadius: 16, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{/* 14.38 */}<NavIcon name={evIcon(e)} size={26} color={HONEY2} sw={1.8} /></div>}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {e.cat && <div style={{ fontSize: 12, fontWeight: 700, color: TXT, letterSpacing: ".06em", textTransform: "uppercase" }}>{e.cat}</div>}
          <div data-notr="1" style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 17, color: TXT, lineHeight: 1.2 }}><span data-notr="1">{e.title}</span></div>
          {e.startsAt && <div style={{ fontSize: 12.5, color: TXT2 }}>ore {new Date(e.startsAt).toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" })}{socialUntilLabel(e)}{(e.address || e.place) ? ` · ${e.address || e.place}` : ""}{e.dist != null && e.dist < 999 ? ` · ${e.dist} km` : ""}</div>}
          {!e.startsAt && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, color: TXT2 }}><NavIcon name="pin" size={13} color={TXT2} /> {e.address || e.place}{e.dist != null && e.dist < 999 ? ` · ${e.dist} km` : ""}</div>}
        </div>
        {e.img && <img src={e.img} alt="" onClick={() => onOpen(e)} style={{ width: 64, height: 84, borderRadius: 14, objectFit: "cover", flexShrink: 0, cursor: "pointer" }} />}
        {canEdit && <button onClick={ev => { ev.stopPropagation(); onEdit && onEdit(e); }} title="Modifica o elimina l'evento" style={{ alignSelf: "flex-start", background: MIST, border: "none", borderRadius: 10, cursor: "pointer", padding: 7, display: "flex", flexShrink: 0 }}><NavIcon name="edit" size={17} color={TXT} sw={1.9} /></button>}
      </div>
      {e.description && <div onClick={() => setMore(m => !m)} style={{ fontSize: 13.5, color: TXT, lineHeight: 1.5, marginTop: 10, whiteSpace: "pre-wrap", cursor: "pointer", ...(more ? {} : { display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }) }}><span data-notr="1">{e.description}</span></div>}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button onClick={() => onOpen(e)} style={{ flex: 1, padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${HONEY}`, background: CARD, color: TXT, fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>🗺️ Vedi sulla mappa</button>
        {e.link && <a href={/^https?:/i.test(e.link) ? e.link : "https://" + e.link} target="_blank" rel="noopener" style={{ flex: 1, padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontWeight: 700, fontSize: 12.5, textAlign: "center", textDecoration: "none", fontFamily: "'Inter',sans-serif" }}>🔗 Info</a>}
        {e.contact && <a href={/@/.test(e.contact) ? "mailto:" + e.contact : "tel:" + e.contact.replace(/\s+/g, "")} style={{ flex: 1, padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontWeight: 700, fontSize: 12.5, textAlign: "center", textDecoration: "none", fontFamily: "'Inter',sans-serif" }}>📞 Contatto</a>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${LINE}`, fontSize: 12.5, color: TXT2 }}><UserAvatar src={e.ava} size={26} /><span style={{ flex: 1, minWidth: 0 }}>Proposto da <b style={{ color: TXT }}>{e.user}</b></span><ShareBtn e={e} /></div>
    </div>
  );
}
// ── Geocodifica di un indirizzo/città ────────────────────────────────────────
// Ordine: 0) l'alveare (api/geocode.js: il server interroga i motori con le credenziali giuste,
// niente blocchi del telefono) → 1) Nominatim STRUTTURATO (via + città) → 2) Photon/Nominatim a testo libero
// → 3) la via senza numero civico → 4) la sola città (Open-Meteo, poi gli altri). 6 s per motore.
// Ritorna { lat, lng, precision: "address" | "street" | "city" } oppure null.
const fetchJsonQuick = async (url, ms = 6000) => {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const tm = ctl ? setTimeout(() => ctl.abort(), ms) : null;
  try {
    const r = await fetch(url, ctl ? { signal: ctl.signal } : undefined);
    if (!r.ok) return null;
    return await r.json();
  } catch (_) { return null; }
  finally { if (tm) clearTimeout(tm); }
};
const precOfPhoton = p => /^(house|building)$/.test(p?.type || "") ? "address" : p?.type === "street" || p?.osm_key === "highway" ? "street" : null;
const precOfNomi = r => /^(house|building|residential|amenity|shop|tourism|leisure|office)$/.test(r?.addresstype || "") || r?.class === "building" || (r?.class === "place" && r?.type === "house") ? "address" : r?.class === "highway" ? "street" : null;
const geocodeOnce = async (t, near, city = "") => {   // city: se c'è, Photon vale solo se risponde con quella città («Via Roma 12, Sorrento» diventava Bolzano)
  const bias = near ? `&lat=${near.lat}&lon=${near.lng}` : "";
  const ph = await fetchJsonQuick(`https://photon.komoot.io/api/?q=${encodeURIComponent(t)}&limit=1${bias}`);   // (senza lang=it: Photon accetta solo en/de/fr)
  const f = ph?.features?.[0], pc = f?.geometry?.coordinates;
  const sameCity = !city || [f?.properties?.city, f?.properties?.locality, f?.properties?.district, f?.properties?.name].some(x => _normReg(x) === _normReg(city));
  if (pc && sameCity && Number.isFinite(+pc[1]) && Number.isFinite(+pc[0])) return { lat: +(+pc[1]).toFixed(5), lng: +(+pc[0]).toFixed(5), prec: precOfPhoton(f.properties) };
  const nm = await fetchJsonQuick(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=it&q=${encodeURIComponent(t)}`);
  if (nm?.[0] && Number.isFinite(+nm[0].lat)) return { lat: +(+nm[0].lat).toFixed(5), lng: +(+nm[0].lon).toFixed(5), prec: precOfNomi(nm[0]) };
  return null;
};
const geocodeAddress = async (q, near = null, opts = {}) => {
  const t = (q || "").replace(/\s+/g, " ").trim(); if (!t) return null;
  const parts = t.split(",").map(x => x.trim()).filter(Boolean);
  const city = (opts.city || (parts.length > 1 ? parts[parts.length - 1] : "")).trim();
  const street = (opts.street || (parts.length > 1 ? parts.slice(0, -1).join(", ") : "")).trim();
  const fin = (c, dflt) => ({ lat: +(+c.lat).toFixed(5), lng: +(+c.lng).toFixed(5), precision: c.prec || c.precision || dflt });
  // 0) l'alveare
  if (opts.cloud) {
    try {
      const c = await Promise.race([opts.cloud({ q: t, street, city, near }), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 9000))]);
      if (c && Number.isFinite(+c.lat) && Number.isFinite(+c.lng)) return fin(c, street ? "address" : "city");
    } catch (_) {}
  }
  let c = null;
  // 1) Nominatim strutturato: via e città in campi separati (molto più affidabile del testo libero)
  if (street && city) {
    const nm = await fetchJsonQuick(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=it&street=${encodeURIComponent(street)}&city=${encodeURIComponent(city)}`);
    if (nm?.[0] && Number.isFinite(+nm[0].lat)) return fin({ lat: nm[0].lat, lng: nm[0].lon, prec: precOfNomi(nm[0]) }, "address");
  }
  // 2) testo libero
  c = await geocodeOnce(t, near, city);
  if (c && (street ? c.prec !== "city" : true)) return fin(c, street ? "address" : "city");
  // 3) la via senza numero civico / senza CAP (Nominatim inciampa spesso sui civici)
  const noNum = street.replace(/\b\d{5}\b/g, "").replace(/\b(n\.?|nr\.?|numero)?\s*\d+[a-zA-Z\/-]*\s*$/i, "").replace(/,\s*$/, "").trim();
  if (city && noNum && noNum !== street) {
    const nm = await fetchJsonQuick(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=it&street=${encodeURIComponent(noNum)}&city=${encodeURIComponent(city)}`);
    if (nm?.[0] && Number.isFinite(+nm[0].lat)) return fin({ lat: nm[0].lat, lng: nm[0].lon }, "street");
    c = await geocodeOnce(`${noNum}, ${city}`, near, city);
    if (c) return fin(c, "street");
  }
  // 4) la sola città: Open-Meteo (lo stesso motore delle temperature, sempre raggiungibile) poi gli altri
  const cityQ = city || t;
  c = await geocodeCity(cityQ);
  if (!c) c = await geocodeOnce(cityQ, near);
  if (c) return fin(c, "city");
  return null;
};
// ── Indirizzo a campi separati: tipo (Via/Piazza…) · nome della strada · numero · città ──
const STREET_TYPES = ["Via", "Piazza", "Corso", "Viale", "Largo", "Vicolo", "Lungomare", "Piazzale", "Salita", "Strada", "Località", "Contrada", "Traversa", "Altro"];
const parseAddress = str => {
  const out = { stype: "Via", street: "", num: "", city: "" };
  const t = (str || "").replace(/\s+/g, " ").trim(); if (!t) return out;
  const parts = t.split(",").map(x => x.trim()).filter(Boolean);
  let line = parts[0] || "";
  const m = line.match(/^(\S+)\s+(.*)$/);
  const st = m && STREET_TYPES.find(x => x.toLowerCase() === m[1].toLowerCase());
  if (parts.length > 1) out.city = parts[parts.length - 1];
  else if (!st) { out.city = line; return out; }                       // "Capri" da sola: è la città
  if (st) { out.stype = st; line = m[2]; } else out.stype = "Altro";
  const n = line.match(/^(.*?)[,\s]+(?:n\.?\s*)?(\d+[a-zA-Z\/-]*)$/);
  if (n) { out.street = n[1].trim(); out.num = n[2]; } else out.street = line.trim();
  return out;
};
const streetLine = a => (a.street || "").trim() ? [a.stype !== "Altro" ? a.stype : "", a.street.trim(), (a.num || "").trim()].filter(Boolean).join(" ").trim() : "";   // senza nome della strada, niente via
const addressString = a => [streetLine(a), (a.city || "").trim()].filter(Boolean).join(", ");
const inputStyle = { background: BODY, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "11px 12px", fontSize: 14, color: TXT, outline: "none", width: "100%", fontFamily: "'Inter',sans-serif", boxSizing: "border-box" };
const labelStyle = { fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 6 };
function AddressFields({ a, onChange, onFind, geoState, precision, coords, keepText }) {
  const set = k => e => onChange({ ...a, [k]: e.target.value });
  return (
    <>
      <div style={labelStyle}>Indirizzo</div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <select value={a.stype} onChange={set("stype")} style={{ ...inputStyle, width: 96, flexShrink: 0, padding: "11px 6px" }}>{STREET_TYPES.map(x => <option key={x}>{x}</option>)}</select>
        <input placeholder="Nome della strada" value={a.street} onChange={set("street")} style={{ ...inputStyle, flex: 1, minWidth: 0 }} />
        <input placeholder="N°" inputMode="numeric" value={a.num} onChange={set("num")} style={{ ...inputStyle, width: 58, flexShrink: 0, textAlign: "center", padding: "11px 6px" }} />
      </div>
      <div style={labelStyle}>Città</div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input placeholder="Città (es. Napoli)" value={a.city} onChange={set("city")} style={{ ...inputStyle, flex: 1 }} />
        <button onClick={onFind} style={{ padding: "11px 12px", borderRadius: 12, border: `1.5px solid ${HONEY}`, background: CARD, color: TXT, fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "'Inter',sans-serif" }}>📍 Trova</button>
      </div>
      <div style={{ fontSize: 12, marginTop: 6, lineHeight: 1.4, color: geoState === "found" ? "#2C7A57" : geoState === "fallback" ? "#B8860B" : geoState === "notfound" ? "#C43C41" : TXT2 }}>
        {geoState === "searching" ? "Cerco il posto sulla mappa…"
          : geoState === "found" ? (precision === "city" ? "Trovata la città ✓ — la spilla cadrà sul centro (via non riconosciuta)" : precision === "street" ? "Trovata la via ✓ (senza numero civico)" : `Posizione trovata ✓ ${coords?.lat}, ${coords?.lng}`)
          : geoState === "fallback" ? "Posto non trovato sulla mappa: userò la tua posizione attuale 📍 (l'indirizzo scritto resta nella scheda)"
          : geoState === "notfound" ? (keepText || "Posto non trovato e GPS spento: controlla la città scritta per esteso")
          : "Compila i campi e tocca Trova; senza indirizzo verrà usata la tua posizione attuale"}
      </div>
    </>
  );
}

function AddEventModal({ onAdd, onClose, user, geo, locName, onGeocode, initialKind }) {
  const dlg = useDialog(onClose, "Nuovo evento");
  const [kind, setKind] = useState(initialKind === "social" ? "social" : "meteo");                          // "meteo" | "social"
  const [type, setType] = useState(EVENT_TYPES[1]);
  const [cat, setCat] = useState(EVENT_CATEGORIES[1]);
  const [title, setTitle] = useState("");
  const [sev, setSev] = useState("Media");
  const [ends, setEnds] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [until, setUntil] = useState("");   // 14.90: «Fino al», al massimo una settimana
  const [addr, setAddr] = useState({ stype: "Via", street: "", num: "", city: locName || user.city || "" });
  const city = addr.city;
  const [link, setLink] = useState("");
  const [contact, setContact] = useState("");
  const [coords, setCoords] = useState(null);
  const [geoState, setGeoState] = useState("idle");                   // idle | searching | found | fallback
  const [photo, setPhoto] = useState(null);
  const [sending, setSending] = useState(false);
  const shotRef = useRef(null);
  const onShot = e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (photo?.url) URL.revokeObjectURL(photo.url);
    setPhoto({ file: f, url: URL.createObjectURL(f) }); e.target.value = "";
  };
  // l'indirizzo diventa coordinate; senza dati (o se non trova) → posizione attuale
  const [precision, setPrecision] = useState(null);                   // "address" | "street" | "city"
  const resolveCoords = async () => {
    const q = addressString(addr);
    if (q) {
      setGeoState("searching");
      const near = geo ? { lat: +geo.lat.toFixed(2), lng: +geo.lng.toFixed(2) } : null;
      const c = await geocodeAddress(q, near, { street: streetLine(addr), city: addr.city.trim(), cloud: onGeocode });
      if (c) { setCoords({ lat: c.lat, lng: c.lng }); setPrecision(c.precision || "address"); setGeoState("found"); return c; }
    }
    const c = geo ? blurCoords(geo.lat, geo.lng) : null;   // 14.91: senza indirizzo l'evento va sulla zona (~1 km), mai sul punto esatto in cui sei
    setCoords(c); setPrecision(null); setGeoState(q ? (c ? "fallback" : "notfound") : "idle"); return c;
  };
  const submit = async () => {
    if (!title.trim()) { alert("Serve un titolo."); return; }
    if (kind === "social" && !startsAt) { alert("Serve la data e l'ora dell'evento."); return; }
    setSending(true);
    const c = coords || await resolveCoords();
    setSending(false);
    if (!c) { alert("Posizione dell'evento non trovata.\nScrivi la città per esteso (es. \"Napoli\") oppure attiva il GPS: userò la posizione attuale."); return; }
    const isSocial = kind === "social";
    const endsFinal = isSocial ? (startsAt ? socialEnds(startsAt, until) : ends) : ends;
    onAdd({
      kind, type: isSocial ? "" : type.split(" ")[0], cat: isSocial ? cat : "",
      title: title.trim(), place: city.trim() || locName || user.city, sev: isSocial ? "Bassa" : sev,
      user: user.name, lat: c.lat, lng: c.lng, ends: endsFinal, geocoded: true,
      description: isSocial ? description.trim() : "", startsAt: isSocial ? new Date(startsAt).toISOString() : null,
      address: addressString(addr), link: isSocial ? link.trim() : "", contact: isSocial ? contact.trim() : "",
      file: photo?.file || null, img: photo?.url || null,
    });
  };
  const pill = (id, label, emoji) => (
    <button key={id} onClick={() => setKind(id)} style={{ flex: 1, padding: "10px 8px", borderRadius: 12, border: kind === id ? "none" : `1.5px solid ${LINE}`, background: kind === id ? HONEY : NIGHT3, color: kind === id ? INK : TXT2, fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{emoji} {label}</button>
  );
  const addressBlock = <AddressFields a={addr} onChange={v => { setAddr(v); setCoords(null); setGeoState("idle"); }} onFind={resolveCoords} geoState={geoState} precision={precision} coords={coords} />;
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 1200, display: "flex", alignItems: "flex-end" }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} style={{ width: "100%", maxHeight: "92%", overflowY: "auto", background: CARD, borderRadius: "20px 20px 0 0", padding: "18px 18px 24px", fontFamily: "'Inter',sans-serif" }}>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: LINE, margin: "0 auto 14px" }} />
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 19, color: TXT, marginBottom: 12 }}>Segnala un evento</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>{pill("meteo", "Eventi meteo", "⛈️")}{pill("social", "Eventi social", "🎉")}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {kind === "meteo" ? (
            <>
              <div><div style={labelStyle}>Tipo</div>
                <select value={type} onChange={e => setType(e.target.value)} style={inputStyle}>{EVENT_TYPES.slice(1).map(t => <option key={t}>{t}</option>)}</select></div>
              <div><div style={labelStyle}>Titolo</div><input placeholder="Es. Temporale violento sul porto" value={title} onChange={e => setTitle(e.target.value)} style={inputStyle} /></div>
              <div><div style={labelStyle}>Severità</div>
                <div style={{ display: "flex", gap: 8 }}>{["Bassa", "Media", "Alta"].map(x => <button key={x} onClick={() => setSev(x)} style={{ flex: 1, padding: 10, borderRadius: 10, border: `1.5px solid ${sev === x ? HONEY : LINE}`, background: sev === x ? MIST : NIGHT3, color: sev === x ? TXT : TXT2, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{x}</button>)}</div></div>
              <div><div style={labelStyle}>Valido fino a</div><input type="date" value={ends} min={new Date().toISOString().slice(0, 10)} onChange={e => setEnds(e.target.value)} style={inputStyle} /></div>
              <div>{addressBlock}</div>
            </>
          ) : (
            <>
              <div><div style={labelStyle}>Titolo</div><input placeholder={cat === "🛎️ Servizi / Noleggio" ? "Es. Noleggio gommoni a Marina Piccola" : "Es. Aperitivo al tramonto"} value={title} onChange={e => setTitle(e.target.value)} style={inputStyle} /></div>
              <div><div style={labelStyle}>Categoria</div>
                <select value={cat} onChange={e => setCat(e.target.value)} style={inputStyle}>{EVENT_CATEGORIES.slice(1).map(c => <option key={c}>{c}</option>)}</select></div>
              <div><div style={labelStyle}>Descrizione dell'evento</div>
                <textarea rows={5} placeholder={cat === "🛎️ Servizi / Noleggio" ? "Descrivi il servizio: cosa offri, orari, prezzi, come prenotare…\nVai a capo per i paragrafi." : "Racconta l'evento: programma, ospiti, cosa aspettarsi…\nVai a capo per i paragrafi."} value={description} onChange={e => setDescription(e.target.value)} style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }} /></div>
              <div><div style={labelStyle}>Data e ora</div><input type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} style={inputStyle} /></div>
              <div><div style={labelStyle}>Fino al (facoltativo)</div><input type="date" value={until} min={startsAt ? socialMinDate(startsAt) : undefined} max={startsAt ? socialMaxDate(startsAt) : undefined} onChange={e => setUntil(e.target.value)} style={inputStyle} />
                <div style={{ fontSize: 12, color: TXT2, marginTop: 5, lineHeight: 1.4 }}>{cat === "🛎️ Servizi / Noleggio" ? "Noleggi e servizi: indica fino a quando vale l'offerta. Al massimo una settimana dall'inizio, poi si può ripubblicare." : "Un evento social resta visibile al massimo una settimana dall'inizio."}</div></div>
              <div>{addressBlock}</div>
              <div><div style={labelStyle}>Link di info (facoltativo)</div><input placeholder="https://…" inputMode="url" value={link} onChange={e => setLink(e.target.value)} style={inputStyle} /></div>
              <div><div style={labelStyle}>Contatto di chi propone l'evento</div><input placeholder="Telefono, WhatsApp o email" value={contact} onChange={e => setContact(e.target.value)} style={inputStyle} /></div>
            </>
          )}
          <input ref={shotRef} type="file" accept="image/*" {...(kind === "meteo" ? { capture: "environment" } : {})} onChange={onShot} style={{ display: "none" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 12, background: BODY, border: `1.5px solid ${LINE}`, borderRadius: 12, padding: "10px 12px" }}>
            {photo ? <img src={photo.url} alt="" style={{ width: 56, height: 56, borderRadius: 10, objectFit: "cover", flexShrink: 0, border: `2px solid ${HONEY}` }} />
                   : <div style={{ width: 56, height: 56, borderRadius: 10, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>{kind === "meteo" ? "📸" : "🖼️"}</div>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14, color: TXT }}>{photo ? "Immagine pronta ✓" : kind === "meteo" ? "Aggiungi una foto" : "Logo o immagine"}</div>
              <div style={{ fontSize: 12, color: TXT2 }}>{photo ? "Comparirà sull'evento" : kind === "meteo" ? "Facoltativa · scattata sul momento" : "Facoltativa · dal telefono"}</div>
            </div>
            <button onClick={() => shotRef.current?.click()} style={{ padding: "8px 12px", borderRadius: 10, border: `1.5px solid ${HONEY}`, background: CARD, color: TXT, fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "'Inter',sans-serif", whiteSpace: "nowrap" }}>{photo ? "Cambia" : kind === "meteo" ? "Scatta" : "Scegli"}</button>
            {photo && <button onClick={() => { URL.revokeObjectURL(photo.url); setPhoto(null); }} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", padding: 2 }}><NavIcon name="close" size={18} color={TXT2} sw={2.2} /></button>}
          </div>
          <button onClick={submit} disabled={sending} style={{ padding: 13, borderRadius: 12, border: "none", background: HONEY, color: INK, fontWeight: 700, cursor: "pointer", fontFamily: "'Inter',sans-serif", opacity: sending ? .7 : 1 }}>{sending ? "Cerco la posizione…" : kind === "meteo" ? "Pubblica evento meteo" : "Pubblica evento social"}</button>
        </div>
      </div>
    </div>
  );
}

function AvatarEditor({ current, onPick, onClose }) {
  const dlg = useDialog(onClose, "Cambia avatar");
  const emojis = ["🌤️", "🌻", "🦋", "🌺", "⚡", "🌊", "🔥", "❄️", "🍃", "☀️", "🌈", "🌙", "⛅", "🌧️", "🐞", "🦉"];
  const fileRef = useRef(null);
  const upload = e => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => onPick(r.result); r.readAsDataURL(f); };
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(20,40,65,.5)", display: "flex", alignItems: "flex-end", zIndex: 60 }}>
      <div ref={dlg} onClick={e => e.stopPropagation()} className="fade-up" style={{ width: "100%", background: CARD, borderRadius: "20px 20px 0 0", padding: "20px 16px 28px" }}>
        <div style={{ fontWeight: 700, fontSize: 18, color: TXT, marginBottom: 16 }}>Icona profilo</div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
          <UserAvatar src={current} size={64} />
          <button onClick={() => fileRef.current?.click()} style={{ flex: 1, padding: "13px", borderRadius: 12, border: `1.5px solid ${HONEY}`, background: HBLUE + "10", color: TXT, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "'Inter',sans-serif" }}>
            <NavIcon name="camera" size={18} color={TXT} /> Carica un'immagine
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={upload} style={{ display: "none" }} />
        </div>
        <div style={{ fontSize: 12, color: TXT2, marginBottom: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em" }}>Oppure scegli un'emoji</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: 8 }}>
          {emojis.map(e => (
            <button key={e} onClick={() => onPick(e)} style={{ aspectRatio: "1", borderRadius: 12, border: current === e ? `2px solid ${HBLUE}` : `1.5px solid ${LINE}`, background: current === e ? MIST : BODY, fontSize: 22, cursor: "pointer" }}>{e}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── EVENT MAP (cartina con il punto) ─────────────────────────────────────────
// ─── PAGINA LUOGO (utenti collegati + chat + eventi) ──────────────────────────
function PlaceView({ place, people, events, posts, onBack, onChat, onPostChat, onEvents, onOpenUser, onStar, following, onFollow, onReport, reported, isAdmin, onEdit, onOpenPhoto, onView }) {
  const fmt = d => (d % 1 === 0 ? String(d) : String(d).replace(".", ",")) + " km";
  const evCount = events.filter(e => e.place === place.name).length || place.events;
  const placePosts = (posts || []).filter(p => p.city === place.name)
    .slice().sort((a, b) => new Date(b.ts) - new Date(a.ts));
  // le api del luogo: chi ci ha scattato post, o chi ci abita (città del profilo)
  const authorIds = new Set(placePosts.map(p => p.uid).filter(Boolean));
  const authorNames = new Set(placePosts.map(p => p.user).filter(Boolean));
  const users = (place.users && place.users.length) ? place.users
    : (people || []).filter(c => authorIds.has(c.id) || authorNames.has(c.name) || (c.city || "").toLowerCase() === place.name.toLowerCase());
  return (
    <>
      <Header title={place.name} left={<button onClick={onBack} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>} right={<span style={{ width: 24 }} />} />
      <div style={{ flex: 1, overflowY: "auto", background: BODY }}>
        {/* riepilogo luogo */}
        <div style={{ background: CARD, padding: "14px 16px", borderBottom: `1px solid ${LINE}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 46, height: 46, borderRadius: "50%", background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="pin" size={24} color={TXT} /></div>
            <div style={{ flex: 1 }}>
              <div data-notr="1" style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 20, color: TXT, lineHeight: 1.1 }}><span data-notr="1">{place.name}</span></div>
              <div style={{ fontSize: 13, color: TXT2, marginTop: 1 }}>{fmt(place.dist)} da te · {users.length} utenti collegati{placePosts.length > 0 ? ` · ${placePosts.length} foto` : ""}</div>
            </div>
          </div>
          {/* azioni */}
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button onClick={() => onChat(place)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "10px 8px", borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}><span style={{ fontSize: 14 }}>🌐</span> Chat pubblica</button>
            <button onClick={() => onEvents(place)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "10px 8px", borderRadius: 12, border: `1.5px solid ${HONEY}`, background: CARD, color: TXT, fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}><NavIcon name="eventi" size={16} color={TXT} /> Eventi ({evCount})</button>
          </div>
        </div>

        {/* post pubblicati nel luogo (in tempo reale) */}
        <div style={{ padding: "12px 16px 2px", fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>Post da {place.name}</div>
        <div style={{ padding: "8px 14px 0" }}>
          {placePosts.length === 0
            ? <div style={{ background: CARD, borderRadius: 12, padding: "26px 20px", textAlign: "center", color: TXT2, fontSize: 13.5, border: `1px solid ${LINE}` }}>Ancora nessun post da {place.name}. Sii il primo a condividere il meteo!</div>
            : placePosts.map(p => <PostCard key={p.id} post={p} onStar={onStar} onChat={onPostChat} onOpenUser={onOpenUser} isFollowing={isFol(following, p)} onFollow={onFollow} onReport={onReport} reported={reported?.includes(p.id)} canDelete={p.mine || isAdmin} onEdit={onEdit} onOpenPhoto={onOpenPhoto} onView={onView} />)}
        </div>

        {/* utenti collegati al luogo */}
        <div style={{ padding: "12px 16px 6px", fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>Api a {place.name} 🐝</div>
        {users.map(u => (
          <div key={u.uid || u.id || u.name} onClick={() => onOpenUser(u)} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", borderBottom: `1px solid ${LINE}`, background: CARD, cursor: "pointer" }}>
            <UserAvatar src={u.ava} size={50} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: TXT }}>{u.name}{u.me && <span style={{ color: TXT2, fontWeight: 500 }}> (tu)</span>}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13, color: TXT2 }}><NavIcon name="pin" size={13} color={TXT2} /> <span data-notr="1">{place.name}</span></div>
            </div>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#3BA776", flexShrink: 0 }} title="online" />
          </div>
        ))}
      </div>
    </>
  );
}

// ─── EVENTI DI UN LUOGO (overlay) ─────────────────────────────────────────────
function PlaceEventsView({ place, events, onBack, onOpen }) {
  const sevColor = { Alta: "#E5484D", Media: "#EFA23C", Bassa: "#3BA776" };
  const list = events.filter(e => e.place === place.name);
  return (
    <>
      <Header title={`Eventi · ${place.name}`} left={<button onClick={onBack} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>} right={<span style={{ width: 24 }} />} />
      <div style={{ flex: 1, overflowY: "auto", background: BODY, padding: "14px 14px" }}>
        <div style={{ fontSize: 12, color: TXT2, marginBottom: 12, fontWeight: 500 }}>{list.length} eventi a {place.name}</div>
        {list.length === 0
          ? <div style={{ background: CARD, borderRadius: 14, padding: "34px 20px", textAlign: "center", color: TXT2, fontSize: 14 }}>Nessun evento attivo a {place.name} in questo momento.</div>
          : list.map(e => (
            <div key={e.id} className="fade-up" onClick={() => onOpen(e)} style={{ background: CARD, borderRadius: 14, padding: 14, marginBottom: 12, boxShadow: `0 2px 10px ${HBLUE}0D`, borderLeft: `5px solid ${sevColor[e.sev]}`, cursor: "pointer" }}>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <div style={{ fontSize: 34 }}>{e.type || (e.cat ? e.cat.split(" ")[0] : "📍")}</div>
                <div style={{ flex: 1 }}>
                  <div data-notr="1" style={{ fontWeight: 600, fontSize: 15, color: TXT }}><span data-notr="1">{e.title}</span></div>
                  {e.cat && <span style={{ display: "inline-block", marginTop: 4, fontSize: 12, fontWeight: 600, color: TXT, background: MIST, borderRadius: 8, padding: "2px 8px" }}>{e.cat}</span>}
                  <div style={{ fontSize: 12, color: TXT2, marginTop: 2 }}>{e.time}</div>
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: sevColor[e.sev], background: sevColor[e.sev] + "1A", borderRadius: 8, padding: "4px 9px" }}>{e.sev}</span>
              </div>
            </div>
          ))}
      </div>
    </>
  );
}


function EventMapView({ event, onBack, onOpenPhoto }) {
  const sevColor = { Alta: "#E5484D", Media: "#EFA23C", Bassa: "#3BA776" };
  const { lat, lng } = event;
  const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
  return (
    <>
      <Header title={event.kind === "social" ? "Evento" : "Posizione evento"} left={<button onClick={onBack} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>} />
      <div style={{ flex: 1, overflowY: "auto", background: BODY }}>
        {event.img && (   /* 14.54: la foto dell'evento, prima mancava qui */
          <button onClick={() => onOpenPhoto && onOpenPhoto({ img: event.img, caption: `${event.title}${event.place ? " · " + event.place : ""}` })} aria-label="Apri la foto a schermo intero" style={{ display: "block", width: "calc(100% - 28px)", margin: "14px 14px 0", aspectRatio: "4 / 3", borderRadius: 18, overflow: "hidden", border: "none", padding: 0, background: NIGHT3, cursor: "pointer" }}>
            <img src={event.img} alt="" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </button>
        )}
        {/* riepilogo evento */}
        <div style={{ background: CARD, margin: 14, borderRadius: 14, padding: 14, display: "flex", gap: 12, alignItems: "center", boxShadow: `0 2px 10px ${HBLUE}0D`, borderLeft: `5px solid ${sevColor[event.sev]}` }}>
          <div style={{ fontSize: 32 }}>{event.type || (event.cat ? event.cat.split(" ")[0] : "📍")}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 15, color: TXT }}>{event.title}</div>
            {event.cat && <span style={{ display: "inline-block", marginTop: 3, fontSize: 12, fontWeight: 600, color: TXT, background: MIST, borderRadius: 8, padding: "2px 8px" }}>{event.cat}</span>}
            <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13, color: TXT2, marginTop: 2 }}><NavIcon name="pin" size={13} color={TXT2} /> {event.place} · {event.time}</div>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: sevColor[event.sev], background: sevColor[event.sev] + "1A", borderRadius: 8, padding: "4px 9px" }}>{event.sev}</span>
        </div>

        {/* cartina vera: Google Maps (incorporata, senza chiave) */}
        <div style={{ position: "relative", margin: "0 14px", height: 320, borderRadius: 16, overflow: "hidden", boxShadow: `0 2px 14px ${HBLUE}1A`, background: NIGHT3 }}>
          <iframe title="mappa" src={`https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`} style={{ width: "100%", height: "100%", border: "none" }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
        {event.kind === "social" && (event.description || event.startsAt || event.address || event.link || event.contact) && (
          <div style={{ background: CARD, margin: 14, borderRadius: 14, padding: 14, boxShadow: `0 2px 10px ${HBLUE}0D`, fontSize: 13.5, color: TXT, lineHeight: 1.5 }}>
            {event.startsAt && <div style={{ fontWeight: 700, marginBottom: 6 }}>🗓️ {fmtWhen(event.startsAt)}{socialUntilLabel(event)}</div>}
            {event.address && <div style={{ color: TXT2, marginBottom: 6 }}>📍 {event.address}</div>}
            {event.description && <div style={{ whiteSpace: "pre-wrap", marginBottom: 8 }}>{event.description}</div>}
            {event.link && <div>🔗 <a href={/^https?:/i.test(event.link) ? event.link : "https://" + event.link} target="_blank" rel="noopener" style={{ color: TXT }}>{event.link}</a></div>}
            {event.contact && <div>📞 {event.contact}</div>}
          </div>
        )}

        <div style={{ padding: 14 }}>
          <button onClick={() => window.open(mapsUrl, "_blank")} style={{ width: "100%", padding: 14, borderRadius: 12, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "'Inter',sans-serif" }}>
            <NavIcon name="pin" size={18} color="#fff" /> Apri in Google Maps
          </button>
        </div>
      </div>
    </>
  );
}

// ─── INTERRUTTORE (switch) ────────────────────────────────────────────────────
function Toggle({ on, onChange }) {
  return (
    <button onClick={() => onChange(!on)} style={{ width: 46, height: 27, borderRadius: 14, border: "none", cursor: "pointer", background: on ? HONEY : "#C9D7E6", position: "relative", transition: "background .2s", flexShrink: 0, padding: 0 }} role="switch" aria-checked={!!on}>
      <span style={{ position: "absolute", top: 3, left: 3, transform: on ? "translateX(19px)" : "none", width: 21, height: 21, borderRadius: "50%", background: CARD, transition: "transform .2s ease-out", boxShadow: "0 1px 3px rgba(0,0,0,.25)" }} />
    </button>
  );
}

// ─── IMPOSTAZIONI NOTIFICHE ───────────────────────────────────────────────────
// ── Permessi del telefono: stato + richiesta ripetibile ──────────────────────
function PermissionsPanel({ onGeoGranted }) {
  const [st, setSt] = useState({ geo: "?", cam: "?", ntf: typeof Notification !== "undefined" ? Notification.permission : "unsupported" });
  const refresh = async () => {
    const next = { ...st };
    try { next.geo = (await navigator.permissions.query({ name: "geolocation" })).state; } catch (_) {}
    try { next.cam = (await navigator.permissions.query({ name: "camera" })).state; } catch (_) {}
    if (typeof Notification !== "undefined") next.ntf = Notification.permission;
    setSt(next);
  };
  useEffect(() => { refresh(); }, []);
  const deniedHelp = () => alert("Il sistema ha memorizzato il rifiuto e non rimostra la domanda.\nSblocca a mano: icona 🔒 nella barra dell'indirizzo → Autorizzazioni → Consenti, poi ricarica.\nSu iPhone: Impostazioni → Safari → (Posizione / Fotocamera) → Consenti.");
  const askGeo = () => {
    if (!navigator.geolocation) { alert("GPS non disponibile in questo browser."); return; }
    navigator.geolocation.getCurrentPosition(
      p => { onGeoGranted && onGeoGranted({ lat: p.coords.latitude, lng: p.coords.longitude }); alert("Posizione consentita ✓"); refresh(); },
      e => { if (e.code === 1) deniedHelp(); else alert("Posizione non ottenuta: " + e.message); refresh(); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };
  const askCam = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { alert("Fotocamera non disponibile in questo browser (se sei in WhatsApp/Instagram: apri in Safari o Chrome)."); return; }
    try { const t = await navigator.mediaDevices.getUserMedia({ video: true }); t.getTracks().forEach(x => x.stop()); alert("Fotocamera consentita ✓"); }
    catch (e) { if (e?.name === "NotAllowedError") deniedHelp(); else failAlert("Fotocamera non ottenuta", e); }
    refresh();
  };
  const askNtf = async () => {
    if (typeof Notification === "undefined") { alert("Notifiche non supportate in questo browser."); return; }
    const r = await Notification.requestPermission();
    if (r === "granted") alert("Notifiche consentite ✓"); else if (r === "denied") deniedHelp();
    refresh();
  };
  const Row = ({ emoji, label, state, onAsk }) => {
    const ok = state === "granted";
    const no = state === "denied";
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: `1px solid ${LINE}` }}>
        <span style={{ fontSize: 18, width: 26, textAlign: "center" }}>{emoji}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: TXT }}>{label}</div>
          <div style={{ fontSize: 12, color: ok ? "#2C7A57" : no ? "#C43C41" : TXT2 }}>{ok ? "Consentito ✓" : no ? (/iPhone|iPad/i.test(navigator.userAgent) ? "Negato dal sistema · Impostazioni iPhone → Privacy → Localizzazione → Siti web Safari, e Impostazioni → Safari" : "Negato dal sistema · sbloccalo nelle impostazioni del browser") : "Da richiedere"}</div>
        </div>
        {!ok && <button onClick={onAsk} style={{ padding: "7px 12px", borderRadius: 10, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, fontSize: 12, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Richiedi</button>}
      </div>
    );
  };
  return (
    <div style={{ background: CARD, borderRadius: 16, padding: "6px 16px 4px", marginTop: 14, boxShadow: `0 2px 12px ${HBLUE}14` }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", padding: "10px 0 4px" }}>Permessi del telefono</div>
      <Row emoji="📍" label="Posizione" state={st.geo} onAsk={askGeo} />
      <Row emoji="📷" label="Fotocamera" state={st.cam} onAsk={askCam} />
      <div style={{ borderBottom: "none" }}><Row emoji="🔔" label="Notifiche" state={st.ntf} onAsk={askNtf} /></div>
    </div>
  );
}

// ── Storico reel: l'alveare dei mesi ─────────────────────────────────────────
// 14.84: i nomi dei mesi vengono da Intl (MESI → monthName)
const DEEP_BLUE_BAND = "#1B4E96";
function MonthBar({ label, count, onClick }) {
  return (
    <button onClick={onClick} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "12px 14px", marginBottom: 8, borderRadius: 12, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "'Inter',sans-serif", boxShadow: `0 2px 8px ${HBLUE}0D` }}>
      <span>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 600, color: TXT2 }}>· {count} {count === 1 ? "cielo" : "cieli"}</span>
    </button>
  );
}
function ArchiveView({ posts, loading, onBack, onStar, onChat, onOpenUser, onOpenPhoto, onView, who }) {
  const [sel, setSel] = useState(null);   // "YYYY-MM"
  const groups = useMemo(() => {
    const m = {};
    (posts || []).forEach(p => { const d = new Date(p.ts); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; (m[k] = m[k] || []).push(p); });
    return m;
  }, [posts]);
  const years = useMemo(() => {
    const y = {};
    Object.keys(groups).forEach(k => { const [yy] = k.split("-"); (y[yy] = y[yy] || []).push(k); });
    return Object.keys(y).sort((a, b) => b - a).map(yy => [yy, y[yy].sort((a, b) => b.localeCompare(a))]);
  }, [groups]);
  const title = sel ? `${monthName(+sel.split("-")[1] - 1)} ${sel.split("-")[0]}` : who ? `I cieli di ${who}` : "Tutti i cieli";
  return (
    <div style={{ position: "absolute", inset: 0, background: NIGHT3, zIndex: 90, display: "flex", flexDirection: "column" }}>
      <Header title={title} left={<button onClick={() => sel ? setSel(null) : onBack()} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>} />
      <div style={{ background: DEEP_BLUE_BAND, color: "#fff", fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textAlign: "center", padding: "6px 10px", textTransform: "uppercase" }}>{who ? `${who}, mese per mese` : "I tuoi cieli, mese per mese"}</div>
      <div className="scr" style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        {loading ? <div style={{ textAlign: "center", color: TXT2, padding: 40 }}>Apro l'archivio dell'alveare…</div>
        : !sel ? (
          years.length === 0 ? <div style={{ textAlign: "center", color: TXT2, padding: 40, lineHeight: 1.5 }}>Nessun cielo ancora.<br />Ogni cielo che pubblichi resta qui, mese per mese.</div>
          : years.map(([yy, keys]) => (
            <div key={yy} style={{ marginBottom: 18 }}>
              <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 20, color: TXT, margin: "4px 4px 10px" }}>{yy}</div>
              {keys.map(k => <MonthBar key={k} label={monthName(+k.split("-")[1] - 1)} count={groups[k].length} onClick={() => setSel(k)} />)}
            </div>
          ))
        ) : (
          <>
            <div style={{ fontSize: 12.5, color: TXT2, marginBottom: 10 }}>{groups[sel]?.length || 0} cieli</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 }}>{/* 14.46: miniature */}
              {(groups[sel] || []).map(p => { const d = new Date(p.ts); const when = isNaN(d) ? "" : `${d.toLocaleDateString(LOCALE(), { day: "2-digit", month: "2-digit" })} · ${d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" })}`; return (
                <button key={p.id} onClick={() => onOpenPhoto && onOpenPhoto({ ...p, caption: `${when}${p.city ? " · " + p.city : ""}${p.caption ? " — " + p.caption : ""}` }, groups[sel])} aria-label={`Apri il cielo del ${when}`} style={{ position: "relative", aspectRatio: "1 / 1", borderRadius: 12, overflow: "hidden", background: NIGHT2, border: "none", padding: 0, width: "100%", cursor: "pointer" }}>
                  <img src={p.thumb || p.img} alt="" loading="lazy" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  <span style={{ position: "absolute", left: 6, bottom: 6, fontSize: 12, fontWeight: 700, color: "#fff", background: "rgba(0,0,0,.45)", padding: "2px 6px", borderRadius: 999 }}>{isNaN(d) ? "" : d.getDate()}</span>
                  {p.stars > 0 && <span style={{ position: "absolute", right: 6, top: 6, display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, fontWeight: 700, color: HONEY2, background: "rgba(0,0,0,.45)", padding: "2px 6px", borderRadius: 999 }}><NavIcon name="starFill" size={11} />{p.stars}</span>}
                </button>); })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
// ── Centro assistenza: "Come possiamo aiutarti" (domande frequenti) ──────────
const HELP_FAQ = [
  { q: "Cosa vede Beeweat della mia posizione?", a: "La zona, mai la tua casa. Beeweat usa la posizione del telefono, che chiede il permesso la prima volta: le coordinate vengono arrotondate sul telefono a circa 1 km prima di partire, e sul server e sulla mappa arriva solo la zona. Senza posizione non si pubblica (feed, Radar e BeeCast lavorano sullo stesso punto). Se l'hai negata: Impostazioni → Safari → Posizione → Consenti." },
  { q: "La posizione non viene rilevata", a: "Beeweat pubblica solo cieli con il loro posto vero. Su iPhone: Impostazioni → Privacy → Localizzazione → Siti web Safari → \"Mentre usi l'app\", poi Impostazioni → Safari → Posizione → Chiedi. Su Android: icona 🔒 nella barra → Posizione → Consenti. Poi ricarica l'app." },
  { q: "La fotocamera non si apre", a: "Dal browser interno di WhatsApp/Instagram la fotocamera non funziona: apri app.beeweat.com in Safari o Chrome. Se il permesso è stato negato: icona 🔒 nella barra → Fotocamera → Consenti (su iPhone: Impostazioni → Safari → Fotocamera)." },
  { q: "La mia foto è stata respinta", a: "Gli occhi dell'alveare accettano solo cieli veri, scattati dal vivo: niente persone in primo piano, schermi, interni, muri o superfici. Alza l'obiettivo e fai entrare più cielo nell'inquadratura." },
  { q: "Ho pubblicato senza rete, dov'è il post?", a: "È nello zaino 🎒: resta al sicuro sul telefono e parte da solo appena torna la connessione (viene controllato prima di partire). Lo vedi nel feed con l'etichetta \"in attesa di rete\"." },
  { q: "Non ricevo le notifiche", a: "Su iPhone le notifiche push funzionano solo con l'app installata: Condividi ⬆️ → Aggiungi alla schermata Home. Poi Profilo → Configurazione → Push sul telefono → Attiva." },
  { q: "Cosa sono le stelle sull'avatar?", a: "Sono i gradi dell'alveare: una stella ogni 20 cieli pubblicati. Scout Bee (20), Worker Bee (40), Guard Bee (60), Royal Bee (80), Queen Bee (100+)." },
  { q: "Come funzionano le spunte nelle chat?", a: "✓ Inviato, ✓✓ Consegnato sul telefono dell'altra ape, ✓✓ dorate = Letto. Puoi disattivare la conferma di lettura dal profilo: gli altri non vedranno più quando leggi." },
  { q: "Come installo Beeweat sul telefono?", a: "iPhone: Safari → Condividi ⬆️ → Aggiungi alla schermata Home. Android: Chrome → menù ⋮ → Installa app. Avrai lo schermo intero, i permessi stabili e le notifiche." },
];
function HelpView({ onClose }) {
  const [open, setOpen] = useState(null);
  return (
    <div style={{ position: "absolute", inset: 0, background: BODY, zIndex: 90, display: "flex", flexDirection: "column" }}>
      <Header title="Come possiamo aiutarti" left={<button onClick={onClose} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>} />
      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        <div style={{ fontSize: 13, color: TXT2, lineHeight: 1.5, marginBottom: 12 }}>Le domande più frequenti dell'alveare. Non trovi la tua? Scrivi agli amministratori dal Centro assistenza 🐝</div>
        {HELP_FAQ.map((f, i) => (
          <div key={i} style={{ background: CARD, borderRadius: 14, marginBottom: 10, border: `1px solid ${LINE}`, overflow: "hidden" }}>
            <button onClick={() => setOpen(open === i ? null : i)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "13px 14px", background: "none", border: "none", cursor: "pointer", textAlign: "left", fontFamily: "'Inter',sans-serif" }}>
              <span style={{ flex: 1, fontWeight: 600, fontSize: 14.5, color: TXT }}>{f.q}</span>
              <span style={{ transform: open === i ? "rotate(90deg)" : "none", transition: "transform .2s", display: "flex" }}><NavIcon name="chevron" size={18} color={TXT2} sw={2.2} /></span>
            </button>
            {open === i && <div style={{ padding: "0 14px 14px", fontSize: 13.5, color: TXT, lineHeight: 1.55 }}>{f.a}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
// ── "Inizia": come funziona Beeweat, in sei passi ────────────────────────────
const INTRO_STEPS = [
  ["📸", "Scatta il cielo", "Tocca il + e fotografa il cielo sopra di te — solo dal vivo, niente archivio. È la regola d'oro: ogni cielo è vero e di adesso."],
  ["👁️", "Gli occhi dell'alveare", "Prima di pubblicare, l'intelligenza artificiale controlla la foto: niente persone in primo piano, schermi o interni. Nei casi dubbi chiede un secondo parere a Bee-Eye, il giudice in cloud."],
  ["📡", "Radar e Feed", "Il Feed mostra i cieli nel tuo raggio (lo regoli con il cursore in basso, da 100 metri a 100 km). Il Radar disegna maltempo ed eventi intorno a te, in tempo reale."],
  ["⛈️", "Eventi e allerte", "Segnala temporali, mareggiate, strade chiuse. Un post \"Temporale\" crea da solo un'allerta per le api vicine. Le allerte vivono nella pagina Eventi."],
  ["🐝", "BeeWorld e le stelle", "Segui le api e i luoghi che ti interessano: ogni loro cielo ti arriva in campanella. Una stella ogni 20 cieli pubblicati: da Scout Bee a Queen Bee."],
  ["🎒", "Lo zaino offline", "Senza rete? Pubblica lo stesso: il post resta nello zaino e parte da solo al ritorno della linea. In montagna, in barca, ovunque."],
];
// ── Il video di presentazione: incolla qui il link (YouTube, Vimeo o un file .mp4, es. su beeweat.com) ──
const INTRO_VIDEO = "";   // es. "https://www.youtube.com/watch?v=XXXXXXXX" · "https://vimeo.com/123456789" · "https://beeweat.com/video/beeweat.mp4"
const introEmbed = url => {
  if (!url) return null;
  const yt = url.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/)([\w-]{6,})/);
  if (yt) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1&playsinline=1` };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: "iframe", src: `https://player.vimeo.com/video/${vm[1]}?dnt=1` };
  return { kind: "video", src: url };
};
function IntroVideo() {
  const v = introEmbed(INTRO_VIDEO);
  if (!v) return null;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", margin: "0 2px 8px" }}>Guarda il video</div>
      <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", borderRadius: 16, overflow: "hidden", background: "#0B1524", boxShadow: `0 4px 18px ${HBLUE}33` }}>
        {v.kind === "iframe"
          ? <iframe src={v.src} title="Beeweat — presentazione" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }} />
          : <video src={v.src} controls playsInline preload="metadata" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
      </div>
    </div>
  );
}
function IntroView({ onClose }) {
  return (
    <div style={{ position: "absolute", inset: 0, background: BODY, zIndex: 90, display: "flex", flexDirection: "column" }}>
      <Header title="Come funziona Beeweat" left={<button onClick={onClose} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>} />
      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        <IntroVideo />
        <div style={{ background: `linear-gradient(160deg,${PANEL_A},${PANEL_B})`, color: "#fff", borderRadius: 16, padding: "16px 16px 14px", marginBottom: 14 }}>
          <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 19 }}>Mille occhi, un solo cielo.</div>
          <div style={{ fontSize: 13.5, opacity: .95, marginTop: 6, lineHeight: 1.5 }}>Beeweat è il meteo fatto dalle persone: ogni foto è un'ape che torna all'alveare con una notizia. Più siamo, più il tempo vero si compone.</div>
        </div>
        {INTRO_STEPS.map(([e, t, d], i) => (
          <div key={i} style={{ display: "flex", gap: 12, background: CARD, borderRadius: 14, padding: 14, marginBottom: 10, border: `1px solid ${LINE}` }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>{e}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: TXT }}>{i + 1}. {t}</div>
              <div style={{ fontSize: 13.5, color: TXT, lineHeight: 1.5, marginTop: 3 }}>{d}</div>
            </div>
          </div>
        ))}
        <div style={{ textAlign: "center", fontSize: 12.5, color: TXT2, margin: "10px 0 6px" }}>Buon volo, ape 🐝</div>
      </div>
    </div>
  );
}
// ── Chat con gli amministratori ──────────────────────────────────────────────
function SupportView({ admins, onPick, onClose, canCheck }) {   // 15.20: canCheck = si può autorizzare la manutenzione
  const [withCheck, setWithCheck] = useState(false);   // spento: lo accende l'ape, se vuole
  return (
    <div style={{ position: "absolute", inset: 0, background: BODY, zIndex: 90, display: "flex", flexDirection: "column" }}>
      <Header title="Chat con gli amministratori" left={<button onClick={onClose} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>} />
      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        <div style={{ fontSize: 13.5, color: TXT, lineHeight: 1.5, marginBottom: 12, background: CARD, borderRadius: 14, padding: 14, border: `1px solid ${LINE}` }}>Un problema, un'idea, una foto respinta ingiustamente? Scrivi a chi tiene in piedi l'alveare: ti risponde in chat 🐝</div>
        {canCheck && <label style={{ display: "flex", gap: 12, alignItems: "center", minHeight: 44, marginBottom: 12, background: CARD, borderRadius: 14, padding: 14, border: `1px solid ${withCheck ? HONEY : LINE}`, cursor: "pointer" }}>
          <input type="checkbox" checked={withCheck} onChange={e => setWithCheck(e.target.checked)} style={{ width: 22, height: 22, accentColor: HONEY, flexShrink: 0 }} />
          <span style={{ minWidth: 0 }}><span style={{ display: "block", fontWeight: 700, fontSize: 14.5, color: TXT }}>Autorizzo la manutenzione per 1 ora</span>
            <span style={{ display: "block", fontSize: 12.5, color: TXT2, lineHeight: 1.45, marginTop: 2 }}>Utile se l'app non funziona bene. Scegli a chi scrivere: prima di confermare vedi che cosa possono fare.</span></span>
        </label>}
        {admins === null ? <div style={{ textAlign: "center", color: TXT2, padding: 30 }}>Cerco gli amministratori…</div>
          : admins.length === 0 ? <div style={{ textAlign: "center", color: TXT2, padding: 30 }}>Nessun amministratore disponibile al momento.</div>
          : admins.map(a => (
            <button key={a.id} onClick={() => onPick(a, canCheck && withCheck)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "13px 14px", background: CARD, border: `1px solid ${LINE}`, borderRadius: 14, marginBottom: 10, cursor: "pointer", textAlign: "left", fontFamily: "'Inter',sans-serif" }}>
              <UserAvatar src={a.avatar_url} size={50} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: TXT }}>{a.name}</div>
                <div style={{ fontSize: 12.5, color: TXT2 }}>Amministratore Beeweat{a.city ? " · " + a.city : ""}</div>
              </div>
              <div style={{ width: 38, height: 38, borderRadius: "50%", background: HBLUE, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="send" size={17} color="#fff" sw={2} /></div>
            </button>
          ))}
      </div>
    </div>
  );
}
const SettingsRow = ({ icon, label, desc, children }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderBottom: `1px solid ${LINE}` }}>
      {icon && <div style={{ width: 38, height: 38, borderRadius: 11, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name={icon} size={19} color={TXT} /></div>}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14.5, color: TXT }}>{label}</div>
        {desc && <div style={{ fontSize: 12, color: TXT2, marginTop: 1, lineHeight: 1.4 }}>{desc}</div>}
      </div>
      {children}
    </div>
  );

function NotifSettingsView({ settings, onChange, onClose, pushState, pushErr, pushInfo, onEnablePush, onGeoGranted, onHelp, onSupport, onIntro, onLegal }) {   // 14.81: onLegal
  const [perm, setPerm] = useState(typeof Notification !== "undefined" ? Notification.permission : "unsupported");
  const set = (k, v) => onChange({ ...settings, [k]: v });
  const enableMaster = async v => {
    if (v && isNativeApp() && onEnablePush && pushState !== "on") { try { await onEnablePush(); } catch { /* ignora */ } }   // 14.99: nell'app iPhone il permesso lo chiede iOS
    if (v && typeof Notification !== "undefined" && Notification.requestPermission) {
      try { const r = await Notification.requestPermission(); setPerm(r); } catch { /* ignora */ }
    }
    set("enabled", v);
  };
  const pushLabel = { on: "Attive su questo dispositivo ✓", off: "Da attivare su questo dispositivo", denied: isNativeApp() ? "Bloccate: riattivale in Impostazioni di iPhone → Beeweat" : "Bloccate dal browser (sbloccale nelle impostazioni del sito)", unsupported: "Non supportate qui (iPhone: aggiungi ad Home)", pending: "Registrazione del telefono in corso…" }[pushState || "off"];
  const off = !settings.enabled;
  const permLabel = { granted: "Permesso concesso", denied: "Permesso negato dal browser", default: "Permesso non ancora richiesto", unsupported: "Non supportato in questo contesto" }[isNativeApp() ? (pushState === "on" || pushState === "pending" ? "granted" : pushState === "denied" ? "denied" : "default") : perm] || "";
  return (
    <div style={{ position: "absolute", inset: 0, background: BODY, zIndex: 80, display: "flex", flexDirection: "column" }}>
      <Header title="Configurazione" left={<button onClick={onClose} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>} right={<span style={{ width: 24 }} />} />
      <div style={{ flex: 1, overflowY: "auto" }}>
        <div style={{ padding: "16px 16px 6px", fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>Notifiche</div>
        <div style={{ background: CARD }}>
          <SettingsRow icon="bell" label="Abilita notifiche" desc={permLabel}><Toggle on={settings.enabled} onChange={enableMaster} /></SettingsRow>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderBottom: `1px solid ${LINE}`, background: HBLUE + "06" }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: ACCENT + "33", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><NavIcon name="bell" size={19} color="#8A5A12" /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14.5, color: TXT }}>Push sul telefono</div>
              <div style={{ fontSize: 12, color: TXT2, marginTop: 1, lineHeight: 1.4 }}>{pushLabel}</div>
              {pushErr && <div data-notr="1" style={{ fontSize: 12, color: "#FF8A7A", marginTop: 3, lineHeight: 1.4 }}>{pushErr}</div>}
              {!pushErr && pushInfo && <div data-notr="1" style={{ fontSize: 12, color: TXT2, marginTop: 3, lineHeight: 1.4 }}>{pushInfo}</div>}
            </div>
            {(pushState === "off" || !pushState) &&
              <button onClick={onEnablePush} style={{ flexShrink: 0, padding: "8px 14px", borderRadius: 18, border: "none", background: `${HBLUE}`, color: "#fff", fontWeight: 600, fontSize: 12.5, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Attiva</button>}
            {pushState === "on" && <NavIcon name="check" size={20} color="#3BA776" sw={2.4} />}
          </div>
        </div>

        <div style={{ padding: "16px 16px 6px", fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", opacity: off ? .5 : 1 }}>Raggio di prossimità</div>
        <div style={{ background: CARD, padding: "14px 16px", borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, opacity: off ? .5 : 1, pointerEvents: off ? "none" : "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, color: TXT, marginBottom: 8 }}><span>Avvisami entro</span><b style={{ color: TXT }}>{settings.radiusKm} km</b></div>
          <input type="range" min="1" max="100" value={settings.radiusKm} aria-label="Raggio degli avvisi" aria-valuetext={`${settings.radiusKm} chilometri`} onChange={e => set("radiusKm", +e.target.value)} style={{ width: "100%", background: `linear-gradient(to right, ${ACCENT} 0%, ${ACCENT} ${((settings.radiusKm - 1) / 99) * 100}%, ${LINE} ${((settings.radiusKm - 1) / 99) * 100}%, ${LINE} 100%)` }} />
        </div>

        <div style={{ padding: "16px 16px 6px", fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", opacity: off ? .5 : 1 }}>Cosa notificare</div>
        <div style={{ background: CARD, borderTop: `1px solid ${LINE}`, opacity: off ? .5 : 1, pointerEvents: off ? "none" : "auto" }}>
          <SettingsRow icon="camera" label="Nuovi post" desc="Foto meteo pubblicate vicino a te"><Toggle on={settings.posts} onChange={v => set("posts", v)} /></SettingsRow>
          <SettingsRow icon="pin" label="Eventi" desc="Eventi e segnalazioni nella tua zona"><Toggle on={settings.eventi} onChange={v => set("eventi", v)} /></SettingsRow>
          <SettingsRow icon="bell" label="Allerte meteo" desc="Temporali, mareggiate e avvisi importanti"><Toggle on={settings.allerte} onChange={v => set("allerte", v)} /></SettingsRow>
          <SettingsRow icon="send" label="Messaggi" desc="Chat e messaggi di gruppo"><Toggle on={settings.messaggi} onChange={v => set("messaggi", v)} /></SettingsRow>
        </div>

        <div style={{ padding: "16px 16px 6px", fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em", opacity: off ? .5 : 1 }}>Orari di silenzio</div>
        <div style={{ background: CARD, borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, opacity: off ? .5 : 1, pointerEvents: off ? "none" : "auto" }}>
          <SettingsRow label="Non disturbare (22:00 – 8:00)" desc="Nessuna notifica durante la notte"><Toggle on={settings.quiet} onChange={v => set("quiet", v)} /></SettingsRow>
        </div>

        <div style={{ padding: "16px", fontSize: 12, color: TXT2, lineHeight: 1.5 }}>
          Le notifiche di prossimità usano la tua posizione e richiedono il permesso del dispositivo. Le notifiche arrivano con l'app installata (Aggiungi alla schermata Home) o scaricata dallo store.
        </div>
        <PermissionsPanel onGeoGranted={onGeoGranted} />

        <div style={{ padding: "18px 16px 6px", fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".06em" }}>Centro assistenza</div>
        <div style={{ background: CARD, borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, marginBottom: 20 }}>
          {[["❓", "Come possiamo aiutarti", "Le risposte alle domande più frequenti", onHelp],
            ["💬", "Chat con gli amministratori", "Scrivi a chi tiene in piedi l'alveare", onSupport],
            ["🚀", "Inizia", "Come funziona Beeweat, in sei passi", onIntro],
            ["🔒", "Informativa sulla Privacy", "Quali dati usa Beeweat e perché", () => onLegal && onLegal("privacy")],
            ["📄", "Termini di Servizio", "Le regole dell'alveare", () => onLegal && onLegal("terms")]].map(([e, t, d, fn]) => (
            <button key={t} onClick={fn} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "none", border: "none", borderBottom: `1px solid ${LINE}`, cursor: "pointer", textAlign: "left", fontFamily: "'Inter',sans-serif" }}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, flexShrink: 0 }}>{e}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14.5, color: TXT }}>{t}</div>
                <div style={{ fontSize: 12, color: TXT2, marginTop: 1 }}>{d}</div>
              </div>
              <NavIcon name="chevron" size={18} color={TXT2} sw={2.2} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── RICERCA (persone, luoghi, eventi) ────────────────────────────────────────
function SearchView({ people, events, places, km, setKm, onClose, onPerson, onPlace, onOpenNearPlace, onEvent, nearPlaces, onRemotePlaces, contactDist, tab, onTab }) {
  const [q, setQ] = useState("");
  const [remote, setRemote] = useState([]);
  const [worldOn, setWorldOn] = useState(false);
  const [worldAll, setWorldAll] = useState(null);
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  useEffect(() => {
    if (worldOn && worldAll === null && onRemotePlaces)
      onRemotePlaces("").then(setWorldAll).catch(() => setWorldAll([]));   // Mondo: tutte le città con post
  }, [worldOn]);
  useEffect(() => {
    if (worldOn || !onRemotePlaces || q.trim().length < 3) { setRemote([]); return; }
    const t = setTimeout(() => { onRemotePlaces(q.trim()).then(setRemote).catch(() => setRemote([])); }, 400);
    return () => clearTimeout(t);
  }, [q, worldOn]);
  const ql = q.trim().toLowerCase();
  const match = s => (s || "").toLowerCase().includes(ql);
  const nearBase = (nearPlaces || []).filter(p => p.dist <= km);
  const baseNames = new Set(nearBase.map(p => p.name.toLowerCase()));
  const near = (worldOn
    ? (worldAll || []).slice().sort((a, b) => a.name.localeCompare(b.name, "it"))
    : [...nearBase, ...remote.filter(r => !baseNames.has(r.name.toLowerCase()))]
  ).filter(p => !ql || match(p.name));
  const nearNames = new Set(near.map(p => p.name));
  const inRange = p => worldOn || !contactDist || contactDist[p.id] === undefined || contactDist[p.id] <= km;
  const fp = people.filter(inRange)
    .filter(p => !ql || match(p.name) || match(p.city))
    .slice().sort((a, b) => a.name.localeCompare(b.name, "it"));
  const fpl = worldOn ? [] : places.filter(c => !nearNames.has(c)).filter(c => !ql || match(c));
  const fe = events.filter(e => (worldOn || e.dist <= km) && (!ql || match(e.title) || match(e.place)));
  const fmt = d => (d % 1 === 0 ? String(d) : String(d).replace(".", ",")) + " km";
  const Section = ({ label, children, count }) => count === 0 ? null : (
    <div style={{ marginBottom: 18 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: TXT2, textTransform: "uppercase", letterSpacing: ".07em", padding: "0 16px 8px" }}>{label} ({count})</div>
      {children}
    </div>
  );
  const Row = ({ icon, ava, title, sub, onClick }) => (
    <button onClick={onClick} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", background: "none", border: "none", borderBottom: `1px solid ${LINE}`, cursor: "pointer", textAlign: "left" }}>
      {ava ? <UserAvatar src={ava} size={40} /> : <div style={{ width: 40, height: 40, borderRadius: 12, background: MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{typeof icon === "string" ? <span style={{ fontSize: 20 }}>{icon}</span> : icon}</div>}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 15, color: TXT }}>{title}</div>
        {sub && <div style={{ fontSize: 12.5, color: TXT2, marginTop: 1 }}>{sub}</div>}
      </div>
      <NavIcon name="chevron" size={15} color={TXT2} sw={2.2} />
    </button>
  );
  const empty = ql && near.length === 0 && fp.length === 0 && fpl.length === 0 && fe.length === 0;
  return (
    <div style={{ position: "absolute", inset: 0, background: BODY, zIndex: 80, display: "flex", flexDirection: "column" }}>
      {/* barra di ricerca */}
      <div style={{ background: HBLUE, padding: "12px 14px", paddingTop: "calc(12px + var(--bw-sat, env(safe-area-inset-top, 0px)))", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <button onClick={onClose} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" /></button>
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, background: CARD, borderRadius: 12, padding: "9px 12px" }}>
          <NavIcon name="search" size={18} color={TXT2} />
          <input ref={ref} value={q} onChange={e => setQ(e.target.value)} placeholder={worldOn ? "Cerca in tutto il mondo…" : "Cerca persone, luoghi, eventi…"} style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: 14, color: TXT, fontFamily: "'Inter',sans-serif" }} />
          {q && <button onClick={() => setQ("")} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", padding: 0 }}><NavIcon name="close" size={16} color={TXT2} sw={2.2} /></button>}
          <WorldBtn on={worldOn} onClick={() => setWorldOn(v => !v)} h={30} />
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", paddingTop: 14 }}>
        {empty ? (
          <div style={{ textAlign: "center", color: TXT2, padding: "50px 24px", fontSize: 14 }}>
            <div style={{ marginBottom: 10 }}><NavIcon name="search" size={40} color={TXT2} sw={1.5} /></div>
            Nessun risultato per “{q}”.
          </div>
        ) : (
          <>
            <Section label="Luoghi vicino a te" count={near.length}>
              {near.map(p => <Row key={"n" + p.id} icon={<NavIcon name="pin" size={20} color={TXT} />} title={p.name} sub={`📍 ${fmt(p.dist)} da te · ${p.photos ?? 0} post · ${p.events ?? 0} eventi · ${p.users?.length ?? 0} utenti`} onClick={() => onOpenNearPlace(p)} />)}
            </Section>
            <Section label="Persone" count={fp.length}>
              {fp.map(p => <Row key={"p" + p.id} ava={p.ava} title={p.name} sub={"📍 " + p.city} onClick={() => onPerson(p)} />)}
            </Section>
            <Section label="Altri luoghi" count={fpl.length}>
              {fpl.map(c => <Row key={"l" + c} icon={<NavIcon name="pin" size={20} color={TXT} />} title={c} sub="Esplora la zona sulla mappa" onClick={() => onPlace(c)} />)}
            </Section>
            <Section label="Eventi" count={fe.length}>
              {fe.map(e => <Row key={"e" + e.id} icon={e.type} title={e.title} sub={"📍 " + e.place + " · " + e.time} onClick={() => onEvent(e)} />)}
            </Section>
          </>
        )}
      </div>
      {!worldOn && setKm && <RadarBar km={km} setKm={setKm} />}
      {onTab && <BottomNav tab={tab} setTab={onTab} />}
    </div>
  );
}

// ─── FRAME RESPONSIVO (scala in base a telefono/OS) ──────────────────────────
function Frame({ children }) {
  // 14.58: misure dall'area VISIBILE (visualViewport): su iPhone, con la tastiera aperta, innerHeight non cambia
  // e la pagina scorreva via; ora la cornice si accorcia e si sposta con la tastiera, e il campo resta in vista
  const read = () => { const v = typeof window !== "undefined" ? window.visualViewport : null; return { w: v ? Math.round(v.width) : (typeof window !== "undefined" ? window.innerWidth : 390), h: v ? Math.round(v.height) : (typeof window !== "undefined" ? window.innerHeight : 780), top: v ? Math.round(v.offsetTop) : 0 }; };
  const [vp, setVp] = useState(read);
  useEffect(() => {
    let raf = 0;
    const onR = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; setVp(read()); if (window.scrollY) window.scrollTo(0, 0); }); };
    window.addEventListener("resize", onR);
    window.addEventListener("orientationchange", onR);
    if (window.visualViewport) { window.visualViewport.addEventListener("resize", onR); window.visualViewport.addEventListener("scroll", onR); }
    onR();
    return () => {
      window.removeEventListener("resize", onR);
      window.removeEventListener("orientationchange", onR);
      if (window.visualViewport) { window.visualViewport.removeEventListener("resize", onR); window.visualViewport.removeEventListener("scroll", onR); }
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  // 15.09: su Android la cornice intera finisce sopra i tasti di sistema (triangolo, cerchio, quadrato): vale per ogni schermata,
  // anche «Nuovo cielo», chat e fogli. Lo spazio lo comunica l'app Android nella variabile --safe-area-inset-bottom.
  const [bot, setBot] = useState(0);
  useEffect(() => {
    if (!isAndroidApp()) return;
    const root = document.documentElement; root.classList.add("bw-android");
    const readBot = () => { let v = 0; try { v = parseFloat(getComputedStyle(root).getPropertyValue("--safe-area-inset-bottom")) || 0; } catch (_) {} setBot(v > 0 && v < 120 ? Math.round(v) : 0); };
    readBot();
    // 15.10: nell'app Android installata i tre tasti di sistema restano nascosti (tornano con uno striscio dal basso, poi si rinascondono da soli)
    let lastHide = 0;
    const hideBars = () => { try { if (document.visibilityState !== "visible" || Date.now() - lastHide < 2500) return; lastHide = Date.now(); window.Capacitor.nativePromise("SystemBars", "hide", { bar: "NavigationBar" }).catch(() => {}); } catch (_) {} };
    hideBars();
    const ivHide = setInterval(() => { let v = 0; try { v = parseFloat(getComputedStyle(root).getPropertyValue("--safe-area-inset-bottom")) || 0; } catch (_) {} if (v > 0) hideBars(); }, 4000);
    document.addEventListener("visibilitychange", hideBars);
    let mo = null; try { mo = new MutationObserver(readBot); mo.observe(root, { attributes: true, attributeFilter: ["style"] }); } catch (_) {}
    const iv = setInterval(readBot, 3000);
    window.addEventListener("resize", readBot);
    return () => { if (mo) mo.disconnect(); clearInterval(iv); clearInterval(ivHide); document.removeEventListener("visibilitychange", hideBars); window.removeEventListener("resize", readBot); root.classList.remove("bw-android"); };
  }, []);
  const H = Math.max(200, vp.h - bot);
  const DESIGN_W = 390;            // larghezza di riferimento (telefono base)
  const MAX_W = 520;               // oltre questa larghezza resta centrato (tablet/desktop)
  const visualW = Math.min(vp.w, MAX_W);
  const scale = visualW / DESIGN_W;          // proporzionale alla grandezza del telefono
  const frameH = H / scale;               // così, scalato, riempie esattamente l'altezza
  // 15.20: «scale» cambia l'aspetto ma non lo spazio occupato; i margini pareggiano i conti. Esempio, schermo 375×812: la cornice è 390×844,
  // avanzavano 32 punti in basso (la chat ci scorreva dentro e la testata usciva in alto) e 15 in larghezza (due strisce vuote ai lati)
  const frameMargin = `0 ${(visualW - DESIGN_W) / 2}px ${H - frameH}px`;
  const isWide = vp.w > MAX_W;
  return (
    <>
      <style>{G}</style>
      <div style={{ position: "fixed", left: 0, right: 0, top: 0, height: H, transform: vp.top ? `translateY(${vp.top}px)` : "none", background: isWide ? "#C7D9E8" : BODY, display: "flex", justifyContent: "center", alignItems: "flex-start", overflow: "hidden" }}>{/* 14.58: alta quanto l'area visibile */}
        <div style={{ position: "relative", flexShrink: 0, width: DESIGN_W, height: frameH, margin: frameMargin, transform: `scale(${scale})`, transformOrigin: "top center", display: "flex", flexDirection: "column", overflow: "hidden", background: BODY, boxShadow: isWide ? "0 0 50px rgba(20,40,65,.28)" : "none" }}>
          {children}
        </div>
      </div>
    </>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
function AppInner() {
  const [sb, setSb] = useState(null);           // modulo Supabase (se presente e configurato)
  const [myUid, setMyUid] = useState(null);
  const myUidRef = useRef(null); myUidRef.current = myUid;   // 14.83
  useEffect(() => {
    import("./beeweat-supabase.js")
      .then(async m => {
        setSb(m); health.server = m; if (!m.isConfigured) return;
        // 14.46: la sessione è già sul telefono: si entra subito col profilo salvato, il server aggiorna dopo (anche senza rete non si esce)
        let session = null; try { session = (await m.supabase.auth.getSession()).data?.session || null; } catch (_) {}
        if (session) { try { const c = JSON.parse(localStorage.getItem("bw_profile") || "null"); if (c?.name) setUser(u => u || { ...c, mine: true }); } catch (_) {} }
        const fromServer = () => m.getCurrentProfile().then(p => { if (p) setUser({ name: p.name, city: p.city || "", mine: true, avatar: p.avatar_url || "🌤️", readReceipts: p.read_receipts !== false, gender: p.gender || null }); }).catch(() => {});
        fromServer();
        // 14.52: mai chiamare Supabase dentro questo evento (tiene un lucchetto: la registrazione restava in attesa) → si rimanda di un giro
        m.supabase.auth.onAuthStateChange((ev, ses) => { if ((ev === "SIGNED_IN" || ev === "TOKEN_REFRESHED") && ses) setTimeout(fromServer, 0); if (ev === "SIGNED_OUT") { setUser(null); try { localStorage.removeItem("bw_profile"); localStorage.removeItem("bw_cfg_uid"); } catch (_) {} } });
      })
      .catch(() => {});                          // modulo assente (anteprima): resta la demo
  }, []);

  const [user, setUser] = useState(() => { try { const c = JSON.parse(localStorage.getItem("bw_profile") || "null"); return c?.name ? { ...c, mine: true, avatar: c.avatar || "🌤️" } : null; } catch (_) { return null; } });   // 14.64: già dentro, anche senza rete
  // 14.47: la fotocamera del telefono si apre nello stesso tocco di «Scatta» (il campo sta nel body, così non si perde cambiando schermata)
  const shotInputRef = useRef(null);
  const [pendingShot, setPendingShot] = useState(null);
  useEffect(() => {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.setAttribute("capture", "environment"); inp.style.display = "none";
    inp.addEventListener("change", () => { const f = inp.files && inp.files[0]; inp.value = ""; if (f) setPendingShot(f); });
    document.body.appendChild(inp); shotInputRef.current = inp;
    return () => { inp.remove(); shotInputRef.current = null; };
  }, []);
  // 14.80: dove esiste il «Movimento» si apre prima il mirino con la scelta Foto · Movimento; la fotocamera del telefono parte dal tasto Foto.
  // Dove il browser non registra video resta la via rapida della 14.47 (fotocamera subito, nello stesso tocco).
  const canVideoHere = (() => { try { return typeof MediaRecorder !== "undefined" && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.self === window.top; } catch (_) { return false; } })();
  const openCamera = () => { if (!canVideoHere) { try { shotInputRef.current?.click(); } catch (_) {} } setOverlay("post"); };
  useEffect(() => { if (user && sb?.isConfigured) { try { localStorage.setItem("bw_profile", JSON.stringify({ name: user.name, city: user.city, avatar: user.avatar, readReceipts: user.readReceipts, gender: user.gender || null })); } catch (_) {} } }, [user, sb]);   // 14.46
  const [tab, setTab] = useState("feed");
  const [overlay, setOverlay] = useState(null); // null | "post" | "profile" | {chat} | "addContact" | "addEvent"
  const overlayRef = useRef(null); overlayRef.current = overlay;   // 14.89
  // ── Tasto/gesto "indietro" del browser: chiude i sottomenu invece di uscire dal sito ──
  const overlayNavRef = useRef(null); overlayNavRef.current = overlay;
  const prevOverlayRef = useRef(null);
  const popHandledRef = useRef(false);
  useEffect(() => {
    const prev = prevOverlayRef.current; prevOverlayRef.current = overlay;
    if (popHandledRef.current) { popHandledRef.current = false; return; }         // transizione causata dal back: storia già a posto
    if (prev === null && overlay !== null) window.history.pushState({ bw: 1 }, ""); // apro un sottomenu: pianto la sentinella
    else if (prev !== null && overlay === null) { try { window.history.back(); } catch (_) {} } // chiuso con la "<": consumo la sentinella
  }, [overlay]);
  useEffect(() => {
    const onPop = () => {
      const o = overlayNavRef.current;
      if (o === null) return;                                                     // nulla di aperto: il browser fa il suo corso
      popHandledRef.current = true;
      const next = (typeof o === "object" && o !== null && "back" in o) ? (o.back || null) : null;
      setOverlay(next);                                                           // stesso passo indietro della "<"
      if (next !== null) window.history.pushState({ bw: 1 }, "");                 // ancora dentro: la sentinella resta di guardia
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const [km, setKm] = useState(() => { try { const v = +localStorage.getItem("bw_km"); return v >= 1 && v <= 100 ? snapKm(v) : 10; } catch (_) { return 10; } });   // 14.34: i valori vecchi del cursore si agganciano a 10 · 25 · 50
  useEffect(() => { try { localStorage.setItem("bw_km", String(km)); } catch (_) {} }, [km]);
  const [posts, setPosts] = useState([]);   // niente post demo: si parte dal database reale
  const [events, setEvents] = useState([]);   // niente eventi demo: solo quelli reali degli utenti
  const [favs, setFavs] = useState(() => {   // preferiti: restano anche dopo la chiusura
    try { return JSON.parse(localStorage.getItem("bw_favs") || "[]"); } catch (_) { return []; }
  });
  const [contacts, setContacts] = useState([]);   // niente contatti demo: solo utenti reali
  const [groups, setGroups] = useState([]);
  const [notif, setNotif] = useState({ enabled: false, radiusKm: 10, posts: true, eventi: true, allerte: true, messaggi: true, quiet: false });
  // preferenze notifiche persistenti sul profilo (colonna notif_prefs)
  useEffect(() => {
    if (!sb?.isConfigured || !user) return;
    (async () => { try {
      const p = await sb.getCurrentProfile();
      if (p?.notif_prefs) setNotif(n => ({ ...n, ...p.notif_prefs }));
      cfgRef.current = { uid: p?.id || null, app: p?.notif_prefs?.app || null, ready: !!p };   // 15.06
      setCfgTick(t => t + 1);
    } catch (_) {} })();
  }, [sb, user]);
  const cfgRef = useRef({ uid: null, app: null, ready: false });   // 15.06: la configurazione salvata sul profilo
  const [cfgTick, setCfgTick] = useState(0);
  const notifRef = useRef(notif); notifRef.current = notif;
  // 15.15: Supabase NON lancia gli errori, li restituisce: senza .throwOnError() un salvataggio rifiutato sembrava riuscito
  const saveNotif = next => {
    const before = notifRef.current;
    setNotif(next);
    if (!sb?.isConfigured) return;
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser()); if (!au) return;
      await sb.supabase.from("profiles").update({ notif_prefs: next }).eq("id", au.id).throwOnError();
    } catch (e) { setNotif(before); failAlert("Preferenze non salvate", e); } })();
  };
  const [following, setFollowing] = useState([]);
  const [reported, setReported] = useState([]);
  const [reportTarget, setReportTarget] = useState(null);
  const [legalDoc, setLegalDoc] = useState(null);   // 14.81: "privacy" | "terms" aperti dalle Impostazioni
  const [sheet, setSheet] = useState(null);           // 14.85: foglio di immissione (al posto di window.prompt)
  const ask = cfg => new Promise(res => setSheet({ ...cfg, res }));   // → valori, oppure null se annullato
  const sheetEl = sheet ? <InputSheet title={sheet.title} text={sheet.text} fields={sheet.fields} confirmLabel={sheet.confirmLabel} danger={sheet.danger} onConfirm={v => { const r = sheet.res; setSheet(null); r(v); }} onClose={() => { const r = sheet.res; setSheet(null); r(null); }} /> : null;
  const reportPost = (post, reason, alsoBlock) => { setReported(r => r.includes(post.id) ? r : [...r, post.id]); if (sb?.isConfigured && sb.createReport && typeof post.id === "string" && !/^(ob_|tx_|d\d)/.test(post.id)) sb.createReport(post.id, reason).catch(e => console.warn("segnalazione:", e?.message || e)); if (alsoBlock && post.uid) toggleBlock({ uid: post.uid, name: post.user }, true); };   // 14.66 · 14.81: blocca anche
  // ── 14.81: «Blocca utente» — le api che ho bloccato (id); spariscono cieli, commenti, messaggi; nessuno dei due scrive all'altro (guardia anche sul server)
  const [blocked, setBlocked] = useState(() => new Set());
  const blockedRef = useRef(blocked); blockedRef.current = blocked;
  useEffect(() => {
    if (!sb?.isConfigured || !user || !sb.getMyBlocks) { setBlocked(new Set()); return; }
    let stop = false;
    sb.getMyBlocks().then(ids => { if (!stop) setBlocked(new Set(ids || [])); }).catch(e => console.warn("blocchi:", e?.message || e));
    return () => { stop = true; };
  }, [sb, user]);
  const toggleBlock = (who, on) => {
    const uid = who?.uid || who?.id; if (!uid) { alert("Utente non identificabile."); return; }
    setBlocked(b => { const n = new Set(b); on ? n.add(uid) : n.delete(uid); return n; });
    if (on) { setFollowing(f => f.filter(x => x.uid !== uid && x.name !== who.name)); setFollowingIds(ids => ids.filter(x => x !== uid)); setFollowerIds(ids => ids.filter(x => x !== uid)); setThreads(th => { const n = { ...th }; delete n[uid]; return n; }); setAlerts(a => a.filter(n => n.from_user_id !== uid)); }
    if (sb?.isConfigured && sb.setBlock) sb.setBlock(uid, on).then(() => { if (on) setNotifToast({ kind: "block", text: `${who.name || "L'ape"} è stata bloccata. La sblocchi dal suo profilo quando vuoi.` }); setSocialTick(t => t + 1); }).catch(e => { setBlocked(b => { const n = new Set(b); on ? n.delete(uid) : n.add(uid); return n; }); failAlert(on ? "Blocco non riuscito" : "Sblocco non riuscito", e); });
  };
  const notBlocked = list => (list || []).filter(p => !p?.uid || !blocked.has(p.uid));
  const [followingIds, setFollowingIds] = useState([]);
  const [followerIds, setFollowerIds] = useState([]);
  const [socialTick, setSocialTick] = useState(0);
  useEffect(() => {
    if (!sb?.isConfigured || !user || contacts.length === 0) return;
    (async () => { try {
      const ids = await sb.getMyFollows();
      setFollowingIds(ids);
      setFollowing(contacts.filter(c => ids.includes(c.id)).map(c => ({ uid: c.id, name: c.name })));   // 14.85: per id
      setFollowerIds(await sb.getMyFollowers());
    } catch (e) { console.warn("follow:", e?.message || e); } })();
  }, [sb, user, contacts, socialTick]);
  // Gruppi reali
  useEffect(() => {
    if (!sb?.isConfigured || !user) return;
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser()); if (!au) return;
      const { groups: gs, members } = await sb.getMyGroups();
      setGroups(gs.map(g => ({
        id: g.id, name: g.name, owner: g.owner_id, mine: g.owner_id === au.id,
        members: members.filter(m => m.group_id === g.id).map(m => m.user_id),
      })));
    } catch (e) { console.warn("gruppi:", e?.message || e); } })();
  }, [sb, user, socialTick]);
  const toggleFollow = who => {   // 14.85: who = { uid, name } (o un nome, per i dati vecchi): si segue l'identità, non il nome
    const w = typeof who === "string" ? { uid: (contacts.find(x => x.name === who) || {}).id || null, name: who } : { uid: who.uid || who.id || null, name: who.name || who.user || "" };
    if (!w.uid) { const c = contacts.find(x => x.name === w.name); if (c) w.uid = c.id; }
    if (w.uid && blocked.has(w.uid)) { alert("Hai bloccato questa ape: sbloccala dal suo profilo prima di seguirla."); return; }
    const on = !isFol(following, w);
    const same = x => (w.uid && x.uid === w.uid) || (!w.uid && x.name === w.name);
    setFollowing(f => on ? [...f.filter(x => !same(x)), w] : f.filter(x => !same(x)));
    if (sb?.isConfigured && w.uid) {
      setFollowingIds(ids => on ? [...new Set([...ids, w.uid])] : ids.filter(i => i !== w.uid));
      sb.setFollow(w.uid, on).catch(e => {
        setFollowing(f => on ? f.filter(x => !same(x)) : [...f, w]);
        setFollowingIds(ids => on ? ids.filter(i => i !== w.uid) : [...ids, w.uid]);
        alert("Segui non salvato: " + (e?.message || e));
      });
    }
  };
  const openUser = post => setOverlay({ user: { name: post.user, ava: post.ava, city: post.city, uid: post.uid } });
  // Luoghi vicini reali: le località dei post nel raggio
  const placesRef = useRef([]);
  const realPlaces = useMemo(() => {
    const map = {};
    posts.forEach(p => {
      if (!p.city) return;
      const key = p.city.trim().toLowerCase();
      if (!map[key]) map[key] = { id: "pl_" + key, name: titleCase(p.city), dist: p.dist ?? 0, photos: 0, users: [], events: 0 };
      const pl = map[key];
      pl.photos += 1;
      pl.dist = Math.min(pl.dist, p.dist ?? pl.dist);
      if (!pl.users.some(u => u.name === p.user)) pl.users.push({ name: p.user, ava: p.ava, city: p.city, uid: p.uid, me: !!p.mine });
    });
    const list = Object.values(map).sort((a, b) => a.dist - b.dist);
    list.forEach(pl => {
      pl.users.sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0));       // tu per primo
      pl.events = (events || []).filter(e => e.place === pl.name).length;
    });
    return list;
  }, [posts, events]);
  placesRef.current = realPlaces;

  const openGroupChat = g => {
    const id = "g_" + g.id;
    setOverlay({ chat: { id, name: g.name, ava: "👥", group: true }, groupId: g.id });
    if (!(sb?.isConfigured && typeof g.id === "string" && g.id.includes("-"))) { if (!threads[id]) setThreads(th => ({ ...th, [id]: [] })); return; }
    setThreads(th => ({ ...th, [id]: th[id] || [] }));
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      const rows = await sb.getGroupMessages(g.id);
      setThreads(th => ({ ...th, [id]: (rows || []).filter(r => !blockedRef.current.has(r.from_user_id)).map(r => ({ id: r.id, me: !!au && r.from_user_id === au.id, who: r.profiles?.name || "Utente", text: r.text, time: fmtTime(r.created_at) })) }));
      if (chatUnsubRef.current) chatUnsubRef.current();
      chatUnsubRef.current = await sb.subscribeGroupChat(g.id, async m => {
        if (au && m.from_user_id === au.id) return; if (blockedRef.current.has(m.from_user_id)) return;   /* 14.81 */
        let who = "Utente";
        try { const { data: pr } = await sb.supabase.from("profiles").select("name").eq("id", m.from_user_id).single(); who = pr?.name || who; } catch (_) {}
        setThreads(th => (th[id] || []).some(x => x.id === m.id) ? th : ({ ...th, [id]: [...(th[id] || []), { id: m.id, me: false, who, text: m.text, time: fmtTime(m.created_at) }] }));   // 15.15: niente doppioni
      });
    } catch (e) { console.warn("chat gruppo:", e?.message || e); } })();
  };
  const openPlaceChat = (place, back) => {
    const id = "place_" + place.name;
    setOverlay({ chat: { id, name: place.name, ava: "🌐", public: true, sub: `Chat pubblica di ${place.name}` }, back });
    if (sb?.isConfigured) {
      setThreads(th => ({ ...th, [id]: th[id] || [] }));
      (async () => { try {
        const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
        const rows = await sb.getPlaceMessages(place.name);
        setThreads(th => ({ ...th, [id]: (rows || []).filter(r => !blockedRef.current.has(r.from_user_id)).map(r => ({ id: r.id, me: !!au && r.from_user_id === au.id, who: r.profiles?.name || "Utente", text: r.text, time: fmtTime(r.created_at) })) }));
        if (chatUnsubRef.current) chatUnsubRef.current();
        chatUnsubRef.current = await sb.subscribePlaceChat(place.name, async m => {
          if (au && m.from_user_id === au.id) return; if (blockedRef.current.has(m.from_user_id)) return;   /* 14.81 */
          let who = "Utente";
          try { const { data: pr } = await sb.supabase.from("profiles").select("name").eq("id", m.from_user_id).single(); who = pr?.name || who; } catch (_) {}
          setThreads(th => (th[id] || []).some(x => x.id === m.id) ? th : ({ ...th, [id]: [...(th[id] || []), { id: m.id, me: false, who, text: m.text, time: fmtTime(m.created_at) }] }));
        });
      } catch (e) { console.warn("chat luogo:", e?.message || e); } })();
      return;
    }
    if (!threads[id]) setThreads(th => ({ ...th, [id]: [] }));
  };
  const [threads, setThreads] = useState({});
  const [nextId, setNextId] = useState(1000);
  // Posizione reale dell'utente (fallback: coordinate base)
  const [geo, setGeo] = useState(() => {   // all'avvio: l'ultima posizione vera dell'ape (Sorrento solo se non c'è mai stato un fix)
    try { const j = JSON.parse(localStorage.getItem("bw_last_geo") || "null"); if (j && typeof j.lat === "number") return j; } catch (_) {}
    return BASE_COORDS;
  });
  const [geoRestored] = useState(() => { try { return !!localStorage.getItem("bw_last_geo"); } catch (_) { return false; } });
  const [locAt, setLocAt] = useState(null);                 // { name, lat, lng } — il nome del posto in cui ci si trova
  const [geoReal, setGeoReal] = useState(false);   // vera solo quando arriva dal GPS
  const [geoApprox, setGeoApprox] = useState(false);   // zona ricavata dalla rete: basta per entrare e per pubblicare "con la sola città"
  const [geoOff, setGeoOff] = useState(false);   // 14.65: la posizione precisa è l'unica modalità
  useEffect(() => { try { localStorage.removeItem("bw_geo_off"); } catch (_) {} }, []);
  // 15.05: i file degli occhi AI si scaricano in anticipo, una volta sola, 20 s dopo l'ingresso: solo scaricati, non avviati
  // (avviarli rallentava il feed, vedi 14.89). Così la prima fotocamera dopo l'installazione non resta ferma a scaricare.
  useEffect(() => {
    let stop = false, done = false; try { done = localStorage.getItem("bw_ai_pre") === "2"; } catch (_) {}
    if (done) return;
    const t = setTimeout(async () => {
      try {
        for (const u of ["https://esm.sh/@tensorflow/tfjs@4.20.0", "https://esm.sh/@tensorflow-models/coco-ssd@2.2.3", "https://esm.sh/nsfwjs@4.2.0", "https://esm.sh/@tensorflow-models/mobilenet@2.1.1"]) {
          if (stop) return; const l = document.createElement("link"); l.rel = "modulepreload"; l.href = u; l.crossOrigin = "anonymous"; document.head.appendChild(l); await _breath(1500);
        }
        const base = "https://storage.googleapis.com/tfjs-models/savedmodel/ssdlite_mobilenet_v2/";   // i pesi più grossi: il riconoscitore di oggetti
        const mj = await fetch(base + "model.json").then(r => r.ok ? r.json() : null).catch(() => null);
        for (const g of (mj?.weightsManifest || [])) for (const f of (g.paths || [])) { if (stop) return; await fetch(base + f).then(r => r.arrayBuffer()).catch(() => {}); await _breath(500); }
        try { localStorage.setItem("bw_ai_pre", "2"); } catch (_) {}
      } catch (_) {}
    }, 20000);
    return () => { stop = true; clearTimeout(t); };
  }, []);
  // 14.89: tolta la preparazione degli occhi AI 12 secondi dopo l'ingresso — con il feed a schermo rallentava l'app e faceva andare i video a scatti (soprattutto dopo un aggiornamento, quando i modelli si riscaricano). Ora si preparano solo all'apertura della fotocamera.
  const [geoInvite, setGeoInvite] = useState(false);
  const [geoGo, setGeoGo] = useState(false);          // via libera al GPS (dopo l'invito, o subito se già concesso)
  const [geoTick, setGeoTick] = useState(0);          // per ritentare il GPS dopo una riattivazione
  useEffect(() => {
    if (!navigator.geolocation) return;
    const go = () => setGeoGo(true);
    // Regola (13.7): all'avvio NESSUNA richiesta di posizione. Il GPS parte da solo solo se l'ape ha già detto sì
    // in passato (e non l'ha spento dal Profilo). Chi non l'ha mai concesso entra con la zona ricavata dalla rete
    // e vedrà l'invito una sola volta, al momento giusto: quando scatta il primo cielo.
    // 13.8: bw_geo_ok NON basta più per avviare il GPS all'ingresso — Safari richiede il permesso a ogni visita,
    // quindi chi aveva detto sì in passato rivedeva il popup. Il GPS parte solo allo scatto (CameraView).
    go();   // 14.65: il GPS parte a ogni apertura; il telefono chiede il permesso da sé la prima volta
  }, []);
  const acceptGeoInvite = () => { try { localStorage.setItem("bw_geo_invited", "1"); localStorage.removeItem("bw_geo_off"); } catch (_) {} setGeoOff(false); setGeoInvite(false); setGeoGo(true); setGeoTick(t => t + 1); };
  const laterGeoInvite = () => { try { localStorage.setItem("bw_geo_invited", "1"); } catch (_) {} setGeoInvite(false); };   // "solo la mia città": nessun GPS, nessuna insistenza
  // Interruttore nel Profilo: posizione precisa (GPS) sì/no
  const [geoOk, setGeoOk] = useState(() => { try { return localStorage.getItem("bw_geo_ok") === "1"; } catch (_) { return false; } });   // 14.15: il sì dato in passato
  const setGeoPrecise = on => {
    if (on) {
      try { localStorage.setItem("bw_geo_ok", "1"); } catch (_) {}   // 14.15: la scelta si ricorda subito, anche prima del primo fix
      setGeoOk(true); acceptGeoInvite(); return;
    }
    try { localStorage.setItem("bw_geo_off", "1"); } catch (_) {}
    setGeoOff(true); setGeoGo(false); setGeoReal(false);
    // 14.45: il punto GPS si dimentica subito: si torna alla zona della città (dalla rete, o arrotondata a ~5 km)
    setGeo(cur => cur && cur.__real ? { lat: Math.round(cur.lat * 20) / 20, lng: Math.round(cur.lng * 20) / 20, approx: true } : cur);
    try { localStorage.removeItem("bw_last_geo"); } catch (_) {}
    fetchNetGeo().then(g => { if (g) { setGeo({ lat: g.lat, lng: g.lng, approx: true }); setGeoApprox(true); if (g.city) setLocAt({ name: g.city, lat: g.lat, lng: g.lng, approx: true }); } }).catch(() => {});
  };
  // Zona dalla rete: appena l'app parte, se non c'è ancora un fix GPS (una sola volta per sessione)
  useEffect(() => {
    let stop = false;
    (async () => {
      const g = await fetchNetGeo();
      if (stop || !g) return;
      setGeoApprox(true);
      // un fix GPS (fresco, o ricordato e ancora abilitato) vale più della rete; altrimenti si parte dalla zona
      setGeo(cur => ((cur && cur.__real) || (geoRestored && !geoOff)) ? cur : { lat: g.lat, lng: g.lng, approx: true });
      if (g.city) setLocAt(cur => cur || { name: g.city, lat: g.lat, lng: g.lng, approx: true });
    })();
    return () => { stop = true; };
  }, []);
  useEffect(() => {
    if (!navigator.geolocation || !geoGo) return;
    // monitoraggio continuo: aggancia il permesso anche se concesso dopo, e segue gli spostamenti
    const id = navigator.geolocation.watchPosition(
      p => {
        const g = { lat: p.coords.latitude, lng: p.coords.longitude, __real: true };
        // 14.16: un nuovo oggetto solo se ci si è spostati di più di ~50 m: altrimenti ogni fix rilanciava feed e meteo
        setGeo(cur => (cur && cur.__real && Math.abs(cur.lat - g.lat) < 0.0005 && Math.abs(cur.lng - g.lng) < 0.0005) ? cur : g);
        setGeoReal(true);
        try { localStorage.setItem("bw_last_geo", JSON.stringify({ lat: g.lat, lng: g.lng })); localStorage.setItem("bw_geo_ok", "1"); } catch (_) {}
        setGeoOk(true);
      },
      () => {}, { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [geoGo, geoTick]);
  // Meteo reale Open-Meteo per la posizione attuale (senza chiavi; ogni 30 min)
  const [wx, setWx] = useState(null);
  useEffect(() => { try { window.__bwSun = wx && wx.sunrise && wx.sunset ? { sunrise: wx.sunrise, sunset: wx.sunset } : null; } catch (_) {} }, [wx?.sunrise, wx?.sunset]);   // 14.51: per il controllo "buio ma cielo chiaro"
  const geoKey = geo ? geo.lat.toFixed(2) + "," + geo.lng.toFixed(2) : null;
  // 14.25: allerte ufficiali, temporali e modelli via /api/solano — zona di ~10 km, ogni 30 minuti
  // 14.53: CO₂ a Mauna Loa (NOAA) via api/co2.js — undefined = in arrivo · null = non disponibile
  const [co2, setCo2] = useState(undefined);
  useEffect(() => {
    let stop = false;
    const load = async () => { try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 9000);
      const r = await fetch("/api/co2", { signal: ctrl.signal }); clearTimeout(t);
      const j = r.ok ? await r.json() : null;
      if (!stop) setCo2(j && j.ppm ? j : null);
    } catch (_) { if (!stop) setCo2(null); } };
    load();
    const iv = setInterval(load, 6 * 3600 * 1000);
    return () => { stop = true; clearInterval(iv); };
  }, []);
  const [solano, setSolano] = useState(undefined);   // undefined = in arrivo · alerts: null = allerte non disponibili (diverso da [], nessuna allerta)
  const solanoKey = geo ? geo.lat.toFixed(1) + "," + geo.lng.toFixed(1) : null;
  useEffect(() => {
    if (!geo) return;
    let stop = false, data = { alerts: null, url: "https://solanometeo.fr" };   // ciò che si sa di QUESTA zona; se un aggiornamento fallisce resta l'ultimo buono
    const ask = async (part, region) => {
      try { const r = await fetch(`/api/solano?part=${part}&lat=${geo.lat.toFixed(1)}&lng=${geo.lng.toFixed(1)}${region ? "&region=" + encodeURIComponent(region) : ""}`); return r.ok ? await r.json() : null; }
      catch (_) { return null; }
    };
    const load = async () => {   // le allerte appena arrivano, poi temporali e modelli: uno non aspetta l'altro
      const forecast = ask("forecast"), a = await ask("alerts", await reverseRegion(geo.lat, geo.lng));
      if (a && !a.errors?.includes("alerts")) data = { ...data, alerts: a.alerts };
      if (!stop) setSolano(data);
      const f = await forecast;
      if (f) data = { ...data, url: f.url, storm: f.storm || data.storm, models: f.models?.length ? f.models : data.models, sea: f.sea || data.sea };
      if (!stop && f) setSolano(data);
    };
    setSolano(undefined);
    load();
    const iv = setInterval(load, 30 * 60000);
    return () => { stop = true; clearInterval(iv); };
  }, [solanoKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 14.94: allerte ufficiali della zona — elenco ripulito e un avviso in alto, una volta per allerta
  const [region, setRegion] = useState(null);
  useEffect(() => { if (!geo) return; let stop = false; reverseRegion(geo.lat, geo.lng).then(r => { if (!stop) setRegion(r); }); return () => { stop = true; }; }, [solanoKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  const official = useMemo(() => officialAlerts(solano, region), [solano, region]);
  useEffect(() => {
    if (!user || !official.length) return;
    const a = official[0]; const id = [a.source, a.title, a.zone || a.text || "", a.expires || new Date().toISOString().slice(0, 10)].join("|");
    let seen = []; try { seen = JSON.parse(localStorage.getItem("bw_off_seen") || "[]"); } catch (_) {}
    if (seen.includes(id)) return;
    const t = setTimeout(() => {
      try { localStorage.setItem("bw_off_seen", JSON.stringify([...seen, id].slice(-30))); } catch (_) {}
      const text = "Allerta ufficiale: " + officialLine(a);
      const local = () => {   // senza server (o senza l'SQL della 15.06): avviso in alto e riga in campanella, solo su questo telefono
        setNotifToast(cur => cur || { kind: "official", text });
        try { playChime(); } catch (_) {}
        setTimeout(() => setNotifToast(cur => cur?.kind === "official" ? null : cur), 9000);
        setAlerts(al => al.some(x => x.alert_key === "off|" + id) ? al : [{ id: "loc_" + Date.now(), type: "alert", text, alert_key: "off|" + id, read: false, created_at: new Date().toISOString() }, ...al]);
      };
      // 15.06: l'allerta va in campanella (Avvisi) e da lì parte la notifica sul telefono; una volta sola per allerta, su tutti i dispositivi
      if (sb?.isConfigured && sb.selfAlert) sb.selfAlert("off|" + id, text).catch(local);
      else local();
    }, 2500);   // aspetta la regione: così non annuncia l'allerta di una regione vicina
    return () => clearTimeout(t);
  }, [official, user, sb]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!geo) return;
    let stop = false;
    const load = async () => { try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${geo.lat.toFixed(2)}&longitude=${geo.lng.toFixed(2)}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl&hourly=temperature_2m,weather_code,pressure_msl,precipitation,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,sunrise,sunset&forecast_days=7&timezone=auto`);   // 14.26: percepita, pressione, 7 giorni
      const j = await r.json();
      if (stop || !j?.current) return;
      const cw = WMO(j.current.weather_code);
      const nowIdx = Math.max(1, j.hourly.time.findIndex(t => new Date(t) > new Date()));
      const rain6 = [];   // 14.35: le prossime 6 ore, ora per ora (mm e probabilità) per la striscia radar mini
      for (let k = 0; k < 6; k++) {
        const idx = Math.min(nowIdx - 1 + k, j.hourly.time.length - 1);
        rain6.push({ h: j.hourly.time[idx].slice(11, 16), mm: j.hourly.precipitation?.[idx] ?? 0, pop: j.hourly.precipitation_probability?.[idx] ?? null, code: j.hourly.weather_code?.[idx] });
      }
      const hours = [];
      for (let k = 2; k <= 12; k += 2) {
        const idx = Math.min(nowIdx - 1 + k, j.hourly.time.length - 1);
        hours.push({ h: "+" + k + "h", e: WMO(j.hourly.weather_code[idx]).e, t: Math.round(j.hourly.temperature_2m[idx]) });
      }
      // 14.26: pressione e tendenza (ultime 3 ore), percepita, 7 giorni
      const pNow = (j.hourly.pressure_msl && j.hourly.pressure_msl[nowIdx - 1] != null) ? j.hourly.pressure_msl[nowIdx - 1] : (j.current.pressure_msl ?? null);
      const pOld = (j.hourly.pressure_msl && nowIdx - 4 >= 0) ? j.hourly.pressure_msl[nowIdx - 4] : null;
      const pDelta = (pNow != null && pOld != null) ? pNow - pOld : null;
      const pressure = pNow != null ? { hpa: Math.round(pNow), delta: pDelta, trend: pDelta == null ? "→" : pDelta >= 1.5 ? "↑" : pDelta <= -1.5 ? "↓" : "→" } : null;
      const feels = j.current.apparent_temperature != null ? Math.round(j.current.apparent_temperature) : null;
      const DOW = [...Array(7)].map((_, k) => new Date(2023, 0, 1 + k).toLocaleDateString(LOCALE(), { weekday: "short" }).replace(".", ""));   // 14.84: dom/lun… o Sun/Mon…
      const days = (j.daily.time || []).map((d, i) => { const dt = new Date(d + "T12:00:00"); return {
        date: d, dow: i === 0 ? "oggi" : i === 1 ? "domani" : DOW[dt.getDay()], dnum: dt.getDate(),
        e: WMO(j.daily.weather_code?.[i]).e, l: WMO(j.daily.weather_code?.[i]).l,
        hi: Math.round(j.daily.temperature_2m_max[i]), lo: Math.round(j.daily.temperature_2m_min[i]),
        rain: j.daily.precipitation_sum?.[i] ?? null, pop: j.daily.precipitation_probability_max?.[i] ?? null,
        wind: j.daily.wind_speed_10m_max?.[i] != null ? Math.round(j.daily.wind_speed_10m_max[i]) : null,
        gust: j.daily.wind_gusts_10m_max?.[i] != null ? Math.round(j.daily.wind_gusts_10m_max[i]) : null
      }; });
      // Stato del mare: modello d'onda MFWAM (Copernicus Marine) via Open-Meteo Marine
      let sea = null;
      try {
        let mr = await fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${geo.lat.toFixed(2)}&longitude=${geo.lng.toFixed(2)}&current=wave_height,wave_direction,wave_period,sea_surface_temperature&timezone=auto`);
        let mj = await mr.json();
        if (!mj?.current) {
          mr = await fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${geo.lat.toFixed(2)}&longitude=${geo.lng.toFixed(2)}&current=wave_height,wave_direction,wave_period&timezone=auto`);
          mj = await mr.json();
        }
        if (mj?.current && mj.current.wave_height != null) {
          const h = mj.current.wave_height;
          const scale = h < 0.1 ? 1 : h < 0.5 ? 1 : h < 1.25 ? 2 : h < 2.5 ? 3 : h < 4 ? 4 : 5;
          const state = ["", "Calmo", "Poco mosso", "Mosso", "Molto mosso", "Agitato"][scale];
          sea = {
            state, scale,
            wave: h.toFixed(1).replace(".", ",") + " m",
            dir: WDIR16(mj.current.wave_direction ?? 0),
            period: mj.current.wave_period != null ? Math.round(mj.current.wave_period) + "s" : null,
            sst: mj.current.sea_surface_temperature != null ? Math.round(mj.current.sea_surface_temperature) + "°" : null
          };
        }
      } catch (_) {}
      setWx({
        sea, pressure, feels, days,   // 14.26
        condition: cw.e + " " + cw.l,
        temp: Math.round(j.current.temperature_2m) + "°",
        hi: Math.round(j.daily.temperature_2m_max[0]) + "°",
        lo: Math.round(j.daily.temperature_2m_min[0]) + "°",
        humidity: Math.round(j.current.relative_humidity_2m) + "%",
        wind: WDIR16(j.current.wind_direction_10m),
        windDeg: j.current.wind_direction_10m,
        windKmh: Math.round(j.current.wind_speed_10m),
        sunrise: j.daily.sunrise?.[0]?.slice(11, 16) || null,
        sunset: j.daily.sunset?.[0]?.slice(11, 16) || null,
        moon: moonPhase(),
        hours, rain6
      });
    } catch (e) { console.warn("meteo:", e?.message || e); } };
    load();
    const iv = setInterval(load, 30 * 60000);
    return () => { stop = true; clearInterval(iv); };
  }, [geoKey]);
  // ── BeeCast: gli occhi della community ──────────────────────────────────────
  // Foto recenti nel raggio → condizione prevalente, confronto col modello,
  // e rilevamento del maltempo osservato SOPRAVENTO (in arrivo col vento).
  const beeSense = useMemo(() => {
    const angDiff = (a, b) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return d > 180 ? 360 - d : d; };
    const now = Date.now();
    const recent = posts.filter(p => p.ts && now - new Date(p.ts).getTime() < 3 * 3600000 && (p.dist ?? 999) <= km);
    // 14.57: il maltempo in arrivo si cerca fino a 15 km (o nel Raggio, se più largo), anche se nel Raggio non c'è nessuna foto
    const ALERT_KM = Math.max(15, km);
    const wide = posts.filter(p => p.ts && now - new Date(p.ts).getTime() < 3 * 3600000 && (p.dist ?? 999) <= ALERT_KM);
    let incoming = null;
    const bad = wide.filter(p => /🌧|⛈|🌦|❄|🌨|🌫/.test(p.cond || ""));   // 14.59: anche la nebbia
    if (wx?.windDeg != null) {
      const upwind = bad.filter(p => (p.dist ?? 0) >= 1 && angDiff(p.bearing ?? 0, wx.windDeg) <= 50);   // 14.57: basta una foto, da 1 km in su
      if (upwind.length >= 1) {
        const avgDist = upwind.reduce((sm, p) => sm + p.dist, 0) / upwind.length;
        const speed = Math.max(8, wx.windKmh || 15);
        incoming = { n: upwind.length, dir: WDIR16(wx.windDeg), etaMin: Math.max(5, Math.round((avgDist / speed) * 60)), speed };
      }
    }
    if (!incoming && bad.some(p => !p.mine && (p.dist ?? 0) >= 0.3)) {   // 14.59: maltempo nei dintorni, ma non sopravento (o vento sconosciuto): si segnala comunque
      const near = bad.filter(p => !p.mine && (p.dist ?? 0) >= 0.3).sort((a, b) => (a.dist ?? 999) - (b.dist ?? 999))[0];
      const minsAgo = Math.max(0, Math.round((now - new Date(near.ts).getTime()) / 60000));
      incoming = { n: bad.length, observed: true, cond: skyLabel(near.cond), dist: near.dist, city: near.city || "", minsAgo, dir: null, etaMin: null, speed: null };
    }
    if (recent.length === 0) return incoming ? { count: 0, domCond: "—", share: 0, conf: "bassa", agree: null, incoming } : null;
    const byCond = {};
    recent.forEach(p => { const r = ratePost(p, wx ? wx.condition : null); const c = (r && r.cls) || p.cond || "—"; byCond[c] = (byCond[c] || 0) + (r ? 0.5 + r.agree / 2 : 1); });   // 14.28: pesa la lettura a tre voci
    const [domCond, domN] = Object.entries(byCond).sort((a, b) => b[1] - a[1])[0];
    const share = Math.round((domN / Object.values(byCond).reduce((a, b) => a + b, 0)) * 100);
    const conf = recent.length >= 8 ? "alta" : recent.length >= 3 ? "media" : "bassa";
    const agree = wx ? domCond.includes(wx.condition.split(" ")[0]) : null;
    return { count: recent.length, domCond, share, conf, agree, incoming };
  }, [posts, km, wx]);
  const senseCard = beeSense ? {
    text: beeSense.incoming
      ? (beeSense.incoming.observed
        ? `${beeSense.incoming.cond} osservata a ${beeSense.incoming.dist} km${beeSense.incoming.city ? ` (${beeSense.incoming.city})` : ""}, ${beeSense.incoming.minsAgo} min fa`
        : `Maltempo osservato in avvicinamento da ${beeSense.incoming.dir} (~${beeSense.incoming.etaMin} min)`)
      : `${beeSense.domCond} — lo dice la community (${beeSense.share}%)`,
    conf: "Affidabilità " + beeSense.conf,
    photos: beeSense.count,
    raw: { ...beeSense, model: wx ? wx.condition : null },   // 14.11: lo schema a numeri
    why: `${beeSense.count} foto della community nelle ultime 3 ore entro ${km} km. Condizione prevalente: ${beeSense.domCond} (${beeSense.share}%). `
      + (wx ? (beeSense.agree ? `Il modello (${wx.condition}) è confermato dalle osservazioni reali.` : `Il modello indica ${wx.condition}: le osservazioni raccontano altro e lo correggono.`) : "")
      + (beeSense.incoming ? (beeSense.incoming.observed ? ` ${beeSense.incoming.n} foto di maltempo entro ${Math.max(15, km)} km, ma non dal lato del vento.` : ` ${beeSense.incoming.n} foto di maltempo sopravento (${beeSense.incoming.dir}), vento ~${beeSense.incoming.speed} km/h.`) : ""),
    alert: beeSense.incoming ? (beeSense.incoming.observed ? {   // 14.59
      icon: "🌧️", title: `${beeSense.incoming.cond} a ${beeSense.incoming.dist} km`,
      dir: `${beeSense.incoming.city ? beeSense.incoming.city + " · " : ""}${beeSense.incoming.minsAgo} min fa · il vento non la porta verso di te`, photos: beeSense.incoming.n,
      speed: null, conf: beeSense.conf
    } : {
      icon: "🌧️", title: `Maltempo in arrivo tra ~${beeSense.incoming.etaMin} min`,
      dir: "da " + beeSense.incoming.dir, photos: beeSense.incoming.n,
      speed: beeSense.incoming.speed, conf: beeSense.conf
    }) : null
  } : null;
  // Località attuale dal GPS (geocodifica inversa, servizio gratuito senza chiave)
  // Il nome resta agganciato al punto in cui è stato trovato: spostati di oltre 2,5 km, non vale più
  // (prima un "Positano" trovato in barca restava appiccicato ai post scattati a Sorrento)
  const locName = locAt && geo && haversine(locAt, geo) <= 2.5 ? locAt.name : null;
  const locKey = geo ? geo.lat.toFixed(3) + "," + geo.lng.toFixed(3) : null;   // ~100 m: i motori si interrogano solo quando ci si sposta davvero
  useEffect(() => {
    if (!geo || (!geoReal && !geoRestored && !geoApprox)) return;   // solo posizioni vere (fresche, ricordate o dalla rete): mai il "Sorrento" di fabbrica
    if (locAt && haversine(locAt, geo) <= 0.3) return;   // stesso posto di prima: il nome è già noto
    let stop = false, timer = null;
    const attempt = async () => {
      let name = await reverseCity(geo.lat, geo.lng);
      if (stop) return;
      if (!name) {   // tutti i traduttori tacciono? l'alveare conosce già i suoi posti
        const near = placesRef.current && placesRef.current[0];
        if (near && near.dist <= 25 && near.name) name = near.name;
      }
      if (name) {
        setLocAt({ name, lat: geo.lat, lng: geo.lng });
        // la città del profilo segue la realtà: addio "Sorrento" di fabbrica
        let cityManual = false; try { cityManual = localStorage.getItem("bw_city_manual") === "1"; } catch (_) {}
        if (user && user.city !== name && !cityManual) {
          setUser(u => u ? { ...u, city: name } : u);
          if (sb?.isConfigured && myUid)
            sb.supabase.from("profiles").update({ city: name }).eq("id", myUid).then(({ error }) => { if (error) console.warn("città automatica:", error.message); });   // 15.15: in silenzio, si riprova al prossimo avvio
        }
      } else timer = setTimeout(attempt, 30 * 1000);   // niente nome? si riprova tra 30s, finché serve
    };
    attempt();
    return () => { stop = true; if (timer) clearTimeout(timer); };
  }, [locKey, geoReal, geoApprox]);
  // Città per un post scattato in (lat,lng): nome attuale → motori → luogo vicino noto → città del profilo (ultima spiaggia)
  const cityForPost = async (lat, lng) => {
    if (locName) return locName;
    const n = await reverseCity(lat, lng);
    if (n) return n;
    const near = placesRef.current && placesRef.current[0];
    if (near && near.dist <= 25 && near.name) return near.name;
    return (user && user.city) || "";
  };
  const dataURLtoBlob = du => { const [h, b] = du.split(","); const mime = (h.match(/data:(.*?);/) || [])[1] || "image/jpeg"; const bin = atob(b); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: mime }); };
  const kmDist = (a, b) => { const R = 6371, dLa = (b.lat - a.lat) * Math.PI / 180, dLo = (b.lng - a.lng) * Math.PI / 180; const q = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); };
  const bearingTo = (a, b) => (Math.atan2(b.lng - a.lng, b.lat - a.lat) * 180 / Math.PI + 360) % 360;
  // Feed reale dal database (quando Supabase è collegato)
  const [feedReady, setFeedReady] = useState(false);
  const geoRef = useRef(geo); geoRef.current = geo;                 // 14.16: la posizione si legge da qui, senza ricreare loadFeed
  const feedKey = geo ? geo.lat.toFixed(2) + "," + geo.lng.toFixed(2) : "";   // 14.16: il feed cambia solo se cambia la zona (~1 km)
  const feedBusy = useRef(false); const feedAgain = useRef(false);   // 14.16: una ricarica alla volta, al massimo una in coda
  const feedAtRef = useRef(0);                                        // 14.83: quando è partito l'ultimo ricarico
  const loadFeed = useCallback(async () => {
    if (!sb?.isConfigured || !user) return;
    if (feedBusy.current) { feedAgain.current = true; return; }
    feedBusy.current = true; feedAtRef.current = Date.now();
    const geo = geoRef.current;
    try {
      const rows = await sb.getFeedNearby({ ...blurCoords(geo.lat, geo.lng), radiusKm: 100 });   // 15.23: al server va la zona; le distanze vere si calcolano sul telefono
      if (rows && rows.length && !("video_url" in rows[0])) {   // 14.80: se feed_nearby non restituisce ancora video_url, lo si recupera a parte (una sola query leggera)
        try { const { data: vids } = await sb.supabase.from("posts").select("id,video_url").in("id", rows.map(r => r.id)).not("video_url", "is", null); const vm = Object.fromEntries((vids || []).map(v => [v.id, v.video_url])); rows.forEach(r => { r.video_url = vm[r.id] || null; }); } catch (_) {}
      }
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      let myStars = new Set();
      if (au) { const { data: st } = await sb.supabase.from("stars").select("post_id").eq("user_id", au.id); myStars = new Set((st || []).map(x => x.post_id)); }
      const ids = [...new Set((rows || []).map(r => r.user_id))];
      const { data: profs } = ids.length ? await sb.supabase.from("profiles").select("id,name,city,avatar_url").in("id", ids) : { data: [] };
      const pmap = Object.fromEntries((profs || []).map(p => [p.id, p]));
      const cards = (rows || []).map(r => {
        const pr = pmap[r.user_id] || {}; const pt = { lat: r.lat, lng: r.lng };
        return { id: r.id, user: pr.name || "Utente Bee", ava: pr.avatar_url || null,
          time: fmtPostTime(r.created_at),
          ts: r.created_at,
          city: titleCase(r.city || pr.city || ""), precision: r.precision || null, dist: +kmDist(geo, pt).toFixed(1), bearing: Math.round(bearingTo(geo, pt)),
          dir: r.cam_dir ? { label: r.cam_dir, deg: r.cam_deg } : undefined,
          cond: r.condition || "☀️ Sereno", stars: r.stars_count || 0, starred: myStars.has(r.id), aiClass: r.ai_class || null, aiScore: r.ai_score ?? null,   // 14.28
          comments: r.comments_count || 0, views: r.views_count || 0,
          img: r.image_url, thumb: r.thumb_url || null, video: r.video_url || null, archivedAt: r.archived_at || null, caption: r.caption || "", temp: (r.temp === null || r.temp === undefined) ? null : Number(r.temp), mine: !!au && r.user_id === au.id, uid: r.user_id };
      });
      setPosts(ps => [...ps.filter(p => p.pending), ...cards]);   // 15.15: i cieli ancora nello zaino restano visibili anche quando il feed si ricarica
      try { const cache = (rows || []).slice(0, 40).map(r => ({ ...r, profiles: undefined, _pr: pmap[r.user_id] || null, _star: myStars.has(r.id) })); localStorage.setItem("bw_feed_cache", JSON.stringify({ at: Date.now(), au: au?.id || null, rows: cache })); } catch (_) {}   // 14.64
    } catch (e) { console.warn("feed:", e?.message || e); }
    finally { setFeedReady(true); feedBusy.current = false; if (feedAgain.current) { feedAgain.current = false; setTimeout(loadFeedRef.current, 400); } }
  }, [sb, user, feedKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  const loadFeedRef = useRef(loadFeed); loadFeedRef.current = loadFeed;
  // 14.56: rientro nell'app → feed sul cielo più recente (non mentre si scatta: la fotocamera del telefono "nasconde" l'app)
  const [feedHome, setFeedHome] = useState(0);
  const stateRef = useRef({ overlay, tab }); stateRef.current = { overlay, tab };
  health.screen = typeof overlay === "string" ? overlay : overlay ? Object.keys(overlay)[0] : tab;   // 15.16: es. «feed», «post», «chat»: dove nasce un eventuale problema
  useEffect(() => {
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
      if (!hiddenAt || Date.now() - hiddenAt < 30000) return;
      const { overlay: ov } = stateRef.current;
      if (ov === "post" || pendingShot) return;
      setOverlay(null); setTab("feed"); setFeedWorld(false); setFeedFollowed(false); setFocusPost(null); setFocusPostId(null);
      setFeedHome(k => k + 1);
      loadFeedRef.current && loadFeedRef.current();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [pendingShot]);
  // niente attese infinite: dopo il login, al massimo 5s di caricamento
  useEffect(() => {
    if (!user) { setFeedReady(false); return; }
    const t = setTimeout(() => setFeedReady(true), 5000);
    return () => clearTimeout(t);
  }, [user]);
  useEffect(() => { loadFeed(); }, [loadFeed]);
  useEffect(() => {   // 14.64: feed dell'ultima volta, subito (senza rete resta quello)
    if (!sb?.isConfigured || !user) return;
    try {
      const j = JSON.parse(localStorage.getItem("bw_feed_cache") || "null"); if (!j || !Array.isArray(j.rows) || !j.rows.length) return;
      if (Date.now() - j.at > 3 * 86400000) return;
      const g = geoRef.current;
      const cards = j.rows.map(r => { const pr = r._pr || {}; const pt = { lat: r.lat, lng: r.lng };
        return { id: r.id, user: pr.name || "Utente Bee", ava: pr.avatar_url || null, time: fmtPostTime(r.created_at), ts: r.created_at, city: titleCase(r.city || pr.city || ""), precision: r.precision || null, dist: g && r.lat != null ? +kmDist(g, pt).toFixed(1) : 0, bearing: g && r.lat != null ? Math.round(bearingTo(g, pt)) : 0,
          dir: r.cam_dir ? { label: r.cam_dir, deg: r.cam_deg } : undefined, cond: r.condition || "☀️ Sereno", stars: r.stars_count || 0, starred: !!r._star, aiClass: r.ai_class || null, aiScore: r.ai_score ?? null, comments: r.comments_count || 0, views: r.views_count || 0,
          img: r.image_url, thumb: r.thumb_url || null, video: r.video_url || null, archivedAt: r.archived_at || null, caption: r.caption || "", temp: (r.temp === null || r.temp === undefined) ? null : Number(r.temp), mine: !!j.au && r.user_id === j.au, uid: r.user_id, cached: true }; });
      setPosts(ps => ps.some(p => !p.pending) ? ps : [...ps.filter(p => p.pending), ...cards]);
      setFeedReady(true);
    } catch (_) {}
  }, [sb, user]);
  // Avvisi (campanella): elenco reale + arrivo in tempo reale
  const [alerts, setAlerts] = useState([]);
  const [notifToast, setNotifToast] = useState(null);
  const toastTimerRef = useRef(null);
  const pendingNotifRef = useRef(null);
  // 14.83: l'avviso «un'ape che segui ha pubblicato» viaggia sul canale unico dei cieli (vedi «Aggiornamento automatico del feed»), non più su un canale a parte ricreato a ogni tick
  const followingIdsRef = useRef(followingIds); followingIdsRef.current = followingIds;
  const contactsRef = useRef(contacts); contactsRef.current = contacts;

  const routeNotifTap = (kind, from) => {
    if (!user) { pendingNotifRef.current = { kind, from }; return; }
    if (kind === "thanks") return;                                  // 14.45: il grazie non porta da nessuna parte
    if (kind === "official") { setOverlay(null); setTab("beecast"); return; }   // 14.94: l'allerta ufficiale porta a BeeCast
    if (kind === "nudge") { setOverlay("post"); return; }        // il verso del poeta apre la fotocamera
    if (kind === "followPost" && from?.uid) { setOverlay({ user: { name: from.name, ava: from.ava, city: from.city, uid: from.uid } }); return; }
    if (kind === "direct" && from) {
      openDirectChat({ id: from, name: nameOf(from), ava: (contacts.find(c => c.id === from) || {}).ava || null });
      return;
    }
    setOverlay("alerts");
  };
  useEffect(() => {
    if (user && pendingNotifRef.current) {
      const { kind, from } = pendingNotifRef.current; pendingNotifRef.current = null;
      setTimeout(() => routeNotifTap(kind, from), 500);
    }
  }, [user, contacts]);
  const nameOf = uid => (contacts.find(c => c.id === uid) || {}).name || "Un utente";
  useEffect(() => {
    if (!sb?.isConfigured || !user) return;
    let unsub = null;
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser()); if (!au) return;
      setAlerts(await sb.getNotifications());
      unsub = await sb.subscribeNotifications(au.id, (ev, n, old) => {
        if (ev === "INSERT" && n) {
          setAlerts(a => a.some(x => x.id === n.id) ? a : [n, ...a]);
          if (n.type === "follow" && n.from_user_id) setFollowerIds(ids => ids.includes(n.from_user_id) ? ids : [...ids, n.from_user_id]);
          if (n.type === "postChat" && overlayRef.current?.chat?.id === "post_" + n.post_id) { sb.markNotifRead && sb.markNotifRead(n.id).catch(() => {}); return; }   // 14.89: ho quella chat aperta, niente avviso
          setNotifToast({ kind: n.type, from: n.from_user_id || null, text: n.type === "postChat" ? "Nuovo messaggio nella chat di un cielo" : (n.text || (n.type === "follow" ? "Nuovo follower" : "Nuovo messaggio")) });
          playChime();
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          toastTimerRef.current = setTimeout(() => setNotifToast(null), 4500);
        } else if (ev === "UPDATE" && n) {
          setAlerts(a => a.map(x => x.id === n.id ? { ...x, ...n } : x));   // letto su un dispositivo → letto ovunque
        } else if (ev === "DELETE" && old) {
          setAlerts(a => a.filter(x => x.id !== old.id));                   // eliminato su uno → sparisce ovunque
        }
      });
    } catch (e) { console.warn("avvisi:", e?.message || e); } })();
    const refreshA = () => { if (!document.hidden) sb.getNotifications().then(setAlerts).catch(() => {}); };
    document.addEventListener("visibilitychange", refreshA);
    const ivA = setInterval(refreshA, 20000);       // rete di sicurezza: riallinea ogni 20s
    return () => { document.removeEventListener("visibilitychange", refreshA); clearInterval(ivA); try { if (unsub) unsub(); } catch (_) {} };
  }, [sb, user]);
  useEffect(() => {
    const noZoom = e => e.preventDefault();
    document.addEventListener("gesturestart", noZoom);           // pinch su iOS
    const noPinch = e => { if (e.touches && e.touches.length > 1) e.preventDefault(); };
    document.addEventListener("touchmove", noPinch, { passive: false });
    return () => { document.removeEventListener("gesturestart", noZoom); document.removeEventListener("touchmove", noPinch); };
  }, []);
  useEffect(() => {
    const h = e => { if (e.data?.type === "notif-tap") routeNotifTap(e.data.kind, e.data.from || null); };
    if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", h);
    try {
      const u = new URL(window.location.href);
      const k = u.searchParams.get("notif");
      const fr = u.searchParams.get("from");
      if (k) { routeNotifTap(k, fr || null); u.searchParams.delete("notif"); u.searchParams.delete("from"); window.history.replaceState({}, "", u.pathname + u.hash); }
    } catch (_) {}
    return () => { if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("message", h); };
  }, []);
  const unreadCount = alerts.filter(a => !a.read).length;
  // Amministratore Beeweat? (colonna is_admin sul profilo)
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => { if (sb?.isConfigured && user) (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser()).then(({ data }) => setMyUid(data?.user?.id || null)); }, [sb, user]);
  useEffect(() => {
    if (!sb?.isConfigured) return;
    const { data: sub } = sb.supabase.auth.onAuthStateChange(ev => {
      if (ev === "PASSWORD_RECOVERY") {   // 14.85: foglio con conferma, 8 caratteri come alla registrazione
        (async () => {
          const v = await ask({ title: "Nuova password", text: "Link di reimpostazione riconosciuto 🐝 Scegli la nuova password.", confirmLabel: "Salva la password",
            fields: [{ k: "p1", label: "Nuova password", type: "password", min: 8, minMsg: "La password deve avere almeno 8 caratteri." }, { k: "p2", label: "Ripeti la password", type: "password" }] });
          if (!v) return;
          if (v.p1 !== v.p2) { alert("Le due password non coincidono: riapri il link e riprova."); return; }
          sb.supabase.auth.updateUser({ password: v.p1 })
            .then(({ error }) => { if (error) throw error; alert("Password aggiornata ✓ D'ora in poi accedi con quella nuova."); })   // 15.15: «aggiornata» solo se il server ha accettato
            .catch(e => failAlert("Password non aggiornata", e, "Scegline una diversa da quella di prima e più difficile da indovinare, poi riapri il link e riprova."));
        })();
      }
    });
    return () => sub?.subscription?.unsubscribe();
  }, [sb]);
  useEffect(() => {
    if (!sb?.isConfigured || !user) { setIsAdmin(false); return; }
    (async () => { try {
      const p = await sb.getCurrentProfile();
      setIsAdmin(!!p?.is_admin);
      if (isNativeApp() && sb.syncAdminWidget) sb.syncAdminWidget(!!p?.is_admin).catch(() => {});   // 15.08: widget iPhone dell'area riservata
      setBanInfo(p?.banned_until && new Date(p.banned_until) > new Date() ? { until: p.banned_until, reason: p.ban_reason } : null);
    } catch (_) {} })();
  }, [sb, user]);
  const [banInfo, setBanInfo] = useState(null);
  const [adminInvite, setAdminInvite] = useState(null);   // 14.66: proposta «diventa amministratore» in attesa di risposta
  // 14.74: «Elimina account» — anche dal web: app.beeweat.com/#elimina-account apre il Profilo con il foglio di conferma
  const [delAsk, setDelAsk] = useState(false);
  useEffect(() => { if (user && /#elimina-account/.test(location.hash)) { setOverlay("profile"); setDelAsk(true); try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {} } }, [user]);
  const deleteMyAccount = async () => {
    if (!sb?.isConfigured || !sb.deleteMyAccount) throw new Error("server non collegato");
    await sb.deleteMyAccount();
    try { Object.keys(localStorage).filter(k => k.startsWith("bw_")).forEach(k => localStorage.removeItem(k)); } catch (_) {}
    try { indexedDB.deleteDatabase("beeweat"); } catch (_) {}
    setDelAsk(false); setUser(null); setTab("feed"); setOverlay(null); setPosts([]);
    setTimeout(() => alert("Il tuo account è stato eliminato. Grazie per i cieli che hai condiviso con l'alveare. 🐝"), 300);
  };
  useEffect(() => {
    if (!sb?.isConfigured || !user || !sb.myAdminInvite) return;
    let stop = false;
    const look = () => sb.myAdminInvite().then(i => { if (!stop) setAdminInvite(i); }).catch(() => {});
    look(); const iv = setInterval(look, 5 * 60 * 1000);
    return () => { stop = true; clearInterval(iv); };
  }, [sb, user]);
  const answerInvite = async accept => {
    const inv = adminInvite; setAdminInvite(null); if (!inv) return;
    try { await sb.answerAdminInvite(inv.id, accept); if (accept) { setIsAdmin(true); alert("Benvenuto tra gli amministratori dell'alveare 👑\nTrovi l'Area riservata nel tuo Profilo."); } }
    catch (e) { alert("Non sono riuscito a registrare la risposta: " + (e?.message || e)); }
  };
  // ── Push sul dispositivo (Web Push VAPID) ──
  const [pushState, setPushState] = useState("off");   // off | on | denied | unsupported
  // 14.99 — notifiche native (app iPhone): permesso, registrazione del telefono, tocco sulla notifica
  const [devTok, setDevTok] = useState(() => { try { return localStorage.getItem("bw_devtok") || null; } catch (_) { return null; } });
  const routeTapRef = useRef(null); routeTapRef.current = routeNotifTap;
  const nativeLisRef = useRef(false);
  const [pushErr, setPushErr] = useState(null);
  const [pushInfo, setPushInfo] = useState(null);   // 15.02: quando e con quale indirizzo il telefono si è registrato
  const [tokTick, setTokTick] = useState(0);   // 15.00: se la registrazione del telefono fallisce, il motivo si legge in Configurazione
  const nativePush = async ask => {
    const C = window.Capacitor;
    if (!nativeLisRef.current) {
      nativeLisRef.current = true;
      C.addListener("PushNotifications", "registration", t => { const v = t && t.value; if (!v) { setPushErr("Apple non ha dato l'indirizzo del telefono"); return; } try { localStorage.setItem("bw_devtok", v); } catch (_) {} setDevTok(v); setTokTick(n => n + 1); });
      C.addListener("PushNotifications", "registrationError", e => { setPushErr("Apple: " + ((e && e.error) || "registrazione rifiutata")); setPushState("off"); });
      C.addListener("PushNotifications", "pushNotificationActionPerformed", a => { const d = (a && a.notification && a.notification.data) || {}; try { routeTapRef.current && routeTapRef.current(d.kind || "alerts", d.from || null); } catch (_) {} });
    }
    let p = await C.nativePromise("PushNotifications", "checkPermissions", {});
    if (ask && p.receive !== "granted" && p.receive !== "denied") p = await C.nativePromise("PushNotifications", "requestPermissions", {});
    if (p.receive === "granted") { setPushState(s => s === "on" ? s : "pending"); await C.nativePromise("PushNotifications", "register", {}); }
    else setPushState(p.receive === "denied" ? "denied" : "off");
    return p.receive;
  };
  useEffect(() => {   // il telefono resta registrato per l'ape che ha fatto l'accesso; se le notifiche sono spente nel Profilo, è il server a non spedire
    if (!isNativeApp() || !devTok || !sb?.isConfigured || !user) return;
    // 15.03: la registrazione parte da qui, direttamente verso il database, e ogni errore si legge in Configurazione
    sb.supabase.rpc("register_device_token", { p_token: devTok, p_platform: "ios" }).then(async ({ error }) => {
      if (error) throw error;
      // 15.02: «Attive» solo se il server ha davvero la riga di questo telefono (riletta subito dopo)
      let row = null, rerr = null;
      try { const r = await sb.supabase.from("push_devices").select("token,updated_at").eq("token", devTok).maybeSingle(); row = r.data; rerr = r.error; } catch (e) { rerr = e; }
      if (row) { setPushErr(null); setPushInfo("Telefono registrato alle " + new Date().toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" }) + " · " + devTok.slice(0, 8)); setPushState("on"); }
      else { setPushInfo(null); setPushErr("Il server non ha la registrazione di questo telefono" + (rerr ? ": " + (rerr.message || rerr) : "") + " · " + devTok.slice(0, 8)); setPushState("off"); }
    }).catch(e => { setPushInfo(null); setPushErr("Registrazione non riuscita: " + (e?.message || e)); setPushState("off"); });
  }, [sb, user, devTok, tokTick]);
  useEffect(() => {   // 15.02: a ogni rientro nell'app il telefono si registra di nuovo (prima solo all'avvio da zero: «Attive» poteva restare scritto con la registrazione ormai cancellata)
    if (!isNativeApp()) return;
    let last = Date.now();
    // 15.04: entrando nell'app il numeretto sull'icona si azzera (e si tolgono le notifiche già viste dal Centro notifiche)
    const clearBadge = () => { try { if (document.visibilityState === "visible") window.Capacitor.nativePromise("PushNotifications", "removeAllDeliveredNotifications", {}).catch(() => {}); } catch (_) {} };
    clearBadge();
    const again = () => { clearBadge(); if (document.visibilityState !== "visible" || Date.now() - last < 60000) return; last = Date.now(); nativePush(false).catch(() => {}); };
    document.addEventListener("visibilitychange", again);
    const iv = setInterval(again, 30 * 60000);
    return () => { document.removeEventListener("visibilitychange", again); clearInterval(iv); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (isNativeApp()) { nativePush(false).catch(e => console.warn("notifiche native:", e?.message || e)); return; }
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) { setPushState("unsupported"); return; }
    if (typeof Notification !== "undefined" && Notification.permission === "denied") { setPushState("denied"); return; }
    (async () => { try {
      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("/sw.js"));
      try { reg.update(); } catch (_) {}                       // aggiorna sw.js se è uscita una versione nuova
      let sub = await reg.pushManager.getSubscription();
      if (!sub && typeof Notification !== "undefined" && Notification.permission === "granted" && !VAPID_PUBLIC_KEY.startsWith("INCOLLA")) {
        // abbonamento caduto (succede dopo un aggiornamento del service worker, specie su iOS): rinnovo in silenzio
        try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VAPID_PUBLIC_KEY) }); } catch (_) {}
      }
      if (sub) {
        setPushState("on");
        if (sb?.isConfigured && user) sb.savePushSub(sub.toJSON()).catch(() => {});   // indirizzo sempre fresco nel database
      }
    } catch (_) {} })();
  }, [sb, user]);
  const registerWebPush = async () => {   // 15.20: registra questo browser per le notifiche (permesso già dato); la usa anche la manutenzione
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VAPID_PUBLIC_KEY) });
    if (sb?.isConfigured) await sb.savePushSub(sub.toJSON());
    setPushState("on");
  };
  const enablePush = async () => {
    if (isNativeApp()) {   // 14.99: nell'app iPhone il permesso lo chiede iOS
      try { const r = await nativePush(true); if (r === "granted" && !notif?.enabled) saveNotif({ ...notif, enabled: true }); if (r === "denied") alert("Le notifiche sono bloccate per Beeweat. Riattivale in Impostazioni di iPhone → Beeweat → Notifiche."); }
      catch (e) { failAlert("Attivazione notifiche non riuscita", e); }
      return;
    }
    try {
      if (pushState === "unsupported") { alert("Questo browser non supporta le push. Su iPhone: aggiungi prima Beeweat alla schermata Home."); return; }
      if (VAPID_PUBLIC_KEY.startsWith("INCOLLA")) { alert("Chiave VAPID mancante nel file (vedi istruzioni)."); return; }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setPushState("denied"); return; }
      await registerWebPush();
    } catch (e) { failAlert("Attivazione push non riuscita", e); }
  };
  // posizione per lo scanner delle allerte (solo con allerte attive)
  useEffect(() => {
    if (!sb?.isConfigured || !user || !geo || !notif?.enabled || !notif?.allerte) return;
    const gb = blurCoords(geo.lat, geo.lng); sb.saveMyLocation(gb.lat, gb.lng).catch(() => {});   // la zona, mai la casa
  }, [sb, user, geoKey, notif?.enabled, notif?.allerte]);
  // 15.06: accanto alla zona va la regione, così la sentinella sul server sceglie l'allerta della regione giusta anche ad app chiusa
  useEffect(() => {
    if (!sb?.isConfigured || !sb.saveMyRegion || !user || !geo || !region || !notif?.enabled || !notif?.allerte) return;
    const t = setTimeout(() => sb.saveMyRegion(region).catch(() => {}), 4000);   // dopo il salvataggio della zona
    return () => clearTimeout(t);
  }, [sb, user, geoKey, region, notif?.enabled, notif?.allerte]);
  // Memoria di scorrimento: al ritorno da post/chat/profili si resta dove si era
  const scrollMem = useRef({});
  useEffect(() => {
    const h = e => { const el = e.target; if (el?.classList?.contains("scr")) scrollMem.current[tab] = el.scrollTop; };
    document.addEventListener("scroll", h, true);
    return () => document.removeEventListener("scroll", h, true);
  }, [tab]);
  const overlayOpen = overlay != null;
  useEffect(() => {
    if (overlayOpen) return;
    const top = scrollMem.current[tab] || 0;
    requestAnimationFrame(() => { const el = document.querySelector(".scr"); if (el) el.scrollTop = top; });
  }, [overlayOpen, tab]);
  const banUser = profile => {
    if (!profile?.uid) { alert("Utente non identificabile."); return; }
    (async () => {   // 14.85: un foglio solo, giorni + messaggio
      const v = await ask({ title: `Sospendi ${profile.name}`, text: "Al massimo 365 giorni, come dicono i Termini. 0 giorni toglie la sospensione.", confirmLabel: "Sospendi", danger: true,
        fields: [{ k: "days", label: "Giorni di sospensione", type: "number", inputMode: "numeric", value: "10", between: [0, 365] }, { k: "reason", label: "Messaggio per l'ape", type: "textarea", value: "Sei stato sospeso per condotta scorretta." }] });
      if (!v) return;
      const days = +v.days;   // 15.25: già controllato dal foglio, da 0 a 365 (prima la casella vuota valeva 0 e riattivava l'ape)
      if (days === 0) { sb.banUser(profile.uid, null, null).then(() => alert(`${profile.name} è stato riattivato.`)).catch(e => failAlert("Operazione non riuscita", e)); return; }
      const until = new Date(Date.now() + days * 86400000).toISOString();
      sb.banUser(profile.uid, until, v.reason || null).then(() => alert(`${profile.name} è stato sospeso per ${days} giorni.`)).catch(e => failAlert("Operazione non riuscita", e));
    })();
  };
  // Post a lungo raggio (profili altrui e luoghi fuori dal feed)
  const [extraPosts, setExtraPosts] = useState([]);
  const mapRemoteRow = (r, auId) => {
    const pr = r.profiles || {};
    const dist = geo && r.lat != null ? haversine(geo, { lat: r.lat, lng: r.lng }) : 999;
    return {
      id: r.id, uid: r.user_id, user: pr.name || "Utente", ava: pr.avatar_url || null,
      mine: !!auId && r.user_id === auId,
      time: fmtPostTime(r.created_at), ts: r.created_at,
      city: titleCase(r.city || pr.city || ""),
      dist: Math.round(dist * 10) / 10,
      bearing: geo && r.lat != null ? bearingDeg(geo, { lat: r.lat, lng: r.lng }) : 0,
      img: r.image_url, thumb: r.thumb_url || null, video: r.video_url || null, archivedAt: r.archived_at || null, caption: r.caption || "", temp: (r.temp === null || r.temp === undefined) ? null : Number(r.temp), cond: r.condition || "☀️ Sereno",
      stars: r.stars_count || 0, starred: !!r.starred_by_me, comments: r.comments_count || 0, views: r.views_count || 0,
      camDir: r.cam_dir || null,
    };
  };
  const loadUserPosts = async (uid, limit) => { try {
    const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
    const rows = await sb.getPostsByUser(uid, limit || 30);
    setExtraPosts(rows.map(r => mapRemoteRow(r, au?.id)));
  } catch (e) { console.warn("post utente:", e?.message || e); } };
  const loadCityPosts = async city => { try {
    const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
    const rows = await sb.getPostsByCity(city);
    setExtraPosts(rows.map(r => mapRemoteRow(r, au?.id)));
  } catch (e) { console.warn("post città:", e?.message || e); } };
  useEffect(() => {
    if (!sb?.isConfigured) return;
    if (overlay?.user?.uid) {
      setExtraPosts([]); loadUserPosts(overlay.user.uid, 200);
      if (sb?.isConfigured && sb.getUserPostCount)
        sb.getUserPostCount(overlay.user.uid).then(n => setOverlay(o => o?.user?.uid === overlay.user.uid ? { ...o, user: { ...o.user, postsCount: n } } : o)).catch(() => {});
    }
    else if (overlay?.place?.name) { setExtraPosts([]); loadCityPosts(overlay.place.name); }
    else if (overlay === "profile" && myUid) { setExtraPosts([]); loadUserPosts(myUid, 500); }   // il MIO profilo: tutti i miei post, da ovunque (14.46: fino a 500)
    else if (!overlay?.user && !overlay?.place && overlay !== "profile") setExtraPosts([]);
  }, [sb, overlay?.user?.uid, overlay?.place?.name, overlay === "profile" ? myUid : null]);
  // vista unificata: feed vicino + post caricati a lungo raggio (senza doppioni)
  const allPosts = useMemo(() => {
    const ids = new Set(posts.map(p => p.id));
    return notBlocked([...posts, ...extraPosts.filter(p => !ids.has(p.id))]);   // 14.81
  }, [posts, extraPosts, blocked]);
  const [eventsTick, setEventsTick] = useState(0);
  // Eventi reali dal database (persistenti e condivisi)
  useEffect(() => {
    if (!sb?.isConfigured || !user) return;
    (async () => { try {
      const rows = await sb.getEvents();
      setEvents(rows.map(r => ({
        id: r.id, uid: r.user_id, user: r.profiles?.name || "Utente", ava: r.profiles?.avatar_url || null,
        type: r.type, cat: r.cat, title: r.title, place: r.place, sev: r.sev, img: r.image_url || null,
        kind: r.kind || "meteo", description: r.description || "", startsAt: r.starts_at || null, address: r.address || "", link: r.link || "", contact: r.contact || "",
        lat: r.lat, lng: r.lng, ends: r.ends, time: fmtPostTime(r.created_at),
        dist: geo && r.lat != null ? Math.round(haversine(geo, { lat: r.lat, lng: r.lng }) * 10) / 10 : 999,
      })));
    } catch (e) { console.warn("eventi:", e?.message || e); } })();
  }, [sb, user, socialTick, geoKey, eventsTick]);
  // battito eventi: si rinfrescano da soli (allerte altrui, scadenze) e al ritorno in primo piano
  useEffect(() => {
    if (!sb?.isConfigured || !user) return;
    const beat = () => setEventsTick(t => t + 1);
    const iv = setInterval(beat, 90 * 1000);
    const onVis = () => { if (document.visibilityState === "visible") beat(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", onVis); };
  }, [sb, user]);
  // "Mondo" nel Feed: gli ultimi cieli del pianeta
  const [feedWorld, setFeedWorld] = useState(false);
  const [feedFollowed, setFeedFollowed] = useState(false);   // 14.39: "Solo api che seguo"
  const [focusPostId, setFocusPostId] = useState(null);   // la card da mettere in luce arrivando da un avviso
  const [focusPost, setFocusPost] = useState(null);        // il post del faro: vive qui, i ricarichi non lo toccano
  const goToPost = p => {                                   // 14.8: dal Radar al Feed, dritti sulla card del cielo
    setFocusPost(p); setOverlay(null); setTab("feed"); setFeedWorld(false); setFocusPostId(p.id);
    setTimeout(() => { try { document.getElementById("post-" + p.id)?.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_) {} }, 300);
    setTimeout(() => setFocusPostId(null), 4500);
  };
  const [focusEventId, setFocusEventId] = useState(null);  // l'evento da mettere in luce
  const [award, setAward] = useState(null);   // { award, post }: la foto premiata (vive 24 ore)
  const [awardShow, setAwardShow] = useState(false);   // in cima al Feed per 20 secondi all'apertura
  const AWARD_LIFE = 24 * 3600 * 1000, AWARD_FEED_MS = 20 * 1000;
  useEffect(() => {
    if (!sb?.isConfigured || !user || !sb.getLatestAward) return;
    let timer = null;
    (async () => { try {
      const a = await sb.getLatestAward();
      if (!a || (Date.now() - new Date(a.created_at).getTime()) > AWARD_LIFE) { setAward(null); setAwardShow(false); return; }   // premio scaduto: 24 ore e via
      const r = await sb.getPostById(a.post_id);
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      setAward({ award: a, post: mapRemoteRow(r, au?.id) });
      let shown = null; try { shown = localStorage.getItem("bw_award_shown"); } catch (_) {}
      if (shown === a.id) return;                                                     // già mostrata a quest'ape: una volta sola
      try { localStorage.setItem("bw_award_shown", a.id); } catch (_) {}
      setAwardShow(true);
      timer = setTimeout(() => setAwardShow(false), AWARD_FEED_MS);                   // 20 secondi di gloria in cima al Feed
    } catch (_) {} })();
    return () => { if (timer) clearTimeout(timer); };
  }, [sb, user]);
  // nel profilo la premiata porta il nastro per 24 ore
  const withAward = list => (award?.post ? (list || []).map(p => p.id === award.post.id ? { ...p, awarded: true, awardMsg: award.award.message || "" } : p) : list);
  const [worldFeedPosts, setWorldFeedPosts] = useState([]);
  const [worldCount, setWorldCount] = useState(null);
  useEffect(() => { if (tab !== "feed") setFeedWorld(false); }, [tab]);
  useEffect(() => {
    if (!feedWorld || !sb?.isConfigured) { setWorldFeedPosts([]); return; }
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      const rows = await sb.getWorldFeed();
      setWorldFeedPosts(rows.map(r => mapRemoteRow(r, au?.id)));
      sb.getWorldCount().then(setWorldCount).catch(() => {});
    } catch (e) { console.warn("feed mondo:", e?.message || e); } })();
  }, [feedWorld, sb, socialTick]);
  // 14.48: «Seguiti» = tutti i cieli recenti delle api che segui, da qualunque distanza
  const [followedPosts, setFollowedPosts] = useState([]);
  useEffect(() => {
    if (!feedFollowed || !sb?.isConfigured || !followingIds.length) { setFollowedPosts([]); return; }
    let stop = false;
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      const lists = await Promise.all(followingIds.slice(0, 60).map(uid => sb.getPostsByUser(uid, 12).catch(() => [])));
      if (stop) return;
      const seen = new Set();
      setFollowedPosts(lists.flat().filter(r => !seen.has(r.id) && seen.add(r.id)).map(r => ({ ...mapRemoteRow(r, au?.id), followed: true })));
    } catch (e) { console.warn("feed seguiti:", e?.message || e); } })();
    return () => { stop = true; };
  }, [feedFollowed, sb, followingIds.join(","), socialTick]);
  const rankOf = useMemo(() => {
    const m = {};
    (contacts || []).forEach(c => { if (c.id) m[c.id] = beeStars(c.postsCount); if (c.name) m[c.name] = beeStars(c.postsCount); });
    return m;
  }, [contacts]);
  const withRank = list => (list || []).map(p => ({ ...p, stars_rank: rankOf[p.uid] ?? rankOf[p.user] ?? 0 }));
  const feedShown = useMemo(() => {
    let base;
    if (feedFollowed) {   // 14.48: i miei + quelli delle api seguite, ovunque
      const ids = new Set(posts.map(p => p.id));
      base = [...posts.filter(p => !p.archivedAt), ...followedPosts.filter(p => !ids.has(p.id))]
        .slice().sort((a, b) => new Date(b.ts) - new Date(a.ts));
    }
    else if (!feedWorld) base = posts.filter(p => !p.archivedAt);
    else {
      const ids = new Set(posts.map(p => p.id));
      base = [...posts, ...worldFeedPosts.filter(p => !ids.has(p.id))]
        .slice().sort((a, b) => new Date(b.ts) - new Date(a.ts));
    }
    if (focusPost && !base.some(p => p.id === focusPost.id)) base = [focusPost, ...base];   // il faro non si spegne
    if (award?.post && awardShow) base = [{ ...award.post, awarded: true, awardMsg: award.award.message || "" }, ...base.filter(p => p.id !== award.post.id)];   // la premiata in cima, per 20 secondi
    else if (award?.post) base = withAward(base);                                        // poi resta solo il nastro, dove il post compare
    return notBlocked(base);   // 14.81: le api bloccate non compaiono
  }, [feedWorld, feedFollowed, followedPosts, posts, worldFeedPosts, focusPost, award, awardShow, blocked]);
  useEffect(() => { if (tab !== "feed" && focusPost) { setFocusPost(null); setFocusPostId(null); } }, [tab]);
  // "Mondo" nei Contatti: attivo finché resti nella scheda, si spegne quando esci
  const [contactsWorld, setContactsWorld] = useState(false);
  const [worldPlaces, setWorldPlaces] = useState(null);
  useEffect(() => { if (tab !== "contatti") setContactsWorld(false); }, [tab]);
  useEffect(() => {
    if (contactsWorld && worldPlaces === null && sb?.isConfigured) {
      sb.searchCities("").then(rows => setWorldPlaces(rows.map(r => ({
        id: "plr_" + r.city.trim().toLowerCase(), name: titleCase(r.city),
        dist: geo && r.lat != null ? Math.round(haversine(geo, { lat: r.lat, lng: r.lng })) : 0,
        photos: r.count, users: [], events: 0,
      })))).catch(() => setWorldPlaces([]));
    }
  }, [contactsWorld, sb]);
  // distanza approssimata di ogni contatto: dal suo post più recente, o dalla sua città
  const contactDist = useMemo(() => {
    const m = {};
    for (const p of allPosts) if (p.uid && (m[p.uid] === undefined || p.dist < m[p.uid])) m[p.uid] = p.dist;
    const cityDist = {};
    for (const pl of realPlaces) cityDist[pl.name.toLowerCase()] = pl.dist;
    for (const c of contacts) {
      if (m[c.id] === undefined && c.city && cityDist[c.city.toLowerCase()] !== undefined)
        m[c.id] = cityDist[c.city.toLowerCase()];
    }
    return m;
  }, [allPosts, realPlaces, contacts]);
  // Modifica post (autore o admin)
  const [editTarget, setEditTarget] = useState(null);
  const [admins, setAdmins] = useState(null);   // gli amministratori, per il Centro assistenza
  const [splash, setSplash] = useState(() => { try { return !JSON.parse(localStorage.getItem("bw_profile") || "null")?.name; } catch (_) { return true; } });   // 14.64: niente splash per chi è già dentro
  const [userCount, setUserCount] = useState(null);
  const [onlineCount, setOnlineCount] = useState(null);
  useEffect(() => { if (!splash) return; const t = setTimeout(() => setSplash(false), 2200); return () => clearTimeout(t); }, []);
  useEffect(() => { if (sb?.isConfigured && sb.getUserCount) sb.getUserCount().then(setUserCount).catch(() => {}); }, [sb, user]);
  useEffect(() => {   // presence: solo gli admin ne hanno bisogno, ma tutti "segnano presenza" (leggero)
    if (!sb?.isConfigured || !myUid || !sb.subscribePresence) return;
    let unsub = null; sb.subscribePresence(myUid, n => setOnlineCount(n)).then(u => { unsub = u; }).catch(() => {});
    return () => { if (unsub) unsub(); };
  }, [sb, myUid]);
  useEffect(() => {   // 15.16: «sono qui»: ultimo ingresso, versione e tipo di telefono, per l'assistenza. All'ingresso e poi ogni 10 minuti, solo con l'app davanti
    if (!sb?.isConfigured || !myUid) return;
    let last = 0;
    const hello = () => {
      if (document.hidden || Date.now() - last < 10 * 60000) return;
      last = Date.now();
      const installed = isNativeApp() || !!window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
      let push = false; try { push = !!localStorage.getItem("bw_devtok") || (typeof Notification !== "undefined" && Notification.permission === "granted"); } catch (_) {}
      sb.callServer("bw_say_hello", { p_version: APP_VERSION, p_platform: platformName(), p_installed: installed, p_push: push }).catch(() => {});
    };
    hello(); const iv = setInterval(hello, 60000); document.addEventListener("visibilitychange", hello);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", hello); };
  }, [sb, myUid]);
  // 15.20: manutenzione a distanza.
  //   checkup      la finestra del consenso aperta        checkupReady  il server ha lo script 15.20 (se no, nell'app non si vede nulla)
  //   maintenance  { until, last }: permesso in corso e ultimo lavoro fatto, per la striscia con «Interrompi»
  const [checkup, setCheckup] = useState(null), [checkupReady, setCheckupReady] = useState(false), [maintenance, setMaintenance] = useState(null);
  const countWaiting = async () => (await loadOutbox()).length;
  const lookRef = useRef(null);   // «guarda subito»: serve appena l'ape autorizza
  // Esegue UN comando e restituisce l'esito da scrivere nel pannello; null = non adesso, si riprova al giro dopo.
  const repairRef = useRef(null); repairRef.current = async ({ id, name }) => {
    if (name === "rapporto") return "rapporto aggiornato";
    if (name === "memoria") {   // solo copie che l'app sa rifare: profilo, accesso, preferenze e zaino non si toccano
      for (const k of "caches" in window ? await caches.keys() : []) await caches.delete(k);
      ["bw_feed_cache", "bw_ai_pre"].forEach(k => localStorage.removeItem(k));
      return "memoria temporanea svuotata";
    }
    if (name === "zaino") {
      const before = await countWaiting(); if (!before) return "lo zaino era già vuoto";
      if (flushingRef.current) return null;   // un invio è già in corso: si aspetta che finisca
      await flushRef.current(); return `erano ${before}, ne restano ${await countWaiting()}`;
    }
    if (name === "notifiche") {
      const state = isNativeApp() ? await nativePush(false) : typeof Notification === "undefined" ? "unsupported" : Notification.permission;
      if (state !== "granted") return state === "denied" ? "bloccate: deve sbloccarle l'ape nelle impostazioni del telefono" : state === "unsupported" ? "questo browser non le permette" : "l'ape non ha ancora dato il permesso: Profilo → Configurazione";
      if (!isNativeApp()) await registerWebPush();
      return notif?.enabled ? "registrate di nuovo" : "registrate di nuovo, ma l'ape le tiene spente in Configurazione";
    }
    // «aggiorna»: si ricarica e l'esito si scrive DOPO, quando si sa quale versione è arrivata davvero. Il segno «bw_repair» evita di ricaricare all'infinito.
    const mark = JSON.parse(sessionStorage.getItem("bw_repair") || "null");
    if (mark?.id === id) { sessionStorage.removeItem("bw_repair"); return mark.from === APP_VERSION ? `ricaricata, era già la ${APP_VERSION}` : `aggiornata dalla ${mark.from} alla ${APP_VERSION}`; }
    const writing = [...document.querySelectorAll("textarea, input")].some(f => !/checkbox|radio|range|file|button/.test(f.type) && f.value.trim());
    if (writing || overlay === "post" || overlay === "addEvent") return null;   // l'ape sta scrivendo o scattando: non si butta via il suo lavoro
    sessionStorage.setItem("bw_repair", JSON.stringify({ id, from: APP_VERSION }));
    await freshReload(); return null;
  };
  useEffect(() => {   // «c'è qualcosa per me?»: ogni minuto; ogni 5 secondi solo durante la manutenzione
    if (!sb?.isConfigured || !myUid) return;
    let stop = false, seen = null, off = false, working = false, active = false, last = 0;   // off: script non ancora lanciato, inutile insistere
    const look = async now => {
      setMaintenance(m => m && m.until < Date.now() ? null : m);   // l'ora finisce anche senza rete
      if (off || working || document.hidden || !navigator.onLine || (now !== true && !active && Date.now() - last < 55000)) return;
      working = true; last = Date.now();
      try {
        const found = await sb.callServer("bw_my_checkup"); if (stop || !found) return;
        setCheckupReady(true);
        active = found.seconds > 0; setMaintenance(m => active ? { last: m?.last, until: Date.now() + found.seconds * 1000 } : null);
        if (!found.request) { seen = null; setCheckup(c => c?.id ? null : c); }   // ritirata dall'amministratore: la finestra si chiude
        else if (found.request.id !== seen) {
          seen = found.request.id; const report = await technicalReport(countWaiting);
          if (!stop) setCheckup(c => c && !c.id ? c : { ...found.request, report });   // non copre quella che l'ape sta già guardando
        }
        if (found.command) {
          let result; try { result = await repairRef.current(found.command); } catch (e) { result = "non riuscito: " + (e?.message || e); }
          if (result === null || stop) return;
          await sb.callServer("bw_repair_done", { p_id: found.command.id, p_result: result, p_report: await technicalReport(countWaiting) });
          setMaintenance(m => m && { ...m, last: found.command.name });
        }
      } catch (e) { if (e.missing) off = true; } finally { working = false; }
    };
    const onVis = () => look(true); lookRef.current = onVis;
    onVis(); const iv = setInterval(look, 5000); document.addEventListener("visibilitychange", onVis);
    return () => { stop = true; clearInterval(iv); document.removeEventListener("visibilitychange", onVis); setCheckup(null); setMaintenance(null); };
  }, [sb, myUid]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [myPostCount, setMyPostCount] = useState(null);   // i miei post vivi, contati dal database
  const [archive, setArchive] = useState({ posts: null, loading: false });   // lo storico dei miei reel
  const openArchive = async (uid = myUid, back = "profile", who = null) => {   // 14.49: anche per le altre api
    if (typeof uid !== "string") { uid = myUid; back = "profile"; who = null; }   // 14.50: chiamata da un tocco (arriva l'evento)
    setArchive({ posts: null, loading: true, back, who }); setOverlay("archive");
    try {   // 14.46: tutti i cieli — quelli recenti e quelli già in archivio — in un'unica vista mese per mese
      const [arch, live] = await Promise.all([sb.getArchivedPosts(uid).catch(() => []), sb.getPostsByUser(uid, 2000)]);
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      const seen = new Set(); const rows = [...live, ...arch].filter(r => !seen.has(r.id) && seen.add(r.id));
      setArchive(a => ({ ...a, posts: rows.map(r => mapRemoteRow(r, au?.id)), loading: false }));
    } catch (e) { console.warn("storico:", e?.message || e); setArchive(a => ({ ...a, posts: [], loading: false })); }
  };
  useEffect(() => {
    if (!sb?.isConfigured || !myUid || !sb.getUserPostCount) return;
    sb.getUserPostCount(myUid).then(setMyPostCount).catch(() => {});
  }, [sb, myUid, socialTick, overlay === "profile"]);
  // 15.15: lo stesso cielo può stare in più liste (vicino, profilo, Mondo, Seguiti, storico, premio, faro): si cambia in tutte.
  // `change` riceve il cielo e restituisce quello nuovo, oppure null per toglierlo. Esempi:
  //   changePostEverywhere(id, p => ({ ...p, caption: "Tramonto" }))  → cambia la descrizione
  //   changePostEverywhere(id, () => null)                             → il cielo sparisce da ogni lista
  const changePostEverywhere = (id, change) => {
    const inList = ps => ps.map(p => p.id === id ? change(p) : p).filter(Boolean);
    [setPosts, setExtraPosts, setWorldFeedPosts, setFollowedPosts].forEach(setList => setList(inList));
    setArchive(a => a.posts ? { ...a, posts: inList(a.posts) } : a);
    setFocusPost(p => p && p.id === id ? change(p) : p);
    setAward(a => { if (a?.post?.id !== id) return a; const post = change(a.post); return post ? { ...a, post } : null; });
  };
  const saveEdit = async ({ caption, cond, city }) => {
    const p = editTarget; setEditTarget(null);
    if (!p) return;
    const cityChanged = city != null && city !== (p.city || "");
    changePostEverywhere(p.id, x => ({ ...x, caption, cond, ...(cityChanged ? { city } : {}) }));
    if (String(p.id).startsWith("ob_")) {   // 15.15: cielo ancora nello zaino: la correzione parte insieme a lui
      const item = (await loadOutbox()).find(it => "ob_" + it.ts === p.id);
      if (item) await updateOutbox({ add: [{ ...item, caption, cond, ...(cityChanged ? { city } : {}) }] });
    } else if (sb?.isConfigured && typeof p.id === "string" && p.id.includes("-"))
      sb.updatePost(p.id, { caption, condition: cond, ...(cityChanged ? { city } : {}) })
        .catch(e => { changePostEverywhere(p.id, x => ({ ...x, caption: p.caption, cond: p.cond, city: p.city })); failAlert("Modifica non salvata", e); });   // torna com'era
  };
  // Cancellazione post (autore o admin) — senza doppia conferma (il modale l'ha già chiesta)
  // 15.15: il cielo sparisce da tutte le liste, e solo dopo il sì del server: se l'eliminazione fallisce resta al suo posto.
  const doDeletePost = async p => {
    try {
      if (String(p.id).startsWith("ob_")) await updateOutbox({ remove: [Number(p.id.slice(3))] });   // ancora nello zaino: via anche da lì, o partirebbe lo stesso
      else if (sb?.isConfigured && typeof p.id === "string" && p.id.includes("-")) await sb.deletePost(p);
      changePostEverywhere(p.id, () => null);
      if (sb?.isConfigured) setTimeout(loadFeed, 800);        // riallineo col database (serve anche ai post appena creati, con id provvisorio)
      setSocialTick(t => t + 1);                              // conteggi freschi
    } catch (e) { failAlert("Eliminazione non riuscita", e); }
  };
  const deletePost = post => { if (window.confirm("Eliminare definitivamente questo post?")) doDeletePost(post); };   // con conferma, per il Profilo
  // Visualizzazioni: conta quando il post appare sullo schermo, una volta per utente
  const seenRef = useRef(new Set());
  const onView = pid => {
    if (!sb?.isConfigured || typeof pid !== "string" || !pid.includes("-") || seenRef.current.has(pid)) return;
    seenRef.current.add(pid);
    const target = posts.find(p => p.id === pid) || extraPosts.find(p => p.id === pid) || worldFeedPosts.find(p => p.id === pid) || followedPosts.find(p => p.id === pid);
    if (!target || target.mine) return;
    changePostEverywhere(pid, p => ({ ...p, views: (p.views || 0) + 1 }));   // l'occhio vede ovunque
    sb.registerView(pid).catch(() => {});
  };
  const markAlertRead = a => {
    if (a.read) return;
    setAlerts(al => al.map(n => n.id === a.id ? { ...n, read: true } : n));
    if (sb?.isConfigured) sb.markNotifRead(a.id).catch(() => {});
  };
  const markAllRead = () => {
    setAlerts(al => al.map(n => ({ ...n, read: true })));
    if (sb?.isConfigured) sb.markAllNotifsRead().catch(() => {});
  };
  const removeAlert = a => {
    setAlerts(al => al.filter(n => n.id !== a.id));
    if (sb?.isConfigured) sb.deleteNotification(a.id).catch(() => {});
  };
  const [alertPop, setAlertPop] = useState(null);   // 15.10: messaggio dell'alveare o allerta letti per intero, in un riquadro
  const openAlertChat = a => {
    markAlertRead(a);
    if (a.type === "broadcast" || a.type === "alert") { setAlertPop(a); return; }
    if (a.type === "alert" && (String(a.alert_key || "").startsWith("off|") || /^Allerta ufficiale/.test(a.text || ""))) { setOverlay(null); setTab("beecast"); return; }   // 15.06: le allerte ufficiali si leggono in BeeCast
    if (a.type === "alert") { setOverlay(null); setEvView("meteo"); setTab("eventi"); return; }   // le allerte vivono negli Eventi
    if (a.type === "nudge") { setOverlay("post"); return; }
    if (a.type === "followEvent") {                                   // dritti alla pagina Eventi, sulla card giusta
      setOverlay(null); setTab("eventi");
      if (a.post_id) {
        { const fe = events.find(x => String(x.id) === String(a.post_id)); if (fe) setEvView((fe.kind || "meteo") === "social" ? "social" : "meteo"); }   // 15.13: la vista giusta per la card
        setFocusEventId(a.post_id);
        setTimeout(() => { try { document.getElementById("event-" + a.post_id)?.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_) {} }, 350);
        setTimeout(() => setFocusEventId(null), 4500);
      }
      return;
    }
    if (a.type === "followPost" && a.post_id && sb?.getPostById) {   // dritti al cielo, DENTRO il feed
      (async () => {
        try {
          const r = await sb.getPostById(a.post_id);
          const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
          const mapped = mapRemoteRow(r, au?.id);
          setFocusPost(mapped);                                                      // stato riservato: i ricarichi non lo toccano
          setOverlay(null); setTab("feed"); setFeedWorld(false);
          setFocusPostId(mapped.id);
          setTimeout(() => { try { document.getElementById("post-" + mapped.id)?.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_) {} }, 300);
          setTimeout(() => setFocusPostId(null), 4500);                              // la luce si spegne, la card resta
        } catch (_) {
          const c = contacts.find(x => x.id === a.from_user_id);
          setOverlay({ user: c ? { name: c.name, ava: c.ava, city: c.city, uid: c.id } : { name: nameOf(a.from_user_id), ava: null, city: "", uid: a.from_user_id } });
        }
      })();
      return;
    }
    if (a.type === "postChat" && a.post_id && sb?.getPostById) {   // 14.89: dritti alla chat pubblica di quel cielo
      (async () => {
        try {
          const r = await sb.getPostById(a.post_id);
          const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
          openChatFromPost(mapRemoteRow(r, au?.id), null);
        } catch (_) { setNotifToast({ kind: "thanks", text: "Questo cielo non è più disponibile." }); setTimeout(() => setNotifToast(t => t?.kind === "thanks" ? null : t), 3500); }
      })();
      return;
    }
    if ((a.type === "follow" || a.type === "followPost") && a.from_user_id) { const c = contacts.find(x => x.id === a.from_user_id); setOverlay({ user: c ? { name: c.name, ava: c.ava, city: c.city, uid: c.id } : { name: nameOf(a.from_user_id), ava: null, city: "", uid: a.from_user_id } }); return; }
    if (a.type !== "direct" || !a.from_user_id) return;
    openDirectChat({ id: a.from_user_id, name: nameOf(a.from_user_id), ava: (contacts.find(c => c.id === a.from_user_id) || {}).ava || null });
  };
  useEffect(() => {   // battito sociale: ogni 3 minuti i conteggi (stelline, post) si rinfrescano da soli
    if (!sb?.isConfigured || !user) return;
    const iv = setInterval(() => setSocialTick(t => t + 1), 180 * 1000);
    return () => clearInterval(iv);
  }, [sb, user]);
  // Contatti reali: gli utenti Beeweat dal database (escluso me)
  useEffect(() => {
    if (!sb?.isConfigured || !user) return;
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      const profs = await sb.getProfiles();
      setContacts(profs
        .filter(p => !blockedRef.current.has(p.id))   // 14.81
        .map(p => ({ id: p.id, name: p.name || "Utente Bee", city: p.city || "", ava: p.avatar_url || null, me: !!au && p.id === au.id, postsCount: p.posts_count || 0 }))
        .sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0)));
    } catch (e) { console.warn("contatti:", e?.message || e); } })();
  }, [sb, user, socialTick, blocked]);
  // Chat dirette: apertura con storico dal database
  // 15.15: il messaggio (o tutta la chat) sparisce solo dopo il sì del server; prima spariva comunque e poi ricompariva
  const deleteDirectMsg = async (cid, m) => {
    try {
      if (sb?.isConfigured && typeof m.id === "string" && m.id.includes("-")) await sb.deleteMessage(m.id);
      setThreads(th => ({ ...th, [cid]: (th[cid] || []).filter(x => x.id !== m.id) }));
    } catch (e) { failAlert("Messaggio non eliminato", e); }
  };
  const clearDirect = async cid => {
    try {
      if (sb?.isConfigured && typeof cid === "string" && cid.includes("-")) await sb.clearDirectChat(cid);
      setThreads(th => ({ ...th, [cid]: [] }));
    } catch (e) { failAlert("Conversazione non svuotata", e); }
  };
  // 15.11: chat private — da leggere (dagli avvisi «ti ha scritto») ed elenco delle conversazioni
  const dmUnreadBy = useMemo(() => { const o = {}; for (const n of alerts) if (n.type === "direct" && !n.read && n.from_user_id && !blocked.has(n.from_user_id)) o[n.from_user_id] = (o[n.from_user_id] || 0) + 1; return o; }, [alerts, blocked]);
  const dmUnread = Object.values(dmUnreadBy).reduce((a, b) => a + b, 0);
  const [inbox, setInbox] = useState(null);   // null = non ancora caricato
  const inboxOpen = overlay === "inbox";
  useEffect(() => {
    if (!inboxOpen || !sb?.isConfigured || !sb.getDirectInbox) return;
    let alive = true;
    const load = () => sb.getDirectInbox().then(r => { if (alive) setInbox(r); }).catch(() => { if (alive) setInbox(x => x || []); });
    load(); const iv = setInterval(load, 30000);
    return () => { alive = false; clearInterval(iv); };
  }, [inboxOpen, sb, alerts.length]);
  const inboxRows = useMemo(() => {
    const rows = (inbox || []).filter(r => !blocked.has(r.id)).map(r => { const c = contacts.find(x => x.id === r.id); return { ...r, name: c?.name || "Un'ape", ava: c?.ava || null }; });
    for (const uid of Object.keys(dmUnreadBy)) if (!rows.some(r => r.id === uid)) { const c = contacts.find(x => x.id === uid); const n = alerts.find(a => a.type === "direct" && a.from_user_id === uid); rows.push({ id: uid, name: c?.name || "Un'ape", ava: c?.ava || null, text: n?.text || "", at: n?.created_at || new Date().toISOString(), mine: false, unread: 0 }); }
    return rows.sort((a, b) => new Date(b.at) - new Date(a.at));
  }, [inbox, contacts, dmUnreadBy, alerts, blocked]);
  const openDirectChat = (c, back) => {
    if (c?.me) { setOverlay("profile"); return; }
    if (c?.id && blocked.has(c.id)) { alert(`Hai bloccato ${c.name || "questa ape"}: per scriverle, sbloccala prima dal suo profilo.`); return; }   // 14.81
    const real = sb?.isConfigured && typeof c.id === "string" && c.id.includes("-");
    setOverlay(typeof back === "string" ? { chat: c, back } : { chat: c });
    if (!real) return;
    setAlerts(a => a.map(n => n.type === "direct" && n.from_user_id === c.id ? { ...n, read: true } : n));
    sb.markDirectNotifsRead(c.id).catch(() => {});
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      const rows = await sb.getDirectMessages(c.id);
      setThreads(th => ({ ...th, [c.id]: (rows || []).map(r => ({ id: r.id, me: !!au && r.from_user_id === au.id, text: r.text, time: fmtTime(r.created_at), readAt: r.read_at || null, deliveredAt: r.delivered_at || null })) }));
      if (user?.readReceipts !== false && sb.markDirectRead) sb.markDirectRead(c.id).catch(e => console.warn("lettura:", e?.message || e));   // ✓✓ dalla sua parte
    } catch (e) { console.warn("chat diretta:", e?.message || e); } })();
  };
  const openChatRef = useRef(null);                       // la chat aperta in questo momento (per le spunte live)
  openChatRef.current = overlay?.chat?.id || null;
  const chatOpenId = overlay?.chat?.id || null;
  useEffect(() => {                                        // battito della chat diretta aperta: spunte sempre vere
    if (!sb?.isConfigured || !chatOpenId || typeof chatOpenId !== "string" || !chatOpenId.includes("-") || /^(post_|place_|g_)/.test(chatOpenId)) return;
    let alive = true;
    const beat = async () => { try {
      const rows = await sb.getDirectMessages(chatOpenId);
      if (!alive) return;
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
      setThreads(th => {
        const local = th[chatOpenId] || [];
        const fresh = (rows || []).map(r => ({ id: r.id, me: !!au && r.from_user_id === au.id, text: r.text, time: fmtTime(r.created_at), readAt: r.read_at || null, deliveredAt: r.delivered_at || null }));
        const tmp = local.filter(x => typeof x.id === "string" && x.id.startsWith("tmp_"));   // gli invii ancora in volo restano
        return { ...th, [chatOpenId]: [...fresh, ...tmp] };
      });
      if (user?.readReceipts !== false && sb.markDirectRead) sb.markDirectRead(chatOpenId).catch(() => {});
    } catch (_) {} };
    const iv = setInterval(beat, 20000);         // 14.83: il tempo reale porta messaggi e spunte; il battito è solo una rete di sicurezza (era 2,5 s: 24 letture al minuto)
    return () => { alive = false; clearInterval(iv); };
  }, [sb, chatOpenId]);
  // Messaggi diretti in arrivo, in tempo reale (una sola iscrizione globale)
  useEffect(() => {
    if (!sb?.isConfigured || !user) return;
    let unsub = null;
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser()); if (!au) return;
      if (sb.markAllDelivered) sb.markAllDelivered().catch(() => {});   // quello che è arrivato mentre l'app dormiva: consegnato
      unsub = await sb.subscribeDirect(au.id, m => {
        setThreads(th => (th[m.from_user_id] || []).some(x => x.id === m.id) ? th : ({ ...th, [m.from_user_id]: [...(th[m.from_user_id] || []), { id: m.id, me: false, text: m.text, time: fmtTime(m.created_at), readAt: null, deliveredAt: null }] }));
        if (sb.markAllDelivered) sb.markAllDelivered().catch(() => {});     // consegnato: ✓✓ bianche dalla sua parte
        if (openChatRef.current === m.from_user_id && user?.readReceipts !== false && sb.markDirectRead) sb.markDirectRead(m.from_user_id).catch(() => {});
      }, m => {   // un mio messaggio è stato consegnato o letto
        setThreads(th => {
          const list = th[m.to_user_id] || [];
          const idx = list.findIndex(x => x.id === m.id);
          return { ...th, [m.to_user_id]: list.map((x, i) => {
            if (!x.me) return x;
            let y = x;
            if (m.delivered_at && !y.deliveredAt && (idx < 0 || i <= idx)) y = { ...y, deliveredAt: m.delivered_at };
            if (m.read_at && !y.readAt && (idx < 0 || i <= idx)) y = { ...y, readAt: m.read_at, deliveredAt: y.deliveredAt || m.read_at };
            return y;
          }) };
        });
      });
    } catch (_) {} })();
    return () => { try { if (unsub) unsub(); } catch (_) {} };
  }, [sb, user]);
  // Avatar: salva anche sul profilo Supabase (emoji diretta, foto caricata nello storage)
  const saveAvatar = a => {
    const before = user.avatar;
    setUser(u => ({ ...u, avatar: a }));
    if (!sb?.isConfigured) return;
    (async () => { try {
      const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser()); if (!au) return;
      let url = a;
      if (typeof a === "string" && a.startsWith("data:")) {
        const blob = dataURLtoBlob(a);
        const path = `${au.id}/avatar_${Date.now()}.jpg`;
        const { error } = await sb.supabase.storage.from("posts").upload(path, blob, { contentType: blob.type || "image/jpeg", upsert: true });
        if (error) throw error;
        url = sb.supabase.storage.from("posts").getPublicUrl(path).data.publicUrl;
        setUser(u => ({ ...u, avatar: url }));
      }
      await sb.supabase.from("profiles").update({ avatar_url: url }).eq("id", au.id).throwOnError();
    } catch (e) { setUser(u => u ? { ...u, avatar: before } : u); failAlert("Foto del profilo non salvata", e); } })();   // 15.15: torna quella di prima
  };
  // Aggiornamento automatico del feed: al ritorno sull'app, ogni 60s e in tempo reale
  useEffect(() => {
    if (!sb?.isConfigured || !user) return;
    const onVis = () => { if (!document.hidden) { if (Date.now() - feedAtRef.current > 8000) loadFeedRef.current(); setSocialTick(t => t + 1); } };   // 14.83: niente doppio ricarico al rientro
    document.addEventListener("visibilitychange", onVis);
    const iv = setInterval(() => { if (document.hidden) return; loadFeedRef.current(); setSocialTick(t => t + 1); }, 60000);   // 14.16: niente ricariche in background
    let ch = null, feedT = null;
    const reloadSoon = () => { if (feedT) return; feedT = setTimeout(() => { feedT = null; loadFeedRef.current(); }, 1500); };   // 14.83: più cieli in arrivo = un solo ricarico
    try {
      ch = sb.supabase.channel("posts-feed")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, payload => {   // 14.83: un solo canale per tutti i cieli nuovi
          const r = payload?.new; if (!r) return;
          const g = geoRef.current;
          const near = !!g && r.lat != null && r.lng != null && kmDist(g, { lat: +r.lat, lng: +r.lng }) <= 100;   // fuori dai 100 km il feed non cambia: niente ricarico
          const mineRow = !!myUidRef.current && r.user_id === myUidRef.current;
          const followed = !mineRow && followingIdsRef.current.includes(r.user_id);
          if (followed) {
            const who = contactsRef.current.find(c => c.id === r.user_id);
            const name = who?.name || "Un'ape che segui";
            const text = `${name} ha pubblicato un nuovo cielo${r.city ? " da " + r.city : ""} 📸`;
            setNotifToast({ kind: "followPost", text, from: { uid: r.user_id, name, ava: who?.ava || null, city: who?.city || r.city } });
            setTimeout(() => setNotifToast(t => (t?.kind === "followPost" && t.text === text) ? null : t), 6500);
            try { if (document.visibilityState === "hidden" && typeof Notification !== "undefined" && Notification.permission === "granted") new Notification("Beeweat 🐝", { body: text }); } catch (_) {}
          }
          if (near || followed) reloadSoon();
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: "scope=eq.post" }, payload => {   // 14.89: il conteggio dei messaggi sul cielo sale dal vivo
          const m = payload?.new; if (!m || !m.post_id) return;
          if (myUidRef.current && m.from_user_id === myUidRef.current) return;   // i miei li ho già contati all'invio
          const f = ps => ps.map(p => p.id === m.post_id ? { ...p, comments: (p.comments || 0) + 1 } : p);
          setPosts(f); setExtraPosts(f); setWorldFeedPosts(f);
        })
        .subscribe();
    } catch (_) {}
    return () => { document.removeEventListener("visibilitychange", onVis); clearInterval(iv); if (feedT) clearTimeout(feedT); try { if (ch) sb.supabase.removeChannel(ch); } catch (_) {} };
  }, [sb, user]);   // 14.16: una sola sottoscrizione per sessione (prima si rifaceva a ogni fix GPS)

  const totalComments = useMemo(() => posts.reduce((s, p) => s + p.stars, 0), [posts]);

  // adatta al sistema operativo: abilita le safe-area senza alterare lo zoom
  useEffect(() => {
    try {
      const m = document.querySelector('meta[name="viewport"]');
      const cur = m ? (m.getAttribute("content") || "") : "";
      if (m && !/viewport-fit/.test(cur)) {
        m.setAttribute("content", (cur || "width=device-width, initial-scale=1") + ", viewport-fit=cover");
      }
    } catch (e) { /* ignora in ambienti senza document */ }
  }, []);

  const onStar = id => {
    const flip = p => ({ ...p, starred: !p.starred, stars: p.starred ? p.stars - 1 : p.stars + 1 });
    changePostEverywhere(id, flip);   // il cuoricino vale ovunque: vicino, lungo raggio, Mondo, Seguiti e premio
    if (sb?.isConfigured) sb.toggleStar(id).catch(e => { changePostEverywhere(id, flip); console.warn("stella:", e?.message || e); });   // 15.15: non salvata → la stella torna com'era
  };
  const [placeFavs, setPlaceFavs] = useState(() => {   // luoghi seguiti: persistenti
    try { return JSON.parse(localStorage.getItem("bw_place_favs") || "[]"); } catch (_) { return []; }
  });
  // 15.06: la configurazione (Raggio, lingua, strati del Radar, luoghi seguiti, preferiti) vive anche sul profilo.
  // Dopo un logout, su un telefono nuovo o dopo una reinstallazione si ritrova tutto com'era; le notifiche erano già sul profilo.
  const cfgSnap = () => {
    const g = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
    const j = (k, d) => { try { return JSON.parse(g(k) || "null") ?? d; } catch (_) { return d; } };
    return { km, lang: g("bw_lang") || "", radar: j("bw_radar_layers", null), places: placeFavs.slice(0, 60), favs: favs.slice(-200) };
  };
  useEffect(() => {   // all'accesso: se questo telefono non ha ancora la configurazione di quest'ape, arriva dal profilo
    const c = cfgRef.current; if (!c.ready || !c.uid || !user) return;
    let mine = null; try { mine = localStorage.getItem("bw_cfg_uid"); } catch (_) {}
    if (mine === c.uid) return;
    try { localStorage.setItem("bw_cfg_uid", c.uid); } catch (_) {}
    const a = c.app; if (!a) return;
    try {
      if (a.km >= 1 && a.km <= 100) setKm(snapKm(+a.km));
      if (Array.isArray(a.places)) { setPlaceFavs(a.places); localStorage.setItem("bw_place_favs", JSON.stringify(a.places)); }
      if (Array.isArray(a.favs)) { setFavs(a.favs); localStorage.setItem("bw_favs", JSON.stringify(a.favs)); }
      if (a.radar && typeof a.radar === "object") localStorage.setItem("bw_radar_layers", JSON.stringify(a.radar));
      if ((a.lang === "it" || a.lang === "en") && a.lang !== getLangChoice()) { const was = getLang(); setLangChoice(a.lang); if (getLang() !== was) setTimeout(() => window.location.reload(), 600); }
    } catch (_) {}
  }, [cfgTick, user]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {   // quando cambia qualcosa: sul profilo, senza fretta (una scrittura sola per più ritocchi)
    const c = cfgRef.current; if (!sb?.isConfigured || !user || !c.ready || !c.uid) return;
    let mine = null; try { mine = localStorage.getItem("bw_cfg_uid"); } catch (_) {}
    if (mine !== c.uid) return;                                   // prima si carica, poi si salva
    const t = setTimeout(() => {
      const snap = cfgSnap();
      if (JSON.stringify(snap) === JSON.stringify(c.app || null)) return;
      const before = c.app;
      c.app = snap;
      const next = { ...notifRef.current, app: snap };
      setNotif(next);
      sb.supabase.from("profiles").update({ notif_prefs: next }).eq("id", c.uid).then(({ error }) => { if (error) c.app = before; });   // 15.15: non salvata → si riprova al prossimo ritocco
    }, 2500);
    return () => clearTimeout(t);
  }, [sb, user, km, favs, placeFavs, cfgTick, overlay, tab]);   // eslint-disable-line react-hooks/exhaustive-deps
  const togglePlaceFav = name => setPlaceFavs(f => {
    const next = f.includes(name) ? f.filter(x => x !== name) : [...f, name];
    try { localStorage.setItem("bw_place_favs", JSON.stringify(next)); } catch (_) {}
    return next;
  });
  const toggleFav = id => setFavs(f => {
    const next = f.includes(id) ? f.filter(x => x !== id) : [...f, id];
    try { localStorage.setItem("bw_favs", JSON.stringify(next)); } catch (_) {}
    return next;
  });
  // ── Zaino offline: i post senza rete si salvano e partono da soli ────────────
  const OUTBOX_KEY = "bw_outbox";
  // 14.64: lo zaino vive in IndexedDB (centinaia di MB), non più in localStorage (5 MB: una foto o due e «memoria piena»)
  const obDB = () => new Promise((res, rej) => { try { const r = indexedDB.open("beeweat", 1); r.onupgradeneeded = () => { try { r.result.createObjectStore("outbox", { keyPath: "ts" }); } catch (_) {} }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("blocked")); } catch (e) { rej(e); } });
  const obTx = async (mode, fn) => { const db = await obDB(); return new Promise((res, rej) => { const tx = db.transaction("outbox", mode); const st = tx.objectStore("outbox"); let out; try { out = fn(st); } catch (e) { rej(e); return; } tx.oncomplete = () => { db.close(); res(out && "result" in out ? out.result : out); }; tx.onerror = () => { db.close(); rej(tx.error); }; tx.onabort = () => { db.close(); rej(tx.error || new Error("abort")); }; }); };
  const loadOutbox = async () => {
    let box = [];
    try { box = (await obTx("readonly", st => st.getAll())) || []; } catch (_) {}
    try {   // migrazione: quello che era in localStorage passa in IndexedDB
      const ls = JSON.parse(localStorage.getItem(OUTBOX_KEY) || "[]");
      if (ls.length) { try { await obTx("readwrite", st => { ls.forEach(it => st.put(it)); }); localStorage.removeItem(OUTBOX_KEY); box = box.concat(ls.filter(it => !box.some(b => b.ts === it.ts))); } catch (_) { box = box.concat(ls); } }
    } catch (_) {}
    return box.sort((a, b) => a.ts - b.ts);
  };
  // 15.15: lo zaino si tocca UN CIELO ALLA VOLTA, mai tutto insieme. Prima, a fine invio, veniva svuotato e riscritto:
  // un cielo scattato nel frattempo spariva. Ogni cielo si riconosce da `ts`, l'ora dello scatto. Esempi:
  //   updateOutbox({ add: [cielo] })      → aggiunge il cielo, o aggiorna quello con lo stesso ts
  //   updateOutbox({ remove: [cielo.ts] }) → toglie solo quel cielo, gli altri restano dove sono
  // Risponde true se il salvataggio è riuscito. Se IndexedDB non c'è, si usa localStorage.
  const updateOutbox = async ({ add = [], remove = [] }) => {
    let inDb = true;
    try { await obTx("readwrite", st => { add.forEach(it => st.put(it)); remove.forEach(ts => st.delete(ts)); }); } catch (_) { inDb = false; }
    try {
      const old = JSON.parse(localStorage.getItem(OUTBOX_KEY) || "[]");
      const touched = new Set([...add.map(it => it.ts), ...remove]);
      const next = [...old.filter(it => !touched.has(it.ts)), ...(inDb ? [] : add)];
      if (old.length || next.length) localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
      return true;
    } catch (_) { return inDb; }
  };
  const isNetErr = e => !navigator.onLine || /fetch|network|internet|connessione|timeout|load failed/i.test(String(e?.message || e));
  const flushingRef = useRef(false);
  const flushOutbox = async () => {
    if (flushingRef.current || !sb?.isConfigured || !navigator.onLine) return;
    flushingRef.current = true;
    const box = await loadOutbox();
    if (!box.length) { flushingRef.current = false; return; }
    const remain = [];
    let sent = 0;
    const rejected = [];
    for (const { ts } of box) {
      const it = (await loadOutbox()).find(x => x.ts === ts);      // 15.15: si rilegge al momento: nel frattempo l'ape può averlo eliminato o corretto
      if (!it) continue;
      const doneBefore = sent + rejected.length;
      try {
        if (it.needsCheck) {   // il controllo rimandato: stessa cascata della fotocamera, ma dietro le quinte
          const race = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
          const imgEl = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = it.img; });
          const cnv = document.createElement("canvas");
          cnv.width = imgEl.naturalWidth; cnv.height = imgEl.naturalHeight;
          cnv.getContext("2d").drawImage(imgEl, 0, 0);
          const thumb = () => { const t = document.createElement("canvas"); const k = Math.min(1, 384 / cnv.width); t.width = Math.round(cnv.width * k); t.height = Math.round(cnv.height * k); t.getContext("2d").drawImage(cnv, 0, 0, t.width, t.height); return t.toDataURL("image/jpeg", 0.8); };
          const askBee = async hints => { try { return sb.beeEye ? await race(sb.beeEye(thumb(), hints), 15000) : null; } catch (_) { return null; } };
          const judgeCloud = verdict => {   // → { ok, reason, cls, score }
            if (verdict.persone_in_primo_piano) return { ok: false, reason: "c'è una persona in primo piano" };
            if (verdict.schermo_o_foto_di_foto) return { ok: false, reason: "sembra uno schermo o una foto ri-fotografata" };
            if (verdict.cielo_visibile || verdict.esterno) return { ok: true, cls: BEE_CLOUD_MAP[verdict.condizione] || null, score: verdict.fiducia || 0.7 };
            return { ok: false, reason: verdict.motivo || "non si vede cielo nell'inquadratura" };
          };
          let v = null;
          try { v = await race(analyzePhoto(cnv), 30000); } catch (_) { v = null; }
          if (v) {
            const uncertain = (v.block && v.cls === "not_sky") || (!v.block && (!v.score || v.score < 0.6)) || (!v.block && v.conflict) || (!v.block && v.needsJudge);   // 14.55
            if (!uncertain) {
              if (v.block) { rejected.push(v.reason || "non ha superato il controllo"); continue; }
              it.aiClass = v.cls; it.aiScore = v.score; it.needsCheck = false;
            } else {
              const verdict = await askBee({ aiClass: v.cls, dubbio: v.conflictWhat || (v.block ? v.reason : null) });
              if (verdict) {
                const j = judgeCloud(verdict);
                if (!j.ok) { rejected.push(j.reason); continue; }
                if (v.hardConflict && !(verdict.cielo_visibile && (verdict.fiducia || 0) >= 0.8)) { rejected.push("sembra una scena d'interni: inquadra il cielo vero"); continue; }   // 14.51
                if (v.needsJudge && !(verdict.cielo_visibile && (verdict.fiducia || 0) >= 0.7)) { rejected.push("non si vede un cielo vero: sembra una parete o un soffitto"); continue; }   // 14.55
                it.aiClass = j.cls || v.cls; it.aiScore = j.score; it.needsCheck = false;
              } else {   // giudice muto: vale l'occhio locale, con la stessa prudenza della fotocamera
                if (v.needsJudge) { it.tries = (it.tries || 0) + 1; it.lastErr = "l'occhio dell'alveare non risponde"; remain.push(it); continue; }   // 14.55/14.64: aspetta Bee-Eye, senza arrendersi
                const soft = v.conflict && /luci artificiali|colore-pelle/.test(v.conflictWhat || "");
                if (v.block || (v.conflict && !soft)) { rejected.push(v.reason || "sembra una scena d'interni: inquadra il cielo vero"); continue; }
                it.aiClass = v.cls; it.aiScore = v.score; it.needsCheck = false;
              }
            }
          } else {   // occhi locali indisponibili: giudica Bee-Eye; se tace, si riprova più tardi
            const verdict = await askBee({});
            if (!verdict) { it.tries = (it.tries || 0) + 1; it.lastErr = "l'occhio dell'alveare non risponde"; remain.push(it); continue; }
            const j = judgeCloud(verdict);
            if (!j.ok) { rejected.push(j.reason); continue; }
            it.aiClass = j.cls; it.aiScore = j.score; it.needsCheck = false;
          }
        }
        if (it.temp == null && it.lat != null) { try { it.temp = await fetchTempAt(it.lat, it.lng, it.ts || null); } catch (_) {} }   // 14.29: la temperatura dell'ORA DELLO SCATTO
        const itCity = it.city || await cityForPost(it.lat, it.lng);                       // zaino: il nome del posto si decide alla partenza
        await sb.createPost({ file: dataURLtoBlob(it.img), video: (typeof Blob !== "undefined" && it.video instanceof Blob) ? it.video : null, caption: it.caption, condition: it.cond, lat: it.lat, lng: it.lng, precision: it.precision || null, camDeg: it.camDeg, camDir: it.camDir, city: itCity, createdAt: it.ts ? new Date(it.ts).toISOString() : undefined, aiClass: it.aiClass, aiScore: it.aiScore, temp: it.temp ?? null });
        sent++;
      } catch (e) {
        if (await sessionLost(e)) { remain.push(it); break; }
        it.tries = (it.tries || 0) + 1; it.lastErr = String(e?.message || e).slice(0, 120);
        remain.push(it);                                          // 14.64: non si arrende mai: resta nello zaino, si riprova
      } finally {   // 15.15: si salva subito l'esito di QUESTO cielo (il blocco vale anche dopo `continue` e `break`)
        if (sent + rejected.length > doneBefore) {                 // partito o scartato dal controllo: via dallo zaino e via la scheda «in attesa»
          await updateOutbox({ remove: [ts] });
          setPosts(ps => ps.filter(p => p.id !== "ob_" + ts));
        } else if ((await loadOutbox()).some(x => x.ts === ts)) await updateOutbox({ add: [it] });   // resta: si conservano tentativi ed errore
      }
    }
    const tired = remain.filter(it => (it.tries || 0) >= 10 && !it.warned);   // 15.15: l'avviso arriva una volta sola per cielo
    if (tired.length) { tired.forEach(it => { it.warned = true; }); await updateOutbox({ add: tired }); }
    flushingRef.current = false;
    if (tired.length) { alert("🎒 Alcuni post nello zaino non riescono a partire (" + (remain.find(it => it.lastErr)?.lastErr || "server non raggiungibile") + "). Restano al sicuro: tocca «in attesa» sulla scheda per riprovare."); }
    if (sent || rejected.length) await loadFeed();
    if (rejected.length) alert(`🔎 ${rejected.length} foto non ${rejected.length === 1 ? "ha" : "hanno"} superato il controllo e non ${rejected.length === 1 ? "è stata pubblicata" : "sono state pubblicate"}:\n· ` + rejected.join("\n· ") + "\n\nInquadra il cielo vero e riprova. 🌤️");
  };
  useEffect(() => {
    const go = () => { flushOutbox(); };
    const onVis = () => { if (document.visibilityState === "visible") go(); };
    window.addEventListener("online", go); document.addEventListener("visibilitychange", onVis);
    const iv = setInterval(go, 60 * 1000);
    const t = setTimeout(go, user ? 1500 : 0);                     // anche all'avvio (14.64: appena c'è l'ape): consegna gli arretrati
    return () => { window.removeEventListener("online", go); document.removeEventListener("visibilitychange", onVis); clearInterval(iv); clearTimeout(t); };
  }, [sb, user]);
  const flushRef = useRef(null); flushRef.current = flushOutbox;
  // all'avvio, i post ancora nello zaino ricompaiono nel feed come "in attesa"
  useEffect(() => {
    if (!user) return;
    let stop = false;
    loadOutbox().then(box => { if (stop || !box.length) return;
    setPosts(ps => {
      const have = new Set(ps.filter(p => p.pending).map(p => p.id));
      const cards = box.filter(it => !have.has("ob_" + it.ts)).map(it => ({ id: "ob_" + it.ts, user: user.name, ava: user.avatar, time: fmtPostTime(new Date(it.ts)), ts: new Date(it.ts).toISOString(), city: it.city || locName || user.city, dist: 0, bearing: 0, dir: { deg: it.camDeg, label: it.camDir }, cond: it.cond, stars: 0, starred: false, comments: 0, views: 0, shares: 0, img: it.img, video: (typeof Blob !== "undefined" && it.video instanceof Blob) ? URL.createObjectURL(it.video) : null, caption: it.caption, mine: true, pending: true, checking: !!it.needsCheck && navigator.onLine }));
      return cards.length ? [...cards, ...ps] : ps;
    }); });
    return () => { stop = true; };
  }, [user]);

  const shrinkImage = (dataUrl, maxW = 1600, q = 0.82) => new Promise(res => {
    try {
      const im = new Image();
      im.onload = () => {
        try {
          const k = Math.min(1, maxW / im.naturalWidth);
          if (k >= 1) { res(dataURLtoBlob(dataUrl)); return; }
          const c = document.createElement("canvas");
          c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          c.toBlob(b => res(b || dataURLtoBlob(dataUrl)), "image/jpeg", q);
        } catch (_) { res(dataURLtoBlob(dataUrl)); }
      };
      im.onerror = () => res(dataURLtoBlob(dataUrl));
      im.src = dataUrl;
    } catch (_) { res(dataURLtoBlob(dataUrl)); }
  });
  // le congratulazioni quando l'ape sale di grado
  const celebrateRank = n => {
    const st = beeStars(n);
    if (st < 1) return;
    if (n % STAR_STEP !== 0) return;                       // solo sul post che fa scattare il grado
    let last = 0; try { last = +localStorage.getItem("bw_rank") || 0; } catch (_) {}
    if (st <= last) return;
    try { localStorage.setItem("bw_rank", String(st)); } catch (_) {}
    const frasi = {
      1: "Hai preso il volo! 🐝 La prima stella è tua: l'alveare ha un'osservatrice in più.",
      2: "Il tuo ronzio si sente lontano! Due stelle: i tuoi cieli fanno ormai parte del tempo di tutti.",
      3: "Sentinella dell'alveare! Tre stelle: quando guardi il cielo, gli altri sanno che tempo fa.",
      4: "Volo reale! Quattro stelle: sei tra le api che tengono in piedi la mappa del cielo.",
      5: "Regina dell'alveare 👑 Cinque stelle: cento cieli raccontati, e il tempo di tutti è più vero grazie a te.",
    };
    setTimeout(() => alert(`⭐ Complimenti, sei ${BEE_RANKS[st]}!\n\n${frasi[st]}`), 700);
  };
  const onPost = ({ img, caption, cond, dir, aiClass, aiScore, temp = null, deferred = false, video = null }) => {   // 14.80: video = Blob dei 5 s di movimento, se c'è
    const videoUrl = video ? URL.createObjectURL(video) : null;                 // per la scheda provvisoria
    const precision = "gps";                                                   // 14.65: solo posizione precisa
    const gp = precision === "gps" ? blurCoords(geo.lat, geo.lng)              // sul server va la zona (~1 km), mai il punto esatto
      : { lat: Math.round(geo.lat * 20) / 20, lng: Math.round(geo.lng * 20) / 20 };   // 14.45: senza posizione precisa, solo la zona della città (~5 km)
    const localAdd = pending => { setPosts(ps => [{ id: pending ? "ob_" + pendTs : nextId, user: user.name, ava: user.avatar, time: fmtPostTime(new Date(pendTs)), ts: new Date(pendTs).toISOString(), city: locName || user.city, precision, dist: 0, bearing: 0, dir, cond, stars: 0, starred: false, comments: 0, views: 0, shares: 0, img, video: videoUrl, caption, mine: true, pending: !!pending, checking: !!pending && !aiClass && navigator.onLine }, ...ps]); if (!pending) setNextId(n => n + 1); };
    const pendTs = Date.now();
    const toOutbox = async () => {
      const item = { ts: pendTs, img, video: video || null, caption, cond, lat: gp.lat, lng: gp.lng, precision, camDeg: dir?.deg, camDir: dir?.label, city: locName || "", aiClass, aiScore, temp, tries: 0, needsCheck: !aiClass };   // 14.80: il video (Blob) vive in IndexedDB; nel ripiego localStorage si perde e il cielo parte come foto
      if (!(await updateOutbox({ add: [item] }))) { alert("Memoria piena: non riesco a conservare il post offline. Riprova quando torna la rete."); return; }
      localAdd(true);
      if (navigator.onLine) setTimeout(() => flushOutbox(), 400);   // rete c'è: il controllo in coda parte subito
      else alert("📡 Sei senza rete: il post è al sicuro nello zaino e partirà da solo appena torna la connessione. 🎒");
    };
    if (sb?.isConfigured) {
      if (!navigator.onLine || deferred) { toOutbox(); }   // senza rete, o senza verdetto: in coda con controllo prima della partenza
      else (async () => {
        // la card appare SUBITO: l'utente vede il post nascere, il viaggio avviene dietro le quinte
        setPosts(ps => [{ id: "tx_" + pendTs, user: user.name, ava: user.avatar, time: fmtPostTime(new Date()), ts: new Date().toISOString(), city: locName || user.city, precision, dist: 0, bearing: 0, dir, cond, temp, stars: 0, starred: false, comments: 0, views: 0, shares: 0, img, video: videoUrl, caption, mine: true, sending: true }, ...ps]);
        const clearTemp = () => setPosts(ps => ps.filter(p => p.id !== "tx_" + pendTs));
        try {
          const [file, postCity] = await Promise.all([                                   // valigia e indirizzo in parallelo
            img.startsWith("data:") ? shrinkImage(img) : (await fetch(img)).blob(),
            cityForPost(geo.lat, geo.lng),
          ]);
          await sb.createPost({ file, video, caption, condition: cond, lat: gp.lat, lng: gp.lng, precision, camDeg: dir?.deg, camDir: dir?.label, city: postCity, aiClass, aiScore, temp });
          // la tempesta si autodenuncia: allerta pubblica per le api nel raggio
          if (/temporale|tempesta/i.test(cond || "")) {
            try {
              const ends = new Date(Date.now() + 3 * 3600 * 1000).toISOString();          // vive 3 ore
              await sb.createEvent({ kind: "meteo", type: "⛈️", cat: "", title: `Temporale segnalato a ${postCity}`, place: postCity, sev: "Alta", lat: gp.lat, lng: gp.lng, ends });
              setSocialTick(t => t + 1);                                                  // gli eventi si ricaricano da soli
            } catch (er) { console.warn("allerta temporale:", er?.message || er); }
          }
          await loadFeed();                                                              // il feed vero rimpiazza la card provvisoria
          if (sb.getUserPostCount && myUid) sb.getUserPostCount(myUid).then(n => { setMyPostCount(n); celebrateRank(n); }).catch(() => {});
          setSocialTick(t => t + 1);                                                    // stelline e conteggi freschi per tutti
        } catch (e) {
          clearTemp();
          if (isNetErr(e)) toOutbox();
          else if (!(await sessionLost(e))) { failAlert("Pubblicazione non riuscita", e); localAdd(); }
        }
      })();
    } else localAdd();
    setOverlay(null); setTab("feed");
    setNotifToast({ kind: "thanks", text: "Grazie per il tuo cielo! L'alveare lo vede già." });   // 14.45
    setTimeout(() => setNotifToast(t => t?.kind === "thanks" ? null : t), 4000);
  };
  const bumpComments = (pid, d) => changePostEverywhere(pid, p => ({ ...p, comments: Math.max(0, (p.comments || 0) + d) }));
  // Invio di un messaggio. Il tipo di chat si riconosce dall'inizio di `cid`:
  //   "post_<id>" cielo · "place_<nome>" luogo · "g_<id>" gruppo · "<id dell'ape>" chat privata
  // 15.15: un solo percorso per tutte. Se l'invio fallisce il messaggio sparisce dalla chat, l'ape viene avvisata
  // e la risposta è false: così ChatView rimette il testo nella casella e non va riscritto.
  const sendMsg = async (cid, text) => {
    const t = new Date().toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" });
    const tmpId = "tmp_" + Date.now();
    setThreads(th => ({ ...th, [cid]: [...(th[cid] || []), { id: tmpId, me: true, text, time: t, readAt: null }] }));
    if (!sb?.isConfigured || !(cid.includes("-") || cid.startsWith("place_"))) return true;   // chat di prova: resta solo sul telefono
    const pid = cid.startsWith("post_") ? cid.slice(5) : null;
    if (pid) bumpComments(pid, 1);   // 14.89: il conteggio sale ovunque (vicino, lungo raggio, Mondo)
    try {
      const row = pid ? await sb.sendPostMessage(pid, text)
        : cid.startsWith("place_") ? await sb.sendPlaceMessage(cid.slice(6), text)
        : cid.startsWith("g_") ? await sb.sendGroupMessage(cid.slice(2), text)
        : await sb.sendDirectMessage(cid, text);
      // l'id vero al posto di quello provvisorio (serve alle spunte); se il messaggio è già arrivato con l'aggiornamento della chat, niente doppione
      if (row?.id) setThreads(th => { const list = (th[cid] || []).filter(x => x.id !== row.id); return { ...th, [cid]: list.map(x => x.id === tmpId ? { ...x, id: row.id, readAt: row.read_at || null } : x) }; });
      return true;
    } catch (e) {
      if (pid) bumpComments(pid, -1);
      setThreads(th => ({ ...th, [cid]: (th[cid] || []).filter(x => x.id !== tmpId) }));
      failAlert("Messaggio non inviato", e, "Il testo è rimasto nella casella: riprova tra poco.");
      return false;
    }
  };
  const chatUnsubRef = useRef(null);
  const fmtTime = ts => fmtPostTime(ts);   // nelle chat: "oggi · 16:37", "ieri · 09:12", "31/07 · 18:45"
  const openChatFromPost = (post, back) => {
    const id = "post_" + post.id;
    const isReal = sb?.isConfigured && typeof post.id === "string" && post.id.includes("-");
    if (isReal) {
      setThreads(th => ({ ...th, [id]: th[id] || [] }));
      setOverlay({ back, chat: { id, name: "Chat pubblica", ava: "🌐", sub: `Post di ${post.user} · ${post.city}`, public: true } });
      (async () => { try {
        const { data: { user: au } } = await (sb.authUser ? sb.authUser() : sb.supabase.auth.getUser());
        const rows = await sb.getPostMessages(post.id);
        setThreads(th => ({ ...th, [id]: (rows || []).filter(r => !blockedRef.current.has(r.from_user_id)).map(r => ({ id: r.id, me: !!au && r.from_user_id === au.id, who: r.profiles?.name || "Utente", text: r.text, time: fmtTime(r.created_at) })) }));
        if (chatUnsubRef.current) chatUnsubRef.current();
        chatUnsubRef.current = await sb.subscribePostChat(post.id, async m => {
          if (au && m.from_user_id === au.id) return; if (blockedRef.current.has(m.from_user_id)) return;   /* 14.81 */ // i miei li aggiungo già all'invio
          let who = "Utente";
          try { const { data: pr } = await sb.supabase.from("profiles").select("name").eq("id", m.from_user_id).single(); who = pr?.name || who; } catch (_) {}
          setThreads(th => (th[id] || []).some(x => x.id === m.id) ? th : ({ ...th, [id]: [...(th[id] || []), { id: m.id, me: false, who, text: m.text, time: fmtTime(m.created_at) }] }));
        });
      } catch (e) { console.warn("chat:", e?.message || e); } })();
      return;
    }
    if (!threads[id]) setThreads(th => ({ ...th, [id]: [
      { id: 1, me: false, who: post.user, text: `Che spettacolo qui a ${post.city}! 🌤️`, time: post.time },
      { id: 2, me: false, who: "Giulia", text: "Confermo, anche da me cielo così!", time: post.time },
    ] }));
    setOverlay({ back, chat: { id, name: "Chat pubblica", ava: "🌐", sub: `Post di ${post.user} · ${post.city}`, public: true } });
  };
  // 14.89: con una chat pubblica aperta, ogni 12 secondi (e al rientro nell'app) i messaggi si riallineano al server: se il tempo reale ne perde uno, arriva lo stesso
  const openPostChatId = overlay?.chat?.public && typeof overlay.chat.id === "string" && overlay.chat.id.startsWith("post_") && overlay.chat.id.includes("-") ? overlay.chat.id : null;
  useEffect(() => {
    if (!openPostChatId || !sb?.isConfigured) return;
    const pid = openPostChatId.slice(5);
    const sync = async () => {
      if (document.hidden) return;
      try {
        const rows = await sb.getPostMessages(pid);
        const me = myUidRef.current;
        const fresh = (rows || []).filter(r => !blockedRef.current.has(r.from_user_id)).map(r => ({ id: r.id, me: !!me && r.from_user_id === me, who: r.profiles?.name || "Utente", text: r.text, time: fmtTime(r.created_at) }));
        setThreads(th => {
          const cur = th[openPostChatId] || [];
          const ids = new Set(fresh.map(x => x.id));
          const isTmp = x => typeof x.id === "string" && x.id.startsWith("tmp_");
          const waiting = cur.filter(isTmp);                                                   // i miei ancora in viaggio
          const older = fresh.length >= 50 ? cur.filter(x => !ids.has(x.id) && !isTmp(x)) : [];   // oltre gli ultimi 50 tengo quelli già a schermo
          const next = [...older, ...fresh, ...waiting];
          if (next.length === cur.length && next.every((x, i) => x.id === cur[i].id)) return th;
          return { ...th, [openPostChatId]: next };
        });
      } catch (_) {}
    };
    const iv = setInterval(sync, 12000);
    document.addEventListener("visibilitychange", sync);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", sync); };
  }, [openPostChatId, sb]);
  // chiusura chat → stop ascolto in tempo reale
  useEffect(() => { if (!overlay?.chat && chatUnsubRef.current) { chatUnsubRef.current(); chatUnsubRef.current = null; } }, [overlay]);
  const addContact = p => { setContacts(c => [...c, p]); setOverlay(null); };
  const createGroup = g => {
    setOverlay(null);
    if (sb?.isConfigured) {
      sb.createGroup(g.name, g.members)
        .then(() => setSocialTick(t => t + 1))
        .catch(e => failAlert("Creazione gruppo non riuscita", e));
      return;
    }
    setGroups(gs => [...gs, { id: nextId, ...g }]); setNextId(n => n + 1);
  };
  const updateGroup = (id, members) => {
    const cur = (groups.find(g => g.id === id) || {}).members || [];
    setGroups(gs => gs.map(g => g.id === id ? { ...g, members } : g));
    if (sb?.isConfigured && typeof id === "string" && id.includes("-")) {
      const add = members.filter(x => !cur.includes(x));
      const rem = cur.filter(x => !members.includes(x));
      sb.updateGroupMembers(id, add, rem).catch(e => { failAlert("Aggiornamento membri non riuscito", e); setSocialTick(t => t + 1); });
    }
  };
  const [editEventTarget, setEditEventTarget] = useState(null);
  const cloudGeocode = sb?.isConfigured && sb.geocode ? (args => sb.geocode(args)) : null;   // l'alveare cerca l'indirizzo dal server
  const saveEventEdit = async patch => {
    const e = editEventTarget; setEditEventTarget(null);
    if (!e) return;
    const moved = patch.lat != null && patch.lng != null;
    setEvents(ev => ev.map(x => x.id === e.id ? { ...x, ...patch, dist: moved && geo ? Math.round(haversine(geo, { lat: patch.lat, lng: patch.lng }) * 10) / 10 : x.dist } : x));
    const onDb = sb?.isConfigured && typeof e.id === "string" && e.id.includes("-");
    if (onDb) {
      const { startsAt, ...rest } = patch;
      sb.updateEvent(e.id, { ...rest, ...(startsAt !== undefined ? { starts_at: startsAt } : {}) })
        .then(() => setSocialTick(t => t + 1))
        .catch(err => { failAlert("Modifica non salvata", err); setSocialTick(t => t + 1); });
    }
  };
  const doDeleteEvent = () => {
    const e = editEventTarget; setEditEventTarget(null);
    if (!e) return;
    setEvents(ev => ev.filter(x => x.id !== e.id));
    if (sb?.isConfigured && typeof e.id === "string" && e.id.includes("-"))
      sb.deleteEvent(e.id).catch(err => { failAlert("Eliminazione non riuscita", err); setSocialTick(t => t + 1); });
  };
  // 15.06: prima bastava un errore passeggero (rete che si sveglia, sessione in rinnovo) per buttare fuori l'ape.
  // Ora si prova a rinnovare la sessione: si esce solo se il server risponde che non è più valida.
  const sessionLost = async err => {
    if (!/autenticat|jwt|token|session/i.test(String(err?.message || err))) return false;
    if (!sb?.isConfigured) return false;
    try {
      const { data, error } = await sb.supabase.auth.refreshSession();
      if (!error && data?.session) return false;                                   // sessione viva: era un inciampo, si riprova dopo
      const st = error?.status; const m = String(error?.message || "");
      if (!(st === 400 || st === 401 || st === 403 || /invalid refresh|refresh token not found|already used|session.*(missing|not found|expired)/i.test(m))) return false;   // rete o server occupato: non si esce
    } catch (_) { return false; }
    alert("La tua sessione non è più valida: accedi di nuovo per continuare. 🐝");
    sb.logout().catch(() => {});
    setUser(null);
    return true;
  };
  const [evView, setEvView] = useState("social");   // vista corrente della pagina Eventi: meteo | social (15.13: si apre sui social)
  const addEvent = async e => {
    setOverlay(null);
    setEvView((e.kind || "meteo") === "social" ? "social" : "meteo");   // si resta dove è nato l'evento
    let ee = { ...e };
    if (!ee.geocoded && ee.place && locName && ee.place.trim().toLowerCase() !== locName.trim().toLowerCase()) {
      const c = await geocodeCity(ee.place);                         // città diversa da qui → coordinate della città
      if (c) { ee.lat = c.lat; ee.lng = c.lng; }
    }
    if (sb?.isConfigured) {
      try { await sb.createEvent(ee); setSocialTick(t => t + 1); }
      catch (err) { if (!(await sessionLost(err))) alert("Evento non salvato: " + (err?.message || err)); }
      return;
    }
    const id = nextId; setNextId(n => n + 1);
    const dist = geo && ee.lat != null ? Math.round(haversine(geo, { lat: ee.lat, lng: ee.lng }) * 10) / 10 : 1;
    setEvents(ev => [{ id, dist, time: "adesso", ava: user.avatar, ...ee }, ...ev]);
  };

  if (!user) return <Frame><AuthScreen sb={sb} onLogin={u => setUser({ ...u, mine: true, avatar: "🌤️" })} /></Frame>;
  if (banInfo) return (
    <Frame>
      <div style={{ minHeight: "100%", background: BODY, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 28, textAlign: "center" }}>
        <div style={{ fontSize: 52, marginBottom: 14 }}>🚫</div>
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 21, color: TXT, marginBottom: 10 }}>Account sospeso</div>
        <div style={{ fontSize: 15, color: TXT, lineHeight: 1.5, marginBottom: 8 }}>{banInfo.reason || (new Date(banInfo.until).getFullYear() > 2900 ? "Il tuo account è stato sospeso dagli amministratori." : "Il tuo account è stato temporaneamente sospeso.")}</div>
        <div style={{ fontSize: 13, color: TXT2, marginBottom: 24 }}>{new Date(banInfo.until).getFullYear() > 2900 ? "Fino a nuova decisione degli amministratori" : <>Fino al {new Date(banInfo.until).toLocaleDateString(LOCALE(), { day: "2-digit", month: "long", year: "numeric" })}</>}</div>
        {/* 15.24: il ricorso previsto dai Termini (punto 8). Da qui la chat non si raggiunge, quindi si passa dall'email: il tasto la apre già intestata, gli indirizzi si possono anche copiare */}
        <div style={{ fontSize: 14, color: TXT, lineHeight: 1.5, maxWidth: 340, marginBottom: 14 }}>Pensi che sia un errore? Scrivici entro 30 giorni e spiega le tue ragioni: rispondiamo di norma entro 14 giorni.</div>
        <a href={"mailto:legal@beeweat.com?subject=" + encodeURIComponent("Ricorso di " + (user.name || "un'ape"))} style={{ padding: "12px 28px", borderRadius: 12, background: ACCENT, color: "#2A1A00", fontWeight: 700, textDecoration: "none", marginBottom: 10 }}>Fai ricorso</a>
        <div style={{ fontSize: 13, color: TXT2, lineHeight: 1.7, marginBottom: 24, userSelect: "text", WebkitUserSelect: "text" }}><div><span>Ricorso:</span> <b>legal@beeweat.com</b></div><div><span>I tuoi dati o chiudere l'account:</span> <b>privacy@beeweat.com</b></div></div>
        <button onClick={() => { if (sb?.isConfigured) sb.logout().catch(() => {}); setUser(null); setBanInfo(null); }} style={{ padding: "12px 28px", borderRadius: 12, border: `1.5px solid ${LINE}`, background: CARD, color: TXT, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Esci</button>
      </div>
    </Frame>
  );

  // overlay screens (full-screen, hide bottom nav)
  // 15.20: finestra del consenso e striscia della manutenzione (stretta, per non coprire i tasti a destra) stanno sopra ogni schermata; la finestra aspetta mentre si scatta o si crea un evento
  const WORK_DONE = { rapporto: "dati riletti", aggiorna: "app aggiornata", memoria: "memoria svuotata", notifiche: "notifiche controllate", zaino: "zaino controllato" };
  const checkupEl = !splash && <div style={{ position: "relative", zIndex: 300 }}>
    {checkup && !adminInvite && overlay !== "post" && overlay !== "addEvent" && <TechnicalCheck sb={sb} request={checkup} onClose={() => setCheckup(null)} onAllowed={() => lookRef.current?.()} />}
    {maintenance && overlay !== "post" && <div role="status" style={{ position: "fixed", left: 12, maxWidth: "calc(100% - 96px)", bottom: "calc(170px + var(--bw-sab, env(safe-area-inset-bottom, 0px)))", display: "flex", alignItems: "center", gap: 10, background: NIGHT3, border: `1.5px solid ${HONEY}`, borderRadius: 14, padding: "6px 6px 6px 14px", color: TXT, fontSize: 13, lineHeight: 1.35, fontFamily: "'Inter',sans-serif", boxShadow: "0 8px 24px rgba(0,0,0,.35)" }}>
      <span style={{ flex: 1, minWidth: 0 }}><b>{`Manutenzione autorizzata fino alle ${new Date(maintenance.until).toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" })}`}</b>{maintenance.last && <span style={{ display: "block", color: TXT2 }}>{"Fatto: " + WORK_DONE[maintenance.last]}</span>}</span>
      <button onClick={async () => { try { await sb.callServer("bw_stop_maintenance"); setMaintenance(null); lookRef.current?.(); } catch (e) { failAlert("Interruzione non riuscita", e, "Chiudi l'app: a app chiusa nessuno può fare manutenzione."); } }} style={{ minHeight: 44, padding: "0 14px", borderRadius: 11, border: `1px solid ${LINE}`, background: NIGHT2, color: TXT, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Interrompi</button>
    </div>}
  </div>;
  if (overlay === "post") return wrap(<CameraView modelCond={wx?.condition || null} pendingShot={pendingShot} onShotConsumed={() => setPendingShot(null)} onPost={onPost} onBack={() => setOverlay(null)} geoReal={geoReal} geoApprox={geoApprox} geoOff={geoOff} locName={locName} onAskGeo={acceptGeoInvite} onCityOnly={laterGeoInvite} geo={geo} onCloudCheck={sb?.isConfigured && sb.beeEye ? async (img, hints) => { try { return await sb.beeEye(img, hints); } catch (e) { console.warn("bee-eye:", e?.message || e); return null; } } : null} />);
  const tileCap = q => { const d = q.ts ? new Date(q.ts) : null; const when = d && !isNaN(d) ? `${d.toLocaleDateString(LOCALE(), { day: "2-digit", month: "2-digit" })} · ${d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" })}` : ""; return `${when}${q.city ? (when ? " · " : "") + q.city : ""}${q.caption ? " — " + q.caption : ""}`; };
  const openPhoto = (p, list) => setOverlay(o => {   // 14.50: con una lista si sfoglia dal basso verso l'alto, come il feed
    const items = Array.isArray(list) && list.length ? list.map(q => ({ id: q.id, src: q.img, video: q.video || null, caption: tileCap(q) })) : [{ id: p.id, src: p.img, video: p.video || null, caption: p.caption }];
    const index = Math.max(0, items.findIndex(q => q.id === p.id));
    return { photo: { src: p.img, caption: p.caption, items, index }, back: o };
  });
  if (overlay === "archive") return wrap(<ArchiveView posts={archive.posts} loading={archive.loading} who={archive.who} onBack={() => setOverlay(archive.back || "profile")} onStar={onStar} onChat={openChatFromPost} onOpenUser={openUser} onOpenPhoto={openPhoto} onView={onView} />);
  if (overlay === "inbox") return wrap(<InboxView people={contacts.filter(c => !c.me && !blocked.has(c.id))} rows={inboxRows} loading={inbox === null} unreadBy={dmUnreadBy} onBack={() => setOverlay("profile")} onOpen={r => openDirectChat({ id: r.id, name: r.name, ava: r.ava }, "inbox")} />);
  if (overlay === "profile") return wrap(<ProfileView onOpenInbox={sb?.isConfigured ? () => setOverlay("inbox") : undefined} dmUnread={dmUnread} km={km} setKm={setKm} user={user} posts={withAward(allPosts)} postsCount={myPostCount} onlineCount={onlineCount} geoPrecise={true} onToggleGeo={null} onArchive={sb?.isConfigured && sb.getArchivedPosts ? openArchive : undefined} onDeleteAccount={sb?.isConfigured ? () => setDelAsk(true) : undefined} onLogout={() => { if (sb?.isConfigured) sb.logout().catch(() => {}); try { localStorage.removeItem("bw_profile"); localStorage.removeItem("bw_cfg_uid"); } catch (_) {} cfgRef.current = { uid: null, app: null, ready: false }; setUser(null); setTab("feed"); setOverlay(null); }} onBack={() => setOverlay(null)} onAvatar={saveAvatar} onOpenNotif={() => setOverlay("notif")} notif={notif} onDelete={deletePost} onEdit={p => setEditTarget(p)} onOpenPhoto={openPhoto}
    onRename={async () => {
      const r = await ask({ title: "Il tuo nome", text: "È il nome che le altre api vedono sui tuoi cieli.", confirmLabel: "Salva", fields: [{ k: "name", label: "Nome su Beeweat", value: user.name, min: 2, minMsg: "Il nome è troppo corto." }] });   // 14.85
      if (!r) return;
      const name = r.name;
      const old = user.name;
      setUser(u => u ? { ...u, name } : u);
      setPosts(ps => ps.map(p => p.mine ? { ...p, user: name } : p));
      if (sb?.isConfigured && myUid) {
        try { await sb.supabase.from("profiles").update({ name }).eq("id", myUid).throwOnError(); setSocialTick(t => t + 1); }
        catch (e) {   // 15.15: il nome è unico; 23505 = già preso da un'altra ape. Si torna al nome di prima, anche sui cieli
          setUser(u => u ? { ...u, name: old } : u);
          setPosts(ps => ps.map(p => p.mine ? { ...p, user: old } : p));
          if (e?.code === "23505") alert("Questo nome è già usato da un'altra ape 🐝 — scegline uno diverso."); else failAlert("Nome non salvato", e);
        }
      }
    }}
    onRenameCity={async () => {
      const r = await ask({ title: "La tua città", confirmLabel: "Salva", fields: [{ k: "city", label: "Città", value: user.city || "", required: true, requiredMsg: "La città non può essere vuota." }] });   // 14.85
      if (!r) return;
      const city = r.city, old = user.city;
      setUser(u => u ? { ...u, city } : u);
      if (sb?.isConfigured && myUid) {
        try { await sb.supabase.from("profiles").update({ city }).eq("id", myUid).throwOnError(); setSocialTick(t => t + 1); }
        catch (e) { setUser(u => u ? { ...u, city: old } : u); failAlert("Città non salvata", e); return; }   // 15.15: torna quella di prima
      }
      try { localStorage.setItem("bw_city_manual", "1"); } catch (_) {}   // città scelta a mano: la posizione non la cambia più
    }} isAdmin={isAdmin}
    onGender={sb?.isConfigured && sb.setMyGender ? async g => {
      const old = user.gender;
      setUser(u => u ? { ...u, gender: g } : u);
      try { await sb.setMyGender(g); } catch (e) { setUser(u => u ? { ...u, gender: old } : u); failAlert("Impostazione non salvata (hai lanciato beeweat-14.67-statistiche.sql?)", e); }
    } : undefined}
    onToggleReceipts={sb?.isConfigured && sb.setReadReceipts ? async on => {
      setUser(u => u ? { ...u, readReceipts: on } : u);
      try { await sb.setReadReceipts(on); } catch (e) { setUser(u => u ? { ...u, readReceipts: !on } : u); failAlert("Impostazione non salvata", e); }
    } : undefined}
    onBroadcast={async () => {
      const r = await ask({ title: "Megafono", text: "Il messaggio arriva a TUTTE le api dell'alveare, come avviso di servizio.", confirmLabel: "Invia a tutti", danger: true, fields: [{ k: "text", label: "Messaggio", type: "textarea", rows: 4, required: true }] });   // 14.85
      if (!r) return;
      const text = r.text;
      try {
        const n = await sb.adminBroadcast(text.trim());
        alert(`📣 Messaggio consegnato a ${n} api dell'alveare ✓`);
      } catch (e) { failAlert("Invio non riuscito", e); }
    }} followingList={contacts.filter(c => followingIds.includes(c.id))} followersList={contacts.filter(c => followerIds.includes(c.id))} onFollow={toggleFollow} following={following} />);
  if (overlay?.photo) return wrap(<PhotoViewer src={overlay.photo.src} caption={overlay.photo.caption} items={overlay.photo.items} index={overlay.photo.index} onClose={() => setOverlay(overlay.back || null)} />);
  if (overlay === "alerts") return wrap(
    <div className="scr" style={{ background: BODY, minHeight: "100%", height: "100%", overflowY: "auto" }}>
      <div style={{ background: HBLUE, color: "#fff", padding: "14px 16px", paddingTop: "calc(14px + var(--bw-sat, env(safe-area-inset-top, 0px)))", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 5 }}>{/* 15.01: sotto l'orologio dell'iPhone, «‹ Avvisi» sempre visibile */}
        <button onClick={() => setOverlay(null)} aria-label="Torna indietro" title="Indietro" style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, margin: "-9px", padding: 0, flexShrink: 0 }}><NavIcon name="back" size={26} color="#fff" sw={2} /></button>
        <span style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 18, flex: 1 }}>Avvisi</span>
        {unreadCount > 0 && <button onClick={markAllRead} style={{ background: "rgba(255,255,255,.16)", border: "none", color: "#fff", fontSize: 12, fontWeight: 600, borderRadius: 14, padding: "6px 12px", cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Segna tutti letti</button>}
      </div>
      {alerts.length === 0
        ? <div style={{ padding: "40px 20px", textAlign: "center", color: TXT2, fontSize: 14 }}>Nessun avviso per ora.<br />Quando qualcuno ti scrive, lo troverai qui.</div>
        : alerts.map(a => (
          <div key={a.id} onClick={() => openAlertChat(a)} style={{ display: "flex", alignItems: "center", gap: 13, padding: "13px 16px", borderBottom: `1px solid ${LINE}`, cursor: "pointer", background: a.read ? "transparent" : HBLUE + "0C" }}>
            <div style={{ width: 44, height: 44, borderRadius: "50%", background: (a.type === "alert" || a.type === "nudge") ? "#F0B92933" : MIST, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{a.type === "alert" ? <span style={{ fontSize: 20 }}>⛈️</span> : a.type === "broadcast" ? <span style={{ fontSize: 20 }}>📣</span> : a.type === "followEvent" ? <span style={{ fontSize: 20 }}>📌</span> : (a.type === "nudge" || a.type === "followPost") ? <span style={{ fontSize: 20 }}>📸</span> : <NavIcon name="comment" size={20} color={TXT} />}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14.5, color: TXT }}>{a.type === "alert"
                ? <b style={{ color: TXT }}>Allerta BeeCast</b>
                : a.type === "nudge"
                ? <b style={{ color: TXT }}>Il cielo ti chiama</b>
                : a.type === "broadcast"
                ? <b style={{ color: TXT }}>Messaggio dall'alveare 📣</b>
                : <><b style={{ color: TXT }}>{nameOf(a.from_user_id)}</b> {a.type === "follow" ? "ha iniziato a seguirti" : a.type === "followPost" ? "ha pubblicato un nuovo cielo 📸" : a.type === "followEvent" ? "ha segnalato un evento 📌" : a.type === "postChat" ? "ha scritto nella chat di un cielo" : "ti ha scritto"}</>}</div>
              {a.text && <div data-notr="1" style={{ fontSize: 12.5, color: TXT2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 1 }}>{a.text}</div>}
              <div style={{ fontSize: 12, color: TXT2, marginTop: 2 }}>{new Date(a.created_at).toLocaleString(LOCALE(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</div>
            </div>
            {!a.read && <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#E5484D", flexShrink: 0 }} />}
            <button onClick={e => { e.stopPropagation(); removeAlert(a); }} title="Elimina avviso" style={{ background: "none", border: "none", cursor: "pointer", padding: 4, display: "flex", flexShrink: 0 }}><NavIcon name="close" size={15} color={TXT2} sw={2} /></button>
          </div>
        ))}
      {alertPop && (() => {
        const a = alertPop; const off = a.type === "alert" && (String(a.alert_key || "").startsWith("off|") || /^Allerta ufficiale/.test(a.text || ""));
        const go = () => { setAlertPop(null); setOverlay(null); setTab(off ? "beecast" : "eventi"); };
        return (
          <div role="dialog" aria-modal="true" aria-label={a.type === "broadcast" ? "Messaggio dall'alveare" : "Allerta"} onClick={() => setAlertPop(null)} style={{ position: "fixed", inset: 0, zIndex: 320, background: "rgba(5,10,30,.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 22 }}>
            <div onClick={e => e.stopPropagation()} className="fade-up" style={{ position: "relative", width: "100%", maxWidth: 420, maxHeight: "78%", display: "flex", flexDirection: "column", background: CARD, border: `1px solid ${LINE}`, borderRadius: 22, padding: "22px 20px 18px", boxShadow: "0 24px 60px rgba(0,0,0,.5)" }}>
              <button onClick={() => setAlertPop(null)} aria-label="Chiudi" title="Chiudi" style={{ position: "absolute", top: 8, right: 8, width: 44, height: 44, background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="close" size={20} color={TXT2} sw={2.2} /></button>
              <div style={{ display: "flex", alignItems: "center", gap: 12, paddingRight: 36 }}>
                <span style={{ width: 46, height: 46, borderRadius: "50%", background: "#F0B92933", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>{a.type === "broadcast" ? "📣" : "⛈️"}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 17, color: TXT }}>{a.type === "broadcast" ? "Messaggio dall'alveare" : off ? "Allerta ufficiale" : "Allerta BeeCast"}</div>
                  <div style={{ fontSize: 12, color: TXT2, marginTop: 2 }}>{new Date(a.created_at).toLocaleString(LOCALE(), { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })}</div>
                </div>
              </div>
              <div data-notr="1" className="scr" style={{ marginTop: 16, fontSize: 15.5, lineHeight: 1.55, color: TXT, overflowY: "auto", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{off ? String(a.text || "").replace(/^Allerta ufficiale:\s*/, "") : (a.text || (a.type === "broadcast" ? "C'è una novità dall'alveare." : "Maltempo vicino a te."))}</div>
              <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                {a.type === "alert" && <button onClick={go} style={{ flex: 1, minHeight: 46, borderRadius: 14, border: `1px solid ${LINE}`, background: NIGHT3, color: TXT, fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>{off ? "Apri BeeCast" : "Apri Eventi"}</button>}
                <button onClick={() => setAlertPop(null)} style={{ flex: 1, minHeight: 46, borderRadius: 14, border: "none", background: HONEY, color: INK, fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Ho letto</button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
  if (overlay === "notif") return wrap(<NotifSettingsView settings={notif} onChange={saveNotif} onClose={() => setOverlay("profile")} pushState={pushState} pushErr={pushErr} pushInfo={pushInfo} onEnablePush={enablePush} onGeoGranted={c => { setGeo(c); setGeoReal(true); }}
    onHelp={() => setOverlay("help")} onIntro={() => setOverlay("intro")} onLegal={k => setLegalDoc(k)}
    onSupport={() => { setAdmins(null); setOverlay("support"); if (sb?.isConfigured && sb.getAdmins) sb.getAdmins().then(setAdmins).catch(() => setAdmins([])); else setAdmins([]); }} />);
  if (overlay === "help") return wrap(<HelpView onClose={() => setOverlay("notif")} />);
  if (overlay === "intro") return wrap(<IntroView onClose={() => setOverlay("notif")} />);
  if (overlay === "support") return wrap(<SupportView admins={admins} onClose={() => setOverlay("notif")} canCheck={checkupReady} onPick={async (a, withCheck) => {
    const openChat = () => openDirectChat({ id: a.id, name: a.name, ava: a.avatar_url || null, city: a.city || "" });
    if (withCheck) setCheckup({ id: null, by: a.name, admin: a, openChat, report: await technicalReport(countWaiting) }); else openChat();   // 15.20
  }} />);
  if (overlay?.user) return wrap(<UserProfileView profile={overlay.user} posts={withAward(allPosts)} events={events} isAdmin={isAdmin} onBan={banUser} isBlocked={!!overlay.user.uid && blocked.has(overlay.user.uid)} onBlock={toggleBlock} onOpenEvent={e => setOverlay({ eventMap: e, back: { user: overlay.user, back: overlay.back } })} isFollowing={isFol(following, overlay.user)} onFollow={toggleFollow} onBack={() => setOverlay(overlay.back || null)} onChat={u => { if (u.uid) { openDirectChat({ id: u.uid, name: u.name, ava: u.ava }); setOverlay(o => ({ ...o, back: { user: overlay.user, back: overlay.back } })); } else setOverlay({ chat: { id: "u_" + u.name, name: u.name, ava: u.ava }, back: { user: overlay.user, back: overlay.back } }); }} onPostChat={p => openChatFromPost(p, { user: overlay.user, back: overlay.back })} onEdit={p => setEditTarget(p)}
    onOpenPhoto={openPhoto} onStar={onStar} onView={onView} onAllSkies={sb?.isConfigured && overlay.user.uid ? () => openArchive(overlay.user.uid, { user: overlay.user, back: overlay.back }, overlay.user.name) : undefined}
    onAdminEdit={async u => {
      if (!u.uid) { alert("Identificativo utente mancante."); return; }
      const r = await ask({ title: `Correggi ${u.name}`, confirmLabel: "Salva", fields: [{ k: "name", label: "Nome dell'ape", value: u.name, min: 2 }, { k: "city", label: "Città", value: u.city || "" }] });   // 14.85
      if (!r) return;
      const name = r.name, city = r.city;
      try {
        await sb.adminUpdateProfile(u.uid, { name: name.trim() || u.name, city: city.trim() });
        alert("Profilo aggiornato ✓"); setSocialTick(t => t + 1);
        setOverlay(o => o?.user ? { ...o, user: { ...o.user, name: name.trim() || u.name, city: city.trim() } } : o);
      } catch (e) { failAlert("Aggiornamento non riuscito", e); }
    }} onDeleteUser={async u => {
      if (!u.uid) { alert("Identificativo utente mancante."); return; }
      if (!window.confirm(`ELIMINARE TOTALMENTE l'utente "${u.name}"?\nSpariranno account, post, messaggi, gruppi e notifiche. Irreversibile.`)) return;
      if (!window.confirm("Seconda conferma: procedere davvero con l'eliminazione definitiva?")) return;
      try { await sb.adminDeleteUser(u.uid); alert(`Utente "${u.name}" eliminato.`); setOverlay(null); setSocialTick(t => t + 1); loadFeed(); }
      catch (e) { failAlert("Eliminazione non riuscita", e); }
    }} />);
  if (overlay?.chat) { const grp = overlay.groupId ? groups.find(g => g.id === overlay.groupId) : null; return wrap(<ChatView contact={overlay.chat} onDeleteMsg={typeof overlay.chat.id === "string" && overlay.chat.id.includes("-") && !overlay.chat.public && !overlay.chat.id.startsWith("g_") ? (mm => deleteDirectMsg(overlay.chat.id, mm)) : undefined} onClearChat={typeof overlay.chat.id === "string" && overlay.chat.id.includes("-") && !overlay.chat.public && !overlay.chat.id.startsWith("g_") ? (() => clearDirect(overlay.chat.id)) : undefined} msgs={threads[overlay.chat.id] || []} onSend={t => sendMsg(overlay.chat.id, t)} onBack={() => setOverlay(overlay.back || null)} group={grp} contacts={contacts} onUpdateGroup={updateGroup} />); }
  if (overlay?.eventMap) return wrap(<EventMapView event={overlay.eventMap} onOpenPhoto={openPhoto} onBack={() => setOverlay(overlay.back || null)} />);
  if (overlay?.placeEvents) return wrap(<PlaceEventsView place={overlay.placeEvents} events={events} onBack={() => setOverlay(overlay.back || null)} onOpen={e => setOverlay({ eventMap: e, back: { placeEvents: overlay.placeEvents, back: overlay.back } })} />);
  if (overlay?.place) return wrap(<PlaceView place={overlay.place} people={contacts.filter(c => !c.me)} isAdmin={isAdmin} onEdit={p => setEditTarget(p)} onOpenPhoto={openPhoto} onView={onView} events={events} posts={allPosts} onBack={() => setOverlay(null)} onChat={pl => openPlaceChat(pl, { place: overlay.place })} onPostChat={p => openChatFromPost(p, { place: overlay.place })} onEvents={p => setOverlay({ placeEvents: p, back: { place: overlay.place } })} onOpenUser={u => setOverlay({ user: { name: u.name || u.user || "Utente", ava: u.ava, city: overlay.place.name, uid: u.uid || u.id }, back: { place: overlay.place } })} onStar={onStar} following={following} onFollow={toggleFollow} onReport={p => setReportTarget(p)} reported={reported} />);
  if (overlay === "search") {
    const places = [...new Set([...posts.map(p => p.city), ...events.map(e => e.place)])].filter(Boolean).sort();
    return wrap(<SearchView nearPlaces={realPlaces} people={contacts.filter(c => !c.me)} events={events} places={places} km={km} setKm={setKm} contactDist={contactDist} tab={tab} onTab={t => { setOverlay(null); setTab(t); }}
      onRemotePlaces={async qq => {
        const rows = await sb.searchCities(qq);
        return rows.map(r => ({
          id: "plr_" + r.city.trim().toLowerCase(),
          name: titleCase(r.city),
          dist: geo && r.lat != null ? Math.round(haversine(geo, { lat: r.lat, lng: r.lng })) : 0,
          photos: r.count, users: [], events: 0,
        }));
      }}
      onClose={() => setOverlay(null)}
      onPerson={p => setOverlay({ user: { name: p.name, ava: p.ava, city: p.city, uid: p.uid || p.id }, back: "search" })}
      onEvent={e => setOverlay({ eventMap: e })}
      onPlace={() => { setTab("vicini"); setOverlay(null); }}
      onOpenNearPlace={p => setOverlay({ place: p })}
    />);
  }

  const showWeather = false;   // 14.39: nel Feed il meteo vive sulle card e nel menu del Raggio
  const showRadar = false;     // 14.39: la barra del Raggio in basso lascia il posto al menu
  const feedTitle = (   // 14.39: Seguiti | Vicini | Mondo
    <span role="tablist" style={{ display: "inline-flex", alignItems: "center", gap: 16, fontSize: 15, fontWeight: 600 }}>
      {[["seguiti", "Seguiti", feedFollowed && !feedWorld], ["vicini", "Vicini", !feedFollowed && !feedWorld], ["mondo", "Mondo", feedWorld]].map(([id, label, on]) => (
        <button key={id} role="tab" aria-selected={on} onClick={() => { if (id === "mondo") { setFeedWorld(true); setFeedFollowed(false); } else { setFeedWorld(false); setFeedFollowed(id === "seguiti"); } }} style={{ position: "relative", background: "none", border: "none", padding: "6px 2px", minHeight: 44, cursor: "pointer", fontFamily: "'Inter',sans-serif", fontSize: 15, fontWeight: on ? 700 : 600, color: on ? "#fff" : "rgba(255,255,255,.6)" }}>
          {label}{on && <span style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", bottom: -2, width: 22, height: 3, borderRadius: 2, background: HONEY }} />}
          {id === "mondo" && !feedWorld && worldCount > 0 && <span style={{ position: "absolute", right: -8, top: 4, width: 6, height: 6, borderRadius: "50%", background: "#FF5A5F" }} />}
        </button>
      ))}
    </span>
  );
  const titles = { vicini: "Radar", beecast: "BeeCast", feed: feedTitle, eventi: "Eventi", contatti: "BeeWorld" };
  const action = tab === "contatti"
    ? <div style={{ display: "flex", alignItems: "center", gap: 0, marginRight: -6 }}>
        <button onClick={() => setOverlay("createGroup")} aria-label="Crea un gruppo" title="Nuovo gruppo" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44 }}><NavIcon name="groups" size={23} color="#fff" sw={2} /></button>
        <button onClick={() => setOverlay("addContact")} aria-label="Aggiungi un contatto" title="Aggiungi contatto" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44 }}><NavIcon name="plus" size={24} color="#fff" sw={2.2} /></button>
      </div>
    : tab === "eventi"
      ? <button onClick={() => setOverlay("addEvent")} aria-label="Crea un nuovo evento" style={{ height: 44, padding: "0 14px 0 10px", borderRadius: 22, background: ACCENT, border: "none", cursor: "pointer", color: INK, display: "flex", alignItems: "center", gap: 4, fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 13 }}><NavIcon name="plus" size={18} color={TXT} sw={2.6} />Nuovo</button>
      : null;   // 14.0: il nuovo cielo si scatta dal bottone miele della barra inferiore
  const rightBtn = (
    <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
      <button onClick={() => setOverlay("alerts")} aria-label={unreadCount > 0 ? `Apri gli avvisi (${unreadCount} da leggere)` : "Apri gli avvisi"} title="Avvisi" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 46, height: 46, position: "relative", overflow: "visible" }}>{/* 14.18: tocco 44 px */}
        <NavIcon name="bell" size={22} color="#fff" sw={2} />
        {unreadCount > 0 && <span style={{ position: "absolute", top: -3, right: -2, minWidth: 17, height: 17, borderRadius: 9, background: "#E5484D", color: "#fff", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px", border: "2px solid " + HBLUE, boxSizing: "content-box", lineHeight: 1, zIndex: 3 }}>{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>
      <button onClick={() => setOverlay("search")} aria-label="Cerca api, luoghi e città" title="Cerca" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", width: 46, height: 46 }}><NavIcon name="search" size={22} color="#fff" sw={2} /></button>
      {action}
    </div>
  );

  function wrap(content) {
    return <Frame>{content}
      {checkupEl}
      {reportTarget && <ReportModal post={reportTarget} canBlock={!!reportTarget.uid && !reportTarget.mine} onSubmit={reportPost} onClose={() => setReportTarget(null)} />}
      {sheetEl}
      {legalDoc === "privacy" && <LegalDoc title="Informativa sulla Privacy" intro="Come Beeweat tratta i tuoi dati personali." sections={privacyFor()} onClose={() => setLegalDoc(null)} />}{/* 14.81: leggibili anche dopo l'accesso */}
      {legalDoc === "terms" && <LegalDoc title="Termini di Servizio" intro="Le regole che valgono per tutte le api dell'alveare." sections={termsFor()} onClose={() => setLegalDoc(null)} />}
      {delAsk && user && <DeleteAccountSheet user={user} onConfirm={deleteMyAccount} onClose={() => setDelAsk(false)} />}
      {adminInvite && !splash && <PermissionInvite sheet emoji="👑" title="Vuoi diventare amministratore?"
        lines={[["1", `${adminInvite.from_name} ti propone di entrare tra gli amministratori dell'alveare.`],
                ["2", "Potrai gestire api, cieli, segnalazioni e assistenza dall'Area riservata."],
                ["3", "Si diventa amministratori solo con il consenso di entrambi: decidi tu."]]}
        cta="Accetto" onAccept={() => answerInvite(true)} onLater={() => answerInvite(false)} laterLabel="No, grazie" />}
      {splash && <div style={{ position: "absolute", inset: 0, zIndex: 200, background: "linear-gradient(180deg,#0B1430,#141F45)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
        <div style={{ animation: "float 3.5s ease-in-out infinite" }}><BeeweatLogo size={130} /></div>
        <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 36, letterSpacing: ".04em", color: HONEY2 }}>BEEWEAT</div>
        <div style={{ fontSize: 14, color: TXT2, fontWeight: 500 }}>Mille occhi, un solo cielo.</div>
        <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
          {userCount != null && <span style={{ background: CARD, border: `1.5px solid ${LINE}`, borderRadius: 20, padding: "7px 14px", fontSize: 14, fontWeight: 700, color: TXT, display: "flex", alignItems: "center", gap: 6 }}><NavIcon name="bee" size={16} color={HONEY2} sw={1.8} />{userCount} api nell'alveare</span>}
          {isAdmin && onlineCount != null && <span style={{ background: CARD, border: `1.5px solid ${LINE}`, borderRadius: 20, padding: "7px 14px", fontSize: 14, fontWeight: 700, color: "#2C7A57" }}>● {onlineCount} online</span>}
        </div>
        <div style={{ fontSize: 12, color: TXT2, marginTop: 10 }}>v{APP_VERSION}</div>
      </div>}
      {/* 13.7: nessun invito alla posizione all'avvio — si chiede al primo cielo, dalla fotocamera */}
      {editTarget && <EditPostModal post={editTarget} onSave={saveEdit} onClose={() => setEditTarget(null)} onDelete={() => { const p = editTarget; setEditTarget(null); doDeletePost(p); }} onAward={isAdmin && sb?.isConfigured && typeof editTarget.id === "string" && editTarget.id.includes("-") ? async msg => { try { await sb.createAward(editTarget.id, msg); setEditTarget(null); alert("🏅 Foto premiata! Tutte le api vedranno l'annuncio alla prossima apertura dell'app."); } catch (e) { failAlert("Premio non riuscito", e); } } : undefined} />}
      {editEventTarget && <EditEventModal ev={editEventTarget} onSave={saveEventEdit} onDelete={doDeleteEvent} onClose={() => setEditEventTarget(null)} geo={geo} onGeocode={cloudGeocode} />}
    </Frame>;
  }

  return (
    <Frame>
      <Header overlay={tab === "feed"} title={titles[tab]} left={<span style={{ position: "relative", display: "flex" }}><button onClick={() => setOverlay("profile")} aria-label={dmUnread > 0 ? `Apri il tuo profilo (${dmUnread} messaggi privati da leggere)` : "Apri il tuo profilo"} title="Profilo" style={{ padding: 0, width: 44, height: 44, borderRadius: "50%", background: MIST, border: `1.5px solid ${LINE}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}><UserAvatar src={user.avatar} size={41} ring={false} /></button>{dmUnread > 0 && <span aria-hidden="true" style={{ position: "absolute", top: -1, right: -1, width: 14, height: 14, borderRadius: "50%", background: "#E5484D", border: `2px solid ${NIGHT}`, pointerEvents: "none" }} />}</span>} right={rightBtn} />
      {notifToast && (
        <div onClick={() => { const k = notifToast; setNotifToast(null); routeNotifTap(k.kind, k.from); }} style={{ position: "fixed", top: "calc(12px + var(--bw-sat, env(safe-area-inset-top, 0px)))", left: 12, right: 12, margin: "0 auto", zIndex: 400, background: "#1E2B3D", color: "#fff", borderRadius: 14, padding: "10px 16px", boxShadow: "0 8px 26px rgba(0,0,0,.38)", display: "flex", gap: 10, alignItems: "center", maxWidth: 380, width: "fit-content", cursor: "pointer" }} className="fade-up">
          <span style={{ fontSize: 18, flexShrink: 0, display: "flex" }}>{notifToast.kind === "thanks" ? <span style={{ width: 24, height: 24, borderRadius: "50%", background: HONEY, display: "flex", alignItems: "center", justifyContent: "center" }}><NavIcon name="check" size={14} color={INK} sw={3} /></span> : notifToast.kind === "alert" ? "⛈️" : notifToast.kind === "official" ? "⚠️" : notifToast.kind === "broadcast" ? "📣" : notifToast.kind === "followPost" ? "📸" : notifToast.kind === "follow" ? "🐝" : "💬"}</span>
          <span style={{ fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: (notifToast.kind === "official" || notifToast.kind === "alert") ? "normal" : "nowrap", lineHeight: 1.3 }}>{notifToast.text}</span>
        </div>
      )}
      {showWeather && <WeatherPanel commentCount={totalComments} wx={wx} onOpenChat={() => openPlaceChat({ name: locName || user.city || "Beeweat" }, null)} />}

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
        {tab === "feed" && <FeedScreen onRetry={() => flushRef.current && flushRef.current()} homeKey={feedHome} modelCond={wx?.condition} posts={withRank(feedShown)} km={km} worldOn={feedWorld} worldCount={worldCount} focusId={focusPostId} onToggleWorld={() => { setFeedWorld(v => !v); setFeedFollowed(false); }} onStar={onStar} onChat={openChatFromPost} onOpenUser={openUser} following={following} onFollow={toggleFollow} onReport={p => setReportTarget(p)} reported={reported} onView={onView} onOpenPhoto={openPhoto} isAdmin={isAdmin} onDelete={deletePost} onEdit={p => setEditTarget(p)} loading={!feedReady && posts.length === 0} onWiden={v => setKm(v)} onShoot={openCamera} rain6={wx?.rain6} onOpenCast={() => setTab("beecast")} onOpenPost={goToPost} setKm={setKm} onOpenRadar={() => setTab("vicini")} followedOn={feedFollowed} onToggleFollowed={() => { setFeedFollowed(v => !v); setFeedWorld(false); }} onlineCount={onlineCount} placeName={locName || user.city || "Beeweat"} placeExact={!!locName} onOpenPlaceChat={() => openPlaceChat({ name: locName || user.city || "Beeweat" }, null)} wx={wx} />}
        {tab === "vicini" && <ViciniScreen geo={geo} wx={wx} onOpenCast={() => setTab("beecast")} posts={posts} events={events} km={km} setKm={setKm} onOpenPost={goToPost} onChat={openChatFromPost} onEvent={e => setOverlay({ eventMap: e })} onOpenUser={openUser} following={following} onFollow={toggleFollow} />}
        {tab === "beecast" && <BeeCastScreen co2={co2} solano={solano} official={official} wxDays={wx?.days} km={km} wxHours={wx?.hours} wxSea={wx?.sea} wxSky={wx && { sunrise: wx.sunrise, sunset: wx.sunset, moon: wx.moon }} sense={senseCard} alertArmed={!!(notif?.enabled && notif?.allerte)} onArmAlert={() => { saveNotif({ ...notif, enabled: true, allerte: true }); enablePush(); }} onDisarmAlert={() => saveNotif({ ...notif, allerte: false })} />}
        {tab === "eventi" && <EventiScreen events={events} km={km} setKm={setKm} onOpenRadar={() => setTab("vicini")} focusId={focusEventId} onOpenPhoto={openPhoto} me={geo} view={evView} onView={setEvView} onOpen={e => setOverlay({ eventMap: e })} userName={user.name} myUid={myUid} isAdmin={isAdmin} onEditEnds={e => setEditEventTarget(e)} />}
        {tab === "contatti" && <ContattiScreen setKm={setKm} onOpenRadar={() => setTab("vicini")} onlineCount={onlineCount} onOpenSelf={() => setOverlay("profile")} onOpenUser={c => setOverlay({ user: { name: c.name, ava: c.ava, city: c.city, uid: c.id } })} nearPlaces={realPlaces} contacts={contacts} groups={groups} km={km} onChat={openDirectChat} onOpenGroup={openGroupChat} onOpenPlace={p => setOverlay({ place: p })} onOpenPlaceEvents={p => setOverlay({ placeEvents: p })} people={contacts.filter(c => !c.me)} favs={favs} toggleFav={toggleFav} contactDist={contactDist} isAdminG={isAdmin} following={following} onFollowUser={toggleFollow} placeFavs={placeFavs} onTogglePlaceFav={togglePlaceFav}
          onEditGroup={async g => {
            const r = await ask({ title: "Il gruppo", text: "Lascia il nome vuoto per eliminare il gruppo per tutti i membri.", confirmLabel: "Salva", fields: [{ k: "name", label: "Nome del gruppo", value: g.name }] });   // 14.85
            if (!r) return;
            const name = r.name;
            if (name.trim() === "") {
              if (!window.confirm(`Eliminare il gruppo "${g.name}" per tutti i membri?`)) return;
              try { await sb.deleteGroup(g.id); setSocialTick(t => t + 1); } catch (e) { failAlert("Eliminazione non riuscita", e); }
              return;
            }
            try { await sb.updateGroup(g.id, { name: name.trim() }); setSocialTick(t => t + 1); } catch (e) { failAlert("Modifica non riuscita", e); }
          }} worldOn={contactsWorld} onToggleWorld={() => setContactsWorld(v => !v)} worldPlaces={worldPlaces} />}
      </div>

      {showRadar && <RadarBar km={km} setKm={setKm} />}
      <BottomNav overlay={tab === "feed"} tab={tab} setTab={setTab} onPlus={openCamera} />

      {overlay === "addContact" && <AddContactModal people={[]} contacts={contacts} onAdd={addContact} onClose={() => setOverlay(null)} />}
      {overlay === "createGroup" && <CreateGroupModal contacts={contacts} onCreate={createGroup} onClose={() => setOverlay(null)} />}
      {reportTarget && <ReportModal post={reportTarget} canBlock={!!reportTarget.uid && !reportTarget.mine} onSubmit={reportPost} onClose={() => setReportTarget(null)} />}
      {checkupEl}
      {sheetEl}
      {legalDoc === "privacy" && <LegalDoc title="Informativa sulla Privacy" intro="Come Beeweat tratta i tuoi dati personali." sections={privacyFor()} onClose={() => setLegalDoc(null)} />}{/* 14.81: leggibili anche dopo l'accesso */}
      {legalDoc === "terms" && <LegalDoc title="Termini di Servizio" intro="Le regole che valgono per tutte le api dell'alveare." sections={termsFor()} onClose={() => setLegalDoc(null)} />}
      {overlay === "addEvent" && <AddEventModal user={user} geo={geo} locName={locName} initialKind={evView} onAdd={addEvent} onClose={() => setOverlay(null)} onGeocode={cloudGeocode} />}
      {editEventTarget && <EditEventModal ev={editEventTarget} onSave={saveEventEdit} onDelete={doDeleteEvent} onClose={() => setEditEventTarget(null)} geo={geo} onGeocode={cloudGeocode} />}
      {editTarget && <EditPostModal post={editTarget} onSave={saveEdit} onClose={() => setEditTarget(null)} onDelete={() => { const p = editTarget; setEditTarget(null); doDeletePost(p); }} onAward={isAdmin && sb?.isConfigured && typeof editTarget.id === "string" && editTarget.id.includes("-") ? async msg => { try { await sb.createAward(editTarget.id, msg); setEditTarget(null); alert("🏅 Foto premiata! Tutte le api vedranno l'annuncio alla prossima apertura dell'app."); } catch (e) { failAlert("Premio non riuscito", e); } } : undefined} />}
    </Frame>
  );
}


// ── Postino delle versioni: avvisa quando c'è una Beeweat più fresca ──────────
function UpdateBanner() {
  const [nv, setNv] = useState(null);
  useEffect(() => {
    let stop = false;
    const check = async () => {
      try {
        const r = await fetch("/version.json?t=" + Date.now(), { cache: "no-store" });
        const j = await r.json();
        // 14.32: avviso solo se il server è PIÙ NUOVO (14.10 > 14.9, non confronto di testo)
        const newer = (a, b) => { const A = String(a).split(".").map(Number), B = String(b).split(".").map(Number); for (let i = 0; i < Math.max(A.length, B.length); i++) { const x = A[i] || 0, y = B[i] || 0; if (x !== y) return x > y; } return false; };
        if (!stop && j?.v && newer(j.v, APP_VERSION)) setNv(j.v); else if (!stop) setNv(null);
      } catch (_) {}
    };
    check();
    const iv = setInterval(check, 5 * 60 * 1000);
    const onVis = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { stop = true; clearInterval(iv); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  if (!nv) return null;
  // 14.31: se ho già provato ad aggiornare a QUESTA versione da poco e sono ancora qui, la cache non ha mollato
  let tried = null; try { tried = JSON.parse(localStorage.getItem("bw_upd_try") || "null"); } catch (_) {}
  const stuck = tried && tried.v === nv && Date.now() - tried.t < 15 * 60000;
  const hardReload = async () => {
    try { localStorage.setItem("bw_upd_try", JSON.stringify({ v: nv, t: Date.now() })); } catch (_) {}
    await freshReload();
  };
  return (
    <div onClick={hardReload} role="button" aria-label={stuck ? "Aggiornamento non riuscito: chiudi e riapri l'app" : `Aggiorna a Beeweat ${nv}`}
      style={{ position: "fixed", top: "calc(10px + var(--bw-sat, env(safe-area-inset-top, 0px)))", left: 12, right: 12, zIndex: 600, background: "linear-gradient(135deg,#F0B929,#E0A315)", color: "#3A2B05", borderRadius: 14, padding: "12px 16px", fontSize: 13.5, fontWeight: 600, fontFamily: "'Inter',sans-serif", boxShadow: "0 8px 26px rgba(224,163,21,.45)", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
      <span style={{ fontSize: 18 }}>🐝</span>
      <span style={{ flex: 1 }}>{stuck ? <>Beeweat v{nv} non è ancora arrivata: <b>chiudi del tutto l'app e riaprila</b> (oppure tocca di nuovo)</> : <>È pronta <b>Beeweat v{nv}</b> — tocca qui per aggiornare</>}</span>
      <span style={{ fontSize: 16 }}>🔄</span>
    </div>
  );
}

// ── Paracadute globale: qualsiasi errore diventa una schermata leggibile ──────
class BeeBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(e) { return { err: e }; }
  componentDidCatch(e) { reportProblem("blocco", String(e?.message || e).slice(0, 150), e?.stack || e); }   // 15.16: la schermata d'errore si segnala da sola
  render() {
    if (this.state.err) return (
      <div style={{ minHeight: "100vh", background: NIGHT3, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "'Inter',sans-serif" }}>
        <div style={{ background: CARD, borderRadius: 18, padding: 24, maxWidth: 420, width: "100%", boxShadow: "0 10px 34px rgba(27,78,150,.18)", textAlign: "center" }}>
          <div style={{ fontSize: 40 }}>🐝</div>
          <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 19, color: "#22467A", margin: "8px 0 6px" }}>Ops, l'alveare è inciampato</div>
          <div style={{ fontSize: 13, color: "#5B7397", marginBottom: 12 }}>Fai uno screenshot di questo messaggio e mandalo agli sviluppatori:</div>
          <pre style={{ textAlign: "left", background: NIGHT3, borderRadius: 10, padding: 10, fontSize: 12, color: "#C43C41", whiteSpace: "pre-wrap", wordBreak: "break-word", maxHeight: 140, overflowY: "auto" }}>{String(this.state.err?.message || this.state.err)}</pre>
          <button onClick={() => window.location.reload()} style={{ marginTop: 12, padding: "12px 22px", borderRadius: 12, border: "none", background: "linear-gradient(135deg,#2457D6,#1B3F9E)", color: "#fff", fontWeight: 600, cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Ricarica Beeweat</button>
        </div>
      </div>
    );
    return this.props.children;
  }
}
export default function App() { return <BeeBoundary><UpdateBanner /><AppInner /></BeeBoundary>; }
