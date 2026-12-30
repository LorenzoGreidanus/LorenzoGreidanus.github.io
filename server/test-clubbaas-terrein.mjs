/* Test voor update 2.3 van Clubbaas: het clubterrein, en het spandoek met de sjaal. Zonder server en zonder browser:

     node server/test-clubbaas-terrein.mjs
     node server/test-clubbaas-terrein.mjs --scherm=http://127.0.0.1:8804 --cdp=9304 [--beheer=sleutel]     ook in een echte browser, met een worker en Edge die al draaien

   Loopt na: het strenge filter voor een doek; wat de server bewaart en weigert; dat een club begint met Hup en zijn naam; dat een ander het doek in de
   intro ziet als de club thuis speelt en nergens anders; dat de docent een doek en een sjaal kan weghalen en dat het niet vanzelf terugkomt; dat er
   voor 1 maart niets te merken is; dat de bestanden klein zijn en pas laden als ze nodig zijn. */
import { register } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"); await import("../leermiddelen/clubbaas-iconen.js");
const C = globalThis.CLUBBAAS, R = C.REGELS, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); return ok; };
const pad = f => new URL("../leermiddelen/" + f, import.meta.url), bron = f => readFileSync(pad(f), "utf8").replace(/\r\n/g, "\n"), om = s => Date.parse(s), arg = k => (process.argv.find(a => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=");
const echtNu = Date.now.bind(Date); let nu = om("2026-12-27T12:30:00+01:00"); Date.now = () => nu;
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
const api = (id, p, body) => { const u = new URL("https://x/api/clubbaas" + p); return M.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id, lokaal: true, school: false, magDoor: async () => true }).then(async r => Object.assign(await r.json(), { _status: r.status })); };
const IDS = ["a", "b", "c", "d"], NAMEN = ["FC Zeedijk", "De Kade", "Kanaalkoers Zuid-Beijerl", "SV Polder"];
for (let i = 0; i < IDS.length; i++) await api(IDS[i], "/start", { naam: NAMEN[i], k1: "#F26749", k2: "#FBF6F1", logo: "voetbal" });
const T = id => obj("c:" + id).tm, L = obj("liga"), zet = (id, o) => api(id, "/test/beheer-zet", o), js = JSON.stringify, lees = async i => (await api(i, "?licht=1")).club;
klopt(IDS.every(i => T(i) && T(i).div), "de clubs zijn niet gestart");
const F = await import("./naamfilter.js"), { DOEKKEUS, DOEKMAX, maakDoek } = await import("./clubbaas-doek.js");

/* ---------- het filter ---------- */
const mag = ["Kontakt", "De Kakkerlakken", "Hup Kutaisi", "Kampen is de beste", "Hup Diddy Kong", "De Stoepstenen", "Ali Boys", "Hup FC Zeedijk", "Kom op Vuurpijl", "Wij zijn de Polder", "Op naar de top", "Samen sterk", "Trots op 1908", "Hup hup hup", "Er is er maar 1", "De 12e man", "Hup De Kade", "Als 1 team", "Ga zo door", "Oranje boven", "Nooit opgeven", "Vak B is van ons", "Aan de bal", "Hup SV 't Veld", "Niet te stoppen", "Kampioen in 2027", "Hup VV Kutno", "Altijd en overal", "We zijn er weer", "Dit is ons huis", "Zing met ons mee", "Hup Janneke en Piet", "Hoera Zeedijk", "Hiep hiep hoera", "Sinds 1888", "Sinds 1914", "Liever nooit dood", "Trouw tot de dood", "Trots op Marokko", "Suriname in ons hart", "Hup Turkiye", "Kom op Belgen", "Hup SC Tim", "FC Kade", "Hup FC Kampen", "FC Kaas", "Hou moed", "Sla je slag", "Steek je hand op", "Pak je kans", "Pak die bal", "Borst vooruit", "Bloed zweet en tranen", "Vol stoom vooruit", "Dikke winst", "Gek op voetbal", "Krijg de beker", "Het water in", "Ik kreeg kippenvel", "Na zijn goal", "Dat mag ook", "Schiet hem erin", "Kleine club groot hart", "Vak 14", "Rugnummer 10", "Zwart wit voor altijd", "Wij zijn een team", "Jullie zijn de beste", "Minder praten meer goals", "Forza Zeedijk", "We are the champions"];
const nee = ["epstein", "Hup Epstein FC", "Epst3in", "E p s t e i n", "epstien", "ep stein", "Team Dutroux", "P Diddy", "kontkruiper", "kakker", "kutkakkers", "kut club", "ku t club", "k u t", "K.U.T. Kade", "kuuut", "kk club", "kanker op", "k4nker", "homo's", "h o m o", "Joden", "Ajax joden", "sukkels", "Losers", "rot op", "tief op", "acab", "1312", "dood aan De Kade", "jij bent dood", "neger", "n i g g a", "hoe ren", "fu ck Kade", "eikels", "mongolen", "flikker op", "www.kijk.nl", "insta jan123", "kijk op x.com", "lul", "De Kade is kut", "kut-Kade", "sterf", "nazi's", "val dood", "si eg he il", "jij bent gay", "vieze marokkaan", "alle turken weg", "marokkanen weg", "minder marokkanen", "eigen volk eerst", "islam weg", "zwarte apen", "krijg de t", "krijg een k", "ga maar dood", "ik maak je dood", "jullie gaan dood", "pleeg z", "we weten waar je woont", "cancer", "kancer", "kanqer", "k@nker", "knker", "c4ncer", "tyfes", "neqer", "negur", "nibba", "bruinjoekel", "godverdomme", "kech", "kehba", "mongo", "m0ng0", "autisten", "gehandicapt", "gay", "lesbo", "geil", "ge il", "geiiil", "g a y", "milf", "cum", "sperma", "borsten", "zuig me", "pijp me", "fuk", "fvck", "f*ck je", "k*t", "meneer G sucks", "hh 88", "18 88", "88 hh", "dikzak", "lelijkerd", "idioot", "jullie zijn dom", "De Kade is slecht", "wij haten Kade", "kutclub", "hou je bek"];
mag.forEach(t => klopt(!F.doekVies(t, C.clubVies), "het filter houdt een nette tekst tegen: " + t)); nee.forEach(t => klopt(F.doekVies(t, C.clubVies), "het filter laat dit door: " + t));
/* en zoals het echt gaat: eerst haalt de pagina of de server tekens als @ en * eruit */
for (const t of nee){ const s = C.EMBLEEM.schoon(t, 200).trim(); klopt(!s || maakDoek(C, F.doekVies).tekstFout(s), "na het schoonmaken komt dit erdoor: " + t + " (" + s + ")"); }
{ const w = {}; new Function("window", bron("naamfilter.js"))(w); klopt([...mag, ...nee].every(t => w.NAAMFILTER.doekVies(t, C.clubVies) === F.doekVies(t, C.clubVies)), "leermiddelen/naamfilter.js is oud: draai node server/maak-filter.js"); }

/* een club die naar een website heet, mag zijn eigen naam op het doek zetten, maar geen ander adres */
{ const D = maakDoek(C, F.doekVies), t = { naam: "Voetbal.nl", k1: "#F26749", k2: "#FBF6F1" }; klopt(D.vol(t).doek.tekst === "Hup Voetbal.nl" && !D.tekstFout("Kom op voetbal.nl", [], t.naam), "een club met een punt in de naam krijgt een leeg doek"); klopt(D.tekstFout("kijk op x.com", [], t.naam) && D.tekstFout("voetbal.nl en x.com", [], t.naam) && D.tekstFout("Voetbal.nl"), "een ander adres komt erdoor"); }
/* namen uit misbruikzaken: niet in een nieuwe clubnaam of stadionnaam. Wat al bestaat, blijft staan, maar komt niet op het doek */
{ for (const naam of ["FC Epstein", "Epst3in United"]) klopt((await api("x", "/start", { naam, k1: "#F26749", k2: "#FBF6F1", logo: "voetbal" }))._status === 400, "deze clubnaam mag: " + naam);
  klopt((await api("b", "/kleding", { stadionNaam: "Epstein Arena" }))._status === 400 && T("b").stadionNaam !== "Epstein Arena", "deze stadionnaam mag"); T("b").stadionNaam = "Epstein Arena"; klopt((await api("b", "/kleding", { rug: { naam: "KADE", nr: 4 } }))._status === 200, "een bestaande stadionnaam houdt de rest van de kleding tegen"); delete T("b").stadionNaam;
  klopt(maakDoek(C, F.doekVies).vol({ naam: "FC Epstein", k1: "#F26749", k2: "#FBF6F1" }).doek.tekst === "", "een bestaande naam komt vanzelf op het doek"); klopt(!F.vies("Epstein"), "in andere spellen kan dit een achternaam zijn"); }

/* ---------- voor 1 maart merkt niemand iets ---------- */
nu = om("2027-01-14T10:20:00+01:00"); await api("a", "/kleding", { rug: { naam: "ZEEDIJK", nr: 7 } }); klopt(T("a").rug && T("a").rug.naam === "ZEEDIJK", "de rugnaam is niet bewaard");
await api("a", "/test/speel", {}); const uitslag = L.lg.dagen[L.lg.dagen.length - 1], weds = async () => { const l = []; for (let m = 0; m < 104; m++){ const w = await api("b", "/wedstrijd?dag=" + encodeURIComponent(uitslag) + "&div=1&m=" + m); if (w.sim) l.push(w); } return l; };
{ klopt(!C.updateAan("2.3") && !C.doekAan(), "2.3 is in januari al open"); const j = js(await api("a", "?licht=1")), w = await weds(); klopt(w.length > 0, "er is geen wedstrijd gespeeld"); klopt(!/"doek"/.test(j) && !w.some(x => x.thuisDoek), "voor 1 maart stuurt de server al een spandoek mee");
  const r = await api("a", "/doek", { doek: { patroon: "banen" } }); klopt(r._status === 409 && !T("a").doek, "voor 1 maart kun je al een doek maken"); }
await api("a", "/test/updates", { id: "2.2", aan: 1 }); { const c = await lees("a"); klopt(c.rug.naam === "ZEEDIJK" && c.rug.nr === 7 && c.spelers.every(s => s.nr), "de vaste rugnummers wissen de naam op de rug: " + js(c.rug)); }
await api("a", "/test/updates", { id: "2.3", aan: 1 }); klopt(C.doekAan(), "2.3 gaat niet open");

/* ---------- een club begint met Hup en zijn naam ---------- */
{ const l = []; for (const i of IDS) l.push(await lees(i));
  klopt(l[0].doek.doek.tekst === "Hup FC Zeedijk" && l[0].doek.doek.k1 === "#F26749" && l[0].doek.sjaal.tekst === "naam", "het eerste doek: " + js(l[0].doek)); klopt(l[2].doek.doek.tekst === "Kanaalkoers Zuid-Beijerl", "een lange naam: " + l[2].doek.doek.tekst); klopt(IDS.every(i => !T(i).doek), "de standaard wordt bewaard, dan gaat hij niet mee met een nieuwe naam"); }
/* de pagina tekent hetzelfde ontwerp als de server bedoelt */
{ const w = { CLUBBAAS: C, EMBLEEM: C.EMBLEEM, NAAMFILTER: F }; new Function("window", "EMBLEEM", "document", bron("clubbaas-doek.js"))(w, C.EMBLEEM, {}); const W = w.CBW_DOEK, sleutels = l => l.map(x => x[0]).sort().join(), D = W.deel;
  klopt(W.MAX === DOEKMAX, "de lengte is anders op de pagina"); [["doek", "patroon", D.DP], ["doek", "letter", D.LT], ["doek", "emb", D.DE], ["sjaal", "patroon", D.SP], ["sjaal", "tekst", D.ST], ["sjaal", "emb", D.SE]].forEach(q => klopt(sleutels(q[2]) === DOEKKEUS[q[0]][q[1]].slice().sort().join(), "andere keuzes op de pagina: " + q[0] + " " + q[1]));
  const D1 = maakDoek(C, F.doekVies); for (const c of [{ naam: "FC Zeedijk", k1: "#F26749", k2: "#FBF6F1" }, { naam: "Kanaalkoers Zuid-Beijerl", k1: "#14224C", k2: "#EA9836" }]) klopt(js(W.keur(null, c)) === js(D1.vol(c)) && js(W.keur(D1.vol(c), c)) === js(D1.vol(c)), "de standaard is anders op de pagina: " + js(W.keur(null, c)) + " en " + js(D1.vol(c)));
  klopt(W.keur({ doek: { weg: 1, tekst: "" }, sjaal: {} }, { naam: "x" }).doek.weg === 1, "de pagina vergeet dat een doek weg is"); klopt(W.tekstFout("0612345678") && !W.tekstFout("Kampioen 2027") && W.tekstFout("ku t club"), "de pagina keurt anders"); }

/* ---------- bewaren ---------- */
{ const m = T("a").munten; let j = await api("a", "/doek", { doek: { tekst: "Kom op <b>Zeedijk</b>!", patroon: "banen", k2: "#ea9836", letter: "verf", emb: "twee" } }); klopt(j.club && j.club.doek.doek.tekst === "Kom op bZeedijkb" && j.club.doek.doek.k2 === "#EA9836" && j.club.munten === m, "bewaren: " + js(j.club ? j.club.doek : j));
  j = await api("a", "/doek", { doek: { tekst: "Hup FC Zeedijk", patroon: "golven" } }); klopt(js(T("a").doek) === '{"d":{"patroon":"golven"}}', "er wordt te veel bewaard: " + js(T("a").doek));
  const mis = [{ doek: { tekst: "ku t club" } }, { doek: { tekst: "bel 0612345678" } }, { doek: { patroon: "delfts" } }, { doek: { k1: "red" } }, { doek: { k1: "#FFF\"><script>" } }, { doek: { tekst: { x: 1 } } }, { doek: null }, { doek: [] }, { doek: { tekst: "a".repeat(5000) } }, { sjaal: { tekst: "vies" } }, { sjaal: 4 }, {}], voor = js(T("a").doek);
  for (const o of mis){ const r = await api("a", "/doek", o); klopt(r._status === 400 && r.fout && js(T("a").doek) === voor, "dit had geweigerd moeten worden: " + js(o).slice(0, 80) + " " + r._status); }
  j = await api("a", "/doek", { doek: { tekst: "Deze tekst is veel te lang voor een spandoek" } }); klopt(j.club.doek.doek.tekst.length <= DOEKMAX, "een te lange tekst komt erdoor"); j = await api("a", "/doek", { doek: { tekst: "" } }); klopt(j.club.doek.doek.tekst === "", "een doek zonder tekst kan niet");
  await api("a", "/doek", { doek: { tekst: "Kom op Zeedijk", patroon: "helft" }, sjaal: { patroon: "ruiten", tekst: "doek" } }); const s = T("a").doek.s; await api("a", "/doek", { doek: { patroon: "rand" } }); klopt(js(T("a").doek.s) === js(s), "het doek bewaren verandert de sjaal"); await api("a", "/doek", { doek: { tekst: "Kom op Zeedijk", patroon: "helft" } });
  /* een andere clubnaam gaat vanzelf mee */
  await zet("d", { naam: "SV Dijkzicht" }); klopt((await lees("d")).doek.doek.tekst === "Hup SV Dijkzicht", "het doek houdt de oude clubnaam"); }

/* ---------- de intro: alleen thuis, voor iedereen ---------- */
const vanA = async () => (await weds()).filter(w => w.thuis.naam === "FC Zeedijk" || w.uit.naam === "FC Zeedijk");
{ const w = await weds(); w.forEach(x => klopt(x.thuis.bot ? !x.thuisDoek : x.thuisDoek && x.thuisDoek.doek.tekst.length > 0, "het doek bij " + x.thuis.naam + " - " + x.uit.naam + ": " + js(x.thuisDoek)));
  klopt(!w.some(x => /doekWeg|"doek":\{"d"/.test(js(x))), "de wedstrijd lekt hoe het bewaard is"); const st = [...obj("liga").ctx.storage.m].filter(([k]) => k.startsWith("wed:")); klopt(st.length && !st.some(([, v]) => /thuisDoek|"doek"/.test(js(v))), "het doek staat in een bewaarde wedstrijd");
  /* zorg dat a thuis speelt, dan ziet b zijn tekst */
  const [k, v] = st[0]; v.ids[0] = "a"; obj("liga").ctx.storage.m.set(k, v); const d = k.split(":"), x = await api("b", "/wedstrijd?dag=" + encodeURIComponent(d[1]) + "&div=" + d[2] + "&m=" + d[3]); klopt(x.thuisDoek && x.thuisDoek.doek.tekst === "Kom op Zeedijk" && x.thuisDoek.sjaal.tekst === "doek", "een ander ziet het doek van de thuisclub niet: " + js(x.thuisDoek));
  obj("liga").ctx.storage.m.set(k, { ...v, beker: true }); klopt(!(await api("b", "/wedstrijd?dag=" + encodeURIComponent(d[1]) + "&div=" + d[2] + "&m=" + d[3])).thuisDoek, "in het bekerstadion hangt een clubdoek"); obj("liga").ctx.storage.m.set(k, v);

  /* ---------- de docent ---------- */
  const kijk = () => api("b", "/wedstrijd?dag=" + encodeURIComponent(d[1]) + "&div=" + d[2] + "&m=" + d[3]), rij = async id => (await api("a", "/test/beheer-lijst", {})).divs.flatMap(q => q.clubs).find(c => c.id === id);
  let r = await rij("a"); klopt(r.doek.doek.tekst === "Kom op Zeedijk" && r.doekEigen && r.doek.sjaal.patroon === "ruiten" && !(await rij("b")).doekEigen && (await rij("b")).doek.doek.tekst === "Hup De Kade", "Beheer ziet niet alle doeken: " + js(r.doek));
  let z = await zet("a", { doekWeg: "doek" }); klopt(z.wat.join() === "doek" && z.club.doek.doek.weg === 1 && js(z.club.doekWeg) === '["Kom op Zeedijk"]', "weghalen: " + js(z)); klopt((await zet("a", { doekWeg: "doek" })).wat.length === 0 && (await zet("a", { doekWeg: "__proto__" })).wat.length === 0, "twee keer weghalen, of iets anders weghalen");
  let c = await lees("a"), w2 = await kijk(); klopt(c.doek.doek.weg === 1 && !/Kom op/.test(js(c.doek)) && w2.thuisDoek.doek.weg === 1 && !w2.thuisDoek.sjaal.weg && !/Kom op/.test(js(w2.thuisDoek)), "een weggehaald doek hangt er nog: " + js(w2.thuisDoek)); klopt(c.nieuws[0].s === "beheer", "de leerling krijgt geen bericht");
  /* het komt niet vanzelf terug */
  delete obj("c:a").tm; nu += 40 * 864e5; await api("a", "/doek", { sjaal: { patroon: "banen" } }); c = await lees("a"); klopt(c.doek.doek.weg === 1 && c.doek.sjaal.patroon === "banen", "door de sjaal te bewaren komt het doek terug");
  for (const t of ["Kom op Zeedijk", "KOM OP, ZEEDIJK.", "kom-op zeedijk", "Kom op Zeedijkk", "Kom op Zeedijk 2", "2 Kom op Zeedijk", "Kom op Zeedijks", "Ja kom op Zeedijk nu"]) klopt((await api("a", "/doek", { doek: { tekst: t } })).fout?.includes("weggehaald"), "de weggehaalde tekst kan weer: " + t);
  c = (await api("a", "/doek", { doek: { tekst: "Samen sterk" } })).club; klopt(c.doek.doek.tekst === "Samen sterk" && !c.doek.doek.weg && (await kijk()).thuisDoek.doek.tekst === "Samen sterk", "een nieuw doek hangt er niet");
  /* een weggehaalde sjaal komt ook niet terug, ook niet na een andere sjaal ertussen; een andere mag wel */
  await zet("a", { doekWeg: "sjaal" }); klopt((await api("a", "/doek", { sjaal: { patroon: "banen" } })).fout?.includes("sjaal weggehaald") && (await lees("a")).doek.sjaal.weg === 1, "dezelfde sjaal kan zo weer terug"); klopt((await api("a", "/doek", { sjaal: { patroon: "helft" } })).club.doek.sjaal.patroon === "helft" && (await api("a", "/doek", { sjaal: { patroon: "banen" } }))._status === 400, "een andere sjaal mag niet, of de oude daarna weer wel");
  await zet("a", { doekWeg: "sjaal" }); await zet("a", { doekTerug: "sjaal" }); T("a").doek.s = { patroon: "banen" }; delete T("a").sjaalWeg;
  await zet("a", { doekWeg: "doek" }); await zet("a", { doekWeg: "sjaal" }); klopt(!(await kijk()).thuisDoek && (await rij("a")).doek.sjaal.weg === 1, "met allebei weg stuurt de intro nog iets"); z = await zet("a", { doekTerug: "doek" }); klopt(z.club.doek.doek.tekst === "Samen sterk" && !z.club.doek.doek.weg && z.club.doek.sjaal.weg === 1, "terugzetten: " + js(z.club.doek)); await zet("a", { doekTerug: "sjaal" }); klopt((await lees("a")).doek.sjaal.patroon === "banen", "de sjaal komt niet terug zoals hij was"); klopt(!T("a").sjaalWeg && (await api("a", "/doek", { sjaal: { patroon: "banen" } }))._status === 200, "na terugzetten door de docent mag de sjaal nog steeds niet");
  /* ook het eerste doek (Hup en de naam) kan weg */
  await zet("b", { doekWeg: "doek" }); klopt((await lees("b")).doek.doek.weg === 1 && (await api("b", "/doek", { doek: {} })).fout?.includes("weggehaald") === true || (await lees("b")).doek.doek.tekst !== "Hup De Kade", "het eerste doek komt terug met dezelfde tekst: " + js((await lees("b")).doek.doek)); await zet("b", { doekTerug: "doek" });
  /* het hele onderdeel uit */
  await api("a", "/test/updates", { deel: "doek", uit: 1 }); klopt(!C.doekAan() && !("doek" in await lees("a")) && !(await kijk()).thuisDoek && (await api("a", "/doek", { doek: { patroon: "effen" } }))._status === 409, "met het onderdeel uit is er nog een doek"); klopt((await rij("a")).doek.doek.tekst === "Samen sterk", "Beheer ziet de doeken niet als het onderdeel uit staat"); await api("a", "/test/updates", { deel: "doek", aan: 1 }); klopt((await lees("a")).doek.doek.tekst === "Samen sterk", "na aanzetten is het doek kwijt");
}
{ const s = readFileSync(new URL("./index.js", import.meta.url), "utf8"), b = bron("beheer.html"); klopt(/"embleemTekst", "marktUit", "doekWeg", "doekTerug"/.test(s), "Beheer kan het weghalen niet doorsturen"); klopt(/data-cbdeel="doeken"/.test(b) && /data-cbpaneel="doeken"/.test(b) && /data-cbdoekzet/.test(b), "het blok in Beheer ontbreekt"); klopt(C.LOSDELEN.some(x => x[0] === "doek"), "het onderdeel staat niet bij de losse schakelaars"); }

/* ---------- de bestanden ---------- */
{
  const kb = f => gzipSync(bron(f), { level: 9 }).length / 1000;
  for (const f of ["clubbaas-doek.js", "clubbaas-ontwerp.js", "clubbaas-terrein.js", "clubbaas-terrein-bouw.js"]){ klopt(existsSync(pad(f)) && kb(f) <= 25, f + " is te groot: " + kb(f).toFixed(1) + " kB"); new Function(bron(f)); klopt(!/[\u2013\u2014]/.test(bron(f)) && !/\p{Extended_Pictographic}/u.test(bron(f)), f + ": een gedachtestreepje of emoji"); }
  const los = /clubbaas-(terrein|terrein-bouw|ontwerp)\.(js|css)/; klopt(!los.test(bron("clubbaas.html")) && !los.test(bron("clubbaas.js")) && !los.test(bron("../sw.js")) && !/clubbaas-doek/.test(bron("clubbaas.html") + bron("../sw.js")), "een onderdeel van 2.3 laadt al mee met het eerste scherm");
  const u = C.UPDATES.find(x => x.id === "2.3"); for (const w of ["Je hele club in 3D", "Een spandoek en een sjaal"]){ const p = u.punten.find(x => x[1] === w); klopt(p && p[2].length < 150 && C.heeftIcoon(p[0]), "bij 2.3 ontbreekt: " + w); } klopt(!/[\u2013\u2014]/.test(js(u)), "een gedachtestreepje bij 2.3");
  klopt(/kan\('2\.3'\) \? '<div class="cb-kaart cb-terreinkaart"/.test(bron("clubbaas.js")), "de kaart naar het terrein wacht niet op 2.3");
}

/* ---------- in een echte browser (alleen met --scherm en --cdp): een worker met een lege opslag en een Edge die al draaien ---------- */
if (arg("scherm") && arg("cdp")){
  Date.now = echtNu; const S = arg("scherm"), ID = "ter" + echtNu().toString(36), w = ms => new Promise(k => setTimeout(k, ms));
  const post = (p, b) => fetch(S + "/api/clubbaas" + p + "?test=" + ID, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json()), haal = p => fetch(S + "/api/clubbaas" + p + (p.includes("?") ? "&" : "?") + "test=" + ID).then(r => r.json());
  await post("/start", { naam: "SC " + ID.slice(-6), k1: "#F26749", k2: "#14224C", logo: "raket" }); for (const id of ["2.1", "2.2", "2.3"]) await post("/test/updates", { id, aan: 1 }); for (const deel of ["stadion", "doek", "intro"]) await post("/test/updates", { deel, aan: 1 }); await post("/gepresenteerd", { alles: 1 });
  const ver = await (await fetch("http://127.0.0.1:" + arg("cdp") + "/json/version")).json(), ws = new WebSocket(ver.webSocketDebuggerUrl), wacht = new Map(), stuk = []; let nr = 0, hang = false; await new Promise((k, f) => { ws.onopen = k; ws.onerror = f; });
  const zeg = (method, params, sessionId) => new Promise((k, f) => { wacht.set(++nr, [k, f]); ws.send(JSON.stringify({ id: nr, method, params: params || {}, sessionId })); });
  ws.onmessage = e => { const b = JSON.parse(e.data); if (b.id){ const x = wacht.get(b.id); wacht.delete(b.id); b.error ? x[1](new Error(b.error.message)) : x[0](b.result); } else if (b.method === "Fetch.requestPaused"){ if (!hang) zeg("Fetch.continueRequest", { requestId: b.params.requestId }, b.sessionId).catch(() => {}); } else if (b.method === "Runtime.exceptionThrown") stuk.push((b.params.exceptionDetails.exception || {}).description || b.params.exceptionDetails.text); };
  const { browserContextId } = await zeg("Target.createBrowserContext"), { targetId } = await zeg("Target.createTarget", { url: "about:blank", browserContextId }), { sessionId } = await zeg("Target.attachToTarget", { targetId, flatten: true }), s = (m, p) => zeg(m, p, sessionId);
  const J = async x => { const r = await s("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description); return r.result.value; };
  const tot = async (x, ms) => { for (let i = 0; i < (ms || 12000) / 100; i++){ await w(100); if (await J("!!(" + x + ")").catch(() => 0)) return true; } return false; };
  const open = async (scherm, b, h) => { await s("Emulation.setDeviceMetricsOverride", { width: b, height: h, deviceScaleFactor: 1, mobile: b < 700 }); await s("Page.navigate", { url: S + "/404.html" }); await w(300); await J("localStorage.setItem('cb-update','u2.3');localStorage.setItem('cb-scherm','" + scherm + "')"); await s("Page.navigate", { url: S + "/leermiddelen/clubbaas.html?test=" + ID }); return tot("window.CBLATER&&CBKERN.club", 15000); };
  const klik = q => J("document.querySelector('" + q + "').click()");
  try {
    await s("Page.enable"); await s("Runtime.enable");
    for (const [b, h] of [[1366, 768], [390, 844]]){
      const m = " (" + b + " breed)"; await open("huis", b, h); await J("[].forEach.call(document.querySelectorAll('dialog[open]'),function(d){d.close()})"); klopt(await tot("document.querySelector('[data-terrein]')") && !await J("!!(window.TONEEL||window.CBW_DOEK||window.CBW_TERREIN)"), "scherm: geen knop naar het terrein, of het laadt al mee" + m);
      await klik("[data-terrein]"); klopt(await tot("document.querySelector('.ct')&&document.querySelector('.ct-laden').hidden&&document.querySelectorAll('.ct-label').length===5"), "scherm: het terrein komt niet" + m); klopt(await J("document.documentElement.scrollWidth<=innerWidth"), "scherm: het terrein is te breed" + m); await w(300);
      klopt(await J("[].every.call(document.querySelectorAll('.ct-label:not(.uit)'),function(l){var r=l.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})"), "scherm: een label valt buiten beeld" + m);
      await klik(".ct-label[data-id=academie]"); await w(400); klopt(await J("document.querySelector('.ct-paneel h3').textContent") === "Jeugdacademie", "scherm: tikken op de academie" + m); await klik(".ct-acties [data-ct=naar]"); await w(900);
      klopt(await J("CBKERN.scherm==='training'&&!document.querySelector('.ct,.tn-dlg')&&(function(){var k=document.getElementById('bwPaneel');if(!k)return false;var r=k.getBoundingClientRect();return /academie/i.test(k.querySelector('h3').textContent)&&r.top<innerHeight&&r.bottom>0})()"), "scherm: je komt niet bij de academie uit" + m);
      /* van het terrein naar het spandoek, en terug */
      await J("CBKERN.naar('huis')"); await w(300); await klik("[data-terrein]"); await tot("document.querySelector('.ct-laden')&&document.querySelector('.ct-laden').hidden"); await klik(".ct-label[data-id=stadion]"); await klik(".ct-acties [data-id=doek]"); klopt(await tot("document.querySelector('.cbo:not(.laadt)')"), "scherm: het spandoek opent niet" + m);
      const tekst = "Samen " + b; await J("(function(){var i=document.getElementById('cbo-tekst');i.value='ku t club';i.dispatchEvent(new Event('input',{bubbles:true}))})()"); klopt(await J("document.getElementById('cbo-tekst').getAttribute('aria-invalid')") === "true", "scherm: een lelijke tekst krijgt geen uitleg" + m);
      await J("(function(){var i=document.getElementById('cbo-tekst');i.value='" + tekst + "';i.dispatchEvent(new Event('input',{bubbles:true}))})()"); await klik("[data-d=bewaar]"); await w(700); klopt((await haal("?licht=1")).club.doek.doek.tekst === tekst, "scherm: bewaren lukt niet" + m); await klik("[data-d=sluit]"); klopt(await tot("document.querySelector('.ct')&&!document.querySelector('.cbo')"), "scherm: na het spandoek kom je niet terug op het terrein" + m); await w(600); await klik("[data-ct=dicht]"); await w(200); klopt(!await J("document.querySelector('.ct,.tn-dlg')"), "scherm: het terrein sluit niet" + m);
    }
    /* weggehaald door de docent, en zonder 3D */
    await post("/test/beheer-zet", { doekWeg: "doek" }); await post("/test/updates", { deel: "stadion", uit: 1 }); await open("huis", 1366, 768); await J("[].forEach.call(document.querySelectorAll('dialog[open]'),function(d){d.close()});CBLATER.doekOpen(null,'doek')"); klopt(await tot("document.querySelector('.cbo-weg')&&document.querySelectorAll('.cbo-plat canvas').length===2"), "scherm: geen uitleg dat het doek weg is, of geen platte weergave"); klopt(await J("(function(){var c=document.querySelectorAll('.cbo-plat canvas'),a=c[0].getBoundingClientRect(),b=c[1].getBoundingClientRect();return a.bottom<=b.top&&!window.CB3D})()"), "scherm: plat staan doek en sjaal over elkaar, of 3D laadt toch");
    await klik("[data-d=sluit]"); await w(300); await klik("[data-terrein]"); klopt(await tot("document.querySelectorAll('.ct-kaart').length===5"), "scherm: geen plat terrein"); await post("/test/updates", { deel: "stadion", aan: 1 }); await post("/test/beheer-zet", { doekTerug: "doek" });
    /* de intro bij een thuiswedstrijd */
    let n1 = null; for (let i = 0; i < 6 && !n1; i++){ await post("/test/speel", {}); n1 = (await haal("?licht=1")).club.nieuws.find(x => x.thuis && (x.s === "wedstrijd" || x.s === "vrij")); } if (n1){ await open("huis", 1366, 768); await J("[].forEach.call(document.querySelectorAll('dialog[open]'),function(d){d.close()});(function(){var x=document.createElement('button');x.setAttribute('data-kijk','" + [n1.dag, n1.div, n1.m].join("|") + "');document.body.appendChild(x);x.click()})()"); klopt(await tot("document.querySelector('.cb-intro3d')&&window.CBW_DOEK"), "scherm: de intro hangt geen doek op"); await w(3500);
      /* blijft het bestand met het doek hangen, dan begint de wedstrijd zonder */
      await s("Network.enable"); await s("Network.setBypassServiceWorker", { bypass: true }); await s("Network.setCacheDisabled", { cacheDisabled: true }); await open("vragen", 1366, 768); await J("Object.keys(localStorage).forEach(function(k){if(/^cb-intro3d-/.test(k))localStorage.removeItem(k)});[].forEach.call(document.querySelectorAll('dialog[open]'),function(d){d.close()})"); hang = true; await s("Fetch.enable", { patterns: [{ urlPattern: "*clubbaas-doek.js*" }] });
      await J("(function(){var x=document.createElement('button');x.setAttribute('data-kijk','" + [n1.dag, n1.div, n1.m].join("|") + "');document.body.appendChild(x);x.click()})()"); klopt(await tot("document.querySelector('.cb-intro3d')", 9000) && !await J("!!window.CBW_DOEK"), "scherm: de wedstrijd wacht op het spandoek"); hang = false; await s("Fetch.disable"); await w(2500); } else console.log("scherm: geen thuiswedstrijd, de intro is niet bekeken");
    if (arg("beheer")){
      await s("Page.navigate", { url: S + "/404.html" }); await w(300); await J("localStorage.setItem('lg-beheer','" + arg("beheer") + "');localStorage.setItem('lg-cb-deel','doeken')"); await s("Page.navigate", { url: S + "/leermiddelen/beheer.html#clubbaas" }); klopt(await tot("document.querySelector('#cbDoekLijst canvas')", 20000), "scherm: Beheer tekent geen doeken");
      const q = "article[data-cbdoekclub*=\"" + ID + "\"] [data-wat=doek]"; await klik(q); klopt(await tot("/terugzetten/.test(document.querySelector('" + q + "').textContent)"), "scherm: weghalen in Beheer lukt niet"); klopt((await haal("?licht=1")).club.doek.doek.weg === 1, "scherm: na weghalen in Beheer hangt het doek er nog"); await klik(q); await w(900); klopt(!(await haal("?licht=1")).club.doek.doek.weg, "scherm: terugzetten in Beheer lukt niet");
      await klik("[data-cbdoekzet=uit]"); await w(1500); klopt(!(await haal("?licht=1")).club.doek, "scherm: het onderdeel gaat niet uit"); await klik("[data-cbdoekzet=aan]"); await w(1500); klopt((await haal("?licht=1")).club.doek, "scherm: het onderdeel gaat niet weer aan");
    }
    klopt(!stuk.length, "scherm: fouten op de pagina: " + stuk.slice(0, 3).join(" | "));
  } catch (e){ klopt(false, "scherm: " + e.message); }
  finally { await zeg("Target.closeTarget", { targetId }).catch(() => {}); await zeg("Target.disposeBrowserContext", { browserContextId }).catch(() => {}); ws.close(); }
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("Het terrein en het spandoek kloppen (" + n + " controles).");
