/* CLUBBAAS, de rubrieken van v825 (server/clubbaas-rubrieken.js): kloppen de feiten met de gespeelde wedstrijden?
   Draaien: node --no-warnings server/test-clubbaas-rubrieken.mjs [tekst]   (met tekst: laat drie rondes lezen) */
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){ if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true }; return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), Q = await import("./clubbaas-rubrieken.js"), P = await import("./clubbaas-koppen.js"), C = globalThis.CLUBBAAS;
let n = 0; const fout = [], weetjes = {}; const klopt = (ok, wat, x) => { n++; if (!ok && fout.length < 15) fout.push(wat + ": " + JSON.stringify(x).slice(0, 400)); };
const N = ["Sportclub Heidebloem", "FC Valk", "De Zeeleeuwen", "Vv. St. Joris", "Bosrand 1", "SC Vuurtoren Noord", "Kometen", "Noorderlicht"], F = Object.keys(C.FORMATIES || { "4-3-3": 1, "4-4-2": 1, "5-3-2": 1 });
const maak = (nm, i, z) => { const f = F[(i + z.length) % F.length], over = C.startSelectie(z + ":" + nm, 60 + i * 2), elf = []; C.plekken(f).forEach(p => { let j = over.findIndex(s => s.pos === p.pos); if (j < 0) j = over.findIndex(s => s.pos !== "KEE"); elf.push(Object.assign({}, over.splice(j, 1)[0], { fitW: 90 })); });
  return { id: "geheim" + i, naam: nm, bot: i === 7, k1: "#204ECF", k2: "#FBF6F1", fans: 900, stadion: 2, stadionNaam: i % 2 ? "Het Nest" : "", formatie: f, elf, bank: over.slice(0, 7).map(s => Object.assign({}, s, { fitW: 95 })), training: {}, tactiek: C.tactiek({}) }; };
const soorten = {}, beeld = [];
/* ---------- een hele krant: kop, eerste zin en vaste stukjes ---------- */
const LAM = /undefined|NaN|null|geheim\d|\u2014|\u2013|  |\.\.|\{|\}|\u0001|één één| een (punten|goals|minuten)/, kaal = (t, namen) => { namen.slice().sort((a, b) => b.length - a.length).forEach(q => { t = t.split(q).join("#"); }); return t.replace(/\d+/g, "9"); };
/* hoeveel woorden de langste zin heeft. Een naam telt als een woord, want die herken je in een keer */
const langst = (t, namen) => Math.max(...kaal(t, namen).replace(/[“”']/g, "").split(/(?<=[.!?:]) /).map(z => z.split(/\s+/).length));
const kopvorm = {}, droog = { n: 0, t: 0 }; let vorigeKoppen = [];
function heleKrant(s, r, weds, cl, stand, van, plek, sc, rub){
  const vorm = {}, punten = {}; stand.forEach(c => { vorm[c.id] = c.vorm; punten[c.id] = c.p; });
  const art = weds.map((w, i) => Object.assign(M.schrijfVerslag(w.A, w.B, w.sim, { plek: van, plekNa: plek, vorm, ronde: r }, s * 100 + r * 10 + i), { wed: w.wed }));
  art.push(M.schrijfOverzicht(1, r, weds.map(w => ({ t: w.A.naam, u: w.B.naam, s: w.sim.score })), stand.map(c => ({ naam: c.naam, p: c.p })), Object.values(sc).sort((a, b) => b.g - a.g)[0], r));
  const per = {}; Object.values(sc).forEach(q => { if (!per[q.club] || per[q.club].g < q.g) per[q.club] = q; }); const [X, Y] = [stand[0], stand[r % 7 + 1]].map(q => cl.find(c => c.id === q.id));
  art.push(M.schrijfVoorbeschouwing(X, Y, { plek, punten, vorm, scorers: per, wanneer: "dinsdag 9 maart om 12.00", om: 1, derby: r === 3 }, r));
  const krant = P.beter(art, { C, ronde: r, recent: vorigeKoppen, gem: 11, namen: N, stijg: cl.map(c => ({ naam: c.naam, van: van[c.id], naar: plek[c.id] })), topper: [X.naam, Y.naam] });
  rub.koppen = krant.map(a => a.kop); rub.recent = vorigeKoppen.filter(a => a.ronde >= r - 2).map(a => a.kv); rub.st = null;
  const alles = krant.concat(Q.rubrieken(rub)); alles.forEach(a => { a.ronde = r; }); vorigeKoppen = alles.concat(vorigeKoppen).slice(0, 40);
  const spelers = weds.flatMap(w => [0, 1].flatMap(k => w.sim.elf[k].concat([w.A, w.B][k].bank).map(p => p.naam))).concat(Object.values(sc).map(q => q.naam)), namen = N.concat(spelers), vorigeRonde = vorigeKoppen.filter(a => a.ronde === r - 1);
  if (process.argv[2] === "krant" && s < 2 && r > 4) console.log("\n\n===== krant " + s + "." + r + "\n" + alles.map(a => "## " + a.kop + "\n   " + a.intro + (a.soort === "overzicht" || a.soort === "voorbeschouwing" ? "\n   | " + a.tekst.join("\n   | ") : "")).join("\n"));
  const kv = alles.map(a => a.kv), skelet = alles.map(a => kaal(a.kop, namen));
  klopt(kv.every(Boolean) && new Set(kv).size === kv.length, "twee keer dezelfde kopvorm in een krant", alles.map(a => a.kv + " " + a.kop)); klopt(new Set(skelet).size === skelet.length, "twee keer dezelfde kop in een krant", skelet);
  { const t = {}; alles.forEach(a => { const b = P.bouw(a.kop); t[b] = (t[b] || 0) + 1; }); klopt(Math.max(...Object.values(t)) <= Math.ceil(alles.length / 2), "te veel koppen van dezelfde bouw", alles.map(a => a.kop)); }
  klopt(vorigeRonde.filter(a => /^(opvallend|rapport|clubbeeld|analyse)$/.test(a.soort)).every(a => !kv.includes(a.kv)), "een rubriek heeft twee rondes achter elkaar dezelfde kop", kv);
  for (const a of alles){
    const t = [a.kop, a.intro].concat(a.tekst).join(" | "); kopvorm[a.kv] = 1; klopt(a.kop.length <= 60, "de kop is te lang", a.kop); klopt(!LAM.test(a.kop + " | " + a.intro), "een gat of slordige zin", t); klopt(!LAM.test(t) || a.soort === "verslag", "een gat of slordige zin in de tekst", t);
    klopt(a.intro && a.intro.indexOf(a.kop) < 0, "kop en eerste zin zijn hetzelfde", t); klopt(langst(a.intro, namen) <= 15, "een te lange zin in de inleiding", a.intro);
    if (a.soort !== "verslag") continue;
    const w = weds[a.wed.m], sc2 = w.sim.score, k = sc2[0] > sc2[1] ? 0 : 1, W = [w.A, w.B][k].naam, L = [w.A, w.B][1 - k].naam, goals = w.sim.momenten.filter(m => m.s === "goal"), G = goals.length, kt = a.kop + " | " + a.intro; let m;
    droog.t++; if (/ wint met \d+-\d+ van /.test(a.kop)) droog.n++;
    klopt(!/ schoot \d+ keer|pass|assist/.test(kt), "de eerste zin stoort de leesvraag", kt);
    if (sc2[0] !== sc2[1]) klopt(!kt.includes(L + " wint") && !kt.includes("voor " + L) || /Kansen genoeg voor /.test(kt), "de verkeerde winnaar", kt);
    for (const q of kt.matchAll(/(\d+)-(\d+)/g)) klopt([sc2].concat(goals.map(g => g.stand)).some(z => z.join("-") === q[0] || z[1] + "-" + z[0] === q[0]) || q[0] === "0-0", "een stand die er niet was", kt);
    for (const q of a.intro.replace(/Vv\. St\. /g, "").replace(/ St\. /g, " St ").matchAll(/([^.|]*?)(?:maakte|scoorde|kopte|schoot) (?:al )?in minuut (\d+)/g)) klopt(goals.some(g => g.m === +q[2] && (q[1].includes(g.naam) || /^ ?(In|en)/.test(q[1]))), "een goal die er niet was", kt);
    if ((m = /minuut (\d+), van ([^.]+)\./.exec(a.intro))) klopt(goals.some(g => g.m === +m[1] && g.naam === m[2]), "de winnende goal klopt niet", kt);
    if ((m = / raakte in minuut (\d+) de (paal|lat)/.exec(a.intro))) klopt(w.sim.momenten.some(x => x.m === +m[1] && x.extra === m[2]), "een paal die er niet was", kt);
    if (/schoten, nul goals$/.test(a.kop)) klopt(!G || !sc2[1 - k], "er viel wel een goal", kt); /* in kop en inleiding geen aantal schoten: de leesvraag telt alleen ballen op doel */ klopt(!/\d+ (schoten|ballen)/.test(kt), "een aantal schoten in de kop", kt); if (r < P.STUNT_VANAF) klopt(!/ranglijst|[Nn]ummer \d+ wint/.test(kt), "een stunt terwijl de ranglijst nog niets zegt", kt);
    if ((m = / kwam in minuut (\d+) in het veld/.exec(a.intro))) klopt(w.sim.momenten.some(x => x.s === "wissel" && x.m === +m[1] && a.intro.startsWith(x.in)), "een wissel die er niet was", kt);
    if (/Eén (goal|keer juichen)\b/.test(a.kop) && !/schot/.test(a.kop)) klopt(G === 1, "er was meer dan een goal", kt); if (/op paal of lat/.test(a.kop)) klopt(a.kop.toLowerCase().startsWith(P.tw(w.sim.momenten.filter(x => x.extra === "paal" || x.extra === "lat").length)), "het aantal keer paal", kt);
  }
}
for (let s = 0; s < 6; s++){
  const cl = N.map((x, i) => maak(x, i, "z" + s)), st = {}; cl.forEach(c => { st[c.id] = { p: 0, dv: 0, dt: 0, w: 0, g: 0, vorm: "" }; }); const sc = {}; let geweest = [], plek = {};
  const orde = () => cl.slice().sort((a, b) => st[b.id].p - st[a.id].p || (st[b.id].dv - st[b.id].dt) - (st[a.id].dv - st[a.id].dt) || a.naam.localeCompare(b.naam));
  orde().forEach((c, i) => { plek[c.id] = i + 1; });
  for (let r = 1; r <= 7; r++){
    const o = [cl[0]].concat(cl.slice(1).map((_, i) => cl[1 + (i + r) % 7])), van = plek, weds = [0, 1, 2, 3].map(i => { const A = o[i], B = o[7 - i], sim = M.speelMotor(A, B, C.hash("r" + s + r + i), 0.04, {}); return { A, B, sim, bank: [A, B].map(c => c.bank.map(q => q.naam)), wed: { dag: "d", div: 1, m: i } }; });
    weds.forEach(w => { [w.A, w.B].forEach((c, k) => { const a = w.sim.score[k], b = w.sim.score[1 - k], q = st[c.id]; q.dv += a; q.dt += b; q.g++; q.p += a > b ? 3 : a === b ? 1 : 0; if (a > b) q.w++; q.vorm = (q.vorm + (a > b ? "w" : a === b ? "g" : "v")).slice(-6); });
      w.sim.momenten.filter(m => m.s === "goal").forEach(m => { const c = [w.A, w.B][m.k].naam, k = m.naam + "|" + c; (sc[k] = sc[k] || { naam: m.naam, club: c, g: 0 }).g++; });
      const mv = M.manVanDeWedstrijd(w.sim, w.A, w.B), g = {}; w.sim.momenten.filter(m => m.s === "goal").forEach(m => { const k = m.k + "|" + m.naam; g[k] = (g[k] || 0) + 1; });
      w.cf = [0, 1].flatMap(k => w.sim.elf[k].map(p => ({ naam: p.naam, club: [w.A, w.B][k].naam, k, cijfer: mv && mv.naam === p.naam && mv.k === k ? mv.cijfer : 6, g: g[k + "|" + p.naam] || 0, a: 0, pos: p.pos, nul: false }))); });
    plek = {}; orde().forEach((c, i) => { plek[c.id] = i + 1; });
    const x = { C, ronde: r, div: 1, divNaam: "Eredivisie", formTelt: s % 2 === 1, geweest, weds, scorers: Object.values(sc), stand: orde().map(c => Object.assign({ id: c.id, naam: c.naam, bot: c.bot, van: van[c.id], naar: plek[c.id] }, st[c.id])) }, uit = Q.rubrieken(x);
    if (process.argv[2] && s === 0 && r > 4) uit.forEach(a => console.log("\n## " + a.kop + "\n" + a.intro + "\n" + a.tekst.join("\n")));
    heleKrant(s, r, weds, cl, x.stand, van, plek, sc, Object.assign({}, x)); if (r === 7) vorigeKoppen = [];
    const plat = JSON.stringify(uit); klopt(!/undefined|NaN|null|geheim\d/.test(plat), "een gat of een clubnummer in de tekst", plat); klopt(!/  |\.\.(?!\.)|één één/.test(plat), "slordige zin", plat);
    /* bij een beker: dezelfde wedstrijden, zonder iets over de competitie, en altijd met de dag erop (daarmee blijft de finale van de Lentebeker geheim) */
    { const b = Q.bekerRubrieken({ C, weds }, "Lentebeker", "2027-02-20-l"), t = JSON.stringify(b);
      klopt(b.length >= 1 && b.some(q => q.soort === "rapport") && b.every(q => q.bk === "Lentebeker" && q.dag === "2027-02-20-l"), "de bekerrubrieken zijn er niet of missen hun dag", b);
      klopt(!/undefined|NaN|null|geheim\d|ronde 0|koploper|op rij|klimt| plek /.test(t) && t.includes("de Lentebeker"), "een bekerstuk gaat over de competitie", t);
      klopt(Q.bekerRubrieken({ C, weds: weds.slice(0, 1) }, "Lentebeker", "d").every(q => q.soort === "rapport"), "bij een losse finale hoort alleen het rapport", 1);
      if (process.argv[2] && s === 0 && r === 7) b.forEach(q => console.log("\n## " + q.kop + "\n" + q.intro + "\n" + q.tekst.join("\n"))); }
    const G = weds.reduce((t, w) => t + w.sim.score[0] + w.sim.score[1], 0);
    for (const a of uit){
      soorten[a.soort] = (soorten[a.soort] || 0) + 1; klopt(a.kop.length <= 60, "de kop is te lang", a.kop); klopt(/^[“A-Z0-9É]/.test(a.kop), "de kop begint niet met een hoofdletter", a.kop); klopt(a.tekst.length >= 1 && a.intro, "een leeg stuk", a);
      if (a.soort === "opvallend"){
        for (const t of a.lijst){ let m; if ((m = /^Bij (.+) tegen (.+) ging de bal (\S+) keer op paal of lat/.exec(t))){ const w = weds.find(q => q.A.naam === m[1]); klopt(P.tw(w.sim.momenten.filter(q => q.extra === "paal" || q.extra === "lat").length) === m[3], "paal of lat klopt niet", t); }
          if ((m = /^(.+) won met (\d+)-(\d+) van (.+?)\. /.exec(t))){ const w = weds.find(q => [q.A.naam, q.B.naam].includes(m[1])), k = w.A.naam === m[1] ? 0 : 1; klopt(w.sim.score[k] === +m[2] && w.sim.score[1 - k] === +m[3], "de ruime zege klopt niet", t); } }
        klopt(a.lijst.length === new Set(a.lijst).size && a.lijst.filter(t => / klimt /.test(t)).length < 2, "dubbel feit", a.lijst);
        for (const t of a.lijst){ let m;
          if ((m = /^(.+) klimt van plek (\d+) naar plek (\d+)\.$/.exec(t))){ const c = cl.find(q => q.naam === m[1]); klopt(van[c.id] === +m[2] && plek[c.id] === +m[3] && +m[2] > +m[3], "de klim klopt niet", t); }
          if ((m = /^(.+) stond .+ achter tegen (.+), maar won toch met (\d+)-(\d+)\./.exec(t))){ const w = weds.find(q => [q.A.naam, q.B.naam].includes(m[1])), k = w.A.naam === m[1] ? 0 : 1; klopt([w.A, w.B][1 - k].naam === m[2] && w.sim.score[k] === +m[3] && w.sim.score[1 - k] === +m[4] && +m[3] > +m[4], "de ommekeer klopt niet", t); }
          if (/^Er vielen /.test(t)) klopt(t.includes(G === 1 ? "één goal" : G ? "goals" : "geen goals"), "het aantal goals", t);
          if (/^Geen enkele thuisclub/.test(t)) klopt(weds.every(w => w.sim.score[0] <= w.sim.score[1]), "er won wel een thuisclub", t); } }
      if (a.soort === "rapport"){ const hoog = Math.max(...weds.flatMap(w => w.cf.map(q => q.cijfer))); klopt(a.rapport.length === 5 && a.rapport[0].cijfer === hoog && a.rapport.every((q, i) => !i || q.cijfer <= a.rapport[i - 1].cijfer), "het rapport staat niet op volgorde", a.rapport); }
      if (a.soort === "analyse"){ const w = weds.find(q => q.A.naam === a.clubs[0].naam), k = w.sim.score[0] > w.sim.score[1] ? 0 : 1, W = [w.A, w.B][k].naam; klopt(a.kop.includes(W) && a.score.join() === w.sim.score.join() && a.ana.s.join() === w.sim.schoten.join(), "de analyse hoort niet bij de wedstrijd", a); if (/minder balbezit/.test(a.kop)) klopt(w.sim.bezit[k] < w.sim.bezit[1 - k], "minder balbezit klopt niet", a.ana); if (/minder schoten/.test(a.kop)) klopt(w.sim.schoten[k] < w.sim.schoten[1 - k], "minder schoten klopt niet", a.ana); }
      if (a.soort === "clubbeeld"){ const c = cl.find(q => q.naam === a.clubs[0].naam); { const q = st[c.id], t = a.intro, m = /toren van (\d+) meter|elke (\d+) minuten|dat (\d+) veters|vielen al (\d+) goals/.exec(t); if (m) klopt(m[1] ? Math.round(q.dv * 2.44) === +m[1] : m[2] ? Math.round(q.g * 90 / q.dv) === +m[2] : m[3] ? q.g * 22 === +m[3] : q.dv + q.dt === +m[4], "het weetje klopt niet", t); weetjes[(/Leuk weetje: (\S+ \S+)/.exec(t) || ["", "geen"])[1].replace(c.naam.split(" ").slice(0, 2).join(" "), "club")] = 1; }
        klopt(!c.bot && a.beeld[0][1] === plek[c.id] && a.beeld[1][1] === st[c.id].w && a.beeld[2][1] === st[c.id].dv, "de cijfers van de club kloppen niet", a.beeld); beeld.push(s + c.naam); geweest = geweest.concat([x.nuBeeld]); } }
  }
}
/* ---------- de vaste stukjes: de column, de brieven en het gerucht ---------- */
{ const al = Object.values(Q.ANEKDOTES).flat(); klopt(al.length >= 25 && new Set(al).size === al.length && Q.TIPS.length >= 25 && new Set(Q.TIPS).size === Q.TIPS.length, "te weinig verhaaltjes of tips", [al.length, Q.TIPS.length]);
  const r = C.rng(7), zag = { k: {}, t: {}, a: {}, i: {} }; let oud = null, n = 0;
  for (let w = 0; w < 400; w++){
    const g = 1 + w % 20, rijen = N.map((q, i) => ({ naam: q, p: Math.round(r() * g * 3), dv: Math.round(r() * g * 2.5), dt: Math.round(r() * g * 2), g, vorm: Array.from({ length: Math.min(6, g) }, () => "wgv"[Math.floor(r() * 3)]).join("") }));
    if (w % 3 === 0) rijen[2].vorm = "wwwww".slice(0, Math.min(5, g)); const a = Q.schrijfKolom(C, 1 + Math.floor(w / 134), rijen, 2900 + w), t = [a.intro].concat(a.tekst).join(" "), voor = t; let m;
    if (process.argv[2] === "vast" && w % 40 === 0) console.log("\n## " + a.kop + "\n" + a.intro + "\n" + a.tekst.join("\n"));
    P.zacht(a, N); klopt([a.intro].concat(a.tekst).join(" ") === voor, "een zin van de column valt weg", voor); klopt(a.kop.length <= 60 && !LAM.test(a.kop + t), "de column heeft een gat", t); klopt(a.tekst.length >= 3 && t.length > 250 && t.length < 950, "de column is te kort of te lang", t.length); klopt(langst(t, N.concat([1, 2, 3].map(d => C.divNaam(d)))) <= 15, "een te lange zin in de column", t);
    const st = rijen.slice().sort((x, y) => y.p - x.p || (y.dv - y.dt) - (x.dv - x.dt) || y.dv - x.dv), c = q => rijen.find(x => x.naam === q);
    if ((m = /(?:^|[.?!] )([^.?!]*(?:Vv\. St\. )?[^.?!]*) staat (\S+) punt(?:en)? voor op /.exec(t))) klopt(P.tw(st[0].p - st[1].p) === m[2] || (m[2] === "één" && st[0].p - st[1].p === 1), "de voorsprong klopt niet", t);
    if ((m = /won de laatste (\S+) wedstrijden\./.exec(t))) klopt(rijen.some(x => t.includes(x.naam + " won de laatste") && x.vorm.endsWith("w".repeat(P.TW ? P.TW.indexOf(m[1]) : 3))), "de reeks klopt niet", t);
    if ((m = /Ze maakten al (\d+) goals/.exec(t))) klopt(Math.max(...rijen.map(x => x.dv)) === +m[1] && c(rijen.find(x => x.dv === +m[1]).naam), "de meeste goals klopt niet", t); if ((m = /Het zijn er (\d+)\./.exec(t))) klopt(rijen.reduce((q, x) => q + x.dv, 0) === +m[1], "het totaal klopt niet", t);
    klopt(!oud || a.kop !== oud.kop && a.tekst[0] !== oud.tekst[0], "twee weken dezelfde column", a.kop); klopt(!oud || a.intro !== oud.intro, "twee weken hetzelfde begin", a.intro); oud = a; n++; zag.k[a.kop] = 1; al.forEach(q => { if (t.includes(q)) zag.a[q] = 1; }); Q.TIPS.forEach(q => { if (t.includes(q.slice(1))) zag.t[q] = 1; }); }
  klopt(Object.keys(zag.t).length === Q.TIPS.length && Object.keys(zag.a).length >= 30, "niet elk verhaaltje of elke tip komt aan de beurt", [Object.keys(zag.t).length, Object.keys(zag.a).length]);
  const over = {}, fluister = {};
  for (let i = 0; i < 48; i++){
    const b = Q.schrijfPost(C, i, { koploper: "Vv. St. Joris", ronde: 1 + i % 30, rondes: 30 }, i), ge = Q.schrijfFluister(C, i, { div: 1 + i % 2, speler: { naam: "Jan de Boer", club: "FC Valk", g: 1 + i % 4 } }, i);
    for (const a of [b, ge]){ const t = [a.kop, a.intro].concat(a.tekst).join(" "); klopt(a.kop.length <= 60 && !LAM.test(t + a.lv.v + a.lv.o.join()), "een gat in brief of gerucht", t); klopt(a.lv.o.length === 3 && new Set(a.lv.o).size === 3 && a.lv.g >= 0, "de leesvraag klopt niet", a.lv); klopt(langst(a.intro + " " + a.tekst.join(" "), N.concat("Jan de Boer")) <= 16, "een te lange zin", t); if (process.argv[2] === "vast" && i < 16) console.log("\n## " + a.kop + "\n" + a.intro + "\n" + a.tekst.join("\n") + "\n> " + a.lv.v + " " + a.lv.o.map((o, j) => (j === a.lv.g ? "*" : "") + o).join(" / ")); }
    over[b.intro.split("over ").pop()] = 1; fluister[ge.tekst[0].split(". ").slice(1).join()] = 1;
    /* de pagina haalt de briefschrijvers en het gezicht uit de tekst */
    klopt(b.tekst.slice(0, 2).every(t => /^(.{3,40}?) (?:schrijft|reageert): [“"]([\s\S]+?)[”"]?$/.test(t)) && / voor (.+)\?$/.exec(ge.kop)[1] === "Jan de Boer", "de pagina herkent het stuk niet", [b.tekst, ge.kop]);
    /* het goede antwoord is met de tweede brief te vinden: minstens een belangrijk woord staat erin */
    { const w = b.lv.o[b.lv.g].toLowerCase().match(/[a-zé]{4,}/g).filter(q => !/^(niet|meer|elkaar|volgens)$/.test(q)); klopt(w.filter(q => b.tekst[1].toLowerCase().includes(q.slice(0, 5))).length >= Math.min(2, w.length), "het antwoord staat niet in de brief", [b.lv, b.tekst[1]]); }
    { const g = ge.lv.o[ge.lv.g]; if (/^“/.test(g)) klopt(g.match(/“(.+?)”/g).every(q => ge.tekst.join(" ").includes(q.slice(1, -1))), "de woorden staan niet in het gerucht", ge); }
    if (/kampioen/.test(b.kop)) klopt(1 + i % 30 >= 3 && 30 - (1 + i % 30) >= 5, "kampioen op het verkeerde moment", b.kop); }
  klopt(Object.keys(over).length >= 15 && Object.keys(fluister).length === 12, "te weinig onderwerpen", [Object.keys(over).length, Object.keys(fluister).length]); klopt(Q.schrijfFluister(C, 1, { speler: null }, 1) === null, "een gerucht zonder speler", 1); }
/* bijzondere momenten */
{ const v = Q.schrijfVeiling({ wat: "Pupil van de week", club: "FC Valk", naam: "Sem Bos", kw: 61, pot: 84, prijs: 120, bieders: 3, tweede: 110 }), w = Q.schrijfVeiling({ wat: "Topper van de week", club: "FC Valk", naam: "Sem Bos", kw: 61, prijs: 40, bieders: 1 }), l = Q.schrijfLegende({ club: "FC Valk", naam: "Sem Bos", prijs: 300, kw: 92 }), o = Q.schrijfElfjaar("open"), u = Q.schrijfElfjaar("uit");
  for (const a of [v, w, l, o, u]) klopt(a.soort === "moment" && a.label && a.kop.length <= 62 && a.intro && a.tekst.length && !/undefined|NaN|null/.test(JSON.stringify(a)), "een moment klopt niet", a);
  klopt(/110 munten/.test(v.tekst[0]) && /84 worden/.test(v.tekst[1]) && /Geen andere club/.test(w.tekst[0]) && !/worden/.test(w.tekst.join()), "de veiling klopt niet", [v, w]);
  if (process.argv[2]) [v, w, l, o, u].forEach(q => console.log("\n## " + q.kop + "\n" + q.intro + "\n" + q.tekst.join("\n"))); }
/* de echte code van de Supercup en de twee veilingen, met een nagemaakte opslag: komt er een stuk in de krant, en pas vanaf 2.2? */
for (const aan of [false, true]){
  C.zetUpdates({ "2.2": aan ? { aan: 1 } : { uit: true } });
  const art = [], A = maak("FC Valk", 1, "sup"), B = maak("Kometen", 6, "sup"), nu = Date.now(), leeg = async () => {};
  const L = Object.assign(Object.create(M.Clubbaas.prototype), { ctx: { storage: { put: leeg, get: async k => k === "snap:" + A.id ? A : k === "snap:" + B.id ? B : undefined } }, eig: {}, krant: async (d, l) => { art.push(...l.map(x => [d, x])); }, nieuws: leeg, nieuwsOveral: leeg, bewaarLiga: leeg, bewaarEig: leeg, laadEig: leeg, naamNaar: leeg, meld: leeg, trfErbij: leeg, bresZet: leeg, bordBeker(){}, prijsIdxBij(){},
    lg: { seizoen: 2, ronde: 0, divs: { 1: { clubs: [A.id] }, 2: { clubs: [B.id] } }, supercup: { a: A.id, b: B.id, t: nu - 1, seizoen: 1 },
      pupil: { week: "w", eind: nu - 1, naam: "Sem Bos", rol: "SP", pos: "AAN", kw: 61, pot: 84, bod: { x1: { n: "FC Valk", d: 1, b: 90, t: 1 }, x2: { n: "Kometen", d: 2, b: 70, t: 2 } } }, topper: { 1: { week: "w", eind: nu - 1, naam: "Bram Vos", rol: "SP", pos: "AAN", kw: 80, bod: { x1: { n: "FC Valk", b: 200, t: 1 } } } } } });
  await L.superSpelen(nu, true); const sup = art.splice(0); await L.sluitPupil(); const pu = art.splice(0); await L.sluitTopper(1); const to = art.splice(0);
  if (!aan){ klopt(!sup.length && !pu.length && !to.length, "voor 2.2 staan er al stukken", [sup, pu, to]); continue; }
  const w = L.lg.supercup.winnaar === A.id ? "FC Valk" : "Kometen";
  klopt(sup.length === 2 && sup.every(([, x]) => x.soort === "verslag" && x.beker === "Supercup" && x.wed && JSON.stringify(x).includes(w)) && !/geheim\d/.test(JSON.stringify(sup)), "het verslag van de Supercup klopt niet", sup);
  klopt(pu.length === 2 && pu[0][1].kop === "FC Valk wint Sem Bos" && /70 munten/.test(pu[0][1].tekst[0]) && !/x1|x2/.test(JSON.stringify(pu)), "de Pupil van de week klopt niet", pu);
  klopt(to.length === 1 && to[0][0] === 1 && to[0][1].label === "Topper van de week", "de Topper van de week klopt niet", to);
  if (process.argv[2]) console.log("\n## " + sup[0][1].kop + "\n" + sup[0][1].intro + "\n" + sup[0][1].tekst.join("\n"));
}
C.zetUpdates({});
if (process.argv[2] === "krant") console.log("\n" + Object.keys(kopvorm).length + " kopvormen, droog: " + JSON.stringify(droog) + ", weetjes: " + Object.keys(weetjes));
klopt(Object.keys(kopvorm).length >= 90, "te weinig kopvormen", Object.keys(kopvorm).length); klopt(droog.n <= droog.t * 0.03, "te veel droge koppen", droog); klopt(Object.keys(weetjes).length >= 4, "te weinig weetjes", weetjes);
klopt(new Set(beeld).size === 42, "in zeven rondes komen niet alle zeven echte clubs in beeld", new Set(beeld).size); klopt(["opvallend", "rapport", "analyse", "clubbeeld"].every(q => soorten[q] > 30), "een rubriek verschijnt te weinig", soorten);
if (fout.length){ console.log("FOUT\n- " + fout.join("\n- ")); process.exit(1); }
console.log(n + " controles, de rubrieken zijn goed"); process.exit(0);
