/* Clubbaas: de Lentebeker, een toernooi in de voorjaarsvakantie (instellingen: C.LENTE in clubbaas-data.js).

   Alle clubs uit alle divisies worden geloot in poules. De nummers 1 en 2 gaan verder in de Lentebeker (goud), de nummers 3 en 4 in de Zilveren
   Lentebeker. Daarna is het winnen of eruit, met een vast schema. De finales zijn op 1 maart, vlak voor seizoen 2 begint.

   Dit is een eigen spoor naast de Kerstbeker: alles staat in lg.lente. De speelmomenten staan met hun tijd in lg.lente.stappen, dus de kalender
   van de competitie (C.volgendeWedstrijd) weet er niets van.

     lg.lente = { v, id, nr, t (geloot op), rang: { id: [divisie, plek, punten] } (de stand bij de loting), groepen: [{ naam, ids, rondes: [[[a, b, { s, dag, m, reg? }]]] }], later: [id], ko: null | { goud, zilver },
                  stappen: [{ t, s, i?, nog?, klaar? }], vsp, vspKlaar, klaar, eind: { goud: [id, id, id], zilver: [...], wed: { goud: [..], zilver: [..] }, sz, hulde } }
     eind.hulde = { goud: [1e, 2e, 3e], zilver: [1e] }, elk { club, s: topscorer van het toernooi, g: zijn goals, a: aanvoerder, r: wie er anders naast staat } of null
     s: p = poule (i = ronde), k = knock-out (nog = rondes tot de finale), v = zilveren finale en de twee troostfinales, f = de gouden finale
     ko.goud = { n, rondes: [[{ a, b, s, p, door, dag, m, vrij?, walk? }]], troost }

   Iedereen is topfit, een wedstrijd kost geen fitheid, en blessures en schorsingen tellen niet mee: anders verliest juist wie in de vakantie
   wel inlogt (de selectie van wie niet inlogt, blijft in zijn momentopname fit).

   L is het liga-object (Clubbaas), h zijn de bouwstenen uit clubbaas.js (LENTEHULP), zodat de bestanden niet naar elkaar verwijzen. */
import C from "../leermiddelen/clubbaas-data.js";
const R = C.REGELS, DAG = 864e5, UUR = 3600000;
const plusDag = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * DAG).toISOString().slice(0, 10);
const om = (d, u) => C.lokaal(d + "T" + u), laat = (a, b) => a > b ? a : b;
export const VOOR = 10 * 60000;          /* de zilveren finale en de troostfinales zijn tien minuten voor de gouden finale */
const TELAAT = 6 * UUR;                  /* is een stap later dan dit, dan krijgt alles wat nog moet een nieuwe tijd */
export const NAAM = { p: "Lentebeker", g: "Lentebeker", z: "Zilveren Lentebeker" };
export const rondesVoor = n => n < 2 ? 0 : Math.ceil(Math.log2(n));

/* ---------- rekenen ---------- */
/* vanaf de dag van C.LENTE.finale (1 maart) speelt er om 12.00 uur van alles: de competitie, de Klassenbeker en de Supercup. Een ronde van de Lentebeker
   is dan om 17.00 uur, of op een ander uur als de docent de Klassenbeker op dat uur zette */
const voorSeizoen = d => d < C.LENTE.finale.slice(0, 10);
const laatOp = d => { const l = ["17:00", "15:00", "19:00"].map(u => om(d, u)); return l.find(t => Math.abs(C.volgendeBeker(t - UUR) - t) >= UUR && Math.abs(C.volgendeWedstrijd(t - UUR) - t) >= UUR) || l[0]; };
const moment = d => voorSeizoen(d) ? om(d, "12:00") : laatOp(d);
/* n momenten op deze dagen: een per dag, en als het moet twee op een dag voor 1 maart. null: past niet */
function momenten(dagen, n){
  let kort = Math.max(0, n - dagen.length); if (kort > dagen.filter(voorSeizoen).length) return null;
  const t = []; dagen.forEach(d => { t.push(moment(d)); if (kort > 0 && voorSeizoen(d)){ t.push(om(d, "17:00")); kort--; } }); return t;
}
/* de kalender: drie poulerondes, dan nog R rondes (0 = finale). Rustdagen als het kan, en als het moet twee rondes op een dag. Is de finale na 1 maart, dan zijn
   de andere rondes toch in de vakantie als dat past: alleen de finale schuift op. null: past niet */
export function plan(startDag, finaleT, aantal){
  const fin = C.dagVan(finaleT), nodig = 3 + aantal - 1; let dagen = [], t; for (let d = startDag; d < fin; d = plusDag(d, 1)) dagen.push(d);
  const vroeg = dagen.filter(voorSeizoen); if (vroeg.length >= nodig) dagen = vroeg;
  if (dagen.length >= nodig){
    const na = dagen.slice(3), m = aantal - 1;
    while (na.length > m) na.splice(na.length >= 6 ? 0 : na.length === 5 ? 4 : na.length >= 3 ? 1 : 0, 1);
    t = dagen.slice(0, 3).concat(na).map(moment);
  } else { t = momenten(dagen, nodig); if (!t) return null; }
  return t.map((x, i) => i < 3 ? { t: x, s: "p", i } : { t: x, s: "k", nog: aantal - 1 - (i - 3) }).concat([{ t: finaleT - VOOR, s: "v" }, { t: finaleT, s: "f" }]);
}
/* zoveel rondes heeft de knock-out nodig met de clubs van nu, de finale meegeteld */
const nodigNu = x => { const G = x.groepen.length, z = x.groepen.reduce((a, g) => a + g.ids.length - 2, 0) + (x.later || []).length; return Math.max(rondesVoor(2 * G), rondesVoor(z)); };
/* de stappen zoals ze echt gespeeld worden. Bij de loting is er soms een ronde extra vrijgehouden voor wie later instapt (lenteLoten). Kwam er niemand,
   dan vervalt die en volgt de knock-out het gewone schema, als dat op dezelfde dagen past */
export function stappenNu(x){
  const k = x.stappen.filter(s => s.s === "k"), R = nodigNu(x), weg = k.length - (R - 1); if (x.ko || weg <= 0) return x.stappen;
  const p = x.stappen.filter(s => s.s === "p"), rest = x.stappen.filter(s => s.s !== "p" && s.s !== "k"), np = plan(C.dagVan(p[0].t), rest[rest.length - 1].t, R) || [], nk = np.filter(s => s.s === "k");
  return p.concat(p.every((s, i) => np[i] && np[i].t === s.t) && nk.every(s => k.some(q => q.t === s.t)) ? nk : k.slice(weg), rest);
}
/* wat nog niet gespeeld is opnieuw indelen, vanaf het eerstvolgende moment. De finale blijft staan als het past. Anders is er elke dag om 17.00 uur
   een ronde (nooit tegelijk met de competitie of een bekerronde om 12.00 uur) en schuift de finale mee */
export function herplan(x, nu, finaleT){
  const voor = x.stappen.filter(s => !s.klaar && (s.s === "p" || s.s === "k")), v = x.stappen.find(s => s.s === "v"), f = x.stappen.find(s => s.s === "f");
  const eerste = u => { const d = C.dagVan(nu); return om(d, u) > nu + 2 * VOOR ? d : plusDag(d, 1); };
  const dagen = []; for (let d = eerste("12:00"); d < C.dagVan(finaleT); d = plusDag(d, 1)) dagen.push(d);
  const t = finaleT - VOOR > nu && momenten(dagen, voor.length);
  if (t) voor.forEach((s, i) => { s.t = t[i]; });
  else {
    let d = eerste("17:00"); voor.forEach(s => { s.t = laatOp(d); d = plusDag(d, 1); });
    finaleT = laatOp(d);
  }
  if (v && !v.klaar) v.t = finaleT - VOOR; if (f && !f.klaar) f.t = finaleT;
}
/* de loting: potten naar kwaliteit, als een slang over de poules (zoals bij de Kerstbeker) */
export function loot(clubs, zaad, naam){
  const l = clubs.slice().sort((a, b) => b.kw - a.kw || (a.id < b.id ? -1 : 1)), G = Math.ceil(l.length / 4), groepen = Array.from({ length: G }, (_, g) => ({ naam: naam(g), ids: [] })), r = C.rng(C.hash(zaad));
  for (let p = 0; p * G < l.length; p++){
    const pot = l.slice(p * G, p * G + G); for (let i = pot.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [pot[i], pot[j]] = [pot[j], pot[i]]; }
    pot.forEach((x, i) => groepen[p % 2 ? G - 1 - i : i].ids.push(x.id));
  }
  groepen.forEach(zetRondes); return groepen;
}
function zetRondes(g){ const n = g.ids.length; g.rondes = C.schema(n + n % 2).slice(0, 3).map(r => r.filter(w => w[0] < n && w[1] < n).map(w => [g.ids[w[0]], g.ids[w[1]]])); }
/* na de loting ingestapt: een vrije plek in een poule van drie (voor de eerste poulewedstrijd), anders straks in de zilveren beker. Het aantal dagen
   ligt na de loting vast, dus zilver heeft een grens. Is die bereikt, dan kijkt de club dit keer mee (null) */
export const plekZilver = x => 2 ** (1 + x.stappen.filter(s => s.s === "k").length) - x.groepen.reduce((a, g) => a + g.ids.length - 2, 0) - (x.later || []).length;
export function erbij(x, id, begonnen){
  if (plekZilver(x) < 1) return null;
  const g = !begonnen && x.groepen.find(q => q.ids.length === 3); if (g){ g.ids.push(id); zetRondes(g); return g.naam; }
  (x.later = x.later || []).push(id); return "";
}
/* de stand komt altijd uit de uitslagen: zo kan hij er nooit van afwijken */
export function stand(g){
  const st = {}; g.ids.forEach(id => { st[id] = { id, g: 0, w: 0, gl: 0, v: 0, dv: 0, dt: 0, p: 0 }; });
  g.rondes.forEach(r => r.forEach(w => { if (!w[2]) return; [0, 1].forEach(z => { const q = st[w[z]], a = w[2].s[z], b = w[2].s[1 - z]; q.g++; q.dv += a; q.dt += b; if (a > b){ q.w++; q.p += 3; } else if (a === b){ q.gl++; q.p++; } else q.v++; }); }));
  return Object.values(st).sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv || (a.id < b.id ? -1 : 1));
}
/* goud en zilver: eerst op plek in de poule, dan per wedstrijd punten, saldo en goals (er zijn poules van drie en van vier) */
const volgorde = (a, b) => a.plek - b.plek || b.p / (b.g || 1) - a.p / (a.g || 1) || (b.dv - b.dt) / (b.g || 1) - (a.dv - a.dt) / (a.g || 1) || b.dv / (b.g || 1) - a.dv / (a.g || 1) || (a.id < b.id ? -1 : 1);
function plaatsen(m){ let l = [1]; while (l.length < m){ const s = l.length * 2 + 1; l = l.flatMap(x => [x, s - x]); } return l; }
export function verdeel(x){
  const alle = x.groepen.flatMap(g => stand(g).map((q, i) => Object.assign(q, { plek: i + 1, poule: g.naam })));
  return { goud: schema(alle.filter(q => q.plek <= 2)), zilver: schema(alle.filter(q => q.plek > 2).concat((x.later || []).map(id => ({ id, plek: 9, poule: "", p: 0, g: 0, dv: 0, dt: 0 })))) };
}
/* het schema: vrije plekken voor de besten, en twee clubs uit dezelfde poule in verschillende helften */
export function schema(lijst){
  const l = lijst.slice().sort(volgorde), n = l.length; if (n < 2) return { rondes: [], n };
  const m = 2 ** rondesVoor(n), pos = plaatsen(m), helft = nr => pos.indexOf(nr) < m / 2 ? 0 : 1;
  const maat = i => l.findIndex((q, j) => j !== i && q.poule && q.poule === l[i].poule), fout = i => { const j = maat(i); return j >= 0 && helft(i + 1) === helft(j + 1); };
  if (n > 2) for (let i = 0; i < n; i++) if (l[i].plek % 2 === 0 && fout(i)){
    /* ruil met een club die even hoog eindigde: eerst een ruil die er twee goed maakt, anders een die er geen kapot maakt */
    const kan = []; for (let j = 0; j < n; j++) if (j !== i && l[j].plek === l[i].plek && helft(j + 1) !== helft(i + 1)) kan.push(j);
    kan.sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
    const ruil = j => { [l[i], l[j]] = [l[j], l[i]]; };
    let klaar = false; for (const eis of [2, 1]){ for (const j of kan){ const was = +fout(i) + +fout(j); ruil(j); if (was - (+fout(i) + +fout(j)) >= eis){ klaar = true; break; } ruil(j); } if (klaar) break; }
  }
  const eerste = []; for (let i = 0; i < m; i += 2){ const a = l[pos[i] - 1], b = l[pos[i + 1] - 1]; eerste.push(b ? { a: a.id, b: b.id } : { a: a.id, b: null, door: a.id, vrij: 1 }); }
  return { n, rondes: [eerste] };
}
/* de volgende ronde uit de winnaars; na de halve finales ook de wedstrijd om de derde plek */
export function volgende(ko){
  const r = ko.rondes[ko.rondes.length - 1]; if (!r || r.length < 2) return false;
  const v = [], d = r.map(w => w.door || null), duel = (a, b) => a && b ? { a, b } : { a: a || b, b: null, door: a || b, vrij: 1 };
  for (let i = 0; i < d.length; i += 2) v.push(duel(d[i], d[i + 1]));
  if (r.length === 2){ const uit = r.filter(w => w.a && w.b && w.door).map(w => w.door === w.a ? w.b : w.a); if (uit.length) ko.troost = duel(uit[0], uit[1] || null); }
  ko.rondes.push(v); return true;
}
export const rondeNaam = (ko, r) => { const w = ko.rondes[r]; return r === 0 && w.some(x => x.vrij) ? "tussenronde" : C.bekerRonde(w.length * 2, r); };
/* hoeveel rondes de laatste ronde van dit schema van de finale af zit */
const nogVan = ko => rondesVoor(ko.n) - ko.rondes.length;

/* wie er speelt: de basis die de leerling zelf koos, iedereen topfit. Een huurspeler alleen als de liga zegt dat de huur nog loopt, en wie op de
   academie zit niet. Op een lege plek komt wie daar het best past. s = de momentopname van een club */
export function lenteElf(s, magHuur, nu){
  const top = x => { const y = Object.assign({}, x, { fit: 100, fitT: 0, fitW: 100 }); delete y.bl; delete y.ht; return y; };
  const sel = (s.selectie && s.selectie.length >= 11 ? s.selectie : (s.elf || []).concat(s.bank || [])).filter(x => (!(x.huur || x.ht) || magHuur(x.naam)) && !(x.ac > nu)).map(top);
  const per = {}; sel.forEach(x => { per[x.id] = x; }); const eigen = (s.eigen || []).length === 11 ? s.eigen : (s.elf || []).map(x => x.id), pl = C.plekken(s.formatie), had = new Set(eigen.filter(id => per[id]));
  const elf = pl.map((p, i) => { if (per[eigen[i]]) return per[eigen[i]]; const k = sel.filter(x => !had.has(x.id)).sort((a, b) => C.pasBij(b.rol, p.rol, p.pos) * b.kw - C.pasBij(a.rol, p.rol, p.pos) * a.kw)[0]; if (k) had.add(k.id); return k; });
  if (elf.some(x => !x) || new Set(elf.map(x => x.id)).size !== 11) return null;
  return Object.assign({}, s, { elf, bank: sel.filter(x => !had.has(x.id)).sort((a, b) => b.kw - a.kw).slice(0, 6) });
}

/* ---------- waar staan we? ---------- */
export const lenteUit = () => C.lenteT("loting") === Infinity;
/* loopt er een Lentebeker die nog niet klaar is? */
export const loopt = lg => !!lg.lente && !lg.lente.klaar && !lenteUit();
export const lenteStap = lg => loopt(lg) && lg.lente.stappen.find(s => !s.klaar) || null;
/* de paren van een stap: [{ a, b, m, soort, w }]. soort: p, g (goud), z (zilver), tg en tz (troostfinales). m is het nummer van de wedstrijd op die dag */
export function lenteParen(x, st){
  const uit = [];
  if (st.s === "p") x.groepen.forEach(g => (g.rondes[st.i] || []).forEach(w => uit.push({ a: w[0], b: w[1], m: uit.length, soort: "p", w, groep: g.naam })));
  else if (x.ko){
    const erin = (ko, soort, van) => ko.rondes.length && nogVan(ko) === (st.nog || 0) && ko.rondes[ko.rondes.length - 1].forEach((w, i) => { if (!w.vrij) uit.push({ a: w.a, b: w.b, m: van + i, soort, w }); });
    const troost = (ko, soort, m) => { const w = ko.troost; if (w && !w.vrij && !nogVan(ko)) uit.push({ a: w.a, b: w.b, m, soort, w }); };
    if (st.s !== "v") erin(x.ko.goud, "g", 0);
    if (st.s !== "f") erin(x.ko.zilver, "z", 100);
    if (st.s === "v"){ troost(x.ko.goud, "tg", 190); troost(x.ko.zilver, "tz", 191); }
  }
  return uit.filter(w => !(w.soort === "p" ? w.w[2] : w.w.door));
}
const beker = soort => /z/.test(soort) ? "zilver" : "goud";
export function naamVan(x, st, w){ return w.soort === "p" ? "poule " + w.groep + ", ronde " + (st.i + 1) : /^t/.test(w.soort) ? "troostfinale" : rondeNaam(x.ko[beker(w.soort)], x.ko[beker(w.soort)].rondes.length - 1); }
export const thuis = (st, A) => st.s === "v" || st.s === "f" ? 0 : R.thuisVoordeel(A.stadion || 1);   /* de finales zijn op neutraal terrein */
export function dagSleutel(lg, st){
  const x = new Date(st.t + C.verschil(st.t)), twee = n => String(n).padStart(2, "0"); let d = C.dagVan(st.t) + "-l" + twee(x.getUTCHours()) + twee(x.getUTCMinutes());
  while ((lg.bekerDagen || []).indexOf(d) >= 0) d += "x"; return d;   /* alleen lokaal, bij twee keer hetzelfde toernooi */
}
export const zaad = (dag, m) => C.hash(dag + ":lente:" + m);
/* een club zoals hij in de Lentebeker speelt, of null als hij gestopt is */
export async function lenteClub(L, id, nu){
  const s = await L.ctx.storage.get("snap:" + id); if (!s) return null;
  const huur = L.lg.huur || [], e = lenteElf(s, naam => huur.some(h => h.naar === id && h.speler && h.speler.naam === naam && h.tot > nu), nu); if (e) return e;
  const v = await L.snapVan(id); (v.elf || []).concat(v.bank || []).forEach(p => { p.fit = p.fitW = 100; p.fitT = 0; }); return v;
}
/* het moment dat nu open staat (voor de klok), het eerstvolgende moment waarvoor de wekker moet gaan, en de momenten met een melding vooraf */
export function lenteOpen(lg, nu){ const st = lenteStap(lg); return st && st.t <= nu + 61000 ? [st.t] : []; }
export function lenteWek(lg, nu){
  const st = lenteStap(lg), t = C.lenteT("loting");
  /* ook tien minuten ervoor: dan begint het vooraf uitrekenen */
  if (st) return st.t - VOOR > nu ? st.t - VOOR : st.t > nu ? st.t : Infinity;
  if (lg.lente && lg.lente.id === C.LENTE.id) return Infinity;
  return t > nu ? t : nu - t < 3 * UUR ? nu + VOOR : Infinity;   /* lukte de loting niet, dan een paar keer opnieuw */
}
/* een melding vooraf: de drie poulerondes, de eerste knock-outronde en de gouden finale. Meer niet: een melding "je speelt vandaag" in een latere
   ronde verklapt dat je vorige wedstrijd gewonnen is */
const eersteK = x => x.stappen.find(s => s.s === "k") || {};
export function meldStap(lg, soort){ return loopt(lg) && lg.lente.stappen.find(s => !s.klaar && (soort === "lentef" ? s.s === "f" : s.s === "p" || s === eersteK(lg.lente))) || null; }
export const meldTijden = lg => loopt(lg) ? lg.lente.stappen.filter(s => !s.klaar && (s.s === "p" || s.s === "f" || s === eersteK(lg.lente))).map(s => s.t) : [];
/* handel met klasgenoten dicht: van de loting tot de finale, en nooit langer dan tot de dag en tijd van C.LENTE.finale */
export function handelDicht(lg, nu){ const x = lg.lente; return loopt(lg) && !x.test && nu < Math.min(x.stappen[x.stappen.length - 1].t, C.lokaal(C.LENTE.finale)); }

/* ---------- de beurt van de wekker ---------- */
/* een beurt tegelijk: anders speelt een tweede wekker dezelfde stap nog eens */
export async function lenteBeurt(L, nu, h, dwing){
  if (L.lenteBezig) return false; L.lenteBezig = true;
  try { return await beurt(L, nu, h, dwing); } finally { L.lenteBezig = false; }
}
async function beurt(L, nu, h, dwing){
  const lg = L.lg; if (!lg || (lenteUit() && !dwing)) return false;
  if (!dwing && nu >= C.lenteT("loting") && !(lg.lente && lg.lente.id === C.LENTE.id)) await lenteLoten(L, nu, h);
  const x = lg.lente; if (!x || x.klaar) return false;
  let st = x.stappen.find(s => !s.klaar); if (!st) return false;
  if (!dwing && nu - st.t > TELAAT){ x.stappen = stappenNu(x); herplan(x, nu, C.lenteT("finale")); await L.bewaarLiga(); st = x.stappen.find(s => !s.klaar); }
  if (!dwing && st.t > nu) return false;
  await instappers(L, nu); await spelen(L, nu, h, lg.lente.stappen.indexOf(lg.lente.stappen.find(s => !s.klaar))); return true;
}
/* de eerste dag van de poules: niet voor C.LENTE.start, na de loting, en na de laatste speeldag van seizoen 1 (of de play-offs) */
function startDag(L, nu, finale, loting){
  const lg = L.lg, fin = C.dagVan(finale); let d = laat(C.LENTE.start, plusDag(C.dagVan(loting || nu), 1));
  let nog = lg.playoff && !lg.playoff.klaar ? 1 : lg.seizoen === 1 ? Math.max(0, L.rondes() - (lg.ronde || 0)) : 0;
  for (let t = nu; nog > 0; nog--){ t = C.volgendeWedstrijd(t + 60000); if (C.dagVan(t) >= fin) break; d = laat(d, plusDag(C.dagVan(t), 1)); }
  return d;
}
const knock = n => { const G = Math.ceil(n / 4); return Math.max(rondesVoor(2 * G), rondesVoor(n - 2 * G)); };
const aantalClubs = lg => Object.values(lg.divs).reduce((a, d) => a + d.clubs.length, 0);
/* voor de loting: de dagen zoals ze nu worden, voor de uitleg op de pagina: [[tijd, soort]]. Niets als er niets aangekondigd is of als het niet past */
export function lentePlan(L, nu){
  const lg = L.lg, lt = C.lenteT("loting"), fin = C.lenteT("finale"), n = aantalClubs(lg); if (lt === Infinity || lt <= nu || !C.lenteAan(nu) || (lg.lente && lg.lente.id === C.LENTE.id) || n < C.LENTE.min) return undefined;
  const st = plan(startDag(L, nu, fin, lt), fin, knock(n)); return st ? st.map(s => [s.t, s.s]) : undefined;
}
/* past het schema met deze loting en finale? "" of de reden waarom niet */
export function lentePast(L, loting, finale, nu){
  const n = aantalClubs(L.lg), van = startDag(L, nu, finale, loting);
  if (n < C.LENTE.min) return "er zijn te weinig clubs: minstens " + C.LENTE.min;
  return plan(van, finale, knock(n)) ? "" : "met " + n + " clubs past het toernooi dan niet meer voor de finale";
}
/* waar elke club stond: in het seizoen dat net klaar is, of in het seizoen dat nog loopt. Voor de balletjes bij de loting */
function rang(L){
  const lg = L.lg, uit = {}, e = !lg.ronde && (lg.einden || []).find(q => q.seizoen === lg.seizoen - 1);
  if (e) Object.keys(e.per || {}).forEach(id => { const q = e.per[id]; uit[id] = [+q.div, q.plek, q.p || 0]; });
  else if (lg.ronde) for (const k of Object.keys(lg.divs)){
    const d = lg.divs[k], st = Object.assign({}, d.botSt, d.st), l = Object.keys(st).sort((a, b) => st[b].p - st[a].p || (st[b].dv - st[b].dt) - (st[a].dv - st[a].dt) || st[b].dv - st[a].dv);
    d.clubs.forEach(id => { const i = l.indexOf(id); if (i >= 0) uit[id] = [+k, i + 1, st[id].p || 0]; });
  }
  return uit;
}
export async function lenteLoten(L, nu, h, test){
  const lg = L.lg, clubs = [], fin = test ? nu + 14 * DAG : C.lenteT("finale"); if (!test && nu > fin - 2 * DAG) return null;
  for (const k of Object.keys(lg.divs)) for (const id of lg.divs[k].clubs){ const s = await L.ctx.storage.get("snap:" + id); if (s) clubs.push({ id, kw: s.kw || 50 }); }
  if (clubs.length < C.LENTE.min) return null;
  const van = test ? plusDag(C.dagVan(nu), 1) : startDag(L, nu, fin), G = Math.ceil(clubs.length / 4), RR = knock(clubs.length); let stappen = plan(van, fin, RR);
  /* (bijna) geen plek in de zilveren beker voor wie na de loting een club begint? Dan een ronde extra vrijhouden, als er een dag voor is. Zie stappenNu */
  if (stappen && 2 ** RR - (clubs.length - 2 * G) < 8){ const meer = plan(van, fin, RR + 1); if (meer && new Set(meer.slice(0, -2).map(s => C.dagVan(s.t))).size === meer.length - 2) stappen = meer; }
  if (!stappen){ console.warn("clubbaas: de Lentebeker past niet meer voor de finale"); return null; }
  const oud = lg.lente && lg.lente.klaar ? { nr: lg.lente.nr, eind: lg.lente.eind } : null, nr = ((lg.lente && lg.lente.nr) || 0) + 1;
  if (oud && !lg.lente.test) lg.lenteOud = (lg.lenteOud || []).concat([oud]);
  lg.lente = { v: 1, id: C.LENTE.id, nr: test ? nr : (lg.lenteOud || []).length + 1, t: nu, test: test ? 1 : undefined, groepen: loot(clubs, "lente:" + C.LENTE.id + (test ? ":" + nr : ""), h.pouleNaam), later: [], ko: null, stappen, vsp: {}, rang: rang(L) };
  await L.bewaarLiga();
  try { await lotingKrant(L, nu); await L.nieuwsOveral("beker", "De loting van de Lentebeker is klaar. De poules staan bij Competitie, onder Beker."); } catch (e){ console.warn("clubbaas: krant bij de loting van de Lentebeker mislukt", e && e.message); }
  return lg.lente;
}
/* wie na de loting een club begon, krijgt een plek zolang de poules nog bezig zijn */
export async function instappers(L, nu){
  const lg = L.lg, x = lg.lente; if (!loopt(lg) || x.ko) return false;
  const in_ = new Set(x.groepen.flatMap(g => g.ids).concat(x.later || [])); let anders = false;
  for (const k of Object.keys(lg.divs)) for (const id of lg.divs[k].clubs){
    if (in_.has(id) || plekZilver(x) < 1 || !(await L.ctx.storage.get("snap:" + id))) continue;
    erbij(x, id, !!x.stappen[0].klaar || nu >= x.stappen[0].t); in_.add(id); anders = true;
  }
  if (anders) await L.bewaarLiga(); return anders;
}

/* een stap spelen. Alles gebeurt in een kopie van lg.lente en gaat in een keer de opslag in: gaat er iets mis, dan is er niets half gespeeld */
async function spelen(L, nu, h, ix){
  const lg = L.lg, x = structuredClone(lg.lente), st = x.stappen[ix], dag = dagSleutel(lg, st), res = {}, weds = [], paren = lenteParen(x, st), finale = st.s === "v" || st.s === "f";
  for (const w of paren){
    const A = w.a ? await lenteClub(L, w.a, nu) : null, B = w.b ? await lenteClub(L, w.b, nu) : null, poule = w.soort === "p", rn = naamVan(x, st, w), kant = beker(w.soort) === "zilver" ? "z" : "g", nog = /^t/.test(w.soort) ? 1 : st.nog || 0;
    const kop = { beker: true, lente: poule ? "p" : kant, nr: x.nr, rondeNaam: rn, ronde: poule ? st.i + 1 : 4 + x.ko[beker(w.soort)].rondes.length - 1, poule, troost: /^t/.test(w.soort) ? true : undefined };
    if (!A || !B){
      /* een club die gestopt is: in de poule wint de ander met 3-0, in de knock-out gaat de ander door */
      const z = A ? 0 : B ? 1 : -1, id = [w.a, w.b][z];
      if (poule) w.w[2] = { s: z < 0 ? [0, 0] : z ? [0, 3] : [3, 0], dag: "", m: w.m, reg: 1 }; else { w.w.door = z < 0 ? null : id; w.w.walk = 1; if (z < 0) w.w.vrij = 1; }
      if (id) res[id] = Object.assign({}, kop, { walk: true, door: poule ? undefined : true, u: "w", munten: poule ? R.kerstMunten("w", 0) : R.lenteMunten(kant, true, nog, 0), t: nu, moe: {} });
      continue;
    }
    const sim = h.speel(A, B, zaad(dag, w.m), thuis(st, A)); let winst = sim.score[0] > sim.score[1] ? 0 : sim.score[0] < sim.score[1] ? 1 : -1;
    if (!poule && winst < 0){ sim.pens = h.strafschoppen(A, B, C.hash(dag + ":lpens:" + w.m)); winst = sim.pens.stand[0] > sim.pens.stand[1] ? 0 : 1; }
    await L.ctx.storage.put("wed:" + dag + ":0:" + w.m, { dag, div: 0, beker: true, lente: kop.lente, rondeNaam: rn, ronde: kop.ronde, gespeeld: nu, thuis: h.kopVan(A), uit: h.kopVan(B), ids: [A.id, B.id], sim });
    if (poule) w.w[2] = { s: sim.score, dag, m: w.m }; else { Object.assign(w.w, { s: sim.score, door: winst ? w.b : w.a, dag, m: w.m }); if (sim.pens) w.w.p = sim.pens.stand; }
    weds.push({ A, B, sim, m: w.m, soort: w.soort, rondeNaam: rn, ko: !poule, winst });
    [A, B].forEach((c, z) => {
      const t2 = z ? A : B, voor = sim.score[z], tegen = sim.score[1 - z], u = poule ? (voor > tegen ? "w" : voor === tegen ? "g" : "v") : winst === z ? "w" : "v", moe = {};
      Object.keys(sim.gespeeld[z]).forEach(id => { moe[id] = 0; });   /* niemand wordt moe; de sleutel zegt wie er speelde (talenten groeien daarvan) */
      res[c.id] = Object.assign({}, kop, { m: w.m, div: 0, thuis: z === 0, tegen: t2.naam, voor, tegenGoals: tegen, pens: sim.pens ? [sim.pens.stand[z], sim.pens.stand[1 - z]] : null, u, door: poule ? undefined : winst === z,
        munten: poule ? R.kerstMunten(u, voor) : R.lenteMunten(kant, winst === z, nog, voor), t: nu, moe, sp: h.spelerCijfers(sim, A, B)[z], tk: { k1: t2.k1, k2: t2.k2, logo: t2.logo, vorm: t2.vorm, letters: t2.letters, emb: t2.emb } });
    });
  }
  st.klaar = nu;
  if (st.s === "p" && st.i === 2) { x.stappen = stappenNu(x); x.ko = verdeel(x); }
  else if (st.s === "k") [x.ko.goud, x.ko.zilver].forEach(ko => { if (nogVan(ko) === st.nog) volgende(ko); });
  /* de prijzen van een beker, zodra de finale gespeeld is */
  const klaar = st.s === "v" ? "zilver" : st.s === "f" ? "goud" : "";
  if (finale){
    const ko = x.ko[klaar], f = (ko.rondes[ko.rondes.length - 1] || [])[0] || {}, tr = ko.troost || {}, e = x.eind = x.eind || { wed: {} };
    e[klaar] = [f.door || null, f.door && f.b ? (f.door === f.a ? f.b : f.a) : null, tr.door || null]; e.wed[klaar] = [f, f, tr].map(w => w.dag ? { dag: w.dag, m: w.m } : null); e.sz = Math.max(e.sz || 0, lg.seizoen);
    /* de munten van plek drie van goud komen bij de troostfinale (tien minuten eerder), die van de andere plekken bij de finale */
    const prijs = (id, k, plek) => { if (!id) return; res[id] = res[id] || { beker: true, lente: k, nr: x.nr, rondeNaam: plek === 3 ? "troostfinale" : "finale", ronde: 4, walk: true, door: true, u: "w", munten: 0, t: nu, moe: {} }; res[id].lplek = plek; res[id].munten += R.lentePrijs[k][plek - 1]; };
    e[klaar].slice(0, 2).forEach((id, i) => prijs(id, klaar[0], i + 1));
    if (st.s === "v"){ prijs(e.zilver[2], "z", 3); prijs((x.ko.goud.troost || {}).door, "g", 3); }
    else { x.klaar = nu; try { e.hulde = await maakHulde(L, x, h); } catch (f2){ console.warn("clubbaas: huldiging van de Lentebeker mislukt", f2 && f2.message); } }
  }
  /* is deze stap intussen al gespeeld? Dan telt die uitslag */
  if (lg.lente.stappen[ix].klaar || (lg.bekerDagen || []).indexOf(dag) >= 0) return;
  await L.bresZet(dag, res);
  /* vanaf hier in een keer: de uitslag, de dag en de stap */
  lg.lente = x; lg.bekerDagen = lg.bekerDagen || []; lg.bekerDagen.push(dag); const oud = lg.bekerDagen.length > 40 ? lg.bekerDagen.shift() : "";
  weds.filter(w => !/^t/.test(w.soort)).forEach(w => L.bordBeker(dag, w.m, w.A, w.B, NAAM[w.soort], w.rondeNaam, nu));
  L.vies = false; await L.bewaarLiga(); if (oud) await L.bresZet(oud, null);
  if (st.s === "p" && st.i === 2) try { await vspAfrekenen(L, x); } catch (e){ console.warn("clubbaas: voorspellingen van de Lentebeker afrekenen mislukt", e && e.message); }
  try { await rondeKrant(L, x, st, dag, weds, klaar, h); } catch (e){ console.warn("clubbaas: krant van de Lentebeker mislukt", e && e.message); }
  /* het digibord kiest wat het laatst binnenkwam: de wedstrijd zelf, niet het verslag (de kop daarvan verklapt de uitslag) */
  if (lg.bordBeker && lg.bordBeker.dag === dag){ lg.bordBeker.t = Date.now() + 100; await L.bewaarLiga(); }
}
/* alle wedstrijden van een club in dit toernooi: { dag, m, z (0 thuis), s, p, tegen, soort, ronde, won }. Zonder te spelen gewonnen telt niet mee */
export function wedsVan(x, id){
  const uit = [], op = (a, b, w, soort, ronde) => { if ((a === id || b === id) && w && w.dag) uit.push({ dag: w.dag, m: w.m, z: a === id ? 0 : 1, s: w.s, p: w.p, tegen: a === id ? b : a, soort, ronde, won: w.door ? w.door === id : w.s[a === id ? 0 : 1] > w.s[a === id ? 1 : 0] }); };
  x.groepen.forEach(g => g.rondes.forEach(r => r.forEach(w => op(w[0], w[1], w[2], "p", ""))));
  if (x.ko) for (const k of ["goud", "zilver"]){ x.ko[k].rondes.forEach((r, i) => r.forEach(w => op(w.a, w.b, w, k, rondeNaam(x.ko[k], i)))); if (x.ko[k].troost) op(x.ko[k].troost.a, x.ko[k].troost.b, x.ko[k].troost, k, "troostfinale"); }
  return uit;
}
/* wie er op het podium staan: van elke club de topscorer van dit toernooi en de aanvoerder. Koos de club geen aanvoerder, dan de tweede topscorer */
async function maakHulde(L, x, h){
  const van = async id => {
    const s = id && await L.snapVan(id); if (!s) return null; const per = {};
    for (const w of wedsVan(x, id)){ const v = await L.ctx.storage.get("wed:" + w.dag + ":0:" + w.m); ((v && v.sim.momenten) || []).forEach(q => { if (q.s === "goal" && q.k === w.z && q.naam) per[q.naam] = (per[q.naam] || 0) + 1; }); }
    const top = Object.keys(per).sort((a, b) => per[b] - per[a] || (a < b ? -1 : 1)), sel = (s.elf || []).concat(s.selectie || s.bank || []), cap = ((s.specialisten || {}).aanvoerder && sel.find(q => q.id === s.specialisten.aanvoerder) || {}).naam || "";
    return { club: h.kopVan(s), s: top[0] || "", g: per[top[0]] || 0, a: cap, r: top[1] || ((s.elf || []).find(q => q.naam !== top[0]) || {}).naam || "" };
  };
  const uit = { goud: [], zilver: [] }; for (const i of [0, 1, 2]) uit.goud.push(await van(x.eind.goud[i])); uit.zilver.push(await van(x.eind.zilver[0])); return uit;
}
/* de voorspelde poules: munten per poule waarvan de nummers 1 en 2 kloppen */
async function vspAfrekenen(L, x){
  if (x.vspKlaar) return; x.vspKlaar = 1; await L.bewaarLiga();
  const top = {}; x.groepen.forEach(g => { top[g.naam] = stand(g).slice(0, 2).map(q => q.id); });
  for (const id of Object.keys(x.vsp || {})){
    const mijn = x.vsp[id], l = Object.keys(mijn).filter(n => top[n]); if (!l.length) continue;
    const goed = l.filter(n => mijn[n][0] === top[n][0] && mijn[n][1] === top[n][1]).length;
    /* dezelfde soort als bij de Kerstbeker, zodat ook een oudere versie van de club de munten uitbetaalt */
    await L.meld(id, { s: "kerstvoorspeld", lente: 1, goed, van: l.length, munten: goed * R.kerstPoule });
  }
}
export const vspOpen = (lg, nu) => loopt(lg) && !lg.lente.stappen[0].klaar && nu < lg.lente.stappen[0].t;
/* een poule voorspellen: a en b zijn de plek van de club in g.ids. Hooguit R.lenteVsp poules */
export function voorspel(lg, o, nu){
  const x = lg.lente, id = String(o.id || ""); if (!loopt(lg) || !id) return "er is geen Lentebeker";
  if (!vspOpen(lg, nu)) return "de poules zijn begonnen, voorspellen kan niet meer";
  const g = x.groepen.find(q => q.naam === o.g), a = +o.a, b = +o.b; if (!g || !g.ids[a] || !g.ids[b] || a === b) return "kies twee verschillende clubs";
  const v = (x.vsp = x.vsp || {})[id] = x.vsp[id] || {}; if (!v[g.naam] && Object.keys(v).length >= R.lenteVsp) return "je hebt al " + R.lenteVsp + " poules voorspeld";
  v[g.naam] = [g.ids[a], g.ids[b]]; return "";
}

/* ---------- de krant ---------- */
const lijstje = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0] || "";
const WD = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"], MND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
export const dagTekst = t => { const d = new Date(C.dagVan(t) + "T12:00:00Z"); return WD[d.getUTCDay()] + " " + d.getUTCDate() + " " + MND[d.getUTCMonth()]; };
export const uurTekst = t => { const d = new Date(t + C.verschil(t)); return d.getUTCHours() + "." + String(d.getUTCMinutes()).padStart(2, "0") + " uur"; };
async function koppen(L, ids){
  const uit = {}, divVan = {}; Object.keys(L.lg.divs).forEach(d => L.lg.divs[d].clubs.forEach(id => { divVan[id] = +d; }));
  for (const id of ids) if (id && !uit[id]){ const s = await L.snapLees(id); uit[id] = s ? { naam: s.naam, k1: s.k1, k2: s.k2, logo: s.logo, vorm: s.vorm, letters: s.letters, emb: s.emb, div: divVan[id] || 0 } : { naam: "gestopte club", weg: 1, div: 0 }; }
  return uit;
}
async function lotingKrant(L, nu){
  const lg = L.lg, x = lg.lente, kop = await koppen(L, x.groepen.flatMap(g => g.ids)), n = x.groepen.reduce((a, g) => a + g.ids.length, 0), p = x.stappen.filter(s => s.s === "p");
  for (const d of Object.keys(lg.divs)){
    const hier = lg.divs[d].clubs, mijn = x.groepen.filter(g => g.ids.some(id => hier.indexOf(id) >= 0)); if (!hier.length || !mijn.length) continue;
    const tekst = mijn.map(g => { const e = g.ids.filter(id => hier.indexOf(id) >= 0).map(id => kop[id].naam), a = g.ids.filter(id => hier.indexOf(id) < 0).map(id => kop[id].naam + (kop[id].div ? " (" + C.divNaam(kop[id].div) + ")" : "")); return lijstje(e) + (e.length === 1 ? " zit" : " zitten") + " in poule " + g.naam + (a.length ? " met " + lijstje(a) : "") + "."; });
    tekst.push("De poulewedstrijden zijn op " + lijstje(p.map(s => dagTekst(s.t))) + ".");
    tekst.push("De nummers 1 en 2 van elke poule gaan door in de Lentebeker. De nummers 3 en 4 spelen verder in de Zilveren Lentebeker. Daarna is het winnen of eruit. De finale is op " + dagTekst(x.stappen[x.stappen.length - 1].t) + " om " + uurTekst(x.stappen[x.stappen.length - 1].t) + ".");
    tekst.push("In de Lentebeker is iedereen fit. Moeheid, blessures en schorsingen tellen niet mee.");
    await L.krant(+d, [{ soort: "beker", beker: "Lentebeker", rondeNaam: "loting", dag: C.dagVan(nu), kop: "Loting Lentebeker: dit zijn de poules", intro: n + " clubs uit alle divisies zijn naar sterkte verdeeld over " + x.groepen.length + " poules.", tekst, div: +d, poules: mijn.map(g => ({ naam: g.naam, clubs: g.ids.map(id => kop[id]) })) }]);
  }
}
/* na een finale: ook wie de finale net verloor, of derde of vierde werd, krijgt een eigen verhaal in de krant van zijn divisie. Met wat er goed ging */
function hierHoog(x, k, hier, kop, dag){
  const tr = x.ko[k].troost || {}, ander = tr.door && tr.b ? (tr.door === tr.a ? tr.b : tr.a) : null, nm = NAAM[k[0]], hoeveel = x.ko[k].n;
  return [[x.eind[k][1], 2], [tr.door, 3], [ander, 4]].filter(q => q[0] && kop[q[0]] && hier.indexOf(q[0]) >= 0).map(([id, plek]) => {
    const naam = kop[id].naam, w = wedsVan(x, id), won = w.filter(q => q.won).length, goals = w.reduce((a, q) => a + q.s[q.z], 0), laatst = w[w.length - 1], tn = laatst && kop[laatst.tegen] ? kop[laatst.tegen].naam : "", st = laatst ? laatst.s[laatst.z] + "-" + laatst.s[1 - laatst.z] : "";
    const langs = w.filter(q => q.soort === k && q.won && q !== laatst && kop[q.tegen]).map(q => kop[q.tegen].naam), pens = laatst && laatst.p ? " na strafschoppen" : "";
    /* de eerste kop die past */
    const titel = (plek === 2 ? ["Tot in de finale: het toernooi van " + naam, naam + " haalt de finale"] : plek === 3 ? [naam + " wint de strijd om de derde plek", naam + " wordt derde"] : [naam + " eindigt als vierde van " + hoeveel + " clubs", naam + " wordt vierde"]).find((t, i, l) => t.length <= 60 || i === l.length - 1);
    const intro = plek === 2 ? naam + " haalde de finale van de " + nm + ". " + (tn ? "Die ging" + pens + " verloren van " + tn + " (" + st + ")." : "") : plek === 3 ? naam + " wordt derde in de " + nm + "." + (tn ? " De troostfinale tegen " + tn + " eindigde in " + st + (pens ? ", en" + pens + " was de winst binnen" : "") + "." : "") : naam + " stond bij de laatste vier van de " + nm + "." + (tn ? " In de troostfinale won " + tn + pens + "." : "");
    const tekst = [naam + " speelde " + w.length + " wedstrijden in dit toernooi, won er " + won + " en maakte " + goals + (goals === 1 ? " goal." : " goals.")]; if (langs.length) tekst.push("In de knock-out won de ploeg van " + lijstje(langs) + ".");
    tekst.push(plek === 4 ? "Zo ver kwamen maar drie andere clubs." : "Er komt een prijs bij in de kast. Dat is een mooi begin van het nieuwe seizoen.");
    return { soort: "beker", beker: "Lentebeker", rondeNaam: plek === 2 ? "finale" : "troostfinale", dag, winnaar: "", plek, kop: titel, intro: intro.trim(), tekst };
  });
}
/* na elke ronde per divisie een verslag en een overzicht met alleen de clubs uit die divisie: bij 95 clubs zijn er meer dan veertig uitslagen */
async function rondeKrant(L, x, st, dag, weds, klaar, h){
  const lg = L.lg, divVan = {}, ptn = C.rng(C.hash(dag)); Object.keys(lg.divs).forEach(d => lg.divs[d].clubs.forEach(id => { divVan[id] = +d; }));
  const kop = x.ko ? await koppen(L, x.ko.goud.rondes.concat(x.ko.zilver.rondes).flatMap(r => r.flatMap(w => [w.a, w.b])).filter(Boolean)) : {}, f = klaar ? weds.find(w => w.soort === klaar[0]) : null, wn = klaar && x.eind[klaar][0], wNaam = wn && kop[wn] ? kop[wn].naam : "";
  const uitslag = w => w.A.naam + " - " + w.B.naam + " " + w.sim.score.join("-") + (w.sim.pens ? " (" + w.sim.pens.stand.join("-") + " na strafschoppen)" : "");
  const verslag = async (w, d) => { const nm = NAAM[/z/.test(w.soort) ? "z" : "g"], v = h.schrijfBekerVerslag(w.A, w.B, w.sim, { div: divVan, beker: nm, rondeNaam: w.rondeNaam, ko: w.ko }, C.hash(dag + ":lv:" + d + ":" + w.m)); if (C.updateAan("2.2")) try { h.bekerKop(v, { sim: w.sim, A: w.A, B: w.B }, { ed: C.hash(dag) % 7, oud: (await L.ctx.storage.get("krant:" + d)) || [] }, C); } catch (e){} return Object.assign({ dag, wed: { dag, div: 0, m: w.m } }, v); };
  if (wNaam) await L.nieuwsOveral("beker", wNaam + " wint de " + NAAM[klaar[0]] + "!");
  else if (st.s === "p" && st.i === 2) await L.nieuwsOveral("beker", "De poules van de Lentebeker zijn klaar. Elke club speelt verder: in de Lentebeker of in de Zilveren Lentebeker.");
  const rub = h.bekerRub ? h.bekerRub(weds, "Lentebeker", dag, await L.ctx.storage.get("krant:" + Object.keys(lg.divs)[0])) : [];
  for (const k of Object.keys(lg.divs)){
    const d = +k, hier = lg.divs[k].clubs, eigen = weds.filter(w => hier.indexOf(w.A.id) >= 0 || hier.indexOf(w.B.id) >= 0), art = []; if (!hier.length) continue;
    if (klaar){
      if (f) art.push(await verslag(f, d));
      const wa = wNaam && Object.assign({ dag }, h.schrijfBeker(NAAM[klaar[0]], "finale", f ? [{ t: f.A.naam, u: f.B.naam, s: f.sim.score, p: f.sim.pens ? f.sim.pens.stand : null }] : [], wNaam, C.hash(dag + ":lk")));
      if (wa){ art.push(wa); const e = x.eind[klaar], p3 = klaar === "goud" && x.ko.goud.troost ? x.ko.goud.troost.door : e[2], tr = x.ko[klaar].troost, p4 = tr && tr.door && tr.b ? (tr.door === tr.a ? tr.b : tr.a) : null; wa.tekst = (e[1] && kop[e[1]] ? ["Tweede werd " + kop[e[1]].naam + (p3 && kop[p3] ? ", derde " + kop[p3].naam : "") + (p4 && kop[p4] ? " en vierde " + kop[p4].naam : "") + "."] : []).concat(klaar === "goud" ? wa.tekst : ["De beker krijgt een plek in de prijzenkast."]); }
      art.push(...hierHoog(x, klaar, hier, kop, dag));
    } else if (eigen.length){
      const punt = w => [w.A.id, w.B.id].filter(id => hier.indexOf(id) >= 0).length * 5 + (w.soort === "g" ? 4 : 0) + (w.sim.pens ? 3 : 0) + (Math.abs(w.sim.score[0] - w.sim.score[1]) <= 1 ? 1 : 0) + ptn() / 10;
      art.push(await verslag(eigen.map(w => [punt(w), w]).sort((a, b) => b[0] - a[0])[0][1], d));
      const tekst = [], namen = (soort, door) => eigen.filter(w => w.soort === soort).flatMap(w => [w.A, w.B].filter((c, z) => hier.indexOf(c.id) >= 0 && (w.winst === z) === door).map(c => c.naam));
      if (st.s === "p" && st.i === 2){
        const uit = { goud: [], zilver: [] }; for (const q of ["goud", "zilver"]) x.ko[q].rondes[0].forEach(w => [w.a, w.b].forEach(id => { if (id && hier.indexOf(id) >= 0) uit[q].push((kop[id] || {}).naam); }));
        if (uit.goud.length) tekst.push("In de Lentebeker " + (uit.goud.length === 1 ? "speelt " : "spelen ") + lijstje(uit.goud) + " verder."); if (uit.zilver.length) tekst.push("In de Zilveren Lentebeker " + (uit.zilver.length === 1 ? "speelt " : "spelen ") + lijstje(uit.zilver) + " verder.");
        const nk = x.stappen.find(s => !s.klaar); if (nk) tekst.push("De knock-out begint op " + dagTekst(nk.t) + ". Wie zijn poule goed afsloot, slaat soms de eerste ronde over: dat is een beloning.");
      } else if (st.s === "k") for (const q of ["g", "z"]){ const door = namen(q, true), eruit = namen(q, false); if (door.length) tekst.push("In de " + NAAM[q] + (door.length === 1 ? " gaat " : " gaan ") + lijstje(door) + " door."); if (eruit.length) tekst.push("Uit de " + NAAM[q] + (eruit.length === 1 ? " ligt " : " liggen ") + lijstje(eruit) + "."); }
      tekst.push((eigen.length === 1 ? "De uitslag" : "De uitslagen") + " met clubs uit de " + C.divNaam(d) + ": " + eigen.map(uitslag).join(", ") + ".", "Alle uitslagen staan bij Competitie, onder Beker.");
      const rn = st.s === "p" ? "poulefase, ronde " + (st.i + 1) : "knock-out";
      art.push({ soort: "beker", beker: "Lentebeker", rondeNaam: rn, dag, winnaar: "", kop: st.s === "p" && st.i === 2 ? "Zo gaan goud en zilver verder" : st.s === "p" ? "Lentebeker: ronde " + (st.i + 1) + " van de poules" : "Lentebeker: zo deden de clubs uit de " + C.divNaam(d) + " het", intro: "Er " + (weds.length === 1 ? "was een wedstrijd" : "waren " + weds.length + " wedstrijden") + " in de Lentebeker, waarvan " + eigen.length + " met een club uit deze divisie.", tekst,
        bord: eigen.slice(0, 8).map(w => ({ t: w.A.naam, u: w.B.naam, s: w.sim.score, p: w.sim.pens ? w.sim.pens.stand : null })) });
    }
    if (art.length) await L.krant(d, art.concat(rub.map(a => Object.assign({}, a))));
  }
}

/* ---------- wat een club te zien krijgt ---------- */
/* de prijzen van een club: [{ soort, nr, plek, sz, t, wed }]. De club zet erbij wat hij nog niet heeft, dus dit mag zo vaak als nodig */
/* wanneer de prijs gewonnen is: goud bij de finale, de andere finales tien minuten eerder */
const gespeeld = (x, k, i) => ((x.stappen || []).find(s => s.s === (k === "goud" && i < 2 ? "f" : "v")) || {}).klaar || x.klaar || 0;
export function lentePrijzen(lg, id){
  const uit = []; if (!id) return uit;
  /* na de finale houdt iedereen zijn prijs, ook als de docent de Lentebeker daarna uitzet */
  (lg.lenteOud || []).concat(lg.lente && lg.lente.eind && (lg.lente.klaar || !lenteUit()) ? [lg.lente] : []).forEach(x => ["goud", "zilver"].forEach(k => {
    const i = ((x.eind && x.eind[k]) || []).indexOf(id); if (i >= 0) uit.push({ soort: k === "goud" ? "lente" : "lentez", nr: x.nr, plek: i + 1, sz: x.eind.sz || 2, t: gespeeld(x, k, i), wed: x.eind.wed[k][i] ? Object.assign({ div: 0 }, x.eind.wed[k][i]) : null }); }));
  return uit;
}
/* te zien van de loting tot drie weken na de finale */
export const teZien = (lg, nu) => !!lg.lente && !lenteUit() && (!!lg.lente.test || !lg.lente.klaar || nu < lg.lente.klaar + 21 * DAG);
/* elke club een keer, daarna alleen het nummer (c): bij 128 clubs ging het kopje anders honderden keren mee. Nooit een club-id naar buiten */
export async function lenteOverzicht(L, mijnId, nu){
  const lg = L.lg; if (!L.lenteBezig) await instappers(L, nu); const x = lg.lente; if (!teZien(lg, nu)) return undefined;
  const ids = x.groepen.flatMap(g => g.ids).concat(x.later || []), kop = await koppen(L, ids), nr = {}; ids.forEach((id, i) => { nr[id] = i; }); const c = id => id == null || nr[id] == null ? -1 : nr[id];
  const poule = i => x.stappen.find(s => s.s === "p" && s.i === i), ik = mijnId && nr[mijnId] != null, mv = (x.vsp || {})[mijnId] || {};
  const stapVan = (soort, nog) => nog > 0 ? x.stappen.find(s => s.s === "k" && s.nog === nog) : x.stappen.find(s => s.s === (soort === "zilver" ? "v" : "f")), duel = w => [c(w.a), c(w.b), w.s || null, w.p || null, w.door ? (w.door === w.a ? 0 : 1) : -1, w.dag || "", w.m == null ? -1 : w.m, w.vrij ? 1 : w.walk ? 2 : 0];
  const schemaUit = soort => { const ko = x.ko[soort], RR = rondesVoor(ko.n), kl = {}; for (let r = ko.rondes.length; r < RR; r++) kl[r] = 1;
    return { rondes: ko.rondes.map((r, i) => ({ naam: rondeNaam(ko, i), t: stapVan(soort, RR - 1 - i).t, wed: r.map(duel) })), nog: Object.keys(kl).map(r => ({ naam: C.bekerRonde(2 ** (RR - r), +r), t: stapVan(soort, RR - 1 - r).t })), troost: ko.troost ? duel(ko.troost) : null, troostT: x.stappen.find(s => s.s === "v").t }; };
  const in_ = soort => x.ko[soort].rondes.some(r => r.some(w => w.a === mijnId || w.b === mijnId)), st = x.stappen.find(s => !s.klaar), f = x.stappen[x.stappen.length - 1];
  return { id: x.id, nr: x.nr, t: x.t, clubs: ids.map(id => Object.assign(id === mijnId ? { jij: true } : {}, kop[id], (x.rang || {})[id] ? { rang: x.rang[id] } : {})), hulde: x.klaar && x.eind && x.eind.hulde || undefined,
    groepen: x.groepen.map(g => ({ naam: g.naam, mijn: ik && g.ids.indexOf(mijnId) >= 0 || undefined, ids: g.ids.map(c), tabel: stand(g).map(q => [c(q.id), q.g, q.w, q.gl, q.v, q.dv, q.dt, q.p]), wed: g.rondes.flatMap((r, i) => r.map(w => [i + 1, c(w[0]), c(w[1]), w[2] ? w[2].s : null, w[2] ? w[2].dag : "", w[2] ? w[2].m : -1, poule(i).t, w[2] && w[2].reg ? 1 : 0])), vsp: mv[g.naam] ? mv[g.naam].map(id => g.ids.indexOf(id)) : undefined })),
    later: (x.later || []).map(c), goud: x.ko ? schemaUit("goud") : null, zilver: x.ko ? schemaUit("zilver") : null, mijn: !ik ? "" : !x.ko ? ((x.later || []).indexOf(mijnId) >= 0 ? "later" : "poule") : in_("goud") ? "goud" : in_("zilver") ? "zilver" : "",
    stappen: stappenNu(x).map(s => [s.t, s.s, s.klaar ? 1 : 0]), koStart: (stappenNu(x).find(s => s.s === "k") || f).t, finale: f.t, volgende: st ? st.t : 0, vspOpen: vspOpen(lg, nu) || undefined, vspTot: x.stappen[0].t, klaar: x.klaar || 0, eind: x.eind ? { goud: (x.eind.goud || []).map(c), zilver: (x.eind.zilver || []).map(c) } : null };
}
/* de volgende wedstrijd van een club, voor de scout en het clubhuis: { a, b, soort, ronde, tijd } of niets */
export function lenteDuel(lg, id){
  const x = lg.lente, st = lenteStap(lg); if (!st || x.test) return null;
  /* tussen 11.50 en 12.00 uur op de slotdag speelt de een in de zilveren, de ander in de gouden finale. Een poule van drie heeft elke dag een club vrij:
     dan telt de volgende pouleronde */
  for (const s of x.stappen.filter(q => !q.klaar && (q === st || q.s === "p" || (st.s === "v" && q.s === "f")))){ const w = lenteParen(x, s).find(q => q.a === id || q.b === id); if (w && w.a && w.b) return { a: w.a, b: w.b, soort: w.soort === "p" ? "Lentebeker" : NAAM[/z/.test(w.soort) ? "z" : "g"], ronde: naamVan(x, s, w), tijd: s.t }; }
  return null;
}
/* voor het digibord: de eerstvolgende stap met wie er speelt. Om 11.50 uur alleen de zilveren finale, niet de troostfinales */
export async function lenteStraks(L){
  const x = L.lg.lente, st = lenteStap(L.lg); if (!st) return null;
  const w = lenteParen(x, st).filter(q => !/^t/.test(q.soort) && q.a && q.b), kop = await koppen(L, w.flatMap(q => [q.a, q.b])), kort = id => Object.assign({}, kop[id]);
  return { t: st.t, soort: st.s === "v" ? NAAM.z : NAAM.p, rondeNaam: st.s === "p" ? "poulefase, ronde " + (st.i + 1) : w[0] ? naamVan(x, st, w[0]) : "", wedstrijden: w.map(q => [kort(q.a), kort(q.b)]) };
}

/* ---------- Beheer ---------- */
export function lenteBeheer(lg){
  const x = lg.lente, uit = lenteUit(), inst = ((lg.inst || {}).updates || {}).lente || {};
  return { uit: uit ? 1 : 0, eigen: Object.keys(inst).length ? 1 : 0, loting: uit ? 0 : C.lenteT("loting"), finale: x && !uit ? x.stappen[x.stappen.length - 1].t : uit ? 0 : C.lenteT("finale"), geloot: x ? x.t : 0, klaar: x ? x.klaar || 0 : 0, clubs: x ? x.groepen.reduce((a, g) => a + g.ids.length, 0) + (x.later || []).length : 0, poules: x ? x.groepen.length : 0,
    stappen: x ? stappenNu(x).map(s => ({ t: s.t, naam: s.s === "p" ? "Poules, ronde " + (s.i + 1) : s.s === "k" ? "Knock-out, nog " + (s.nog + 1) + " rondes" : s.s === "v" ? "Zilveren finale en troostfinales" : "Finale", klaar: s.klaar || 0 })) : [] };
}
/* o: { uit }, { aan }, { loting: ms }, { finale: ms } of { weg } (terug naar het schema). Geeft "" of de fout. u = lg.inst.updates */
export function lenteZet(L, u, o, nu){
  const lg = L.lg, x = lg.lente, l = Object.assign({}, u.lente), f = x && x.stappen[x.stappen.length - 1], zet = v => { if (Object.keys(v).length) u.lente = v; else delete u.lente; C.zetUpdates(u); return ""; };
  if (o.uit) return zet(Object.assign(l, { uit: 1 }));
  /* is de loting voorbij terwijl er niet geloot is? Dan loten we over vijf minuten, of er komt een fout als het toernooi niet meer past */
  const inhalen = v => {
    if ((x && x.id === C.LENTE.id) || (v.loting || C.lokaal(C.LENTE.loting)) > nu) return "";
    const t = Math.ceil((nu + 5 * 60000) / 60000) * 60000, fin = v.finale || C.lokaal(C.LENTE.finale), fout = lentePast(L, t, fin, nu); if (!fout) v.loting = t;
    return fout && fout + (/past/.test(fout) ? ". Zet de finale eerst later" : "");
  };
  if (o.aan){ delete l.uit; return inhalen(l) || zet(l); }
  if (o.weg && (!x || x.klaar)){ const v = {}; return inhalen(v) || zet(v); }
  const t = Math.round(+o.loting || +o.finale || (o.weg ? C.lokaal(C.LENTE.finale) : 0)); if (!(t > nu + 5 * 60000 && t < nu + 200 * DAG)) return o.weg ? zet(l.uit ? { finale: l.finale } : l) : "kies een moment in de toekomst";
  const uur = new Date(t + C.verschil(t)).getUTCHours(); if (uur < 8 || uur > 20) return "kies een tijd tussen 8.00 en 20.59 uur";
  if (o.loting){
    if (x) return "de loting is al geweest"; const fout = lentePast(L, t, l.finale || C.lokaal(C.LENTE.finale), nu); if (fout) return fout;
    return zet(Object.assign(l, { loting: t }));
  }
  /* de finale: na alle andere rondes, en niet tegelijk met de competitie of een bekerronde */
  const druk = [C.volgendeWedstrijd(t - UUR), C.volgendeBeker(t - UUR), (lg.supercup && !lg.supercup.klaar && lg.supercup.t) || 0].some(q => Math.abs(q - t) < 30 * 60000); if (druk) return "op dat moment is er al een andere wedstrijd";
  if (x){
    if (f.klaar) return "de finale is al gespeeld"; const laatste = x.stappen.filter(s => s.s === "p" || s.s === "k").slice(-1)[0], v = x.stappen.find(s => s.s === "v");
    if (C.dagVan(t) <= C.dagVan(laatste.t)) return "de finale kan pas na de andere rondes: na " + dagTekst(laatste.t);
    f.t = t; if (!v.klaar) v.t = t - VOOR;
  } else { const fout = lentePast(L, l.loting || C.lokaal(C.LENTE.loting), t, nu); if (fout) return fout; }
  return zet(o.weg ? {} : Object.assign(l, { finale: t }));
}
