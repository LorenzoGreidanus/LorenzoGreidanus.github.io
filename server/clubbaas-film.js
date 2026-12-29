/* De trailer met de echte clubs. De docent haalt in beheer de clubs op die meedoen (clubsUit) en zet daar de film neer die ervan gemaakt is.
   Die film is besloten: hij staat nooit in de map van de site, want die is voor iedereen op te vragen. Hij woont in een eigen object van
   de klasse Clubbaas ("film", naast "liga" en "c:<account>"), in stukken van 1 MiB (een waarde mag hoogstens 2 MB zijn).

   (v819) Er zijn twee films, elk in een eigen object: "film" (de trailer van 4 januari) en "film2" (seizoen 2, vanaf 22 februari). In elk
   adres kiest nr=2 de tweede; zonder nr is het de eerste. Van de tweede bestaat geen gewone versie.

     film            { uit, soorten: { liggend | staand | bord: { id, n, t, duur, b, h } } }
     op:<soort>      een film die nog binnenkomt: { id, n, t, heb: [nummers] }. Pas als alles er is, vervangt hij de oude
     stuk:<id>:<i>   de bytes

   Kijken kan alleen via /api/clubbaas/film (filmSpeel): ingelogd en met een club. Het digibord mag
   ook zonder club, maar dan alleen met een account van school of het beheeraccount: inloggen kan met elk Microsoft-account ter wereld. */
import { bereik } from "./video.js";

/* wat er van een club in de download komt: alleen hoe hij eruitziet en waar hij speelt. Een nieuw veld in de momentopname
   (snap) komt er dus nooit vanzelf bij. Geen id, account, leerling, klas, munten, spelers, uitslagen of sponsor. */
const VELDEN = ["naam", "k1", "k2", "patroon", "logo", "vorm", "letters", "uitK1", "uitK2", "uitPat", "keeK1", "keeK2", "keePat", "stadionNaam"];
export function clubUit(s, div, schoonEmb){
  const u = { div: +div, stadion: +s.stadion || 1 };
  VELDEN.forEach(k => { if (typeof s[k] === "string" && s[k]) u[k] = s[k]; });
  if (s.px && typeof s.px === "object") u.px = JSON.parse(JSON.stringify(s.px));
  if (s.emb && s.emb.p && s.emb.e){
    const e = JSON.parse(JSON.stringify(s.emb));
    /* eerst de teksten eruit die de docent weghaalde: die zijn te vinden aan het merk van de club (i). Dat merk zelf gaat niet mee */
    if (schoonEmb) schoonEmb(e);
    u.emb = { p: e.p, e: e.e }; ["n", "a", "j"].forEach(k => { if (e[k]) u.emb[k] = e[k]; });
  }
  return u;
}
/* alle clubs van leerlingen, per divisie op naam (dus niet op de stand), met hun id. Het id blijft binnen de server */
async function alleClubs(liga, schoonEmb){
  const uit = [];
  for (const k of Object.keys(liga.lg.divs).map(Number).sort((a, b) => a - b)){
    const l = [];
    for (const id of liga.lg.divs[k].clubs){ const s = await liga.ctx.storage.get("snap:" + id); if (s && s.naam && !s.bot) l.push({ id, c: clubUit(s, k, schoonEmb) }); }
    uit.push(...l.sort((a, b) => a.c.naam.localeCompare(b.c.naam, "nl")));
  }
  return uit;
}
/* Wie de docent uitvinkt, staat bij de liga onder "traileruit". Niet op naam, want dan staat een club na een nieuwe naam stil weer aan, en niet
   met het id maar met een hash ervan: zo blijft ook iemand die stopt en opnieuw begint eruit, zonder dat zijn account blijft staan */
const merkVan = async id => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("trailer|" + id)))).slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join("");
/* zonder opdracht wordt er alleen gelezen: { clubs, uit: [de plekken in clubs die niet meedoen] }.
   { doe: "zet", naam, uit } vinkt een club uit of aan (heten er twee zo, dan samen), { doe: "alles" } vinkt alles weer aan */
export async function clubsUit(liga, o, schoonEmb){
  const st = liga.ctx.storage, l = await alleClubs(liga, schoonEmb), merken = await Promise.all(l.map(x => merkVan(x.id)));
  if (o.doe === "alles"){ await st.delete("traileruit"); return { ok: true }; }
  const weg = (await st.get("traileruit")) || [];
  if (o.doe === "zet"){
    const deze = merken.filter((m, i) => l[i].c.naam === o.naam); if (!deze.length) return { fout: "Deze club heeft intussen een andere naam of is gestopt." };
    await st.put("traileruit", weg.filter(m => deze.indexOf(m) < 0).concat(o.uit ? deze : [])); return { ok: true };
  }
  return { clubs: l.map(x => x.c), uit: merken.map((m, i) => weg.indexOf(m) < 0 ? -1 : i).filter(i => i >= 0) };
}

/* ---------- het object "film" ---------- */
export const STUK = 1048576, GROOTST = 24 * 1048576, SOORTEN = ["liggend", "staand", "bord"];
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const sleutels = f => Array.from({ length: Math.ceil(f.n / STUK) }, (_, i) => "stuk:" + f.id + ":" + i);
async function opWeg(st, soort){ const op = await st.get("op:" + soort); if (op){ await st.delete(sleutels(op)); await st.delete("op:" + soort); } }

export async function filmFetch(o, p, req, url){
  const st = o.ctx.storage, q = url.searchParams, soort = String(q.get("soort") || ""), film = (await st.get("film")) || {}, alle = film.soorten || {};
  if (p === "/film/stand"){
    /* een film die gisteren halverwege bleef steken, hoeft niet te blijven liggen */
    if (q.get("beheer")) for (const s of SOORTEN){ const op = await st.get("op:" + s); if (op && Date.now() - op.t > 6 * 36e5) await opWeg(st, s); }
    return json({ uit: !!film.uit, soorten: alle, open: await isOpen(o, +q.get("nu") || 0, q.get("nr") === "2" ? 2 : 1) });
  }
  if (p === "/film/stuk"){
    const f = alle[soort]; if (!f || f.id !== q.get("id") || (film.uit && !q.get("beheer"))) return json({ fout: "geen film" }, 404);
    const b = await st.get("stuk:" + f.id + ":" + (+q.get("i") || 0)); return b ? new Response(b) : json({ fout: "geen film" }, 404);
  }
  if (req.method !== "POST") return json({ fout: "onbekend" }, 404);
  if (p === "/film/bij"){
    const op = await st.get("op:" + soort), i = Number(q.get("i")); if (!op || op.id !== q.get("id")) return json({ fout: "deze upload is gestopt. Kies de film opnieuw." }, 409);
    const b = new Uint8Array(await req.arrayBuffer()), moet = Math.min(STUK, op.n - i * STUK);
    if (!Number.isInteger(i) || i < 0 || moet <= 0 || b.length !== moet) return json({ fout: "dit stuk van de film klopt niet" }, 400);
    if (!i && String.fromCharCode(...b.subarray(4, 8)) !== "ftyp"){ await opWeg(st, soort); return json({ fout: "dit is geen mp4" }, 400); }
    if (op.heb.indexOf(i) < 0) op.heb.push(i);
    await st.put({ ["stuk:" + op.id + ":" + i]: b, ["op:" + soort]: op });
    return json({ ok: true, heb: op.heb.length });
  }
  const w = await req.json().catch(() => ({})), s = String(w.soort || "");
  if (w.doe === "aan" || w.doe === "uit"){ film.uit = w.doe === "uit"; await st.put("film", film); return json({ ok: true, uit: film.uit }); }
  if (SOORTEN.indexOf(s) < 0) return json({ fout: "onbekende film" }, 400);
  if (w.doe === "begin"){
    const n = Number(w.n); if (!Number.isInteger(n) || n < 32) return json({ fout: "dit is geen mp4" }, 400);
    if (n > GROOTST) return json({ fout: "de film is te groot. Hij mag hoogstens 24 MB zijn." }, 413);
    await opWeg(st, s);
    const g = (x, max) => Math.min(max, Math.max(0, Math.round(+x || 0))), id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    await st.put("op:" + s, { id, n, t: Date.now(), duur: g(w.duur, 3600), b: g(w.b, 9999), h: g(w.h, 9999), heb: [] });
    return json({ ok: true, id, stuk: STUK });
  }
  if (w.doe === "klaar"){
    const op = await st.get("op:" + s); if (!op || op.id !== w.id) return json({ fout: "deze upload is gestopt. Kies de film opnieuw." }, 409);
    if (op.heb.length !== Math.ceil(op.n / STUK)) return json({ fout: "er ontbreekt nog een stuk van de film" }, 409);
    const oud = alle[s]; film.soorten = Object.assign({}, alle, { [s]: { id: op.id, n: op.n, t: Date.now(), duur: op.duur, b: op.b, h: op.h } });
    await st.put("film", film); await st.delete("op:" + s); if (oud) await st.delete(sleutels(oud));
    return json({ ok: true });
  }
  if (w.doe === "stop"){ await opWeg(st, s); return json({ ok: true }); }
  if (w.doe === "wis"){
    const oud = alle[s]; await opWeg(st, s);
    if (oud){ film.soorten = Object.assign({}, alle); delete film.soorten[s]; await st.put("film", film); await st.delete(sleutels(oud)); }
    return json({ ok: true });
  }
  return json({ fout: "onbekende opdracht" }, 400);
}
/* Is het de tijd van de trailer? Dat weet de liga (C.trailerAan met het schema uit beheer). Een ja geldt een halve minuut, een nee vragen we
   opnieuw: zo begint hij op tijd. nu: alleen lokaal, om een andere dag te testen */
async function isOpen(o, nu, nr){
  if (!nu && o.filmOpen && Date.now() - o.filmOpen < 30000) return true;
  const j = await o.liga().fetch("https://liga/liga/traileraan", { method: "POST", body: JSON.stringify({ nu, nr }) }).then(r => r.json()).catch(() => ({}));
  if (!nu) o.filmOpen = j.aan ? Date.now() : 0;
  return !!j.aan;
}

/* ---------- de kant van de Worker ---------- */
const filmNr = url => url.searchParams.get("nr") === "2" ? 2 : 1;
const haalVan = (env, nr, pad, o) => env.CLUBBAAS.get(env.CLUBBAAS.idFromName(nr === 2 ? "film2" : "film")).fetch("https://film/film/" + pad, o);
/* ontbreekt er een vorm, dan is de vorm die er het meest op lijkt beter dan geen film */
const PAST = { liggend: ["liggend", "bord", "staand"], staand: ["staand", "liggend", "bord"], bord: ["bord", "liggend", "staand"] };
const pas = (alle, s) => PAST[s].filter(x => alle[x])[0] || "";

/* de film in de browser, met Range en 206 voor Safari. Elk stuk van 1 MiB is een los vraagje aan het object: het hoeft de film dus nooit in zijn
   geheel vast te houden, en zet de docent hem uit, dan komt het volgende stuk al niet meer */
function stroom(req, env, nr, f, soort, extra){
  const h = new Headers({ "content-type": "video/mp4", "accept-ranges": "bytes", "cache-control": "private, no-store", "cross-origin-resource-policy": "same-origin", "content-disposition": "inline" });
  const r = bereik(req.headers.get("range"), f.n), van = r ? r.van : 0, tot = r ? r.tot : f.n - 1, status = r ? 206 : 200;
  if (r && r.mis){ h.set("content-range", "bytes */" + f.n); return new Response(null, { status: 416, headers: h }); }
  if (r) h.set("content-range", "bytes " + van + "-" + tot + "/" + f.n);
  h.set("content-length", String(tot - van + 1));
  if (req.method === "HEAD") return new Response(null, { status, headers: h });
  let i = Math.floor(van / STUK);
  const uit = new ReadableStream({
    async pull(c){
      const s = await haalVan(env, nr, "stuk?soort=" + soort + "&id=" + f.id + "&i=" + i + extra);
      if (s.status !== 200){ if (s.body) await s.body.cancel(); c.error(new Error("de film is weg")); return; }
      const b = new Uint8Array(await s.arrayBuffer()), nul = i * STUK; c.enqueue(b.subarray(Math.max(0, van - nul), Math.min(b.length, tot + 1 - nul)));
      if (++i * STUK > tot) c.close();
    }
  });
  return new Response(typeof FixedLengthStream === "undefined" ? uit : uit.pipeThrough(new FixedLengthStream(tot - van + 1)), { status, headers: h });
}

/* GET /api/clubbaas/film            { aan: false } of { aan: true, film: { liggend: { v, duur }, staand: { v, duur } } }; met bord=1 { bord: { v, duur } }
   GET /api/clubbaas/film/liggend.mp4 (staand, bord). hulp.id is er altijd: zonder inloggen kwam het verzoek hier niet */
export async function filmSpeel(req, env, url, hulp, p){
  if (req.method !== "GET" && req.method !== "HEAD") return json({ fout: "alleen GET" }, 405);
  const m = /^\/film\/(liggend|staand|bord)\.mp4$/.exec(p); if (!m && p !== "/film") return json({ fout: "onbekend" }, 404);
  if (!hulp.id) return json({ fout: "log in om de film te zien", uit: true }, 401);
  const bord = m ? m[1] === "bord" : url.searchParams.get("bord") === "1";
  {
    const heeft = await env.CLUBBAAS.get(env.CLUBBAAS.idFromName("c:" + hulp.id)).fetch("https://club/heeft", { method: "POST", body: "{}" }).then(r => r.json());
    if (!heeft.ja && !(bord && hulp.bordMag && await hulp.bordMag())) return m ? json({ fout: "geen club" }, 403) : json({ aan: false });
  }
  const nr = filmNr(url), nu = hulp.lokaal ? +url.searchParams.get("nu") || 0 : 0, st = await haalVan(env, nr, "stand?nr=" + nr + (nu ? "&nu=" + nu : "")).then(r => r.json()), aan = st.open && !st.uit && Object.keys(st.soorten).length > 0;
  if (!m) return json(aan ? { aan: true, film: Object.fromEntries((bord ? ["bord"] : ["liggend", "staand"]).map(s => { const f = st.soorten[pas(st.soorten, s)]; return [s, { v: f.id, duur: f.duur }]; })) } : { aan: false });
  const soort = aan ? pas(st.soorten, m[1]) : "", f = soort && st.soorten[soort], v = url.searchParams.get("v");
  /* v: is de film intussen vervangen, dan lopen er nooit twee films door elkaar */
  if (!f || (v && v !== f.id)) return json({ fout: "geen film" }, 404);
  return stroom(req, env, nr, f, soort, "");
}

/* beheer (index.js keek de beheersleutel al na). GET: de stand, of met soort= de film zelf. POST: een stuk (met id=) of een opdracht */
export async function filmBeheer(req, env, url, leesJson){
  const q = url.searchParams, soort = String(q.get("soort") || ""), nr = filmNr(url);
  if (req.method === "GET"){
    const r = await haalVan(env, nr, "stand?beheer=1&nr=" + nr).then(r => r.json()); if (!soort) return json(Object.assign(r, { school: !!env.CLUBBAAS_TENANT }));
    const f = r.soorten[soort]; return f ? stroom(req, env, nr, f, soort, "&beheer=1") : json({ fout: "geen film" }, 404);
  }
  if (req.method !== "POST") return json({ fout: "alleen GET of POST" }, 405);
  if (q.get("id")) return haalVan(env, nr, "bij?soort=" + encodeURIComponent(soort) + "&id=" + encodeURIComponent(q.get("id")) + "&i=" + encodeURIComponent(q.get("i") || ""), { method: "POST", body: await req.arrayBuffer() });
  let w; try { w = await leesJson(req); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); }
  return haalVan(env, nr, "doe", { method: "POST", body: JSON.stringify(w || {}) });
}
