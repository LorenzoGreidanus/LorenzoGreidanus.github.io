/* Test voor de voetbalmotor van Clubbaas, zonder server:

     node server/test-clubbaas-motor.mjs                    alles
     node server/test-clubbaas-motor.mjs --vast             alleen de vaste wedstrijden (snel)
     node server/test-clubbaas-motor.mjs --nieuw            vaste uitkomsten bijschrijven voor versies die nog ontbreken
     node server/test-clubbaas-motor.mjs --vast --motor=C:/pad/motor-v9.js --versie=9     een oude kopie van de motor vergelijken

   1. Vaste wedstrijden. Een gespeelde wedstrijd wordt niet als film bewaard: de herhaling rekent hem opnieuw uit met de
      motorversie van toen. Elke versie van OUDSTE tot en met NIEUWST moet daarom precies hetzelfde blijven spelen. De uitkomsten
      staan als kenmerk in test-clubbaas-vast.json. Wijkt er iets af, dan is een oude versie veranderd: maak dan een nieuwe
      motorversie. Bestaande kenmerken worden nooit overschreven, ook niet met --nieuw.
      Zolang de nieuwste versie nog niet live staat, mag je zijn eigen regels met de hand uit het bestand halen.
   2. De brug van de server (speelMotor in clubbaas.js): dezelfde ploegen geven dezelfde uitkomst, voor de huidige versie.
   3. Herhaalbaarheid: twee keer dezelfde invoer geeft twee keer dezelfde wedstrijd.
   4. De balans, met vaste zaden en ruime grenzen: doelpunten, gelijke spelen, verwachte goals en een sterkere ploeg. Staat er een
      nieuwere versie klaar (NIEUWST hoger dan VERSIE), dan ook voor die versie, met de verdeling van de goals over de linies.

   Sluit af met code 1 als er iets niet klopt. */
import { register, createRequire } from "node:module";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);

const arg = process.argv.slice(2), heeft = x => arg.indexOf(x) >= 0;
const waarde = x => { const a = arg.filter(y => y.startsWith(x + "="))[0]; return a ? a.slice(x.length + 1) : ""; };
const vereis = createRequire(import.meta.url), C = vereis("../leermiddelen/clubbaas-data.js"), MOTOR = vereis("../leermiddelen/clubbaas-motor.js");
const VAST = fileURLToPath(new URL("./test-clubbaas-vast.json", import.meta.url));
const fouten = []; let n = 0;
const klopt = (ok, tekst) => { n++; if (!ok) fouten.push(tekst); return ok; };
const begin = Date.now(), sec = () => ((Date.now() - begin) / 1000).toFixed(1) + " s";

/* een eigen toevalsreeks: de invoer mag nooit meebewegen met een wijziging in het spel zelf */
function reeks(z){ let s = z >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rond = (x, d) => typeof x === "number" ? (Math.round(x * d) / d || 0) : x;
/* getallen in een heel object afronden, zodat het kenmerk niet aan de laatste cijfers van een kommagetal hangt */
const netjes = x => JSON.stringify(x, (k, v) => typeof v === "number" ? rond(v, 1000) : v);
const kenmerk = t => createHash("sha256").update(t).digest("hex").slice(0, 16);

/* ---------- 1. de vaste wedstrijden ---------- */
/* Deze lijsten staan hier uitgeschreven: komt er in het spel een formatie of een keuze bij, dan blijft deze invoer gelijk. */
const FORM = ["4-3-3", "4-4-2", "4-2-3-1", "3-5-2", "5-3-2", "4-4-2 ruit"], LINIES = { "4-3-3": "KVVVVMMMAAA", "4-4-2": "KVVVVMMMMAA", "4-2-3-1": "KVVVVMMMMMA", "3-5-2": "KVVVMMMMMAA", "5-3-2": "KVVVVVMMMAA", "4-4-2 ruit": "KVVVVMMMMAA" };
const POS = { K: "KEE", V: "VER", M: "MID", A: "AAN" };
const KEUZE = { stijl: ["verdedigend", "gebalanceerd", "aanvallend"], druk: ["laag", "midden", "hoog"], via: ["midden", "vleugels", "lang"], linie: ["diep", "midden", "hoog"], tempo: ["rustig", "normaal", "snel"],
  breedte: ["smal", "normaal", "breed"], planB: ["geen", "aanvallen", "verdedigen", "beide"], wissels: ["geen", "normaal", "vroeg", "vijf"], dekking: ["zone", "man"], tackelen: ["voorzichtig", "normaal", "hard"] };
function invoer(nr){
  const r = reeks(9000 + nr * 17), uit = { zaad: 4242 + nr * 101, formatie: [FORM[nr % 6], FORM[(nr * 2 + 1) % 6]], clubs: ["Thuis", "Uit"], verlenging: nr % 2 === 1, ploeg: [{}, {}] };
  uit.tk = [0, 1].map(() => { const t = {}; Object.keys(KEUZE).forEach(k => { t[k] = KEUZE[k][Math.floor(r() * KEUZE[k].length)]; }); return t; });
  uit.elf = uit.formatie.map(f => LINIES[f].split("").map((q, i) => ({ naam: "S" + i, pos: POS[q], kw: 58 + Math.floor(r() * 28), fit: 65 + Math.floor(r() * 36), pf: r() < 0.2 ? 0.9 : 1 })));
  uit.bank = [0, 1].map(() => ["KEE", "VER", "MID", "MID", "AAN"].map((q, i) => ({ naam: "B" + i, pos: q, kw: 60 + Math.floor(r() * 16), fit: 100, pf: 1 })));
  if (nr === 2){ uit.ploeg[0] = { aan: 1.04, ver: 1, sh: 1.25, cap: 5, penSp: 9, shSp: 6, nw: [3], nwBank: [], plan: [{ m: 60, i: 6, bi: 2 }], rust: { als: "altijd", tk: { stijl: "aanvallend", druk: "hoog" } } }; uit.ploeg[1] = { aan: 1, ver: 1.04, sh: 1, cap: 4, penSp: 10, shSp: 7, nw: [], nwBank: [], eerst: [4, 1] }; }
  return uit;
}
const VASTE = 3;
/* alleen de velden die zeggen wat er gebeurde: een extra veld erbij (alleen informatie voor het verslag) is geen andere wedstrijd */
const EV = ["t", "s", "k", "i", "naar", "nk", "x", "y", "x1", "y1", "uit", "sh", "xg", "bi", "m"], MOM = ["m", "s", "k", "sp", "as", "bi", "naam", "xg", "blok", "pad", "stand"];
/* score: de cijfers. gebeurtenissen: alles wat de motor opschrijft en wat het verslag ervan maakt. beelden: waar iedereen staat, om de 97 tellen */
function afdruk(M, inv){
  const V = M.wedstrijd(inv), MO = V.MO, beeld = [];
  for (let f = 0; f < MO.n; f += 97){ for (let i = 0; i < 22; i++) beeld.push(rond(MO.PX[f * 22 + i], 10), rond(MO.PY[f * 22 + i], 10)); beeld.push(rond(MO.BX[f], 10), rond(MO.BY[f], 10), rond(MO.BH[f], 10), MO.HO[f]); }
  return { stand: MO.score.join("-") + (V.verlengd ? " nv" : ""), score: kenmerk(netjes([MO.score, MO.schoten, MO.opDoel, MO.xg, V.bezit, V.verlengd, MO.eindFit, MO.n])), gebeurtenissen: kenmerk(netjes([MO.ev.map(e => EV.map(k => e[k])), V.momenten.map(e => MOM.map(k => e[k]))])), beelden: kenmerk(beeld.join()) };
}
const metKop = o => o && o.versies ? o : { uitleg: "Kenmerken van vaste wedstrijden per motorversie. Gemaakt met: node server/test-clubbaas-motor.mjs --nieuw. Nooit met de hand aanpassen: een versie die live staat, moet altijd precies zo blijven spelen.", node: process.version, versies: {}, server: {} };
let vast = null; try { vast = existsSync(VAST) ? JSON.parse(readFileSync(VAST, "utf8")) : null; } catch (e){ console.log("test-clubbaas-vast.json is niet te lezen: " + e.message); process.exit(1); }
if (!vast && !heeft("--nieuw")){ console.log("test-clubbaas-vast.json ontbreekt. Maak het met: node server/test-clubbaas-motor.mjs --nieuw"); process.exit(1); }
vast = metKop(vast);
const anders = waarde("--motor") ? vereis(waarde("--motor")) : MOTOR, alleen = +waarde("--versie") || 0;
if (alleen && !vast.versies[alleen]){ console.log("versie " + alleen + " staat niet in test-clubbaas-vast.json"); process.exit(1); }
/* de nieuwste versie die de motor kan spelen; die mag al klaarstaan terwijl VERSIE nog de oude is */
const NIEUWST = MOTOR.NIEUWST || MOTOR.VERSIE;
let bij = [], gelijk = 0;
for (let v = MOTOR.OUDSTE; v <= NIEUWST; v++){
  if (alleen && v !== alleen) continue;
  const nieuw = Array.from({ length: VASTE }, (_, i) => afdruk(anders, Object.assign(invoer(i), { C, v }))), oud = vast.versies[v];
  if (!oud){
    if (heeft("--nieuw") && anders === MOTOR){ vast.versies[v] = nieuw; bij.push("versie " + v); } else klopt(false, "versie " + v + " heeft nog geen vaste wedstrijden: draai een keer met --nieuw");
    continue;
  }
  nieuw.forEach((x, i) => ["score", "gebeurtenissen", "beelden"].forEach(k => { if (klopt(oud[i] && oud[i][k] === x[k], "versie " + v + ", vaste wedstrijd " + (i + 1) + ": " + k + " veranderd (stand was " + (oud[i] || {}).stand + ", is " + x.stand + ")")) gelijk++; }));
}
/* een versie die niet meer bestaat, kan ook niet meer worden nagespeeld */
if (!alleen) Object.keys(vast.versies).forEach(v => klopt(+v >= MOTOR.OUDSTE && +v <= NIEUWST, "versie " + v + " staat bij de vaste wedstrijden, maar de motor speelt hem niet meer"));
console.log("vaste wedstrijden: versie " + (alleen || MOTOR.OUDSTE + " tot en met " + NIEUWST) + ", " + gelijk + " kenmerken gelijk (" + sec() + ")");

/* een nieuwe versie gaat pas aan als de aanroeper erom vraagt: zonder v speelt de motor VERSIE */
if (!alleen && anders === MOTOR){ const x = Object.assign(invoer(0), { C }), a = netjes(afdruk(MOTOR, x)); klopt(a === netjes(afdruk(MOTOR, Object.assign({}, x, { v: MOTOR.VERSIE }))), "zonder versie speelt de motor niet versie " + MOTOR.VERSIE); if (NIEUWST > MOTOR.VERSIE) klopt(a !== netjes(afdruk(MOTOR, Object.assign({}, x, { v: NIEUWST }))), "versie " + NIEUWST + " speelt hetzelfde als versie " + MOTOR.VERSIE); }

/* ---------- 2 en 3. de brug van de server, en twee keer hetzelfde ---------- */
const ROL = { KEE: "K", VER: "CV", MID: "CM", AAN: "SP" };
/* een club zoals de server hem kent (de momentopname) */
function club(naam, formatie, kw, zaad, extra){
  const r = reeks(zaad), pl = C.plekken(formatie), sp = (i, rol, pos) => ({ id: naam + i, naam: naam + " " + i, rol, pos, kw: Math.round(kw + (r() - 0.5) * 8), fitW: 80 + Math.floor(r() * 21) });
  return Object.assign({ id: naam, naam, formatie, stadion: 1, tr: { snelheid: 2, schieten: 2, passen: 2, verdedigen: 2, keepen: 2 }, tactiek: { stijl: "gebalanceerd", druk: "midden", via: "midden" },
    elf: pl.map((p, i) => sp(i, p.rol, p.pos)), bank: ["KEE", "VER", "MID", "MID", "AAN"].map((q, i) => sp(11 + i, ROL[q], q)) }, extra || {});
}
if (anders === MOTOR){
  const { speelMotor } = await import("./clubbaas.js");
  const A = () => club("Rood", "4-3-3", 71, 11, { specialisten: { aanvoerder: "Rood5", strafschop: "Rood9" }, focus: "aanval", eersteWissel: ["Rood15"], wedplan: { rust: { als: "achter", plan: "volgas" }, wissels: [{ m: 65, uit: "Rood7", in: "Rood13" }] } }), B = () => club("Blauw", "4-4-2", 70, 12, { geheim: true, tactiekUit: { stijl: "verdedigend", druk: "laag", via: "lang" }, nietWissel: ["Blauw4"] });
  const speel = (z, o) => { const x = speelMotor(A(), B(), z, C.REGELS.thuisVoordeel(3), o); return netjes([x.score, x.schoten, x.xg, x.bezit, x.elf, x.bank, x.tactiek, x.gespeeld, x.moeKost, x.motor, x.momenten.map(e => MOM.map(k => e[k]))]); };
  const een = [speel(77, { vorm: ["wwv", "vg"] }), speel(78, { verlenging: true })], twee = [speel(77, { vorm: ["wwv", "vg"] }), speel(78, { verlenging: true })];
  klopt(een[0] === twee[0] && een[1] === twee[1], "dezelfde invoer geeft een andere wedstrijd");
  klopt(een[0] !== een[1], "een ander zaad geeft dezelfde wedstrijd");
  const sl = een.map(kenmerk), v = MOTOR.VERSIE; vast.server = vast.server || {};
  if (vast.server[v]) sl.forEach((x, i) => klopt(vast.server[v][i] === x, "speelMotor maakt van dezelfde ploegen een andere wedstrijd (versie " + v + ", wedstrijd " + (i + 1) + "): de invoer voor de motor of C is veranderd"));
  else if (heeft("--nieuw")){ vast.server[v] = sl; bij.push("speelMotor van versie " + v); }
  else klopt(false, "speelMotor heeft voor versie " + v + " nog geen kenmerk: draai een keer met --nieuw");
  console.log("speelMotor: twee keer dezelfde invoer nagespeeld (" + sec() + ")");

  /* ---------- de training snelheid en schieten (versie 11): de vorige versies merken er niets van, en versie 11 wel ---------- */
  if (!alleen){
    const S = await import("./clubbaas.js"), w0 = MOTOR.wedstrijd, tr = (s, t) => ({ tr: { snelheid: s, schieten: t, passen: 2, verdedigen: 2, keepen: 2 } });
    const oud = speelMotor(A(), B(), 77, 0.04, {}); klopt(!("ts" in oud.motor.ploeg[0]) && !("tv" in oud.motor.ploeg[0]), "seizoen 1 stuurt de training snelheid en schieten apart mee");
    const v10 = o => netjes(MOTOR.wedstrijd(Object.assign(invoer(1), { C, v: 10, ploeg: [o, {}] })).MO.ev), v11 = o => netjes(MOTOR.wedstrijd(Object.assign(invoer(1), { C, v: 11, ploeg: [o, {}] })).MO.ev);
    klopt(v10({}) === v10({ ts: 1.4, tv: 1.4 }), "versie 10 speelt anders door ts en tv"); klopt(v11({}) === v11({ ts: 1, tv: 1 }) && v11({}) !== v11({ ts: 1.4 }) && v11({}) !== v11({ tv: 1.4 }), "versie 11 doet niets of te veel met ts en tv");
    const upd = C.updateAan; C.updateAan = () => true; S.testSeizoen(2);
    try {
      const x = speelMotor(A(), B(), 77, 0.04, {}); klopt(x.motor.v === NIEUWST && x.motor.ploeg.every(p => p.ts > 0 && p.tv > 0), "seizoen 2 stuurt snelheid en schieten niet mee");
      const na = w0({ C, formatie: x.formatie, tk: x.tactiek, zaad: x.motor.zaad, elf: x.elf, bank: x.bank, clubs: ["a", "b"], ploeg: x.motor.ploeg, verlenging: x.motor.verl, v: x.motor.v });
      klopt(na.MO.score.join() === x.score.join(), "de herhaling speelt in seizoen 2 een andere wedstrijd");
      /* gemeten over 400 wedstrijden, niveau 12 tegen 1: 53% winst en 23% verlies; bij gelijke ploegen allebei ongeveer 36% */
      if (!heeft("--vast") && !heeft("--nieuw")) for (const [naam, t] of [["snelheid", tr(12, 2)], ["schieten", tr(2, 12)]]){
        let win = 0, verlies = 0; for (let i = 0; i < 100; i++){ const k = i % 2, s = club("Snel", "4-3-3", 70, 2500 + i, t), z = club("Gewoon", "4-3-3", 70, 2900 + i), u = speelMotor(k ? z : s, k ? s : z, C.hash("tr:" + i), 0).score, d = u[k] - u[1 - k]; if (d > 0) win++; else if (d < 0) verlies++; }
        klopt(win >= verlies + 5, "training " + naam + " op niveau 12 helpt niet genoeg: " + win + " gewonnen, " + verlies + " verloren van de 100"); console.log("training " + naam + " op niveau 12: " + win + " gewonnen, " + verlies + " verloren van de 100 (" + sec() + ")");
      }
    } finally { C.updateAan = upd; S.testSeizoen(1); }
  }

  /* ---------- 4. de balans ---------- */
  if (!heeft("--vast") && !heeft("--nieuw")){
    /* over vier andere reeksen (1320 wedstrijden, versie 10) was het gemiddelde 2,76 goals en 30% gelijk; bij 300 wedstrijden is de
       toevallige afwijking ongeveer 0,1 goal, dus een nieuwe motorversie die net buiten de grens valt: eerst met meer zaden nameten */
    /* speelMotor speelt VERSIE; voor een versie die al klaarstaat geven we het nummer hier zelf aan de motor mee */
    const echt = MOTOR.wedstrijd;
    for (let vNu = MOTOR.VERSIE; vNu <= NIEUWST; vNu++){
      MOTOR.wedstrijd = o => echt(Object.assign({}, o, { v: vNu }));
      /* vanaf versie 11 met alle formaties: met deze vier alleen vallen er iets meer goals dan gemiddeld */
      const N = 300, F = vNu >= 11 ? Object.keys(C.FORMATIES) : ["4-3-3", "4-4-2", "4-2-3-1", "3-5-2"], F2 = i => vNu >= 11 ? F[(i * 5 + Math.floor(i / 13)) % F.length] : F[(i >> 2) % 4], tel = { goals: 0, xg: 0, gelijk: 0, thuis: 0, linie: {}, ver: 0, kopVer: 0, pen: 0 };
      for (let i = 0; i < N; i++){
        const x = speelMotor(club("Rood", F[i % F.length], 70, 50000 + i), club("Blauw", F2(i), 70, 90000 + i), C.hash("p" + i), C.REGELS.thuisVoordeel(1));
        tel.goals += x.score[0] + x.score[1]; tel.xg += x.xg[0] + x.xg[1]; if (x.score[0] === x.score[1]) tel.gelijk++; if (x.score[0] > x.score[1]) tel.thuis++;
        x.momenten.forEach(e => {
          if (e.pad && !e.blok){ const dx = Math.abs(e.pad[0][0] - (e.k ? 0 : 100)) * 1.05, dy = Math.abs(e.pad[0][1] - 50) * 0.68; if (e.kop && Math.hypot(dx, dy) > 20.5) tel.kopVer++; if (e.s === "goal" && (dx > 16.5 || dy > 20.16)) tel.ver++; if (e.sh === "pen") tel.pen++; }
          if (e.s === "goal"){ const q = x.elf[e.k][e.sp].pos; tel.linie[q] = (tel.linie[q] || 0) + 1; } });
      }
      const g = tel.goals / N, xg = tel.xg / N, d = 100 * tel.gelijk / N;
      klopt(g >= 2.5 && g <= 3.1, "versie " + vNu + ", doelpunten per wedstrijd: " + g.toFixed(2) + ", hoort tussen 2,5 en 3,1");
      klopt(d >= 21 && d <= 34, "versie " + vNu + ", gelijke spelen: " + d.toFixed(1) + "%, hoort tussen 21 en 34%");
      klopt(Math.abs(xg - g) <= 0.45, "verwachte goals " + xg.toFixed(2) + " passen niet bij de doelpunten " + g.toFixed(2));
      console.log("balans versie " + vNu + ": " + N + " gelijke wedstrijden, " + g.toFixed(2) + " goals, " + xg.toFixed(2) + " verwacht, " + d.toFixed(0) + "% gelijk, thuis wint " + (100 * tel.thuis / N).toFixed(0) + "% (" + sec() + ")");
      const deel = q => Math.round(100 * (tel.linie[q] || 0) / Math.max(1, tel.goals));
      if (vNu >= 11) klopt(deel("MID") >= 22 && deel("MID") <= 55, "goals van middenvelders: " + deel("MID") + "%, hoort in versie 11 tussen 22 en 55% (alle formaties samen; veel formaties hebben meer middenvelders dan aanvallers)");
      /* (versie 11) een kopbal van ver hoort niet voor te komen. Gemeten: ongeveer 19% van de goals van buiten de zestien en 0,28 strafschop per wedstrijd */
      /* (versie 11) na een steekbal schiet niemand van ver, ook niet bij de ploeg die het diepst staat en de meeste ruimte voor zich heeft */
      if (vNu >= 11){ let al = 0, ver = 0; const bus = C.PLANNEN.filter(p => p[0] === "bus")[0][3];
        for (let i = 0; i < 40; i++) MOTOR.wedstrijd({ C, zaad: C.hash("bus" + i), formatie: ["5-4-1", "4-3-3"], tk: [bus, {}], clubs: ["a", "b"], ploeg: [{}, {}], bank: [[], []], elf: ["5-4-1", "4-3-3"].map(f => C.plekken(f).map((p, j) => ({ naam: "S" + j, pos: p.pos, kw: 70, fit: 90, pf: 1 }))) }).MO.ev.forEach(e => { if (e.s === "schot" && e.uit && e.sh === "alleen"){ al++; if (e.gd > 20) ver++; } });
        klopt(al >= 30 && ver === 0, "steekballen bij Bus parkeren in 5-4-1: " + ver + " van de " + al + " schoten van meer dan 20 m"); }
      /* (versie 11) geen steekbal en geen voorgezette vrije trap naar iemand die al buitenspel staat, de keeper speelt niet kort uit met een
         tegenstander bij hem of bij de baan van de bal, en een strafschop of directe vrije trap heeft geen aangever */
      if (vNu >= 11){ let steek = 0, vrij = 0, mis = 0, kort = 0, vol = 0, aang = 0; const fm = Object.keys(C.FORMATIES), pl = C.PLANNEN.map(p => p[3]);
        for (let i = 0; i < 60; i++){
          const f2 = [fm[i % fm.length], fm[(i * 5 + 3) % fm.length]], V = MOTOR.wedstrijd({ C, zaad: C.hash("bsp" + i), formatie: f2, tk: [pl[i % pl.length], pl[(i * 2 + 1) % pl.length]], clubs: ["a", "b"], ploeg: [{}, {}], bank: [[], []], elf: f2.map(f => C.plekken(f).map((p, j) => ({ naam: "S" + j, pos: p.pos, kw: 70, fit: 90, pf: 1 }))) }), O = V.MO;
          V.kansen.forEach(x => { if ((x.sh === "pen" || (x.sh === "vrij" && !x.kop)) && x.as >= 0) aang++; });
          const plek = (b, k, j) => [O.PX[b * 22 + k * 11 + j] * 1.05, O.PY[b * 22 + k * 11 + j] * 0.68], diep = (k, x) => k ? 105 - x : x;
          O.ev.forEach((e, n) => {
            if (e.s !== "pass" || e.naar < 0) return; const b = Math.max(0, Math.round(e.t / 0.05) - 1), o = 1 - e.k, tegen = [];
            for (let j = 0; j < 11; j++) if (!(O.FL[b * 22 + o * 11 + j] & 8)) tegen.push([j, ...plek(b, o, j)]);
            const isSteek = n > 0 && O.ev[n - 1].s === "steek" && O.ev[n - 1].t === e.t && e.nk === e.k, isVrij = e.nk === e.k && e.hoog === 0.8 && !O.ev.slice(Math.max(0, n - 40), n).some(q => q.s === "hoek" && e.t - q.t < 6) && !O.ev.slice(n + 1, n + 3).some(q => q.s === "voorzet" && q.t === e.t);
            if (isSteek || isVrij){ if (isSteek) steek++; else vrij++; const l = tegen.map(q => diep(e.k, q[1])).sort((x, y) => y - x), grens = Math.max(l[1], diep(e.k, O.BX[b] * 1.05), 52.5); if (diep(e.k, plek(b, e.k, e.naar)[0]) > grens + 0.5) mis++; }
            const d = Math.hypot(e.x1 - e.x0, e.y1 - e.y0);
            if (f2[e.k] && C.plekken(f2[e.k])[e.i].pos === "KEE" && d < 34.5 && !e.hoog){ kort++; if (tegen.some(q => { const u = Math.max(0, Math.min(1, ((q[1] - e.x0) * (e.x1 - e.x0) + (q[2] - e.y0) * (e.y1 - e.y0)) / (d * d))); return q[0] > 0 && Math.hypot(q[1] - e.x0 - u * (e.x1 - e.x0), q[2] - e.y0 - u * (e.y1 - e.y0)) < 4.5; })) vol++; }
          });
        }
        klopt(steek >= 60 && vrij >= 40 && mis === 0, "passes naar buitenspel: " + mis + " bij " + steek + " steekballen en " + vrij + " vrije trappen");
        klopt(kort >= 200 && vol === 0, "de keeper speelt kort uit langs een tegenstander: " + vol + " van de " + kort + " keer"); klopt(aang === 0, "strafschoppen of directe vrije trappen met een aangever: " + aang); }
      if (vNu >= 11){ const v = 100 * tel.ver / tel.goals, p = tel.pen / N; klopt(tel.kopVer <= 6, "kopballen van meer dan 20 m: " + tel.kopVer + " in " + N + " wedstrijden"); klopt(v >= 12 && v <= 25, "goals van buiten de zestien: " + v.toFixed(0) + "%, hoort tussen 12 en 25%"); klopt(p <= 0.45, "strafschoppen per wedstrijd: " + p.toFixed(2)); console.log("versie " + vNu + ": " + v.toFixed(0) + "% van de goals van buiten de zestien, " + tel.kopVer + " kopballen van ver, " + p.toFixed(2) + " strafschop per wedstrijd"); }
      console.log("goals per linie: aanval " + deel("AAN") + "%, middenveld " + deel("MID") + "%, verdediging " + deel("VER") + "%");
      /* tien punten beter: om en om thuis en uit. Gemeten over 1500 wedstrijden per versie: 56% winst in versie 10; versie 11 zit rond 60%; bij 120 wedstrijden is de toevallige afwijking 4,5% */
      const M = 120; let win = 0, verlies = 0;
      for (let i = 0; i < M; i++){
        const s = club("Sterk", "4-3-3", 76, 1500 + i), z = club("Zwak", "4-3-3", 66, 1900 + i), k = i % 2, x = speelMotor(k ? z : s, k ? s : z, C.hash("sterk:" + i), C.REGELS.thuisVoordeel(1)).score, v2 = x[k] - x[1 - k];
        if (v2 > 0) win++; else if (v2 < 0) verlies++;
      }
      klopt(win >= 0.47 * M && win >= 2 * verlies, "versie " + vNu + ", een ploeg die tien punten beter is, wint " + win + " en verliest " + verlies + " van de " + M);
      console.log("tien punten beter: " + win + " gewonnen, " + (M - win - verlies) + " gelijk, " + verlies + " verloren van de " + M + " (" + sec() + ")");
    }
    MOTOR.wedstrijd = echt;
  }
}
if (bij.length && !fouten.length){
  const t = JSON.stringify(vast, null, 1).replace(/\n {4,}/g, " ").replace(/\n {3}(?=[}\]])/g, " ");
  writeFileSync(VAST, t + "\n"); console.log("bijgeschreven in test-clubbaas-vast.json: " + bij.join(", "));
}
if (fouten.length){
  console.log("Niet goed:\n- " + fouten.join("\n- "));
  if (vast.node && vast.node !== process.version) console.log("Let op: de kenmerken zijn gemaakt met Node " + vast.node + ", dit is " + process.version + ".");
  process.exit(1);
}
console.log("Motor: alles klopt (" + n + " controles)");
