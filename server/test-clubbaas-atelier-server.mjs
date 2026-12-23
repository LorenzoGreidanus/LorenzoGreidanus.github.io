/* Test voor update 2.1 met de echte klasse Clubbaas en een nagebootste opslag, zonder server:

     node server/test-clubbaas-atelier-server.mjs

   Loopt na: opslaan en betalen via /kleding, /ontwerpen, wat een klasgenoot krijgt, dat oude wedstrijden hun oude logo houden, dat een club
   die niets doet dezelfde berichten stuurt, en dat er niets nieuws door komt zolang de update dicht is. */
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), C = globalThis.CLUBBAAS, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
let nu = Date.UTC(2027, 0, 6, 9); Date.now = () => nu;
const objs = {}, env = { CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => obj(x).fetch(new Request(u, i)) }) } };
function obj(x){
  if (!objs[x]){
    const m = new Map(), storage = { m, get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)),
      put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); }, delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => null, setAlarm: async () => {},
      list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
    objs[x] = new M.Clubbaas({ storage, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env); objs[x].st = storage;
  }
  return objs[x];
}
/* langs dezelfde weg als de site: behandel() met een ingelogde leerling */
const api = (id, pad, body) => { const u = new URL("https://x/api/clubbaas" + pad); return M.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id, lokaal: true, school: false, magDoor: async () => true }).then(r => r.json()); };
await api("a", "/start", { naam: "FC Zeedijk", k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" }); await api("b", "/start", { naam: "De Kade", k1: "#F26749", k2: "#14224C", logo: "anker" });
const club = naam => Object.values(objs).filter(o => o.tm && o.tm.naam === naam)[0], A = club("FC Zeedijk"), B = club("De Kade"), L = obj("liga"); klopt(A && B, "de clubs zijn niet gestart"); A.tm.munten = 1000; await A.bewaarClub(true);
const P = ["#204ECF", "#FBF6F1", "#EA9836", "#14224C"], EMB = { pal: P, e: { s1: { id: "wolf" }, lint: { st: "banderol" } } }, tn = () => { const t = JSON.parse(JSON.stringify(A.tm.tenues)); Object.assign(t.thuis, { patroon: "camo", schaal: 150, k3: "#F26749" }); return t; };

/* ---------- dicht (13 januari) ---------- */
klopt(!C.atelierOpen(), "het atelier is te vroeg open");
klopt((await api("a", "/kleding", { atelier: 1, tenues: tn(), embleem: EMB })).fout && (await api("a", "/ontwerpen")).fout, "het atelier werkt al voor 8 januari");
{ const j = await api("a", "/kleding", { tenues: tn(), logo: "voetbal", vorm: "schild", letters: "", embleem: EMB, ster: { st: "uit" }, stoelen: "club" }); klopt(j.club && !j.club.embleem && !j.club.emb && !j.club.px && !C.tenueIsNieuw(j.club.tenues.thuis) && !A.tm.ster && !A.tm.stoelen, "via het oude scherm komt er toch iets nieuws in: " + JSON.stringify(j).slice(0, 200)); }
const deel = L.lg.divs[A.tm.div], kort = o => JSON.stringify(o), voor = kort((await api("b", "")).liga.clubs.filter(x => x.naam === "FC Zeedijk")[0]);
klopt(voor.indexOf('"emb"') < 0 && voor.indexOf('"px"') < 0, "een club die niets deed, stuurt nieuwe velden mee");
/* een oefenwedstrijd met het oude logo */
const oefen = async () => { const bot = (await api("a", "")).liga.clubs.filter(x => x.bot)[0], j = await api("a", "/oefen", { plek: bot.plek, naam: bot.naam }); const k = [...L.st.m.keys()].filter(x => x.startsWith("owed:")); return { j, k }; };
A.tm.oefen = null; const w1 = await oefen(); klopt(w1.k.length === 1, "de oefenwedstrijd is niet gespeeld: " + (w1.j.fout || w1.k.length)); const oudWed = () => L.st.m.get(w1.k[0]);
const oudKop = kort(oudWed() && oudWed().thuis); klopt(oudWed() && !oudWed().thuis.emb, "de oude wedstrijd heeft al een embleem");

/* ---------- open: eerder in beheer, en dan vanzelf op 8 januari ---------- */
L.lg.inst = Object.assign(L.lg.inst || {}, { updates: { "2.1": { aan: 1 } } }); await L.bewaarLiga(); C.zetUpdates({});
const M0 = A.tm.munten; /* het oude scherm rekende net 60 munten voor het startlogo; dat doet het nu al zo */
{ const j = await api("a", "/kleding", { atelier: 1, tenues: tn(), embleem: EMB, gezien: 300 }); klopt(j.club && j.kosten === 300, "de club vraagt niet na of de update in beheer al open is, of de prijs klopt niet: " + kort(j).slice(0, 160)); klopt(j.club && j.club.munten === M0 - 300 && j.club.embleem.e.s1.id === "wolf" && j.club.emb.n === "FC Zeedijk" && j.club.px.t.schaal === 150, "wat de pagina terugkrijgt klopt niet"); }
{ const x = (await api("b", "")).liga.clubs.filter(y => y.naam === "FC Zeedijk")[0], eigen = (await api("b", "")).club; klopt(x.emb && x.emb.p.join() === P.join() && x.emb.e.lint.st === "banderol", "de klasgenoot krijgt het embleem niet"); klopt(!("emb" in eigen) && !("px" in eigen) && !("embleem" in eigen), "de club van de klasgenoot kreeg zelf nieuwe velden"); }
{ nu += 864e5; A.tm.oefen = null; L.lg.oefen = {}; const w2 = await oefen(), nieuw = w2.k.filter(k => k !== w1.k[0])[0], w = nieuw && L.st.m.get(nieuw); klopt(w && w.thuis.emb && w.thuis.px.t.k3 === "#F26749", "een nieuwe wedstrijd heeft het embleem niet: " + (w2.j.fout || "")); }
klopt(!oudWed() || kort(oudWed().thuis) === oudKop, "de oude wedstrijd kreeg een ander uiterlijk"); klopt(JSON.parse(oudKop).logo === "voetbal", "het oude logo is weg uit de oude wedstrijd");
{ const m1 = A.tm.munten, j = await api("a", "/kleding", { atelier: 1, embleem: null }); klopt(j.club && !j.club.emb && j.kosten === 0 && j.club.logo === "voetbal" && !("embleem" in A.tm), "terug naar het oude logo kost munten of laat iets achter"); const k = await api("a", "/kleding", { atelier: 1, embleem: EMB }); klopt(k.kosten === 0 && k.club.munten === m1, "gekocht blijft niet gekocht"); }
klopt((await api("a", "/kleding", { atelier: 1, embleem: { pal: P, e: { lint: { st: "boog", bron: "eigen", eigen: "kutclub" } } } })).fout, "een scheldwoord in het lint"); klopt((await api("a", "/kleding", { atelier: 1, embleem: { pal: P, e: {}, x: "y".repeat(5000) } })).fout, "een te groot embleem");
{ const j = await api("a", "/kleding", { atelier: 1, embleem: { pal: P, e: { svg: "<svg onload=alert(1)>", s1: { id: "wolf", html: "<b>" } }, html: "<b>" } }); klopt(j.club && kort(A.tm).indexOf("<") < 0 && kort(j.club).indexOf("onload") < 0, "html komt in de opslag"); }
{ let j; for (let i = 0; i < 6; i++) j = await api("a", "/ontwerpen", { actie: "bij", ontwerp: { tenues: tn(), embleem: i % 2 ? EMB : null } }); klopt(j.ontwerpen && j.ontwerpen.length === 6 && (await api("a", "/ontwerpen", { actie: "bij", ontwerp: { tenues: tn() } })).fout, "zes ontwerpen: " + kort(j).slice(0, 120)); const l = (await api("a", "/ontwerpen")).ontwerpen; j = await api("a", "/ontwerpen", { actie: "weg", id: l[1].id }); klopt(j.ontwerpen.length === 5 && kort(A.tm).indexOf("ontwerpen") < 0 && (await api("b", "/ontwerpen")).ontwerpen.length === 0, "weghalen, of de ontwerpen staan in de club zelf"); klopt((await api("a", "/ontwerpen")).ontwerpen.every(x => C.tenueIsNieuw(x.tenues.thuis)), "een ontwerp verliest zijn nieuwe velden"); }

/* ---------- een duur oud logo via een embleem ---------- */
await api("b", "/kleding", { atelier: 1, embleem: { pal: P, e: { s1: { id: "ster" } } }, logo: "leeuw", vorm: "ster:stralen" }); { const m = B.tm.munten, j = await api("b", "/kleding", { atelier: 1, embleem: null }); klopt(j.club && j.club.logo === "anker" && C.vormOk(B.tm.vorm) === "schild" && B.tm.munten === m && kort(B.tm.bezit || []).indexOf("leeuw") < 0, "een duur oud logo is via een embleem gratis: " + j.club.logo + " " + B.tm.vorm); }
klopt((await api("a", "/kleding", { atelier: 1, stadionNaam: { toString: 1 } })).fout && (await api("a", "/ontwerpen", { actie: { toString: 1 } })).ontwerpen, "een rare opdracht geeft geen nette melding");
/* ---------- beheer: eigen tekst zien en weghalen ---------- */
{ const T = { pal: P, e: { lint: { st: "boog", bron: "eigen", eigen: "Sinds altijd nu" } } }; await api("a", "/kleding", { atelier: 1, embleem: T }); await api("a", "/ontwerpen", { actie: "bij", ontwerp: { tenues: tn(), embleem: T } });
  const lijst = async () => { const r = await (await L.fetch(new Request("https://liga/liga/beheer-lijst", { method: "POST", body: "{}" }))).json(); return r.divs.flatMap(d => d.clubs); }, zet = async o => (await A.fetch(new Request("https://club/beheer-zet", { method: "POST", body: kort(o) }))).json();
  /* een oefenwedstrijd en de krant bewaren een kopie van het embleem */
  nu += 864e5; A.tm.oefen = null; L.lg.oefen = {}; const w3 = await oefen(), kopie = w3.k.map(k => L.st.m.get(k)).filter(w => kort(w).indexOf("Sinds altijd nu") > 0); klopt(kopie.length === 1, "de oefenwedstrijd bewaart het embleem niet"); { const k = (await L.st.get("krant:" + A.tm.div)) || []; k.unshift({ id: "proef1", soort: "verslag", kop: "Proef", intro: "", tekst: [], t: nu, clubs: [kopie[0] && kopie[0].thuis, { naam: "De Kade" }], score: [1, 0] }); await L.st.put("krant:" + A.tm.div, k); }
  const krant = async () => kort(await api("b", "/krantnu?div=" + A.tm.div)); klopt((await krant()).indexOf("Sinds altijd nu") > 0, "de proef in de krant ontbreekt");
  const c1 = (await lijst()).filter(x => x.naam === "FC Zeedijk")[0]; klopt(c1 && c1.embleemTekst === "Sinds altijd nu", "beheer ziet de eigen tekst niet: " + kort(c1).slice(0, 200)); klopt((await lijst()).filter(x => x.naam === "De Kade")[0].embleemTekst === "", "een club zonder eigen tekst");
  const z = await zet({ embleemTekst: "" }); klopt(z.wat && z.wat.join() === "embleem" && z.club.embleemTekst === "" && z.club.emb, "weghalen lukt niet: " + kort(z).slice(0, 200)); klopt(kort(A.tm.embleem).indexOf("Sinds") < 0 && kort((await lijst()).filter(x => x.naam === "FC Zeedijk")[0]).indexOf("Sinds") < 0 && kort((await api("b", "")).liga).indexOf("Sinds") < 0 && kort((await api("a", "/ontwerpen")).ontwerpen).indexOf("Sinds") < 0, "de tekst staat nog ergens"); klopt((await zet({ embleemTekst: "" })).wat.length === 0, "twee keer weghalen");
  const schoon = async wanneer => { const b = kort(await api("b", "")), kr = await krant(), wed = kort(await api("a", "/oefen?sl=" + encodeURIComponent(w3.k.filter(k => L.st.m.get(k) === kopie[0] || kort(L.st.m.get(k)) === kort(kopie[0]))[0].slice(5)))); klopt(kr.indexOf('"proef1"') > 0 && (b + kr + wed).indexOf("Sinds") < 0 && b.indexOf("embWeg") < 0 && kr.indexOf("embWeg") < 0 && wed.indexOf('"thuis"') > 0, "de tekst gaat " + wanneer + " nog mee met de krant of een oude wedstrijd: " + kr.slice(0, 100) + wed.slice(0, 60)); }; await schoon("na het weghalen");
  klopt((await api("a", "/kleding", { atelier: 1, embleem: T })).fout && !(await api("b", "/kleding", { atelier: 1, embleem: T })).fout && kort((await api("a", "")).liga.clubs.filter(x => x.naam === "De Kade")).indexOf("Sinds") > 0, "de leerling zet de tekst meteen terug, of een andere club raakt hem ook kwijt"); await api("b", "/kleding", { atelier: 1, embleem: null });
  /* na het inslapen kennen de liga en de klasgenoot de lijst nog */
  klopt(((await L.st.get("embweg")) || []).some(x => x.t === "Sinds altijd nu") && (((await B.st.get("club")) || {}).embLijst || []).length === 1, "de lijst met weggehaalde teksten is na het inslapen weg");
  await api("a", "/kleding", { atelier: 1, embleem: EMB }); }
/* ---------- de schermen van de aanloop (trailer, indeling, slotdag) ---------- */
{ const H = await import("./clubbaas-hype.js"), s = L.st.m.get("snap:" + A.tm.id); klopt(s && s.px && kort(H.kopje(s).px) === kort(s.px), "het patroon in de trailer en bij de huldiging mist de derde kleur of de grootte"); klopt(s && s.emb && H.kopje(s).emb && !("emb" in JSON.parse(kort(H.kopje({ naam: "x", logo: "ster" })))), "de aanloop naar het seizoen kent het embleem niet"); }
{ const fs = await import("node:fs"), map = new URL("../leermiddelen/", import.meta.url), over = []; fs.readdirSync(map).filter(f => /^clubbaas.*\.js$|^wrapped\.html$/.test(f)).forEach(f => { (fs.readFileSync(new URL(f, map), "utf8").match(/logoSvg\((\w[\w.[\]]*)\.logo, \1\.k1/g) || []).forEach(x => { /* de vaste clubs van de Kerstbeker hebben geen embleem */ if (!/^clubbaas-(data|embleem)/.test(f) && x.indexOf("(x.logo.logo") < 0) over.push(f + " " + x); }); }); klopt(!over.length, "hier staat nog het oude logo: " + over.join("; ")); }
/* stoelen in de clubkleur, en dan gaat de update dicht */
await api("a", "/kleding", { atelier: 1, stoelen: "club" }); klopt(A.tm.stoelen === "club", "stoelen in de clubkleur");

/* ---------- weer dicht in beheer: er gaat niets stuk ---------- */
L.lg.inst.updates = { "2.1": { aan: 1 }, delen: { atelier: 0 } }; await L.bewaarLiga(); C.zetUpdates(L.lg.inst.updates);
{ const basis = { tenues: A.tm.tenues, logo: "voetbal", vorm: "schild", letters: "" }, j = await api("a", "/kleding", Object.assign({ stoelen: "club" }, basis)), k = await api("a", "/kleding", basis); klopt(j.club && k.club && A.tm.stoelen === "club", "met stoelen in de clubkleur lukt opslaan niet meer als de update dicht is: " + (j.fout || k.fout)); const m = await api("b", "/kleding", { tenues: B.tm.tenues, stoelen: "club" }); klopt(m.club && !B.tm.stoelen, "een andere club krijgt met de update dicht toch stoelen in de clubkleur"); klopt((await api("a", "/kleding", Object.assign({ stoelen: "goud" }, basis))).fout, "onbekende stoelen"); }
{ const t = JSON.parse(kort(A.tm.tenues)); t.thuis.broek = "#1A1C24"; const j = await api("a", "/kleding", { tenues: t, logo: "voetbal", vorm: "schild", letters: "" }); klopt(j.club && j.club.emb && j.club.tenues.thuis.schaal === undefined === (A.tm.tenues.thuis.schaal === undefined) && j.club.tenues.thuis.broek === "#1A1C24", "met de update dicht sloopt het oude scherm een ontwerp: " + kort(j).slice(0, 160)); const k = await api("a", "/kleding", { logo: "ster", vorm: "schild", letters: "" }); klopt(k.club && !k.club.emb && k.club.logo === "ster", "een ander oud logo kiezen laat het embleem staan"); }
L.lg.inst.updates = {}; C.zetUpdates({}); nu = Date.UTC(2027, 0, 8, 12, 59); klopt(!C.atelierOpen(), "een minuut te vroeg open"); nu += 60000; klopt(C.atelierOpen(), "op vrijdag 8 januari om 14.00 uur niet open, samen met het 3D-stadion");

console.log(fouten.length ? "NIET GOED (" + fouten.length + " van " + n + "):\n- " + fouten.join("\n- ") : "Atelier met de echte server: " + n + " controles goed");
process.exit(fouten.length ? 1 : 0);
