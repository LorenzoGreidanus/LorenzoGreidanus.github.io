/* Test voor update 2.2 van Clubbaas (uitleg bij de uitslag, nog 20 keer, fitheid vooruit en de eregalerij), zonder server:

     node server/test-clubbaas-uitleg.mjs

   Speelt echte wedstrijden met speelMotor en telt de eregalerij na met een eigen telling. Code 1 als er iets niet klopt. */
import { register, createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), E = await import("./clubbaas-erelijst.js"), C = globalThis.CLUBBAAS, R = C.REGELS;
const pad = n => new URL("../leermiddelen/" + n, import.meta.url), bron = n => readFileSync(pad(n), "utf8");
createRequire(import.meta.url)("../leermiddelen/clubbaas-uitleg.js");
const U = globalThis.CBUITLEG, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };

/* ---------- clubs en wedstrijden ---------- */
const ROL = { KEE: "K", VER: "CV", MID: "CM", AAN: "SP" };
function club(naam, o){
  o = o || {}; const f = o.f || "4-3-3", pl = C.plekken(f), sp = (i, rol, pos) => ({ id: naam + i, naam: naam + " Speler" + i, rol, pos, kw: (o.kw || 70) + i % 3, fitW: o.fit || 90 });
  const elf = pl.map((p, i) => sp(i, p.rol, p.pos)), t = o.tr || 2;
  (o.scheef || []).forEach(i => { elf[i].rol = pl[i].pos === "VER" ? "SP" : "CV"; elf[i].pos = C.ROLLEN[elf[i].rol][1]; });
  return { id: naam, naam, formatie: f, stadion: o.stadion || 1, tr: Object.assign({ snelheid: t, schieten: t, passen: t, verdedigen: t, keepen: t }, o.trs), tactiek: Object.assign({ stijl: "gebalanceerd", druk: "midden", via: "midden" }, o.tk), elf, bank: ["KEE", "VER", "MID", "MID", "AAN"].map((q, i) => sp(11 + i, ROL[q], q)) };
}
const kop = c => ({ naam: c.naam, stadion: c.stadion });
function duel(a, b, zaad, o, extra){ const A = club("Rood", a), B = club("Blauw", b), sim = M.speelMotor(A, B, zaad, R.thuisVoordeel(A.stadion), o); return Object.assign({ thuis: kop(A), uit: kop(B), sim: JSON.parse(JSON.stringify(sim)) }, extra); }
const soort = (w, k, s) => U.oorzaken(w, k, true).filter(x => x.soort === s)[0];

/* ---------- 1. waarom deze uitslag ---------- */
const gelijk = duel({}, {}, 11);
{ const l = U.oorzaken(gelijk, 0, true).map(x => x.soort).filter(x => x !== "rood"); klopt(l.join() === "thuis", "gelijke ploegen: alleen thuisvoordeel verwacht, kreeg " + l); }
{ const w = duel({ kw: 78 }, { kw: 70 }, 12), a = soort(w, 0, "kwaliteit"), b = soort(w, 1, "kwaliteit"); klopt(a && a.d > 0 && b && Math.abs(a.d + b.d) < 0.011 && /78,9 tegen 70,9/.test(a.tekst), "kwaliteit klopt niet: " + JSON.stringify([a, b])); klopt(!soort(w, 0, "training") && !soort(w, 0, "plek") && !soort(w, 0, "vorm"), "kwaliteit telt ook bij iets anders mee"); }
{ const w = duel({ fit: 58 }, { fit: 91 }, 13), a = soort(w, 0, "fit"); klopt(a && a.d < -0.5 && /58 tegen 91/.test(a.tekst) && /rusten/.test(a.doe), "fitheid klopt niet"); klopt(U.oorzaken(w, 0, true)[0].soort === "fit", "fitheid staat niet bovenaan"); }
{ const w = duel({ tr: 6 }, { tr: 1 }, 14, { vorm: ["www", "vvv"] }), a = soort(w, 0, "training"), v = soort(w, 0, "vorm"); klopt(a && /20% sterker/.test(a.tekst), "training klopt niet: " + (a && a.tekst)); klopt(v && /6% sterker/.test(v.tekst), "vorm klopt niet: " + (v && v.tekst)); klopt(!soort(w, 0, "plek"), "training wordt gezien als verkeerde plek"); }
/* (2.3) motorversie 11 rekent snelheid en schieten apart: de uitleg telt ze mee, en noemt in seizoen 1 en 2 dezelfde kant */
{ const upd = C.updateAan; C.updateAan = () => true; M.testSeizoen(2);
  try { const zes = { snelheid: 6 }, wed = (a, b) => { const x = duel({ trs: a }, { trs: b }, 16); return [x.sim.motor.v, soort(x, 0, "training"), soort(x, 1, "training")]; };
    for (const [naam, a] of [["snelheid", zes], ["schieten", { schieten: 6 }]]){ const [v, k, o] = wed(a, {}); klopt(v >= 11 && k && k.d > 0.2 && k.d < 0.6 && /sterker/.test(k.tekst) && o && o.d < 0 && /zwakker/.test(o.tekst), "uitleg bij de training " + naam + " in versie 11 klopt niet: " + JSON.stringify([v, k, o])); }
    { const [, k] = wed({ snelheid: 8, schieten: 8, passen: 3, verdedigen: 3, keepen: 3 }, { snelheid: 3, schieten: 3, passen: 5, verdedigen: 5, keepen: 5 }); klopt(!k || k.d > 0, "uitleg noemt een ploeg zwakker door training, terwijl snelheid en schieten meer opleveren: " + JSON.stringify(k)); }
    { const [, k] = wed({ snelheid: 4, schieten: 4 }, { snelheid: 4, schieten: 4 }); klopt(!k, "uitleg noemt training bij gelijke training: " + JSON.stringify(k)); }
  } finally { C.updateAan = upd; M.testSeizoen(1); } }
{ const w = duel({ tr: 5 }, { tr: 5, scheef: [2, 6, 9] }, 15), a = soort(w, 0, "plek"), b = soort(w, 1, "plek"); klopt(a && a.d > 0 && /<b>3 spelers/.test(a.tekst) && b && b.d < 0 && /Beste elf/.test(b.doe), "verkeerde plek klopt niet: " + JSON.stringify([a, b])); klopt(!soort(w, 0, "training"), "verkeerde plek telt ook als training"); }
{ const w = duel({ tk: { via: "vleugels" } }, { tk: { linie: "hoog", breedte: "smal" } }, 16), a = soort(w, 0, "plan"); klopt(a && a.d > 0 && /linie|vleugels/.test(a.tekst), "plan tegen plan klopt niet"); w.sim.motor.v = 7; klopt(!soort(w, 0, "plan"), "plan telt bij een motor die de regels nog niet kende"); }
{ const w = duel({}, {}, 17); w.sim.momenten = w.sim.momenten.filter(x => x.s !== "rood").concat([{ s: "rood", k: 1, m: 30, naam: "X" }]); const a = soort(w, 0, "rood"), b = soort(w, 1, "rood"); klopt(a && a.d > 0.7 && a.d < 1.2 && b.d < 0 && /minuut 30/.test(a.tekst) && !/X/.test(a.tekst), "rood klopt niet: " + JSON.stringify(a)); }
{ const w = duel({ stadion: 5 }, {}, 18), v = duel({ stadion: 5 }, {}, 18, null, { vriend: true }); klopt(/8% sterker/.test(soort(w, 0, "thuis").tekst) && soort(w, 1, "thuis").d < 0, "thuisvoordeel klopt niet"); klopt(!soort(v, 0, "thuis"), "vriendentoernooi heeft geen thuisvoordeel"); }
{ const w = duel({ kw: 60, fit: 50, tr: 1, scheef: [3, 5, 8] }, { kw: 80, tr: 6 }, 19, { vorm: ["vvv", "www"] }), h = U.waarom(w, { eigen: 0 });
  klopt((h.match(/<li /g) || []).length === 3, "meer of minder dan drie oorzaken"); klopt(/Dit hield jullie tegen/.test(h) && !/Dit hielp mee/.test(h), "de woorden kloppen niet"); klopt(!/[\u2013\u2014]/.test(h + U.waarom(w, { eigen: -1 })), "een gedachtestreepje in de tekst");
  const l = U.oorzaken(w, 0, true); klopt(l.every((x, i) => !i || Math.abs(l[i - 1].d) >= Math.abs(x.d)), "niet op grootte gesorteerd");
  klopt(!/Jullie|jullie/.test(U.waarom(w, { eigen: -1 })), "een toeschouwer wordt aangesproken als speler"); }
{ const w = duel({}, {}, 20); w.sim.score = [0, 1]; w.sim.xg = [2.4, 0.6]; klopt(/niet mee/.test(U.kansRegel(w, 0, true)[1]) && /geluk/.test(U.kansRegel(w, 1, true)[1]), "de regel over geluk ontbreekt"); w.sim.score = [2, 0]; klopt(!U.kansRegel(w, 0, true)[1], "geluk genoemd terwijl de uitslag bij de kansen past"); }
/* (v809) het getal van de genoemde club staat voorop, de kansen komen eerst en na een zege eerst wat meehielp */
{ const w = duel({}, {}, 20); w.sim.xg = [1.0, 2.9]; w.sim.score = [0, 1]; const uitK = U.kansRegel(w, 0, true)[0]; klopt(uitK.indexOf("2,9 tegen 1,0") > 0 && U.kansRegel(w, 1, true)[0].indexOf("Jullie kregen de beste kansen: 2,9 tegen 1,0") === 0, "het getal van de genoemde club staat niet voorop: " + uitK);
  w.sim.xg = [1.2, 1.4]; klopt(/1,4 verwachte goals voor jullie en 1,2 voor/.test(U.kansRegel(w, 1, true)[0]), "bij gelijke kansen staat niet wie wat had"); }
{ const l = [{ d: -0.9 }, { d: -0.5 }, { d: 0.4 }, { d: 0.2 }], r = (x, a) => U.kiesDrie(x, a).map(q => q.d).join(); klopt(r(l, 1) === "0.4,-0.9,-0.5" && r(l, -1) === "-0.9,-0.5,0.4" && r(l, 0) === "-0.9,-0.5,0.4", "de volgorde van de oorzaken"); klopt(r([{ d: -3 }, { d: -2 }, { d: -1 }, { d: 0.3 }], 1) === "0.3,-3,-2" && r([], 1) === "" && r([{ d: -1 }], 1) === "-1", "na een zege ontbreekt wat meehielp"); }
{ const w = duel({ kw: 60, fit: 50 }, { kw: 80 }, 19); w.sim.score = [1, 0]; const h = U.waarom(w, { eigen: 0 }); klopt(h.indexOf("cu-kans") < h.indexOf("cu-oorzaken") && !/Dit hield jullie tegen/.test(h) && /Dit maakte het lastiger/.test(h), "na een zege staat er dat iets jullie tegenhield"); }
/* de twintig keer geven een antwoord */
{ const z = (u, w, g, v, ik) => U.antwoord(u, { w, g, v }, ik !== false, "FC A", "FC B").replace(/<[^>]*>/g, "");
  klopt(z("w", 6, 4, 10) === "Je won 6 van de 20 keer. Je had dus ook wat geluk. Verder: 4 keer gelijk en 10 keer verloren.", z("w", 6, 4, 10)); klopt(/geen enkele van de 20 keer\. Je had dus veel geluk/.test(z("w", 0, 5, 15)) && /niet alleen geluk: jullie waren/.test(z("w", 14, 3, 3)) && /anders kunnen lopen/.test(z("w", 9, 5, 6)), "het antwoord na een zege");
  klopt(/Je verloor 5 .*ook wat pech/.test(z("v", 10, 5, 5)) && /niet alleen pech: FC B was/.test(z("v", 2, 2, 16)), "het antwoord na een nederlaag"); klopt(/Meestal won FC B\. FC B was dus sterker dan deze uitslag laat zien\./.test(z("g", 3, 5, 12)) && /Over 20 keer waren de ploegen ongeveer even sterk/.test(z("g", 8, 5, 7)) && /geen enkele keer opnieuw/.test(z("g", 20, 0, 0)), "het antwoord na een gelijkspel");
  klopt(/Je won vaker dan FC B\. Jullie waren/.test(z("g", 8, 10, 2)) && /FC B won vaker dan jij\. FC B was/.test(z("g", 3, 7, 10)) && /FC B won vaker dan FC A\./.test(z("g", 2, 9, 9, false)) && /FC A won vaker dan FC B\. FC A was/.test(z("g", 9, 9, 2, false)), "vaker gewonnen, maar niet meestal: " + z("g", 3, 7, 10));
  /* alle tellingen: 'meestal' alleen boven de helft, en na een gelijkspel nooit een oordeel over geluk, want dat staat al bij de kansen */
  let mis = ""; for (let w = 0; w <= 20; w++) for (let v = 0; v + w <= 20; v++) [true, false].forEach(ik => { const t = z("g", w, 20 - w - v, v, ik); if (/Meestal/.test(t) !== (Math.max(w, v) > 10 && Math.abs(w - v) >= 6) || /geluk|pech|past daarbij/.test(t)) mis = t; }); klopt(!mis, "het antwoord na een gelijkspel spreekt de cijfers of de kansen tegen: " + mis);
  klopt(/^FC A won 13 van/.test(z("w", 13, 3, 4, false)) && !/\b(je|jullie)\b/i.test(["w", "v", "g"].map(u => [z(u, 13, 3, 4, false), z(u, 3, 4, 13, false), z(u, 9, 4, 7, false)].join()).join()), "een toeschouwer wordt aangesproken als speler"); }
{ const w = duel({}, {}, 21); w.thuis.naam = "<img src=x>"; klopt(U.waarom(w, { eigen: 1 }).indexOf("<img") < 0, "een clubnaam gaat onveilig de pagina op"); }
{ const oud = { thuis: { naam: "A" }, uit: { naam: "B" }, sim: M.speelWedstrijd(club("A"), club("B"), 5, 0.04) }; klopt(U.waarom(oud, { eigen: 0 }) === "", "een oude wedstrijd hoort de oude uitleg te krijgen"); klopt(U.waarom({ sim: { score: [1, 0] } }, {}) === "", "een kale wedstrijd geeft geen lege uitleg"); }
/* de schakelaar: alleen met update 2.2 */
{ const src = bron("clubbaas.js"), i = src.indexOf("function waarom(w){"), stuk = src.slice(i, i + 700); klopt(/C\.updateAan\('2\.2'\) && window\.CBUITLEG/.test(stuk), "waarom() let niet op de datum van update 2.2"); C.zetUpdates({ "2.2": { uit: 1 } }); klopt(!C.updateAan("2.2"), "de update kan niet uit"); C.zetUpdates({}); }

/* ---------- 2. nog twintig keer: het echte werkerbestand ---------- */
{ const post = [], zelf = { postMessage: x => post.push(x) }; zelf.self = zelf; const ctx = vm.createContext(Object.assign(zelf, { console, importScripts: (...l) => l.forEach(x => vm.runInContext(bron(x), ctx)) }));
  vm.runInContext(bron("clubbaas-nogeens.js"), ctx);
  const doe = (w, z) => { post.length = 0; zelf.onmessage({ data: JSON.parse(JSON.stringify({ nr: 1, inv: U.invoer(w, z) })) }); return post[0]; };
  const lijst = [gelijk, duel({ tk: { druk: "hoog", tempo: "snel" }, stadion: 4, kw: 74 }, { f: "4-4-2", fit: 60 }, 31, { vorm: ["wwg", "vvv"] }), duel({}, {}, 32, { verlenging: true })];
  lijst.forEach((w, i) => { const r = doe(w, w.sim.motor.zaad); klopt(r.s && r.s.join() === w.sim.score.join(), "nagespeeld met het echte zaad geeft een andere uitslag (" + i + "): " + JSON.stringify(r) + " tegen " + w.sim.score); });
  const z = U.zadenVan(gelijk.sim.motor.zaad); klopt(z.length === 20 && new Set(z).size === 20 && z.indexOf(gelijk.sim.motor.zaad) < 0 && z.join() === U.zadenVan(gelijk.sim.motor.zaad).join(), "de twintig zaden kloppen niet");
  const anders = z.slice(0, 5).map(x => doe(gelijk, x).s.join()); klopt(new Set(anders).size > 1, "andere zaden geven steeds dezelfde uitslag");
  const w9 = JSON.parse(JSON.stringify(gelijk)); w9.sim.motor.v = 99; klopt(doe(w9, 1).fout, "een onbekende motorversie wordt toch gespeeld");
  w9.sim.motor.v = 11; klopt(!doe(w9, 1).fout, "motorversie 11 (seizoen 2) wordt geweigerd"); }

/* ---------- 3. fitheid vooruit ---------- */
{ const nu = Date.UTC(2027, 0, 26, 8), wed = [Date.UTC(2027, 0, 26, 11), Date.UTC(2027, 0, 28, 11), Date.UTC(2027, 0, 30, 11)], c = club("F"), tk = { druk: "hoog", tempo: "snel", linie: "hoog", dekking: "man" };
  const sp = c.elf.concat(c.bank).map((s, i) => Object.assign(s, { fit: i < 11 ? 100 - i * 4 : 100 })), ids = c.elf.map(s => s.id);
  klopt(U.moeKost(tk) === M.speelMotor(club("F", { tk }), club("G"), 5, 0).moeKost[0], "een wedstrijd kost hier iets anders dan op de server");
  const f = U.fitVooruit(sp, ids, tk, wed, { nu });
  /* met de hand, zoals de server het bijhoudt */
  const na = {}; sp.forEach(s => { na[s.id] = { fit: s.fit, fitT: nu }; });
  const hand = wed.map(t => { const g = ids.map(id => C.fitNu(na[id], t)); ids.forEach((id, i) => { na[id] = { fit: Math.max(0, g[i] - U.moeKost(tk)), fitT: t }; }); return Math.round(g.reduce((a, b) => a + b, 0) / 11); });
  klopt(f.map(x => x.gem).join() === hand.join(), "fitheid vooruit: " + f.map(x => x.gem) + " in plaats van " + hand); klopt(f[2].gem < f[0].gem && f[2].moe > 0, "hoge druk maakt niemand moe");
  klopt(U.fitVooruit(sp, ids, tk, wed, { nu, medisch: 4 })[1].gem > f[1].gem, "de medische staf telt niet mee");
  const kopie = JSON.stringify([sp, ids]), r = U.restVoorstel(sp, ids, tk, wed, { nu, formatie: "4-3-3" });
  klopt(r.wissels.length >= 1 && r.wissels[0].i === 10, "de moeste speler krijgt geen rust"); klopt(JSON.stringify([sp, ids]) === kopie, "het voorstel verandert de selectie");
  klopt(r.wissels.every(x => C.pasBij(C.rolVan(x.in), C.plekken("4-3-3")[x.i].rol, C.plekken("4-3-3")[x.i].pos) === 1 && x.fitIn >= x.fitUit + 10) && new Set(r.elf).size === 11, "een wissel past niet: " + JSON.stringify(r.wissels.map(x => [x.i, x.in.id])));
  c.bank.forEach(s => { s.geschorst = 1; }); klopt(!U.restVoorstel(sp, ids, tk, wed, { nu, formatie: "4-3-3" }).wissels.length, "een geschorste speler valt in");
  klopt(/data-curust/.test(U.fitStrook(f, r)) && !/data-curust/.test(U.fitStrook(f, { wissels: [] })) && U.fitStrook([]) === "", "het strookje klopt niet");
  /* (2.3) vanaf seizoen 2 telt elke tactiek voor de minuten dat hij gespeeld is, op de server en in fitheid vooruit */
  const gas = C.PLANNEN.filter(p => p[0] === "volgas")[0][3], rust = { als: "altijd", tk: gas }, om = club("F"); om.wedplan = { rust: { als: "altijd", plan: "volgas" }, wissels: [] };
  const kost = s => { M.testSeizoen(s); try { return M.speelMotor(JSON.parse(JSON.stringify(om)), club("G"), 5, 0).moeKost[0]; } finally { M.testSeizoen(1); } };
  const heel = U.moeKost(gas), start = U.moeKost({}), half = U.moeKost({}, false, [{ m: 46, tk: gas }]);
  klopt(kost(1) === start, "in seizoen 1 telt de tactiek van na de rust al mee: " + kost(1)); klopt(kost(2) === half && Math.abs(half - (start + heel) / 2) <= 1, "moeheid per minuut klopt niet: " + kost(2) + " in plaats van " + half);
  const v1 = U.fitVooruit(sp, ids, {}, wed, { nu, rust }), v2 = U.fitVooruit(sp, ids, {}, wed, { nu, rust, perMinuut: true }), v3 = U.fitVooruit(sp, ids, {}, wed, { nu, rust: { als: "achter", tk: gas }, perMinuut: true });
  klopt(v1[1].gem > v2[1].gem && v3[1].gem === v1[1].gem && v3[0].extra === half - start && !v2[0].extra, "fitheid vooruit rekent omschakelen niet goed mee");
  klopt(/extra kosten/.test(U.fitStrook(v3, null)) && !/extra kosten/.test(U.fitStrook(v1, null)), "de regel over omschakelen klopt niet");
  klopt(U.fitVooruit(sp, ids, { planB: "aanvallen" }, wed, { nu, perMinuut: true })[0].extra > 0, "plan B telt niet als mogelijke extra moeheid"); }
/* de regels die pas vanaf motorversie 11 tellen */
{ const t = Object.fromEntries(C.PLANNEN.map(p => [p[0], C.tactiek(p[3])])), som = (a, b) => C.tegenFactor(t[a], t[b], 11) / C.tegenFactor(t[b], t[a], 11);
  klopt(som("volgas", "bezit") > 1 && som("bezit", "counter") > 1 && som("bezit", "bus") > 1 && som("counter", "volgas") > 1 && som("bus", "volgas") > 1, "de plannen zijn niet meer sterk en zwak zoals de tekst zegt");
  klopt(C.tegenRegels(C.tactiek({ tempo: "rustig" }), C.tactiek({ druk: "hoog" }), 10).length === 1 && !C.tegenRegels(C.tactiek({ tempo: "rustig" }), C.tactiek({ druk: "hoog" }), 11).length, "rustig tegen hoge druk hoort alleen bij de oude motor");
  klopt(!C.tegenRegels(t.volgas, t.balans, 10).length && C.tegenRegels(t.volgas, t.balans, 11).map(x => x.f).join() === "1.08,1.05" && som("volgas", "balans") > 1, "hoge druk tegen het midden en aanvallend tegen een gewone linie horen pas bij versie 11");
  C.PLANNEN.forEach(p => klopt(p[4] && /[Zz]wak tegen/.test(p[4]) && C.planTekst(p, 10) === p[2], "plan " + p[0] + " zegt vanaf versie 11 niet waar het zwak tegen is"));
  klopt(C.keuzeTekst(C.TACTIEK.tempo.keuzes[0], 10).includes("hoog druk") && !C.keuzeTekst(C.TACTIEK.tempo.keuzes[0], 11).includes("hoog druk"), "de uitleg bij rustig past niet bij de versie"); }
/* (v815) lange ballen zijn vanaf versie 11 zwak tegen een diepe linie, en rustig rondspelen helpt daar dan niet bij */
{ const lang = C.tactiek({ via: "lang" }), langR = C.tactiek({ via: "lang", tempo: "rustig" }), diep = C.tactiek({ linie: "diep" });
  klopt(C.tegenFactor(lang, diep, 11) < 1 && C.tegenFactor(langR, diep, 11) === C.tegenFactor(lang, diep, 11) && C.tegenFactor(lang, diep, 10) === 1, "lange ballen tegen een diepe linie klopt niet met de motor");
  const tk = (g, w) => C.keuzeTekst(C.TACTIEK[g].keuzes.find(q => q[0] === w), 11); klopt(/diepe linie/.test(tk("via", "lang")) && /diepe linie/.test(tk("stijl", "aanvallend")) && /lange ballen/.test(tk("linie", "diep")), "de uitleg noemt de zwakke plek van lange ballen of aanvallend met een diepe linie niet");
  klopt(C.tegenOver("via", "lang", 11).zwak.includes("een diepe linie") && !C.tegenOver("via", "lang", 10).zwak.length, "de zwakke plek van lange ballen hoort pas bij versie 11"); }
{ const rustig = C.tactiek({ tempo: "rustig" }), diep = C.tactiek({ linie: "diep" }); klopt(C.tegenRegels(rustig, diep, 11).length === C.tegenRegels(rustig, diep).length + 1 && C.tegenRegels(rustig, diep, 10).length === C.tegenRegels(rustig, diep).length, "de regel rustig tegen diep hoort pas bij versie 11"); klopt(/diep/.test(C.planTekst(C.PLANNEN[3], 11)) && !/diep/.test(C.planTekst(C.PLANNEN[3], 10)), "de tekst van Balbezit past niet bij de versie"); }

/* ---------- 4. de eregalerij ---------- */
function opslag(){
  const m = new Map(), s = { m, meest: 0, sleutels: 0, stuk: false, get: async k => { await null; return Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)); },
    put: async (k, v) => { await null; if (s.stuk) throw new Error("stuk"); const o = typeof k === "object" ? k : { [k]: v }; s.sleutels = Math.max(s.sleutels, Object.keys(o).length); Object.keys(o).forEach(y => m.set(y, structuredClone(o[y]))); },
    delete: async k => { [].concat(k).forEach(y => m.delete(y)); },
    list: async o => { await null; const r = [...m].filter(([k]) => k.startsWith(o.prefix) && (!o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, o.limit); s.meest = Math.max(s.meest, r.length); return new Map(r.map(([k, v]) => [k, structuredClone(v)])); } };
  return s;
}
const st = opslag(), clubs = Array.from({ length: 6 }, (_, i) => club("C" + i, { kw: 66 + i * 2 })), DAG = 864e5, t0 = Date.UTC(2027, 0, 5, 11), verwacht = {};
const zetWed = (sleutel, A, B, t, extra) => { const sim = M.speelWedstrijd(A, B, C.hash(sleutel), 0.04), wd = Object.assign({ dag: sleutel.slice(4, 14), gespeeld: t, thuis: { naam: A.naam, bot: A.bot }, uit: { naam: B.naam, bot: B.bot }, ids: [A.id, B.id], sim: JSON.parse(JSON.stringify(sim)) }, extra); st.m.set(sleutel, wd); return wd; };
/* de eigen telling: goals en assists rechtstreeks uit de momenten */
const telZelf = wd => { if (wd.oefen || wd.vriend) return; wd.sim.momenten.forEach(m => { if (m.s !== "goal") return; const v = verwacht[wd.ids[m.k]] = verwacht[wd.ids[m.k]] || { g: 0, a: 0, per: {} }; v.g++; v.per[m.naam] = (v.per[m.naam] || 0) + 1; if (m.asNaam) v.a++; }); wd.ids.forEach((id, k) => { const v = verwacht[id] = verwacht[id] || { g: 0, a: 0, per: {} }; v.w = (v.w || 0) + 1; }); };
let q = 0; const dagen = [];
for (let d = 0; d < 9; d++){ const t = t0 + d * 2 * DAG, dag = C.dagVan(t); dagen.push(dag); for (let m = 0; m < 3; m++) telZelf(zetWed("wed:" + dag + ":" + (1 + (d * 3 + m) % 12) + ":" + m, clubs[(m + d) % 6], clubs[(m + 3 + d) % 6], t)); q += 3; }
zetWed("wed:" + dagen[2] + ":0:9", clubs[0], clubs[1], t0, { vriend: true });
const laatst = dagen[8], nu = t0 + 16 * DAG + 3600000, loop = async (dag, o) => { let r, k = 0; do { r = await E.erelijstStap(st, M.carVanWed, nu, dag, Object.assign({ stuk: 4 }, k++ ? { stuk: 4 } : o)); } while (!r.klaar && k < 60); klopt(r.klaar, "de telling komt niet klaar"); return k; };
const som = (id, i) => Object.values((st.m.get("ev:" + id) || { sp: {} }).sp).reduce((a, x) => a + x[i], 0);
const controle = wat => clubs.forEach(c => { const v = verwacht[c.id] || {}; klopt(som(c.id, 1) === v.g && som(c.id, 2) === v.a, wat + ": goals of assists van " + c.id + " kloppen niet: " + som(c.id, 1) + "/" + v.g + ", " + som(c.id, 2) + "/" + v.a); klopt(st.m.get("ev:" + c.id).sp[c.elf[0].naam][0] === v.w, wat + ": aantal wedstrijden van " + c.id + " klopt niet"); });
/* een stap die halverwege omvalt, telt niet half */
await E.erelijstStap(st, M.carVanWed, nu, laatst, { stuk: 4 }); st.stuk = true; let viel = false; try { await E.erelijstStap(st, M.carVanWed, nu, laatst, { stuk: 4 }); } catch (e){ viel = true; } st.stuk = false; klopt(viel, "de proef met kapotte opslag deed niets");
/* twee stappen tegelijk: de tweede doet niets */
{ const [a, b] = await Promise.all([E.erelijstStap(st, M.carVanWed, nu, laatst, { stuk: 4 }), E.erelijstStap(st, M.carVanWed, nu, laatst, { stuk: 4 })]); klopt(!a.bezig && b.bezig, "twee stappen lopen door elkaar"); }
await loop(laatst); controle("eerste keer"); klopt(st.meest <= 4 && st.sleutels <= 128, "een stap leest of schrijft te veel tegelijk");
{ const voor = JSON.stringify([...st.m].filter(x => /^ev/.test(x[0]))); await E.erelijstStap(st, M.carVanWed, nu, laatst); klopt(JSON.stringify([...st.m].filter(x => /^ev/.test(x[0]))) === voor, "zonder nieuwe wedstrijden verandert er toch iets"); }
/* dezelfde dag komt er een wedstrijd bij met een eerdere sleutel (een beker, divisie 0) */
telZelf(zetWed("wed:" + laatst + ":0:0", clubs[4], clubs[5], nu)); telZelf(zetWed("wed:" + laatst + "-k:0:0", clubs[2], clubs[3], nu));
await loop(laatst, { nieuw: true }); controle("later op de dag");
/* een seintje terwijl de telling nog loopt gaat niet verloren */
telZelf(zetWed("wed:" + laatst + ":0:1", clubs[0], clubs[2], nu)); await E.erelijstStap(st, M.carVanWed, nu, laatst, { nieuw: true, stuk: 4 }); telZelf(zetWed("wed:" + laatst + "-a:0:0", clubs[1], clubs[3], nu)); { let r = await E.erelijstStap(st, M.carVanWed, nu, laatst, { nieuw: true, stuk: 1 }); for (let i = 0; i < 40 && !r.klaar; i++) r = await E.erelijstStap(st, M.carVanWed, nu, laatst, { stuk: 4 }); } controle("seintje tijdens de telling");
/* zonder seintje pakt de volgende dag het op, en daarna is de lijst van gisteren leeg */
telZelf(zetWed("wed:" + laatst + ":0:2", clubs[0], clubs[5], nu)); await loop(C.dagVan(nu + DAG)); controle("de volgende dag"); klopt((await E.erelijstStand(st)).open === 0, "de lijst van gisteren blijft staan");
await loop(C.dagVan(nu + 2 * DAG)); controle("twee dagen later");
{ const rec = st.m.get("ev:C0"), maat = JSON.stringify(rec).length; klopt(maat < 2500, "het record van een club is te groot: " + maat); }
/* een oude versie van de telling begint opnieuw */
{ const c = st.m.get("evcur"); c.v = 0; st.m.set("evcur", c); await loop(C.dagVan(nu + 2 * DAG)); controle("opnieuw geteld"); }
/* de elf */
{ const c = clubs[5], hier = c.elf.slice(1).map(s => s.naam).concat(c.bank.map(s => s.naam)).filter(x => x !== c.elf[9].naam), d = await E.erelijstLees(st, "C5", hier, [c.elf[9].naam]);
  klopt(d.klaar && d.elf.length === 11 && d.elf.every(x => x && x.w >= 5), "geen volledige elf"); klopt(d.elf.map(x => x.pos).join() === C.plekken("4-3-3").map(p => p.pos).join(), "de linies kloppen niet"); klopt(new Set(d.elf.map(x => x.naam)).size === 11, "een speler staat er twee keer in");
  klopt(d.elf[0].tot && !d.elf[0].uit && C.dagVan(d.elf[0].tot) === laatst, "wie weg is, heeft geen datum"); klopt(d.elf.filter(x => x.uit).length <= 1 && d.elf.every(x => !(x.uit && x.tot)), "een verhuurde speler staat als vertrokken"); klopt(d.elf[0].kw === 71 + 5, "de hoogste kwaliteit klopt niet: " + d.elf[0].kw);
  const beste = Object.entries(verwacht.C5.per).sort((a, b) => b[1] - a[1])[0]; klopt(d.records.g.n === beste[1], "het goalrecord klopt niet");
  const h = U.eregalerij(d, {}); klopt((h.match(/speelde bij ons tot/g) || []).length === d.elf.filter(x => x.tot).length && !/undefined|NaN|[\u2013\u2014]/.test(h), "de kaart klopt niet");
  klopt(/nu geteld/.test(U.eregalerij(E.erelijstUit(null, [], [], false))) && /5 wedstrijden/.test(U.eregalerij(E.erelijstUit(null, [], [], true))), "een lege eregalerij zegt niets"); klopt(!/cu-lijst/.test(U.eregalerij(d, { verstop: "<p>eerst kijken</p>" })), "de eregalerij verklapt iets");
  const half = { v: 1, sp: {} }; half.sp["Een Spits"] = [9, 4, 1, 650, 9, 20000, 20050, 80, 0, 0, 0, 9]; half.sp["Te Kort"] = [4, 9, 1, 360, 4, 20000, 20050, 90, 0, 0, 0, 4]; const hu = E.erelijstUit(half, [], [], true); klopt(hu.elf.filter(Boolean).length === 1 && hu.records.g.naam === "Te Kort" && /nog vrij/i.test(U.eregalerij(hu)), "een halve elf klopt niet"); }
await E.erelijstWeg(st, "C5"); klopt(!st.m.has("ev:C5"), "een gestopte club blijft staan");

if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("Uitleg en eregalerij: alles klopt (" + n + " controles, " + q + " gewone wedstrijden)");
