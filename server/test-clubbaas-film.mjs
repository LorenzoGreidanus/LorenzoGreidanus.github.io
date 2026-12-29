/* Test voor de trailer met de echte clubs, via de echte Worker (server/index.js) met een nagebootste opslag:

     node server/test-clubbaas-film.mjs

   Loopt na: wat er in de download van de clubs zit, dat niemand er zonder de beheersleutel bij kan, en de besloten film: uploaden, in stukken
   afspelen, wie hem mag zien en wanneer, uitzetten, vervangen en wissen. Er staat ook in dat de film nooit in de map van de site belandt. */
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const W = await import("./index.js"), C = globalThis.CLUBBAAS, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
let nu = Date.UTC(2027, 0, 5, 9); Date.now = () => nu;
const SLEUTEL = "nep-" + "x".repeat(12), objs = {}, naar = {};
const ruimte = (K, soort) => ({ idFromName: x => x, get: x => ({ fetch: async (u, i) => { naar[soort + ":" + x] = (naar[soort + ":" + x] || 0) + 1; return obj(K, soort, x).fetch(u instanceof Request ? u : new Request(u, i)); } }) });
const env = { BEHEER: SLEUTEL, POORT: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{"ok":true}') }) }, ASSETS: { fetch: async () => new Response("bestand") } };
env.CLUBBAAS = ruimte(W.Clubbaas, "cb");
function obj(K, soort, x){
  const k = soort + ":" + x;
  if (!objs[k]){
    const m = new Map(), storage = { m, get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)),
      put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); }, delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => 1, setAlarm: async () => {},
      list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
    objs[k] = new K({ storage, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env); objs[k].st = storage;
  }
  return objs[k];
}
const vraag = (pad, o) => W.default.fetch(new Request("http://localhost" + pad, o), env, { waitUntil(){} });
const beheer = (pad, o) => vraag("/api/beheer/" + pad, Object.assign({}, o, { headers: Object.assign({ "x-beheer": SLEUTEL }, o && o.headers) }));
const start = (id, body) => vraag("/api/clubbaas/start?test=" + id, { method: "POST", body: JSON.stringify(body) }).then(r => r.json());
const lees = (id, pad) => vraag("/api/clubbaas" + pad + (pad.indexOf("?") < 0 ? "?" : "&") + "test=" + id).then(r => r.json());

await start("geheimeleerling", { naam: "FC Zeedijk", k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" }); await start("tweede", { naam: "De Kade", k1: "#F26749", k2: "#14224C", logo: "anker" });
const L = objs["cb:liga"], A = objs["cb:c:test:geheimeleerling"]; klopt(L && A && A.tm, "de clubs zijn niet gestart");
/* alles aan de club wat er niet uit mag, met een woord dat overal te vinden is */
const P = ["#204ECF", "#FBF6F1", "#EA9836", "#14224C"];
Object.assign(A.tm, { munten: 98765, stadionNaam: "De Zeedijkarena", stadion: 4, sponsor: "GEHEIMSPONSOR", klas: "GEHEIMEKLAS", rug: { naam: "GEHEIMERUG" }, embleem: { pal: P, e: { s1: { id: "wolf" }, lint: { st: "boog", bron: "eigen", eigen: "Sinds altijd" } } } });
{ const t = C.tenues(A.tm); Object.assign(t.thuis, { patroon: "camo", schaal: 150, k3: "#F26749" }); A.tm.tenues = t; A.tm.patroon = "camo"; }
A.tm.spelers.forEach((s, i) => { s.naam = "GEHEIMESPELER " + i; }); await A.bewaarClub(true);
{ const s = await A.clubFetch("/snapnu", {}, new URL("https://club/snapnu")).then(r => r.json()); await L.st.put("snap:test:geheimeleerling", Object.assign(s, { accountcode: "GEHEIMECODE" })); }

/* ---------- de download ---------- */
{
  const voor = JSON.stringify([...L.st.m]), r = await beheer("clubbaas-trailer"), tekst = await r.text(), j = JSON.parse(tekst);
  klopt(r.status === 200 && j.clubs.length === 2, "de lijst klopt niet: " + r.status + " " + tekst.slice(0, 200));
  klopt(!/GEHEIM|geheimeleerling|test:|98765|"munten"|"spelers"|"selectie"|"elf"|"rivaal"|"titels"|"kw"/.test(tekst), "er zit iets in de download dat er niet in hoort: " + (/.{20}(GEHEIM|geheimeleerling|test:|98765|"munten"|"spelers"|"selectie"|"elf"|"rivaal"|"titels"|"kw").{20}/.exec(tekst) || [""])[0]);
  const mag = ["naam", "div", "k1", "k2", "patroon", "logo", "vorm", "letters", "emb", "uitK1", "uitK2", "uitPat", "keeK1", "keeK2", "keePat", "px", "stadion", "stadionNaam"], extra = j.clubs.flatMap(c => Object.keys(c)).filter(k => mag.indexOf(k) < 0);
  klopt(Object.keys(j).join() === "clubs,uit" && !extra.length, "onbekende velden in de download: " + extra.join());
  const z = j.clubs.filter(c => c.naam === "FC Zeedijk")[0], k = j.clubs.filter(c => c.naam === "De Kade")[0];
  klopt(z.div === 1 && z.stadion === 4 && z.stadionNaam === "De Zeedijkarena" && z.k1 === "#204ECF" && z.px.t.schaal === 150 && z.emb.e.s1.id === "wolf" && z.emb.e.lint.eigen === "Sinds altijd", "naam, kleuren, embleem, tenue of stadion ontbreekt: " + JSON.stringify(z));
  klopt(!z.emb.i && Object.keys(z.emb).every(x => "penaj".indexOf(x) >= 0), "het merk van de club gaat mee in het embleem"); klopt(k.logo === "anker" && !k.emb && !("stadionNaam" in k), "een club met een gewoon logo klopt niet");
  klopt(C.clubLogo(z, 60).indexOf("<svg") === 0 && C.clubLogo(k, 60).indexOf("<svg") === 0, "het embleem is niet te tekenen");
  klopt(JSON.stringify([...L.st.m]) === voor, "de download verandert iets in de liga");
  /* een tekst die de docent weghaalde, komt niet mee */
  const merk = (await L.st.get("snap:test:geheimeleerling")).emb.i; klopt(!!merk, "de club heeft geen merk in het embleem"); await L.ligaFetch("/embleemweg", { i: merk, t: ["Sinds altijd"] }, new URL("https://liga/")); klopt((await beheer("clubbaas-trailer").then(r => r.text())).indexOf("Sinds altijd") < 0, "een weggehaalde tekst komt mee in de download");
}
for (const [wat, o] of [["zonder sleutel", {}], ["met een verkeerde sleutel", { headers: { "x-beheer": "fout" } }]]){ const r = await vraag("/api/beheer/clubbaas-trailer?test=tweede", o), t = await r.text(); klopt(r.status === 403 && t.indexOf("Zeedijk") < 0, wat + " zijn de clubs op te vragen: " + r.status); }
/* ---------- uitvinken ---------- */
{
  const lijst = () => beheer("clubbaas-trailer").then(r => r.json()), zet = w => beheer("clubbaas-trailer", { method: "POST", body: JSON.stringify(w) }), mee = j => j.clubs.filter((c, i) => j.uit.indexOf(i) < 0).map(c => c.naam).join();
  klopt(mee(await lijst()) === "De Kade,FC Zeedijk", "niet alle clubs staan aan het begin aan"); klopt((await zet({})).status === 400 && (await zet({ doe: "zet" })).status === 400 && (await beheer("clubbaas-trailer", { method: "DELETE" })).status === 405, "een onbekende opdracht wordt aangenomen");
  klopt((await zet({ doe: "zet", naam: "FC Zeedijk", uit: true })).status === 200 && mee(await lijst()) === "De Kade", "uitvinken werkt niet"); klopt((await zet({ doe: "zet", naam: "Bestaat Niet", uit: true })).status === 409, "een club die er niet is, geeft geen fout");
  /* de leerling geeft zijn club een andere naam: hij blijft uit */
  const r = await vraag("/api/clubbaas/clubnaam?test=geheimeleerling", { method: "POST", body: JSON.stringify({ naam: "Nieuwe Zeedijk" }) }), j = await lijst(); klopt(r.status === 200 && j.clubs.some(c => c.naam === "Nieuwe Zeedijk") && mee(j) === "De Kade", "na een nieuwe naam doet een uitgevinkte club weer mee: " + r.status + " " + mee(j));
  /* en ook als hij stopt en opnieuw begint. Van het account blijft bij de lijst niets staan */
  { const oud = objs["cb:liga"].st, s = await oud.get("snap:test:geheimeleerling"), divs = L.lg.divs, d = Object.keys(divs).find(k => divs[k].clubs.indexOf("test:geheimeleerling") >= 0), c = divs[d].clubs.slice(); await oud.delete("snap:test:geheimeleerling"); divs[d].clubs = c.filter(x => x !== "test:geheimeleerling"); klopt((await lijst()).uit.length === 0 && (await zet({ doe: "zet", naam: "De Kade", uit: true })).status === 200, "een gestopte club telt nog mee"); await zet({ doe: "zet", naam: "De Kade", uit: false }); divs[d].clubs = c; await oud.put("snap:test:geheimeleerling", s); klopt(mee(await lijst()) === "De Kade", "na opnieuw beginnen doet een uitgevinkte club weer mee"); }
  klopt(!/test:|geheimeleerling|Zeedijk/.test(JSON.stringify(await L.st.get("traileruit"))), "bij het uitvinken blijft een account of naam staan"); klopt(!/[0-9a-f]{24}/.test(await beheer("clubbaas-trailer").then(r => r.text())), "het merk van een uitgevinkte club gaat mee");
  klopt((await zet({ doe: "zet", naam: "Nieuwe Zeedijk", uit: false })).status === 200 && mee(await lijst()) === "De Kade,Nieuwe Zeedijk", "weer aanvinken werkt niet"); await zet({ doe: "zet", naam: "De Kade", uit: true }); await zet({ doe: "alles" }); klopt((await lijst()).uit.length === 0, "alles aanvinken werkt niet");
  const q = await vraag("/api/beheer/clubbaas-trailer?test=tweede", { method: "POST", body: '{"doe":"alles"}' }); klopt(q.status === 403, "zonder sleutel kun je clubs aanvinken: " + q.status);
}
/* het bestand met de echte clubs en alles wat ervan gemaakt wordt, komt niet in de openbare repo en niet op de site */
for (const f of [".assetsignore"]){ const l = readFileSync(new URL("../" + f, import.meta.url), "utf8").split(/\r?\n/); for (const r of ["clubs-voor-de-trailer*.json", "trailer-club/", "trailer-besloten/"]) klopt(l.indexOf(r) >= 0, r + " staat niet in " + f); }
{ const r = await vraag("/api/clubbaas/beheer-trailer?test=tweede"), q = await vraag("/api/clubbaas/beheer-trailer?test=tweede", { method: "POST", body: "{}" }); klopt(r.status === 404 && q.status === 404, "een leerling komt bij de lijst: " + r.status + " " + q.status); }

/* ---------- de besloten film ---------- */
const { STUK, GROOTST } = await import("./clubbaas-film.js");
const maak = (n, zaad) => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = (i * 7 + zaad + (i >> 9)) & 255; b.set([0, 0, 0, 24, 102, 116, 121, 112], 0); return b; };
const doe = w => beheer("clubbaas-film", { method: "POST", body: JSON.stringify(w) }).then(async r => Object.assign(await r.json(), { status: r.status }));
const bij = (soort, id, i, b) => beheer("clubbaas-film?soort=" + soort + "&id=" + id + "&i=" + i, { method: "POST", body: b }).then(async r => Object.assign(await r.json(), { status: r.status }));
const stuur = async (soort, b) => { const j = await doe({ doe: "begin", soort, n: b.length, duur: 36.2, b: 1280, h: 720 }); for (let i = 0; i * STUK < b.length; i++) await bij(soort, j.id, i, b.slice(i * STUK, (i + 1) * STUK)); return doe({ doe: "klaar", soort, id: j.id }); };
const speel = (id, soort, range, meer) => vraag("/api/clubbaas/film/" + soort + ".mp4?" + (id ? "test=" + id : "") + (meer || ""), { headers: range ? { range } : {} });
const F1 = maak(2.5 * STUK, 1), F2 = maak(STUK + 5, 9), gelijk = (a, b) => a.length === b.length && Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0, bytes = async r => new Uint8Array(await r.arrayBuffer());

/* nog niets: niemand krijgt een film */
klopt((await lees("tweede", "/film")).aan === false && (await speel("tweede", "liggend")).status === 404, "er is een film terwijl er niets is neergezet");
/* neerzetten kan alleen met de sleutel */
for (const o of [{}, { method: "POST", body: '{"doe":"begin","soort":"liggend","n":100}' }]){ const r = await vraag("/api/beheer/clubbaas-film?soort=liggend", o); klopt(r.status === 403, "zonder sleutel kun je bij de film in beheer: " + r.status); }
klopt((await doe({ doe: "begin", soort: "liggend", n: GROOTST + 1 })).status === 413 && (await doe({ doe: "begin", soort: "anders", n: 999 })).status === 400 && (await doe({ doe: "wat" })).status === 400, "een te grote film of een onbekende opdracht wordt aangenomen");
{ const j = await doe({ doe: "begin", soort: "liggend", n: 1000 }), r = await bij("liggend", j.id, 0, new Uint8Array(1000)); klopt(r.status === 400 && /mp4/.test(r.fout), "iets anders dan een mp4 wordt aangenomen"); }
{ const j = await doe({ doe: "begin", soort: "liggend", n: F1.length }); klopt((await bij("liggend", j.id, 0, F1.slice(0, 99))).status === 400 && (await bij("liggend", j.id, 9, F1.slice(0, 99))).status === 400 && (await bij("liggend", "anders", 0, F1.slice(0, STUK))).status === 409, "een stuk dat niet klopt wordt bewaard"); await bij("liggend", j.id, 0, F1.slice(0, STUK)); klopt((await doe({ doe: "klaar", soort: "liggend", id: j.id })).status === 409 && (await lees("tweede", "/film")).aan === false, "een halve film staat online"); }
const V = objs["cb:film"].st.m, stukken = () => [...V.keys()].filter(k => k.startsWith("stuk:")).length;
klopt((await stuur("liggend", F1)).ok && stukken() === 3 && !V.has("op:liggend"), "uploaden lukt niet, of de afgebroken upload bleef liggen: " + stukken());
klopt([...V.values()].every(v => !(v instanceof Uint8Array) || v.length <= STUK) && [...V.keys()].every(k => /^(film|stuk:)/.test(k)) && ![...L.st.m.keys()].some(k => /^(film$|stuk:|op:)/.test(k)), "de film staat niet in zijn eigen object, of een stuk is te groot");

/* wie hem mag zien */
klopt((await beheer("clubbaas-film").then(r => r.json())).school === false, "beheer weet niet of de school bekend is");
const st = await lees("tweede", "/film"), v = st.film.liggend.v; klopt(st.aan && st.film.liggend.duur === 36 && st.film.staand.v === v && !("bord" in st.film), "de stand klopt niet: " + JSON.stringify(st));
for (const [wat, r] of [["zonder inloggen", await speel("", "liggend")], ["zonder inloggen op het bord", await speel("", "bord", "", "&bord=1")], ["zonder inloggen de stand", await vraag("/api/clubbaas/film")]]){ const t = await r.text(); klopt(r.status === 401 && t.length < 200 && t.indexOf(v) < 0, wat + " is er iets op te vragen: " + r.status); }
{ const r = await speel("zonderclub", "liggend"), j = await lees("zonderclub", "/film"); klopt(r.status === 403 && j.aan === false && !j.film, "zonder club is de film te zien: " + r.status); }
{ const j = await lees("zonderclub", "/film?bord=1"), r = await speel("zonderclub", "bord", "bytes=0-9"), t = await r.text(); klopt(j.aan === false && !j.film && r.status === 403 && t.indexOf(v) < 0, "een vreemd account zonder club krijgt de film via het digibord: " + r.status); }
{ const j = await lees("tweede", "/film?bord=1"), r = await speel("tweede", "bord", "bytes=0-9"); klopt(j.aan && j.film.bord.v === v && r.status === 206, "het digibord kan de film niet zien: " + r.status); }
/* zonder club kan het digibord hem alleen zien met een account van school of met het beheeraccount. Dit gaat via echte sessiekoekjes */
{
  const { schoolHash } = await import("./account.js"), b64 = b => Buffer.from(b).toString("base64url"), GEHEIM = "nep-geheim-voor-de-test", acc = { school: { school: await schoolHash("school-1") }, vreemd: { school: await schoolHash("andere") }, oud: {}, baas: { beheer: true } };
  const vak = async id => { const i = b64(JSON.stringify({ id })), k = await crypto.subtle.importKey("raw", new TextEncoder().encode(GEHEIM), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return "lg_sessie=" + i + "." + b64(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(i))); };
  const e2 = Object.assign({}, env, { MS_CLIENT_ID: "x", MS_CLIENT_SECRET: "x", SESSIE_GEHEIM: GEHEIM, ACCOUNT: { idFromName: x => x, get: id => ({ fetch: async () => acc[id] ? new Response(JSON.stringify(Object.assign({ ok: true }, acc[id]))) : new Response("{}", { status: 404 }) }) } });
  const kijk = async (id, tenant, pad) => W.default.fetch(new Request("http://localhost/api/clubbaas/film" + pad, { headers: Object.assign({ range: "bytes=0-9" }, id ? { cookie: await vak(id) } : {}) }), Object.assign({}, e2, tenant ? { CLUBBAAS_TENANT: tenant } : {}), { waitUntil(){} });
  for (const [id, tenant, mag] of [["school", "school-1", true], ["vreemd", "school-1", false], ["oud", "school-1", false], ["weg", "school-1", false], ["baas", "school-1", true], ["baas", "", true], ["school", "", false]]){
    const a = await kijk(id, tenant, "/bord.mp4"), j = await (await kijk(id, tenant, "?bord=1")).json(), l = await kijk(id, tenant, "/liggend.mp4"), wat = id + (tenant ? "" : " zonder CLUBBAAS_TENANT");
    klopt(a.status === (mag ? 206 : 403) && j.aan === mag && !!j.film === mag, "digibord, account " + wat + ": " + a.status + " " + JSON.stringify(j)); klopt(l.status === 403, "zonder club is de gewone vorm te zien, account " + wat + ": " + l.status);
  }
  klopt((await kijk("", "school-1", "/bord.mp4")).status === 401, "zonder sessie is het digibord te zien");
}
{ const r = await vraag("/api/clubbaas/film/liggend.mp4?test=tweede", { headers: { origin: "https://anders.nl" } }); klopt(r.status === 403, "een andere site kan de film opvragen"); }
klopt((await vraag("/api/clubbaas/film/stuk?test=tweede&soort=liggend&id=" + v + "&i=0")).status === 404 && (await vraag("/api/clubbaas/film?test=tweede", { method: "POST", body: '{"doe":"uit"}' })).status === 405, "een leerling komt bij de binnenkant van de film");

/* in stukken, over de grens van een stuk heen */
const N = F1.length;
for (const [range, status, van, tot] of [["", 200, 0, N - 1], ["bytes=0-1", 206, 0, 1], ["bytes=0-", 206, 0, N - 1], [`bytes=${STUK - 3}-${STUK + 3}`, 206, STUK - 3, STUK + 3], [`bytes=${STUK}-${2 * STUK - 1}`, 206, STUK, 2 * STUK - 1], ["bytes=-10", 206, N - 10, N - 1], [`bytes=${N - 1}-`, 206, N - 1, N - 1], [`bytes=2000000-${N * 9}`, 206, 2000000, N - 1], [`bytes=${N}-`, 416]]){
  const r = await speel("tweede", "liggend", range, "&v=" + v), b = await bytes(r); klopt(r.status === status, (range || "alles") + " geeft " + r.status);
  if (status === 416){ klopt(r.headers.get("content-range") === "bytes */" + N, "de grootte ontbreekt bij 416"); continue; }
  klopt(gelijk(b, F1.slice(van, tot + 1)), (range || "alles") + ": verkeerd stuk"); klopt(r.headers.get("content-length") === String(tot - van + 1) && r.headers.get("content-type") === "video/mp4" && r.headers.get("accept-ranges") === "bytes" && (status === 200 || r.headers.get("content-range") === `bytes ${van}-${tot}/${N}`), (range || "alles") + ": verkeerde koppen");
  klopt(r.headers.get("cache-control") === "private, no-store", "de film mag ergens bewaard worden: " + r.headers.get("cache-control"));
}
{ const r = await vraag("/api/clubbaas/film/liggend.mp4?test=tweede", { method: "HEAD" }); klopt(r.status === 200 && r.headers.get("content-length") === String(N) && !(await r.text()), "HEAD klopt niet"); }
{ const voor = naar["cb:film"]; await bytes(await speel("tweede", "liggend", "bytes=0-1")); klopt(naar["cb:film"] - voor === 2, "voor twee bytes wordt meer dan een stuk opgehaald"); }

/* dezelfde dagen als de gewone trailer, ook als de docent een datum verzet */
{ const wacht = () => { objs["cb:film"].filmOpen = 0; }, echt = nu; for (const [t, aan] of [["2027-01-04T07:59:59+01:00", false], ["2027-01-04T08:00:00+01:00", true], ["2027-01-08T13:59:00+01:00", true], ["2027-01-08T14:00:00+01:00", false]]){ nu = Date.parse(t); wacht(); klopt((await lees("tweede", "/film")).aan === aan && (await speel("tweede", "liggend", "bytes=0-9")).status === (aan ? 206 : 404) && C.trailerAan(nu) === aan, t + ": de film is " + (aan ? "dicht" : "al open")); }
  nu = echt; wacht(); await beheer("clubbaas-inst", { method: "POST", body: JSON.stringify({ update: { id: "2.2", t: Date.UTC(2027, 1, 1) } }) }); klopt((await lees("tweede", "/film")).aan === false, "met een verzette datum speelt de film toch"); await beheer("clubbaas-inst", { method: "POST", body: JSON.stringify({ update: { id: "2.2", weg: 1 } }) }); wacht(); klopt((await lees("tweede", "/film")).aan === true, "na het terugzetten speelt de film niet"); }

/* uitzetten werkt meteen, ook midden in het kijken; de docent kan hem dan nog wel bekijken */
{ const r = await speel("tweede", "liggend"), l = r.body.getReader(); await l.read(); await doe({ doe: "uit" }); let af = false; try { for (;;) if ((await l.read()).done) break; } catch (e){ af = true; } klopt(af, "de film loopt door nadat hij is uitgezet");
  klopt((await lees("tweede", "/film")).aan === false && (await speel("tweede", "liggend")).status === 404 && (await speel("tweede", "bord")).status === 404, "een film die uit staat, is nog te zien");
  const d = await beheer("clubbaas-film?soort=liggend"); klopt(d.status === 200 && gelijk(await bytes(d), F1), "de docent kan een film die uit staat niet bekijken"); await doe({ doe: "aan" }); klopt((await lees("tweede", "/film")).aan === true, "aanzetten werkt niet"); }

/* vervangen: tijdens het uploaden speelt de oude, daarna is die weg */
{ const j = await doe({ doe: "begin", soort: "liggend", n: F2.length }); await bij("liggend", j.id, 0, F2.slice(0, STUK)); klopt(gelijk(await bytes(await speel("tweede", "liggend")), F1), "tijdens het vervangen is de oude film stuk"); await bij("liggend", j.id, 1, F2.slice(STUK)); await doe({ doe: "klaar", soort: "liggend", id: j.id });
  klopt(gelijk(await bytes(await speel("tweede", "liggend")), F2) && (await speel("tweede", "liggend", "", "&v=" + v)).status === 404 && stukken() === 2, "vervangen klopt niet, of de oude stukken bleven liggen: " + stukken()); }
await stuur("staand", F1); { const j = await lees("tweede", "/film"); klopt(j.film.staand.v !== j.film.liggend.v && gelijk(await bytes(await speel("tweede", "staand")), F1) && gelijk(await bytes(await speel("tweede", "bord")), F2), "staand en digibord krijgen de verkeerde film"); }
/* stoppen en blijven steken */
{ const j = await doe({ doe: "begin", soort: "bord", n: F1.length }); await bij("bord", j.id, 0, F1.slice(0, STUK)); await doe({ doe: "stop", soort: "bord" }); klopt(stukken() === 5 && !V.has("op:bord"), "stoppen laat stukken liggen"); }
{ const j = await doe({ doe: "begin", soort: "bord", n: F1.length }), echt = nu; await bij("bord", j.id, 0, F1.slice(0, STUK)); nu += 7 * 36e5; await beheer("clubbaas-film"); klopt(!V.has("op:bord") && stukken() === 5, "een upload die bleef steken wordt niet opgeruimd"); nu = echt; }
await doe({ doe: "wis", soort: "liggend" }); klopt(gelijk(await bytes(await speel("tweede", "liggend")), F1) && stukken() === 3, "na het wissen speelt de overgebleven film niet"); await doe({ doe: "wis", soort: "staand" }); klopt(stukken() === 0 && (await lees("tweede", "/film")).aan === false, "wissen laat iets liggen");

/* (v819) de film van seizoen 2: een eigen plek en eigen dagen, los van de eerste */
{
  const echt = nu, wacht = () => { for (const k of ["cb:film", "cb:film2"]) if (objs[k]) objs[k].filmOpen = 0; }, doe2 = (w, o) => beheer("clubbaas-film?nr=2", Object.assign({ method: "POST", body: JSON.stringify(w) }, o)).then(r => r.json());
  const stuur2 = async (soort, b) => { const j = await doe2({ doe: "begin", soort, n: b.length, duur: 46 }); for (let i = 0; i * STUK < b.length; i++) await beheer("clubbaas-film?nr=2&soort=" + soort + "&id=" + j.id + "&i=" + i, { method: "POST", body: b.slice(i * STUK, (i + 1) * STUK) }); return doe2({ doe: "klaar", soort, id: j.id }); };
  await stuur("liggend", F1); nu = Date.parse("2027-02-23T09:00+01:00"); wacht();
  klopt((await lees("tweede", "/film?nr=2")).aan === false, "zonder film van seizoen 2 is er toch iets te zien, of de film van januari speelt");
  klopt((await stuur2("liggend", F2)).ok && objs["cb:film2"].st.m.has("film"), "de film van seizoen 2 staat niet op zijn eigen plek");
  klopt(Object.keys((await beheer("clubbaas-film").then(r => r.json())).soorten).join() === "liggend" && gelijk(await bytes(await beheer("clubbaas-film?soort=liggend")), F1) && gelijk(await bytes(await beheer("clubbaas-film?nr=2&soort=liggend")), F2), "de twee films lopen door elkaar in beheer");
  const kijk = (id, soort) => speel(id, soort, "", "&nr=2");
  for (const [t, een, twee] of [["2027-01-05T09:00+01:00", true, false], ["2027-02-22T07:59+01:00", false, false], ["2027-02-22T08:00+01:00", false, true], ["2027-03-05T16:59+01:00", false, true], ["2027-03-05T17:00+01:00", false, false]]){ nu = Date.parse(t); wacht();
    klopt((await lees("tweede", "/film")).aan === een && (await lees("tweede", "/film?nr=2")).aan === twee && (await speel("tweede", "liggend")).status === (een ? 200 : 404) && (await kijk("tweede", "liggend")).status === (twee ? 200 : 404), t + ": de verkeerde film staat open"); }
  nu = Date.parse("2027-02-23T09:00+01:00"); wacht(); klopt(gelijk(await bytes(await kijk("tweede", "staand")), F2) && (await lees("tweede", "/film?nr=2&bord=1")).film.bord.duur === 46, "telefoon of digibord krijgt de film van seizoen 2 niet");
  klopt((await kijk("", "liggend")).status === 401 && (await kijk("zonderclub", "liggend")).status === 403 && (await kijk("zonderclub", "bord")).status === 403, "wie geen club heeft, ziet de film van seizoen 2"); klopt((await vraag("/api/beheer/clubbaas-film?nr=2&test=tweede")).status === 403, "zonder sleutel kom je bij de film van seizoen 2");
  await doe2({ doe: "uit" }); klopt((await lees("tweede", "/film?nr=2")).aan === false && !(await beheer("clubbaas-film").then(r => r.json())).uit, "uitzetten raakt de verkeerde film"); await doe2({ doe: "wis", soort: "liggend" }); klopt(![...objs["cb:film2"].st.m.keys()].some(k => /^stuk:/.test(k)) && stukken() === 3, "wissen raakt de verkeerde film"); await doe({ doe: "wis", soort: "liggend" }); nu = echt; wacht();
}

/* de service worker blijft eraf, en de film komt nooit in de map van de site */
{ const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8"), f = /function nooitBewaren\(url\)\{[\s\S]*?\n\}/.exec(sw.replace(/\r/g, "")); klopt(f && new Function(f[0] + "; return nooitBewaren;")()(new URL("https://x/api/clubbaas/film/liggend.mp4?v=1")), "de service worker bewaart de film"); }
klopt(!readdirSync(new URL("../leermiddelen/beeld/", import.meta.url)).some(x => /\.mp4$/.test(x) && !/^clubbaas-trailer-(liggend|staand|bord)\.mp4$/.test(x) && /club/.test(x)), "er staat nog een film van Clubbaas in de map van de site");

if (fouten.length){ console.log("NIET GOED:\n  - " + fouten.join("\n  - ")); process.exit(1); }
console.log("De trailer met de echte clubs klopt (" + n + " controles).");
