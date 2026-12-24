/* Test voor de vraagregels en de bewaking van Clubbaas, zonder server: de echte klasse met een nagebootste opslag.

     node server/test-clubbaas-vragen.mjs

   Loopt na: de open vraag met uitleg, 'Ik weet het niet', gespreid terugkomen van foute vragen, oude clubgegevens,
   de dagtotalen, een kapotte krantstap, de noodrem van de motor en de namen van de poules. Code 1 als er iets niet klopt. */
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js");
const C = globalThis.CLUBBAAS, R = C.REGELS;
const fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
let nu = Date.UTC(2027, 0, 6, 9); const echt = Date.now; Date.now = () => nu;
const DAG = 864e5, stil = { error: console.error, warn: console.warn };

const objs = {}, env = { CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => { await null; return obj(x).fetch(new Request(u, i)); } }) } };
function obj(x){
  if (!objs[x]){
    const m = new Map(); let alarm = null;
    const storage = { m, get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)),
      put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); },
      delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => alarm, setAlarm: async t => { alarm = t; },
      list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
    objs[x] = new M.Clubbaas({ storage, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env); objs[x].st = storage;
  }
  return objs[x];
}
const doe = (o, p, b) => o.fetch(new Request("https://club" + p, { method: "POST", body: JSON.stringify(b || {}) })).then(r => r.json());
const lees = (o, p) => o.fetch(new Request("https://club" + p)).then(r => r.json());
const bank = () => { const l = Array.from({ length: 60 }, (_, i) => ({ v: "vraag " + i, o: ["goed " + i, "a", "b", "c"], g: 0, n: 1 + i % 2, t: i % 3 ? "x" : "y", u: "uitleg " + i })); l.delen = { x: "deel x", y: "deel y" }; return l; };

/* een nieuwe clubnaam gaat door het strengere filter; gewone namen mogen, ook met accenten en Turkse of Poolse letters */
for (const naam of ["Динамо Kiev", "FC \u{1F525}", "\u5350 FC", "FC kut", "K\u00FBt FC", "!!", "a"]) klopt((await doe(obj("c:naam"), "/start", { naam, k1: "#204ECF", k2: "#EA9836", logo: "voetbal", id: "naam" })).fout, "deze clubnaam mag niet: " + naam);
for (const [i, naam] of ["1. FC K\u00F6ln", "A\u011Fr\u0131 Spor", "\u0141\u00F3d\u017A", "S.V. \u2019t Hof", "De Leeuwen 2.0", "Ajax & Co!"].entries()) klopt(!(await doe(obj("c:goed" + i), "/start", { naam, k1: "#204ECF", k2: "#EA9836", logo: "voetbal", id: "goed" + i })).fout, "deze clubnaam mag wel: " + naam);
const a = obj("c:a"); await doe(a, "/start", { naam: "Proefclub", k1: "#204ECF", k2: "#EA9836", logo: "voetbal", id: "a" });
klopt(a.tm && a.tm.div, "de club is niet gestart");
["reken", "ned"].forEach(v => { a.vragen[v] = bank(); a.open[v] = {}; a.waarom[v] = {}; });
const vraag = (niv, deel) => lees(a, "/vraag?vak=reken&niv=" + (niv || 1) + (deel ? "&deel=" + deel : ""));
const antwoord = async goed => { const v = a.tm.vraag; return doe(a, "/antwoord", { token: v.token, keuze: goed ? v.g : (v.g + 1) % 4 }); };

/* de open vraag */
const v1 = await vraag(1), v2 = await vraag(2);
klopt(v1.token && !v1.nog, "een nieuwe vraag zegt al dat hij openstond"); klopt(v2.token === v1.token && v2.nog === "niveau", "ander niveau: geen uitleg");
const v3 = await vraag(1, a.tm.vraag.tp === "x" ? "y" : "x"); klopt(v3.token === v1.token && v3.nog === "deel", "ander onderdeel: geen uitleg");
klopt(!("g" in v1) && !("u" in v1), "het goede antwoord gaat mee");

/* 'Ik weet het niet' */
a.tm.goedReeks = 5; a.tm.reeksGoed = 5; const mv = a.tm.munten, hist = a.tm.hist;
for (let i = 0; i < R.weetNietMax; i++){
  const j = await doe(a, "/weetniet", { token: a.tm.vraag.token });
  klopt(j.weetniet && /^goed/.test(j.juist) && j.wacht === R.weetNietWacht * 1000 && j.uitleg, "ik weet het niet geeft geen antwoord");
  klopt((await vraag()).wacht > 0, "geen wachttijd na ik weet het niet"); nu += 4000; await vraag();
}
klopt(a.tm.goedReeks === 0 && a.tm.reeksGoed === 0 && a.tm.munten === mv && a.tm.hist === hist && !a.tm.foutReeks, "reeks, munten of fouten kloppen niet na ik weet het niet");
klopt((await doe(a, "/weetniet", { token: a.tm.vraag.token })).fout && a.tm.vraag, "meer dan drie keer op rij kan");
await antwoord(true); klopt(a.tm.wnReeks === 0, "na een antwoord telt de reeks niet opnieuw");

/* de stille teller per vak en onderdeel (tm.kent), los van tm.zwak */
{
  const tm = a.tm, k0 = structuredClone(tm.kent.reken), som = k => k.n[0] + k.n[1], raak = async goed => { nu += 60000; tm.vraag = null; tm.wachtTot = 0; await vraag(1); const tp = tm.vraag.tp; if (goed === null) await doe(a, "/weetniet", { token: tm.vraag.token }); else await antwoord(goed); return tp; };
  klopt(som(k0) === R.weetNietMax + 1 && k0.n[1] === R.weetNietMax && Object.values(k0.o).join("").replace(/0/g, "") === "1", "ik weet het niet telt niet als niet gekend: " + JSON.stringify(k0));
  let tp = await raak(true); klopt(tm.kent.reken.n[0] === k0.n[0] + 1 && tm.kent.reken.o[tp].endsWith("1"), "een goed antwoord telt niet mee");
  tp = await raak(false); klopt(tm.kent.reken.n[1] === k0.n[1] + 1 && tm.kent.reken.o[tp].endsWith("0"), "een fout antwoord telt niet mee");
  tp = await raak(null); klopt(tm.kent.reken.n[1] === k0.n[1] + 2 && tm.kent.reken.o[tp].endsWith("0"), "ik weet het niet telt niet als fout in de teller");
  for (let i = 0; i < 100; i++) await raak(i % 2 === 0);
  klopt(som(tm.kent.reken) === som(k0) + 103 && Object.values(tm.kent.reken.o).every(x => x.length === 20 && /^[01]+$/.test(x)), "de teller is niet begrensd op 20: " + JSON.stringify(tm.kent));
  tm.zwak = {}; const n1 = som(tm.kent.reken); await raak(true); klopt(som(tm.kent.reken) === n1 + 1 && Object.values(tm.kent.reken.o)[0].length === 20, "de teller hangt aan tm.zwak");
  for (let i = 0; i < 50; i++) tm.kent.reken.o["oud" + i] = "1"; tp = await raak(true); klopt(Object.keys(tm.kent.reken.o).length === 40 && tm.kent.reken.o[tp] && !tm.kent.reken.o.oud0 && tm.kent.reken.o.oud49, "er blijven te veel onderdelen staan");
  /* een club van voor deze teller, en niets hiervan naar de pagina */
  delete tm.kent; tp = await raak(true); klopt(tm.kent.reken.n[0] === 1 && tm.kent.reken.o[tp] === "1", "een oude club krijgt geen teller"); klopt(!("kent" in (await lees(a, "/lees?licht=1")).club), "de teller gaat mee naar de pagina");
  tm.foutReeks = 0; tm.wachtTot = 0; tm.vraag = null; tm.mis = {}; tm.misS = {}; tm.knie = 0; await vraag();
}

/* (2.1) de stoelen: gratis, gecontroleerd, en anderen zien ze */
{
  const tm = a.tm, kl = x => doe(a, "/kleding", Object.assign({ tenues: C.tenues(tm), logo: tm.logo }, x));
  klopt(!("stoelen" in (await kl({})).club), "een oude club krijgt vanzelf stoelen");
  const m0 = tm.munten; klopt((await kl({ stoelen: "strepen" })).club.stoelen === "strepen" && tm.munten === m0, "de stoelen bewaren lukt niet of kost munten");
  klopt((await kl({ stoelen: "goud" })).fout && (await kl({ stoelen: { a: 1 } })).fout && tm.stoelen === "strepen", "een verkeerde keuze komt erdoor");
  klopt((await kl({})).club.stoelen === "strepen", "een oude pagina wist de stoelen");
  const L = obj("liga").lg, mij = L.divs[tm.div].clubs.find(c => c.id === "a") || L.divs[tm.div].clubs.a; klopt(!mij || JSON.stringify(mij).includes('"stoelen":"strepen"'), "de liga kent de stoelen niet");
  klopt(!("stoelen" in (await kl({ stoelen: "effen" })).club), "terug naar effen lukt niet");
}

/* een open vraag waarbij de server tussen vraag en antwoord insliep: de lijst met goede antwoorden is dan weg uit het geheugen */
{
  const { readFileSync } = await import("node:fs"), oud = a.env, oudO = a.open.ned, zin = "Vul de uitdrukking aan: als je iets in de gaten houdt, houd je een oogje in het ___.";
  const zet = () => { a.open = {}; a.tm.vraag = { token: "proef", open: true, vak: "ned", vt: zin, vo: "Wat betekent: een oogje in het zeil houden?", o: ["heel slecht kunnen zien", "iets in de gaten houden", "gaan zeilen op het meer", "iets voor een ander verstoppen"], g: 1, u: "uitleg", n: 1, niv: 1, t: nu }; };
  a.env = { ASSETS: { fetch: async () => new Response(readFileSync(new URL("../leermiddelen/open/ned.json", import.meta.url))) } };
  zet(); let j = await doe(a, "/antwoord", { token: "proef", tekst: "zeil" }); klopt(j.goed === true, "zeil telt fout als de server net wakker is");
  zet(); j = await doe(a, "/antwoord", { token: "proef", tekst: "water" }); klopt(j.goed === false && j.juist === "zeil", "het getoonde antwoord past niet bij de open vraag: " + j.juist);
  a.env = { ASSETS: { fetch: async () => new Response("", { status: 500 }) } }; const f = globalThis.fetch; globalThis.fetch = async () => new Response("", { status: 500 });
  zet(); j = await doe(a, "/antwoord", { token: "proef", tekst: "zeil" }); klopt(j.fout && a.tm.vraag && a.tm.vraag.token === "proef", "zonder antwoordenlijst raakt de vraag kwijt");
  globalThis.fetch = f; a.env = oud; a.open.ned = oudO || {}; a.open.reken = {}; a.tm.vraag = null; a.tm.foutReeks = 0; a.tm.wachtTot = 0;
}

/* gespreid terugkomen */
a.tm.mis = {}; a.tm.misS = {}; nu += 60000; await vraag(); const km = a.tm.vraag.km; await antwoord(false);
klopt(a.tm.mis.reken.includes(km) && !a.tm.misS[km], "een foute vraag staat niet op de lijst");
const bewaard = a.tm.vraag, doeHer = goed => a.misZet({ km, vak: "reken" }, goed, C.dagVan(nu));
klopt(doeHer(true) === 2 && a.tm.misS[km][0] === 1, "eerste keer goed: niet over twee dagen terug");
klopt(doeHer(true) === null && a.tm.misS[km][0] === 1, "dezelfde dag nog eens goed telt al mee");
/* hij komt ook echt niet terug voor zijn dag */
a.tm.wachtTot = 0; let teVroeg = false; for (let i = 0; i < 40; i++){ nu += 1000; a.tm.vraag = null; a.tm.gezien = {}; a.tm.misTel = { reken: 9 }; await vraag(); if (a.tm.vraag.her) teVroeg = true; }
klopt(!teVroeg && a.tm.mis.reken.includes(km), "de vraag komt te vroeg terug of is verdwenen");
nu += 2 * DAG; let terug = false; for (let i = 0; i < 40 && !terug; i++){ nu += 1000; a.tm.vraag = null; a.tm.gezien = {}; a.tm.misTel = { reken: 9 }; await vraag(); terug = !!a.tm.vraag.her && a.tm.vraag.km === km; }
klopt(terug, "na twee dagen komt de vraag niet terug"); klopt((await antwoord(true)).herDag === 7, "tweede keer goed: niet over een week");
nu += 7 * DAG; klopt(doeHer(true) === 0 && !a.tm.mis.reken.includes(km) && !a.tm.misS[km] && a.tm.knie === 1, "derde keer goed: niet onder de knie");
doeHer(false); doeHer(true); doeHer(false); klopt(!a.tm.misS[km], "weer fout begint niet opnieuw");
/* gegevens van voor 2.0: alleen de lijst, zonder stappen */
delete a.tm.misS; a.tm.mis = { reken: [km] }; klopt(doeHer(true) === 2, "een oude lijst werkt niet");

/* dagtotalen zonder namen */
await doe(a, "/gebruikt", { f: ["scherm:huis", "scherm:krant", "<script>", "scherm:huis"] }); await doe(a, "/gebruikt", { f: ["scherm:huis"] });
const g = obj("liga").st.m.get("gebruik:" + C.dagVan(nu)); klopt(g && g.club === 1 && g["scherm:huis"] === 1 && Object.keys(g).length === 3, "dagtotalen: " + JSON.stringify(g));

/* een kapotte krantstap laat de stand heel */
const l = obj("liga"); l.krantSterkte = async () => { throw new Error("proef"); }; l.pupilNu = async () => { throw new Error("proef"); };
console.error = () => {}; console.warn = () => {}; const s = await lees(a, "/lees?licht=1"); Object.assign(console, stil);
klopt(s.liga && s.liga.clubs.length > 1 && s.liga.tegen, "een fout in de krant maakt de stand leeg");

/* poules zonder letter krijgen er een */
l.lg.kerst = { groepen: Array.from({ length: 28 }, (_, i) => ({ naam: i < 16 ? "ABCDEFGHIJKLMNOP"[i] : undefined, ids: [], rondes: [] })) }; await l.bewaarLiga(); l.lg = null; await l.laadLiga();
const nm = l.lg.kerst.groepen.map(x => x.naam); klopt(nm.every(Boolean) && new Set(nm).size === 28 && nm[16] === "Q" && nm[26] === "A2", "poulenamen: " + nm.join(" "));

/* (v796) staan de poules van de Kerstbeker vast en de knock-out nog niet, dan komt die er bij het laden alsnog bij, een keer */
{
  const oudeNu = nu; nu = Date.UTC(2026, 11, 24, 13);
  const v = C.VAKANTIES.filter(x => x[2] === "kerst")[0], L0 = l.lg, st = {}, groepen = [0, 1, 2, 3].map(g => { const ids = [0, 1, 2, 3].map(i => "kb" + g + i); ids.forEach((id, i) => { st[id] = { p: 9 - 3 * i, w: 3 - i, gl: 0, vl: i, g: 3, dv: 8 - 2 * i + g, dt: 2 }; }); return { naam: "ABCD"[g], ids, rondes: [[], [], []] }; });
  l.lg.kerst = { v: v[0], eind: v[1], nr: 1, dagen: C.kerstDagen(v), groepen, st, q: 8, qv: 2, ko: [], gespeeld: { 0: true, 1: true, 2: true }, klaar: false, winnaar: null };
  let n = 0; const nieuws = l.nieuwsOveral; l.nieuwsOveral = async (...x) => { n++; return nieuws.apply(l, x); };
  await l.bewaarLiga(); l.lg = null; await l.laadLiga(); const ko = l.lg.kerst.ko; klopt(ko.length === 1 && ko[0].map(w => w.a + "-" + w.b).join() === "kb30-kb01,kb20-kb11,kb10-kb21,kb00-kb31", "knock-out na de poules: " + JSON.stringify(ko));
  l.st.m.set("snap:kb20", { id: "kb20", naam: "FC Proef" }); nu = Date.UTC(2026, 11, 28, 9);   /* met acht clubs is 26 december een rustdag */ const t = await l.bekerTegen("kb11", nu); l.st.m.delete("snap:kb20"); klopt(t && t.t.naam === "FC Proef" && !t.thuis && C.dagVan(t.tijd) === "2026-12-29", "de tegenstander in de knock-out is niet bekend: " + JSON.stringify(t));
  l.lg = null; await l.laadLiga(); klopt(n === 1 && l.lg.kerst.ko.length === 1, "de knock-out is meer dan een keer ingedeeld"); l.nieuwsOveral = nieuws; nu = oudeNu;
}

/* de jeugddag (2.3): wacht op de update, vier talenten, plafond alleen als schatting, twee kiezen, anders vanzelf */
{
  const tm = a.tm, L = l.lg; L.kerst = null; nu = Date.UTC(2027, 1, 21, 9); C.zetUpdates({}); L.inst = {};
  tm.jeugdSeizoen = 1; tm.seizoen = 1; L.seizoen = 2; tm.spelers = tm.spelers.slice(0, 16); const n0 = tm.spelers.length;
  console.warn = () => {}; console.error = () => {};
  await lees(a, "/lees?licht=1"); klopt(!tm.jeugddag && tm.spelers.length === n0 && tm.seizoen === 2, "voor de update komen er al talenten");
  /* op tijd weten dat er plek nodig is */
  { const s1 = a.publiek().jeugdStraks, heel = tm.spelers, max = C.R ? C.R.selectieMax(tm.complex) : 0; klopt(s1 && s1.plek >= 2 && s1.op === C.updateT("2.3"), "jeugdStraks voor de jeugddag: " + JSON.stringify(s1));
    const vol = heel.slice(); while (vol.length < 40) vol.push(Object.assign({}, heel[0], { id: "vol" + vol.length })); tm.spelers = vol; klopt(a.publiek().jeugdStraks.plek === 0, "een volle selectie heeft toch plek"); tm.spelers = heel; }
  nu = Date.UTC(2027, 2, 1, 9); const r = await lees(a, "/lees?licht=1"), j = r.club.jeugddag;
  klopt(j && j.kand.length === 4 && new Set(j.kand.map(k => k.naam)).size === 4 && tm.spelers.length === n0, "geen vier talenten");
  klopt(a.publiek().jeugdStraks === undefined, "jeugdStraks blijft staan op de jeugddag");
  klopt(j.kand.every(k => !("pot" in k) && tm.jeugddag.kand.find(x => x.id === k.id).pot > k.van && tm.jeugddag.kand.find(x => x.id === k.id).pot <= k.tot), "het plafond klopt niet of is te zien");
  klopt((await doe(a, "/jeugddag", { ids: [j.kand[0].id] })).fout && (await doe(a, "/jeugddag", { ids: ["x", "y"] })).fout, "een verkeerde keuze mag");
  const g2 = await doe(a, "/jeugddag", { ids: [j.kand[1].id, j.kand[3].id] }); klopt(g2.erbij.length === 2 && tm.spelers.length === n0 + 2 && !tm.jeugddag && tm.spelers.slice(-2).every(s => s.jeugd && s.pot > s.kw), "kiezen lukt niet");
  await lees(a, "/lees?licht=1"); klopt(!tm.jeugddag && tm.spelers.length === n0 + 2, "nog een keer talenten");
  tm.jeugdSeizoen = 1; await lees(a, "/lees?licht=1"); nu += 22 * DAG; await lees(a, "/lees?licht=1"); klopt(!tm.jeugddag && tm.spelers.length === n0 + 4, "zonder keuze komen er geen twee vanzelf: " + (tm.spelers.length - n0));
  /* een volle selectie: de talenten wachten en zijn niet weg */
  { const heel = tm.spelers.slice(0, 16), vol = heel.slice(); while (vol.length < 40) vol.push(Object.assign({}, heel[0], { id: "vol" + vol.length, naam: "Vol " + vol.length }));
    tm.jeugdSeizoen = 1; tm.jeugddag = null; await lees(a, "/lees?licht=1"); klopt(!!tm.jeugddag, "geen jeugddag voor de volle selectie");
    tm.spelers = vol; nu += 40 * DAG; await lees(a, "/lees?licht=1"); klopt(tm.jeugddag && tm.jeugddag.tot > nu + 5 * DAG && a.publiek().jeugddag.plek === 0, "de talenten zijn weg bij een volle selectie");
    tm.spelers = heel; await lees(a, "/lees?licht=1"); klopt(!!tm.jeugddag, "na het maken van plek kun je niet meer kiezen"); nu += 9 * DAG; await lees(a, "/lees?licht=1"); klopt(!tm.jeugddag, "met plek blijft de jeugddag eeuwig staan"); }
  /* de bekerloting: wie instapt voor de eerste ronde, krijgt een vrije plek; daarna niet meer */
  { const oud = L.beker, dv = L.divs[Object.keys(L.divs)[0]], w = dv.clubs; dv.clubs = ["x1", "x2", "x3", "x4", "x5"]; const rest = Object.keys(L.divs).slice(1).map(k => [k, L.divs[k].clubs]); rest.forEach(([k]) => { L.divs[k].clubs = []; });
    L.beker = null; const b = await l.zorgBeker(), voor = b.rondes[0].filter(x => x.b).length; dv.clubs = dv.clubs.concat("x6"); await l.zorgBeker();
    const ids = b.rondes[0].flatMap(x => [x.a, x.b]).filter(Boolean); klopt(ids.length === 6 && new Set(ids).size === 6 && b.rondes[0].filter(x => x.b).length === voor + 1, "een nieuwe club krijgt geen plek in de beker: " + ids);
    b.rondes[0][0].door = b.rondes[0][0].a; dv.clubs = dv.clubs.concat("x7"); await l.zorgBeker(); klopt(b.rondes[0].flatMap(x => [x.a, x.b]).indexOf("x7") < 0, "een club stapt in na de eerste ronde");
    dv.clubs = w; rest.forEach(([k, c]) => { L.divs[k].clubs = c; }); L.beker = oud; }
  /* het digibord: de Supercup wist de bekerduels van dezelfde dag niet */
  { const oud = L.bordBeker, c = n => ({ id: n, naam: n }); L.bordBeker = null; l.bordBeker("2027-03-05", 0, c("p"), c("q"), "Klassenbeker", "", nu); l.bordBeker("2027-03-05", 1, c("r"), c("s"), "Klassenbeker", "", nu); l.bordBeker("2027-03-05-s", 0, c("p"), c("r"), "Supercup", "", nu);
    klopt(L.bordBeker.lijst.length === 3 && L.bordBeker.lijst[2].dag === "2027-03-05-s", "de Supercup wist de bekerduels op het digibord"); l.bordBeker("2027-03-12", 0, c("p"), c("q"), "Klassenbeker", "", nu); klopt(L.bordBeker.lijst.length === 1, "oude bekerduels blijven staan"); L.bordBeker = oud; }
  Object.assign(console, stil);
}
/* het updateschema: openbaar, en beheer kan verzetten */
{
  klopt((await doe(l, "/liga/beheer-inst", { update: { id: "2.1", uit: 1 } })).ok && C.updateT("2.1") === Infinity, "een update kan niet uit");
  const u = await (await M.behandel(new Request("https://x/api/clubbaas/updates"), env, new URL("https://x/api/clubbaas/updates"), { id: "" })).json(); klopt(u.updates["2.1"].uit === 1 && Object.keys(u).length === 1, "de roadmap is niet openbaar");
  await doe(l, "/liga/beheer-inst", { update: { id: "2.1", weg: 1 } }); klopt(C.updateT("2.1") < Infinity && (await doe(l, "/liga/beheer-inst", { update: { id: "9" } })).fout, "terug naar het schema lukt niet");
}
/* (2.1) losse onderdelen: aan zolang er niets staat, en ze reizen mee met het schema */
{
  const zet = u => doe(l, "/liga/beheer-inst", { update: u });
  klopt(["stadion", "goals", "intro"].every(C.deelAan), "zonder keuze staat een onderdeel uit"); C.zetUpdates(undefined); klopt(C.deelAan("intro"), "zonder antwoord van de server staat de intro uit");
  klopt((await zet({ deel: "intro", uit: 1 })).ok && !C.deelAan("intro") && C.deelAan("goals") && C.updateT("2.1") < Infinity, "de intro kan niet los uit");
  console.warn = console.error = () => {}; const u = await lees(a, "/lees?licht=1"); Object.assign(console, stil); const o = await (await M.behandel(new Request("https://x/api/clubbaas/updates"), env, new URL("https://x/api/clubbaas/updates"), { id: "" })).json();
  klopt(u.liga.updates.delen.intro === 0 && o.updates.delen.intro === 0, "de schakelaar gaat niet mee met de stand of het schema");
  klopt((await zet({ deel: "intro", aan: 1 })).ok && C.deelAan("intro") && !l.lg.inst.updates.delen, "de intro kan niet meer aan"); klopt((await zet({ deel: "tribune", uit: 1 })).fout && (await zet({ deel: "goals" })).fout, "een onbekend onderdeel mag");
}
/* (2.2) Wat kan ik al?: pas met update 2.2 mee naar de pagina, met een van drie standen en nooit een score */
{
  const tm = a.tm, L = l.lg, club = async () => { console.warn = console.error = () => {}; const j = await lees(a, "/lees?licht=1"); Object.assign(console, stil); return j; };
  nu = Date.UTC(2027, 0, 20, 9); L.inst = { updates: { "2.2": { uit: 1 } } }; tm.zwakSet = null;
  tm.kent = { reken: { n: [30, 12], o: { nieuw: "1101", tien: "0000001111111101", net: "111111111", mis: "00000000000", bijna: "1111111000" }, d: { tien: "tientallen" } } };
  tm.zwak = { "ned|spel": [2, 6, "spelling", nu], "reken|mis": [0, 11, "maten", nu] };
  klopt(!("kent" in (await club()).club), "het overzicht gaat al voor de update mee");
  L.inst = { updates: { "2.2": { aan: 1 } } }; const j = await club(), k = j.club.kent, st = {}; (k ? k.reken.o : []).forEach(x => { st[x[0]] = x[2]; });
  klopt(k && k.reken.n === 42 && st.nieuw === 0 && st.tien === 2 && st.net === 1 && st.mis === 1 && st.bijna === 1, "de drie standen kloppen niet: " + JSON.stringify(k));
  klopt(k.reken.o[0][0] === "bijna" && k.reken.o.filter(x => x[0] === "tien")[0][1] === "tientallen" && k.reken.o.filter(x => x[0] === "mis")[0][1] === "maten", "volgorde of namen kloppen niet");
  klopt(k.ned && k.ned.n === 8 && JSON.stringify(k.ned.o) === '[["spel","spelling",1]]' && j.club.zwak.length === 2, "een onderdeel met een oefenset ontbreekt");
  /* gaat goed en dubbele munten gaan niet samen: eerst 5 fout, daarna 8 goed */
  tm.zwak["reken|tien"] = [8, 5, "tientallen", nu]; klopt(!(await club()).club.zwak.some(x => x.tp === "tien"), "dubbele munten voor iets wat al goed gaat");
  L.inst = { updates: { "2.2": { uit: 1 } } }; klopt((await club()).club.zwak.some(x => x.tp === "tien"), "voor de update verandert de zwakke plek al"); L.inst = { updates: { "2.2": { aan: 1 } } };
  delete tm.kent; delete tm.zwak; const leeg = (await club()).club; klopt(leeg.kent && !Object.keys(leeg.kent).length, "een oude club zonder teller gaat fout");
  /* de naam wordt bewaard bij het antwoord, en verdwijnt samen met het onderdeel */
  nu += 9e5; tm.vraag = null; tm.wachtTot = 0; await vraag(1); const tp = tm.vraag.tp; await antwoord(true); klopt(tm.kent.reken.d[tp] === "deel " + tp, "de naam van het onderdeel wordt niet bewaard");

  /* de vorige keer: mijn club tegen een echte club, met een naamgenoot in de divisie */
  const D = L.divs[tm.div], S = l.st.m, dag = "2027-01-12"; L.kerst = null; L.beker = null;
  const deel = await l.deelnemers(tm.div), bot = deel.filter(x => x.bot)[0], oud = { ronde: L.ronde, dagen: L.dagen };
  const ik = deel.filter(x => x.id === "a")[0], B = { id: "b", naam: "Dubbel" }, B2 = { id: "b2", naam: "Dubbel" }, Bot = { id: "bot9", naam: "Dubbel", bot: true };
  L.ronde = 2; L.dagen = [dag, "2027-01-14"]; l.resMem = {}; l.wedIds = {};
  const zet = (d, res, ids) => { S.set("res:" + d, res); if (ids) S.set("wed:" + d + ":1:0", { ids }); else S.delete("wed:" + d + ":1:0"); l.resMem = {}; l.wedIds = {}; };
  const mijn = (o) => Object.assign({ div: 1, m: 0, thuis: false, tegen: "Dubbel", voor: 2, tegenGoals: 1, u: "w", t: 5 }, o), hun = o => mijn(Object.assign({ thuis: true, tegen: ik.naam, voor: 1, tegenGoals: 2, u: "v" }, o));
  zet(dag, { a: mijn(), b: hun() }, ["b", "a"]); S.delete("res:2027-01-14");
  const v = await l.vorigeKeer(ik, B); klopt(v && v.voor === 2 && v.tegen === 1 && v.u === "w" && v.thuis === false && v.dag === dag && v.m === 0 && v.div === 1 && v.t === 5, "de vorige keer klopt niet: " + JSON.stringify(v));
  klopt(!await l.vorigeKeer(ik, B2) && !await l.vorigeKeer(ik, Bot), "een club met dezelfde naam krijgt de uitslag van een ander");
  zet(dag, { a: mijn() }, ["bot9", "a"]); klopt((await l.vorigeKeer(ik, Bot) || {}).voor === 2 && !await l.vorigeKeer(ik, B) && !await l.vorigeKeer(ik, Object.assign({}, Bot, { id: "bot8" })), "tegen een computerclub klopt het niet");
  zet(dag, { a: mijn({ beker: true }), b: hun({ beker: true }) }, ["b", "a"]); klopt(!await l.vorigeKeer(ik, B), "een bekerwedstrijd telt mee"); zet(dag, { a: mijn({ vrij: true }), b: hun() }, ["b", "a"]); klopt(!await l.vorigeKeer(ik, B), "een vriendschappelijke wedstrijd telt mee");
  zet(dag, { a: mijn(), b: hun() }); klopt(!await l.vorigeKeer(ik, B), "een wedstrijd die niet meer te bekijken is, staat er toch"); zet(dag, { a: mijn(), b: hun() }, ["b", "a"]);
  L.ronde = 1; klopt(!await l.vorigeKeer(ik, B), "een wedstrijd van vorig seizoen telt mee"); L.ronde = 2;
  /* hun laatste wedstrijd: op id, dus nooit die van een naamgenoot, en ook goed voor een club uit een andere divisie */
  zet(dag, { b: hun({ m: 3 }), b2: hun({ m: 1, div: 2, thuis: false, tegen: "Ander", voor: 0, tegenGoals: 4 }), c: hun({ vrij: true, m: 100 }) });
  const ov = { wedstrijden: [{ m: 0, t: "Dubbel", u: "X", s: [1, 0] }, { m: 3, t: "Dubbel", u: ik.naam, s: [1, 2] }, { m: 4, t: "Y", u: "Dubbel", s: [0, 0] }] }, l1 = await l.laatsteVan(dag, 1, B, ov), l2 = await l.laatsteVan(dag, 1, B2, ov);
  klopt(l1.m === 3 && l1.div === 1 && l1.t === "Dubbel" && l1.s.join() === "1,2" && l2.m === 1 && l2.div === 2 && l2.t === "Ander" && l2.s.join() === "4,0", "hun laatste wedstrijd is die van een naamgenoot");
  klopt(!await l.laatsteVan(dag, 1, { id: "c", naam: "Dubbel" }, ov) && !await l.laatsteVan(dag, 1, { id: "weg", naam: "Dubbel" }, ov), "zonder competitiewedstrijd staat er een van een ander");
  S.set("wed:" + dag + ":1:4", { ids: ["q", "bot9"] }); klopt((await l.laatsteVan(dag, 1, Bot, ov)).m === 4 && !await l.laatsteVan(dag, 1, Object.assign({}, Bot, { id: "bot8" }), ov), "een computerclub krijgt de wedstrijd van een naamgenoot");
  S.delete("wed:" + dag + ":1:4"); l.wedIds = {}; klopt(!await l.laatsteVan(dag, 1, Bot, ov) && (await l.laatsteVan(dag, 1, Bot, { wedstrijden: ov.wedstrijden.slice(0, 1) })).m === 0, "een oude wedstrijd van een computerclub klopt niet"); zet(dag, { a: mijn(), b: hun() }, ["b", "a"]);
  /* door de hele stand heen: de echte volgende tegenstander, niet bij je rivaal en niet voor de update */
  const echteK = l.vorigeKeer; let gevraagd = null; l.vorigeKeer = async (A, T) => { gevraagd = [A.id, T.naam]; return { dag, div: 1, m: 0, t: 5, thuis: true, voor: 1, tegen: 1, u: "g" }; };
  let s2 = (await club()).liga; klopt(s2.tegen && (s2.tegen.vrij || (s2.tegen.vorige && gevraagd[0] === "a" && gevraagd[1] === s2.tegen.naam)), "de vorige keer staat niet bij de volgende tegenstander");
  const echteB = l.bekerTegen; l.bekerTegen = async () => ({ t: { id: "b", naam: "Dubbel" }, thuis: true, soort: "Klassenbeker", ronde: "finale", tijd: nu + 9e5 });
  s2 = (await club()).liga; klopt(s2.tegen.vorige && gevraagd[1] === "Dubbel", "voor een bekerwedstrijd staat de vorige keer er niet");
  const snap = S.get("snap:a"); S.set("snap:a", Object.assign({}, snap, { rivaal: "b" })); l.snapWeg("a"); tm.rivaal = { id: "b", naam: "Dubbel", sinds: nu }; const rv = (await club()).liga.tegen; klopt(rv.naam === "Dubbel" && !rv.vorige, "bij je rivaal staat het er dubbel");
  delete tm.rivaal; S.set("snap:a", snap); l.snapWeg("a"); L.inst = { updates: { "2.2": { uit: 1 } } }; klopt(!(await club()).liga.tegen.vorige, "de vorige keer staat er al voor de update");
  l.vorigeKeer = echteK; l.bekerTegen = echteB; L.ronde = oud.ronde; L.dagen = oud.dagen; l.resMem = {};
}
/* (snel 10) antwoorden op vragen gaan niet elke keer naar de liga; een echte wijziging wel, en een mislukte poging telt niet */
{
  const tm = a.tm, echt = a.naarLiga, S = l.st.m; let n = 0, alle = 0, stuk = false; tm.munten = 5000; tm.vraag = null;
  a.naarLiga = async function(p, b){ if (p === "gebruik") return echt.call(this, p, b); alle++; if (p === "zet"){ n++; if (stuk) throw new Error("even weg"); } return echt.call(this, p, b); };
  const keer = async f => { const m = n; await f(); return n - m; }, op = () => doe(a, "/opstelling", { formatie: tm.formatie === "4-3-3" ? "4-4-2" : "4-3-3" }), fout = async () => { nu += 8000; tm.vraag = null; tm.wachtTot = 0; await vraag(1); return antwoord(false); };
  await op(); n = alle = 0; for (let i = 0; i < 20; i++) await fout(); klopt(n <= 2, "twintig foute antwoorden geven " + n + " verzoeken aan de liga");
  /* het clubobject slaapt tussen twee vragen in en is dan alles uit het geheugen kwijt */
  const slaap = () => { a.stand = undefined; a.standNr = undefined; }; n = 0; for (let i = 0; i < 20; i++){ slaap(); await fout(); } klopt(n <= 2, "slaapt de club tussen de vragen, dan geven twintig antwoorden " + n + " verzoeken aan de liga");
  /* de laatste cijfers gaan mee als de leerling weggaat of de pagina opent, zonder timer en zonder hem als gezien te tellen */
  await fout(); slaap(); n = alle = 0; await doe(a, "/hier", { rest: 1 }); klopt(n === 1 && alle === 1, "bij het weggaan gaan de laatste cijfers niet mee (" + n + " van " + alle + ")"); klopt(await keer(() => doe(a, "/hier", { rest: 1 })) === 0, "bij het weggaan gaan dezelfde cijfers twee keer mee");
  await fout(); klopt(await keer(() => doe(a, "/hier")) === 1, "bij /hier gaan de laatste cijfers niet mee"); await fout(); slaap(); klopt(await keer(() => lees(a, "/lees")) === 1, "bij het openen gaan de laatste cijfers niet mee");
  { const echtT = globalThis.setTimeout; let t = 0; globalThis.setTimeout = (...x) => { t++; return echtT(...x); }; for (let i = 0; i < 5; i++) await fout(); globalThis.setTimeout = echtT; klopt(!t, "na een antwoord loopt er een timer: die houdt de club wakker en dat kost rekentijd"); }
  klopt(await keer(op) === 1 && S.get("snap:a").formatie === tm.formatie, "een nieuwe opstelling komt niet meteen aan");
  const w = Object.keys(tm.tr).sort((x, y) => tm.tr[x] - tm.tr[y])[0], t0 = tm.tr[w]; tm.jobs = []; await fout(); await doe(a, "/upgrade", { wat: "tr." + w }); tm.jobs[0].eind = nu + 1000; klopt(await keer(fout) >= 1 && tm.tr[w] === t0 + 1 && S.get("snap:a").tr[w] === t0 + 1, "een training die klaar is, komt niet meteen aan");
  stuk = true; console.warn = () => {}; await op(); Object.assign(console, stil); stuk = false; klopt(S.get("snap:a").formatie !== tm.formatie, "de storing werd niet nagebootst"); klopt(await keer(fout) === 1 && S.get("snap:a").formatie === tm.formatie, "na een storing blijft de wijziging liggen");
  nu += 5 * 60000 + 1; klopt(await keer(fout) === 1 && await keer(fout) === 0, "na vijf minuten gaan de cijfers niet mee"); klopt(S.get("leer:a") && S.get("eco:a"), "de cijfers voor de docent ontbreken");
  a.naarLiga = echt; tm.vraag = null;
}
/* oude uitslagen met "poule undefined": die tekst gaat nooit naar de pagina, wat er ook bewaard is */
{
  const tm = a.tm; tm.nieuws.unshift({ s: "beker", kerst: true, poule: true, rondeNaam: "poule undefined, ronde 1", tegen: "FC Oud", thuis: true, voor: 1, tegenGoals: 0, u: "w", munten: 5, dag: "2026-12-19-k0", div: 0, m: 0, t: nu });
  console.warn = console.error = () => {}; const t = await (await a.fetch(new Request("https://club/lees?licht=1"))).text(); Object.assign(console, stil);
  klopt(!/undefined/.test(t) && JSON.parse(t).club.nieuws[0].rondeNaam === "poulefase, ronde 1", "poule undefined gaat nog mee"); tm.nieuws.shift();
  l.st.m.set("wed:2026-12-19-k0:0:0", { dag: "2026-12-19-k0", kerst: true, rondeNaam: "poule undefined, ronde 1", ids: ["a", "b"], thuis: {}, uit: {}, sim: {} });
  const w = await (await l.fetch(new Request("https://liga/liga/wedstrijd?dag=2026-12-19-k0&div=0&m=0", { method: "POST", body: "{}" }))).text(); klopt(/poulefase, ronde 1/.test(w) && !/undefined/.test(w), "een oude wedstrijd toont poule undefined");
}
/* (2.3) volg een talent: pas met de update, hij groeit als eerste, en wisselen of kwijtraken kost niets */
{
  const tm = a.tm, L = l.lg, S = l.st.m, R0 = R.jeugdVraagPer; const stilte = async f => { console.warn = console.error = () => {}; const j = await f(); Object.assign(console, stil); return j; };
  const pagina = () => stilte(() => lees(a, "/lees?licht=1")), raak = async () => { nu += 60000; tm.vraag = null; tm.wachtTot = 0; await vraag(1); return antwoord(true); };
  nu = Date.UTC(2027, 1, 22, 9); L.inst = {}; C.zetUpdates({}); L.kerst = L.beker = null; tm.jeugddag = null; tm.talentV = 0; tm.zwakSet = null;
  const maak = (id, kw, pot, extra) => Object.assign({ id, naam: "Talent " + id, rol: "SP", pos: "AAN", kw, pot, jeugd: true, fit: 100, fitT: nu }, extra);
  tm.spelers = tm.spelers.filter(s => !s.jeugd).slice(0, 14).concat(maak("ver", 40, 80), maak("bij", 60, 62), maak("huur", 50, 70, { huur: { club: "X", tot: nu + 90 * DAG } }), maak("vol", 70, 70));
  klopt((await doe(a, "/volgtalent", { id: "bij" })).fout && !("volgt" in (await pagina()).club), "een talent volgen kan al voor 1 maart");
  for (let i = 0; i < R0; i++) await raak(); klopt(tm.spelers.find(s => s.id === "ver").kw === 41, "voor de update groeit niet het talent met de meeste ruimte");
  L.inst = { updates: { "2.3": { aan: 1 } } }; tm.jeugdSeizoen = tm.seizoen; const leeg = (await pagina()).club.volgt; klopt(leeg && !leeg.id && !leeg.uit && !Object.keys(leeg.per).length, "een oude club zonder keuze: " + JSON.stringify(leeg));
  for (const id of ["huur", "vol", tm.spelers[0].id, "weg", "__proto__"]) klopt((await doe(a, "/volgtalent", { id })).fout, "je kunt " + id + " volgen");
  /* wat er al gespeeld is, wordt opgezocht: ook in de beker, en een oude uitslag zonder sp */
  const oud = { dagen: L.dagen, beker: L.bekerDagen }; L.dagen = ["d1", "d2"]; L.bekerDagen = ["b1"]; l.resMem = {};
  S.set("res:d1", { a: { t: 100, tegen: "FC Een", moe: { bij: 3 }, scorers: ["Iemand"] } }); S.set("res:d2", { a: { t: 300, tegen: "FC Drie", sp: { bij: [7, 2, 0, 0, 0] } } }); S.set("bres:b1", { a: { t: 200, tegen: "FC Beker", moe: { bij: 3 }, scorers: ["Talent bij"] } });
  let v = (await doe(a, "/volgtalent", { id: "bij" })).club.volgt; klopt(v.id === "bij" && v.per.bij.m1.tg === "FC Een" && v.per.bij.g1.tg === "FC Beker" && v.per.bij.k0 === 60, "eerste wedstrijd of goal klopt niet: " + JSON.stringify(v));
  tm.talentV = R0 - 1; let j = await raak(); klopt(j.talent && j.talent.naam === "Talent bij" && tm.spelers.find(s => s.id === "ver").kw === 41 && tm.tal.per.bij.v === 1, "het gevolgde talent groeit niet als eerste");
  /* wisselen: de teller loopt door, en niemand groeit extra */
  tm.talentV = 3; await doe(a, "/volgtalent", { id: "ver" }); klopt(tm.talentV === 3 && tm.tal.per.bij, "wisselen kost iets"); await doe(a, "/volgtalent", { id: "bij" });
  const som = () => tm.spelers.filter(s => s.jeugd).reduce((x, s) => x + s.kw, 0), s0 = som(); tm.talentV = 0; for (let i = 0; i < 2 * R0; i++) await raak();
  klopt(som() === s0 + 2 && tm.spelers.find(s => s.id === "bij").kw === 62 && tm.spelers.find(s => s.id === "ver").kw === 42, "de groei in totaal is anders, of hij stopt als het talent volgroeid is"); v = (await pagina()).club.volgt; klopt(!v.id && v.uit === "klaar" && v.naam === "Talent bij", "volgroeid: " + JSON.stringify(v));
  /* zijn eerste goal: een keer in de krant, ook als de club er nog eens over begint */
  await doe(a, "/volgtalent", { id: "ver" }); klopt(!tm.tal.per.ver.g1 && !tm.tal.per.ver.m1, "een talent zonder wedstrijd heeft een begin"); L.dagen = ["d1", "d2", "d3", "d4"]; tm.laatste = "d2"; l.resMem = {};
  const uitslag = (t, g) => ({ a: { t, dag: "x", div: 1, m: 0, ronde: 3, thuis: true, tegen: "FC Vier", voor: g, tegenGoals: 0, u: "w", munten: 0, moe: { ver: 1 }, goals: [], scorers: Array(g).fill("Talent ver"), sp: { ver: [7, g, 0, 0, 0] } } });
  S.set("res:d3", uitslag(400, 0)); S.set("res:d4", uitslag(500, 2)); const div = tm.div, krant = () => (S.get("nws:" + div) || []).filter(n => n.s === "talent");
  v = (await pagina()).club.volgt; klopt(v.per.ver.m1.t === 400 && v.per.ver.g1.t === 500 && krant().length === 1 && /Talent ver van .* tegen FC Vier\.$/.test(krant()[0].tekst), "de eerste goal: " + JSON.stringify([v.per.ver, krant()]));
  delete tm.tal.per.ver.g1; tm.laatste = "d3"; await pagina(); klopt(krant().length === 1, "de eerste goal staat twee keer in de krant");
  /* een speler met een langere loopbaan dan de bewaarde uitslagen: niet doen alsof dit de eerste keer was */
  tm.spelers.push(maak("lang", 50, 80, { car: { w: 30, g: 5, cl: [{ id: "a", n: "Proefclub", t: 55 }] } })); v = (await doe(a, "/volgtalent", { id: "lang" })).club.volgt; klopt(v.per.lang.m1.t === 55 && v.per.lang.g1.t === 0, "een lange loopbaan: " + JSON.stringify(v.per.lang));
  /* een keeper: de eerste keer de nul in plaats van een goal, en een keer in de krant */
  tm.spelers.push(maak("kee", 50, 80, { pos: "KEE", rol: "K" }), maak("oudkee", 50, 80, { pos: "KEE", rol: "K", car: { w: 30, g: 0, cl: [{ id: "a", n: "Proefclub", t: 55 }] } })); await doe(a, "/volgtalent", { id: "kee" });
  const kee = (t, tg) => { const x = uitslag(t, 1); x.a.tegenGoals = tg; x.a.moe = { kee: 1 }; x.a.sp = { kee: [7, 0, 0, 0, 0] }; return x; };
  L.dagen = ["d1", "d2", "d3", "d4", "d5", "d6", "d7"]; tm.laatste = "d4"; S.set("res:d5", kee(600, 2)); S.set("res:d6", kee(700, 0)); S.set("res:d7", kee(800, 0)); l.resMem = {}; const kr0 = krant().length;
  v = (await pagina()).club.volgt; klopt(v.per.kee.m1.t === 600 && v.per.kee.n1.t === 700 && !v.per.kee.g1 && krant().length === kr0 + 1 && krant().some(n => /^Eerste keer de nul! Talent kee|^Eerste keer de nul! Talent Talent kee/.test(n.tekst)), "de keeper: " + JSON.stringify([v.per.kee, krant()]));
  v = (await doe(a, "/volgtalent", { id: "oudkee" })).club.volgt; klopt(v.per.oudkee.nx && !v.per.oudkee.n1, "een keeper met een lange loopbaan: " + JSON.stringify(v.per.oudkee)); await doe(a, "/volgtalent", { id: "lang" });
  /* twee pagina's tegelijk: een wedstrijd telt een keer, ook als de tweede vraagt terwijl de eerste op de liga wacht */
  for (const moment of ["uitslag", "talentgoal", "stand"]){
    L.dagen = ["d7"]; tm.laatste = "d7"; l.resMem = {}; tm.munten = 1000; tm.spelers.push(maak("dub", 50, 80)); await doe(a, "/volgtalent", { id: "dub" }); lg_dub(); L.talGoal = [];
    const echt2 = a.naarLiga, m1 = tm.munten, z1 = tm.zeges || 0; let tweede = null;
    a.naarLiga = async function(p, b){ if (p === moment && !tweede){ tweede = lees(a, "/lees?licht=1"); await new Promise(k => setTimeout(k, 15)); } return echt2.call(this, p, b); };
    console.warn = console.error = () => {}; await lees(a, "/lees?licht=1"); await tweede; Object.assign(console, stil); delete a.naarLiga;
    klopt(tweede && tm.munten - m1 === 100 && (tm.zeges || 0) - z1 === 1, "twee pagina's bij " + moment + ": " + JSON.stringify([!!tweede, tm.munten - m1, (tm.zeges || 0) - z1])); tm.spelers = tm.spelers.filter(s => s.id !== "dub"); delete tm.tal.per.dub;
  }
  function lg_dub(){ const x = uitslag(900, 1); x.a.munten = 100; x.a.dag = "d8"; x.a.moe = { dub: 1 }; x.a.scorers = ["Talent dub"]; x.a.sp = { dub: [7, 1, 0, 0, 0] }; S.set("res:d8", x); L.dagen = ["d7", "d8"]; tm.laatste = "d7"; l.resMem = {}; }
  await doe(a, "/volgtalent", { id: "lang" });
  /* het object sliep en beheer zette 2.3 eerder open: de club weet dat nog, en het gevolgde talent groeit */
  { await pagina(); klopt(tm.upd && tm.upd["2.3"], "de club bewaart het schema niet"); await a.ctx.storage.put("club", tm); C.zetUpdates({}); C.schemaBekend = false; a.tm = undefined; const r = await doe(a, "/volgtalent", { id: "lang" }); klopt(r.club && r.club.volgt.id === "lang", "na het inslapen kun je niemand volgen: " + JSON.stringify(r).slice(0, 80)); a.tm = tm; }
  /* verkocht of verhuurd: vriendelijk een ander, en komt hij terug, dan weet het spel alles nog */
  const terug = tm.spelers.find(s => s.id === "lang"); tm.spelers = tm.spelers.filter(s => s !== terug); v = (await pagina()).club.volgt; klopt(!v.id && v.uit === "weg" && !v.per.lang, "weg: " + JSON.stringify(v)); tm.talentV = R0 - 1; klopt((await raak()).talent, "zonder gevolgd talent groeit er niemand meer");
  tm.spelers.push(terug); klopt((await pagina()).club.volgt.id === "lang", "een teruggekeerd talent wordt niet meer gevolgd");
  L.dagen = oud.dagen; L.bekerDagen = oud.beker; l.resMem = {}; L.inst = {}; C.zetUpdates({});
}
/* Jouw seizoen: het filmpje, en drie rekenvragen die de server narekent */
{
  const Z = await import("./clubbaas-seizoen.js"), tm = a.tm, L = l.lg, S = l.st.m;
  /* de vragen: voor elke soort club drie verschillende, met een antwoord dat klopt met zijn eigen uitleg */
  let lijst = 0; const clubs = [[0, 0, 1, 0, 0], [0, 0, 1, 0, 9], [0, 1, 0, 0, 0], [0, 3, 0, 4, 4], [1, 0, 0, 1, 0], [30, 0, 0, 99, 3], [0, 0, 30, 2, 90], [12, 8, 10, 40, 40], [7, 4, 9, 30, 35], [3, 3, 19, 27, 80], [0, 5, 21, 11, 60], [9, 8, 9, 31, 30]];
  for (const [w, g, v, dv, dt] of clubs) for (let niv = 1; niv <= 4; niv++) for (const plek of [1, 8, 16]) for (const top of [null, { naam: "Jan", g: Math.min(dv, 1) }, { naam: "Jan", g: dv }]){
    const s = { w, g, v, dv, dt, p: 3 * w + g, plek, van: 16, topscorer: top }, q = Z.vragenVan(s, null, niv, lijst++), wie = JSON.stringify([s, niv]);
    klopt(q.length === 3 && new Set(q.map(x => x.v)).size === 3 && new Set(q.map(x => x.th)).size === 3, "geen drie verschillende vragen: " + wie);
    q.forEach(x => klopt(Number.isFinite(x.x) && x.g >= 0 && Z.keur(x, Z.getal(x.g, x.d)) === true && Z.keur(x, x.g + 7) === false && x.u.includes(Z.getal(x.g)) && x.h && !/undefined|NaN|Infinity/.test(x.v + x.u + x.h) && !/\b1 (goals|punten|wedstrijden)\b/.test(x.v), "vraag klopt niet: " + JSON.stringify(x) + wie));
  }
  /* niveau 1 en 2: het antwoord staat niet al in het filmpje of het overzicht (wedstrijden, punten, saldo) */
  for (const [w, g, v, dv, dt] of clubs.slice(7)) for (const niv of [1, 2]){ const p = 3 * w + g; Z.vragenVan({ w, g, v, dv, dt, p, plek: 6, van: 14 }, { top: { naam: "Jan", g: 5 } }, niv, 1).forEach(x => klopt(({ goals: [Math.abs(dv - dt), dv, dt, 5], punten: [p], wedstrijden: [w + g + v, w, g, v] }[x.e] || []).indexOf(x.g) < 0, "het antwoord staat al op het scherm: " + JSON.stringify(x))); }
  klopt(/ = 12,5, en dat is afgerond 13\./.test(JSON.stringify(Z.vragenVan({ w: 5, g: 3, v: 6, p: 18, dv: 40, dt: 18, van: 14, plek: 6 }, { top: { naam: "Jan", g: 5 } }, 3, 0).concat(Z.vragenVan({ w: 5, g: 3, v: 6, p: 18, dv: 40, dt: 18, van: 14, plek: 6 }, { top: { naam: "Jan", g: 5 } }, 3, 1), Z.vragenVan({ w: 5, g: 3, v: 6, p: 18, dv: 40, dt: 18, van: 14, plek: 6 }, { top: { naam: "Jan", g: 5 } }, 3, 2)))), "puntjes achter een getal dat precies uitkomt");
  const q1 = { g: 0.8, x: 22 / 26, d: 1 }, q2 = { g: 1620, x: 1620, d: 0 }; klopt(Z.keur(q1, "0,8") && Z.keur(q1, " 0.85 ") && Z.keur(q1, "0,846") && Z.keur(q1, "0,9") === false && Z.keur(q1, "0,81") === false && Z.keur(q1, "") === null && Z.keur(q1, "acht") === null && Z.keur(q1, "-1") === null && Z.keur(q2, "1.620") && Z.keur(q2, "1620 minuten") && Z.keur(q2, "1,62") === false, "nakijken klopt niet");
  /* een heel seizoen in de liga: het laatste is klaar, een club begon in ronde 3, en de uitslagen per dag zijn deels weg */
  const oud = { sz: L.seizoen, r: L.ronde, d: L.dagen, e: L.einden }, dagen = [1, 2, 3, 4, 5].map(i => "2027-02-0" + i), pad = [[40, 30], [70, 30], [100, 34]];
  const elf = n => Array.from({ length: 11 }, (_, i) => ({ naam: n + i, pos: i ? "MID" : "KEE", kw: 60 })), goal = (k, naam, m, stand, x) => Object.assign({ s: "goal", k, naam, m, stand, pad }, x);
  const wed = (r, ids, s, mom, x) => Object.assign({ ronde: r, gespeeld: r, dag: dagen[r - 1], thuis: { naam: ids[0], k1: "#204ECF", k2: "#fff", stadion: 3 }, uit: { naam: ids[1], k1: "#EA9836", k2: "#fff" }, ids, sim: { score: s, elf: [elf(ids[0]), elf(ids[1])], momenten: mom } }, x);
  const speel = { 3: wed(3, ["a", "z"], [3, 1], [goal(0, "a4", 10, [1, 0]), goal(0, "a4", 88, [2, 0], { sh: "vrij" }), goal(1, "z3", 89, [2, 1]), goal(0, "a5", 90, [3, 1])]), 4: wed(4, ["y", "a"], [0, 1], [goal(1, "a5", 30, [0, 1], { asNaam: "a6" })]), 5: wed(5, ["a", "x"], [2, 2], [goal(0, "a4", 5, [1, 0]), goal(1, "x2", 6, [1, 1]), goal(1, "x2", 7, [1, 2]), goal(0, "a7", 86, [2, 2])]) };
  Object.keys(speel).forEach(r => { S.set("wed:" + dagen[r - 1] + ":1:4", speel[r]); S.set("wed:" + dagen[r - 1] + ":1:5", wed(+r, ["q", "r"], [5, 0], [goal(0, "q1", 1, [1, 0])])); });
  S.delete("res:" + dagen[2]); S.set("res:" + dagen[3], { a: { div: 1, m: 4, ronde: 4 } }); S.set("res:" + dagen[4], { a: { div: 1, m: 4, ronde: 5 } }); S.set("res:" + dagen[0], { q: { ronde: 1 } }); S.set("res:" + dagen[1], { a: { ronde: 2, vrij: true, div: 1, m: 100 } });
  L.seizoen = 2; L.ronde = 0; L.dagen = dagen; L.einden = [{ seizoen: 1, per: { a: { div: 1 } }, dagen }]; l.resMem = {}; C.zetUpdates({}); L.inst = {};
  /* een club die in ronde 2 vrij was, was er toen al */
  const f = (await doe(l, "/liga/seizoenfilm", { id: "a", seizoen: 1 })).film;
  klopt(f.n === 3 && f.eerste === 2 && f.top.naam === "a4" && f.top.g === 3 && f.groot.s.join() === "3,1" && f.groot.k === 0 && f.goals.length === 3 && new Set(f.goals.map(x => x.r)).size === 3 && f.goals[0].film.sh === "vrij" && !("stadion" in f.goals[0].clubs[0]), "het filmpje: " + JSON.stringify(f).slice(0, 400));
  klopt((await doe(l, "/liga/seizoenfilm", { id: "a", seizoen: 2 })).fout, "een filmpje van een seizoen dat nog loopt"); klopt(S.has("film:a:1"), "het filmpje wordt niet bewaard");
  /* zonder zege en zonder goal, en een seizoen van voor deze versie zonder speeldagen erbij */
  const g0 = Z.filmVan([wed(1, ["a", "z"], [0, 2], []), wed(2, ["z", "a"], [1, 0], [])], "a", M.carVanWed); klopt(!g0.groot && !g0.top && !g0.goals.length && g0.beste && g0.dicht.s.join() === "1,0" && g0.dicht.k === 1, "een club zonder goal of zege: " + JSON.stringify(g0));
  /* de keuze van de goals: niet drie keer dezelfde schutter met een vrije trap als er iets anders is */
  { const vr = { sh: "vrij" }, k = Z.filmVan([wed(1, ["a", "z"], [2, 0], [goal(0, "a4", 88, [1, 0], vr), goal(0, "a6", 20, [2, 0])]), wed(2, ["a", "z"], [1, 0], [goal(0, "a4", 89, [1, 0], vr)]), wed(3, ["a", "z"], [1, 0], [goal(0, "a4", 90, [1, 0], vr)]), wed(4, ["a", "z"], [1, 0], [goal(0, "a5", 9, [1, 0])])], "a", M.carVanWed).goals; klopt(k.length === 3 && new Set(k.map(x => x.r)).size === 3 && k.some(x => x.film.naam === "a5") && k.filter(x => x.film.sh === "vrij").length === 2, "de keuze van de goals: " + JSON.stringify(k.map(x => [x.r, x.film.naam, x.film.sh]))); }
  delete L.einden[0].dagen; L.dagen = ["o1", "o2"].concat(dagen); S.set("res:o1", { q: { ronde: 1 } }); S.set("res:o2", { q: { ronde: 2 } }); l.resMem = {}; S.set("res:" + dagen[2], { q: { ronde: 3 } }); klopt((await l.seizoenDagen(1)).join() === dagen.join(), "de speeldagen van een ouder seizoen: " + await l.seizoenDagen(1)); L.einden[0].dagen = dagen;
  /* de leerling: alleen een echt seizoen, het antwoord blijft op de server, en munten een keer */
  tm.geschiedenis = [{ seizoen: 1, div: 1, plek: 4, van: 16, w: 2, g: 1, v: 0, p: 7, dv: 6, dt: 3, topscorer: { naam: "fout", g: 9 }, groot: null }, { seizoen: 3, test: 1, plek: 1 }, { seizoen: 4, plek: 9, van: 9, w: 0, g: 0, v: 0, p: 0, dv: 0, dt: 0 }];
  const haal = (sz, niv) => lees(a, "/seizoen?sz=" + sz + "&niv=" + niv), ant = (i, tekst) => doe(a, "/seizoen-antwoord", { sz: 1, i, tekst });
  for (const sz of [2, 3, 4, "x"]) klopt((await haal(sz, 2)).fout, "een filmpje van seizoen " + sz); klopt((await ant(0, "1")).fout, "antwoorden zonder vraag");
  let j = await haal(1, 1); const v1 = j.vragen.lijst[0].v; klopt(j.film.n === 3 && j.vragen.lijst.length === 3 && !/"(g|x|u|h|juist)":/.test(JSON.stringify(j.vragen)), "het antwoord gaat mee: " + JSON.stringify(j.vragen)); klopt(tm.geschiedenis[0].topscorer.naam === "a4" && tm.geschiedenis[0].groot.voor === 3, "het overzicht en het filmpje noemen een andere topscorer");
  j = await haal(1, 3); klopt(j.vragen.niv === 3 && j.vragen.lijst[0].v !== v1 && !JSON.stringify(tm.szv).includes("999"), "een ander niveau geeft dezelfde vragen");
  const goed = i => Z.getal(tm.szv[1].q[i].g, tm.szv[1].q[i].d), m0 = tm.munten = 1000; tm.dag = { d: C.dagVan(nu), m: R.dagMax };
  klopt((await ant(0, "geen idee")).fout && !tm.szv[1].a.length, "een leeg antwoord telt als kans"); j = await ant(0, goed(0)); klopt(j.goed && j.munten === R.leesGoed && tm.munten === m0 + R.leesGoed && j.vragen.lijst[0].juist && j.vragen.lijst[0].u, "in een keer goed: " + JSON.stringify([j.munten, tm.munten - m0, R.leesGoed, j.vragen]));
  klopt((await ant(0, goed(0))).fout && tm.munten === m0 + R.leesGoed, "twee keer munten voor een vraag"); klopt((await haal(1, 1)).vragen.niv === 3, "halverwege andere vragen");
  j = await ant(1, "999"); klopt(!j.goed && !j.vragen.lijst[1].klaar && j.vragen.lijst[1].h && !j.vragen.lijst[1].juist && j.vragen.lijst[1].waard === R.leesTwee, "geen tweede kans"); a.tm = structuredClone(a.st.m.get("club")); j = await ant(1, goed(1)); klopt(j.goed && j.munten === R.leesTwee, "na het inslapen van de server is de tweede kans weg");
  await ant(2, "999"); j = await ant(2, "998"); klopt(!j.goed && !j.munten && j.vragen.lijst[2].juist && j.club.szv[1] === 3 && a.tm.munten === m0 + R.leesGoed + R.leesTwee, "twee keer fout klopt niet"); klopt((await ant(7, "1")).fout && (await ant(-1, "1")).fout && (await ant("__proto__", "1")).fout, "een vraag die niet bestaat");
  /* meer dan acht seizoenen: ook het oudste filmpje gaat nog open, en een beantwoord seizoen blijft beantwoord */
  { const g1 = a.tm.geschiedenis; a.tm.geschiedenis = g1.concat(Array.from({ length: 11 }, (_, i) => ({ seizoen: 10 + i, div: 1, plek: 3, van: 14, w: 5, g: 3, v: 5, p: 18, dv: 20, dt: 18 }))); for (let i = 10; i <= 20; i++) klopt((await haal(i, 2)).vragen, "geen vragen bij seizoen " + i); j = await haal(1, 2); klopt(j.vragen && j.vragen.lijst.every(x => x.klaar), "seizoen 1 geeft opnieuw munten"); a.tm.geschiedenis = g1; await haal(1, 2); klopt(Object.keys(a.tm.szv).join() === "1", "vragen van een vergeten seizoen blijven staan"); }
  /* de liga is even weg: de vragen gaan gewoon door */
  const echteN = a.naarLiga; a.naarLiga = async () => { throw new Error("proef"); }; delete a.tm.szv; console.warn = () => {}; j = await haal(1, 2); Object.assign(console, stil); a.naarLiga = echteN; klopt(!j.film && j.vragen.lijst.length === 3, "zonder filmpje geen vragen");
  L.seizoen = oud.sz; L.ronde = oud.r; L.dagen = oud.d; L.einden = oud.e; l.resMem = {};
}
/* de noodroute is weg */
klopt((await M.behandel(new Request("https://x/api/clubbaas/klokstatus"), env, new URL("https://x/api/clubbaas/klokstatus"), { id: "" })).status === 401, "klokstatus is nog open");
Date.now = echt;
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("Clubbaas vragen en bewaking: alles klopt (" + n + " controles)"); process.exit(0);
