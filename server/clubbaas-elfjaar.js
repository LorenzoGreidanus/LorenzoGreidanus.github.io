/* Clubbaas (update 2.4): het Elftal van het jaar. Elke club stemt in juni op elf spelers uit alle divisies. Tijden: C.ELFJAAR en C.elfT in clubbaas-data.js,
   wijzigingen uit beheer in lg.inst.updates.elfjaar ({ uit: ms } of { open: ms, ... }), dus ze reizen mee met het updateschema.

   Zo loopt het, allemaal vanzelf met de wekker van de liga (elfStap):
     peil    de selecties van dat moment worden vastgelegd, daarna worden alle competitiewedstrijden geteld (een klein stuk per wekker) en de kandidaten gekozen
     open    elke club met genoeg wedstrijden kan stemmen, tot dicht
     dicht   tellen, de uitslag vastleggen en alle stemmen wissen
     les     de show op het digibord, met de sleutel uit beheer (kan zodra er geteld is)
     thuis   de uitslag gaat voor iedereen open, ook als de docent niets doet

   In de opslag van de liga:
     lg.ej          { id, kand, leeg, geteld, gewist, gemeld, schoon }: alleen tijdstippen (v telt wijzigingen, voor het kenmerk). Ligt het stil, door de uitknop of
                    omdat update 2.4 uit staat: stil (sinds wanneer), duur (zo lang was de stembus echt open), geopend en onthuld (1), aan (sinds wanneer weer)
     ejcur          hoe ver de telling is; ejt:<club> de telling per club. Allebei weg zodra de kandidaten er zijn
     ej:<id>        de kandidaten, de reserves en per club het aantal wedstrijden en de beste speler
     ejs:<id>:<club> de stemmen van een club: { k: { vraag: nummer } }. Weg na het tellen
     eju:<id>       de uitslag: wie er wint, zonder aantallen
     ejk            de sleutel voor de show

   GEHEIM: tot thuis staat er in geen enkel antwoord een clubnaam bij een kandidaat, een clubnummer, een aantal stemmen, een tussenstand of een winnaar,
   behalve met de sleutel uit beheer. Een clubnummer is het account van een leerling en gaat ook daarna nooit naar buiten.

   Tellen gaat altijd op club plus speler: in een bewaarde wedstrijd staat alleen een naam, en een naam kan bij twee clubs horen. */
import C from "../leermiddelen/clubbaas-data.js";
import { wieStond } from "./clubbaas-erelijst.js";
export const EJ_V = 1, STUK = 20, RESERVE = 8, STEMDUUR = 24 * 3600000;
/* elf vragen in de volgorde van de 4-3-3; de centrale verdediger staat er twee keer in */
export const VRAGEN = [["K", "K"], ["LA", "LA"], ["CV", "CV"], ["CV2", "CV"], ["RA", "RA"], ["VM", "VM"], ["CM", "CM"], ["AM", "AM"], ["LB", "LB"], ["SP", "SP"], ["RB", "RB"]];
export const MINSTEM = 10, MINWED = 30, LAAGSTE = 15, KAND = 4, EIGENWED = 5;   /* zoveel competitiewedstrijden: om te mogen stemmen, voor een kandidaat, en waar die grens hoogstens naartoe zakt */
const LIN = { KEE: "K", VER: "CV", MID: "CM", AAN: "SP" }, DAG = 864e5, UUR = 3600000, WATTEN = ["peil", "open", "dicht", "les", "thuis"];
const dagNr = t => Math.floor(t / DAG), rond = x => Math.round(x * 10) / 10;

/* ---------- de telling (geen opslag) ---------- */
/* RIJ per naam, seizoen en linie: 0 wedstrijden, 1 som van de cijfers maal tien, 2 aantal cijfers, 3 goals, 4 assists, 5 de nul gehouden, 6 eerste en 7 laatste dag (sinds 1970) */
/* rec = { w: { seizoen: wedstrijden }, d: { seizoen: divisie }, r: { naam: { "seizoen|linie": RIJ } } }; gem = { "divisie|seizoen|linie": [som maal tien, aantal] } */
export function telKant(rec, gem, kant, wie, div, sz, nul){
  rec.w[sz] = (rec.w[sz] || 0) + 1; rec.d[sz] = div;
  const d = dagNr(kant.t);
  Object.keys(kant.rij).forEach(naam => {
    const x = kant.rij[naam], lin = (wie[naam] || ["MID"])[0], p = Object.prototype.hasOwnProperty.call(rec.r, naam) ? rec.r[naam] : (rec.r[naam] = {}), s = p[sz + "|" + lin] = p[sz + "|" + lin] || [0, 0, 0, 0, 0, 0, d, d];
    s[0]++; s[3] += x[1] || 0; s[4] += x[2] || 0; if (nul) s[5]++; s[6] = Math.min(s[6], d); s[7] = Math.max(s[7], d);
    if (x[0] > 0){ const c = Math.round(x[0] * 10), g = gem[div + "|" + sz + "|" + lin] = gem[div + "|" + sz + "|" + lin] || [0, 0]; s[1] += c; s[2]++; g[0] += c; g[1]++; }
  });
}
/* telt een rij van een eerdere club mee? cl: de clubs op de spelerskaart, [{ id, t: vanaf }] op volgorde. De rij moet helemaal binnen de tijd vallen dat hij daar speelde */
export function binnen(cl, id, rij){
  let van = Infinity, tot = -Infinity; cl.forEach((x, i) => { if (x.id !== id) return; van = Math.min(van, x.t || 0); tot = Math.max(tot, cl[i + 1] ? cl[i + 1].t || 0 : Infinity); });
  return rij[6] >= dagNr(van) && rij[7] <= (tot === Infinity ? Infinity : dagNr(tot));
}
/* de spelers met hun maat. recs: { club: rec met sel: [{ id, naam, rol, eig }], div }, gem, cl: { "club|naam": clubs op de kaart } (alleen wie eerder elders speelde) */
export function spelersUit(recs, gem, cl){
  const uit = [], bij = {}; Object.keys(recs).forEach(id => recs[id].sel.forEach(s => { bij[s.naam] = (bij[s.naam] || 0) + 1; }));
  Object.keys(recs).forEach(id => {
    const rec = recs[id], cw = Object.values(rec.w).reduce((a, x) => a + x, 0), gehad = new Set();
    rec.sel.forEach(s => {
      if (gehad.has(s.naam)) return; gehad.add(s.naam);   /* twee spelers met dezelfde naam bij een club: niet uit elkaar te houden, telt als een */
      const u = { sp: s.id, naam: s.naam, id, eig: s.eig || undefined, div: rec.div, cw, w: 0, g: 0, a: 0, nul: 0, plus: 0, c: 0 }, lin = {}; let som = 0, n = 0, ver = 0;
      const tel = (r, r0) => Object.keys(r0).forEach(k => { const x = r0[k], [sz, l] = k.split("|"); if (r !== rec && !binnen(cl[id + "|" + s.naam], r.id, x)) return;
        const g = gem[r.d[sz] + "|" + sz + "|" + l]; u.w += x[0]; u.g += x[3]; u.a += x[4]; u.nul += x[5]; lin[l] = (lin[l] || 0) + x[0]; som += x[1]; n += x[2]; if (g && g[1]) ver += x[1] - x[2] * g[0] / g[1]; });
      if (Object.prototype.hasOwnProperty.call(rec.r, s.naam)) tel(rec, rec.r[s.naam]);
      /* eerdere clubs alleen als de naam nu bij een club hoort en die club op zijn eigen kaart staat */
      if (bij[s.naam] === 1 && cl[id + "|" + s.naam]) new Set(cl[id + "|" + s.naam].map(x => x.id)).forEach(oud => { const r = recs[oud]; if (oud !== id && r && Object.prototype.hasOwnProperty.call(r.r, s.naam)) tel(Object.assign({ id: oud }, r), r.r[s.naam]); });
      if (!u.w) return;
      /* cijfers zijn maal tien bewaard. plus: hoeveel beter dan de anderen in dezelfde linie, divisie en hetzelfde seizoen; tien extra wedstrijden zonder verschil, zodat een korte reeks niet wint */
      u.c = n ? rond(som / n / 10) : 0; u.plus = ver / 10 / (n + 10);
      const l = Object.keys(lin).sort((a, b) => lin[b] - lin[a])[0]; u.rol = C.ROLLEN[s.rol] && C.ROLLEN[s.rol][1] === l ? s.rol : LIN[l] || "CM";
      uit.push(u);
    });
  });
  return uit;
}

/* ---------- de regels, voor elk aantal clubs ----------
   Nagerekend voor 20 tot en met 100 clubs (server/test-clubbaas-elftal.mjs). maten: { divisie: aantal clubs } */
export function grenzen(maten){
  const ds = Object.keys(maten).filter(d => maten[d] > 0), N = ds.reduce((a, d) => a + maten[d], 0), M = VRAGEN.length * KAND;
  const club = N >= 30 ? 2 : N >= 20 ? 3 : Math.ceil(M * 1.5 / Math.max(1, N));
  /* liefst vier divisies per plek. Dat past pas als er genoeg divisies met genoeg clubs zijn; met drie divisies zijn het er twee uit een divisie, met twee drie */
  const per = {}; ds.forEach(d => { const s = M * maten[d] / N; per[d] = [Math.round(s * 0.6), Math.min(M, Math.max(1, Math.round(s * 1.3)))]; });
  let vraag = 1; while (vraag < KAND && ds.reduce((a, d) => a + Math.min(VRAGEN.length * vraag, per[d][1], Math.floor(maten[d] * club * 0.75)), 0) < M) vraag++;
  if (ds.length === 2) vraag = Math.max(vraag, 3);
  return { clubs: N, club, vraag, per, stem: Math.min(10, Math.max(5, Math.round(N / 6))) };
}
const zaad = (jaar, s) => C.hash("ej" + jaar + "|" + s);
export const rang = jaar => (a, b) => b.plus - a.plus || b.w - a.w || (b.g + b.a) - (a.g + a.a) || zaad(jaar, a.naam) - zaad(jaar, b.naam);
/* zoveel wedstrijden heeft een speler nodig: de helft van wat zijn club speelde, minstens 20 en hoogstens 30. Zo doet ook een club mee die later begon */
export const nodig = s => Math.max(20, Math.min(MINWED, Math.ceil(s.cw / 2)));
/* past s op vraag v? al: [{ v, s }], g: grenzen, los: hoeveel de regels al versoepeld zijn { w, vraag, club, div } */
function past(s, v, al, g, los, zonder){
  if (s.w < Math.max(los.w >= 20 ? 5 : LAAGSTE, nodig(s) - los.w)) return false;
  let club = 0, inDiv = 0, div = 0;
  for (const q of al){ if (q === zonder) continue; if (q.s.naam === s.naam) return false; if (q.s.id === s.id) club++; if (q.s.div === s.div) div++;
    if (q.v === v){ if (q.s.id === s.id) return false; if (q.s.div === s.div) inDiv++; if (C.isLegende(q.s.naam) && C.isLegende(s.naam)) return false; } }
  return club < g.club + los.club && inDiv < g.vraag + los.vraag && (los.div || div < (g.per[s.div] || [0, 44])[1]);
}
/* de versoepelingen, in vaste volgorde en alleen voor de plekken die nog leeg zijn */
export const LOS = [[0, 0, 0, 0], [5, 0, 0, 0], [10, 0, 0, 0], [15, 0, 0, 0], [15, 1, 0, 1], [15, 1, 1, 1], [15, 3, 1, 1], [15, 3, 3, 1], [20, 3, 9, 1]].map(x => ({ w: x[0], vraag: x[1], club: x[2], div: x[3] }));
export function kiesKandidaten(spelers, maten, jaar){
  const g = grenzen(maten), lijst = {}, al = []; let ruil = 0, los = 0;
  VRAGEN.forEach(([v, r]) => { lijst[v] = lijst[v] || spelers.filter(s => s.rol === r && !C.isDocent(s.naam)).sort(rang(jaar)); });
  const vol = v => al.filter(q => q.v === v).length;
  LOS.forEach((l, li) => { for (let i = 0; i < KAND; i++) for (const [v] of VRAGEN){ if (vol(v) > (li ? KAND - 1 : i)) continue; const s = lijst[v].find(x => past(x, v, al, g, l)); if (s){ al.push({ v, s }); if (li) los = Math.max(los, li); } } });
  /* een divisie met te weinig kandidaten: ruilen waar het het minst scheelt. Nooit voor iemand die onder het gemiddelde van zijn eigen divisie zit */
  const tel = d => al.filter(q => String(q.s.div) === String(d)).length;
  Object.keys(g.per).forEach(d => { while (tel(d) < g.per[d][0]){
    let best = null; al.forEach(q => { if (String(q.s.div) === String(d) || tel(q.s.div) <= (g.per[q.s.div] || [0])[0]) return; const s = lijst[q.v].find(x => String(x.div) === String(d) && x.plus > 0 && past(x, q.v, al, g, LOS[0], q)); if (s && (!best || q.s.plus - s.plus < best[2])) best = [q, s, q.s.plus - s.plus]; });
    if (!best) break; best[0].s = best[1]; ruil++;
  } });
  const op = new Set(al.map(q => q.s.naam)), vragen = VRAGEN.map(([v, r]) => {
    /* het nummer zegt niets over de volgorde van de cijfers */
    const k = al.filter(q => q.v === v).map(q => q.s).sort((a, b) => zaad(jaar, v + a.naam) - zaad(jaar, v + b.naam)).map((s, i) => Object.assign({ nr: i + 1 }, s));
    /* genoeg wedstrijden gaat voor; daarna op cijfer */
    const rest = lijst[v].filter(s => !op.has(s.naam)), goed = rest.filter(s => s.w >= nodig(s)), res = goed.concat(rest.filter(s => s.w < nodig(s) && s.w >= LAAGSTE)).slice(0, RESERVE);
    return { v, rol: r, k, res };
  });
  return { grens: g, vragen, ruil, los };
}
const meedoen = q => q.k.filter(k => !k.weg);
/* een andere speler op de plek van nummer nr. leeft: bestaat die club nog? Geeft de nieuwe kandidaat, of null als er geen reserve past */
export function vervang(ej, v, nr, leeft, naam){
  const q = ej.vragen.find(x => x.v === v), weg = q && q.k.find(k => k.nr === nr && !k.weg); if (!weg) return null;
  const alle = ej.vragen.flatMap(x => meedoen(x).filter(k => k !== weg).map(s => ({ v: x.v, s }))), kan = l => q.res.find(s => (!naam || s.naam === naam) && leeft(s.id) && past(s, v, alle, ej.grens, l));
  let s = null; for (const l of LOS){ s = kan(l); if (s) break; } if (!s) return null;
  q.res = q.res.filter(x => x !== s); weg.weg = 1; const nieuw = Object.assign({ nr: Math.max(...q.k.map(k => k.nr)) + 1 }, s); q.k.push(nieuw); return nieuw;
}
/* tellen. stemmen: [{ vraag: nummer }]. Gelijk of te weinig stemmen: de cijfers beslissen, nooit loten. De aantallen gaan niet mee naar buiten */
export function uitslagVan(ej, stemmen){
  const cijfers = [], elf = []; ej.vragen.forEach(q => {
    const k = meedoen(q).sort(rang(ej.jaar)); if (!k.length) return; const n = {}; let som = 0; stemmen.forEach(s => { const nr = s[q.v]; if (k.some(x => x.nr === nr)){ n[nr] = (n[nr] || 0) + 1; som++; } });
    const telt = som >= ej.grens.stem, win = telt ? k.slice().sort((a, b) => (n[b.nr] || 0) - (n[a.nr] || 0))[0] : k[0]; if (!telt) cijfers.push(q.v);
    elf.push({ v: q.v, nr: win.nr, deel: telt ? n[win.nr] / som : 0, telt, plus: win.plus, s: win });
  });
  const mee = elf.filter(x => x.telt), rg = rang(ej.jaar), ster = mee.length ? mee.slice().sort((a, b) => b.deel - a.deel || rg(a.s, b.s))[0] : elf.slice().sort((a, b) => rg(a.s, b.s))[0];
  return { elf: elf.map(x => ({ v: x.v, nr: x.nr })), speler: ster ? ster.v : "", door: mee.length ? "stemmen" : "cijfers", cijfers };
}

/* ---------- de opslag ---------- */
const id = () => C.ELFJAAR.id, EJ = () => "ej:" + id(), stemSl = club => "ejs:" + id() + ":" + club, vlag = lg => (lg.ej && lg.ej.id === id() ? lg.ej : null);
const instVan = lg => ((lg.inst || {}).updates || {}).elfjaar || {}, leeftIn = lg => { const s = new Set([].concat(...Object.values(lg.divs).map(d => d.clubs || []))); return c => s.has(c); };
/* het record met de kandidaten blijft in het geheugen van de liga: elke leerling vraagt het op. Verander het alleen via zetEj */
async function leesEj(L){ if (!L.ejMem || L.ejMem.id !== id()) L.ejMem = (await L.ctx.storage.get(EJ())) || null; return L.ejMem; }
async function zetEj(L, ej, erbij){ await L.ctx.storage.put(Object.assign({ [EJ()]: ej }, erbij || {})); L.ejMem = ej; }
async function wisAlles(st, prefix){ for (;;){ const m = await st.list({ prefix, limit: 100 }); if (!m.size) return; await st.delete([...m.keys()]); } }

/* ligt het stil? Door de uitknop, omdat update 2.4 uit staat, of omdat die te laat opengaat */
const stil = () => C.elfT("open") === Infinity;
/* tot wanneer een stem bewaard blijft terwijl het stilligt: dertig dagen, en nooit langer dan het schooljaar */
const wisT = lg => { const x = vlag(lg) || {}; return Math.min((x.stil || instVan(lg).uit || x.kand || 0) + 30 * DAG, C.lokaal(C.ELFJAAR.tot)); };
const geopend = (lg, nu) => { const x = vlag(lg) || {}; return !!(x.geopend || x.geteld || (x.kand && nu >= C.elfT("open"))); };
/* waar we nu zijn. Voor de opening, of als het uit staat: "" */
export function elfFase(lg, nu){
  const x = vlag(lg); if (!x || !x.kand || nu < C.elfT("open") || C.elfT("open") === Infinity) return "";
  return !x.geteld ? (nu < C.elfT("dicht") ? "stemmen" : "wacht") : nu < C.elfT("thuis") ? "wacht" : "uitslag";
}
/* voor het kenmerk van de open pagina: verandert er iets, dan haalt die alles opnieuw op */
export const elfMerk = (lg, nu) => { const f = elfFase(lg, nu); return f ? ["ej" + f + (vlag(lg).v || 0)] : []; };
/* wanneer moet de wekker hiervoor af? Alleen momenten die nog komen: wat nu te doen is, regelt elfBeurt */
export function elfWek(lg, nu){
  if (!lg) return Infinity; const x = vlag(lg) || {}, l = [];
  if (stil()){ if (x.kand && !x.gewist) l.push(wisT(lg)); }
  else if (!x.kand) l.push(C.elfT("peil"), C.elfT("open")); else if (!x.geteld) l.push(C.elfT("dicht")); else l.push(C.elfT("thuis"), x.schoon ? Infinity : C.elfT("tot"));
  return Math.min(Infinity, ...l.filter(t => t > nu));
}
/* is er nu iets te doen? */
export function elfNu(lg, nu){
  const x = vlag(lg) || {}; if (stil()) return !!x.kand && !x.gewist && nu >= wisT(lg);
  if (!x.kand) return nu >= C.elfT("peil") && nu < C.elfT("tot");
  if (!x.leeg) return true;
  return x.geteld ? !x.gewist || (!x.schoon && nu >= C.elfT("tot")) : nu >= C.elfT("dicht");
}

/* een stap. h: { vanWed: carVanWed, rust: mag er nu gerekend worden (geen speelmoment in de buurt) }. Geeft terug na hoeveel milliseconden de volgende stap mag, of 0 */
export async function elfStap(L, nu, h){
  const lg = L.lg, x = vlag(lg) || {}; if (!elfNu(lg, nu)) return 0;
  if (stil()){ await wisStemmen(L, nu); return 0; }
  /* de tellingen per club zijn niet meer nodig zodra de kandidaten er zijn. Viel de server er precies tussen uit, dan gaan ze nu weg */
  if (x.kand && !x.leeg) await telWeg(L, nu);
  if (x.kand && !x.geteld){ await elfTel(L, nu); return 0; }
  if (x.geteld){ if (!x.gewist) await wisStemmen(L, nu); if (!x.schoon && nu >= C.elfT("tot")) await opruimen(L, nu); return 0; }
  /* te laat: de opening is er al en de kandidaten nog niet. Een keer melden */
  if (nu >= C.elfT("open") && !(x.gemeld)){ lg.ej = Object.assign({ id: id() }, x, { gemeld: nu }); await L.bewaarLiga(); await L.pushBeheer("Het Elftal van het jaar is open, maar de kandidaten zijn nog niet klaar. De server is ermee bezig. Leerlingen zien de stemming zodra het zover is."); }
  if (!h.rust) return 60000;
  if (L.ejBezig) return 1500; L.ejBezig = true;
  try { return await telStap(L, nu, h) ? 0 : 1500; } finally { L.ejBezig = false; }
}
/* de selecties van nu vastleggen, dan de wedstrijden tellen, dan kiezen. Elke stap schrijft de telling en de plek in een keer weg: nooit half of dubbel */
async function telStap(L, nu, h){
  const st = L.ctx.storage, lg = L.lg, van = C.SEIZOENEN.find(s => s.nr === C.ELFJAAR.seizoenen[0]).van; let cur = await st.get("ejcur");
  if (!cur || cur.v !== EJ_V || cur.id !== id()){
    await wisAlles(st, "ejt:"); const dagen = {}, huur = {}; for (const sz of C.ELFJAAR.seizoenen) for (const d of sz === lg.seizoen ? (lg.ronde ? lg.dagen.slice(-lg.ronde) : []) : sz < lg.seizoen ? await L.seizoenDagen(sz) : []) dagen[d] = sz;
    /* een gehuurde speler hoort bij de club waar hij dan speelt; de club die hem verhuurt, mag niet op hem stemmen */
    (lg.huur || []).forEach(q => { if (q.speler) huur[q.naar + "|" + q.speler.naam] = q.van; });
    for (const d of Object.keys(lg.divs)) for (let k = 0; k < lg.divs[d].clubs.length; k += 25){
      const ids = lg.divs[d].clubs.slice(k, k + 25), m = await st.get(ids.map(c => "snap:" + c)), zet = {};
      ids.forEach(c => { const s = m.get("snap:" + c); if (!s) return; const telt = L.snapTelt(); zet["ejt:" + c] = { div: +d, w: {}, d: {}, r: {}, sel: (s.selectie || (s.elf || []).concat(s.bank || [])).filter(p => p && p.naam && telt(p, c)).map(p => ({ id: String(p.id), naam: p.naam, rol: C.rolVan(p), eig: huur[c + "|" + p.naam] })) }; });
      if (Object.keys(zet).length) await st.put(zet);
    }
    await st.put("ejcur", { v: EJ_V, id: id(), t: nu, peil: C.elfT("peil"), na: "wed:" + van, dagen, gem: {}, n: 0 }); return false;
  }
  if (!cur.op){
    const rij = await st.list({ prefix: "wed:", startAfter: cur.na, limit: STUK }), kant = [];
    rij.forEach((wd, k) => { cur.na = k; if (!wd || !(wd.div > 0) || wd.beker || (+wd.gespeeld || 0) > cur.peil) return; const sz = cur.dagen[k.slice(4, 14)]; if (!sz) return;
      let q = null; try { q = h.vanWed(wd); } catch (e){ console.warn("clubbaas: wedstrijd " + k + " niet te lezen voor het elftal van het jaar", e && e.message); } if (!q) return; cur.n++;
      q.forEach((z, i) => { if (z) kant.push([z, wieStond(wd.sim, i), wd.div, sz, wd.sim.score[1 - i] === 0]); }); });
    const sl = [...new Set(kant.map(q => "ejt:" + q[0].id))], oud = sl.length ? await st.get(sl) : new Map(), zet = {}, geen = () => ({ weg: 1, w: {}, d: {}, r: {}, sel: [] });
    /* een club die intussen gestopt is, telt alleen mee voor het gemiddelde van zijn divisie */
    kant.forEach(([z, wie, div, sz, nul]) => { telKant(oud.get("ejt:" + z.id) || geen(), cur.gem, z, wie, div, sz, nul); });
    oud.forEach((v, k) => { zet[k] = v; }); if (rij.size < STUK) cur.op = 1; zet.ejcur = cur; await st.put(zet); return false;
  }
  await kies(L, nu, cur); return true;
}
async function kies(L, nu, cur){
  const st = L.ctx.storage, lg = L.lg, recs = {}, cl = {}; (await st.list({ prefix: "ejt:" })).forEach((r, k) => { recs[k.slice(4)] = r; });
  /* wie eerder bij een andere club speelde: vraag de clubs op zijn spelerskaart. Dat telt pas als hij bij zijn club van nu EIGENWED wedstrijden speelde: anders
     levert een speler die net gekocht is meteen een kandidaat op. Lukt het niet, dan telt alleen zijn club van nu */
  const waar = {}; Object.keys(recs).forEach(c => Object.keys(recs[c].r).forEach(n => { (waar[n] = waar[n] || []).push(c); }));
  await Promise.all(Object.keys(recs).map(async c => {
    const namen = recs[c].sel.map(s => s.naam).filter(n => (waar[n] || []).some(o => o !== c) && Object.values((recs[c].r[n] || {})).reduce((a, r) => a + r[0], 0) >= EIGENWED); if (!namen.length) return;
    try { const j = await Promise.race([L.env.CLUBBAAS.get(L.env.CLUBBAAS.idFromName("c:" + c)).fetch("https://club/elfkaart", { method: "POST", body: JSON.stringify({ namen }) }).then(r => r.json()), new Promise(k => setTimeout(() => k(null), 8000))]); Object.keys((j && j.cl) || {}).forEach(n => { cl[c + "|" + n] = j.cl[n]; }); }
    catch (e){ console.warn("clubbaas: spelerskaart niet gelezen voor het elftal van het jaar", e && e.message); }
  }));
  /* hierna geen wachten meer tot de kandidaten vastliggen: stopt er een club, dan is hij hier al weg */
  const leeft = leeftIn(lg), maten = {}; Object.keys(recs).forEach(c => { if (!leeft(c)) delete recs[c]; else maten[recs[c].div] = (maten[recs[c].div] || 0) + 1; });
  const sp = spelersUit(recs, cur.gem, cl), jaar = C.ELFJAAR.jaar, uit = kiesKandidaten(sp, maten, jaar), beste = besteVan(sp, uit.vragen, jaar), clubs = {}; let mis = 0;
  Object.keys(recs).forEach(c => { const w = recs[c].w; clubs[c] = { w: Object.values(w).reduce((a, x) => a + x, 0), b: beste[c] && kaart(beste[c]) };
    /* klopt het aantal wedstrijden met de eindstanden? */
    if ((lg.einden || []).some(e => C.ELFJAAR.seizoenen.indexOf(e.seizoen) >= 0 && e.per[c] && e.per[c].w + e.per[c].g + e.per[c].v !== (w[e.seizoen] || 0))) mis++; });
  const ej = { v: EJ_V, id: id(), jaar, t: nu, peil: cur.peil, n: cur.n, mis, grens: uit.grens, ruil: uit.ruil, los: uit.los, divs: Object.keys(maten).map(Number).sort((a, b) => a - b), vragen: uit.vragen, clubs };
  lg.ej = { id: id(), kand: nu, gemeld: (vlag(lg) || {}).gemeld, v: 1 };
  try { await zetEj(L, ej, { liga: lg }); } catch (e){ delete lg.ej; throw e; }
  await telWeg(L, nu);
  const krap = ej.vragen.filter(q => q.k.length < KAND).length;
  if (mis || krap) await L.pushBeheer("Elftal van het jaar: de kandidaten staan klaar. " + (krap ? "Bij " + krap + (krap === 1 ? " plek" : " plekken") + " zijn er minder dan vier. " : "") + (mis ? "Bij " + mis + (mis === 1 ? " club" : " clubs") + " klopt het aantal wedstrijden niet met de eindstand. " : "") + "Kijk even in Beheer.");
}
async function telWeg(L, nu){ await L.ctx.storage.delete("ejcur"); await wisAlles(L.ctx.storage, "ejt:"); vlag(L.lg).leeg = nu; await L.bewaarLiga(); }
/* de beste van elke club: de eigen kandidaat. Heeft een club er geen, dan de beste met genoeg wedstrijden, en pas als niemand dat haalt een ander */
export function besteVan(spelers, vragen, jaar){
  const uit = {}, l = spelers.slice().sort(rang(jaar)); vragen.flatMap(q => q.k).sort(rang(jaar)).concat(l.filter(s => s.w >= nodig(s)), l).forEach(s => { if (!uit[s.id]) uit[s.id] = s; }); return uit;
}
const kaart = s => ({ naam: s.naam, rol: s.rol, c: s.c, w: s.w, g: s.g, a: s.a, nul: s.rol === "K" || C.ROLLEN[s.rol][1] === "VER" ? s.nul : undefined });

/* tellen: de uitslag en het tijdstip gaan in een keer de opslag in. Pas daarna de stemmen weg; valt de server ertussen uit, dan wist de volgende stap ze alsnog en telt hij nooit twee keer */
export async function elfTel(L, nu){
  if (L.ejTelt) return L.ejTelt;
  return (L.ejTelt = (async () => {
    const lg = L.lg, x = vlag(lg); if (!x || !x.kand || x.geteld || nu < C.elfT("dicht")) return;
    const ej = await leesEj(L); if (!ej) return; const l = []; for (const [k, s] of await L.ctx.storage.list({ prefix: "ejs:" + id() + ":" })) l.push(await geldig(L, ej, k.slice(stemSl("").length), s));
    const u = uitslagVan(ej, l); u.v = EJ_V; u.t = nu; x.geteld = nu; delete x.gewist; x.v = (x.v || 0) + 1;
    try { await L.ctx.storage.put({ ["eju:" + id()]: u, liga: lg }); } catch (e){ delete x.geteld; throw e; }
    await wisStemmen(L, nu);
  })().finally(() => { L.ejTelt = null; }));
}
async function wisStemmen(L, nu){ await wisAlles(L.ctx.storage, "ejs:"); const x = vlag(L.lg); if (x){ x.gewist = nu; if (!x.geteld) delete x.duur; await L.bewaarLiga(); } }
/* na het schooljaar: de reserves, de cijfers per club en de sleutel zijn niet meer nodig. De kandidaten en de uitslag blijven voor het clubboek en de show */
async function opruimen(L, nu){ const ej = structuredClone(await leesEj(L)); if (ej){ ej.vragen.forEach(q => { q.res = []; }); ej.clubs = {}; await zetEj(L, ej); } await L.ctx.storage.delete("ejk"); vlag(L.lg).schoon = nu; await L.bewaarLiga(); }

/* een club stopt. Voor de opening komt er een reserve voor zijn speler in de plaats. Daarna blijft de speler staan, zonder club; de stem van de club gaat altijd weg */
export async function elfWeg(L, club){
  const st = L.ctx.storage; await st.delete([stemSl(club), "ejt:" + club]); const oud = await leesEj(L); if (!oud) return;
  const ej = structuredClone(oud), leeft = leeftIn(L.lg), voor = !geopend(L.lg, Date.now()); delete ej.clubs[club];
  ej.vragen.forEach(q => { q.res = q.res.filter(s => s.id !== club); });
  ej.vragen.forEach(q => { for (const k of q.k.slice()){ if (k.eig === club) delete k.eig; if (k.id !== club) continue; if (voor && !k.weg) vervang(ej, q.v, k.nr, c => c !== club && leeft(c)); if (k.weg) q.k.splice(q.k.indexOf(k), 1); else k.id = ""; } });
  await zetEj(L, ej);
}

/* ---------- wat een leerling krijgt en doet ---------- */
/* de kandidaten waar deze club niet op mag stemmen: zijn speler op de peildatum, een speler die hij verhuurde, en wie er nu bij hem speelt. Dat laatste gaat op
   naam en spelersnummer: een naamgenoot is een ander. Alleen op naam als een nummer ontbreekt, of als de club van de kandidaat stopte (dan kan hij een nieuw nummer krijgen) */
async function eigen(L, ej, club){ const s = await L.snapLees(club), nu = ((s && s.selectie) || []).filter(p => p && p.naam); return k => k.id === club || k.eig === club || nu.some(p => p.naam === k.naam && (!k.id || !k.sp || p.id == null || String(p.id) === String(k.sp))); }
/* alleen de keuzes die nog tellen */
async function geldig(L, ej, club, s){ const van = await eigen(L, ej, club), uit = {}; ej.vragen.forEach(q => { const k = q.k.find(y => y.nr === ((s && s.k) || {})[q.v]); if (k && !k.weg && !van(k)) uit[q.v] = k.nr; }); return uit; }
const tijden = () => ({ dicht: C.elfT("dicht"), les: C.elfT("les"), thuis: C.elfT("thuis") });
/* waarom een club niet kan stemmen, of "" */
const nietMee = (ej, club) => !ej.clubs[club] ? "Je club deed op " + dagTekst(ej.peil) + " nog niet mee. Je kunt dit keer niet stemmen. De uitslag zie je wel." : ej.clubs[club].w < MINSTEM ? "Je club had op " + dagTekst(ej.peil) + " nog geen " + MINSTEM + " competitiewedstrijden gespeeld. Je kunt dit keer niet stemmen. De uitslag zie je wel." : "";
const dagTekst = t => { const d = new Date(t + C.verschil(t)); return d.getUTCDate() + " " + ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"][d.getUTCMonth()]; };

/* de regel in het clubhuis (/stand): alleen of er iets te doen is. n: hoeveel plekken deze club zelf al koos */
export async function elfKort(L, club, nu){
  const f = elfFase(L.lg, nu); if (!f) return undefined; const u = Object.assign({ fase: f, jaar: C.ELFJAAR.jaar }, tijden()); if (f !== "stemmen") return u;
  const ej = await leesEj(L); if (!ej) return undefined; u.mag = nietMee(ej, club) ? 0 : 1; if (u.mag) u.n = Object.keys(await geldig(L, ej, club, await L.ctx.storage.get(stemSl(club)))).length; u.van = ej.vragen.length; return u;
}
export async function elfLees(L, club, nu, h){
  await bijbenen(L, nu); const lg = L.lg, f = elfFase(lg, nu); if (!f) return { fase: "" };
  const ej = await leesEj(L), uit = Object.assign({ fase: f, jaar: ej.jaar, peil: ej.peil, divisies: ej.divs.length, grens: ej.grens.stem }, tijden()), ik = ej.clubs[club]; if (ik && ik.b) uit.beste = ik.b;
  if (f === "uitslag") return Object.assign(uit, await uitslagUit(L, ej, club, h));
  if (f !== "stemmen") return uit;
  const niet = nietMee(ej, club); if (niet) return Object.assign(uit, { mag: 0, niet });
  const van = await eigen(L, ej, club), s = await L.ctx.storage.get(stemSl(club)), mijn = await geldig(L, ej, club, s);
  /* de volgorde verschilt per club, zodat niet steeds dezelfde vooraan staat */
  return Object.assign(uit, { mag: 1, mijn, vervallen: Object.keys((s && s.k) || {}).filter(v => !mijn[v]), vragen: ej.vragen.map(q => ({ v: q.v, rol: q.rol, k: meedoen(q).sort((a, b) => C.hash(club + q.v + a.nr + "s") - C.hash(club + q.v + b.nr + "s")).map(k => Object.assign({ nr: k.nr, div: k.div }, kaart(k), van(k) ? { jij: 1 } : {})) })) });
}
/* o: { vraag, keuze: nummer, of 0 om te wissen } */
export async function elfStem(L, club, o, nu){
  const f = elfFase(L.lg, nu); if (f !== "stemmen") return { fout: f ? "De stembus is dicht." : "Je kunt nu niet stemmen.", dicht: 1 };
  const ej = await leesEj(L), niet = nietMee(ej, club) || (leeftIn(L.lg)(club) ? "" : "Je hebt geen club."); if (niet) return { fout: niet };
  const q = ej.vragen.find(x => x.v === o.vraag), nr = Math.floor(+o.keuze) || 0, k = q && q.k.find(x => x.nr === nr && !x.weg); if (!q || (nr && !k)) return { fout: "Deze speler doet niet meer mee. Kies een andere.", weg: 1 };
  if (k && (await eigen(L, ej, club))(k)) return { fout: "Op een speler van je eigen club kun je niet stemmen." };
  const sl = stemSl(club), s = (await L.ctx.storage.get(sl)) || { k: {} };
  /* tijdens het lezen kan er geteld zijn, of is de club gestopt: dan niets meer bewaren */
  if (elfFase(L.lg, Date.now()) !== "stemmen") return { fout: "De stembus is dicht.", dicht: 1 }; if (!leeftIn(L.lg)(club)) return { fout: "Je hebt geen club." };
  if (nr) s.k[q.v] = nr; else delete s.k[q.v]; if (Object.keys(s.k).length) await L.ctx.storage.put(sl, s); else await L.ctx.storage.delete(sl);
  return { ok: true, mijn: await geldig(L, ej, club, s) };
}
/* de show en de uitslag. De naam en de kleuren van een club komen van nu: gestopte clubs hebben geen naam meer. Van wie niet won, staat er geen club bij */
async function uitslagUit(L, ej, club, h){
  const u = await L.ctx.storage.get("eju:" + id()); if (!u) return { elf: [] }; const kop = {};
  const elf = []; for (const w of u.elf){ const q = ej.vragen.find(x => x.v === w.v), k = q && q.k.find(x => x.nr === w.nr); if (!k) continue; if (k.id && !(k.id in kop)){ const s = await L.snapLees(k.id); kop[k.id] = s ? h.kopVan(s) : null; }
    elf.push(Object.assign({ v: q.v, div: k.div }, kaart(k), { club: (k.id && kop[k.id]) || null }, club && k.id === club ? { jij: 1 } : {}, u.speler === q.v ? { ster: 1 } : {})); }
  return { elf, door: u.door, kandidaten: ej.vragen.map(q => ({ v: q.v, rol: q.rol, win: (u.elf.find(w => w.v === q.v) || {}).nr, k: meedoen(q).map(k => Object.assign({ nr: k.nr, div: k.div }, kaart(k))) })) };
}
/* de show op het digibord, voor de docent. Met de sleutel uit beheer kan het zodra er geteld is; vanaf thuis ook voor wie is ingelogd (binnen) */
export async function elfShow(L, sleutel, nu, h, binnen){
  await bijbenen(L, nu); const lg = L.lg, x = vlag(lg), f = elfFase(lg, nu); if (!f) return { fout: "Er is nog geen uitslag." };
  if (f !== "uitslag" || !binnen){ const k = await L.ctx.storage.get("ejk"); if (!k || !sleutel || k.k !== String(sleutel)) return { fout: "Deze link klopt niet meer. Open de show opnieuw vanuit Beheer.", mis: 1 }; }
  if (!x.geteld) return { fout: "De stemmen zijn nog niet geteld." };
  const ej = await leesEj(L); return Object.assign({ jaar: ej.jaar, divisies: ej.divs.length, thuis: C.elfT("thuis"), updates: (lg.inst && lg.inst.updates) || {} }, await uitslagUit(L, ej, "", h));
}
/* na de onthulling: wat een club bij zijn spelers en op de erelijst zet. namen: de spelers die er nu zijn [[id, naam]]. Een speler houdt zijn teken als hij van club wisselt */
export async function elfPrijs(L, club, namen, nu){
  if (elfFase(L.lg, nu) !== "uitslag") return undefined; const ej = await leesEj(L), u = ej && await L.ctx.storage.get("eju:" + id()); if (!u) return undefined;
  const win = u.elf.map(w => { const k = ej.vragen.find(q => q.v === w.v).k.find(y => y.nr === w.nr); return k && { naam: k.naam, sp: k.sp, rol: k.rol, id: k.id, ster: w.v === u.speler ? 1 : undefined }; }).filter(Boolean);
  const prijs = win.filter(w => w.id && w.id === club), teken = win.filter(w => (namen || []).some(n => n[1] === w.naam && (n[0] === w.sp || w.id === club)));
  return prijs.length || teken.length ? { jaar: ej.jaar, t: C.elfT("thuis"), prijs: prijs.map(w => ({ naam: w.naam, rol: w.rol, ster: w.ster })), teken: teken.map(w => ({ naam: w.naam, ster: w.ster })) } : undefined;
}
/* het clubboek van dit schooljaar: het elftal, zonder divisies en cijfers. Het staat niet in het bewaarde boek, want een club kan later een andere naam krijgen */
export async function elfBoek(L, club, jaar, nu, h){
  if (elfFase(L.lg, nu) !== "uitslag" || C.ELFJAAR.jaar !== jaar) return undefined; const ej = await leesEj(L); if (!ej) return undefined;
  return (await uitslagUit(L, ej, club, h)).elf.map(s => ({ v: s.v, naam: s.naam, rol: s.rol, club: s.club, jij: s.jij, ster: s.ster }));
}
/* kwam de wekker niet, dan zet een bezoek hem goed. Tellen kost bijna niets en gebeurt meteen */
async function bijbenen(L, nu){
  if (!elfNu(L.lg, nu)) return; const x = vlag(L.lg) || {}; if (x.kand && !x.geteld && !stil()){ await elfTel(L, nu); return; }
  const w = await L.ctx.storage.getAlarm(); if (w == null || w > nu + 60000) await L.ctx.storage.setAlarm(nu + 1000);
}
export const elfNakijken = bijbenen;

/* ---------- stilleggen en weer verdergaan: de uitknop, en update 2.4 uit of op een andere dag ----------
   elfVoor vlak voor de wijziging, elfNa er vlak na. Zo weten we hoelang de stembus echt open was, ook als hij een paar keer uit ging */
export function elfVoor(lg, nu){
  const x = vlag(lg) || {}, s = stil(); let duur = x.duur || 0; if (!s && x.kand && !x.geteld) duur += Math.max(0, Math.min(nu, C.elfT("dicht")) - Math.max(C.elfT("open"), x.kand, x.aan || 0));
  return { stil: s, duur, geopend: geopend(lg, nu), onthuld: !!(x.onthuld || (x.geteld && nu >= C.elfT("thuis"))) };
}
/* geeft { verzet: zoveel weken doorgeschoven } of { fout }. Bij een fout blijft het uit */
export async function elfNa(L, voor, nu){
  const lg = L.lg, u = lg.inst.updates, x = vlag(lg), s = stil(); if (x){ if (voor.duur) x.duur = voor.duur; if (voor.geopend) x.geopend = 1; if (voor.onthuld) x.onthuld = 1; x.aan = nu; }
  if (s){ if (x && !voor.stil) x.stil = nu; return {}; }
  if (!voor.stil) return {};
  if (x){ delete x.stil; if (!x.geteld) delete x.gewist; }
  const n = weerAan(lg, u, nu); if (n >= 0) return { verzet: n };
  u.elfjaar = Object.assign({}, u.elfjaar, { uit: nu }); if (x) x.stil = x.stil || nu;
  return { fout: "er is dit schooljaar te weinig tijd over: de stembus moet minstens een dag open zijn en de onthulling moet voor " + dagTekst(C.lokaal(C.ELFJAAR.tot)) + " zijn. Zet eerst zelf de tijden goed" };
}
/* verdergaan. Was de stembus nog geen dag open, dan schuiven sluiting en onthulling hele weken door: er wordt nooit geteld zonder echte stemming. Is de onthulling thuis
   intussen voorbij en nog niet getoond, dan schuift die door, zodat de docent hem eerst in de les kan laten zien. Geeft het aantal weken, of -1 als het niet meer past */
function weerAan(lg, u, nu){
  const x = vlag(lg) || {}, p = C.elfPlan(), T = Object.assign({}, p.t), schuif = (l, goed) => { let n = 0; while (!goed() && n < 9){ l.forEach(w => { T[w] += 7 * DAG; }); n++; } return n; }; let n = 0;
  if (!x.geteld) n = schuif(x.geopend ? ["dicht", "les", "thuis"] : ["open", "dicht", "les", "thuis"], () => (x.duur || 0) + T.dicht - Math.max(nu, T.open) >= STEMDUUR);
  if (!x.geteld && T.thuis >= T.tot) return -1;
  if (!x.onthuld){ const les = T.les, thuis = T.thuis, m = schuif(["les", "thuis"], () => T.thuis > nu + DAG); if (T.thuis >= T.tot){ T.les = les; T.thuis = thuis; } else n += m; }
  if (n) u.elfjaar = Object.assign({}, u.elfjaar, Object.fromEntries(WATTEN.filter(w => p.week || T[w] !== p.t[w]).map(w => [w, T[w]])));
  return n;
}

/* ---------- beheer ---------- */
const sleutelNu = () => { const A = "abcdefghjkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(16)); return Array.from(b, x => A[x % A.length]).join("").slice(0, 12); };
export async function elfBeheer(L, o, nu, h){
  const lg = L.lg, u = (lg.inst = lg.inst || {}).updates = lg.inst.updates || {}, x = vlag(lg) || {}, doe = String(o.doe || "stand"), leeft = leeftIn(lg); let verzet = 0;
  await bijbenen(L, nu);
  if (["uit", "aan", "zet", "week", "schema"].indexOf(doe) >= 0){
    const voor = elfVoor(lg, nu), fout = zetTijd(lg, u, x, doe, o, nu); if (fout) return { fout }; C.zetUpdates(u); const na = await elfNa(L, voor, nu); C.zetUpdates(u); await L.bewaarLiga(); await L.klokZet(nu); if (na.fout) return na; verzet = na.verzet || 0;
  } else if (doe === "vervang"){
    if (!x.kand) return { fout: "de kandidaten zijn er nog niet" }; if (x.geteld) return { fout: "de stemmen zijn al geteld" };
    const ej = structuredClone(await leesEj(L)), s = vervang(ej, String(o.vraag || ""), Math.floor(+o.nr) || 0, leeft, o.door ? String(o.door) : ""); if (!s) return { fout: "hier past geen reserve" };
    x.v = (x.v || 0) + 1; await zetEj(L, ej, { liga: lg });
  } else if (doe === "show" || doe === "nieuwesleutel"){
    if (!x.geteld) return { fout: "de show kan pas als de stemmen geteld zijn" }; let k = await L.ctx.storage.get("ejk"); if (!k || doe === "nieuwesleutel"){ k = { k: sleutelNu(), t: nu }; await L.ctx.storage.put("ejk", k); } return { ok: true, sleutel: k.k };
  } else if (doe !== "stand" && doe !== "kandidaten") return { fout: "onbekende opdracht" };
  const i = instVan(lg), y = vlag(lg) || {}, cur = !y.kand && await L.ctx.storage.get("ejcur"), ej = y.kand ? await leesEj(L) : null, p = C.elfPlan(), aan = !stil();
  if (ej) p.t.peil = ej.peil; const T = w => p.t[w], uit = { ok: true, nu, uit: i.uit ? 1 : 0, update: C.updateT("2.4") === Infinity ? 0 : 1, eigen: WATTEN.some(w => i[w]) ? 1 : 0, week: p.week, laat: p.laat && !i.uit && C.updateT("2.4") < Infinity ? 1 : 0, verzet, vast: vastVan(lg, nu), tijd: Object.fromEntries(WATTEN.map(w => [w, T(w)])),
    stap: y.geteld ? (nu >= T("thuis") ? "onthuld" : "geteld") : y.kand ? (nu < C.elfT("open") ? "klaar" : nu < C.elfT("dicht") ? "open" : "tellen") : cur ? "bezig" : aan && nu >= C.elfT("peil") ? "wacht" : "" };
  if (cur) uit.geteld = cur.n;
  if (ej){ uit.kandidaten = ej.vragen.reduce((a, q) => a + meedoen(q).length, 0); uit.divisies = ej.divs.length; uit.wed = ej.n; uit.mis = ej.mis; uit.grens = ej.grens.stem; 
    /* geen aantal: alleen of er genoeg gestemd is. 0 nog niemand, 1 te weinig, 2 genoeg clubs. Na het tellen: op hoeveel plekken de cijfers beslisten */
    if (!y.geteld){ const g = (await L.ctx.storage.list({ prefix: "ejs:" + id() + ":" })).size; uit.animo = !g ? 0 : g < ej.grens.stem ? 1 : 2; } else uit.cijfers = ((await L.ctx.storage.get("eju:" + id())) || { cijfers: [] }).cijfers.length;
    uit.stemmers = Object.values(ej.clubs).filter(c => c.w >= MINSTEM).length; }
  if (ej && (doe === "kandidaten" || doe === "vervang")){ const naam = async c => { const s = c && await L.snapLees(c); return s ? s.naam : "gestopte club"; };
    uit.vragen = []; for (const q of ej.vragen){ const l = async r => { const m = []; for (const k of r) m.push(Object.assign({ nr: k.nr, div: k.div, club: await naam(k.id) }, kaart(k))); return m; }; uit.vragen.push({ v: q.v, rol: q.rol, k: await l(meedoen(q)), res: await l(q.res.filter(s => leeft(s.id)).slice(0, 4)) }); } }
  return uit;
}
/* wat voorbij is, ligt vast. Ligt het stil, dan alleen wat er echt geweest is: de rest mag de docent vooraf goedzetten */
function vastVan(lg, nu){
  const x = vlag(lg) || {}, T = C.elfPlan().t, a = !stil(), g = !!x.geteld; return { peil: !!x.kand || nu >= T.peil, open: geopend(lg, nu), dicht: g, les: !!x.onthuld || (a && g && nu >= T.les), thuis: !!x.onthuld || (a && g && nu >= T.thuis) };
}
/* de tijden verzetten. Geeft "" of de fout */
function zetTijd(lg, u, x, doe, o, nu){
  const l = Object.assign({}, u.elfjaar), zet = v => { if (Object.keys(v).length) u.elfjaar = v; else delete u.elfjaar; return ""; }, p = C.elfPlan(), T = p.t;
  if (doe === "uit") return zet(Object.assign(l, { uit: l.uit || nu })); if (doe === "aan"){ delete l.uit; return zet(l); }
  const vast = vastVan(lg, nu), nieuw = Object.assign({}, T), basis = C.elfPlan({}).t;
  if (doe === "week"){ const n = +o.n < 0 ? -1 : 1; WATTEN.forEach(w => { if (!vast[w]) nieuw[w] = C.lokaal(new Date(T[w] + C.verschil(T[w]) + n * 7 * DAG).toISOString().slice(0, 16)); }); }
  else if (doe === "schema") WATTEN.forEach(w => { if (!vast[w]) nieuw[w] = basis[w]; });
  else { const w = String(o.wat || ""), t = Math.round(+o.t || 0); if (WATTEN.indexOf(w) < 0) return "kies wat je wilt verzetten"; if (vast[w]) return "dit moment is al geweest"; nieuw[w] = t; }
  const anders = WATTEN.filter(w => nieuw[w] !== T[w]); if (!anders.length) return doe === "schema" ? "" : "er verandert niets";
  /* ligt het stil, dan mag een hele week erbij ook als dat nog niet genoeg is: weer aanzetten kijkt of er genoeg tijd over is */
  if (anders.some(w => !(nieuw[w] > nu + 5 * 60000)) && !(doe !== "zet" && stil())) return "dat moment is al voorbij of te dichtbij";
  if (anders.some(w => { const q = new Date(nieuw[w] + C.verschil(nieuw[w])).getUTCHours(); return q < 7 || q > 20; })) return "kies een tijd tussen 7.00 en 20.59 uur";
  if (nieuw.peil < C.seizoenVanaf(C.ELFJAAR.seizoenen[C.ELFJAAR.seizoenen.length - 1]) + 7 * DAG) return "de cijfers kunnen pas vast als seizoen 3 een week bezig is";
  if (nieuw.open < nieuw.peil + 12 * UUR) return "tussen de cijfers en de opening moet minstens een halve dag zitten"; if (nieuw.dicht < nieuw.open + STEMDUUR) return "de stembus moet minstens een dag open zijn";
  if (nieuw.les < nieuw.dicht) return "de onthulling kan pas als de stembus dicht is"; if (nieuw.thuis < nieuw.les) return "thuis kan niet eerder dan in de les"; if (nieuw.thuis >= C.lokaal(C.ELFJAAR.tot)) return "dan is het schooljaar voorbij: de onthulling moet voor " + dagTekst(C.lokaal(C.ELFJAAR.tot)) + " zijn";
  WATTEN.forEach(w => { if (doe === "schema" && !vast[w] || !p.week && nieuw[w] === C.lokaal(C.ELFJAAR[w])) delete l[w]; else l[w] = nieuw[w]; }); return zet(l);
}
