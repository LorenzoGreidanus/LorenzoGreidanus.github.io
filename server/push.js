/* Pushmeldingen (Web Push) zonder bibliotheek: de melding versleutelen zoals RFC 8291 het voorschrijft
   (aes128gcm) en de server bewijst wie hij is met een ondertekend briefje (VAPID, RFC 8292).

   De sleutel van de server staat als geheim in env.PUSH_SLEUTEL: "<d>.<x>.<y>", drie stukken base64url
   van een P-256-sleutelpaar. Zonder dat geheim staan meldingen uit. Het openbare deel (x en y) gaat naar
   de browser, die er het abonnement mee aanvraagt.

   Een abonnement is { e: adres bij de pushdienst, p: openbare sleutel van de browser, a: geheim van de browser }.
   Er staat geen naam of adres van een leerling in. */

const enc = new TextEncoder();
export const b64 = b => { let s = ""; const a = new Uint8Array(b); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const van64 = s => { const t = atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
const plak = (...delen) => { const uit = new Uint8Array(delen.reduce((n, d) => n + d.length, 0)); let i = 0; delen.forEach(d => { uit.set(d, i); i += d.length; }); return uit; };

/* alleen de pushdiensten van de browsermakers: een abonnement met een ander adres wordt geweigerd */
const DIENSTEN = [/^fcm\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.services\.mozilla\.com$/];
export function geldig(sub){
  try {
    const e = sub && sub.endpoint, k = sub && sub.keys;
    if (typeof e !== "string" || e.length > 600 || !k || typeof k.p256dh !== "string" || typeof k.auth !== "string") return null;
    const u = new URL(e);
    if (u.protocol !== "https:" || !DIENSTEN.some(r => r.test(u.hostname))) return null;
    const p = van64(k.p256dh), a = van64(k.auth);
    if (p.length !== 65 || p[0] !== 4 || a.length !== 16) return null;
    return { e, p: b64(p), a: b64(a) };
  } catch (x){ return null; }
}

function sleutelDelen(env){
  const s = env && env.PUSH_SLEUTEL ? String(env.PUSH_SLEUTEL).trim().split(".") : [];
  return s.length === 3 && s.every(x => /^[A-Za-z0-9_-]{43}$/.test(x)) ? { d: s[0], x: s[1], y: s[2] } : null;
}
/* het openbare deel van de serversleutel (65 bytes, base64url), of "" als meldingen uit staan */
export function openbaar(env){
  const s = sleutelDelen(env);
  return s ? b64(plak(new Uint8Array([4]), van64(s.x), van64(s.y))) : "";
}

async function hkdf(salt, ikm, info, lengte){
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, lengte * 8));
}
/* de versleutelde melding (RFC 8291). proef: { paar, salt } alleen voor de test met de waarden uit de standaard */
export async function versleutel(sub, tekst, proef){
  const ua = van64(sub.p), auth = van64(sub.a);
  const paar = (proef && proef.paar) || await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const as = new Uint8Array(await crypto.subtle.exportKey("raw", paar.publicKey));
  const uaSleutel = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const gedeeld = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaSleutel }, paar.privateKey, 256));
  const ikm = await hkdf(auth, gedeeld, plak(enc.encode("WebPush: info\0"), ua, as), 32);
  const salt = (proef && proef.salt) || crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  /* een record: de tekst en daarachter 2, het teken voor het laatste record */
  const dicht = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, plak(typeof tekst === "string" ? enc.encode(tekst) : tekst, new Uint8Array([2]))));
  return plak(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, dicht);
}
/* het briefje waarmee de server zich bij de pushdienst bekendmaakt (VAPID) */
export async function briefje(env, adres, nu){
  const s = sleutelDelen(env); if (!s) return "";
  const k = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: s.d, x: s.x, y: s.y, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const kop = b64(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const lijf = b64(enc.encode(JSON.stringify({ aud: new URL(adres).origin, exp: Math.floor((nu || Date.now()) / 1000) + 12 * 3600, sub: "https://meneergreidanus.nl" })));
  const h = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc.encode(kop + "." + lijf)));
  return kop + "." + lijf + "." + b64(h);
}
/* een melding naar een abonnement. Geeft de status van de pushdienst: 201 is gelukt, 404 en 410 betekenen
   dat het abonnement niet meer bestaat (weggooien), 0 dat het niet lukte.
   env.PUSH_PROEF (alleen in een lokale test) stuurt alles naar een nagemaakte pushdienst. */
export async function stuur(env, sub, melding, ttl){
  try {
    const sleutel = openbaar(env); if (!sleutel) return 0;
    const lijf = await versleutel(sub, JSON.stringify(melding));
    const r = await Promise.race([
      fetch(env.PUSH_PROEF ? String(env.PUSH_PROEF) : sub.e, { method: "POST", body: lijf, headers: {
        "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(ttl || 3600), urgency: "normal",
        authorization: "vapid t=" + await briefje(env, sub.e) + ", k=" + sleutel } }),
      new Promise(klaar => setTimeout(() => klaar(null), 8000))
    ]);
    return r ? r.status : 0;
  } catch (x){ return 0; }
}
