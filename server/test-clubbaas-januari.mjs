/* Test voor de verbeteringen bij update 2.1 (8 januari) en 2.2 (12 januari), zonder server en zonder browser:

     node server/test-clubbaas-januari.mjs

   Zo begin je, de oefenwedstrijd, de rondleiding en de trainingskaarten: de echte functies uit clubbaas.js, los gedraaid met nagemaakte gegevens.
   De beloning en het weekdoel: de echte klasse uit server/clubbaas.js met een nagebootste opslag. De uitleg bij de uitslag staat in
   test-clubbaas-uitleg.mjs, de namen op het digibord in test-clubbaas-competitie.mjs. Code 1 als er iets niet klopt. */
import { register } from "node:module";
import { readFileSync } from "node:fs";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), C = globalThis.CLUBBAAS, R = C.REGELS, DAG = 864e5, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
let nu = Date.UTC(2027, 0, 8, 14); Date.now = () => nu;
const src = readFileSync(new URL("../leermiddelen/clubbaas.js", import.meta.url), "utf8").replace(/\r\n/g, "\n"), css = readFileSync(new URL("../leermiddelen/clubbaas.css", import.meta.url), "utf8");
const functie = naam => { const i = src.indexOf("\n  function " + naam + "("), j = src.indexOf("\n  }\n", i); if (i < 0) throw new Error("geen functie " + naam); return src.slice(i, j + 4); };

/* ---------- 2.1: zo begin je ---------- */
let kast = {};
const S = { club: null, liga: null };
const pagina = new Function("S", "C", "R", "nu", "ls", `var club, liga, startDeel = null, oefenBij = '';
  function kan(id){ return C.updateAan(id, nu()); } function ic(o){ return o; } function tijdTekst(){ return 'dinsdag'; } function esc(t){ return String(t); } function ongezien(){ return false; } function stationSvg(){ return ''; } function pips(){ return ''; } function upgradeKnop(){ return ''; } function complexSvg(){ return ''; } function watTekst(t){ return t; } function duur(){ return ''; }
  ${["startStaat", "startKaart", "oefenKaart", "trainBouw"].map(functie).join("\n")}
  return { start: function(){ club = S.club; liga = S.liga; var k = startKaart(); return { kaart: k, deel: startDeel }; }, oefen: function(){ club = S.club; liga = S.liga; return oefenKaart(); }, train: function(){ return trainBouw(S.club, 'x').kaart; } };`)(S, C, R, () => nu, (k, v) => v === undefined ? kast[k] || null : (kast[k] = v));
const leerling = o => Object.assign({ gemaakt: nu - 2 * DAG, antwoorden: 20, oefenOoit: false, doelOoit: false, startBeloond: false, nieuws: [], weekdoel: { vak: "" }, tr: {}, jobs: [], complex: 1 }, o);
const af = o => { kast = {}; S.club = leerling(o); kast["cb-start-" + S.club.gemaakt] = JSON.stringify({ opst: 1 }); return S.club; };
const bots = [{ naam: "Klas A", plek: 0 }, { naam: "Bot B", plek: 1, bot: true }], wie = h => (/<option[^>]*data-naam="([^"]*)"[^>]* selected>/.exec(h) || [])[1], knop = h => /id="cbOefen">([^<]*)</.exec(h)[1];
C.zetUpdates({ "2.1": { uit: 1 }, "2.2": { uit: 1 } }); S.liga = { clubs: bots }; kast = {}; S.club = leerling();
klopt(!pagina.start().deel, "voor 2.1: na 15 antwoorden horen de stappen weg te zijn"); S.club.antwoorden = 3; klopt(pagina.start().deel, "voor 2.1 ziet een nieuwe club geen stappen");
klopt(wie(pagina.oefen()) === "Klas A" && knop(pagina.oefen()) === "Uitnodigen", "voor 2.1 staat er een andere club klaar"); klopt(!/seizoen 2/.test(pagina.train()), "voor 2.1 al een zin over seizoen 2");
C.zetUpdates({ "2.1": { aan: 1 } }); kast = {}; S.club = leerling();
klopt(pagina.start().deel.klaar === 1, "na 20 antwoorden zijn de stappen weg"); klopt(/computerclub voor je klaar/.test(pagina.start().deel.lijst), "stap 4 noemt de computerclub niet");
kast["cb-start-" + S.club.gemaakt] = JSON.stringify({ oefen: 1, doel: 1 }); klopt(pagina.start().deel.klaar === 1, "een vinkje van een klik telt, zonder gespeelde wedstrijd");
klopt(wie(pagina.oefen()) === "Bot B" && knop(pagina.oefen()) === "Speel de oefenwedstrijd", "er staat geen computerclub klaar");
S.liga = { clubs: bots, oefen: { verzoek: { status: "wacht", naam: "Klas A" } } }; klopt(wie(pagina.oefen()) === "Bot B", "na een uitnodiging staat de computerclub niet meer klaar");
S.club.oefenOoit = true; klopt(wie(pagina.oefen()) === "Klas A" && knop(pagina.oefen()) === "Uitnodigen", "wie al speelde, houdt de club van zijn uitnodiging");
S.liga = { clubs: bots.slice(0, 1) }; S.club.oefenOoit = false; klopt(knop(pagina.oefen()) === "Uitnodigen" && !/computerclub/.test(pagina.start().deel.lijst), "zonder computerclub: toch beloofd");
S.club.gemaakt = nu - 15 * DAG; klopt(!pagina.start().kaart, "na 14 dagen horen onafgemaakte stappen weg te zijn");
af({ oefenOoit: true, doelOoit: true, antwoorden: 200 }); klopt(/data-startklaar/.test(pagina.start().kaart), "alles klaar: geen knop voor de munten");
af({ oefenOoit: true, doelOoit: true, gemaakt: nu - 18 * DAG }); klopt(/data-startklaar/.test(pagina.start().kaart), "de knop is weg voor hij gebruikt is"); S.club.startBeloond = true; klopt(!pagina.start().kaart, "na het ophalen blijft de kaart staan");
af({ oefenOoit: true, doelOoit: true, gemaakt: nu - 22 * DAG }); klopt(!pagina.start().kaart, "een knop die de server weigert");
af({}); kast["cb-start-" + S.club.gemaakt] = JSON.stringify({ weg: 1 }); klopt(!pagina.start().kaart, "overslaan werkt niet");
/* ---------- 2.1: de trainingskaarten ---------- */
{ const h = pagina.train(), los = h.split('class="cb-deel"').slice(1); klopt(los.length === 5 && los.every((x, i) => /Telt pas echt mee vanaf seizoen 2/.test(x) === i < 2), "de zin hoort alleen bij Snelheid en Schieten");
  const oud = C.motorNu; C.motorNu = () => 11; klopt(!/vanaf seizoen 2/.test(pagina.train()), "in seizoen 2 staat de zin er nog"); C.motorNu = oud; }
/* ---------- de rondleiding ---------- */
{ const r = functie("rondleiding"); klopt(/i < RONDE\.length - 1 \? '<button[^>]*data-ronde="weg"/.test(r), "Overslaan staat ook op de laatste stap");
  const kleur = (/\.cb-ronde \.cb-link\{color:(#\w{6})\}/.exec(css) || [])[1] || "#000000", L = k => [1, 3, 5].map(i => parseInt(k.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  klopt((L(kleur) + .05) / (L("#14224C") + .05) >= 4.5, "Overslaan heeft te weinig contrast"); }

/* ---------- de server: de beloning, ook als het weekdoel van een vorige week was ---------- */
C.zetUpdates({}); nu = Date.UTC(2027, 0, 14, 9);
const objs = {}, env = { ASSETS: { fetch: async () => new Response("{}") }, CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => { await null; return obj(x).fetch(new Request(u, i)); } }) } };
function maak(){ const m = new Map(); let alarm = null; return { get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)), put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); }, delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => alarm, setAlarm: async t => { alarm = t; }, list: async o => new Map([...m].filter(([k]) => !o || !o.prefix || k.startsWith(o.prefix)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => [k, structuredClone(v)])) }; }
function obj(x){ return objs[x] = objs[x] || new M.Clubbaas({ storage: maak(), getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env); }
const doe = (o, p, b) => o.fetch(new Request("https://club" + p, { method: "POST", body: JSON.stringify(b || {}) })).then(r => r.json()), a = obj("c:a");
await doe(a, "/start", { naam: "Proefclub", k1: "#204ECF", k2: "#EA9836", logo: "voetbal", id: "a" }); a.tm.hist = "1"; a.tm.oefen = { d: "2027-01-14", n: 1, sleutel: "x" };
klopt(/weekdoel/.test((await doe(a, "/startklaar")).fout), "munten zonder weekdoel");
let j = await doe(a, "/weekdoel", { vak: "ned" }); klopt(j.club && j.club.doelOoit === true, "de club onthoudt het gekozen weekdoel niet");
nu += 7 * DAG; j = await a.fetch(new Request("https://club/lees?licht=1")).then(r => r.json()); klopt(j.club && !j.club.weekdoel.vak && j.club.doelOoit === true, "in een nieuwe week is het vinkje weg");
/* het eerste goede antwoord van een nieuwe week zet het weekdoel op leeg */
a.tm.weekdoel = { w: "2027-01-11", keus: ["ned"], vak: "ned", n: 0, doel: 20, klaar: 0 }; delete a.tm.doelOoit; await doe(a, "/weekdoel", { vak: "bestaat-niet" }); klopt(a.tm.weekdoel.vak === "" && a.tm.doelOoit === 1, "bij een nieuwe week gaat het vinkje verloren");
const voor = a.tm.munten; j = await doe(a, "/startklaar"); klopt(j.club && j.club.startBeloond && a.tm.munten === voor + R.startBeloning, "de munten kwamen niet: " + (j.fout || "")); klopt((await doe(a, "/startklaar")).fout, "twee keer munten");

/* ---------- 2.2: op een smal scherm schuift de uitleg na een vraag boven het menu ---------- */
{ const proef = o => { let d = 0; const vak = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) }), el = { cbUitleg: vak(...o.uitleg), cbTabs: vak(o.menu, 844) };
    new Function("$", "kan", "window", "rustig", functie("uitlegInBeeld") + "uitlegInBeeld();")(i => el[i], () => o.open !== false, { innerWidth: o.breed || 390, innerHeight: 844, scrollBy: q => { d = q.top; } }, () => true); return d; };
  klopt(proef({ uitleg: [700, 1000], menu: 776 }) === 238, "de uitleg komt niet boven het menu"); klopt(proef({ uitleg: [300, 700], menu: 776 }) === 0, "schuift terwijl alles al in beeld is"); klopt(proef({ uitleg: [500, 1700], menu: 776 }) === 488, "bij een lange uitleg valt het begin weg");
  klopt(proef({ uitleg: [700, 1000], menu: 776, open: false }) === 0, "schuift al voor 2.2"); klopt(proef({ uitleg: [700, 1000], menu: 0, breed: 1366 }) === 0, "schuift ook op een laptop"); klopt(functie("naAntwoord").split("uitlegInBeeld()").length === 3, "naAntwoord roept het schuiven niet aan"); }
/* en na Volgende vraag weer terug, als de vraag boven het beeld staat */
{ const proef = (top, o) => { let d = 0; o = o || {}; const vraag = { getBoundingClientRect: () => ({ top, bottom: top + 40 }) };
    new Function("$", "kan", "window", "rustig", functie("uitlegInBeeld") + "uitlegInBeeld(1);")(() => ({ querySelector: () => vraag, getBoundingClientRect: () => ({ top: 776 }) }), () => o.open !== false, { innerWidth: o.breed || 390, innerHeight: 844, scrollBy: q => { d = q.top; } }, () => true); return d; };
  klopt(proef(-160) === -172, "de volgende vraag blijft boven het beeld"); klopt(proef(0) === 0 && proef(300) === 0, "schuift terwijl de vraag al in beeld is"); klopt(proef(-160, { open: false }) === 0 && proef(-160, { breed: 1366 }) === 0, "schuift terug voor 2.2 of op een laptop");
  klopt(/if \(vraagFocus\) uitlegInBeeld\(1\);/.test(functie("toonVraag")), "toonVraag schuift niet terug"); }
/* ---------- 2.2: Grotere letters in de transfermarkt, de agenda en Waarom deze uitslag? ---------- */
{ const lees = f => readFileSync(new URL("../leermiddelen/clubbaas-" + f + ".css", import.meta.url), "utf8"), tr = lees("transfers"), ui = lees("uitleg");
  klopt(/\.cb-ruim :is\(\.tm>#tmIn,\.tm \.dr,\.tm-vast \.vastv\)\{zoom:/.test(tr) && !/\.cb-ruim[^{]*dialog[^{]*\{zoom/.test(tr), "de transfermarkt groeit niet mee, of het venster zelf wel"); klopt(/\.cb-ruim \.cp:not/.test(lees("competitie")) && !/\.cb-ruim/.test(lees("agenda")), "de agenda groeit mee met .cp: niet nog een keer zelf");
  klopt(!/\.cp \.cp-kamp\{/.test(lees("competitie")), "het woord kampioen of koploper in de stand krijgt de opmaak van het kampioensvak");
  klopt(/\.cb-ruim \.tm \.t-kaart\{max-height:calc\(\(100vh - 12px\)\/1\.12 - 80px\)\}/.test(tr) && /\n\.tm \.t-kaart\{top:80px;/.test(tr.replace(/\r/g, "")), "een volle spelerskaart valt met Grotere letters onder het scherm");
  klopt(/\.cb-ruim \.cb-waarom :is\([^)]*\.cu-los[^)]*\)\{font-size:1\.1rem/.test(ui), "Waarom deze uitslag? groeit niet mee");
  ["\\.cu-noot\\{", "\\.cu-kop small\\{"].forEach(q => klopt(+(new RegExp("\\n" + q + "[^}]*font-size:(\\.\\d+)rem").exec(ui) || [])[1] >= 0.82, "de kleinste uitleg is te klein: " + q)); }

/* ---------- het nieuwjaarscadeau: van 4 tot en met 8 januari, een keer per club ---------- */
{ const b = obj("c:nieuwjaar"), dag = (d, u) => { nu = Date.UTC(2027, 0, d, u, 1); };
  dag(3, 9); await doe(b, "/start", { naam: "Cadeauclub", k1: "#204ECF", k2: "#EA9836", logo: "voetbal", id: "nieuwjaar" }); const lees = async () => b.publiek().cadeau;
  dag(3, 21); klopt(!(await lees()) && (await doe(b, "/cadeau")).fout, "het nieuwjaarscadeau ligt er op 3 januari al");
  for (const [d, u] of [[3, 23], [4, 8], [6, 12], [8, 22]]){ dag(d, u); const c = await lees(); klopt(c && !c.open && /nieuwjaarscadeau/.test(c.kop) && !/200|2 punten/.test(JSON.stringify(c)), "het cadeau ligt er niet, of verklapt wat erin zit: " + d + " jan " + u); }
  dag(8, 23); klopt(!(await lees()) && (await doe(b, "/cadeau")).fout, "het cadeau ligt er op 9 januari nog"); dag(4, 9);
  const m0 = b.tm.munten, sp = b.tm.spelers[3], kw = sp.kw, vraag = await doe(b, "/cadeau"); klopt(vraag.kies && vraag.plus === 2 && b.tm.munten === m0, "de keuze van een speler ontbreekt");
  const samen = await Promise.all([doe(b, "/cadeau", { speler: sp.id }), doe(b, "/cadeau", { speler: sp.id })]), j = samen.find(x => x.club); klopt(samen.filter(x => x.club).length === 1 && b.tm.munten === m0 + 200 && b.tm.spelers.find(x => x.id === sp.id).kw === kw + 2, "het cadeau klopt niet of telt dubbel: " + (b.tm.munten - m0));
  klopt(j.club.cadeau.open && j.club.cadeau.munten === 200 && b.tm.nieuws[0].nj === 200, "de uitslag van het cadeau"); dag(7, 9); klopt((await lees()).open && (await doe(b, "/cadeau", { speler: sp.id })).fout && b.tm.munten === m0 + 200, "het cadeau kan op een andere dag nog een keer"); }

/* ---------- het beeld bij het nieuwjaarscadeau: los geladen, en zonder dat bestand blijft het gewone venster werken ---------- */
{ const nj = readFileSync(new URL("../leermiddelen/clubbaas-nieuwjaar.js", import.meta.url), "utf8"), t = functie("toonCadeau"), sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  klopt(/if \(k\.nj\)/.test(t) && /clubbaas-nieuwjaar\.js/.test(t) && !/clubbaas-nieuwjaar/.test(sw), "het nieuwjaarsbeeld wordt niet los geladen"); klopt(/function rust\(\)/.test(nj) && /if \(stil\)/.test(nj) && /cv\.isConnected/.test(nj), "minder beweging, of stoppen als het venster dicht is, ontbreekt");
  const g = { window: {}, document: {} }; new Function("window", "document", nj)(g.window, g.document); klopt(typeof g.window.CBNJ === "function", "het nieuwjaarsbeeld start niet"); }

console.log(fouten.length ? "Niet goed:\n- " + fouten.join("\n- ") : "Verbeteringen van januari: alles klopt (" + n + " controles)"); process.exit(fouten.length ? 1 : 0);
