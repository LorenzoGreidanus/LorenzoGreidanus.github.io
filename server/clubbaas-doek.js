/* CLUBBAAS, (2.3) HET SPANDOEK EN DE SJAAL: wat een club mag bewaren, wat anderen zien, en wat de docent weghaalt.
   Zonder opslag en zonder netwerk, dus los te testen: node server/test-clubbaas-terrein.mjs

     const D = maakDoek(CLUBBAAS, doekVies);
     D.vol(tm)           het hele ontwerp: { doek: { tekst, k1, k2, kl, patroon, letter, emb }, sjaal: { k1, k2, kl, patroon, tekst, emb } }.
                         weg: 1 bij een deel: de docent haalde het weg, het hangt dus nergens. Werkt ook met een momentopname uit de liga
     D.zet(tm, o)        o: { doek, sjaal }, allebei mag ontbreken. Geeft { fout, status } of { ok }. Alleen wat erin staat, verandert
     D.haalWeg(tm, d)    de docent haalt een deel weg. Het komt niet vanzelf terug: pas als de club zelf een nieuw ontwerp bewaart
     D.zetTerug(tm, d)   de docent bedenkt zich

   Bewaard wordt alleen wat anders is dan de standaard: tm.doek = { d: {...}, s: {...}, weg: { d: oud, s: oud } }. Een club begint dus vanzelf met
   'Hup' en zijn naam in de clubkleuren, en dat gaat mee als de naam of de kleuren veranderen. tm.doekWeg: teksten die niet meer mogen.
   Het ontwerp staat nooit in een bewaarde wedstrijd. De liga zoekt het op als iemand kijkt, dus weg is meteen overal weg.
   tm.sjaalWeg: net zo, de sjaals die niet terug mogen. */
export const DOEKMAX = 24;
export const DOEKKEUS = { doek: { patroon: ["stralen", "effen", "banen", "helft", "schuin", "blokken", "golven", "rand"], letter: ["strak", "schuin", "verf"], emb: ["links", "twee", "geen"] },
  sjaal: { patroon: ["blokken", "effen", "banen", "strepen", "helft", "ruiten"], tekst: ["naam", "doek", "geen"], emb: ["ja", "nee"] } };
const VAK = { doek: "d", sjaal: "s" }, INKT = "#14224C", ROOM = "#FBF6F1";
const mis = (fout, status) => ({ fout, status: status || 400 });
const lum = k => [1, 3, 5].reduce((s, i, j) => { let c = parseInt(k.slice(i, i + 2), 16) / 255; c = c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); return s + c * [0.2126, 0.7152, 0.0722][j]; }, 0);
const contrast = (a, b) => { a = lum(a); b = lum(b); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
const beste = k => contrast(k, INKT) > contrast(k, ROOM) ? INKT : ROOM;
const kleur = (k, d) => typeof k === "string" && /^#[0-9a-f]{6}$/i.test(k) ? k.toUpperCase() : d;

export function maakDoek(C, doekVies){
  const schoon = t => C.EMBLEEM.schoon(typeof t === "string" ? t : "", DOEKMAX).trim();
  const kaal = t => String(t).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  /* wat de docent weghaalde, komt ook niet terug met een letter, een cijfer of een woord erbij. Was het alleen de clubnaam, dan mag die in een andere zin wel */
  const kern = t => kaal(t).replace(/(.)\1+/g, "$1").replace(/(?<=\D)\d+$|^\d+(?=\D)/g, "");
  function bijna(a, b){
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 8) return a === b;
    let i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    return i + j >= Math.max(a.length, b.length) - 1;
  }
  const alsWeg = (t, x, naam) => { const a = kern(t), b = kern(x); return kaal(t) === kaal(x) || (!!b && (bijna(a, b) || (b.length >= 5 && a.includes(b) && !kern(naam || "").includes(b)))); };
  /* rauw: zoals de leerling het stuurde, met de tekens die er daarna uit gaan (k@nker) */
  function tekstFout(t, weg, naam, rauw){
    if (rauw && rauw !== t && doekVies(rauw, C.clubVies, naam)) t = rauw;
    if (!t) return "";
    if (doekVies(t, C.clubVies, naam)) return "deze tekst kan niet op de tribune. Iedereen in de klas ziet je doek, dus houd het leuk voor allemaal";
    if ((t.match(/\d/g) || []).length > 5) return "zet geen telefoonnummer of code op je doek. Een jaartal of rugnummer mag wel";
    if ((weg || []).some(x => alsWeg(t, x, naam))) return "je docent heeft deze tekst weggehaald. Kies een heel andere tekst";
    return "";
  }
  /* de standaard bij deze club. b: wat er al gekozen is, want de kleur van de letters volgt de kleur van het doek */
  function standaard(tm, deel, b){
    const k1 = kleur(tm.k1, "#F26749"), k2 = kleur(tm.k2, ROOM), n = schoon(tm.naam), kl = beste((b && b.k1) || k1);
    if (deel === "sjaal") return { k1, k2, kl, patroon: "blokken", tekst: "naam", emb: "ja" };
    return { tekst: n.length > DOEKMAX - 4 ? n : ("Hup " + n).trim(), k1, k2, kl, patroon: "stralen", letter: "strak", emb: "links" };
  }
  function deelVol(tm, deel){
    const b = tm.doek || {}, eigen = b[VAK[deel]] || {}, weg = !!(b.weg && b.weg[VAK[deel]]), x = Object.assign(standaard(tm, deel, weg ? null : eigen), weg ? {} : eigen);
    /* het filter kan strenger zijn geworden, en een clubnaam mag soms wel als naam maar niet op een doek */
    if (deel === "doek" && tekstFout(x.tekst, tm.doekWeg, tm.naam)) x.tekst = "";
    if (weg) x.weg = 1;
    return x;
  }
  const vol = tm => ({ doek: deelVol(tm, "doek"), sjaal: deelVol(tm, "sjaal") });
  function zet(tm, o){
    o = o || {}; const nieuw = {};
    for (const deel of ["doek", "sjaal"]){
      const x = o[deel]; if (x === undefined) continue;
      if (!x || typeof x !== "object" || Array.isArray(x)) return mis("dit ontwerp klopt niet");
      const u = {};
      for (const k of ["k1", "k2", "kl"]) if (x[k] !== undefined){ u[k] = kleur(x[k], ""); if (!u[k]) return mis("deze kleur klopt niet"); }
      for (const [k, l] of Object.entries(DOEKKEUS[deel])) if (x[k] !== undefined){ if (l.indexOf(x[k]) < 0) return mis("dit ontwerp klopt niet"); u[k] = x[k]; }
      if (deel === "doek" && x.tekst !== undefined){ if (typeof x.tekst !== "string" || x.tekst.length > 200) return mis("deze tekst klopt niet"); u.tekst = schoon(x.tekst); const f = tekstFout(u.tekst, tm.doekWeg, tm.naam, x.tekst); if (f) return mis(f); }
      const s = standaard(tm, deel, u); Object.keys(u).forEach(k => { if (u[k] === s[k]) delete u[k]; });
      if (deel === "sjaal" && (tm.sjaalWeg || []).includes(JSON.stringify(u))) return mis("je docent heeft deze sjaal weggehaald. Kies een ander patroon of andere kleuren");
      nieuw[deel] = u;
    }
    if (!Object.keys(nieuw).length) return mis("er is niets om te bewaren");
    const b = tm.doek || {};
    for (const deel in nieuw){ const v = VAK[deel]; if (Object.keys(nieuw[deel]).length) b[v] = nieuw[deel]; else delete b[v]; if (b.weg) delete b.weg[v]; }
    bewaar(tm, b); return { ok: true };
  }
  function bewaar(tm, b){ if (b.weg && !Object.keys(b.weg).length) delete b.weg; if (Object.keys(b).length) tm.doek = b; else delete tm.doek; }
  function haalWeg(tm, deel){
    const v = Object.hasOwn(VAK, deel) && VAK[deel], b = tm.doek || {}; if (!v || (b.weg && b.weg[v])) return false;
    if (deel === "doek"){ const t = deelVol(tm, "doek").tekst; if (t) tm.doekWeg = (tm.doekWeg || []).filter(x => kaal(x) !== kaal(t)).concat(t).slice(-20); }
    else tm.sjaalWeg = (tm.sjaalWeg || []).filter(x => x !== JSON.stringify(b.s || {})).concat(JSON.stringify(b.s || {})).slice(-20);
    (b.weg = b.weg || {})[v] = b[v] || {}; delete b[v]; bewaar(tm, b); return true;
  }
  function zetTerug(tm, deel){
    const v = Object.hasOwn(VAK, deel) && VAK[deel], b = tm.doek || {}; if (!v || !b.weg || !b.weg[v]) return false;
    if (Object.keys(b.weg[v]).length) b[v] = b.weg[v]; delete b.weg[v];
    if (deel === "doek"){ const t = kaal((b.d || {}).tekst === undefined ? standaard(tm, "doek").tekst : b.d.tekst); tm.doekWeg = (tm.doekWeg || []).filter(x => kaal(x) !== t); if (!tm.doekWeg.length) delete tm.doekWeg; }
    else { tm.sjaalWeg = (tm.sjaalWeg || []).filter(x => x !== JSON.stringify(b.s || {})); if (!tm.sjaalWeg.length) delete tm.sjaalWeg; }
    bewaar(tm, b); return true;
  }
  return { vol, zet, haalWeg, zetTerug, tekstFout };
}
