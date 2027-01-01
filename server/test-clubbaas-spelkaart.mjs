/* Test voor de spelerskaart als verzamelkaart (clubbaas-spelkaart.js), zonder browser:
   node --no-warnings server/test-clubbaas-spelkaart.mjs
   De soort volgt uit de kwaliteit, op de kaart staat alleen wat het spel echt weet, en de gewone kaart blijft over als het laden mislukt. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const lees = f => readFileSync(new URL("../leermiddelen/" + f, import.meta.url), "utf8"), C = createRequire(import.meta.url)("../leermiddelen/clubbaas-data.js");
let n = 0; const klopt = (x, wat, meer) => { n++; if (!x){ console.error("FOUT: " + wat, meer === undefined ? "" : meer); process.exit(1); } };
const window = {}; new Function("window", "document", lees("clubbaas-spelkaart.js"))(window, {});
const { soort, kaart } = window.CBSPELKAART, esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"); let dicht = false;
const K = { C, esc, linie: s => C.ROLLEN[C.rolVan(s)][1], elfDicht: () => dicht }, sp = x => Object.assign({ id: "a", naam: "Test Speler", pos: "MID", rol: "CM", kw: 65 }, x);
for (const [kw, w] of [[45, "brons"], [59, "brons"], [60, "zilver"], [69, "zilver"], [70, "goud"], [79, "goud"], [80, "ster"], [99, "ster"]]) klopt(soort(sp({ kw }), K) === w, "de soort bij kwaliteit " + kw, soort(sp({ kw }), K));
klopt(soort(sp({ jeugd: true, pot: 80 }), K) === "talent" && soort(sp({ jeugd: true, pot: 65 }), K) === "zilver", "een talent, tot hij volgroeid is");
klopt(soort(sp({ legende: true, kw: 90 }), K) === "legende", "een legende");
const ej = sp({ car: { w: 1, g: 0, ej: [{ j: "2026", s: 1 }] } }); klopt(soort(ej, K) === "jaar", "het Elftal van het jaar"); dicht = true; klopt(soort(ej, K) === "zilver", "voor de onthulling verklapt de kaart niets"); dicht = false;
const tekst = h => h.replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), club = { k1: "#C8102E", k2: "#FBF6F1" };
const vol = tekst(kaart({ s: sp({ fit: 88, car: { w: 16, g: 1, a: 2, c: 1104, cn: 16, cl: [] } }), K, club, eigen: true }));
klopt(/65 CM Test Speler/.test(vol) && /duels 16/.test(vol) && /goal 1/.test(vol) && /assists 2/.test(vol) && /cijfer 6,9/.test(vol) && !/fitheid/.test(vol), "de cijfers op de kaart", vol);
const ander = tekst(kaart({ s: sp({ fit: 40, car: { w: 3, g: 2 } }), K, club })); klopt(/duels 3/.test(ander) && /goals 2/.test(ander) && !/assist|cijfer|fitheid/.test(ander), "van een ander staan er geen assists, cijfers of fitheid", ander);
klopt(!/goal|assist/.test(tekst(kaart({ s: sp({ pos: "KEE", rol: "K", car: { w: 3, g: 0, cl: [] } }), K, club, eigen: true }))), "een keeper zonder goals");
const vies = kaart({ s: sp({ naam: '<img src=x onerror="1">' }), K, club: { k1: '"><script>', k2: "rood" }, eigen: true }); klopt(!/<img|<script/.test(vies) && /#204ECF/.test(vies), "een rare naam of kleur doet niets");
klopt(!/NaN|undefined/.test(kaart({ s: sp({}), K })), "een speler zonder verleden of club");
/* ---------- de eigen waardes (C.eigen), vanaf seizoen 2 ---------- */
const GEW = { AAN: { sn: .2, sc: .27, pa: .09, dr: .2, ve: .02, ko: .22 }, MID: { sn: .13, sc: .12, pa: .22, dr: .2, ve: .29, ko: .04 }, VER: { sn: .2, sc: .02, pa: .11, dr: .03, ve: .4, ko: .24 }, KEE: { re: .46, va: .12, een: .18, ho: .12, ui: .09, sn: .03 } };
for (const l of Object.keys(GEW)){
  const uniek = new Set(), stijlen = {};
  for (let i = 0; i < 1000; i++){
    const e = C.eigen("Speler " + i, l, 70), gem = Object.keys(GEW[l]).reduce((a, k) => a + GEW[l][k] * e.f[k], 0);
    klopt(Math.abs(gem - 1) < 0.0002, l + ": gemiddeld is een speler precies zo goed als zijn kwaliteit", gem); klopt(e.w.length === 6 && e.w.every(x => x[1] && x[2] >= 15 && x[2] <= 99), l + ": zes waardes", e.w);
    klopt(Math.max(...Object.keys(GEW[l]).filter(k => GEW[l][k] > .05).map(k => e.f[k])) < 1.25 && e.f[e.top] > 1.02 && Object.keys(e.f).every(k => k === e.top || e.f[k] < e.f[e.top]), l + ": het sterkste punt is sterk", e.f); uniek.add(e.w.map(x => x[2]).join()); stijlen[e.stijl] = (stijlen[e.stijl] || 0) + 1;
  }
  klopt(uniek.size > 940, l + ": spelers zijn verschillend", uniek.size); klopt(Object.values(stijlen).every(x => x > 120), l + ": elke stijl komt voor", stijlen);
}
klopt(JSON.stringify(C.eigen("Joe Willock", "MID", 77)) === JSON.stringify(C.eigen("Joe Willock", "MID", 77)) && C.eigen("Joe Willock", "MID", 77).stijl === C.eigen("Joe Willock", "MID", 50).stijl, "een speler blijft dezelfde als hij groeit");
klopt(C.eigen("Joe Willock", "MID", 77).w.every((x, i) => x[2] >= C.eigen("Joe Willock", "MID", 76).w[i][2]), "wie beter wordt, wordt nergens slechter");
{ /* de motor: versie 10 (seizoen 1) kijkt er niet naar, versie 11 wel */
  const M = createRequire(import.meta.url)("../leermiddelen/clubbaas-motor.js"), elf = w => C.plekken("4-3-3").map((p, i) => ({ naam: w + i, pos: p.pos, kw: 70, fit: 90, pf: 1 }));
  const speel = (v, extra) => { const V = M.wedstrijd(Object.assign({ C, v, zaad: 4711, formatie: ["4-3-3", "4-3-3"], tk: [{}, {}].map(x => C.tactiek(x)), elf: [elf("a"), elf("b")], bank: [[], []], clubs: ["a", "b"], ploeg: [{}, {}] }, extra)); return JSON.stringify([V.MO.score, V.MO.xg, V.momenten]); };
  klopt(speel(10) === speel(10, { geenEigen: true }), "seizoen 1 speelt zonder eigen waardes"); klopt(speel(11) !== speel(11, { geenEigen: true }), "in seizoen 2 tellen de waardes mee"); klopt(speel(11) === speel(11), "twee keer dezelfde wedstrijd");
  klopt(/if \(mv >= 11\) kant\.forEach\(\(z, k\) => z\.elf\.forEach/.test(readFileSync(new URL("./clubbaas.js", import.meta.url), "utf8")), "de eigen linie gaat alleen in seizoen 2 mee"); }
{ const was = C.updateAan; C.updateAan = id => id !== "2.3"; const voor = tekst(kaart({ s: sp({ car: { w: 16, g: 1, a: 2, c: 1104, cn: 16, cl: [] } }), K, club, eigen: true })); C.updateAan = () => true; const na = tekst(kaart({ s: sp({}), K, club, eigen: true })); C.updateAan = was;
  klopt(/duels 16/.test(voor) && !/SNE/.test(voor), "voor seizoen 2 staan de waardes er niet op", voor); klopt(/SNE \d/.test(na) && /KOP \d/.test(na) && !/duels/.test(na), "vanaf seizoen 2 staan de zes waardes erop", na); }
const later = lees("clubbaas-later.js"), hoofd = lees("clubbaas.js"), sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
klopt(/updateAan\('2\.2'\) && Date\.now\(\) - spkMis/.test(later) && /el\.onload = el\.onerror = af/.test(later) && /setTimeout\(af, 4000\)/.test(later), "de gewone kaart blijft over als het laden mislukt");
klopt(hoofd.includes("LATER_V") && !/spelkaart/.test(sw), "de kaart laadt pas als hij nodig is"); klopt(!/\u2014/.test(lees("clubbaas-spelkaart.js")), "lange streepjes");
console.log("De spelerskaarten kloppen (" + n + " controles).");
