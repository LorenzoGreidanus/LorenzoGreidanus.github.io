/* Test voor de nieuwe transfermarkt van update 2.2, zonder server en zonder browser:

     node server/test-clubbaas-transfers.mjs

   De echte klasse Clubbaas met een nagebootste opslag en een eigen klok, en de echte pagina (clubbaas-transfers.js) die daar met zijn opdrachten bij
   uitkomt. Loopt na: het transferplan, het venster bij /markt, dat er voor de update niets nieuws uitlekt, dat kopen, verkopen, weigeren en
   intrekken eerst om een ja vragen, de korting (niet op een speler die een club verkocht), het sluiten van de markt terwijl de pagina open is, en
   de drie dingen die in het oude scherm hersteld zijn. Hoe het eruitziet, kijkt deze test niet. */
import { register } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), T = await import("./clubbaas-transfer.js"); await import("../leermiddelen/clubbaas-iconen.js");
const C = globalThis.CLUBBAAS, R = C.REGELS, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
const bron = f => readFileSync(new URL("../leermiddelen/" + f, import.meta.url), "utf8").replace(/\r\n/g, "\n"), om = s => Date.parse(s);
let nu = om("2027-01-14T10:20:00+01:00"); Date.now = () => nu;
const objs = {}, env = { CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => obj(x).fetch(new Request(u, i)) }) } };
function obj(x){
  if (!objs[x]){
    const m = new Map(), storage = { m, get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)),
      put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); }, delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => null, setAlarm: async () => {},
      list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
    objs[x] = new M.Clubbaas({ storage, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env);
  }
  return objs[x];
}
const api = (id, pad, body) => { const u = new URL("https://x/api/clubbaas" + pad); return M.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id, lokaal: true, school: false, magDoor: async () => true }).then(async r => Object.assign(await r.json(), { _status: r.status })); };
await api("a", "/start", { naam: "FC Zeedijk", k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" }); await api("b", "/start", { naam: "De Kade", k1: "#F26749", k2: "#14224C", logo: "anker" });
const A = obj("c:a"), B = obj("c:b"), L = obj("liga"); klopt(A.tm && B.tm && A.tm.div === B.tm.div, "de clubs zijn niet gestart");
L.lg.ronde = 5; await L.bewaarLiga();   /* voorbij de open markt aan het begin: nu geldt alleen de transferweek */
const geef = async (o, m) => { o.tm.munten = m; await o.bewaarClub(true); };
await geef(A, 3000); await geef(B, 3000);

/* ---------- het schema ---------- */
{ const u = C.UPDATES.find(x => x.id === "2.2"), p = u.punten.find(x => /transfermarkt/i.test(x[1]));
  klopt(p && C.icoon(p[0], 24) === C.icoon("transfermarkt", 24), "de transfermarkt staat niet met zijn icoon bij update 2.2"); klopt(!/[\u2013\u2014]/.test(JSON.stringify(u)), "een gedachtestreepje bij update 2.2"); }

/* ---------- de pagina: clubbaas-transfers.js met een document dat alleen onthoudt wat erin gezet wordt ---------- */
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function doc(){
  const el = {}, maak = () => ({ innerHTML: "", textContent: "", value: "", dataset: {}, style: { setProperty(){} }, open: false, classList: { add(){}, remove(){}, contains: () => false }, addEventListener(t, f){ (this.h = this.h || {})[t] = f; }, querySelector: s => s === ".dr" ? { scrollTop: 0 } : null, querySelectorAll: () => [], setAttribute(){}, getAttribute: () => null, appendChild(){}, remove(){}, focus(){}, scrollIntoView(){}, closest: () => null, getBoundingClientRect: () => ({ top: 100, bottom: 200, left: 0, right: 9 }), showModal(){ this.open = true; }, close(){ this.open = false; }, children: [] });
  const body = maak(); return { el, d: { body, activeElement: body, visibilityState: "visible", getElementById: i => el[i] = el[i] || maak(), querySelector: () => null, querySelectorAll: () => [], createElement: maak, addEventListener(){} } };
}
const kern = o => Object.assign({ C, R, esc, nu: () => nu, munt: x => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, "."), skelet: () => "[laden]", tabs(){}, tekenBalk(){}, rustig: () => true, scherm: "transfers", marktLijst: null, veilLijst: [], vsData: null, verkoopPrijs: s => Math.round(s.waarde * R.verkoop / 10) * 10 }, o);
const rust = async () => { for (let i = 0; i < 60; i++) await new Promise(k => setImmediate(k)); };
/* stuk(pad, opdracht) geeft true: die vraag komt niet aan (geen verbinding) */
async function pagina(id, breed, stuk){
  const D = doc(), wacht = [], tikken = [], mem = {}, meld = [], opdr = []; let nr = 0;
  const j = await api(id, "?licht=1");
  const K = kern({ club: j.club, liga: j.liga, ls: (k, v) => { if (v === undefined) return mem[k] == null ? null : mem[k]; mem[k] = v; }, melding: t => { if (t) meld.push(t); }, naar: s => { K.scherm = s; },
    api: async (p, b) => { if (b) opdr.push([p, b]); if (stuk && stuk(p, b)) return { _status: 0, fout: "geen verbinding met de server" }; return api(id, p, b); }, naOpdracht: x => { K.club = x.club; if (x.liga) K.liga = x.liga; } });
  const win = { CBKERN: K, AVATAR: { svg: naam => "<svg></svg>" } };
  vm.runInNewContext(bron("clubbaas-transfers.js"), { window: win, document: D.d, AVATAR: win.AVATAR, matchMedia: () => ({ matches: false, addEventListener(){} }), innerWidth: breed || 1366, innerHeight: 768, CSS: { escape: x => x }, Intl, console, Math, Date: class extends Date { static now(){ return nu; } },
    setTimeout: (f, ms) => { wacht.push([++nr, nu + (ms || 0), f]); return nr; }, clearTimeout: i => { const x = wacht.findIndex(y => y[0] === i); if (x >= 0) wacht.splice(x, 1); }, setInterval: f => { tikken.push(f); } });
  /* de tijd ms verder: wachttijden lopen af en de klok van de pagina tikt */
  const verder = async ms => { const tot = nu + (ms || 0); let rond = 0; do { nu = Math.min(tot, nu + 1000); tikken.forEach(f => f()); for (const x of wacht.filter(y => y[1] <= nu)){ wacht.splice(wacht.indexOf(x), 1); x[2](); } await rust(); } while (nu < tot || ++rond < 4); };
  const X = win.CBTRANS, P = { K, X, A: X.proef.A, F: X.proef.F, meld, opdr, verder, el: D.el, html: () => D.el.tmIn.innerHTML + D.el.tmDlg.innerHTML, tekst: () => P.html().replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ") };
  /* een tik zoals een vinger dat doet: via de luisteraar van de pagina, met de bescherming tegen een dubbeltik */
  P.tik = (a, v, n) => { const b = { dataset: { a, v, n }, disabled: false, getAttribute: () => null, closest: s => s === "[data-a]" ? b : null }; D.el["cb-transfers"].h.click({ target: b }); };
  P.typ = (id, value) => D.el["cb-transfers"].h.input({ target: { id, value, dataset: {} } });
  X.teken(); await verder(10); return P;
}
const heel = (P, wat) => { const h = P.html(); klopt(!/undefined|NaN|\[object|>null/.test(h), wat + ": er staat " + (h.match(/.{50}(undefined|NaN|\[object|>null).{20}/) || [""])[0]); klopt((h.match(/<button[^>]*data-a=[^>]*>/g) || []).every(b => /type="button"/.test(b)), wat + ": een knop zonder type"); klopt(!/[\u2013\u2014]/.test(P.tekst()), wat + ": een gedachtestreepje"); };

/* ---------- voor de update: niets nieuws van de server, en het oude scherm hersteld ---------- */
const oud = bron("clubbaas-later.js");
function oudScherm(j, m, uit){
  const D = doc(), K = new Proxy(kern(Object.assign({ club: j.club, liga: j.liga, $: i => D.d.getElementById(i), marktLijst: m.spelers, veilLijst: [], vsData: { clubs: [], in: [], uit: [], huur: [] }, marktFilter: "alles", marktSort: "beter", marktZoek: "", kavelToch: {}, api: () => new Promise(() => {}), linie: s => s.pos, speler: i => j.club.spelers.find(s => s.id === i), LINIE: { KEE: "keeper", VER: "verdediger", MID: "middenvelder", AAN: "aanvaller" }, laterKlaar(){},
    tijdTekst: t => { const d = new Date(t + C.verschil(t)); return ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"][d.getUTCDay()] + " " + d.getUTCDate() + " januari om " + d.getUTCHours() + ".00"; } }, uit)), { get: (o, k) => k in o ? o[k] : () => "", has: () => true });
  const win = { CBKERN: K }; vm.runInNewContext(oud, { window: win, document: D.d, console, setTimeout: () => 0, clearTimeout(){}, setInterval(){}, matchMedia: () => ({ matches: false, addEventListener(){} }), navigator: {}, localStorage: { getItem: () => null, setItem(){} }, location: { search: "" }, requestAnimationFrame(){}, Date, Math, Intl });
  win.CBLATER.tekenTransfers(); return D.el["cb-transfers"].innerHTML;
}
{
  klopt(C.updateT("2.2") === om("2027-01-12T08:00:00+01:00") && !C.updateAan("2.2", om("2027-01-12T07:59:59+01:00")), "2.2 gaat niet op 12 januari om 08.00 uur open, samen met de markt");
  await api("a", "/test/updates", { id: "2.2", t: om("2027-01-25T14:00:00+01:00") }); klopt(!C.updateAan("2.2"), "een verzette 2.2 is toch al open"); let j = await api("a", "?licht=1"), m = await api("a", "/markt");
  klopt(!("plan" in j.club) && !("vsGeld" in j.club) && !("venster" in m), "voor de update stuurt de server al iets nieuws mee");
  { const p = await api("a", "/transferplan", { plek: 3, kw: 70 }); klopt(p.fout && p._status === 409 && !A.tm.plan, "een transferplan kan al voor de update"); }
  const s = m.spelers[0]; await api("a", "/volg", { speler: { id: s.id, naam: s.naam, pos: s.pos, kw: s.kw, prijs: s.prijs }, aan: true });
  /* een zwakke gehuurde speler op de bank, naast een eigen speler die net zo zwak is */
  const h = A.tm.spelers.find(x => A.tm.basis.indexOf(x.id) < 0 && x.pos !== "KEE" && !x.jeugd), e = Object.assign({}, h, { id: "proef1", naam: "Proef Speler" }), derde = Object.assign({}, h, { id: "proef2", naam: "Derde Speler" }); A.tm.spelers.push(e, derde); A.tm.complex = 2;
  for (const x of [h, e]) x.kw = 45; h.huur = { club: "De Kade", tot: nu + 9 * 864e5, sinds: nu - 8 * 864e5 }; await A.bewaarClub(true); j = await api("a", "?licht=1");
  let t = oudScherm(j, m);
  klopt(/data-koop="[^"]*">Kopen<\/button><button type="button" class="cb-link" data-volg/.test(t), "open markt: de volglijst heeft geen knop Kopen meer");
  klopt(/transferweek, open tot dinsdag 19 januari om 16\.00 uur/.test(t) && !/extra transferdag, open/.test(t), "in de transferweek staat er niet tot wanneer hij open is");
  const tip = naam => { const r = t.split('<div class="cb-selrij').find(x => x.includes(naam) && x.includes("data-verkoop")); return !!r && /Tip: verkopen/.test(r); };
  klopt(tip(e.naam) && !tip(h.naam), "de tip om te verkopen: eigen " + tip(e.naam) + ", gehuurd " + tip(h.naam));
  nu = om("2027-01-19T14:00:00+01:00"); klopt(/transferweek, open tot dinsdag/.test(oudScherm(await api("a", "?licht=1"), m)), "op de laatste dag van de transferweek staat er weer een extra transferdag");
  nu = om("2027-01-20T10:00:00+01:00"); j = await api("a", "?licht=1"); klopt(!j.liga.open, "de markt is na de transferweek nog open"); t = oudScherm(j, m); klopt(/de markt is dicht/.test(t) && !/data-koop=/.test(t), "de volglijst toont Kopen terwijl de markt dicht is");
  A.tm.spelers = A.tm.spelers.filter(x => x !== h && x !== e && x !== derde && !/^proef/.test(x.id)); nu = om("2027-01-14T10:30:00+01:00"); await A.bewaarClub(true);
}

/* ---------- het plan op de server ---------- */
await api("a", "/test/updates", { id: "2.2", aan: 1 }); await api("a", "?licht=1"); await api("b", "?licht=1");
{
  const p = C.plekken(A.tm.formatie); let j = await api("a", "/transferplan", { plek: 6, kw: 71, naam: "vrije tekst", pos: "<b>" });
  klopt(j.club && JSON.stringify(j.club.plan) === JSON.stringify({ pos: p[6].pos, plek: 6, kw: 71 }) && Object.keys(A.tm.plan).sort().join() === "kw,plek,pos,t", "het plan bewaart iets anders dan een plek en een kwaliteit: " + JSON.stringify(A.tm.plan));
  for (const x of [{ plek: 11, kw: 70 }, { plek: -1, kw: 70 }, { plek: 2.5, kw: 70 }, { plek: "6", kw: 70 }, { plek: 6, kw: "70" }, { plek: 6, kw: 91 }, { plek: 6, kw: 39 }, { plek: 6 }, { kw: 70 }, { plek: "__proto__", kw: 70 }, {}]) klopt((await api("a", "/transferplan", x)).fout && A.tm.plan.kw === 71, "een fout plan komt erdoor: " + JSON.stringify(x));
  klopt((await api("a", "?licht=1")).club.plan.kw === 71, "een ander apparaat krijgt het plan niet"); klopt(!/"plan"/.test(JSON.stringify(await api("b", "/voorstellen"))) && !/"plan"/.test(JSON.stringify(await api("b", "?licht=1")).replace(/"plan":null/, "")), "een andere club ziet het plan");
  const tm = { plan: { pos: "MID", plek: 6, kw: 71 } }; T.planAf(tm, { pos: "MID", kw: 70 }); T.planAf(tm, { pos: "AAN", kw: 88 }); klopt(tm.plan, "het plan verdwijnt te vroeg"); T.planAf(tm, { pos: "MID", kw: 71 }); klopt(!tm.plan, "een gelukt plan blijft staan");
  j = await api("a", "/transferplan", { weg: 1 }); klopt(j.club && j.club.plan === null && !A.tm.plan, "het plan gaat niet weg");
}

/* ---------- kopen, in de basis zetten en verkopen ---------- */
{
  const P = await pagina("a"); klopt(/Je kunt nu kopen/.test(P.tekst()) && /dinsdag 19 januari/.test(P.tekst()), "de kop: " + P.tekst().slice(0, 120));
  for (const d of ["elftal", "lijst", "veiling", "volg"]){ P.A.deel(d); heel(P, d); } for (const t of ["selectie", "andere"]){ P.A.tab(t); heel(P, t); } P.X.teken("kopen");
  const b = P.X.proef.beste(); klopt(b && b.winst > 0, "geen beste koop"); await api("a", "/transferplan", { plek: b.plek, kw: Math.min(90, b.s.kw) }); const m0 = A.tm.munten, n0 = A.tm.spelers.length;
  P.A.stap(); P.A.koop(b.s.id); await P.verder(10); klopt(P.html().includes(b.s.naam + " kopen voor " + P.K.munt(b.s.prijs) + " munten?") && P.html().includes(P.K.munt(m0 - b.s.prijs) + " over") && A.tm.spelers.length === n0 && !P.opdr.length, "kopen vraagt niet eerst om een ja, met wat je overhoudt");
  P.A.koopja(b.s.id); P.A.koopja(b.s.id); await P.verder(50); klopt(A.tm.spelers.length === n0 + 1 && A.tm.munten === m0 - b.s.prijs && P.opdr.length === 1, "een keer kopen: " + JSON.stringify(P.opdr)); klopt(/is van jou/.test(P.tekst()) && !A.tm.plan, "na de koop: welkom, en een gelukt plan is klaar");
  klopt(!P.X.proef.d().markt.spelers.some(s => s.id === b.s.id), "de gekochte speler staat nog te koop"); const elf0 = P.X.proef.r().elfKw; P.A.basis(b.s.id, b.plek); await P.verder(50);
  klopt(A.tm.basis[b.plek] === b.s.id && Math.abs(P.X.proef.r().elfKw - elf0 - b.winst / 11) < .001, "in de basis zetten levert niet de voorspelde winst op"); heel(P, "na de koop");
  /* een basisspeler verkopen: het voorspelde elftal is het elftal dat de server kiest */
  const s = P.K.club.spelers.find(x => x.id === P.K.club.basis[3]), v = P.X.proef.naVerkoop(s), z = P.K.verkoopPrijs(s), m1 = A.tm.munten; P.A.tab("selectie"); P.A.speler(s.id); P.A.verkoop(); klopt(P.html().includes(s.naam + " verkopen voor " + P.K.munt(z)) && A.tm.munten === m1, "verkopen vraagt niet eerst om een ja");
  P.A.verkoopja(s.id); await P.verder(50); klopt(A.tm.munten === m1 + z && JSON.stringify(A.tm.basis) === JSON.stringify(v.elf), "na verkopen staat er een ander elftal dan voorspeld");
  const op = (P.K.marktLijst || []).find(x => x.naam === s.naam); klopt(op && op.terug === 1, "na de verkoop is de lijst niet ververst: de verkochte speler ontbreekt");
  /* het bod van een computerclub */
  const q = A.tm.spelers.find(x => A.tm.basis.indexOf(x.id) < 0 && x.pos !== "KEE"); A.tm.bod = { id: q.id, naam: q.naam, club: "Duinvogels", prijs: 250 }; await A.bewaarClub(true); P.K.club = (await api("a", "?licht=1")).club; P.X.teken("selectie");
  klopt(/Duinvogels wil/.test(P.tekst()), "het bod staat er niet"); P.A.botneez(); klopt(/weigeren\?/.test(P.tekst()) && A.tm.bod, "weigeren vraagt niet eerst om een ja"); P.A.botnee(); await P.verder(20); klopt(!A.tm.bod && A.tm.spelers.includes(q), "weigeren lukt niet");
}
/* ---------- een klasgenoot: voorstel, tegenbod, intrekken ---------- */
{
  await geef(A, 3000); const P = await pagina("a", 390); P.X.teken("andere"); await P.verder(20); const x = P.K.vsData.clubs[0], s = x.spelers.find(y => y.pos === "MID"), m0 = A.tm.munten;
  klopt(!/u:|"c:/.test(JSON.stringify(P.K.vsData)), "een accountnummer in de lijst"); P.A.speler(s.id); heel(P, "een speler van een ander"); const g = P.X.proef.vsGrens(Object.assign({ soort: "vs" }, s)); P.X.proef.ui().vs[s.id].bedrag = g.b; P.X.proef.ui().zeker = "vsn" + s.id; P.X.teken("stil"); klopt(/kopen voor .* munten\?/.test(P.tekst()) && !P.opdr.length, "een voorstel vraagt niet eerst om een ja");
  P.A.vsstuur(s.id); await P.verder(20); klopt(A.tm.munten === m0 - g.b && Object.keys(A.tm.vsGeld).length === 1 && P.K.club.vsGeld && /Loopt nog/.test(P.tekst()), "het voorstel is niet verstuurd: " + P.meld.slice(-1));
  const id = Object.keys(A.tm.vsGeld)[0]; P.A.uitneez(id); klopt(/intrekken/.test(P.tekst()) && A.tm.munten === m0 - g.b, "intrekken vraagt niet eerst om een ja"); P.A.uitnee(id); await P.verder(20); klopt(A.tm.munten === m0 && !Object.keys(A.tm.vsGeld).length, "na intrekken komen de munten niet terug");
  P.A.tab("selectie"); klopt(/aria-expanded="false"><b>Basis/.test(P.html()), "op de telefoon staat de basis niet dichtgeklapt"); P.A.groep(); klopt(/aria-expanded="true"><b>Basis/.test(P.html()), "de basis klapt niet open");
}
/* ---------- de inhaaldag: korting, geen korting op een verkochte speler, en dicht zodra je niet meer achterloopt ---------- */
{
  nu = om("2027-01-12T10:15:00+01:00"); await geef(A, 3000); const gem = A.tm.basis.reduce((a, i) => a + A.tm.spelers.find(s => s.id === i).kw, 0) / 11;
  /* op de inhaaldag is de markt voor de hele divisie nog dicht. De speler die A net verkocht, staat er met terug: 1 */
  /* het gemiddelde van de divisie staat voor deze proef vast */
  Object.defineProperty(A.tm, "divGem", { get: () => gem + 3.4, set(){}, enumerable: true, configurable: true }); await A.bewaarClub(true);
  let m = await api("a", "/markt"); klopt(m.korting === R.marktKorting && m.venster.open && m.venster.verleng, "op de inhaaldag is de markt niet open voor een club die achterloopt: " + JSON.stringify(m.venster));
  klopt(!(await api("b", "/markt")).venster.open, "op de inhaaldag is de markt ook open voor een ander");
  const P = await pagina("a");
  klopt(/Jij krijgt een kwart korting/.test(P.tekst()) && /alleen voor clubs die achterlopen/.test(P.tekst()), "de kop zegt niets over de korting: " + P.tekst().slice(0, 200));
  const t = m.spelers.find(s => s.terug), gewoon = m.spelers.find(s => !s.terug); klopt(t && !t.was && t.prijs === C.waarde(t.kw) && gewoon.was > gewoon.prijs, "de prijs van een verkochte speler");
  P.A.deel("lijst"); P.A.alle(); klopt((P.html().match(/geen korting<\/em>/g) || []).length === m.spelers.filter(s => s.terug).length, "in de lijst staat niet dat er geen korting is"); P.A.speler(t.id); klopt(/krijg je geen korting, omdat een club hem zelf verkocht/.test(P.tekst()), "bij de speler staat niet dat er geen korting is"); P.A.speler(gewoon.id); klopt(!/krijg je geen korting/.test(P.tekst()), "bij een gewone speler staat dat er geen korting is");
  klopt(P.X.proef.prijsVoor(70) === Math.max(10, Math.round(C.waarde(70) * (1 - R.marktKorting) / 10) * 10), "het spaardoel rekent de korting niet mee");
  /* een sterke speler: op de bank blijft de korting, in de basis stopt hij en gaat de markt voor deze club dicht */
  const b = P.X.proef.beste(); if (b && b.winst >= 5){ P.X.proef.ui().deel = "elftal"; P.A.stap(); P.A.koopja(b.s.id); await P.verder(30); klopt((await api("a", "/markt")).korting === R.marktKorting, "de korting stopt al als hij nog op de bank zit"); klopt(/Let op: zet je hem in de basis/.test(P.tekst().replace(/ +/g, " ")), "de waarschuwing dat de korting stopt ontbreekt");
    P.A.basis(b.s.id, b.plek); await P.verder(50); m = await api("a", "/markt"); klopt(!m.korting && !m.venster.open && /De markt is dicht/.test(P.tekst()), "in de basis: de korting stopt niet of het scherm ververst niet"); }
  else klopt(false, "geen sterke speler op de markt voor de proef met de korting");
  Object.defineProperty(A.tm, "divGem", { value: gem, writable: true, enumerable: true, configurable: true });
}
/* ---------- de markt sluit terwijl de pagina open is; daarna het plan ---------- */
{
  nu = om("2027-01-19T15:59:40+01:00"); await geef(A, 100); const P = await pagina("a"); klopt(P.K.liga.open && P.X.proef.d().markt.spelers.length > 5, "vlak voor sluiten is de markt niet open"); await P.verder(21000); klopt(/De markt is dicht/.test(P.tekst()), "de markt sluit niet vanzelf op het scherm");
  await P.verder(9000); klopt(P.K.liga.venster.opent > nu && /laatste speelronde/.test(P.tekst()), "na sluiten weet de pagina niet wanneer de markt weer opengaat: " + P.tekst().slice(0, 160)); klopt(!/data-a="koop"/.test(P.html()), "er staat nog een koopknop"); P.A.deel("volg"); klopt(!/data-a="koop"/.test(P.html()), "de volglijst heeft een koopknop"); P.A.deel("elftal");
  const ui = P.X.proef.ui(); P.A.plek(5); klopt(!P.opdr.length && !A.tm.plan, "een plek aantikken bewaart al een plan"); P.A.plan(); await P.verder(10); klopt(A.tm.plan && A.tm.plan.plek === 5 && A.tm.plan.kw === ui.doel[5] && /Bewaard bij je club/.test(P.tekst()), "het plan is niet bewaard: " + JSON.stringify(A.tm.plan));
  const kw = ui.doel[5], prijs = P.X.proef.prijsVoor(kw), mist = prijs - A.tm.munten; klopt(P.tekst().includes("Je mist " + P.K.munt(mist) + " munten") && P.tekst().includes("ongeveer " + Math.ceil(mist / R.perGoed[2]) + " goede"), "het tekort of het aantal goede antwoorden klopt niet"); heel(P, "plan");
  P.A.doel(-1); P.A.doel(-1); await P.verder(3000); klopt(A.tm.plan.kw === kw - 2 && P.opdr.length === 2, "schuiven bewaart niet, of te vaak: " + P.opdr.length);
  const Q = await pagina("a", 390); klopt(Q.tekst().includes("van " + (kw - 2)) && Q.X.proef.ui().plek === 5, "een ander apparaat opent niet bij het plan"); heel(Q, "plan op de telefoon");
  A.tm.formatie = "3-5-2"; A.tm.basis = []; await A.bewaarClub(true); const W = await pagina("a"); heel(W, "plan na een andere formatie"); klopt(C.plekken("3-5-2")[W.X.proef.ui().plek].pos === A.tm.plan.pos, "na een andere formatie hoort het plan bij een andere linie"); W.A.planweg(); await W.verder(10); klopt(!A.tm.plan, "het plan gaat niet weg");
}
/* ---------- stap 2: wat bij het nalopen van elke toestand misging ---------- */
{
  nu = om("2027-01-14T10:40:00+01:00"); await geef(A, 3000);
  { const P = await pagina("a"), b = P.X.proef.beste(); klopt(b && P.X.proef.ui().plek === b.plek && /je beste koop/.test(P.tekst()), "het scherm opent niet bij je beste koop als de spelers pas na het tekenen binnenkomen"); }
  /* geen verbinding: opnieuw proberen haalt ook de andere clubs op, en een speler die je volgt heet niet weg */
  { const m = await api("a", "/markt"), s = m.spelers[1]; await api("a", "/volg", { speler: { id: s.id, naam: s.naam, pos: s.pos, kw: s.kw, prijs: s.prijs }, aan: true });
    let uit = true; const P = await pagina("a", 0, p => uit && /^\/(markt|voorstellen)/.test(p)); klopt(/Dat laden lukte niet/.test(P.tekst()) && !/Alle spelers 0/.test(P.tekst()), "zonder verbinding staat er niet dat laden mislukte: " + P.tekst().slice(0, 200));
    P.A.deel("volg"); klopt(P.tekst().includes(s.naam) && !/niet meer te koop/.test(P.tekst()), "zonder verbinding heet een speler die je volgt niet meer te koop"); P.A.tab("andere"); klopt(/Dat laden lukte niet/.test(P.tekst()), "andere clubs zegt niet dat laden mislukte");
    uit = false; P.A.opnieuw(); await P.verder(20); klopt(/Vraag een speler/.test(P.tekst()), "opnieuw proberen haalt de andere clubs niet op"); P.A.tab("kopen"); klopt(P.X.proef.d().markt.spelers.length > 5, "opnieuw proberen haalt de markt niet op");
    /* valt de verbinding weg bij een koop, dan is er niets gekocht en staat de knop er weer */
    uit = true; const n0 = A.tm.spelers.length, Q = await pagina("a", 0, (p, b) => !!b); Q.A.koopja(Q.X.proef.beste().s.id); await Q.verder(20); klopt(A.tm.spelers.length === n0 && /geen verbinding/i.test(Q.meld.join()) && /data-a="koop"/.test(Q.html()), "een koop zonder verbinding: " + Q.meld.join()); }
  /* met de hand gesloten: geen verkeerde reden, en alleen een moment als dat er is */
  { await api("a", "/test/beheer-inst", { markt: { div: A.tm.div, open: false, tot: om("2027-01-15T12:00:00+01:00") } }); let P = await pagina("a"); klopt(/tijdelijk gesloten en gaat open op (vrijdag )?.*15 jan.* om 12\.00 uur/.test(P.tekst()) && !/laatste speelronde|halverwege/.test(P.tekst()), "met de hand gesloten tot een moment: " + P.tekst().slice(0, 160)); heel(P, "met de hand gesloten");
    klopt(/Je hebt genoeg/.test(P.tekst()) && !/Verdien munten/.test(P.tekst()) && /class="t-knop vol" data-a="plan"/.test(P.html()), "wie genoeg heeft, krijgt toch de knop Verdien munten"); klopt(/elke speler op deze schaal/.test(P.tekst()), "wie alles kan betalen, krijgt een te lage grens te zien");
    await api("a", "/test/beheer-inst", { markt: { div: A.tm.div, open: false, tot: 0 } }); P = await pagina("a"); klopt(/tijdelijk gesloten\. Wanneer hij weer opengaat, is nog niet bekend/.test(P.tekst()) && !/id="tmKlok"/.test(P.html()), "met de hand gesloten zonder moment: " + P.tekst().slice(0, 160)); P.X.teken("selectie"); klopt(/De markt is tijdelijk gesloten\. Wanneer de markt weer opengaat/.test(P.tekst()) && !/Hij /.test(P.tekst().slice(0, 200)), "bij Mijn selectie staat niet dat het om de markt gaat: " + P.tekst().slice(0, 160)); await api("a", "/test/beheer-inst", { markt: { div: A.tm.div, weg: 1 } }); }
  /* geen plek meer door een bod: het scherm telt voor wat er meetelt; zonder bod is de selectie gewoon vol */
  { const max = R.selectieMax(A.tm.complex), bij = []; while (A.tm.spelers.length < max){ const x = Object.assign({}, A.tm.spelers.find(s => A.tm.basis.indexOf(s.id) < 0 && s.pos !== "KEE"), { id: "vol" + bij.length, naam: "Vol " + bij.length }); bij.push(x.id); A.tm.spelers.push(x); } await A.bewaarClub(true);
    let P = await pagina("a"); P.X.teken("andere"); await P.verder(20); P.A.speler(P.K.vsData.clubs[0].spelers[2].id); klopt(/Je selectie is vol\./.test(P.tekst()) && !/bod op|biedingen/.test(P.tekst()), "een volle selectie zonder biedingen noemt biedingen");
    A.tm.spelers = A.tm.spelers.filter(s => s.id !== bij[0]); await A.bewaarClub(true); const v = (await api("a", "/markt")).veilingen.find(x => !x.klaar); const r = await api("a", "/bied", { veiling: v.id, bedrag: v.minimum }); klopt(!r.fout, "bieden: " + r.fout);
    P = await pagina("a"); P.X.teken("andere"); await P.verder(20); P.A.speler(P.K.vsData.clubs[0].spelers[2].id); klopt(P.tekst().includes("Er is geen plek meer vrij: " + (max - 1) + " spelers en 1 bod op " + max + " plekken."), "geen plek door een bod: dat staat er niet: " + P.tekst().slice(-400)); heel(P, "geen plek door een bod"); }
}
/* ---------- de keuring: dubbeltikken, een vraag die niet meer klopt, en opdrachten tegelijk ---------- */
{
  const leeg = async (m, n) => { A.tm.spelers = A.tm.spelers.filter(s => !/^vol/.test(s.id)); A.tm.biedt = {}; A.tm.vsGeld = {}; A.tm.complex = 5; if (n) A.tm.spelers = A.tm.spelers.filter(s => A.tm.basis.indexOf(s.id) >= 0).concat(A.tm.spelers.filter(s => A.tm.basis.indexOf(s.id) < 0)).slice(0, n); await geef(A, m); };
  await leeg(3000);
  /* twee tikken op dezelfde plek: de tweede doet niets, een rustige tik wel */
  { const P = await pagina("a", 390), b = P.X.proef.beste().s, n0 = A.tm.spelers.length; P.A.speler(b.id); await P.verder(1000); P.tik("koop", b.id); nu += 180; P.tik("koopja", b.id); P.tik("toch"); await P.verder(5); klopt(!P.opdr.length && /kopen voor/.test(P.tekst()), "een dubbeltik koopt meteen, of sluit de vraag"); nu += 700; P.tik("koopja", b.id); nu += 100; await P.verder(5); klopt(A.tm.spelers.length === n0 + 1 && P.opdr.length === 1 && P.opdr[0][1].prijs === b.prijs, "na even wachten koopt Ja niet, of zonder de prijs die er stond");
    P.tik("basis", b.id, 9); await P.verder(1); klopt(P.opdr.length === 1, "de tik na de koop zet hem meteen in de basis");
    const s = A.tm.spelers.find(x => A.tm.basis.indexOf(x.id) < 0 && x.pos !== "KEE"); P.A.tab("selectie"); P.A.speler(s.id); await P.verder(1000); P.tik("verkoop"); nu += 180; P.tik("verkoopja", s.id); await P.verder(5); klopt(P.opdr.length === 1 && A.tm.spelers.includes(s), "een dubbeltik verkoopt meteen"); }
  /* een ander biedt meer terwijl de vraag openstaat */
  { const P = await pagina("a"); const v = P.X.proef.d().markt.veilingen.find(x => !x.klaar && !x.jij); P.A.naarbod(v.id); P.F.bied(v.id); klopt(/munten bieden op/.test(P.tekst()), "bieden vraagt niet eerst om een ja"); await api("b", "/bied", { veiling: v.id, bedrag: v.minimum + 100 }); const m = await api("a", "/markt"), w = m.veilingen.find(x => x.id === v.id); P.K.marktLijst = m.spelers; P.K.veilLijst = m.veilingen; P.X.teken("stil");
    klopt(!/munten bieden op/.test(P.tekst()) && P.meld.join().includes("De Kade bood net meer. Bied nu minstens " + P.K.munt(w.minimum) + " munten.") && !P.opdr.length, "overboden terwijl de vraag openstaat: " + P.meld.join()); P.F.bied(v.id); klopt(P.tekst().includes(P.K.munt(w.minimum) + " munten bieden op"), "na overbieden staat het oude bod er nog"); P.A.biedja(v.id); await P.verder(20); klopt(A.tm.biedt[v.id] === w.minimum, "het nieuwe bod komt niet aan"); P.A.biedja(v.id); klopt(/Jij biedt al het hoogst/.test(P.meld.slice(-1)), "nog een keer bieden zegt niets"); }
  /* de prijs waar je ja op zei: hoger wordt geweigerd, zonder prijs (het oude scherm) blijft alles zoals het was */
  { await leeg(3000); const P = await pagina("a"), b = P.X.proef.beste().s, n0 = A.tm.spelers.length; let r = await api("a", "/koop", { id: b.id, prijs: b.prijs - 60 }); klopt(r._status === 409 && r.prijs === b.prijs && r.fout.includes("de prijs is nu " + b.prijs) && A.tm.munten === 3000 && A.tm.spelers.length === n0, "een koop met een oude lagere prijs gaat door: " + r.fout); klopt((await api("a", "/markt")).spelers.some(s => s.id === b.id), "na een geweigerde koop is de speler weg");
    P.A.stap(); P.A.koop(b.id); P.K.marktLijst = P.K.marktLijst.map(s => s.id === b.id ? Object.assign({}, s, { prijs: s.prijs + 60 }) : s); P.X.teken("stil"); klopt(!/kopen voor/.test(P.tekst()) && /De prijs van .* is nu/.test(P.meld.join()), "een andere prijs terwijl de vraag openstaat");
    r = await api("a", "/koop", { id: b.id }); klopt(r.club && A.tm.munten === 3000 - b.prijs, "kopen zonder prijs (het oude scherm) lukt niet: " + r.fout);
    const e = P.X.proef.d().markt.spelers.find(s => s.id !== b.id && s.prijs < 1000); P.X.teken("kopen"); P.A.koop(e.id); await api("b", "/koop", { id: e.id }); P.K.marktLijst = (await api("a", "/markt")).spelers; P.X.teken("stil"); klopt(/net weg/.test(P.meld.slice(-1)), "de speler is weg terwijl de vraag openstaat: dat staat er niet"); P.A.koopja(e.id); klopt(/net weg/.test(P.meld.slice(-1)) && !P.opdr.length, "kopen van een speler die weg is, zegt niets"); }
  /* opdrachten tegelijk, van twee tabbladen of apparaten: nooit meer uitgeven dan je hebt, nooit boven je plekken uit */
  { const l = (await api("a", "/markt")).spelers.slice().sort((x, y) => y.prijs - x.prijs).slice(0, 4), som = l.reduce((a, s) => a + s.prijs, 0), geld = som - 100; await leeg(geld, 16); let uit = await Promise.all(l.map(s => api("a", "/koop", { id: s.id }))), ok = l.filter((s, i) => uit[i].club);
    klopt(ok.length > 0 && ok.length < 4 && A.tm.munten === geld - ok.reduce((a, s) => a + s.prijs, 0), "vier keer tegelijk kopen: " + ok.length + " gekocht, over " + A.tm.munten + " van " + geld);
    const g = (await api("a", "/markt")).spelers.slice().sort((x, y) => x.prijs - y.prijs).slice(0, 4), max = R.selectieMax(1); await leeg(5000, max - 2 > 14 ? 16 : 14); A.tm.complex = 1; while (A.tm.spelers.length < max - 2) A.tm.spelers.push(Object.assign({}, A.tm.spelers[15], { id: "vol" + A.tm.spelers.length })); uit = await Promise.all(g.map(s => api("a", "/koop", { id: s.id }))); klopt(A.tm.spelers.length === max && uit.filter(x => x.club).length === 2, "vier keer tegelijk kopen met twee plekken: " + A.tm.spelers.length + " van " + max);
    /* kopen naast iets anders wat munten kost, en twee voorstellen naast elkaar */
    await leeg(0, 16); const s = (await api("a", "/markt")).spelers.sort((x, y) => x.prijs - y.prijs)[0], k = R.scoutNiveau[(A.tm.scout || 1) + 1]; await geef(A, Math.max(k, s.prijs) + 5); const n0 = A.tm.munten, sc = A.tm.scout || 1; await Promise.all([api("a", "/koop", { id: s.id }), api("a", "/scoutniveau", {})]); klopt(A.tm.munten === n0 - (A.tm.scout > sc ? k : 0) - (A.tm.spelers.some(x => x.id === s.id) ? s.prijs : 0), "kopen en je scout beter maken tegelijk: over " + A.tm.munten);
    await leeg(300, 16); const c = (await api("a", "/voorstellen")).clubs[0], t = c.spelers.filter(x => !x.huur).slice(0, 3); await Promise.all(t.map(x => api("a", "/voorstel", { naar: c.id, speler: x.id, soort: "huur", dagen: 7, bedrag: 200 }))); klopt(A.tm.munten === 100 && Object.keys(A.tm.vsGeld).length === 1, "drie voorstellen tegelijk: over " + A.tm.munten); for (const id of Object.keys(A.tm.vsGeld)) await api("a", "/voorstel-antwoord", { vs: id, keuze: "nee" });
    /* /lees en verkopen tegelijk loopt niet vast */
    const v = A.tm.spelers.find(x => A.tm.basis.indexOf(x.id) < 0 && x.pos !== "KEE"); const r = await Promise.race([Promise.all([api("a", "?licht=1"), api("a", "/verkoop", { id: v.id }), api("a", "?licht=1"), api("a", "/verkoop", { id: v.id })]), new Promise(q => setTimeout(() => q(null), 4000))]); klopt(r && r[1].club && r[3].fout, "ophalen en verkopen tegelijk loopt vast of verkoopt twee keer"); }
  /* een nieuw voorstel terwijl de pagina openstaat, en een tegenbod dat lager is dan je bod */
  { await leeg(3000); B.tm.complex = 4; await geef(B, 3000); const P = await pagina("a"); P.X.teken("andere"); await P.verder(20); klopt(!/Jij bent aan zet/.test(P.tekst()), "er ligt al een voorstel"); const ik = (await api("b", "/voorstellen")).clubs.find(x => x.naam === "FC Zeedijk"), s = ik.spelers.find(x => x.pos === "VER" && !x.huur); const g = await api("b", "/voorstel", { naar: ik.id, speler: s.id, soort: "koop", bedrag: 300 }); klopt(!g.fout, "voorstel van b: " + g.fout);
    P.K.liga = (await api("a", "?licht=1")).liga; P.X.teken("stil"); await P.verder(20); klopt(/Jij bent aan zet/.test(P.tekst()) && /De Kade wil/.test(P.tekst()), "een nieuw voorstel komt niet in beeld als de club opnieuw is opgehaald"); P.X.teken("andere"); P.K.vsData = Object.assign({}, P.K.vsData, { in: [] }); P.X.teken("andere"); await P.verder(20); klopt(/De Kade wil/.test(P.tekst()), "bij binnenkomst haalt het scherm de voorstellen niet opnieuw op");
    const id = P.K.vsData.in[0].id; await api("a", "/voorstel-antwoord", { vs: id, keuze: "tegen", bedrag: 200 }); const Q = await pagina("b"), m0 = B.tm.munten; Q.X.teken("andere"); await Q.verder(20); Q.A.ujz(id); klopt(/Je krijgt 100 munten terug/.test(Q.tekst()) && /Ja, voor 200/.test(Q.tekst()) && !/-100/.test(Q.tekst()), "een lager tegenbod: " + (Q.tekst().match(/De Kade.{0,10}|FC Zeedijk.{0,200}/) || [""])[0]); Q.A.uitja(id); await Q.verder(20); klopt(B.tm.munten === m0 + 100, "een lager tegenbod: b heeft " + B.tm.munten); await api("a", "?licht=1"); await api("b", "?licht=1"); }
  /* het bod van een computerclub werd vervangen terwijl de vraag openstond */
  { for (const i of [1, 2]) A.tm.spelers.push(Object.assign({}, A.tm.spelers.find(x => x.pos === "MID"), { id: "vol" + i, naam: "Proef " + i })); const l = A.tm.spelers.filter(x => A.tm.basis.indexOf(x.id) < 0 && x.pos !== "KEE" && !x.huur); A.tm.bod = { id: l[0].id, naam: l[0].naam, club: "Duinvogels", prijs: 250 }; await A.bewaarClub(true); const P = await pagina("a"); P.X.teken("selectie"); P.A.bot(); klopt(/verkopen voor 250/.test(P.tekst()), "het bod vraagt niet om een ja"); A.tm.bod = { id: l[1].id, naam: l[1].naam, club: "Molenwiek", prijs: 90 }; P.A.botja(); await P.verder(20); klopt(A.tm.spelers.includes(l[0]) && A.tm.spelers.includes(l[1]) && /niet meer/.test(P.meld.join()), "ja op een oud bod verkoopt een ander"); klopt((await api("a", "/bod", { ja: true })).club && !A.tm.spelers.includes(l[1]), "het oude scherm kan geen bod meer aannemen"); }
  /* zoeken: de kaart naast de lijst is de speler uit de lijst */
  { await leeg(3000); const P = await pagina("a"); P.A.deel("lijst"); const l = P.X.proef.d().markt.spelers, s = l.slice().sort((x, y) => x.kw - y.kw)[0]; P.typ("tmZoek", s.naam); klopt(P.X.proef.ui().sel.lijst === s.id && P.el.tmKaart.innerHTML.includes(s.naam) && P.el.tmLijst.innerHTML.includes(s.naam), "na zoeken toont de kaart een andere speler"); P.typ("tmZoek", "zzzz"); klopt(!/data-a="koop"/.test(P.el.tmKaart.innerHTML) && /Geen speler gevonden/.test(P.el.tmKaart.innerHTML), "zonder treffer blijft er een koopknop staan"); P.typ("tmZoek", ""); klopt(/data-a="koop"|spaar/.test(P.el.tmKaart.innerHTML), "na zoeken komt de kaart niet terug"); }
  /* precies het minimum aantal spelers */
  { await leeg(3000, R.selectieMin); const P = await pagina("a"); P.X.teken("selectie"); klopt(/Verkopen kan nu niet Je hebt minstens 14 spelers nodig\. Koop eerst iemand\./.test(P.tekst()) && !/verkoop je het makkelijkst|Je kunt nu verkopen/.test(P.tekst()), "met 14 spelers: " + P.tekst().slice(0, 160)); }
  /* een plan van voor de divisie sterker werd */
  { nu = om("2027-01-20T10:00:00+01:00"); await leeg(100); for (const kw of [42, 90]){ await api("a", "/transferplan", { plek: 6, kw }); const P = await pagina("a"); await P.verder(3000); klopt(P.tekst().includes("Bewaard bij je club") && P.html().includes('value="' + kw + '"') && A.tm.plan.kw === kw && !P.opdr.length, "een plan van " + kw + " buiten de schaal"); } await api("a", "/transferplan", { weg: 1 }); nu = om("2027-01-14T10:50:00+01:00"); }
}
/* ---------- laden: pas als het nodig is, en anders het oude scherm ---------- */
{
  const js = bron("clubbaas.js"), f = js.slice(js.indexOf("  function tekenTransfers(){"), js.indexOf("\n", js.indexOf("  function tekenTransfers(){")));
  const proef = (aan, X) => { const w = {}, gedaan = []; if (X) w.CBTRANS = X; vm.runInNewContext("(function(){" + f + "tekenTransfers(" + (aan === "stil" ? "" : "undefined") + ")})()", { kan: () => aan !== false, bordModus: false, scherm: "transfers", window: w, eerstSkelet(){}, metTransfers: g => { gedaan.push("nieuw"); g(X); }, later: g => { gedaan.push("oud"); g({ tekenTransfers(){} }); } }); return gedaan.join(); }; let extra = "";
  klopt(proef(false) === "oud", "voor de update laadt het nieuwe scherm"); klopt(proef(true, { teken: e => { extra = e; } }) === "nieuw" && extra === undefined, "vanaf de update laadt het nieuwe scherm niet"); proef("stil", { teken: e => { extra = e; } }); klopt(extra === "stil", "opnieuw tekenen gooit weg wat er open stond"); klopt(proef(true) === "nieuw,oud", "lukt het laden niet, dan komt het oude scherm niet");
  klopt(!/clubbaas-transfers/.test(bron("clubbaas.html")), "het nieuwe scherm hoort niet bij het eerste beeld"); klopt(js.includes("LATER_V = '" + createHash("md5").update(oud).digest("hex").slice(0, 8) + "'"), "LATER_V klopt niet");
  const css = bron("clubbaas-transfers.css").replace(/\/\*[\s\S]*?\*\//g, ""); klopt((css.match(/[^{}]+(?=\{[^{}]*\})/g) || []).filter(k => !/^\s*(@|from|to|\d)/.test(k)).every(k => /\.tm|tm-vast/.test(k)), "opmaak die ook buiten het transferscherm werkt"); klopt(!/green|#2FA36B/i.test(css), "groen in de opmaak");
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("De nieuwe transfermarkt klopt (" + n + " controles).");
