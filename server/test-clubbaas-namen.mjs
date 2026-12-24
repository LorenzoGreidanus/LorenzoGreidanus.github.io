/* Test voor de spelersnamen en de spelerskaart, met de echte klasse Clubbaas en een nagebootste opslag, zonder server:

     node server/test-clubbaas-namen.mjs

   De reservelijst (server/clubbaas-namen.js) mag pas meedoen als de gewone namen in een linie op zijn: bij 60 en 80 clubs komen er precies
   dezelfde namen uit als in v795. Een spelerskaart krijgt nooit de duels van een naamgenoot, een verkochte of gehuurde speler houdt zijn
   carriere, en een club die bij zijn start geen namen kreeg, krijgt ze later alsnog. */
import { register } from "node:module";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), { EXTRA } = await import("./clubbaas-namen.js"), { vies } = await import("./naamfilter.js"), C = globalThis.CLUBBAAS, P = M.Clubbaas.prototype, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };

/* ---------- A: de lijsten ---------- */
const plat = s => s.replace(/ı/g, "i").replace(/[øØ]/g, "o").replace(/[łŁ]/g, "l").replace(/ß/g, "ss").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, "").replace(/ph/g, "f").replace(/([a-z])\1/g, "$1").split(" ").sort().join(" ");
{ const zien = new Map(); Object.keys(C.NAMEN).forEach(r => ["ster", "rest"].forEach(k => C.NAMEN[r][k].forEach(x => zien.set(plat(x), x)))); C.LEGENDES.concat(C.DOCENTEN).forEach(x => zien.set(plat(x[0]), x[0]));
  const per = {};
  Object.keys(C.NAMEN).forEach(r => { klopt(Array.isArray(C.NAMEN[r].extra) && C.NAMEN[r].extra.length >= 15, "positie " + r + " heeft geen reservelijst"); });
  Object.keys(EXTRA).forEach(r => EXTRA[r].forEach(x => { const s = plat(x); klopt(!zien.has(s), x + " (" + r + ") staat er al als " + zien.get(s)); zien.set(s, x); klopt(x === x.trim() && !vies(x), x + " komt niet door het naamfilter"); per[C.ROLLEN[r][1]] = (per[C.ROLLEN[r][1]] || 0) + 1; }));
  klopt(per.KEE >= 40 && per.VER >= 150 && per.MID >= 150, "de reservelijst is te klein: " + JSON.stringify(per));
  klopt(!/extra: *\[/.test(readFileSync(new URL("../leermiddelen/clubbaas-data.js", import.meta.url), "utf8")), "de reservelijst hoort niet in het bestand dat de pagina laadt"); }

/* ---------- A: uitdelen met de echte code. De hashes komen uit fc0d953 (v795): 60 en 80 clubs, 0 tot 3 spelers per club op de markt ---------- */
const MARKT = ["K", "LA", "CV", "CV", "RA", "VM", "CM", "CM", "AM", "LB", "RB", "SP", "SP", "K", "CV", "AM"], isExtra = {}, gewoon = {};
Object.keys(EXTRA).forEach(r => { EXTRA[r].forEach(x => { isExtra[x] = C.ROLLEN[r][1]; }); const l = C.ROLLEN[r][1]; gewoon[l] = (gewoon[l] || []).concat(C.NAMEN[r].ster, C.NAMEN[r].rest); });
function deel(N, m, z){
  const lg = { eig: {} }, rij = []; let dub = 0, vroeg = 0;
  const kijk = (naam, bezet) => { if (isExtra[naam] && gewoon[isExtra[naam]].some(x => !bezet[x])) vroeg++; };
  const g = (rol, kw, wie, zaad) => { const v = Object.keys(lg.eig).length, k = P.geefNaam.call(lg, rol, kw, wie, zaad); if (Object.keys(lg.eig).length === v) dub++; kijk(k.naam, lg.eig); rij.push(wie + "|" + k.naam + "|" + k.rol); };
  for (let i = 0; i < N; i++){ const id = "z" + z + "k" + i; C.startSelectie(id + ":start", 56).forEach(s => g(s.rol, s.kw, id, id + ":" + s.id)); }
  for (let i = 0; i < N * m; i++) g(MARKT[i % 16], 50 + i % 25, "markt:1", "m" + z + i);
  /* vier computerclubs in een kleine divisie */
  const b = Object.assign({}, lg.eig); for (let i = 5; i <= 8; i++) C.startSelectie("bot:7:" + i + ":1", 55, b).forEach(s => { kijk(s.naam, b); rij.push("bot" + i + "|" + s.naam + "|" + s.rol); });
  return { h: createHash("sha1").update(rij.join("\n")).digest("hex").slice(0, 12), dub, vroeg, extra: rij.filter(x => isExtra[x.split("|")[1]]).length };
}
const V795 = { "0/60": ["8e03d13b172c", "3c0d67844727", "d1efd2b6c556"], "0/80": ["2466634d8d2b", "c3e4046d849d", "92b39575a9f3"], "1/60": ["8dccbd49fd07", "91a9ca5b7d77", "4e11b2e8045b"], "1/80": ["93c622f2f988", "57cf3181e31c", "781f0ff8661d"],
  "2/60": ["4310f78fe491", "daa4b92d4223", "e61480ea4ade"], "2/80": ["d77dc2ae4131", "3ce69148b2ac", "658ac521ed64"], "3/60": ["b3b37a0b1ada", "6642da0d73d3", "863f38e64027"], "3/80": ["ce74c124c56e", "88e18f5f1583", "192df9ae0d3d"] };
Object.keys(V795).forEach(k => V795[k].forEach((h, z) => { const [m, N] = k.split("/").map(Number), r = deel(N, m, z + 1); klopt(r.h === h && !r.extra, N + " clubs met " + m + " per club op de markt krijgen andere namen dan in v795 (" + r.h + ", " + r.extra + " uit de reservelijst)"); }));
for (const N of [95, 105, 110]) for (const z of [1, 2, 3]){ const r = deel(N, 3, z); klopt(!r.dub, N + " clubs met een volle markt: " + r.dub + " dubbele namen"); klopt(r.extra > 0 && !r.vroeg, N + " clubs: " + r.vroeg + " keer een reservenaam terwijl er nog een gewone vrij was (" + r.extra + " gebruikt)"); }

/* ---------- een nagemaakte site ---------- */
let nu = Date.UTC(2027, 0, 14, 9); Date.now = () => nu;
let objs = {}, stuk = null; const env = { CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => { if (stuk && stuk(String(u))) throw new Error("storing (nagemaakt)"); return obj(x).fetch(new Request(u, i)); } }) } };
function obj(x){
  if (!objs[x]){
    const m = new Map(), storage = { m, lezen: 0, get: async k => { storage.lezen += [].concat(k).length; return Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)); },
      put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); }, delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => null, setAlarm: async () => {},
      list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
    objs[x] = new M.Clubbaas({ storage, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env); objs[x].st = storage;
  }
  return objs[x];
}
const api = (id, pad, body) => { const u = new URL("https://x/api/clubbaas" + pad); return M.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id, lokaal: true, school: false, magDoor: async () => true }).then(r => r.json()); };
const start = (id, naam) => api(id, "/start", { naam, k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" });
const club = naam => Object.values(objs).filter(o => o.tm && o.tm.naam === naam)[0];
const waarschuw = console.warn; console.warn = () => {};

/* ---------- B: de spelerskaart ---------- */
await start("a", "FC Zeedijk"); await start("b", "De Kade"); await start("c", "SV Sluis");
const A = club("FC Zeedijk"), B = club("De Kade"), S = club("SV Sluis"), L = obj("liga"); klopt(A && B && S, "de clubs zijn niet gestart");
await L.laadEig(); const T0 = nu - 3600000, dag = 864e5;
/* de herbouw van de liga is klaar; tel() zet duels van een naam bij een club in de echte bakken */
L.lg.carH = { v: 1, T0, start: T0, klaar: T0 }; const bak = {};
const tel = (naam, id, clubnaam, duels, vanaf, goals) => { const sl = "carhb:" + C.hash(naam) % 64, b = bak[sl] = bak[sl] || {}, e = b[naam] = b[naam] || { pc: {}, sg: [] };
  for (let i = 0; i < duels; i++) M.carHerbouwTel(e, { id, n: clubnaam, t: T0 - (vanaf - i) * dag, tg: "X", rij: { [naam]: [7, goals || 0, 0, 0, 0] } }, naam); L.st.m.set(sl, structuredClone(b)); };
const lees = async (id, o) => { o.tm.carNaamH = 1; await o.bewaarClub(true); return api(id, ""); };
const kaart = (o, naam) => (o.tm.spelers.filter(s => s.naam === naam)[0] || {}).car || {};
const nieuwKaart = (o, sp) => { delete sp.car; o.tm.carV = 1; };

/* twee clubs met dezelfde naam: ieder alleen zijn eigen duels, ook als de een pas begon toen de ander stopte */
{ const x = A.tm.spelers[4], y = B.tm.spelers[4]; const naam = y.naam = x.naam; tel(naam, A.tm.id, "FC Zeedijk", 7, 30, 1); tel(naam, B.tm.id, "De Kade", 3, 10);
  nieuwKaart(A, x); nieuwKaart(B, y); await A.bewaarClub(true); await B.bewaarClub(true); await lees("a", A); await lees("b", B);
  const p = kaart(A, naam), q = kaart(B, naam);
  klopt(p.w === 7 && p.g === 7 && p.cl.length === 1, "de eerste club telt duels van de naamgenoot mee: " + JSON.stringify(p)); klopt(q.w === 3 && q.g === 0 && q.cl.length === 1, "de tweede club telt duels van de naamgenoot mee: " + JSON.stringify(q));
  /* en een derde club die net een speler met die naam kreeg, begint op nul */
  const z = S.tm.spelers[4]; z.naam = naam; nieuwKaart(S, z); await lees("c", S); klopt(kaart(S, naam).w === 0 && kaart(S, naam).hv, "de derde naamgenoot begint niet op nul: " + JSON.stringify(kaart(S, naam))); }
/* verkocht (voor de kaart bestond) en geen naamgenoot: de hele carriere */
{ const x = B.tm.spelers[5]; tel(x.naam, A.tm.id, "FC Zeedijk", 5, 40, 1); tel(x.naam, B.tm.id, "De Kade", 4, 20); nieuwKaart(B, x); await lees("b", B); const q = kaart(B, x.naam); klopt(q.w === 9 && q.g === 5 && q.cl.length === 2, "een verkochte speler is duels kwijt: " + JSON.stringify(q)); }
/* verkocht terwijl er ook een naamgenoot is: de duels bij de clubs op zijn eigen kaart blijven, die van de naamgenoot niet */
{ const x = B.tm.spelers[6], y = S.tm.spelers[6]; y.naam = x.naam; await S.bewaarClub(true); tel(x.naam, A.tm.id, "FC Zeedijk", 5, 40); tel(x.naam, S.tm.id, "SV Sluis", 6, 30, 2); tel(x.naam, B.tm.id, "De Kade", 2, 12);
  x.car = { w: 0, g: 0, a: 0, ge: 0, ro: 0, c: 0, cn: 0, cl: [{ id: A.tm.id, n: "FC Zeedijk", t: T0 - 45 * dag }, { id: B.tm.id, n: "De Kade", t: T0 - 14 * dag }] }; x.betaald = 100; await lees("b", B);
  const q = kaart(B, x.naam); klopt(q.w === 7 && q.g === 0 && !q.cl.some(k => k.id === S.tm.id) && q.cl.length === 2, "een verkochte speler met een naamgenoot telt verkeerd: " + JSON.stringify(q)); }
/* gehuurd: de naam blijft van de club die hem verhuurt, maar het is dezelfde speler */
{ const x = A.tm.spelers[7], naam = x.naam; tel(naam, A.tm.id, "FC Zeedijk", 6, 40, 1); tel(naam, B.tm.id, "De Kade", 2, 10); A.tm.spelers = A.tm.spelers.filter(s => s !== x); await A.bewaarClub(true);
  L.lg.huur = [{ id: "h1", speler: { naam }, van: A.tm.id, naar: B.tm.id, tot: nu + 9 * dag }]; B.tm.spelers.push(Object.assign({}, x, { id: "h1234567", car: undefined, huur: { club: "FC Zeedijk", tot: nu + 9 * dag } })); await lees("b", B);
  const q = kaart(B, naam); klopt(L.eig[naam] === A.tm.id && q.w === 8 && q.g === 6, "een gehuurde speler is zijn carriere kwijt: " + JSON.stringify(q));
  /* en de eigenaar krijgt na de huur alles te zien */
  L.lg.huur = []; B.tm.spelers = B.tm.spelers.filter(s => s.naam !== naam); await B.bewaarClub(true); A.tm.spelers.push(x); nieuwKaart(A, x); await lees("a", A); klopt(kaart(A, naam).w === 8, "na de huur is de carriere weg: " + JSON.stringify(kaart(A, naam))); }
/* net verkocht: de telling van een minuut geleden kent de verkoper nog, maar die heeft hem niet meer */
{ const x = A.tm.spelers[8], naam = x.naam; tel(naam, A.tm.id, "FC Zeedijk", 5, 40); L.nbij = null; await L.namenBij(); A.tm.spelers = A.tm.spelers.filter(s => s !== x); await A.bewaarClub(true); L.eig[naam] = B.tm.id;
  B.tm.spelers.push(Object.assign({}, x, { id: "k1234567", car: undefined, betaald: 50 })); await lees("b", B); klopt(kaart(B, naam).w === 5, "een net verkochte speler is zijn carriere kwijt: " + JSON.stringify(kaart(B, naam))); }
/* een nieuw jeugdtalent erft niets, ook niet van een naamgenoot die al weg is */
{ S.tm.spelers = S.tm.spelers.filter(s => !s.jeugd); S.tm.jeugdSeizoen = 0; S.tm.carNaamH = 1; const was = C.updateAan; C.updateAan = id => id === "2.3" ? false : was(id); const wT = C.updateT; C.updateT = id => id === "2.3" ? Infinity : wT(id);
  await S.bewaarClub(true); await api("c", ""); C.updateAan = was; C.updateT = wT;
  const t = S.tm.spelers.filter(s => s.jeugd); klopt(t.length >= 1, "er kwamen geen talenten");
  t.forEach(s => { klopt(s.car && s.car.hv === nu && s.car.w === 0 && s.car.cl.length === 1 && s.car.cl[0].id === S.tm.id, "een nieuw talent begint niet met een lege kaart: " + JSON.stringify(s.car)); tel(s.naam, A.tm.id, "FC Zeedijk", 9, 50, 1); });
  nu += 60000; await lees("c", S); klopt(t.length && S.tm.spelers.filter(s => s.jeugd).every(s => s.car.w === 0 && s.car.g === 0), "een talent erft de duels van een naamgenoot");
  /* wat hij zelf speelt telt gewoon */
  if (t.length){ const s = S.tm.spelers.filter(x => x.jeugd)[0]; M.carNa(S.tm, { t: nu + 1000, tegen: "Y", sp: { [s.id]: [8, 1, 0, 0, 0] } }); klopt(s.car.w === 1 && s.car.g === 1, "een duel van een nieuw talent telt niet"); }
  /* de jeugddag van update 2.3 */
  S.tm.jeugddag = { sz: 1, tot: nu + dag, kand: [{ id: "jabcdefg", naam: "Daan Bakker", rol: "SP", pos: "AAN", kw: 50, pot: 80, jeugd: true, groei: 0 }] }; S.tm.spelers = S.tm.spelers.slice(0, 16); S.jeugdKies(["jabcdefg"]); klopt(kaart(S, "Daan Bakker").hv === nu && kaart(S, "Daan Bakker").w === 0, "een talent van de jeugddag begint niet met een lege kaart"); }
/* herstel: een startspeler die bij de herbouw de duels van een naamgenoot van voor zijn club kreeg. Wat hij na de herbouw speelde, blijft */
{ const gemaakt = B.tm.gemaakt; B.tm.gemaakt = T0 - 15 * dag; const x = A.tm.spelers[9], y = B.tm.spelers.filter(s => s.pos === x.pos && s.id.length <= 6)[0], naam = x.naam; y.naam = naam; await A.bewaarClub(true); await B.bewaarClub(true); L.nbij = null; L.eig[naam] = A.tm.id;
  tel(naam, A.tm.id, "FC Zeedijk", 8, 40, 1); tel(naam, B.tm.id, "De Kade", 3, 12);
  const e = structuredClone(bak["carhb:" + C.hash(naam) % 64][naam]); klopt(!e.dub, "de proef klopt niet: de duels vallen samen"); nieuwKaart(B, y); delete y.betaald; y.car = M.carHerbouwd(B.tm, y, e, T0); klopt(y.car.w === 11, "de vervuilde kaart is niet nagemaakt: " + y.car.w);
  M.carNa(B.tm, { t: T0 + 1000, tegen: "Z", sp: { [y.id]: [9, 2, 1, 0, 0] } }); delete B.tm.carNaamH; await B.bewaarClub(true); await api("b", "");
  const q = kaart(B, naam); klopt(q.w === 4 && q.g === 2 && q.a === 1 && q.b.c === 9 && q.cl.length === 1 && q.hv === T0 && B.tm.carNaamH, "de kaart is niet hersteld: " + JSON.stringify(q));
  /* speelde de naamgenoot nog toen deze club al bestond, dan is het niet zeker en verandert er niets */
  { const e2 = structuredClone(e), y2 = Object.assign({}, y, { car: M.carHerbouwd(B.tm, Object.assign({}, y, { car: null }), e2, T0) }), w = y2.car.w; klopt(M.carHersteld(B.tm, y2, e2, T0).w === w - 8, "het zekere geval wordt niet hersteld"); const g = B.tm.gemaakt; B.tm.gemaakt = T0 - 36 * dag; klopt(M.carHersteld(B.tm, y2, e2, T0).w === w, "bij twijfel verdwijnen er toch duels"); B.tm.gemaakt = g;
    klopt(M.carHersteld(B.tm, Object.assign({}, y2, { id: "abc123" }), e2, T0).w === w, "een gekochte speler met een vreemd id wordt hersteld"); }
  const stil = JSON.stringify(B.tm.spelers.map(s => s.car)); delete B.tm.carNaamH; await B.bewaarClub(true); await api("b", ""); klopt(JSON.stringify(B.tm.spelers.map(s => s.car)) === stil, "nog een keer herstellen verandert de kaarten");
  /* zonder naamgenoot nu blijft een oude carriere bij een andere club gewoon staan */
  const z = B.tm.spelers.filter(s => s.car && s.id.length <= 6 && s.naam !== naam && !(L.eig[s.naam] && L.eig[s.naam] !== B.tm.id))[0]; tel(z.naam, A.tm.id, "FC Zeedijk", 4, 60); tel(z.naam, B.tm.id, "De Kade", 1, 20); z.car = M.carHerbouwd(B.tm, Object.assign({}, z, { car: null }), structuredClone(bak["carhb:" + C.hash(z.naam) % 64][z.naam]), T0); const w = z.car.w; delete B.tm.carNaamH; A.tm.spelers = A.tm.spelers.filter(s => s.naam !== z.naam); S.tm.spelers = S.tm.spelers.filter(s => s.naam !== z.naam); await A.bewaarClub(true); await S.bewaarClub(true); L.nbij = null; await B.bewaarClub(true); await api("b", ""); klopt(kaart(B, z.naam).w === w && w >= 5, "een echte oude carriere is weg: " + JSON.stringify(kaart(B, z.naam))); B.tm.gemaakt = gemaakt; }

/* ---------- B: verkocht en verhuurd, helemaal via de api ---------- */
const VAK = C.vakantieVan; C.vakantieVan = () => null; /* buiten de Kerstbeker */
await start("m1", "Molen Een"); await start("m2", "Molen Twee"); await start("m3", "Molen Drie"); await start("m4", "Molen Vier");
const K = ["Molen Een", "Molen Twee", "Molen Drie", "Molen Vier"].map(club), KID = ["m1", "m2", "m3", "m4"]; L.lg.huur = [];
L.lg.inst = Object.assign(L.lg.inst || {}, { markt: { 1: { open: true, tot: 0 }, 2: { open: true, tot: 0 }, 3: { open: true, tot: 0 } } });
for (const o of K){ o.tm.munten = 90000; o.tm.complex = 5; o.tm.gemaakt = T0 - 60 * dag; o.tm.carNaamH = 1; await o.bewaarClub(true); }
for (const k of KID) await api(k, "");
const jeugd = o => o.tm.spelers.filter(s => s.jeugd)[0], van = (o, naam) => o.tm.spelers.filter(s => s.naam === naam)[0];
const bied = async (wie, bij, naam, soort, dagen) => { const l = await api(KID[wie], "/voorstellen"), doel = l.clubs.filter(c => c.naam === K[bij].tm.naam)[0], r = await api(KID[wie], "/voorstel", { naar: doel.id, speler: van(K[bij], naam).id, soort, dagen, bedrag: soort === "huur" ? 200 : 900 }); klopt(!r.fout, "bieden lukt niet: " + r.fout);
  const i = (await api(KID[bij], "/voorstellen")).in.filter(x => x.speler.naam === naam)[0], j = await api(KID[bij], "/voorstel-antwoord", { vs: i && i.id, keuze: "ja" }); klopt(!j.fout, "de verkoper kan niet ja zeggen: " + j.fout); await api(KID[wie], ""); klopt(!!van(K[wie], naam), "de speler kwam niet aan"); };
const nakijken = async i => { L.nbij = null; delete K[i].tm.carNaamH; await K[i].bewaarClub(true); await api(KID[i], ""); };
/* talent van club 2 met 10 duels: naar de markt, gekocht door club 0, verhuurd aan club 1 en terug (vanzelf, of eerder teruggestuurd). Met en zonder naamgenoot */
for (const eerder of [false, true]) for (const naamgenoot of [true, false]){
  const wat = (eerder ? "eerder teruggestuurd" : "huur afgelopen") + (naamgenoot ? ", met naamgenoot" : ""), naam = "Proef Talent" + (eerder ? " A" : " B") + (naamgenoot ? "x" : "y");
  const t = Object.assign(structuredClone(jeugd(K[2])), { id: "j" + C.hash(wat).toString(36).padStart(7, "0").slice(0, 7), naam }); delete t.car; K[2].tm.spelers.push(t); tel(naam, K[2].tm.id, "Molen Drie", 10, 30, 1); await K[2].bewaarClub(true); await api("m3", ""); klopt(kaart(K[2], naam).w === 10, "de proefkaart klopt niet");
  let r = await api("m3", "/verkoop", { id: t.id }); klopt(!r.fout, "verkopen lukt niet: " + r.fout); r = await api("m1", "/koop", { id: t.id }); klopt(!r.fout && van(K[0], naam) && van(K[0], naam).betaald > 0, "kopen lukt niet: " + r.fout); const betaald = van(K[0], naam).betaald;
  await bied(1, 0, naam, "huur", eerder ? 14 : 3);
  if (eerder){ nu += 7 * dag + 1000; r = await api("m2", "/huur-terug", { id: van(K[1], naam).id }); klopt(!r.fout, "terugsturen lukt niet: " + r.fout); klopt(!L.st.m.get("snap:m2").selectie.some(s => s.naam === naam), "de liga denkt nog dat de huurspeler bij de huurder is"); }
  else { nu += 4 * dag; await api("m2", ""); }
  await api("m1", ""); const s = van(K[0], naam); klopt(s && s.betaald === betaald, wat + ": na de huur is de aankoopprijs weg"); klopt(!!s && !(await L.naamElders(naam, "m1", ["m2", "m3"])), wat + ": de liga ziet een naamgenoot die er niet is");
  if (naamgenoot){ const y = jeugd(K[3]); y.naam = naam; await K[3].bewaarClub(true); L.nbij = null; klopt(await L.naamElders(naam, "m1"), "de naamgenoot wordt niet gezien"); }
  await nakijken(0); let q = kaart(K[0], naam); klopt(q.w === 10 && q.g === 10 && q.cl.some(x => x.id === "m3"), wat + ": een gekochte speler is zijn carriere kwijt: " + JSON.stringify(q));
  /* ook als de prijs in een oude opslag al weg was */
  delete van(K[0], naam).betaald; await nakijken(0); q = kaart(K[0], naam); klopt(q.w === 10 && q.g === 10, wat + ", zonder prijs: de carriere is weg: " + JSON.stringify(q)); K[0].tm.spelers = K[0].tm.spelers.filter(x => x !== van(K[0], naam)); await K[0].bewaarClub(true); }
/* een oude momentopname: de huurder heeft hem volgens de liga niet meer */
{ const s = structuredClone(L.st.m.get("snap:m2")); s.selectie.push({ id: "h0", naam: "Oude Huur", pos: "MID", rol: "CM", kw: 60, huur: 1, ht: nu + 5 * dag }); await L.snapZet("m2", s); L.nbij = null; klopt(!(await L.naamElders("Oude Huur", "m1")), "een oude huur telt als naamgenoot"); L.lg.huur = [{ id: "h", speler: { naam: "Oude Huur" }, van: "m3", naar: "m2", tot: nu + 5 * dag }]; L.nbij = null; klopt(await L.naamElders("Oude Huur", "m1"), "een lopende huur van een naamgenoot telt niet"); L.lg.huur = []; await K[1].bewaarClub(true); L.nbij = null; }
/* verhuurd voor v779: de huurclub staat zonder h op de kaart. Bij de herbouw en bij het herstel blijft hij staan */
for (const tussen of [true, false]){ const s = jeugd(K[0]), naam = s.naam = "Oude Verhuur" + (tussen ? " A" : " B"); tel(naam, "m1", "Molen Een", 4, 40, 1); tel(naam, "m2", "Molen Twee", 5, 30, 1); if (tussen) tel(naam, "m1", "Molen Een", 3, 20); else L.lg.huurOud = [{ naam, van: "m1", t: T0 - 24 * dag }];
  jeugd(K[3]).naam = naam; await K[3].bewaarClub(true); const e = structuredClone(bak["carhb:" + C.hash(naam) % 64][naam]), w = tussen ? 12 : 9; s.car = M.carHerbouwd(K[0].tm, Object.assign({}, s, { car: null }), e, T0); klopt(s.car.w === w, "de proefkaart klopt niet"); await nakijken(0); klopt(kaart(K[0], naam).w === w && kaart(K[0], naam).g === 9, "een speler die voor v779 verhuurd was, is die duels kwijt: " + JSON.stringify(kaart(K[0], naam)));
  delete s.car; K[0].tm.carV = 1; L.nbij = null; await lees("m1", K[0]); klopt(kaart(K[0], naam).w === w && kaart(K[0], naam).cl.map(x => x.id).join() === "m1,m2,m1" && (!tussen || kaart(K[0], naam).cl[2].t > 0), "bij de herbouw verdwijnt een huurclub van voor v779: " + JSON.stringify(kaart(K[0], naam))); }
klopt(M.carHuurclubs({ pc: {}, sg: [["x", 1, 2], ["a", 3, 4]] }, "a").length === 0 && M.carHuurclubs({ dub: 1, sg: [] }, "a", [5]).length === 0, "een naamgenoot van eerder geldt als huurclub");
/* een talent van de club zelf wordt herkend, een gekocht talent niet */
{ const T = K[0].tm, j = await (async () => { T.spelers = T.spelers.filter(s => !s.jeugd); T.jeugdSeizoen = 0; const u = C.updateAan, w = C.updateT; C.updateAan = id => id === "2.3" ? false : u(id); C.updateT = id => id === "2.3" ? Infinity : w(id); await K[0].bewaarClub(true); await api("m1", ""); C.updateAan = u; C.updateT = w; return T.spelers.filter(s => s.jeugd)[0]; })();
  klopt(j && M.carBegonHier(T, j) && !M.carBegonHier(K[1].tm, j), "een eigen talent wordt niet herkend, of een vreemd talent wel"); klopt(T.spelers.filter(s => s.id.length <= 7 && !s.jeugd).filter(s => M.carBegonHier(T, s)).length >= 14 && !T.spelers.some(s => !s.jeugd && M.carBegonHier(K[1].tm, s)), "startspelers worden niet aan hun club herkend"); }

/* ---------- C: een naam komt niet vrij zolang een andere club die speler heeft ---------- */
{ const x = K[0].tm.spelers.filter(s => s.pos === "MID" && !s.jeugd)[0], naam = x.naam; let y = K[1].tm.spelers.filter(s => s.pos === "MID" && !s.jeugd)[0]; delete L.eig[y.naam]; y.naam = naam; await K[1].bewaarClub(true); klopt(L.eig[naam] === "m1", "de proef klopt niet");
  await bied(3, 1, naam, "koop"); klopt(L.eig[naam] === "m1", "een koop tussen klasgenoten pakt de naam van een andere club af: " + L.eig[naam]);
  let z = van(K[3], naam); K[3].tm.bod = { id: z.id, naam, club: "Computer", prijs: 100 }; let r = await api("m4", "/bod", { ja: 1 }); klopt(!r.fout && !van(K[3], naam) && L.eig[naam] === "m1", "na de verkoop aan een computerclub is de naam niet meer van de club die hem heeft: " + (r.fout || L.eig[naam]));
  /* staat de naam (van voor deze versie) toch op de verkoper, dan gaat hij naar de club die hem nog heeft */
  z = K[3].tm.spelers.filter(s => s.pos === "MID" && !s.jeugd)[0]; delete L.eig[z.naam]; z.naam = naam; await K[3].bewaarClub(true); L.eig[naam] = "m4"; L.nbij = null; K[3].tm.bod = { id: z.id, naam, club: "Computer", prijs: 100 }; r = await api("m4", "/bod", { ja: 1 }); klopt(!r.fout && L.eig[naam] === "m1", "de naam gaat niet terug naar de club die hem heeft: " + (r.fout || L.eig[naam]));
  /* ook als die club hem verhuurt */
  L.lg.huur = [{ id: "h", speler: { naam }, van: "m1", naar: "m3", tot: nu + dag }]; K[0].tm.spelers = K[0].tm.spelers.filter(s => s !== x); await K[0].bewaarClub(true); L.nbij = null; L.eig[naam] = "m4"; await L.naamVrij(naam, "m4"); klopt(L.eig[naam] === "m1", "een verhuurde speler verliest zijn naam"); L.lg.huur = []; K[0].tm.spelers.push(x); await K[0].bewaarClub(true); L.nbij = null;
  /* topper, pupil en veiling met een winnaar */
  for (const [soort, sluit] of [["topper:1", () => L.sluitTopper(1)], ["pupil", () => L.sluitPupil()]]){ L.eig[naam] = "m1"; const p = { week: "z" + soort, naam, rol: x.rol, pos: x.pos, kw: 80, pot: 84, eind: nu - 1, bod: { m2: { b: 300, n: "Molen Twee", d: 1, t: nu - 9 } }, klaar: false }; if (soort === "pupil") L.lg.pupil = p; else L.lg.topper = { 1: p }; await sluit(); klopt(p.winnaar && L.eig[naam] === "m1", soort + " met een winnaar pakt de naam van een andere club af"); L.eig.Vrijgezel = soort; p.naam = "Vrijgezel"; p.klaar = false; p.eind = nu - 1; await sluit(); klopt(L.eig.Vrijgezel === "m2", soort + ": de winnaar krijgt de naam niet"); delete L.eig.Vrijgezel; }
  delete L.lg.topper; delete L.lg.pupil; L.st.m.set("veil:1", { seizoen: L.lg.seizoen, dag: C.dagVan(nu), lijst: [{ id: "v3", naam, rol: x.rol, pos: x.pos, kw: 60, start: 50, bod: 90, door: "m2", doorNaam: "Molen Twee", eind: nu - 1, klaar: false, waarde: 300 }] }); await L.sluitVeilingen(1); klopt(L.eig[naam] === "m1", "een gewonnen veiling pakt de naam van een andere club af"); L.st.m.delete("veil:1"); for (const k of KID) L.st.m.delete("vmeld:" + k);
  /* niemand anders: gewoon vrij */
  L.eig.Alleen = "m4"; await L.naamVrij("Alleen", "m4"); klopt(!L.eig.Alleen, "een naam die niemand heeft komt niet vrij"); }
/* een club stopt: zijn namen komen vrij, behalve die een andere club ook heeft. Een nieuwe club met zo'n naam begint met een lege kaart */
{ const [a1, a2] = K[2].tm.spelers.filter(s => s.pos === "MID" && !s.jeugd), b1 = K[1].tm.spelers.filter(s => s.pos === "MID" && !s.jeugd)[1], naam = a1.naam; tel(naam, "m3", "Molen Drie", 12, 30, 1); b1.naam = a2.naam; await K[1].bewaarClub(true); L.nbij = null;
  await L.fetch(new Request("https://liga/liga/uit", { method: "POST", body: JSON.stringify({ id: "m3" }) })); klopt(!L.eig[naam] && L.eig[a2.naam] === "m2", "na het stoppen van een club staan de namen niet goed"); const vol = []; gewoon.MID.forEach(x => { if (x !== naam && !L.eig[x]){ L.eig[x] = "x"; vol.push(x); } });
  await start("m5", "Molen Vijf"); vol.forEach(x => { delete L.eig[x]; }); const V = club("Molen Vijf"); klopt(!!van(V, naam), "de proef klopt niet: de late club kreeg een andere naam"); await lees("m5", V); klopt(kaart(V, naam).w === 0 && kaart(V, naam).cl.length === 1 && V.tm.spelers.every(s => s.car && s.car.w === 0), "een late club erft de duels van een gestopte club: " + JSON.stringify(kaart(V, naam)));
  await L.fetch(new Request("https://liga/liga/uit", { method: "POST", body: JSON.stringify({ id: "m5" }) })); }
C.vakantieVan = VAK;

/* ---------- C: een naam komt alleen vrij als hij nog van de topper, de pupil of de veiling is ---------- */
{ const R = "Reservist Een", V = "Reservist Twee", sp = (id, naam) => ({ id, naam, rol: "CM", pos: "MID", kw: 60, start: 50, bod: 0, door: "", doorNaam: "", eind: nu - 1, klaar: false, waarde: 300 });
  for (const [soort, sluit] of [["pupil", () => L.sluitPupil()], ["topper:1", () => L.sluitTopper(1)]]) for (const van of ["eigen", "club"]){
    L.eig[R] = van === "eigen" ? soort : A.tm.id; const x = { week: "w" + van, naam: R, rol: "CM", pos: "MID", kw: 80, pot: 84, eind: nu - 1, bod: {}, klaar: false }; if (soort === "pupil") L.lg.pupil = x; else L.lg.topper = { 1: x };
    await sluit(); klopt(van === "eigen" ? !L.eig[R] : L.eig[R] === A.tm.id, soort + " zonder bod: de naam van " + (van === "eigen" ? "de actie zelf blijft bezet" : "een club komt vrij")); klopt(x.klaar, soort + " is niet gesloten"); }
  delete L.eig[R]; delete L.lg.pupil; delete L.lg.topper;
  for (const metMarkt of [true, false]){
    L.eig[R] = "veil:1"; L.eig[V] = A.tm.id; const markt = { seizoen: metMarkt ? L.lg.seizoen : 99, dag: "", spelers: [] }; L.st.m.set("markt:1", markt); L.st.m.set("veil:1", { seizoen: L.lg.seizoen, dag: C.dagVan(nu), lijst: [sp("v1", R), sp("v2", V)] });
    await L.sluitVeilingen(1); const op = L.st.m.get("markt:1").spelers.map(s => s.naam);
    klopt(L.eig[V] === A.tm.id && op.indexOf(V) < 0, "een veiling zonder bod pakt de naam van een club af"); klopt(metMarkt ? L.eig[R] === "markt:1" && op.indexOf(R) >= 0 : !L.eig[R], "een veiling zonder bod: de vrije naam gaat niet naar de markt of komt niet vrij"); }
  delete L.eig[V]; delete L.eig[R]; L.st.m.delete("markt:1"); L.st.m.delete("veil:1"); }

/* ---------- D: de aanvraag van de namen mislukt bij de start ---------- */
{ stuk = u => /\/liga\/namen\b/.test(u); const j = await start("d", "Storing Een"); await start("e", "Storing Twee"); stuk = null;
  const D = club("Storing Een"), E = club("Storing Twee"); klopt(j.club && D && E && D.tm.namenOpen && E.tm.namenOpen, "een club kan niet starten zonder namen, of onthoudt niet dat ze nog moeten komen");
  const voor = D.tm.spelers.map(s => s.naam); /* drie namen zijn van een ander */
  voor.slice(0, 3).forEach(x => { L.eig[x] = A.tm.id; }); E.tm.spelers.slice(0, 3).forEach(s => { L.eig[s.naam] = A.tm.id; }); const eVoor = E.tm.spelers.map(s => s.naam), eBasis = E.tm.basis.slice(), eEig = E.tm.spelers.map(s => L.eig[s.naam]);
  stuk = u => /\/liga\/namen\b/.test(u); await api("d", ""); klopt(D.tm.namenOpen && D.tm.spelers.filter(s => !s.jeugd).every((s, i) => s.naam === voor[i]), "bij een tweede storing gaat er iets mis"); stuk = null;
  L.eig["Naam Kwijt"] = D.tm.id; await api("d", ""); const na = D.tm.spelers.filter(s => !s.jeugd);
  klopt(!D.tm.namenOpen && na.slice(0, 3).every((s, i) => s.naam !== voor[i]) && na.slice(3, 16).every((s, i) => s.naam === voor[i + 3]), "alleen de bezette namen horen te veranderen: " + na.map(s => s.naam).join(", "));
  klopt(na.every(s => L.eig[s.naam] === D.tm.id && s.pos === C.ROLLEN[s.rol][1]) && D.tm.basis.length === 11 && D.tm.basis.every(id => D.tm.spelers.some(s => s.id === id)), "de namen staan niet op deze club"); klopt(!L.eig["Naam Kwijt"], "een naam die niemand heeft blijft bezet");
  const eens = JSON.stringify(D.tm.spelers.map(s => s.naam)); await api("d", ""); klopt(JSON.stringify(D.tm.spelers.map(s => s.naam)) === eens, "de namen veranderen nog een keer");
  /* al gespeeld volgens de liga: iedereen houdt zijn naam, wat vrij is wordt van hem */
  const dv = Object.keys(L.lg.divs).find(k => L.lg.divs[k].clubs.indexOf(E.tm.id) >= 0); L.lg.divs[dv].st[E.tm.id] = { p: 3, w: 1, g: 0, v: 0, dv: 1, dt: 0 }; await api("e", "");
  const ena = E.tm.spelers.filter(s => !s.jeugd); klopt(!E.tm.namenOpen && ena.every((s, i) => s.naam === eVoor[i]) && JSON.stringify(E.tm.basis) === JSON.stringify(eBasis), "een club die al speelde, krijgt andere namen of een andere elf"); klopt(eEig.filter(x => !x).length >= 8 && ena.every((s, i) => L.eig[s.naam] === (eEig[i] || E.tm.id)), "de namen van een club die al speelde staan niet goed bij de liga");
  klopt(Object.keys(L.eig).filter(x => L.eig[x] === E.tm.id).every(x => ena.some(s => s.naam === x)), "de liga legde namen vast die deze club niet heeft"); }

/* een koop precies terwijl de namen alsnog komen: de gekochte speler houdt zijn plek in het register */
{ const was = C.vakantieVan; C.vakantieVan = () => null; for (const eerst of ["lezen", "kopen"]){ stuk = u => /\/liga\/namen\b/.test(u); await start("g" + eerst, "Storing " + eerst); stuk = null; const G = club("Storing " + eerst); G.tm.munten = 9000; await G.bewaarClub(true); const m = await L.laadMarkt(G.tm.div); await L.bewaarEig(); const sp = m.spelers.slice().sort((p, q) => p.prijs - q.prijs)[0], lees2 = () => api("g" + eerst, ""), koop = () => api("g" + eerst, "/koop", { id: sp.id });
  const r = await Promise.all(eerst === "lezen" ? [lees2(), koop()] : [koop(), lees2()]), k = r[eerst === "lezen" ? 1 : 0]; klopt(!k.fout && G.tm.spelers.some(s => s.naam === sp.naam) && L.eig[sp.naam] === G.tm.id && !G.tm.namenOpen, "gekocht terwijl de namen nog kwamen (" + eerst + " eerst): " + (k.fout || L.eig[sp.naam])); klopt(G.tm.spelers.filter(s => !s.jeugd).every(s => L.eig[s.naam] === G.tm.id), "niet alle namen staan op de club");
  await L.fetch(new Request("https://liga/liga/uit", { method: "POST", body: JSON.stringify({ id: G.tm.id }) })); } C.vakantieVan = was; }

/* ---------- E: de telling voor beheer ---------- */
{ L.nbij = null; const foto = () => JSON.stringify([...L.st.m].filter(([k]) => k !== "gz")), voor = foto(), l0 = L.st.lezen, t = await api("a", "/test/beheer-namen", {}), l1 = L.st.lezen; await api("a", "/test/beheer-namen", {});
  klopt(foto() === voor, "de telling verandert iets in de opslag"); klopt(l1 - l0 <= 8 + 10 && L.st.lezen - l1 <= 5, "de telling leest te veel: " + (l1 - l0) + " en daarna " + (L.st.lezen - l1));
  klopt(t.linies && t.linies.length === 4 && t.clubs === 8, "de telling is niet compleet: " + JSON.stringify(t).slice(0, 200));
  /* zelf natellen */
  const snaps = [...L.st.m].filter(([k]) => k.startsWith("snap:")).map(([, s]) => s.selectie.map(x => x.naam)), tel2 = {}; snaps.forEach(s => new Set(s).forEach(x => { tel2[x] = (tel2[x] || 0) + 1; }));
  (t.linies || []).forEach(q => { const alle = gewoon[q.linie], ex = Object.keys(isExtra).filter(x => isExtra[x] === q.linie), vrij = x => !L.eig[x] && !tel2[x]; klopt(q.gewoon === alle.length && q.gewoonVrij === alle.filter(vrij).length && q.extra === ex.length && q.extraVrij === ex.filter(vrij).length && q.dubbel === alle.concat(ex).filter(x => tel2[x] > 1).length, "de telling klopt niet voor " + q.linie + ": " + JSON.stringify(q)); });
  klopt((t.linies || []).reduce((a, q) => a + q.dubbel, 0) >= 2, "de dubbele namen in deze proef worden niet gevonden"); }
console.warn = waarschuw;
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("De spelersnamen en de spelerskaart kloppen (" + n + " controles).");
