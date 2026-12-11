/* Inloggen met Microsoft: optioneel, bovenop de speelcode.

   Een leerling of docent kan zijn Microsoft 365-account (school) of een
   persoonlijk Microsoft-account koppelen aan zijn speelcode. Dan hoeft hij de
   acht letters niet te onthouden: inloggen op een ander apparaat haalt de
   speelcode op en alles staat er weer. Wachtwoorden zien we nooit: Microsoft
   doet het inloggen (OpenID Connect) en geeft ons een getekend bewijs.

   Wat we bewaren per account (Durable Object Account):
     id      een hash van het kenmerk dat Microsoft voor deze site aan het
             account geeft; niet terug te rekenen naar het account
     naam    de weergavenaam, alleen om "ingelogd als" te tonen
     code    de speelcode die eraan hangt
   Geen e-mailadres, geen foto, geen toegang tot mail of bestanden: de site
   vraagt alleen "openid profile" en niets anders.

   Instellen (eenmalig, door de beheerder van de site):
     1. Op portal.azure.com (Microsoft Entra ID) een app-registratie maken:
        accounttypen "Accounts in any organizational directory and personal
        Microsoft accounts", platform Web, omleidings-URI
        https://meneergreidanus.nl/api/account/terug
     2. Een clientgeheim maken (maximaal 24 maanden geldig; daarna vernieuwen).
     3. Drie geheimen zetten:
          npx wrangler secret put MS_CLIENT_ID       (Application (client) ID)
          npx wrangler secret put MS_CLIENT_SECRET   (het clientgeheim)
          npx wrangler secret put SESSIE_GEHEIM      (een lange willekeurige tekst)
     Zonder die drie is de knop onzichtbaar en doet deze module niets.

   Routes (in index.js):
     GET  /api/account            { mogelijk, ingelogd, naam, code }
     GET  /api/account/inloggen   stuurt door naar Microsoft (?terug=/pad)
     GET  /api/account/terug      Microsoft komt hier terug met een code; het account krijgt
                                  hier zijn speelcode als het er nog geen had (zorgVoorCode)
     POST /api/account/uitloggen  het koekje weg
     DELETE /api/account          het account bij ons weg (de speelcode blijft, van niemand)
   Ingelogd lees en bewaar je het profiel via /api/profiel/mijn (index.js): de
   server zoekt de speelcode bij het account, de browser noemt hem niet. */
import { DurableObject } from "cloudflare:workers";
import TIJDLIJN from "../leermiddelen/tijdlijn-motor.js";

const SESSIE_DAGEN = 90;
const AANMELD_SECONDEN = 600;              /* zo lang mag het inloggen bij Microsoft duren */
/* tijdlijnen bij het account: in stukken, want een waarde in de opslag is hoogstens 128 kB */
const TL_STUK = 60000, TL_MAX = 1500000, TL_AANTAL = 40;
const LEEFT = 730 * 24 * 60 * 60 * 1000;   /* een account zonder gebruik: na twee jaar weg */
const SESSIE_KOEKJE = "lg_sessie", AANMELD_KOEKJE = "lg_aanmelden";
const enc = new TextEncoder();

function json(obj, status, extra){
  const h = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
  return new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign(h, extra || {}) });
}
function b64url(buf){
  const b = buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf;
  let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function vanB64url(s){
  s = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s), b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return b;
}
function tekstVanB64url(s){ return new TextDecoder().decode(vanB64url(s)); }
function willekeur(n){ return b64url(crypto.getRandomValues(new Uint8Array(n))); }
async function sha256(t){ return crypto.subtle.digest("SHA-256", enc.encode(t)); }
async function hex(t){ return Array.from(new Uint8Array(await sha256(t))).map(b => b.toString(16).padStart(2, "0")).join(""); }
/* het beheeraccount: alleen de sha-256 van het e-mailadres staat hier, het adres zelf niet */
const BEHEER_MAIL_HASH = ["478f6b74c9565d4d8847ae12fd3068d5043ee70ba2c67d1afaad10092980a0ac"];
async function isBeheer(claims){
  const mail = String(claims.preferred_username || claims.email || claims.upn || "").trim().toLowerCase();
  if (!mail || mail.indexOf("@") < 0) return false;
  return BEHEER_MAIL_HASH.indexOf(await hex("lg-beheer|" + mail)) >= 0;
}
/* de speelcode van het beheeraccount krijgt alles vrij */
async function allesVrij(env, code){
  if (!/^[A-Z]{8}$/.test(code || "")) return;
  try { await env.PROFIEL.get(env.PROFIEL.idFromName(code)).fetch("https://profiel/alles", { method: "POST", body: "{}" }); } catch (e){ console.warn("account: alles vrij mislukt", e && e.message); }
}

/* Een getekend pakketje: inhoud.handtekening, met HMAC-SHA256 op het sessiegeheim. */
async function sleutel(env){
  return crypto.subtle.importKey("raw", enc.encode(env.SESSIE_GEHEIM), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function teken(env, obj){
  const inhoud = b64url(enc.encode(JSON.stringify(obj)));
  const hand = await crypto.subtle.sign("HMAC", await sleutel(env), enc.encode(inhoud));
  return inhoud + "." + b64url(hand);
}
async function lees(env, tekst){
  try {
    const [inhoud, hand] = String(tekst || "").split(".");
    if (!inhoud || !hand) return null;
    const ok = await crypto.subtle.verify("HMAC", await sleutel(env), vanB64url(hand), enc.encode(inhoud));
    if (!ok) return null;
    const obj = JSON.parse(tekstVanB64url(inhoud));
    if (!obj || (obj.tot && Date.now() > obj.tot)) return null;
    return obj;
  } catch (e){ return null; }
}
function koekjes(req){
  const uit = {};
  String(req.headers.get("Cookie") || "").split(";").forEach(d => {
    const i = d.indexOf("="); if (i < 0) return;
    uit[d.slice(0, i).trim()] = d.slice(i + 1).trim();
  });
  return uit;
}
function koekje(naam, waarde, url, seconden, pad){
  const veilig = url.protocol === "https:" ? "; Secure" : "";
  return naam + "=" + waarde + "; Path=" + (pad || "/") + "; Max-Age=" + seconden + "; HttpOnly; SameSite=Lax" + veilig;
}
function weg(naam, url, pad){ return koekje(naam, "", url, 0, pad); }

/* is er iemand ingelogd? Alleen waar of niet waar; index.js gebruikt dit voor het maken van een klascode. */
export async function ingelogd(req, env){ if (!mogelijk(env)) return false; const s = await sessie(env, req); return !!s; }
/* Is de ingelogde de eigenaar van de site? Alleen daarvoor, want een klascode
   van hem geeft zijn leerlingen iets dat niemand anders kan krijgen. Geeft
   false bij twijfel: liever niets uitdelen dan te veel. */
export async function isEigenaar(req, env){
  if (!mogelijk(env)) return false;
  try {
    const s = await sessie(env, req);
    if (!s) return false;
    const r = await (await account(env, s.id)).fetch("https://account/lees");
    if (!r.ok) return false;
    const j = await r.json();
    return !!(j && j.beheer);
  } catch (e){ console.warn("account: eigenaar nakijken mislukt", e && e.message); return false; }
}
/* De naam van wie dit verzoek stuurt, of een lege tekst. De klas gebruikt hem
   om achter de bijnaam van een leerling te zetten wie het is. Hij komt uit het
   sessiekoekje en niet uit het bericht: anders typt iedereen er zelf een naam
   in. Bij twijfel leeg, want een verkeerde naam is erger dan geen naam. */
export async function naamVan(req, env){
  if (!mogelijk(env)) return "";
  try {
    const s = await sessie(env, req);
    if (!s) return "";
    const r = await (await account(env, s.id)).fetch("https://account/lees");
    if (!r.ok) return "";
    const j = await r.json();
    return String((j && j.naam) || "").slice(0, 40);
  } catch (e){ console.warn("account: naam opzoeken mislukt", e && e.message); return ""; }
}
/* Het kenmerk van wie er is ingelogd (al een hash van het Microsoft-nummer),
   of leeg. index.js maakt daar per klas een eigen afgeleide van, zodat een klas
   hetzelfde account op een tweede apparaat herkent zonder dat twee klassen
   aan elkaar te koppelen zijn. */
export async function kenmerkVan(req, env){
  if (!mogelijk(env)) return "";
  try { const s = await sessie(env, req); return s && s.id ? String(s.id) : ""; } catch (e){ return ""; }
}
/* Bij welke school (tenant van Microsoft) een account hoort, als hash. */
export async function schoolHash(tid){ return hex("lg-school|" + String(tid || "").trim().toLowerCase()); }
/* Hoort het ingelogde account bij de school met dit tenant-id? Geeft "ja", "nee" of "onbekend". Onbekend: het account
   logde voor het laatst in voordat de school werd bewaard; een keer opnieuw inloggen lost dat op. */
export async function vanSchool(req, env, tenant){
  if (!mogelijk(env)) return "onbekend";
  try {
    const s = await sessie(env, req);
    if (!s) return "onbekend";
    const r = await (await account(env, s.id)).fetch("https://account/lees");
    if (!r.ok) return "onbekend";
    const j = await r.json();
    if (!j || !j.school) return "onbekend";
    return j.school === await schoolHash(tenant) ? "ja" : "nee";
  } catch (e){ console.warn("account: school opzoeken mislukt", e && e.message); return "onbekend"; }
}
/* Wie er is ingelogd en welke speelcode aan dat account hangt, of null.
   index.js laat een profiel dat bij een account hoort alleen bijwerken door
   dat account: anders kan iedereen die de acht letters kent je munten
   uitgeven en je gezichtje veranderen. */
export async function eigenaarVan(req, env){
  if (!mogelijk(env)) return null;
  try {
    const s = await sessie(env, req);
    if (!s) return null;
    const r = await (await account(env, s.id)).fetch("https://account/lees");
    if (!r.ok) return null;
    const j = await r.json();
    return { id: String(s.id), code: String((j && j.code) || "") };
  } catch (e){ console.warn("account: eigenaar opzoeken mislukt", e && e.message); return null; }
}
export function mogelijk(env){ return !!(env.MS_CLIENT_ID && env.MS_CLIENT_SECRET && env.SESSIE_GEHEIM); }
function basis(env){ return String(env.MS_AANMELDBASIS || "https://login.microsoftonline.com").replace(/\/+$/, ""); }
function huurder(env){ return String(env.MS_TENANT || "common"); }
/* het terugadres zoals het bij Microsoft staat: altijd zonder www */
function terugAdres(url){ return url.protocol + "//" + url.hostname.replace(/^www\./, "") + (url.port ? ":" + url.port : "") + "/api/account/terug"; }
/* alleen een pad op de eigen site, anders de leeromgeving */
function schoonTerug(t){
  t = String(t || "");
  return /^\/(?!\/)[A-Za-z0-9_\-./?=&%]*$/.test(t) ? t : "/leermiddelen/";
}
function metVlag(t, vlag){ return t + (t.indexOf("?") >= 0 ? "&" : "?") + "account=" + vlag; }

/* De sleutels van Microsoft waarmee het bewijs getekend is, even in het geheugen. */
let sleutels = { bij: 0, lijst: [] };
async function haalSleutels(env, kid){
  const nu = Date.now();
  const heeft = sleutels.lijst.find(k => k.kid === kid);
  if (heeft && nu - sleutels.bij < 6 * 3600 * 1000) return heeft;
  if (!heeft || nu - sleutels.bij > 60 * 1000){
    const r = await fetch(basis(env) + "/" + huurder(env) + "/discovery/v2.0/keys");
    if (!r.ok) throw new Error("sleutels " + r.status);
    const j = await r.json();
    sleutels = { bij: nu, lijst: Array.isArray(j.keys) ? j.keys : [] };
  }
  return sleutels.lijst.find(k => k.kid === kid) || null;
}
/* Het bewijs (id_token) nakijken: handtekening, voor wie, van wie, hoe laat, en de nonce. */
async function controleer(env, token, nonce){
  const delen = String(token || "").split(".");
  if (delen.length !== 3) throw new Error("geen bewijs");
  const kop = JSON.parse(tekstVanB64url(delen[0])), claims = JSON.parse(tekstVanB64url(delen[1]));
  if (kop.alg !== "RS256") throw new Error("onbekende handtekening");
  const jwk = await haalSleutels(env, kop.kid);
  if (!jwk) throw new Error("sleutel onbekend");
  const pub = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pub, vanB64url(delen[2]), enc.encode(delen[0] + "." + delen[1]));
  if (!ok) throw new Error("handtekening klopt niet");
  const nu = Math.floor(Date.now() / 1000);
  if (claims.aud !== env.MS_CLIENT_ID) throw new Error("bewijs voor een andere site");
  if (!claims.tid || claims.iss !== basis(env) + "/" + claims.tid + "/v2.0") throw new Error("onbekende afzender");
  if (!(claims.exp > nu - 60) || !(claims.nbf === undefined || claims.nbf < nu + 300)) throw new Error("bewijs verlopen");
  if (!nonce || claims.nonce !== nonce) throw new Error("nonce klopt niet");
  if (!claims.sub) throw new Error("geen kenmerk");
  return claims;
}

async function account(env, id){ return env.ACCOUNT.get(env.ACCOUNT.idFromName(id)); }
function profiel(env, code){ return env.PROFIEL.get(env.PROFIEL.idFromName(code)); }
const CODELETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
function nieuweSpeelcode(){
  const r = crypto.getRandomValues(new Uint8Array(8));
  let c = ""; for (let i = 0; i < 8; i++) c += CODELETTERS[r[i] % CODELETTERS.length];
  return c;
}

/* Elk account heeft precies één speelcode, en die kiest de server, nooit de
   browser. De eerste keer wordt het de code van het apparaat waarop je
   inlogt, als die nog bij geen ander account hoort: dan neem je mee wat je
   daar al speelde. Anders maakt de server zelf een nieuwe. Daarna blijft hij.
   Met opnieuw (het profiel achter de code bestaat niet meer) komt er een
   nieuwe voor in de plaats. Geeft de code terug. */
export async function zorgVoorCode(env, id, apparaat, opnieuw){
  const acc = await account(env, id);
  const a = await (await acc.fetch("https://account/lees")).json().catch(() => ({}));
  if (a.code && !opnieuw) return a.code;
  let code = "";
  if (!opnieuw && /^[A-Z]{8}$/.test(apparaat || "")){
    const r = await profiel(env, apparaat).fetch("https://profiel/eigenaar", { method: "POST", body: JSON.stringify({ id }) });
    if (r.ok) code = apparaat;
  }
  for (let poging = 0; !code && poging < 6; poging++){
    const c = nieuweSpeelcode();
    const r = await profiel(env, c).fetch("https://profiel/maak", { method: "POST", body: JSON.stringify({ code: c, profiel: {}, eigenaar: id }) });
    if (r.ok) code = c;
  }
  if (!code) throw new Error("geen vrije speelcode");
  /* alsLeeg: logt hetzelfde account op twee plekken tegelijk in, dan wint de eerste */
  const rk = await acc.fetch("https://account/koppel", { method: "POST", body: JSON.stringify({ code, alsLeeg: !opnieuw }) });
  const jk = await rk.json().catch(() => ({}));
  if (!rk.ok || !jk.code) throw new Error("koppelen mislukt");
  if (jk.beheer) await allesVrij(env, jk.code);
  return jk.code;
}

/* Voor de beheerder: een oude speelcode weer aan een account hangen, met
   alles wat erop staat. Het account vind je via de speelcode die het nu
   heeft (die staat in de lade van de leerling). De leerling hoeft daarna
   niets te doen: bij de volgende keer dat de site iets bewaart, staat de
   oude code er weer. */
export async function verhuisCode(env, oud, nu){
  oud = String(oud || "").toUpperCase(); nu = String(nu || "").toUpperCase();
  if (!/^[A-Z]{8}$/.test(oud) || !/^[A-Z]{8}$/.test(nu)) return json({ fout: "twee speelcodes van acht letters" }, 400);
  if (oud === nu) return json({ fout: "dat is dezelfde code" }, 400);
  const re = await profiel(env, nu).fetch("https://profiel/eigenaar-lees");
  if (!re.ok) return json({ fout: "de huidige code bestaat niet" }, 404);
  const id = String((await re.json().catch(() => ({}))).eigenaar || "");
  if (!id) return json({ fout: "de huidige code hoort bij geen account" }, 404);
  const ro = await profiel(env, oud).fetch("https://profiel/lees");
  if (!ro.ok) return json({ fout: "de oude code bestaat niet (meer)" }, 404);
  await profiel(env, oud).fetch("https://profiel/eigenaar", { method: "POST", body: JSON.stringify({ id, forceer: true }) });
  const rk = await (await account(env, id)).fetch("https://account/koppel", { method: "POST", body: JSON.stringify({ code: oud }) });
  const jk = await rk.json().catch(() => ({}));
  if (!rk.ok) return json({ fout: "het account bestaat niet meer" }, 404);
  if (jk.beheer) await allesVrij(env, oud);
  return json({ ok: true, code: oud });
}
async function sessie(env, req){
  if (!mogelijk(env)) return null;
  const s = await lees(env, koekjes(req)[SESSIE_KOEKJE]);
  return s && s.id ? s : null;
}

/* De router in index.js geeft alles onder /api/account hierheen. */
export async function behandel(req, env, url, hulp){
  const p = url.pathname.replace(/\/+$/, "");
  if (!mogelijk(env)){
    if (p === "/api/account" && req.method === "GET") return json({ mogelijk: false, ingelogd: false });
    return json({ fout: "inloggen staat op deze site niet aan" }, 404);
  }

  if (p === "/api/account" && req.method === "GET"){
    /* bij drukte (een hele klas tegelijk) toch zeggen dat inloggen kan */
    if (!await hulp.magDoor("account-lees", 900, 60)) return json({ mogelijk: true, ingelogd: false, druk: true });
    const s = await sessie(env, req);
    if (!s) return json({ mogelijk: true, ingelogd: false });
    const r = await (await account(env, s.id)).fetch("https://account/lees");
    if (!r.ok) return json({ mogelijk: true, ingelogd: false }, 200, { "set-cookie": weg(SESSIE_KOEKJE, url) });
    const a = await r.json();
    return json({ mogelijk: true, ingelogd: true, naam: a.naam, code: a.code || "", beheer: !!a.beheer });
  }

  if (p === "/api/account/inloggen" && req.method === "GET"){
    if (!await hulp.magDoor("account-inloggen", 300, 600)) return json({ fout: "even wachten, er logt nu een hele school tegelijk in" }, 429);
    const state = willekeur(24), nonce = willekeur(24), verifier = willekeur(48);
    const challenge = b64url(await sha256(verifier));
    const terug = schoonTerug(url.searchParams.get("terug"));
    /* de speelcode die op het apparaat staat: een nieuw account neemt die over */
    const apparaat = String(url.searchParams.get("code") || "").toUpperCase();
    const pak = await teken(env, { state, nonce, verifier, terug, apparaat: /^[A-Z]{8}$/.test(apparaat) ? apparaat : "", tot: Date.now() + AANMELD_SECONDEN * 1000 });
    const q = new URLSearchParams({
      client_id: env.MS_CLIENT_ID, response_type: "code", redirect_uri: terugAdres(url), response_mode: "query",
      /* prompt=login: altijd zelf inloggen, ook op een schoollaptop waar de vorige leerling nog bij Microsoft ingelogd is */
      scope: "openid profile", state, nonce, code_challenge: challenge, code_challenge_method: "S256", prompt: "login"
    });
    return new Response(null, { status: 302, headers: {
      location: basis(env) + "/" + huurder(env) + "/oauth2/v2.0/authorize?" + q.toString(),
      "set-cookie": koekje(AANMELD_KOEKJE, pak, url, AANMELD_SECONDEN, "/api/account"),
      "cache-control": "no-store" } });
  }

  if (p === "/api/account/terug" && req.method === "GET"){
    if (!await hulp.magDoor("account-terug", 300, 600)) return json({ fout: "even wachten" }, 429);
    const pak = await lees(env, koekjes(req)[AANMELD_KOEKJE]);
    const terug = pak ? pak.terug : "/leermiddelen/";
    const naar = vlag => new Response(null, { status: 302, headers: { location: url.origin + metVlag(terug, vlag),
      "set-cookie": weg(AANMELD_KOEKJE, url, "/api/account"), "cache-control": "no-store" } });
    const fout = url.searchParams.get("error");
    if (fout){
      const uitleg = String(url.searchParams.get("error_description") || "");
      /* de school moet de site eerst goedkeuren: dat zegt Microsoft met deze nummers */
      const school = /AADSTS(65001|90094|650052|500131)/.test(uitleg) || fout === "consent_required" || fout === "interaction_required";
      return naar(school ? "school" : fout === "access_denied" ? "geweigerd" : "fout");
    }
    const code = url.searchParams.get("code"), state = url.searchParams.get("state");
    if (!pak || !code || !state || state !== pak.state) return naar("fout");
    let claims;
    try {
      const r = await fetch(basis(env) + "/" + huurder(env) + "/oauth2/v2.0/token", { method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: env.MS_CLIENT_ID, client_secret: env.MS_CLIENT_SECRET, grant_type: "authorization_code",
          code, redirect_uri: terugAdres(url), code_verifier: pak.verifier, scope: "openid profile" }).toString() });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.id_token){ console.warn("account: inwisselen mislukt", r.status, j.error, j.error_description); return naar("fout"); }
      claims = await controleer(env, j.id_token, pak.nonce);
    } catch (e){ console.warn("account: bewijs afgekeurd", e && e.message); return naar("fout"); }
    /* het kenmerk van Microsoft komt niet in onze opslag: alleen een hash ervan */
    const id = await hex("lg-account|" + claims.sub);
    const naam = String(claims.name || claims.preferred_username || "").split("@")[0].replace(/[<>]/g, "").slice(0, 40) || "iemand";
    const beheer = await isBeheer(claims);
    /* van welke school (tenant) het account is: alleen een hash, voor onderdelen die bij een school horen (Clubbaas) */
    const school = await schoolHash(claims.tid);
    const r2 = await (await account(env, id)).fetch("https://account/aanmelden", { method: "POST", body: JSON.stringify({ naam, beheer, school }) });
    if (!r2.ok) return naar("fout");
    try {
      const code = await zorgVoorCode(env, id, pak.apparaat || "");
      if (beheer) await allesVrij(env, code);
    } catch (e){ console.warn("account: geen speelcode", e && e.message); return naar("fout"); }
    const sessieKoekje = await teken(env, { id, tot: Date.now() + SESSIE_DAGEN * 86400 * 1000 });
    const h = new Headers({ location: url.origin + metVlag(terug, "in"), "cache-control": "no-store" });
    h.append("set-cookie", koekje(SESSIE_KOEKJE, sessieKoekje, url, SESSIE_DAGEN * 86400));
    h.append("set-cookie", weg(AANMELD_KOEKJE, url, "/api/account"));
    return new Response(null, { status: 302, headers: h });
  }

  if (p === "/api/account/uitloggen" && req.method === "POST"){
    if (!hulp.eigenSite()) return json({ fout: "niet vanaf deze site" }, 403);
    return json({ ok: true }, 200, { "set-cookie": weg(SESSIE_KOEKJE, url) });
  }

  /* de eigen vragensets van de ingelogde docent: ophalen en bijwerken.
     Alleen de verwijzing (code en naam); de tekst blijft in het Sets-object. */
  if (p === "/api/account/sets"){
    if (!hulp.eigenSite()) return json({ fout: "niet vanaf deze site" }, 403);
    if (!await hulp.magDoor("account-sets", 300, 60)) return json({ fout: "even wachten" }, 429);
    const s = await sessie(env, req);
    if (!s) return json({ fout: "niet ingelogd" }, 401);
    const stub = await account(env, s.id);
    if (req.method === "GET") return stub.fetch("https://account/sets");
    if (req.method === "POST"){
      let inz; try { inz = await req.json(); } catch (e){ return json({ fout: "geen geldige lijst" }, 400); }
      return stub.fetch("https://account/sets", { method: "POST", body: JSON.stringify(inz || {}) });
    }
    return json({ fout: "onbekend" }, 404);
  }

  /* het eigen materiaal van de ingelogde docent: code, sleutel, naam en soort */
  if (p === "/api/account/materiaal"){
    if (!hulp.eigenSite()) return json({ fout: "niet vanaf deze site" }, 403);
    if (!await hulp.magDoor("account-materiaal", 300, 60)) return json({ fout: "even wachten" }, 429);
    const s = await sessie(env, req);
    if (!s) return json({ fout: "niet ingelogd" }, 401);
    const stub = await account(env, s.id);
    if (req.method === "GET") return stub.fetch("https://account/materiaal");
    if (req.method === "POST"){
      let inz; try { inz = await req.json(); } catch (e){ return json({ fout: "geen geldige lijst" }, 400); }
      return stub.fetch("https://account/materiaal", { method: "POST", body: JSON.stringify(inz || {}) });
    }
    return json({ fout: "onbekend" }, 404);
  }

  /* de tijdlijnen uit de Tijdlijnmaker van wie is ingelogd: de lijst, een tijdlijn (?id=), bewaren en weghalen.
     Zo staat een tijdlijn op elke laptop waarop je inlogt. */
  if (p === "/api/account/tijdlijnen"){
    if (!hulp.eigenSite()) return json({ fout: "niet vanaf deze site" }, 403);
    if (!await hulp.magDoor("account-tijdlijn", 1500, 60)) return json({ fout: "even wachten" }, 429);
    const s = await sessie(env, req);
    if (!s) return json({ fout: "niet ingelogd" }, 401);
    const stub = await account(env, s.id);
    if (req.method === "GET") return stub.fetch("https://account/tijdlijnen" + (url.searchParams.get("id") ? "?id=" + encodeURIComponent(url.searchParams.get("id")) : ""));
    if (req.method === "POST"){
      let tekst = ""; try { tekst = await req.text(); } catch (e){ tekst = ""; }
      if (!tekst || tekst.length > TL_MAX + 20000) return json({ fout: "deze tijdlijn is te groot om te bewaren" }, 413);
      return stub.fetch("https://account/tijdlijnen", { method: "POST", body: tekst });
    }
    return json({ fout: "onbekend" }, 404);
  }

  /* de klassen van de ingelogde docent: ophalen en bijwerken */
  if (p === "/api/account/klassen"){
    if (!hulp.eigenSite()) return json({ fout: "niet vanaf deze site" }, 403);
    if (!await hulp.magDoor("account-klassen", 300, 60)) return json({ fout: "even wachten" }, 429);
    const s = await sessie(env, req);
    if (!s) return json({ fout: "niet ingelogd" }, 401);
    const stub = await account(env, s.id);
    if (req.method === "GET") return stub.fetch("https://account/klassen");
    if (req.method === "POST"){
      let inz; try { inz = await req.json(); } catch (e){ return json({ fout: "geen geldige lijst" }, 400); }
      return stub.fetch("https://account/klassen", { method: "POST", body: JSON.stringify(inz || {}) });
    }
    return json({ fout: "onbekend" }, 404);
  }

  if (p === "/api/account" && req.method === "DELETE"){
    if (!hulp.eigenSite()) return json({ fout: "niet vanaf deze site" }, 403);
    const s = await sessie(env, req);
    if (!s) return json({ fout: "niet ingelogd" }, 401);
    /* de speelcode blijft bestaan en is daarna weer van niemand, zodat hij zonder account bruikbaar is */
    const stub = await account(env, s.id);
    const a = await (await stub.fetch("https://account/lees")).json().catch(() => ({}));
    if (/^[A-Z]{8}$/.test(a.code || "")) await profiel(env, a.code).fetch("https://profiel/eigenaar", { method: "POST", body: JSON.stringify({ id: "", forceer: true }) }).catch(() => null);
    await stub.fetch("https://account/weg", { method: "POST", body: "{}" });
    /* het raceteam en de voetbalclub horen bij het account en gaan mee */
    for (const [ns, voor] of [[env.TEAMBAAS, "t:"], [env.CLUBBAAS, "c:"]]){
      if (ns) await ns.get(ns.idFromName(voor + s.id)).fetch("https://spel/weg", { method: "POST", body: "{}" }).catch(() => null);
    }
    return json({ ok: true }, 200, { "set-cookie": weg(SESSIE_KOEKJE, url) });
  }
  return json({ fout: "onbekend" }, 404);
}

/* Eén object per account: naam, speelcode, wanneer. Meer niet. */
export class Account extends DurableObject {
  constructor(ctx, env){
    super(ctx, env);
    this.stand = null;
    this.ctx.blockConcurrencyWhile(async () => { this.stand = (await this.ctx.storage.get("stand")) || null; });
  }
  async bewaar(){
    this.stand.laatst = Date.now();
    await this.ctx.storage.put("stand", this.stand);
    await this.ctx.storage.setAlarm(Date.now() + LEEFT);
    this.beheerMeld();
  }
  /* Het beheer telt de accounts: alleen een kenmerk (een stuk van het nummer
     van dit object, dat zelf al uit een hash komt), wanneer het gebruikt werd
     en of het een docent is. Geen naam, geen speelcode. Hoogstens een keer per
     uur, of eerder als het docent wordt. */
  beheerMeld(weg){
    const env = this.env;
    if (!env || !env.BEHEER_DO) return;
    const s = this.stand || {}, nu = Date.now();
    const docent = !!((s.klassen && s.klassen.length) || (s.sets && s.sets.length) || (s.materiaal && s.materiaal.length));
    if (!weg && docent === this.gemeldDocent && nu - (this.gemeld || 0) < 3600000) return;
    this.gemeld = nu; this.gemeldDocent = docent;
    const d = { id: this.ctx.id.toString().slice(0, 24), docent, weg: !!weg };
    try { this.ctx.waitUntil(env.BEHEER_DO.get(env.BEHEER_DO.idFromName("beheer")).fetch("https://beheer/account", { method: "POST", body: JSON.stringify(d) }).catch(() => {})); } catch (e){}
  }
  async alarm(){
    if (this.stand && Date.now() - this.stand.laatst >= LEEFT - 60000){ this.beheerMeld(true); await this.ctx.storage.deleteAll(); this.stand = null; }
  }
  async fetch(req){
    const url = new URL(req.url);
    let inz = {};
    if (req.method === "POST"){ try { inz = await req.json(); } catch (e){ inz = {}; } }
    if (url.pathname === "/aanmelden"){
      if (!this.stand) this.stand = { sinds: Date.now(), code: "" };
      this.stand.naam = String(inz.naam || "").slice(0, 40);
      this.stand.beheer = !!inz.beheer;
      if (/^[0-9a-f]{64}$/.test(inz.school || "")) this.stand.school = inz.school;
      await this.bewaar();
      return json({ ok: true, naam: this.stand.naam, code: this.stand.code || "", beheer: this.stand.beheer });
    }
    if (!this.stand) return json({ fout: "geen account" }, 404);
    if (url.pathname === "/lees"){
      return json({ ok: true, naam: this.stand.naam, code: this.stand.code || "", sinds: this.stand.sinds, beheer: !!this.stand.beheer, school: this.stand.school || "" });
    }
    /* De tijdlijnen van dit account (Tijdlijnmaker). tl:lijst = { l: [kopjes], weg: { id: wanneer } }; een tijdlijn
       zelf staat als JSON in stukken tl:<id>:<i>. Alles gaat eerst door TIJDLIJN.schoonModel. Een oudere versie
       overschrijft nooit een nieuwere; wat is weggehaald blijft onthouden, zodat een andere laptop het niet terugzet. */
    if (url.pathname === "/tijdlijnen"){
      const st = this.ctx.storage, boek = (await st.get("tl:lijst")) || { l: [], weg: {} };
      const sleutels = (id, n) => { const k = []; for (let i = 0; i < n; i++) k.push("tl:" + id + ":" + i); return k; };
      const goedId = id => /^[A-Za-z0-9_-]{1,24}$/.test(id);
      if (req.method !== "POST"){
        const id = String(url.searchParams.get("id") || "");
        if (!id) return json({ ok: true, lijst: boek.l, weg: boek.weg });
        const kop = goedId(id) && boek.l.find(x => x.id === id);
        if (!kop) return json({ fout: "deze tijdlijn is er niet" }, 404);
        const sl = sleutels(id, kop.st), delen = await st.get(sl);
        let tekst = ""; for (const k of sl){ const d = delen.get(k); if (typeof d !== "string") return json({ fout: "deze tijdlijn is er niet" }, 404); tekst += d; }
        try { return json({ ok: true, model: JSON.parse(tekst) }); } catch (e){ return json({ fout: "deze tijdlijn is er niet" }, 404); }
      }
      if (inz.weg){
        const id = String(inz.weg);
        if (!goedId(id)) return json({ fout: "onbekend" }, 400);
        const kop = boek.l.find(x => x.id === id);
        if (kop) await st.delete(sleutels(id, kop.st));
        boek.l = boek.l.filter(x => x.id !== id);
        boek.weg[id] = Date.now();
        const w = Object.keys(boek.weg).sort((a, b) => boek.weg[b] - boek.weg[a]); w.slice(120).forEach(k => { delete boek.weg[k]; });
        await st.put("tl:lijst", boek);
        return json({ ok: true });
      }
      if (!inz.model || typeof inz.model !== "object") return json({ fout: "geen tijdlijn" }, 400);
      const model = TIJDLIJN.schoonModel(inz.model), id = model.id;
      if (!goedId(id)) return json({ fout: "geen tijdlijn" }, 400);
      const tekst = JSON.stringify(model);
      if (tekst.length > TL_MAX) return json({ fout: "deze tijdlijn is te groot om te bewaren" }, 413);
      const oud = boek.l.find(x => x.id === id);
      if (oud && oud.bewerkt > model.bewerkt) return json({ ok: true, ouder: true, bewerkt: oud.bewerkt });
      if (boek.weg[id] && boek.weg[id] >= model.bewerkt) return json({ ok: true, weg: true });
      const n = Math.max(1, Math.ceil(tekst.length / TL_STUK)), zet = {};
      for (let i = 0; i < n; i++) zet["tl:" + id + ":" + i] = tekst.slice(i * TL_STUK, (i + 1) * TL_STUK);
      await st.put(zet);
      if (oud && oud.st > n) await st.delete(sleutels(id, oud.st).slice(n));
      const stippen = (Array.isArray(inz.stippen) ? inz.stippen : []).slice(0, 24).filter(x => Array.isArray(x)).map(x => [Math.max(0, Math.min(1, +x[0] || 0)), String(x[1] || "").replace(/[^a-z]/g, "").slice(0, 12)]);
      boek.l = boek.l.filter(x => x.id !== id);
      boek.l.unshift({ id, titel: model.titel, bewerkt: model.bewerkt, n: model.items.length, opdr: !!model.opdracht, stippen, st: n });
      delete boek.weg[id];
      /* te veel: de oudste gaan eruit */
      boek.l.sort((a, b) => b.bewerkt - a.bewerkt);
      for (const x of boek.l.slice(TL_AANTAL)) await st.delete(sleutels(x.id, x.st));
      boek.l = boek.l.slice(0, TL_AANTAL);
      await st.put("tl:lijst", boek);
      return json({ ok: true, bewerkt: model.bewerkt });
    }
    /* De klassen van deze docent: code, sleutel, naam. Alleen wie is ingelogd
       komt hier, want index.js laat alleen een sessie door. */
    if (url.pathname === "/klassen"){
      if (req.method !== "POST") return json({ ok: true, klassen: this.stand.klassen || [] });
      const binnen = Array.isArray(inz.klassen) ? inz.klassen : [];
      const weg = Array.isArray(inz.weg) ? inz.weg.map(x => String(x || "").toUpperCase()) : [];
      const heb = {};
      (this.stand.klassen || []).forEach(k => { heb[k.code] = k; });
      binnen.slice(0, 60).forEach(k => {
        if (!k || typeof k !== "object") return;
        const code = String(k.code || "").toUpperCase();
        const sleutel = String(k.sleutel || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80);
        if (!/^[A-Z]{4}$/.test(code) || !sleutel) return;
        heb[code] = { code, sleutel, naam: String(k.naam || "Klas").slice(0, 40), gemaakt: Number(k.gemaakt) || Date.now() };
      });
      weg.forEach(c => { delete heb[c]; });
      this.stand.klassen = Object.keys(heb).map(c => heb[c]).slice(0, 60);
      await this.bewaar();
      return json({ ok: true, klassen: this.stand.klassen });
    }
    /* De vragensets van deze docent: code, naam, wanneer. Dezelfde vorm als
       de klassen hierboven: erbij zetten met sets, eruit met weg. */
    if (url.pathname === "/sets"){
      if (req.method !== "POST") return json({ ok: true, sets: this.stand.sets || [] });
      const binnen = Array.isArray(inz.sets) ? inz.sets : [];
      const weg = Array.isArray(inz.weg) ? inz.weg.map(x => String(x || "").toUpperCase()) : [];
      const heb = {};
      (this.stand.sets || []).forEach(s => { heb[s.code] = s; });
      binnen.slice(0, 60).forEach(s => {
        if (!s || typeof s !== "object") return;
        const code = String(s.code || "").toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(code)) return;
        heb[code] = { code, naam: String(s.naam || "Eigen set").slice(0, 60), gemaakt: Number(s.gemaakt) || Date.now() };
      });
      weg.forEach(c => { delete heb[c]; });
      /* de nieuwste bovenaan, en hoogstens zestig */
      this.stand.sets = Object.keys(heb).map(c => heb[c]).sort((x, y) => y.gemaakt - x.gemaakt).slice(0, 60);
      await this.bewaar();
      return json({ ok: true, sets: this.stand.sets });
    }
    /* Het eigen materiaal van deze docent: code, sleutel, naam, soort. Dezelfde
       vorm als de klassen: erbij met materiaal, eruit met weg. */
    if (url.pathname === "/materiaal"){
      if (req.method !== "POST") return json({ ok: true, materiaal: this.stand.materiaal || [] });
      const binnen = Array.isArray(inz.materiaal) ? inz.materiaal : [];
      const weg = Array.isArray(inz.weg) ? inz.weg.map(x => String(x || "").toUpperCase()) : [];
      const heb = {};
      (this.stand.materiaal || []).forEach(m => { heb[m.code] = m; });
      binnen.slice(0, 200).forEach(m => {
        if (!m || typeof m !== "object") return;
        const code = String(m.code || "").toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(code) || !/^[A-Z0-9]{20}$/.test(String(m.sleutel || ""))) return;
        const oud = heb[code];
        heb[code] = { code, sleutel: String(m.sleutel), naam: String(m.naam || "Eigen materiaal").slice(0, 80),
                      soort: ({ lijst: 1, oefening: 1, dictee: 1 })[m.soort] ? m.soort : "oefening", gemaakt: Number(m.gemaakt) || Date.now() };
        /* het archief (arch, archT): de nieuwste keuze wint, zodat een apparaat dat er nog niets
           van weet het archief van een ander apparaat niet terugdraait */
        const bron = oud && (Number(oud.archT) || 0) > (Number(m.archT) || 0) ? oud : m;
        const t = Math.floor(Number(bron.archT)) || 0;
        if (t > 0){ heb[code].archT = t; if (bron.arch) heb[code].arch = 1; }
      });
      weg.forEach(c => { delete heb[c]; });
      this.stand.materiaal = Object.keys(heb).map(c => heb[c]).sort((x, y) => y.gemaakt - x.gemaakt).slice(0, 200);
      await this.bewaar();
      return json({ ok: true, materiaal: this.stand.materiaal });
    }
    if (url.pathname === "/koppel"){
      const code = String(inz.code || "").toUpperCase();
      if (!/^[A-Z]{8}$/.test(code)) return json({ fout: "geen geldige code" }, 400);
      if (!(inz.alsLeeg && this.stand.code)){ this.stand.code = code; await this.bewaar(); }
      return json({ ok: true, code: this.stand.code, beheer: !!this.stand.beheer });
    }
    if (url.pathname === "/weg"){
      this.beheerMeld(true);
      await this.ctx.storage.deleteAll();
      this.stand = null;
      return json({ ok: true });
    }
    return json({ fout: "onbekend" }, 404);
  }
}

/* voor pmt.js: dezelfde bouwstenen, een eigen sessie */
export { teken, lees, koekjes, controleer, basis, willekeur, b64url, vanB64url, sha256 };
