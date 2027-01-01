/* De server van meneergreidanus.nl.

   Alles wat geen /api/, /ws/ of /q is, is de gewone site: een bestand uit de
   map. De rest gaat over spelkamers. Een kamer is een Durable Object (zie
   kamer.js) met een code van vier letters; de code is de naam van het object,
   dus dezelfde code komt altijd bij dezelfde kamer uit.

   /api/potje            POST  zoekt een potje van De stad met plek, geeft {code}
   /ws/z/ABCD?...        WebSocket naar een potje van De stad
   /api/kamer            POST  maakt een kamer, geeft {code, sleutel}
   /api/kamer/ABCD       GET   de stand van de kamer (bestaat hij, welke fase)
   /ws/ABCD?...          WebSocket naar de kamer
   /q                    de korte link voor leerlingen: stuurt door naar de instappagina
   /q/ABCD               idem, met de code al ingevuld */
export { Kamer } from "./kamer.js";
export { Klassement } from "./klassement.js";
export { Poort } from "./poort.js";
export { Sets } from "./sets.js";
export { Materiaal } from "./materiaal.js";
export { Beheer } from "./beheer.js";
export { Profiel } from "./profiel.js";
export { Account } from "./account.js";
/* PMT: de dossiers op pmt.meneergreidanus.nl, los van de rest (zie pmt.js) */
export { Pmt } from "./pmt.js";
/* De klassen heten nog Zombiekamer omdat een Durable Object hernoemen om een
   migratie vraagt; het spel zelf heet De stad. */
export { Zombiekamer, Veld } from "./stad.js";
/* De personages van De stad: een object per speler, alleen voor de potjes (geen route) */
export { Stadheld } from "./stad.js";
/* Teambaas, de racemanager: een object per team en een voor de liga (server/teambaas.js) */
export { Teambaas } from "./teambaas.js";
import { behandel as teambaasBehandel } from "./teambaas.js";
/* Clubbaas, de voetbalmanager: een object per club en een voor de liga (server/clubbaas.js) */
export { Clubbaas } from "./clubbaas.js";
import { behandel as clubbaasBehandel } from "./clubbaas.js";
import { behandel as accountBehandel, ingelogd as accountIngelogd, mogelijk as accountMogelijk, isEigenaar, naamVan as accountNaam, kenmerkVan as accountKenmerk, vanSchool as accountVanSchool, eigenaarVan as accountEigenaar, zorgVoorCode as accountZorgVoorCode, verhuisCode as accountVerhuisCode } from "./account.js";
import { behandel as pmtBehandel } from "./pmt.js";
import { videoDeel } from "./video.js";
import { filmBeheer } from "./clubbaas-film.js";
const KLASSEMENTEN = { toren: true, zwaard: true, dag: true, mijnwerker: true, poortrace: true, kaarttoren: true, torendag: true };   /* dag en torendag: per datum een lijst, dag-2026-09-19 */
/* de klassementen die per datum gaan: de Dagelijkse uitdaging en de daguitdaging van Torenverdediging */
const PER_DAG = { dag: true, torendag: true };

/* Een browser stuurt bij elk POST en bij elke WebSocket mee vanaf welke site
   het komt. Alleen de site zelf (en lokaal testen) mag kamers maken, scores
   insturen en verbinden; een andere site kan dat dan niet namens een
   bezoeker doen. Een verzoek zonder Origin (geen browser) laten we door, dat
   houdt de poortwachter hieronder in de gaten. */
function eigenSite(req, url){
  const o = req.headers.get("Origin");
  if (!o) return true;
  try {
    const h = new URL(o).host;
    /* een pagina op localhost telt alleen als de server zelf ook lokaal draait (testen): op het echte
       adres zou anders elk programma dat op de computer van een bezoeker een pagina serveert meetellen als de site */
    const lokaal = /^(localhost|127\.0\.0\.1)$/.test(url.hostname);
    return h === url.host || (lokaal && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h)) || h.replace(/^www\./, "") === url.host.replace(/^www\./, "");
  } catch (e){ return false; }
}
/* De poortwachter telt per adres hoe vaak er iets gemaakt of ingestuurd wordt.
   Een hele school zit achter één adres, dus de grenzen zijn ruim: het gaat om
   het afremmen van een stroom, niet om een enkele klas. Met kijk telt het
   verzoek zelf niet mee: dan vragen we alleen of er nog ruimte is. */
/* Klascodes zijn kort (vier letters). Wie ze afloopt, of bij een klas sleutels probeert, krijgt
   steeds "bestaat niet" of "niet jouw klas": die antwoorden tellen we per adres. Een goed antwoord
   telt nooit, dus een school merkt hier niets van. */
async function klasMis(env, req, r){
  if (r && (r.status === 404 || r.status === 403)) await magDoor(env, req, "klas-mis", 300, 600);
  return r;
}
/* streng: lukt het tellen niet, dan is het antwoord nee (voor PMT: liever even dicht
   dan zonder rem). alle: een teller voor alle adressen samen in plaats van per adres. */
/* Het snelle pad: elke Worker-instantie telt zelf ook mee. Zolang een adres hier ruim onder de grens
   blijft (een kwart ervan), hoeven we de poortwachter niet te vragen. Dat scheelt bij bijna elk verzoek een
   rondje naar een Durable Object (live ongeveer 100 ms). Wie meer doet, gaat wel langs de poortwachter, die
   alle instanties samen telt; een stroom wordt dus nog steeds afgeremd. Niet voor streng (PMT), niet voor
   tellers van alle adressen samen en niet voor kleine grenzen (onder de 8). */
const LOKAAL = new Map();
function lokaalRuim(sleutel, per, seconden, kijk){
  const nu = Date.now(), venster = Math.max(1, seconden) * 1000, l = (LOKAAL.get(sleutel) || []).filter(x => nu - x < venster);
  const ruim = l.length < Math.floor(per / 4);
  if (ruim && !kijk) l.push(nu);
  LOKAAL.set(sleutel, l);
  if (LOKAAL.size > 5000) for (const [k, v] of LOKAAL) if (!v.length || nu - v[v.length - 1] > 600000) LOKAAL.delete(k);
  return ruim;
}
async function magDoor(env, req, wat, per, seconden, kijk, streng, alle){
  try {
    const ip = alle ? "alle" : (req.headers.get("CF-Connecting-IP") || "?");
    if (!streng && !alle && per >= 8 && lokaalRuim(wat + "|" + ip, per, seconden, kijk)) return true;
    const r = await env.POORT.get(env.POORT.idFromName("poort")).fetch("https://poort/tel", { method: "POST",
      body: JSON.stringify({ wat, ip, per, seconden, kijk: !!kijk }) });
    const j = await r.json();
    return !!j.ok;
  } catch (e){ return !streng; }
}

/* Geen I, O, 0 en 1: die lees je van een digibord niet uit elkaar. */
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
function nieuweCode(n){
  n = n || 4;
  let c = "";
  const r = crypto.getRandomValues(new Uint8Array(n));
  for (let i = 0; i < n; i++) c += LETTERS[r[i] % LETTERS.length];
  return c;
}
function json(obj, status){
  return new Response(JSON.stringify(obj), { status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
const CODE = /^[A-Z]{4}$/;

/* Wat de site instuurt is klein: een quiz met plaatjes of een foto bij een
   toets blijft ruim onder de vier megabyte. Iets groters lezen we niet eens
   helemaal in; zonder grens hield een enkel verzoek van honderd megabyte de
   Worker bezig. Werkt als req.json(): gooit een fout bij iets dat niet deugt. */
const MAX_BODY = 4 * 1024 * 1024;
async function leesJson(req){
  if (Number(req.headers.get("content-length") || 0) > MAX_BODY) throw new Error("te groot");
  if (!req.body) return JSON.parse("");
  const lezer = req.body.getReader(), delen = [];
  let n = 0;
  for (;;){
    const { done, value } = await lezer.read();
    if (done) break;
    n += value.byteLength;
    if (n > MAX_BODY){ try { await lezer.cancel(); } catch (e){} throw new Error("te groot"); }
    delen.push(value);
  }
  const alles = new Uint8Array(n);
  let i = 0; for (const d of delen){ alles.set(d, i); i += d.byteLength; }
  return JSON.parse(new TextDecoder().decode(alles));
}

/* De beheersleutel nakijken zonder dat de rekentijd verraadt hoeveel tekens
   er goed waren: beide kanten eerst door sha-256, dan alle bytes langs. Na
   dertig foute pogingen in tien minuten zegt een adres even niets meer. */
async function beheerKlopt(env, req){
  const geheim = env.BEHEER, gegeven = req.headers.get("x-beheer");
  if (!geheim || typeof geheim !== "string" || !gegeven) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(geheim)), crypto.subtle.digest("SHA-256", enc.encode(gegeven))]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let verschil = 0;
  for (let i = 0; i < x.length; i++) verschil |= x[i] ^ y[i];
  return verschil === 0;
}
async function beheerToegang(env, req){
  /* een lange sleutel is niet te raden: die gaat altijd voor, ook als iemand op hetzelfde (school)adres foute sleutels stuurt.
     Bij een korte sleutel blijft de rem ervoor staan */
  const lang = typeof env.BEHEER === "string" && env.BEHEER.length >= 20;
  if (lang && await beheerKlopt(env, req)) return null;
  if (!await magDoor(env, req, "beheer-fout", 30, 600, true)) return json({ fout: "even wachten" }, 429);
  if (!lang && await beheerKlopt(env, req)) return null;
  await magDoor(env, req, "beheer-fout", 30, 600);
  return json({ fout: "geen toegang" }, 403);
}

/* De daglijst heeft een datum in zijn naam, en elke naam is een eigen
   opslagobject. Zonder grens maakte elk verzonnen jaartal er een bij. Lezen
   mag vanaf 2025 tot morgen; schrijven alleen rond vandaag (de datum komt uit
   de klok van de browser, dus een paar dagen speling). */
const DAG_MS = 86400000;
function dagMag(naam, schrijven){
  const m = /^(?:dag|torendag)-(\d{4})-(\d{2})-(\d{2})$/.exec(naam);
  if (!m) return true;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== naam.slice(naam.indexOf("-") + 1)) return false;
  const nu = Date.now();
  return schrijven ? Math.abs(t - nu) < 3 * DAG_MS : t >= Date.UTC(2025, 0, 1) && t < nu + 2 * DAG_MS;
}

/* Koppen voor alles wat de Worker zelf antwoordt onder /api/ en /ws/. De
   bestanden van de site krijgen die van _headers; een antwoord van de Worker
   niet vanzelf. Een WebSocket (101) blijft zoals hij is. */
const API_KOPPEN = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=31536000",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'"
};
function metKoppen(r){
  if (!r || r.status === 101 || r.webSocket) return r;
  const h = new Headers(r.headers);
  for (const k of Object.keys(API_KOPPEN)) if (!h.has(k)) h.set(k, API_KOPPEN[k]);
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

export default {
  async fetch(req, env, ctx){
    const p = new URL(req.url).pathname;
    const api = p.startsWith("/api/") || p.startsWith("/ws/");
    try {
      const r = await verdeel(req, env, ctx);
      return api ? metKoppen(r) : r;
    } catch (e){
      /* wat er misging staat in het logboek, niet in het antwoord */
      console.error("worker", e && e.stack || e);
      if (api) return metKoppen(json({ fout: "de server gaf een fout" }, 500));
      throw e;
    }
  }
};

/* De pagina van PMT: nooit bewaren, nooit in een frame, niet voor zoekmachines.
   De pagina's hebben hun script en stijl in het bestand zelf en laden verder
   alleen de lettertypen van dit adres. De regels hieronder laten niets anders
   toe: geen script van elders, en de pagina kan alleen met dit adres praten.
   Mocht er ooit toch vreemde code in de pagina belanden, dan kan die de
   gegevens niet naar een ander adres sturen. */
const PMT_REGELS = "default-src 'none'; script-src 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; " +
  "connect-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'";
async function pmtPagina(env, req, url, bestand){
  const r = await env.ASSETS.fetch(new Request(url.origin + "/pmt/" + bestand, { headers: req.headers }));
  const h = new Headers(r.headers);
  h.set("cache-control", "no-store");
  h.set("x-frame-options", "DENY");
  h.set("x-robots-tag", "noindex, nofollow");
  h.set("referrer-policy", "no-referrer");
  h.set("content-security-policy", PMT_REGELS);
  h.set("x-content-type-options", "nosniff");
  h.set("strict-transport-security", "max-age=31536000");
  h.set("permissions-policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  h.set("cross-origin-opener-policy", "same-origin");
  return new Response(r.body, { status: r.status, headers: h });
}

async function verdeel(req, env, ctx){
    const url = new URL(req.url);
    const p = url.pathname;
    if (p.startsWith("/api/") && Number(req.headers.get("content-length") || 0) > MAX_BODY) return json({ fout: "dit is te groot" }, 413);
    /* Een adres, zonder www: anders klopt bij het inloggen met Microsoft het terugadres niet
       (AADSTS50011) en staat het sessiekoekje op de verkeerde host. */
    if (url.hostname.startsWith("www.")){
      return new Response(null, { status: 308, headers: { location: url.protocol + "//" + url.hostname.slice(4) + url.pathname + url.search, "cache-control": "public, max-age=86400" } });
    }

    /* PMT woont op een eigen adres. Daar bestaat alleen de PMT-pagina met haar
       eigen api; de spellen en de rest van de site zijn er niet. Op het gewone
       adres bestaat de api van PMT juist niet, en /pmt/ stuurt door. Lokaal
       (testen) is er maar een adres: daar staat PMT onder /pmt/. */
    const opPmt = url.hostname.startsWith("pmt.");
    const lokaal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (p === "/api/pmt" || p.startsWith("/api/pmt/")){
      if (!opPmt && !lokaal) return json({ fout: "onbekend" }, 404);
      return pmtBehandel(req, env, url, { magDoor: (wat, per, s, kijk) => magDoor(env, req, wat, per, s, kijk, true),
        magDoorAlle: (wat, per, s, kijk) => magDoor(env, req, wat, per, s, kijk, true, true) });
    }
    if (opPmt){
      if (p.startsWith("/api/") || p.startsWith("/ws/")) return json({ fout: "onbekend" }, 404);
      if (p === "/") return pmtPagina(env, req, url, "index.html");
      /* hier vult de leerling een vragenlijst in, met de code van vandaag */
      if (p === "/invullen") return pmtPagina(env, req, url, "invullen.html");
      /* de privacyverklaring voor ouders en leerlingen */
      if (p === "/privacy") return pmtPagina(env, req, url, "privacy.html");
      /* als app op het beginscherm: het icoon en het manifest van PMT zelf */
      const pmtBestand = { "/apple-touch-icon.png": "icoon-180.png", "/apple-touch-icon-precomposed.png": "icoon-180.png", "/icoon-192.png": "icoon-192.png", "/icoon-512.png": "icoon-512.png", "/app.webmanifest": "app.webmanifest" }[p];
      if (pmtBestand){
        const r = await env.ASSETS.fetch(new Request(url.origin + "/pmt/" + pmtBestand, { headers: req.headers }));
        const h = new Headers(r.headers);
        if (p === "/app.webmanifest") h.set("content-type", "application/manifest+json; charset=utf-8");
        h.set("cache-control", "public, max-age=3600");
        return new Response(r.body, { status: r.status, headers: h });
      }
      if (p === "/fonts.css" || p.startsWith("/fonts/") || ["/favicon.ico", "/favicon.svg"].indexOf(p) >= 0) return env.ASSETS.fetch(req);
      return new Response(null, { status: 302, headers: { location: "/", "cache-control": "no-store" } });
    }
    if (p === "/pmt" || p.startsWith("/pmt/")){
      if (!lokaal) return new Response(null, { status: 302, headers: { location: "https://pmt." + url.hostname + "/", "cache-control": "no-store" } });
      if (p === "/pmt") return new Response(null, { status: 302, headers: { location: "/pmt/", "cache-control": "no-store" } });
      if (p === "/pmt/" || p === "/pmt/index.html") return pmtPagina(env, req, url, "index.html");
      if (p === "/pmt/invullen" || p === "/pmt/invullen.html") return pmtPagina(env, req, url, "invullen.html");
      if (p === "/pmt/privacy" || p === "/pmt/privacy.html") return pmtPagina(env, req, url, "privacy.html");
    }

    /* korte weg voor docenten: meneergreidanus.nl/docent */
    if (p === "/docent" || p === "/docenten"){
      return new Response(null, { status: 302, headers: { location: "/leermiddelen/klas.html", "cache-control": "no-store" } });
    }
    if (p === "/q" || p.startsWith("/q/")){
      const code = p.slice(3).toUpperCase().replace(/[^A-Z]/g, "");
      /* met een code kijken we welk spel erbij hoort: de Klasquiz, de Klasstrijd of een rollenspel */
      /* Zonder code weet nog niemand welk spel het wordt, dus dan gaat de
         leerling naar de instappagina: die vraagt alleen de code en stuurt hem
         daarna naar het goede spel. Met een code weten we het hier al. */
      let pagina = "mee.html";
      if (code.length === 4){
        try {
          const r = await env.KAMERS.get(env.KAMERS.idFromName(code)).fetch("https://kamer/stand");
          if (r.ok){
            const j = await r.json();
            pagina = j.spel === "strijd" ? "strijd.html" : j.spel === "rollen" ? (j.game === "teken" ? "tekenslag.html" : "rol.html") : "klasquiz.html";
          }
        } catch (e){}
      }
      return Response.redirect(url.origin + "/leermiddelen/" + pagina + (code ? "?k=" + code : ""), 302);
    }

    /* het klassement van de hele site, per spel */
    const km = p.match(/^\/api\/klassement\/([a-z]+(?:-\d{4}-\d{2}-\d{2})?)(\/gezicht|\/bon)?\/?$/);
    if (km){
      if (!KLASSEMENTEN[km[1].split("-")[0]] || (km[1].indexOf("-") > 0) !== !!PER_DAG[km[1].split("-")[0]]) return json({ fout: "onbekend spel" }, 404);
      if (req.method !== "DELETE" && !dagMag(km[1], req.method === "POST")) return json({ fout: "onbekende dag" }, 404);
      const stub = env.KLASSEMENT.get(env.KLASSEMENT.idFromName(km[1]));
      /* de beheerder haalt een rij weg: DELETE met de geheime sleutel (wrangler secret put BEHEER) */
      if (req.method === "DELETE"){
        const nee = await beheerToegang(env, req); if (nee) return nee;
        let opdr; try { opdr = await leesJson(req); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); }
        return stub.fetch("https://klassement/weg", { method: "POST", body: JSON.stringify(opdr) });
      }
      if (req.method === "POST"){
        if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
        /* Drie soorten POST, elk met een eigen ruimte. Een bon vragen doet de
           pagina bij elk potje, dus die grens ligt het hoogst; een score
           insturen gebeurt maar eens per partij. */
        const deel = km[2] === "/gezicht" ? "gezicht" : km[2] === "/bon" ? "bon" : "zet";
        const ruimte = { gezicht: 300, bon: 240, zet: 90 }[deel];
        if (!await magDoor(env, req, "klassement-" + deel, ruimte, 120)) return json({ fout: "even wachten" }, 429);
        let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldige inzending" }, 400); }
        return stub.fetch("https://klassement/" + deel, { method: "POST", body: JSON.stringify(inz || {}) });
      }
      return stub.fetch("https://klassement/lijst");
    }

    /* eigen vragensets van de Klasquiz: bewaren onder een code, en ophalen */
    if (p === "/api/set" && req.method === "POST"){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "set", 40, 600)) return json({ fout: "even wachten met nieuwe sets" }, 429);
      let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldige set" }, 400); }
      return env.SETS.get(env.SETS.idFromName("sets")).fetch("https://sets/zet", { method: "POST", body: JSON.stringify(inz || {}) });
    }
    const sm = p.match(/^\/api\/set\/([A-Za-z0-9]{6})\/?$/);
    if (sm && req.method === "GET"){
      /* Een setcode is zes tekens uit tweeendertig, dus raden schiet niet op,
         maar zonder rem kon iemand er wel eindeloos naar blijven vragen en
         daarmee de opslag bezighouden. Een klas die allemaal tegelijk dezelfde
         set opent komt hier ruim onder. */
      if (!await magDoor(env, req, "set-lees", 400, 60)) return json({ fout: "even wachten" }, 429);
      return env.SETS.get(env.SETS.idFromName("sets")).fetch("https://sets/haal?code=" + sm[1].toUpperCase());
    }

    /* Eigen materiaal van docenten: woordenlijsten en oefeningen (materiaal.js).
       Maken, aanpassen en weghalen vanaf de site zelf; ophalen met de code. */
    if (p === "/api/materiaal" && req.method === "POST"){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "materiaal", 60, 600)) return json({ fout: "even wachten met nieuw materiaal" }, 429);
      let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldig materiaal" }, 400); }
      return env.MATERIAAL.get(env.MATERIAAL.idFromName("materiaal")).fetch("https://materiaal/zet", { method: "POST", body: JSON.stringify(inz || {}) });
    }
    /* een plaatje bij een toets: openbaar, en een jaar in de cache (het adres verandert als het plaatje verandert) */
    const ma = p.match(/^\/api\/materiaal\/([A-Za-z0-9]{6})\/afb\/([A-Za-z0-9]{8})\/?$/);
    if (ma && req.method === "GET"){
      const cache = caches.default;
      const hit = await cache.match(req).catch(() => null);
      if (hit) return hit;
      const r = await env.MATERIAAL.get(env.MATERIAAL.idFromName("materiaal")).fetch("https://materiaal/afb?code=" + ma[1].toUpperCase() + "&id=" + ma[2].toUpperCase());
      if (r.ok && ctx && ctx.waitUntil) ctx.waitUntil(cache.put(req, r.clone()).catch(() => {}));
      return r;
    }
    const mm = p.match(/^\/api\/materiaal\/([A-Za-z0-9]{6})(\/werk|\/weg|\/volledig|\/inlever|\/uitslagen|\/nakijk|\/instel|\/wisuitslag|\/papier|\/afb)?\/?$/);
    if (mm){
      const stub = env.MATERIAAL.get(env.MATERIAAL.idFromName("materiaal"));
      if (req.method === "GET"){
        if (!await magDoor(env, req, "materiaal-lees", 400, 60)) return json({ fout: "even wachten" }, 429);
        return stub.fetch("https://materiaal/haal?code=" + mm[1].toUpperCase());
      }
      if (req.method === "POST" && mm[2]){
        if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
        /* inleveren: een hele klas achter een schooladres tegelijk; nakijken: veel kleine klikjes */
        const emmer = mm[2] === "/inlever" ? ["materiaal-inlever", 900] : /^\/(nakijk|uitslagen|instel|volledig|papier)$/.test(mm[2]) ? ["materiaal-nakijk", 1500] : mm[2] === "/afb" ? ["materiaal-afb", 60] : ["materiaal-werk", 120];
        if (!await magDoor(env, req, emmer[0], emmer[1], 600)) return json({ fout: "even wachten" }, 429);
        let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldig materiaal" }, 400); }
        return stub.fetch("https://materiaal" + mm[2] + "?code=" + mm[1].toUpperCase(), { method: "POST", body: JSON.stringify(inz || {}) });
      }
      return json({ fout: "onbekend" }, 404);
    }

    /* Teambaas: het raceteam van wie is ingelogd. Het team hoort bij het account; het kenmerk komt
       uit het sessiekoekje, nooit uit het verzoek. Alleen lokaal, zonder inlog met Microsoft, mag een
       test een naam meegeven (?test=), zodat er zonder account te testen is. */
    if (p === "/api/teambaas" || p.startsWith("/api/teambaas/")){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "teambaas", 1500, 60)) return json({ fout: "even wachten" }, 429);
      let id = await accountKenmerk(req, env);
      if (!id && lokaal && !accountMogelijk(env) && /^[a-z0-9]{1,20}$/.test(url.searchParams.get("test") || "")) id = "test:" + url.searchParams.get("test");
      return teambaasBehandel(req, env, url, { id, lokaal, magDoor: (wat, per, s) => magDoor(env, req, wat, per, s) });
    }
    /* Clubbaas: de voetbalclub van wie is ingelogd, net als Teambaas */
    if (p === "/api/clubbaas" || p.startsWith("/api/clubbaas/")){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "clubbaas", 1500, 60)) return json({ fout: "even wachten" }, 429);
      let id = await accountKenmerk(req, env);
      if (!id && lokaal && !accountMogelijk(env) && /^[a-z0-9]{1,20}$/.test(url.searchParams.get("test") || "")) id = "test:" + url.searchParams.get("test");
      /* met CLUBBAAS_TENANT (het tenant-id van de school) kan alleen een account van die school een nieuwe club starten.
         Clubs die er al zijn, spelen gewoon door */
      let school = "";
      if (env.CLUBBAAS_TENANT && id && /\/start\/?$/.test(p)) school = await accountVanSchool(req, env, env.CLUBBAAS_TENANT);
      /* de besloten trailer op het digibord, voor wie geen club heeft: het beheeraccount of (met CLUBBAAS_TENANT) een account van de school */
      const bordMag = async () => await isEigenaar(req, env) || (!!env.CLUBBAAS_TENANT && await accountVanSchool(req, env, env.CLUBBAAS_TENANT) === "ja");
      return clubbaasBehandel(req, env, url, { id, lokaal, school, bordMag, magDoor: (wat, per, s) => magDoor(env, req, wat, per, s) });
    }
    /* inloggen met Microsoft, optioneel, gekoppeld aan een speelcode (account.js) */
    if (p === "/api/account" || p.startsWith("/api/account/")){
      return accountBehandel(req, env, url, { eigenSite: () => eigenSite(req, url), magDoor: (wat, per, s) => magDoor(env, req, wat, per, s) });
    }
    /* meldingen bij vragen en de gebruikstelling: naar het beheerobject */
    const beheer = () => env.BEHEER_DO.get(env.BEHEER_DO.idFromName("beheer"));
    /* de speelcode: een profiel zonder account, acht letters */
    if (p === "/api/profiel" && req.method === "POST"){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "profiel-maak", 90, 600)) return json({ fout: "even wachten met een nieuwe speelcode" }, 429);
      let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldig profiel" }, 400); }
      for (let poging = 0; poging < 4; poging++){
        const code = nieuweCode(8);
        const r = await env.PROFIEL.get(env.PROFIEL.idFromName(code)).fetch("https://profiel/maak", { method: "POST", body: JSON.stringify({ code, profiel: inz && inz.profiel }) });
        if (r.status !== 409) return r;
      }
      return json({ fout: "probeer het nog eens" }, 503);
    }
    /* Ingelogd: het profiel van het account. De speelcode komt van de server,
       nooit uit de browser; zo kan een apparaat niet op een verkeerde code
       uitkomen. Het antwoord noemt de code, zodat de browser hem kan tonen. */
    if (p === "/api/profiel/mijn" || p === "/api/profiel/mijn/"){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, req.method === "GET" ? "profiel-lees" : "profiel-sync", req.method === "GET" ? 400 : 900, 60)) return json({ fout: "even wachten" }, 429);
      const ei = await accountEigenaar(req, env);
      if (!ei) return json({ fout: "niet ingelogd", uit: true }, 401);
      let code = ei.code;
      try {
        if (!code) code = await accountZorgVoorCode(env, ei.id, "");
        /* het profiel achter de code is verlopen (een jaar niet gebruikt): dan een nieuwe */
        else if ((await env.PROFIEL.get(env.PROFIEL.idFromName(code)).fetch("https://profiel/lees")).status === 404) code = await accountZorgVoorCode(env, ei.id, "", true);
      } catch (e){ return json({ fout: "even geen speelcode, probeer het zo nog eens" }, 503); }
      const stub = env.PROFIEL.get(env.PROFIEL.idFromName(code));
      if (req.method === "GET") return stub.fetch("https://profiel/lees");
      if (req.method === "PUT"){
        let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldig profiel" }, 400); }
        return stub.fetch("https://profiel/sync", { method: "POST", body: JSON.stringify({ profiel: inz && inz.profiel, klasWeg: !!(inz && inz.klasWeg), wie: ei.id, eigenaar: ei.id }) });
      }
      return json({ fout: "onbekend" }, 404);
    }
    const pm = p.match(/^\/api\/profiel\/([A-Za-z]{8})\/?$/);
    if (pm){
      const code = pm[1].toUpperCase();
      const stub = env.PROFIEL.get(env.PROFIEL.idFromName(code));
      if (req.method === "GET"){
        if (!await magDoor(env, req, "profiel-lees", 400, 60)) return json({ fout: "even wachten" }, 429);
        return stub.fetch("https://profiel/lees");
      }
      if (req.method === "PUT"){
        if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
        if (!await magDoor(env, req, "profiel-sync", 900, 60)) return json({ fout: "even wachten" }, 429);
        let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldig profiel" }, 400); }
        /* wie er is ingelogd komt uit het sessiekoekje, nooit uit het bericht */
        const ei = await accountEigenaar(req, env);
        return stub.fetch("https://profiel/sync", { method: "POST", body: JSON.stringify({ profiel: inz && inz.profiel, klasWeg: !!(inz && inz.klasWeg),
          wie: ei ? ei.id : "", eigenaar: ei && ei.code === code ? ei.id : "" }) });
      }
      return json({ fout: "onbekend" }, 404);
    }
    if (p === "/api/melding" && req.method === "POST"){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "melding", 40, 600)) return json({ fout: "even wachten met een volgende melding" }, 429);
      let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldige melding" }, 400); }
      return beheer().fetch("https://beheer/melding", { method: "POST", body: JSON.stringify(inz || {}) });
    }
    if (p === "/api/tel" && req.method === "POST"){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "tel", 900, 60)) return json({ ok: false }, 429);
      let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen pad" }, 400); }
      return beheer().fetch("https://beheer/tel", { method: "POST", body: JSON.stringify(inz || {}) });
    }
    /* alleen de beheerder: lezen en opruimen, met de geheime sleutel (wrangler secret put BEHEER) */
    /* tickets: GET /api/beheer/tickets, POST /api/beheer/ticket (nieuw of bijwerken), POST /api/beheer/ticket-weg */
    /* speelcode: POST { oud, nu } hangt een oude speelcode weer aan het account dat nu code nu heeft */
    /* munten: POST { code, aantal, reden } telt munten op bij een speelcode (negatief haalt eraf, nooit onder 0); aantal 0 kijkt alleen */
    /* de mededeling op de site: iedereen mag hem lezen, een minuut in de browser bewaard */
    if (p === "/api/mededeling" && req.method === "GET"){
      const r = await beheer().fetch("https://beheer/mededeling");
      return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" } });
    }
    /* live: de kamers die nu in gebruik zijn; gebruikers: accounts tellen en klascodes; mededeling: lezen (GET) en zetten (POST) */
    const bm = p.match(/^\/api\/beheer\/(meldingen|tellers|melding-weg|tel-zet|tickets|ticket|ticket-weg|speelcode|munten|live|gebruikers|mededeling|clubbaas|clubbaas-club|clubbaas-kans|clubbaas-eco|clubbaas-namen|clubbaas-gesprek|clubbaas-markt|clubbaas-inst|clubbaas-wacht|clubbaas-trailer|clubbaas-film|clubbaas-elfjaar)\/?$/);
    if (bm){
      const nee = await beheerToegang(env, req); if (nee) return nee;
      if (bm[1] === "speelcode"){
        if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
        let opdr; try { opdr = await leesJson(req); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); }
        return accountVerhuisCode(env, opdr && opdr.oud, opdr && opdr.nu);
      }
      if (bm[1] === "munten"){
        if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
        let opdr; try { opdr = await leesJson(req); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); }
        const code = String((opdr && opdr.code) || "").toUpperCase().replace(/[^A-Z]/g, "");
        if (!/^[A-Z]{8}$/.test(code)) return json({ fout: "een speelcode van acht letters" }, 400);
        return env.PROFIEL.get(env.PROFIEL.idFromName(code)).fetch("https://profiel/munten", { method: "POST",
          body: JSON.stringify({ aantal: opdr.aantal, reden: opdr.reden }) });
      }
      /* Clubbaas modereren: de divisies met hun clubs, en een club aanpassen (naam, vastzetten, teksten) */
      if (bm[1] === "clubbaas") return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-lijst", { method: "POST", body: "{}" });
      /* de transfermarkt en veilingen van de volgende extra transferdag vooraf bekijken, en een speler vervangen */
      if (bm[1] === "clubbaas-markt"){
        if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
        let opdr = {}; try { opdr = await leesJson(req); } catch (e){}
        return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-markt", { method: "POST", body: JSON.stringify({ div: +(opdr && opdr.div) || 0, vervang: String((opdr && opdr.vervang) || "").slice(0, 20) }) });
      }
      /* de transfermarkt van een divisie met de hand open of dicht, en een bekerronde op een andere tijd */
      if (bm[1] === "clubbaas-inst"){
        if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
        let opdr; try { opdr = await leesJson(req); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); }
        const m = opdr && opdr.markt, b = opdr && opdr.beker, zet = {};
        if (m && typeof m === "object") zet.markt = { div: +m.div || 0, open: !!m.open, tot: +m.tot || 0, weg: m.weg ? 1 : 0 };
        if (b && typeof b === "object") zet.beker = { dag: String(b.dag || "").slice(0, 10), uur: +b.uur || 0, min: +b.min || 0, weg: b.weg ? 1 : 0 };
        const u = opdr && opdr.update;
        if (u && typeof u === "object") zet.update = { id: String(u.id || "").slice(0, 8), aan: u.aan ? 1 : 0, uit: u.uit ? 1 : 0, weg: u.weg ? 1 : 0, t: +u.t || 0, deel: u.deel ? String(u.deel).slice(0, 12) : undefined, hype: u.hype ? String(u.hype).slice(0, 12) : undefined };
        /* (2.4) de tip van de docent */
        const tip = opdr && opdr.tip;
        if (tip && typeof tip === "object"){ zet.tip = { vak: String(tip.vak || "").slice(0, 8), tp: String(tip.tp || "").slice(0, 40), reden: String(tip.reden || "").slice(0, 200), weg: tip.weg ? 1 : 0, toch: tip.toch ? 1 : 0, delen: tip.delen ? String(tip.delen).slice(0, 8) : undefined }; zet.origin = url.origin; }
        const le = opdr && opdr.lente;
        if (le && typeof le === "object") zet.lente = { uit: le.uit ? 1 : 0, aan: le.aan ? 1 : 0, weg: le.weg ? 1 : 0, loting: +le.loting || 0, finale: +le.finale || 0 };
        if (!zet.markt && !zet.beker && !zet.update && !zet.tip && !zet.lente) return json({ fout: "geen opdracht" }, 400);
        return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-inst", { method: "POST", body: JSON.stringify(zet) });
      }
      /* (2.0) een apparaat aanmelden voor een melding als er iets misgaat met een speelronde */
      if (bm[1] === "clubbaas-wacht"){
        if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
        let opdr = {}; try { opdr = await leesJson(req); } catch (e){}
        const s = opdr && opdr.sub;
        return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-wacht", { method: "POST", body: JSON.stringify({ sub: s && typeof s === "object" ? { endpoint: s.endpoint, keys: s.keys } : undefined, uit: typeof (opdr && opdr.uit) === "string" ? opdr.uit.slice(0, 600) : undefined }) });
      }
      if (bm[1] === "clubbaas-eco") return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-eco", { method: "POST", body: "{}" });
      /* de clubs voor de trailer: naam, kleuren, embleem, tenue, divisie en stadion. GET leest alleen; POST vinkt een club uit of aan */
      if (bm[1] === "clubbaas-trailer"){
        let w = {};
        if (req.method === "POST"){
          let o; try { o = await leesJson(req); } catch (e){ o = null; }
          if (!o || (o.doe !== "alles" && (o.doe !== "zet" || typeof o.naam !== "string"))) return json({ fout: "geen geldige opdracht" }, 400);
          w = { doe: o.doe, naam: o.naam, uit: !!o.uit };
        } else if (req.method !== "GET") return json({ fout: "alleen GET of POST" }, 405);
        return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-trailer", { method: "POST", body: JSON.stringify(w) });
      }
      /* het Elftal van het jaar: GET de stand, POST een opdracht (aan, uit, verzetten, kandidaten bekijken en vervangen, de sleutel voor de show) */
      if (bm[1] === "clubbaas-elfjaar"){
        let w = {}; if (req.method === "POST"){ try { w = await leesJson(req); } catch (e){ w = null; } if (!w || typeof w !== "object") return json({ fout: "geen geldige opdracht" }, 400); } else if (req.method !== "GET") return json({ fout: "alleen GET of POST" }, 405);
        return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-elfjaar", { method: "POST", body: JSON.stringify({ doe: String(w.doe || "stand").slice(0, 16), wat: String(w.wat || "").slice(0, 8), t: +w.t || 0, n: +w.n || 0, vraag: String(w.vraag || "").slice(0, 4), nr: +w.nr || 0, door: String(w.door || "").slice(0, 60) }) });
      }
      /* de besloten trailer: neerzetten, bekijken, wissen, aan en uit */
      if (bm[1] === "clubbaas-film") return filmBeheer(req, env, url, leesJson);
      /* hoeveel spelersnamen er nog vrij zijn en hoeveel er bij twee clubs horen: alleen lezen */
      if (bm[1] === "clubbaas-namen") return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-namen", { method: "POST", body: "{}" });
      /* (v739) de beoordelingsgesprekken (burgerschap) van alle clubs */
      if (bm[1] === "clubbaas-gesprek") return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-gesprek", { method: "POST", body: "{}" });
      if (bm[1] === "clubbaas-kans"){
        let opdr = {}; try { opdr = await leesJson(req); } catch (e){}
        return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-kans", { method: "POST", body: JSON.stringify({ div: +(opdr && opdr.div) || 1, beker: !!(opdr && opdr.beker), kerst: !!(opdr && opdr.kerst), motor: opdr && opdr.motor && typeof opdr.motor === "object" ? { i: +opdr.motor.i || 0, van: +opdr.motor.van || 0, n: +opdr.motor.n || 6 } : null }) });
      }
      if (bm[1] === "clubbaas-club"){
        if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
        let opdr; try { opdr = await leesJson(req); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); }
        const id = String((opdr && opdr.id) || "");
        if (!id || id.length > 80 || /^bot:/.test(id)) return json({ fout: "geen club" }, 400);
        const zet = {}; ["naam", "vast", "stadionNaam", "sponsor", "letters", "rugnaam", "embleemTekst", "marktUit", "doekWeg", "doekTerug"].forEach(k => { if (opdr[k] !== undefined) zet[k] = opdr[k]; });
        return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("c:" + id)).fetch("https://club/beheer-zet", { method: "POST", body: JSON.stringify(zet) });
      }
      if (bm[1] === "mededeling"){
        if (req.method === "GET") return beheer().fetch("https://beheer/mededeling?alles=1");
        if (req.method !== "POST") return json({ fout: "alleen GET of POST" }, 405);
        let opdr; try { opdr = await leesJson(req); } catch (e){ return json({ fout: "geen geldige mededeling" }, 400); }
        return beheer().fetch("https://beheer/mededeling-zet", { method: "POST", body: JSON.stringify(opdr || {}) });
      }
      if (bm[1] === "melding-weg" || bm[1] === "tel-zet" || bm[1] === "ticket" || bm[1] === "ticket-weg"){
        if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
        let opdr; try { opdr = await leesJson(req); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); }
        return beheer().fetch("https://beheer/" + (bm[1] === "melding-weg" ? "weg" : bm[1]), { method: "POST", body: JSON.stringify(opdr || {}) });
      }
      return beheer().fetch("https://beheer/" + bm[1]);
    }

    if (p === "/api/kamer" && req.method === "POST"){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "kamer", 90, 600)) return json({ fout: "even wachten met nieuwe kamers" }, 429);
      let opzet;
      try { opzet = await leesJson(req); } catch (e){ return json({ fout: "geen geldige opzet" }, 400); }
      if (!opzet || typeof opzet !== "object") return json({ fout: "geen geldige opzet" }, 400);
      /* Een klascode hoort bij een docent. Kan er ingelogd worden op deze site, dan kan dat alleen ingelogd:
         zo blijft een klas van jou, raak je hem niet kwijt met je browsergegevens, en maakt niet elke leerling
         zijn eigen klas. De andere kamers (klasquiz, klasstrijd, tekenslag) blijven vrij. */
      if (opzet.spel === "klas" && accountMogelijk(env) && !await accountIngelogd(req, env)) return json({ fout: "log eerst in met Microsoft; dan blijft je klas van jou en staat hij op al je apparaten" }, 401);
      /* Is dit een klas van de eigenaar van de site? Dan krijgen zijn
         leerlingen iets extra's. De vlag zetten we hier zelf, altijd, zodat
         wat de browser meestuurde er niet toe doet. */
      const vanEigenaar = opzet.spel === "klas" ? await isEigenaar(req, env) : false;
      /* een vrije code zoeken: bijna altijd de eerste */
      for (let poging = 0; poging < 8; poging++){
        const code = nieuweCode();
        const stub = env.KAMERS.get(env.KAMERS.idFromName(code));
        const r = await stub.fetch("https://kamer/nieuw", { method: "POST",
          body: JSON.stringify(Object.assign({}, opzet, { code, vanEigenaar })) });
        if (r.status === 200) return json(await r.json());
        /* alleen een bezette code opnieuw proberen; een foute opzet is een fout van de aanvrager */
        if (r.status !== 409) return json(await r.json(), r.status);
      }
      return json({ fout: "geen vrije code gevonden, probeer nog eens" }, 503);
    }

    /* De Tijdlijnmaker in de klas (server/tijdlijn.js):
         POST /api/klas/CODE/tijdlijn/inlever   de leerling levert zijn tijdlijn in
         GET  /api/klas/CODE/tijdlijn/lijst     de docent (x-sleutel): wie leverde wat in
         GET  /api/klas/CODE/tijdlijn/een?sid=  de docent (x-sleutel): een tijdlijn
         POST /api/klas/CODE/tijdlijn/startzet  de docent: een starttijdlijn voor een opdracht
         GET  /api/klas/CODE/tijdlijn/start?id= de leerling: die starttijdlijn */
    const tlk = p.match(/^\/api\/klas\/([A-Za-z]{4})\/tijdlijn\/(inlever|lijst|een|startzet|start)\/?$/);
    if (tlk){
      const stub = env.KAMERS.get(env.KAMERS.idFromName(tlk[1].toUpperCase())), wat = tlk[2];
      if (wat === "lijst" || wat === "een" || wat === "start"){
        if (!await magDoor(env, req, "tl-lees", 300, 600, true)) return json({ fout: "even wachten" }, 429);
        if (wat === "start") return stub.fetch("https://kamer/tl-start?id=" + encodeURIComponent(url.searchParams.get("id") || ""));
        const sl = req.headers.get("x-sleutel") || "";
        return stub.fetch("https://kamer/tl-" + wat + "?sleutel=" + encodeURIComponent(sl) + "&sid=" + encodeURIComponent(url.searchParams.get("sid") || ""));
      }
      if (req.method !== "POST") return json({ fout: "onbekend" }, 404);
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "tl-" + wat, wat === "inlever" ? 60 : 20, 600)) return json({ fout: "even wachten" }, 429);
      let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "je tijdlijn is te groot of kapot" }, 400); }
      if (wat === "inlever"){
        /* net als bij meld: de accountnaam uit het sessiekoekje, niet uit het bericht */
        const ms = await accountNaam(req, env), id = ms ? await accountKenmerk(req, env) : "";
        let acc = "";
        if (id){
          const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id + "|klas|" + tlk[1].toUpperCase()));
          acc = Array.from(new Uint8Array(h)).slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join("");
        }
        inz = Object.assign({}, inz || {}, { ms, acc });
      }
      return stub.fetch("https://kamer/tl-" + wat, { method: "POST", body: JSON.stringify(inz || {}) });
    }

    /* het klasoverzicht: leerlingen melden hun uitslag, de docent haalt ze op met de sleutel */
    const kl = p.match(/^\/api\/klas\/([A-Za-z]{4})(\/meld|\/melden|\/opheffen|\/opdracht|\/mijn|\/instelling|\/periodes|\/naam|\/echt|\/hoi|\/leerlingweg|\/samen|\/besproken|\/rooster)?\/?$/);
    if (kl){
      const stub = env.KAMERS.get(env.KAMERS.idFromName(kl[1].toUpperCase()));
      /* de leerling: heb ik de opdracht gehaald? */
      if (kl[2] === "/mijn" || !kl[2]){
        if (!await magDoor(env, req, "klas-mis", 300, 600, true)) return json({ fout: "even wachten" }, 429);
      }
      if (kl[2] === "/mijn") return klasMis(env, req, await stub.fetch("https://kamer/mijn?sid=" + encodeURIComponent(url.searchParams.get("sid") || "")));
      if (kl[2]){
        if (req.method !== "POST") return json({ fout: "onbekend" }, 404);
        if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
        const wat = kl[2].slice(1);
        /* hoi stuurt elke leerling bij elk bezoek aan de leeromgeving: met een hele school achter een adres zijn dat er veel */
        if (!await magDoor(env, req, wat, wat === "meld" ? 400 : wat === "hoi" ? 600 : 40, 60)) return json({ fout: "even wachten" }, 429);
        let inz; try { inz = await leesJson(req); } catch (e){ return json({ fout: "geen geldige melding" }, 400); }
        /* De naam van het Microsoft-account komt hier uit het sessiekoekje en
           niet uit het bericht: anders typt een leerling er zelf een naam in.
           Dezelfde weg als vanEigenaar bij het maken van een klascode. */
        /* Bij hoi en bij elke uitslag: wie inlogde komt zo ook later nog met zijn
           accountnaam in het overzicht, en een tweede apparaat van hetzelfde
           account wordt dezelfde leerling. Het kenmerk is per klas anders. */
        if (wat === "hoi" || wat === "meld"){
          const ms = await accountNaam(req, env), id = ms ? await accountKenmerk(req, env) : "";
          let acc = "";
          if (id){
            const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id + "|klas|" + kl[1].toUpperCase()));
            acc = Array.from(new Uint8Array(h)).slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join("");
          }
          inz = Object.assign({}, inz || {}, { ms, acc });
        }
        return stub.fetch("https://kamer/" + wat, { method: "POST", body: JSON.stringify(inz || {}) });
      }
      /* De sleutel komt in een kopregel, niet in het adres: adressen belanden in
         logboeken en in de geschiedenis van de browser. Het adres blijft werken
         voor een pagina die nog uit de cache komt. */
      const sleutel = req.headers.get("x-sleutel") || url.searchParams.get("sleutel") || "";
      /* Opent de eigenaar van de site zijn eigen klas (ingelogd, met de sleutel), dan wordt het alsnog een klas
         van de eigenaar: klassen van voor 20 september misten die vlag, en hun leerlingen dus de baret en het krijtje.
         Net als bij het maken van een klascode bepaalt de server dit zelf, uit het sessiekoekje. */
      const eigenaar = sleutel && await isEigenaar(req, env);
      return klasMis(env, req, await stub.fetch("https://kamer/resultaten?sleutel=" + encodeURIComponent(sleutel) + (eigenaar ? "&eigenaar=1" : "")));
    }

    /* De stad. De portier zoekt een potje met plek; is er geen, dan
       maakt hij er hier een met een verse code. Het zoeken zit in een eigen
       Durable Object omdat het over alle potjes tegelijk gaat. */
    if (p === "/api/potje" && req.method === "POST"){
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      if (!await magDoor(env, req, "potje", 120, 300)) return json({ fout: "even wachten" }, 429);
      const veld = env.VELD.get(env.VELD.idFromName("veld"));
      const r = await (await veld.fetch("https://veld/zoek", { method: "POST", body: "{}" })).json();
      if (r && r.code) return json({ code: r.code, spelers: r.spelers, max: r.max });
      /* geen potje met plek: een nieuwe openen */
      for (let poging = 0; poging < 8; poging++){
        const code = nieuweCode();
        const stub = env.ZOMBIE.get(env.ZOMBIE.idFromName(code));
        const gemaakt = await stub.fetch("https://stad/nieuw", { method: "POST", body: JSON.stringify({ code }) });
        if (gemaakt.status === 200) return json({ code, spelers: 0, max: r && r.max });
        if (gemaakt.status !== 409) return json(await gemaakt.json(), gemaakt.status);
      }
      return json({ fout: "geen vrij potje gevonden, probeer nog eens" }, 503);
    }
    if (p === "/api/potjes"){
      const veld = env.VELD.get(env.VELD.idFromName("veld"));
      return veld.fetch("https://veld/lijst");
    }
    const zm = p.match(/^\/ws\/z\/([A-Za-z]{4})\/?$/);
    if (zm){
      const code = zm[1].toUpperCase();
      if (!CODE.test(code)) return json({ fout: "geen geldige code" }, 400);
      if (req.headers.get("Upgrade") !== "websocket") return json({ fout: "hier hoort een WebSocket" }, 426);
      if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
      return env.ZOMBIE.get(env.ZOMBIE.idFromName(code)).fetch(req);
    }

    const m = p.match(/^\/(api\/kamer|ws)\/([A-Za-z]{4})\/?$/);
    if (m){
      const code = m[2].toUpperCase();
      if (!CODE.test(code)) return json({ fout: "geen geldige code" }, 400);
      const stub = env.KAMERS.get(env.KAMERS.idFromName(code));
      if (m[1] === "ws"){
        if (req.headers.get("Upgrade") !== "websocket") return json({ fout: "hier hoort een WebSocket" }, 426);
        if (!eigenSite(req, url)) return json({ fout: "niet vanaf deze site" }, 403);
        return stub.fetch(req);
      }
      /* Een code die niet bestaat telt mee: wie alle codes afloopt om klassen te
         vinden, stuit daar snel op. Een bestaande code telt nooit, dus een
         school die de hele dag kamers opent merkt hier niets van. Het
         antwoord bij te veel noemt geen "geen kamer": klas.js ontkoppelt dan. */
      if (!await magDoor(env, req, "kamer-mis", 300, 600, true)) return json({ fout: "even wachten" }, 429);
      const r = await stub.fetch("https://kamer/stand");
      if (r.status === 404) await magDoor(env, req, "kamer-mis", 300, 600);
      return r;
    }

    if (p.startsWith("/api/") || p.startsWith("/ws/")) return json({ fout: "onbekend" }, 404);
    /* een map vraagt om zijn index.html, precies zoals GitHub Pages dat deed */
    if (p.endsWith("/")) return env.ASSETS.fetch(new Request(url.origin + p + "index.html" + url.search, req));
    if (p.endsWith(".mp4")) return videoDeel(req, () => env.ASSETS.fetch(new Request(url.origin + p)));
    if (p === "/leermiddelen") return Response.redirect(url.origin + "/leermiddelen/" + url.search, 301);
    return env.ASSETS.fetch(req);
}
