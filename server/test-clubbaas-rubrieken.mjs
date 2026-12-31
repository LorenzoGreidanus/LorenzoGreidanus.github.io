/* CLUBBAAS, de rubrieken van v825 (server/clubbaas-rubrieken.js): kloppen de feiten met de gespeelde wedstrijden?
   Draaien: node --no-warnings server/test-clubbaas-rubrieken.mjs [tekst]   (met tekst: laat drie rondes lezen) */
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){ if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true }; return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), Q = await import("./clubbaas-rubrieken.js"), C = globalThis.CLUBBAAS;
let n = 0; const fout = []; const klopt = (ok, wat, x) => { n++; if (!ok && fout.length < 15) fout.push(wat + ": " + JSON.stringify(x).slice(0, 400)); };
const N = ["Sportclub Heidebloem", "FC Valk", "De Zeeleeuwen", "Vv. St. Joris", "Bosrand 1", "SC Vuurtoren Noord", "Kometen", "Noorderlicht"], F = Object.keys(C.FORMATIES || { "4-3-3": 1, "4-4-2": 1, "5-3-2": 1 });
const maak = (nm, i, z) => { const f = F[(i + z.length) % F.length], over = C.startSelectie(z + ":" + nm, 60 + i * 2), elf = []; C.plekken(f).forEach(p => { let j = over.findIndex(s => s.pos === p.pos); if (j < 0) j = over.findIndex(s => s.pos !== "KEE"); elf.push(Object.assign({}, over.splice(j, 1)[0], { fitW: 90 })); });
  return { id: "geheim" + i, naam: nm, bot: i === 7, k1: "#204ECF", k2: "#FBF6F1", fans: 900, stadion: 2, stadionNaam: i % 2 ? "Het Nest" : "", formatie: f, elf, bank: over.slice(0, 7).map(s => Object.assign({}, s, { fitW: 95 })), training: {}, tactiek: C.tactiek({}) }; };
const soorten = {}, beeld = [];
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
    const plat = JSON.stringify(uit); klopt(!/undefined|NaN|null|geheim\d/.test(plat), "een gat of een clubnummer in de tekst", plat); klopt(!/  |\.\.(?!\.)|één één/.test(plat), "slordige zin", plat);
    /* bij een beker: dezelfde wedstrijden, zonder iets over de competitie, en altijd met de dag erop (daarmee blijft de finale van de Lentebeker geheim) */
    { const b = Q.bekerRubrieken({ C, weds }, "Lentebeker", "2027-02-20-l"), t = JSON.stringify(b);
      klopt(b.length >= 1 && b.some(q => q.soort === "rapport") && b.every(q => q.bk === "Lentebeker" && q.dag === "2027-02-20-l"), "de bekerrubrieken zijn er niet of missen hun dag", b);
      klopt(!/undefined|NaN|null|geheim\d|ronde 0|koploper|op rij|klimt| plek /.test(t) && t.includes("de Lentebeker"), "een bekerstuk gaat over de competitie", t);
      klopt(Q.bekerRubrieken({ C, weds: weds.slice(0, 1) }, "Lentebeker", "d").every(q => q.soort === "rapport"), "bij een losse finale hoort alleen het rapport", 1);
      if (process.argv[2] && s === 0 && r === 7) b.forEach(q => console.log("\n## " + q.kop + "\n" + q.intro + "\n" + q.tekst.join("\n"))); }
    const G = weds.reduce((t, w) => t + w.sim.score[0] + w.sim.score[1], 0);
    for (const a of uit){
      soorten[a.soort] = (soorten[a.soort] || 0) + 1; klopt(a.kop.length <= 62, "de kop is te lang", a.kop); klopt(a.tekst.length >= 1 && a.intro, "een leeg stuk", a);
      if (a.soort === "opvallend"){
        klopt(a.lijst.length === new Set(a.lijst).size && a.lijst.filter(t => / klimt /.test(t)).length < 2, "dubbel feit", a.lijst);
        for (const t of a.lijst){ let m;
          if ((m = /^(.+) klimt van plek (\d+) naar plek (\d+)\.$/.exec(t))){ const c = cl.find(q => q.naam === m[1]); klopt(van[c.id] === +m[2] && plek[c.id] === +m[3] && +m[2] > +m[3], "de klim klopt niet", t); }
          if ((m = /^(.+) stond .+ achter tegen (.+), maar won toch met (\d+)-(\d+)\.$/.exec(t))){ const w = weds.find(q => [q.A.naam, q.B.naam].includes(m[1])), k = w.A.naam === m[1] ? 0 : 1; klopt([w.A, w.B][1 - k].naam === m[2] && w.sim.score[k] === +m[3] && w.sim.score[1 - k] === +m[4] && +m[3] > +m[4], "de ommekeer klopt niet", t); }
          if (/^Er vielen /.test(t)) klopt(t.includes(G === 1 ? "één goal" : G ? "goals" : "geen goals"), "het aantal goals", t);
          if (/^Geen enkele thuisclub/.test(t)) klopt(weds.every(w => w.sim.score[0] <= w.sim.score[1]), "er won wel een thuisclub", t); } }
      if (a.soort === "rapport"){ const hoog = Math.max(...weds.flatMap(w => w.cf.map(q => q.cijfer))); klopt(a.rapport.length === 5 && a.rapport[0].cijfer === hoog && a.rapport.every((q, i) => !i || q.cijfer <= a.rapport[i - 1].cijfer), "het rapport staat niet op volgorde", a.rapport); }
      if (a.soort === "analyse"){ const w = weds.find(q => q.A.naam === a.clubs[0].naam), k = w.sim.score[0] > w.sim.score[1] ? 0 : 1, W = [w.A, w.B][k].naam; klopt(a.kop.includes(W) && a.score.join() === w.sim.score.join() && a.ana.s.join() === w.sim.schoten.join(), "de analyse hoort niet bij de wedstrijd", a); if (/minder balbezit/.test(a.kop)) klopt(w.sim.bezit[k] < w.sim.bezit[1 - k], "minder balbezit klopt niet", a.ana); if (/minder schoten/.test(a.kop)) klopt(w.sim.schoten[k] < w.sim.schoten[1 - k], "minder schoten klopt niet", a.ana); }
      if (a.soort === "clubbeeld"){ const c = cl.find(q => q.naam === a.clubs[0].naam); klopt(!c.bot && a.beeld[0][1] === plek[c.id] && a.beeld[1][1] === st[c.id].w && a.beeld[2][1] === st[c.id].dv, "de cijfers van de club kloppen niet", a.beeld); beeld.push(s + c.naam); geweest = geweest.concat([x.nuBeeld]); } }
  }
}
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
klopt(new Set(beeld).size === 42, "in zeven rondes komen niet alle zeven echte clubs in beeld", new Set(beeld).size); klopt(["opvallend", "rapport", "analyse", "clubbeeld"].every(q => soorten[q] > 30), "een rubriek verschijnt te weinig", soorten);
if (fout.length){ console.log("FOUT\n- " + fout.join("\n- ")); process.exit(1); }
console.log(n + " controles, de rubrieken zijn goed"); process.exit(0);
