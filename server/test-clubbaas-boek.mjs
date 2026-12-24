/* Test voor update 2.4 van Clubbaas, zonder server: de tip van je docent, de tussenstappen bij het seizoensdoel en het clubboek.

     node server/test-clubbaas-boek.mjs

   De echte klasse uit clubbaas.js met een nagebootste opslag en een eigen klok. Een heel schooljaar spelen doet test-clubbaas-seizoen.mjs met
   --tot=2027-07-06; die kijkt het clubboek van elke club na. Code 1 als er iets niet klopt. */
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), D = await import("./clubbaas-doel.js"), B = await import("./clubbaas-boek.js"), E = await import("./clubbaas-erelijst.js");
const C = globalThis.CLUBBAAS, R = C.REGELS, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
let nu = Date.UTC(2027, 4, 12, 9); Date.now = () => nu;   /* woensdag 12 mei 2027 */
const DAG = 864e5, objs = {}, BANK = JSON.stringify({ rijen: Array.from({ length: 40 }, (_, i) => ["Vraag " + i, ["goed", "a", "b", "c"], 0, "Uitleg", i % 2 ? "procent" : "breuk", 1 + i % 4, ""]), delen: { procent: "procenten", breuk: "breuken" } });
const env = { ASSETS: { fetch: async q => new Response(/\/stad-vragen\/[a-z]+\.json$/.test(q.url) && !/waarom-/.test(q.url) ? BANK : "{}") }, CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => { await null; return obj(x).fetch(new Request(u, i)); } }) } };
function maak(m){
  let alarm = null;
  return { m, get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)),
    put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); },
    delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => alarm, setAlarm: async t => { alarm = t; },
    list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
}
function obj(x, vers){ const m = objs[x] ? objs[x].st.m : new Map(); if (!objs[x] || vers){ const st = maak(m); objs[x] = new M.Clubbaas({ storage: st, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env); objs[x].st = st; } return objs[x]; }
const doe = (o, p, b) => o.fetch(new Request("https://club" + p, { method: "POST", body: JSON.stringify(b || {}) })).then(r => r.json());
const lees = (o, p) => o.fetch(new Request("https://club" + p)).then(r => r.json());
const a = obj("c:a"), liga = obj("liga"); await doe(a, "/start", { naam: "Proefclub", k1: "#204ECF", k2: "#EA9836", logo: "voetbal", id: "a" });
klopt(a.tm && a.tm.div, "de club is niet gestart");

/* ---------- het schema ---------- */
{
  const u = C.UPDATES.find(x => x.id === "2.4"); klopt(u && C.dagVan(u.t) === "2027-05-10" && C.dagVan(u.t - 1000) === "2027-05-09", "2.4 gaat niet open op maandag 10 mei om middernacht");
  klopt(u.punten.length === 4 && !/[\u2013\u2014]/.test(JSON.stringify(u)), "de punten van 2.4"); klopt(C.UPDATES[C.UPDATES.length - 1] === u, "2.4 staat niet achteraan");
}
/* ---------- de tip ---------- */
{
  const zet = t => doe(liga, "/liga/beheer-inst", { tip: t, origin: "https://test.invalid" });
  const d = await zet({ delen: "reken" }); klopt(d.delen.length === 2 && !(liga.lg.inst.updates || {}).tip, "onderdelen opvragen zet geen tip");
  klopt((await zet({ delen: "topo" })).delen.some(x => x[0] === "eu"), "topografie heeft geen kaarten");
  const j = await zet({ vak: "reken", tp: "procent", reden: "  Vrijdag is <b>de toets</b>  " + "x".repeat(100) }), t = j.inst.updates.tip;
  klopt(t && t.deel === "procenten" && t.reden.length === 80 && !/[<>]/.test(t.reden), "de tip klopt niet " + JSON.stringify(t));
  klopt(C.dagVan(t.tot - 1000) === "2027-05-16" && C.dagVan(t.tot) === "2027-05-17" && C.tipNu(t.tot - 1) && !C.tipNu(t.tot), "de tip vervalt niet op zondag om middernacht");
  klopt((await zet({ vak: "reken", tp: "weg" })).fout && (await zet({ vak: "klei" })).fout && /woord "kut"/.test((await zet({ vak: "reken", reden: "wat een kut vak" })).fout) && C.tipNu().deel === "procenten", "een foute tip komt erdoor");
  { const w = await zet({ vak: "reken", reden: "wat een kut vak" }); klopt(w.toch === 1, "de docent krijgt geen keuze om de tip toch te plaatsen"); const g = await zet({ vak: "reken", tp: "procent", reden: "Toets over de Holocaust", toch: 1 }); klopt(g.inst && g.inst.updates.tip.reden === "Toets over de Holocaust", "toch klaarzetten lukt niet"); }
  const naar = await lees(a, "/lees?licht=1"); klopt(naar.liga.updates.tip && naar.liga.updates.tip.vak === "reken", "de tip komt niet bij de club"); klopt(a.tm.upd && a.tm.upd.tip, "de club onthoudt de tip niet voor na het inslapen");
  klopt(!("tip" in (await doe(liga, "/liga/updates")).updates), "de tip staat op de openbare roadmap");
  /* meedoen levert evenveel op: dezelfde vraag met en zonder tip */
  a.tm.vraag = null; await lees(a, "/vraag?vak=reken&niv=2&deel=procent"); klopt(a.tm.vraag.tp === "procent", "geen vraag over het onderdeel van de tip");
  const v = a.tm.vraag; v.open = undefined; v.her = undefined; v.zwak = undefined; const r = await doe(a, "/antwoord", { token: v.token, keuze: v.g }); klopt(r.goed && r.munten === R.perGoed[v.n], "een vraag bij de tip geeft een ander bedrag: " + r.munten);
  const zo = nu; nu = Date.UTC(2027, 4, 16, 18); const z = (await zet({ vak: "ned" })).inst.updates.tip; klopt(C.dagVan(z.tot - 1000) === "2027-05-23" && !z.deel && !z.reden, "op zondag gezet: niet tot de zondag erna"); nu = zo;
  C.zetUpdates({ "2.4": { uit: 1 }, tip: z }); klopt(!C.tipNu(), "een tip zonder update 2.4"); C.zetUpdates(liga.lg.inst.updates);
  klopt(!(await zet({ weg: 1 })).inst.updates.tip && !C.tipNu(), "de tip gaat niet weg");
}
/* ---------- de tussenstappen ---------- */
const club = k => ({ seizoen: 3, munten: 0, nieuws: [], doel: { seizoen: 3, k }, dit: { seizoen: 3, goals: {} } });
C.DOELEN.forEach(([k, , , totaal]) => {
  const tm = club(k); D.zetStappen(C, tm, nu); const d = tm.doel;
  klopt(d.st.length === 3 && d.st.some(s => s.s === "goed") && d.st.reduce((x, s) => x + s.m, 0) + d.rest === totaal, k + ": samen niet " + totaal);
  klopt(d.rest >= totaal / 2, k + ": het doel zelf is te weinig waard");
  /* de laatste van een divisie: ruim twintig goals, zeventien punten */
  klopt(d.st.every(s => s.n <= { goed: 70, goals: 21, punten: 17 }[s.s]), k + ": een club onderaan haalt de stappen niet");
  tm.dit.goed = 1000; tm.dit.dv = 100; tm.dit.pt = 60; klopt(D.stappenKlaar(tm, nu).length === 3 && D.stappenKlaar(tm, nu).length === 0 && tm.munten + d.rest === totaal, k + ": dubbel of te weinig betaald");
  tm.dit = { seizoen: 3, goals: {} }; klopt(D.doelUit(tm).st.every(s => s.ok && s.h === s.n), k + ": een gehaalde stap gaat verloren");
  /* wie met een week te gaan begint, krijgt lagere stappen */
  const laat = club(k); D.zetStappen(C, laat, Date.UTC(2027, 5, 28)); klopt(laat.doel.st.every((s, i) => s.n < d.st[i].n && s.n > 0), k + ": laat begonnen, zelfde stappen");
});
for (const [van] of C.DOELEN) for (const [naar] of C.DOELEN) for (const af of [1, 2, 3]){
  const tm = club(van); D.zetStappen(C, tm, nu); tm.dit.goed = 100; if (af > 1) tm.dit.dv = 50; if (af > 2) tm.dit.pt = 50; D.stappenKlaar(tm, nu); const had = tm.munten, oud = tm.doel;
  tm.doel = { seizoen: 3, k: naar }; D.zetStappen(C, tm, nu, oud); klopt(tm.doel.st.filter(s => s.ok).length === af, van + " naar " + naar + ": een stap raakt kwijt"); D.stappenKlaar(tm, nu); klopt(tm.munten === had || af < 3, "opnieuw betaald");
  tm.dit = { seizoen: 3, goals: {}, goed: 100, dv: 50, pt: 50 }; D.stappenKlaar(tm, nu); klopt(tm.munten + tm.doel.rest === Math.max(C.doel(naar)[3], had), van + " naar " + naar + " na " + af + ": samen " + (tm.munten + tm.doel.rest));
}
{ /* via de server: kiezen, vragen beantwoorden, een oud doel halverwege */
  const tm = a.tm; liga.lg.seizoen = 3; tm.seizoen = 3; tm.dit = null; tm.szRonde = null; tm.doel = null; tm.vraag = null; tm.doelWinter = "";
  let j = await doe(a, "/doel", { k: "handhaven" }); klopt(j.club.doel.st.length === 3 && j.club.doel.rest === 60, "kiezen geeft geen stappen");
  tm.dit = { seizoen: 3, goals: {}, groot: null, goed: 39 }; const m0 = tm.munten; tm.wachtTot = 0; await lees(a, "/vraag?vak=ned&niv=1"); const v = tm.vraag; v.open = undefined;
  j = await doe(a, "/antwoord", { token: v.token, keuze: v.g }); klopt(j.doelStap && j.doelStap.n === 40 && tm.munten - m0 >= 20 + j.munten && j.club.doel.st[0].ok && j.club.nieuws.some(x => x.s === "doelstap"), "het veertigste goede antwoord geeft geen stap " + JSON.stringify(j.doelStap));
  tm.doel = { seizoen: 3, k: "boven", t: nu }; tm.szRonde = { seizoen: 3, r: 9 }; j = await lees(a, "/lees?licht=1"); klopt(a.tm.doel && !a.tm.doel.st && j.club.doel.k === "boven", "een doel dat halverwege al liep, verandert");
}
{ /* wisselen na een vakantie: wat je al had, telt door; hetzelfde doel aanklikken verandert niets */
  const zo = nu, tm = a.tm; nu = Date.UTC(2027, 4, 16, 9); tm.testWelkom = ""; delete tm.welkom; delete tm.doelWinter; tm.doel = null; tm.dit = { seizoen: 3, goals: {}, groot: null, goed: 58, dv: 9, pt: 7 }; tm.szRonde = { seizoen: 3, r: 3 };
  tm.doel = { seizoen: 3, k: "promotie", t: 1 }; D.zetStappen(C, tm, Date.UTC(2027, 4, 12)); const b0 = JSON.stringify(tm.doel);
  klopt(a.publiek().doelWinter, "op 16 mei is er geen keuze na de vakantie"); let j = await doe(a, "/doel", { k: "promotie" });
  klopt(JSON.stringify(tm.doel) === b0 && !tm.doelWinter && j.club.doel.st.map(s => s.h).join() === "58,9,7", "hetzelfde doel aanklikken verandert iets " + JSON.stringify(tm.doel));
  j = await doe(a, "/doel", { k: "boven" }); klopt(tm.doelWinter && j.club.doel.st.map(s => s.h + "/" + s.n).join() === "50/50,9/12,7/8" && j.club.doel.st[0].ok && j.club.doel.st.every(s => !s.na), "wisselen na de vakantie: " + JSON.stringify(j.club.doel.st));
  /* voor het eerst een doel na de vakantie: vanaf nu, en de tekst zegt dat */
  delete tm.doelWinter; tm.doel = null; j = await doe(a, "/doel", { k: "handhaven" }); klopt(j.club.doel.st.every(s => s.h === 0 && s.na), "voor het eerst een doel, halverwege: " + JSON.stringify(j.club.doel.st));
  klopt(C.doelStapTekst("goals", 2, 1) === "nog 2 goals erbij" && C.doelStapTekst("punten", 1, 1) === "nog 1 punt erbij" && C.doelStapTekst("goed", 9, 1) === "nog 9 goede antwoorden erbij" && C.doelStapTekst("punten", 8) === "8 punten in de stand", "de tekst van een stap");
  tm.dit.dv += 8; D.stappenKlaar(tm, nu); klopt(tm.nieuws[0].s === "doelstap" && tm.nieuws[0].na === 1, "het nieuws weet niet dat de stap later begon"); nu = zo;
}
{ /* pas na de zomer terug: de laatste ronde van seizoen 3 en de eerste van seizoen 4 komen in een keer binnen */
  const zo = nu, tm = a.tm, lg = liga.lg, was = structuredClone([tm, lg]); nu = Date.UTC(2027, 7, 31, 11);
  const r = (dag, ronde, v, t, u) => ({ m: 0, div: tm.div, ronde, t: Date.parse(dag + "T10:00:00Z"), u, voor: v, tegenGoals: t, tegen: "X", thuis: true, munten: 100, scorers: v ? ["Jan Jansen"] : [], moe: {}, goals: [], kaarten: {} });
  for (const metDagen of [true, false]){
    lg.seizoen = 4; lg.ronde = metDagen ? 1 : 0; lg.dagen = ["2027-07-01", "2027-07-03", "2027-08-31"]; lg.einden = [{ seizoen: 3, per: { a: { div: tm.div, plek: 9, van: 14, w: 1, g: 1, v: 24, p: 4, dv: 7, dt: 50 } }, dagen: metDagen ? ["2027-07-01", "2027-07-03"] : undefined }];
    liga.st.m.set("res:2027-07-03", { a: r("2027-07-03", 26, 0, 2, "v") }); liga.st.m.set("res:2027-08-31", { a: r("2027-08-31", 1, 4, 0, "w") }); liga.res = {};
    tm.seizoen = 3; tm.laatste = "2027-07-01"; tm.szRonde = { seizoen: 3, r: 25 }; tm.geschiedenis = []; tm.dit = { seizoen: 3, goals: { "Piet": 3 }, groot: null, goed: 10, dv: 7, pt: 4 }; tm.doel = { seizoen: 3, k: "handhaven", t: 0 }; D.zetStappen(C, tm, Date.UTC(2027, 4, 11)); tm.nieuws = [];
    const j = await lees(a, "/lees?licht=1"), w = metDagen ? "" : " (zonder speeldagen bij de eindstand)";
    klopt(!tm.doel.st.some(s => s.ok) && !j.club.nieuws.some(x => x.s === "doelstap"), "goals van seizoen 4 betalen een stap van seizoen 3" + w); klopt(tm.geschiedenis[0].topscorer.naam === "Piet", "de topscorer van seizoen 3" + w);
    klopt(tm.seizoen === 4 && tm.dit.seizoen === 4 && tm.dit.dv === 4 && tm.dit.pt === 3 && tm.dit.goals["Jan Jansen"] === 1 && tm.szRonde.seizoen === 4 && tm.szRonde.r === 1 && !tm.ditNa, "de eerste ronde van seizoen 4 telt niet mee" + w + " " + JSON.stringify([tm.dit, tm.szRonde, tm.ditNa]));
    const d = await doe(a, "/doel", { k: "handhaven" }); klopt(d.club.doel.st.map(s => s.h).join() === "0,4,3", "de stappen van seizoen 4 missen ronde 1" + w);
  }
  liga.st.m.delete("res:2027-07-03"); liga.st.m.delete("res:2027-08-31"); liga.res = {}; Object.keys(tm).forEach(k => { delete tm[k]; }); Object.assign(tm, was[0]); Object.keys(lg).forEach(k => { delete lg[k]; }); Object.assign(lg, was[1]); nu = zo;
}
/* ---------- het clubboek ---------- */
const kop = (naam, bot) => ({ naam, k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal", bot }), LIJN = ["KEE", "VER", "VER", "VER", "VER", "MID", "MID", "MID", "AAN", "AAN", "AAN"];
const elf = (v, kw) => LIJN.map((pos, i) => ({ naam: v + " Speler" + i, pos, kw }));
/* goals: lijst van [minuut, kant] */
function wed(r, k, goals, o){
  const s = [0, 0], mom = goals.map(([m, z]) => { s[z]++; return { m, s: "goal", k: z, naam: (z === k ? "Eigen" : "Ander") + " Speler" + (8 + m % 3), stand: s.slice() }; }), e = [elf("Eigen", 65), elf("Ander", 65 + ((o && o.sterk) || 0))];
  return { dag: "2027-05-" + String(10 + r), ronde: r, gespeeld: nu + r * DAG, ids: k ? ["b", "a"] : ["a", "b"], thuis: kop(k ? "Ander" : "Eigen"), uit: kop(k ? "Eigen" : "Ander"), sim: { score: s, momenten: mom, elf: k ? [e[1], e[0]] : e, bank: [[], []] } };
}
{
  const p = (g, k, o) => { const w = wed(1, k || 0, g, o); return B.wedPunt(w, k || 0); };
  klopt(p([[10, 1], [20, 1], [50, 0], [60, 0], [70, 0]]).soort === "terug" && p([[10, 1], [20, 1], [50, 0], [60, 0], [70, 0]]).diep === "0-2", "een comeback wordt niet herkend");
  klopt(p([[89, 0]]).soort === "laat" && p([[10, 0]], 0, { sterk: 5 }).soort === "stunt" && p([[1, 0], [2, 0], [3, 0], [4, 0]]).soort === "ruim" && p([[1, 1]], 1).soort === "zege" && p([[5, 1], [9, 0]]).soort === "gelijkterug" && p([[5, 1]]).soort === "verlies" && p([]).soort === "gelijk", "de soort wedstrijd klopt niet");
  klopt(p([[89, 0]]).p > p([[5, 1], [9, 0]]).p && p([]).p > p([[5, 1]]).p && p([[10, 0]]).p > p([[1, 1], [2, 1], [3, 0], [4, 0]]).p, "winst gaat niet voor gelijk en gelijk niet voor verlies");
  const alle = [p([[1, 1], [2, 0], [3, 0]]), p([[89, 0]]), p([[1, 0]], 0, { sterk: 5 }), p([[1, 0], [2, 0], [3, 0], [4, 0]]), p([[1, 0], [2, 0], [3, 0], [4, 1], [5, 1], [6, 0]]), p([[1, 0]]), p([[1, 1], [2, 0]]), p([]), p([[1, 1]])];
  alle.forEach(w => { const t = B.wedKop(w, "Club X", "Club Y") + " " + B.wedTekst(w, "Club X", "Club Y", true, 3); klopt(!/undefined|NaN|[\u2013\u2014]/.test(t) && /\.$/.test(t), "tekst van een wedstrijd: " + t); });
}
{
  const weds = Array.from({ length: 7 }, (_, i) => wed(i + 1, i % 2, i === 4 ? [[10, 1], [30, 1], [60, 0], [80, 0], [88, 0]] : [[20, i % 2]])).concat([{ vrij: true, ids: ["a"] }]), s = B.boekSeizoen(weds, "a", M.carVanWed);
  klopt(s.n === 7 && s.mooi.r === 5 && s.mooi.goals.length === 5 && s.rec.sp["Eigen Speler0"][0] === 7, "een seizoen voor het boek klopt niet"); klopt(!B.boekSeizoen([], "a", M.carVanWed).mooi, "leeg seizoen");
  const twee = B.samenRec([s.rec, null, s.rec]); klopt(twee.sp["Eigen Speler1"][0] === 14 && twee.sp["Eigen Speler1"][5] === s.rec.sp["Eigen Speler1"][5] && s.rec.sp["Eigen Speler1"][0] === 7, "seizoenen samen tellen verkeerd"); klopt(B.samenRec([null]) === null, "geen seizoenen");
  const u = E.erelijstUit(twee, [], [], true); klopt(u.elf.filter(Boolean).length === 11 && u.min === 5, "geen elf"); klopt(E.erelijstUit(B.samenRec([B.boekSeizoen(weds.slice(0, 2), "a", M.carVanWed).rec]), [], [], true, 1).elf.filter(Boolean).length === 11, "een late club heeft geen elf");
  const vk = B.boekVakken({ reken: { n: 30, o: [["procent", "procenten", 2], ["breuk", "breuken", 1]] }, ned: { n: 4, o: [["sp", "spelling", 0]] }, eng: { n: 0, o: [] } }); klopt(vk.length === 2 && vk[0].goed[0] === "procenten" && vk[1].bezig[0] === "spelling", "de vakken in het boek");
}
{ /* via de server: dicht, een club die laat begon, bewaren, en na de zomer hetzelfde boek */
  nu = Date.UTC(2027, 6, 5, 9); const tm = a.tm; tm.seizoen = 4; tm.geschiedenis = []; klopt((await lees(a, "/boek")).fout && !a.publiek().boeken.length, "een boek zonder seizoen 3");
  const lg = liga.lg; lg.seizoen = 4; lg.einden = [{ seizoen: 3, per: { a: { div: 2 } }, dagen: Array.from({ length: 7 }, (_, i) => "2027-05-" + (11 + i)) }];
  for (let i = 0; i < 7; i++){ const w = Object.assign(wed(i + 1, i % 2, [[20, i % 2]]), { div: 2 }); w.dag = "2027-05-" + (11 + i); liga.st.m.set("wed:" + w.dag + ":2:0", w); liga.st.m.set("res:" + w.dag, { a: { m: 0, div: 2, ronde: i + 1 } }); }
  tm.geschiedenis = [{ seizoen: 3, div: 2, plek: 2, van: 14, w: 7, g: 0, v: 0, p: 21, dv: 7, dt: 0, naam: "Proefclub", galaLijst: [{ k: "schoen", naam: "Eigen Speler8", mijn: true }], doel: { k: "boven", ok: true, m: 250, st: 120 } }];
  tm.bekers = [{ soort: "klassen", nr: 9, seizoen: 3 }, { soort: "kerst", seizoen: 1, plek: 2 }, { soort: "klassen", nr: 20, seizoen: 4 }]; tm.boekFoto = { "2026-2027": { goed: 321, kent: { reken: { n: 30, o: [["procent", "procenten", 2]] } } } }; tm.goedTotaal = 999;
  klopt(a.publiek().boeken.join() === "2026-2027", "het boek staat niet op de erelijst");
  const b = (await lees(a, "/boek")).boek; klopt(b.begon === 3 && b.eerste === 1 && b.seizoenen.length === 1 && b.samen.n === 7 && b.goed === 321 && b.heel, "het boek van een late club " + JSON.stringify(b).slice(0, 300));
  klopt(b.prijzen.map(p => p.titel).join("|").match(/^Tweede plek in de .*\|Klassenbeker 9 gewonnen\|Kerstbeker: 2e plek\|Gouden Schoen: Eigen Speler8$/), "de prijzen: " + b.prijzen.map(p => p.titel).join("|")); klopt(b.elf.elf.filter(Boolean).length === 11 && b.mooi.sz === 3 && b.vakken[0].goed[0] === "procenten", "elf, wedstrijd of vakken");
  tm.naam = "Andere naam"; tm.boekFoto = {}; await a.bewaarClub(false); const c = obj("c:a", true); klopt(JSON.stringify((await lees(c, "/boek?jaar=2026-2027")).boek) === JSON.stringify(b), "het boek verandert na de zomer"); klopt((await lees(c, "/boek?jaar=2027-2028")).fout, "een boek van een jaar dat nog loopt");
  klopt(!("ids" in b.mooi) && !("w" in b.mooi), "het kenmerk van een club gaat mee naar de pagina");
  /* de docent haalt een naam weg: ook uit een boek dat al bewaard is, uit de geschiedenis en uit het boek van een tegenstander */
  c.tm.naam = "Proefclub"; klopt((await doe(c, "/beheer-zet", { naam: "Nette Club", vast: true })).ok && c.tm.geschiedenis[0].naam === "Nette Club", "de naam verandert niet");
  const net = (await lees(c, "/boek")).boek; klopt(net.naam === "Nette Club" && net.seizoenen[0].naam === "Nette Club" && !/Proefclub/.test(JSON.stringify(net)), "de weggehaalde naam staat nog in het boek");
  const w0 = B.boekSeizoen([wed(1, 1, [[20, 1]])], "a", M.carVanWed), van = (o, n) => [{ i: "b", o, n }], leeg = { naam: "X", seizoenen: [], mooi: w0.mooi };
  const eerst = B.boekUit(leeg, "a", []), na = B.boekUit(leeg, "a", van("Ander", "De Buren")); klopt(/Ander/.test(eerst.mooi.kop + eerst.mooi.tekst) && !/Ander\b/.test(na.mooi.kop + na.mooi.tekst + na.mooi.clubs[0].naam) && /De Buren/.test(na.mooi.kop), "de naam van een tegenstander: " + na.mooi.kop);
  klopt(B.boekUit(leeg, "a", [{ i: "c", o: "Ander", n: "Fout" }]).mooi.clubs[0].naam === "Ander", "een andere club met dezelfde naam verandert mee");
  await doe(liga, "/liga/uit", { id: "a" }); klopt(![...liga.st.m.keys()].some(k => k.startsWith("boek:a:")), "na het weggaan blijft er een boek staan");
}
console.log(fouten.length ? "Niet goed:\n- " + fouten.join("\n- ") : "Update 2.4: alles klopt (" + n + " controles)"); process.exit(fouten.length ? 1 : 0);
