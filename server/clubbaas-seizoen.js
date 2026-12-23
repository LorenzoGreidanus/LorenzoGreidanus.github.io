/* Clubbaas: 'Jouw seizoen' (filmpje en drie rekenvragen) en de eerste stappen van een gevolgd talent. Losse functies zonder opslag.

   filmVan(lijst, id, carVanWed)   wat het filmpje laat zien, uit de bewaarde competitiewedstrijden van een club (lijst: [wed], op volgorde)
   vragenVan(g, film, niv, zaad)   drie rekenvragen met de eigen cijfers. g: het seizoen uit tm.geschiedenis. Het goede antwoord blijft op de server
   keur(q, tekst)                  true, false of null (geen getal)
   talentStap(per, spelers, x)     de eerste wedstrijd en de eerste goal bijhouden na een uitslag x */
export const FILM_V = 2, VRAAG_V = 2, NIVEAUS = 4;

/* hoe mooi een doelpunt is: van ver, een vrije trap, een late treffer. Ook voor de foto van de week in de krant */
export function momentPunt(x){
  const p = x.pad, s = p[p.length - 2], e = p[p.length - 1], ver = Math.hypot(e[0] - s[0], e[1] - s[1]);
  let punt = 1 + Math.min(3, ver / 10) + (x.sh === "vrij" ? 3 : x.sh === "hoek" ? 1 : x.sh === "pen" ? -1 : 0) + (x.asNaam ? 0.5 : 0) + Math.min(1.5, (p.length - 2) * 0.3) + (x.m >= 85 ? 2 : 0);
  if (x.stand && x.stand[0] === x.stand[1]) punt += 0.8;
  return { punt, ver };
}
const kop = c => ({ naam: String((c && c.naam) || "").slice(0, 30), k1: c && c.k1, k2: c && c.k2, logo: c && c.logo, vorm: c && c.vorm, letters: c && c.letters, emb: c && c.emb });
const rond1 = p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];

export function filmVan(lijst, id, carVanWed){
  const goals = [], sp = {}, uit = { v: FILM_V, n: 0, eerste: 0, goals: [], top: null, beste: null, groot: null, dicht: null };
  lijst.forEach((wd, i) => {
    const k = wd && wd.ids ? wd.ids.indexOf(id) : -1, sim = wd && wd.sim;
    if (k < 0 || wd.beker) return;
    if (!uit.eerste) uit.eerste = wd.ronde || 0;
    if (wd.vrij || !sim || !sim.score) return;
    const a = +sim.score[k] || 0, b = +sim.score[1 - k] || 0, clubs = [kop(wd.thuis), kop(wd.uit)], wed = { k, s: [+sim.score[0] || 0, +sim.score[1] || 0], clubs, r: wd.ronde || 0, dag: wd.dag };
    uit.n++;
    if (a > b && (!uit.groot || a - b > uit.groot.marge)) uit.groot = Object.assign({ marge: a - b }, wed);
    /* geen zege in het hele seizoen: de wedstrijd die er het dichtst bij kwam (een gelijkspel met de meeste goals, of de kleinste nederlaag) */
    if (a <= b){ const m = (a - b) * 100 + a; if (!uit.dicht || m > uit.dicht.marge) uit.dicht = Object.assign({ marge: m }, wed); }
    (sim.momenten || []).forEach(x => { if (x.s === "goal" && x.k === k && x.naam && x.stand && x.pad && x.pad.length > 1) goals.push({ i, punt: momentPunt(x).punt, x, wed }); });
    const rij = ((carVanWed(wd) || [])[k] || {}).rij || {};
    Object.keys(rij).forEach(n => { const r = rij[n], q = sp[n] = sp[n] || { naam: n, w: 0, g: 0, a: 0, c: 0, cn: 0 }; q.w++; q.g += r[1]; q.a += r[2]; if (r[0] > 0){ q.c += r[0]; q.cn++; } });
  });
  /* hoogstens drie: eerst de mooiste, daarna met aftrek voor dezelfde wedstrijd, dezelfde schutter of dezelfde soort (nog een vrije trap).
     Zo komt er alleen meer van hetzelfde als er niets anders is. In de volgorde van het seizoen */
  const gekozen = [], telt = (g, y) => (y.i === g.i ? 100 : 0) + (y.x.naam === g.x.naam ? 12 : 0) + (g.x.sh && y.x.sh === g.x.sh ? 12 : 0), na = g => g.punt - gekozen.reduce((a, y) => a + telt(g, y), 0);
  while (gekozen.length < 3 && gekozen.length < goals.length) gekozen.push(goals.filter(g => gekozen.indexOf(g) < 0).sort((p, q) => na(q) - na(p) || p.i - q.i)[0]);
  uit.goals = gekozen.sort((p, q) => p.i - q.i || p.x.m - q.x.m).map(g => ({ clubs: g.wed.clubs, score: g.wed.s, k: g.wed.k, r: g.wed.r, film: { m: g.x.m, k: g.x.k, s: "goal", sh: g.x.sh || "", naam: g.x.naam, asNaam: g.x.asNaam || "", stand: g.x.stand.slice(), pad: g.x.pad.map(rond1) } }));
  const alle = Object.values(sp), top = alle.filter(x => x.g > 0).sort((a, b) => b.g - a.g || b.a - a.a || a.w - b.w || (a.naam < b.naam ? -1 : 1))[0];
  if (top) uit.top = { naam: top.naam, g: top.g, a: top.a, w: top.w };
  const best = alle.filter(x => x.cn >= Math.max(1, uit.n / 3)).sort((a, b) => b.c / b.cn - a.c / a.cn || b.w - a.w)[0];
  if (best) uit.beste = { naam: best.naam, c: Math.round(10 * best.c / best.cn) / 10, w: best.w };
  return uit;
}

/* ---------- de rekenvragen ---------- */
const rondAf = (x, d) => { const f = Math.pow(10, d); return Math.round(x * f + 1e-9) / f; };
export const getal = (x, d) => (d == null ? String(Math.round(x * 1000) / 1000) : x.toFixed(d)).replace(".", ",");
const keer = n => n === 1 ? "1 keer" : n + " keer", weds = n => n === 1 ? "1 wedstrijd" : n + " wedstrijden", goal = n => n === 1 ? "1 goal" : n + " goals", pt = n => n === 1 ? "1 punt" : n + " punten";
const AFGEROND = ["Rond af op een heel getal.", "Rond af op 1 cijfer achter de komma.", "Rond af op 2 cijfers achter de komma."];
/* q: { th: thema, v: vraag, e: eenheid, d: cijfers achter de komma, x: precies, h: tip na een fout antwoord, u: uitleg } */
function maak(g, top, niv){
  const w = g.w || 0, gl = g.g || 0, v = g.v || 0, N = w + gl + v, p = g.p || 0, dv = g.dv || 0, dt = g.dt || 0, van = g.van || 0, plek = g.plek || 0, l = [];
  const q = (th, vraag, e, x, h, u, d) => l.push({ th, v: vraag + (d == null ? "" : " " + AFGEROND[d]), e, d: d || 0, x, g: rondAf(x, d || 0), h, u });
  const is = (x, d) => { const r = rondAf(x, d); return Math.abs(r - x) < 1e-9 ? " = " + getal(r) : " = " + getal(Math.floor(x * 1000 + 1e-6) / 1000) + (Math.abs(x * 1000 - Math.round(x * 1000)) > 1e-6 ? "..." : "") + ", en dat is afgerond " + getal(r, d); };
  const pct = (th, deel, geheel, wat, watG, vraag) => q(th, vraag, "%", 100 * deel / geheel, "Deel " + wat + " door " + watG + ". Doe de uitkomst keer 100.", deel + " : " + geheel + " × 100" + is(100 * deel / geheel, 0) + ". Het is dus " + getal(rondAf(100 * deel / geheel, 0)) + "%.", 0);
  const seizoen = "Je club won " + keer(w) + ", speelde " + keer(gl) + " gelijk en verloor " + keer(v) + ".";
  const t = top && top.g > 0 && dv >= top.g ? top : null;
  /* op niveau 1 en 2 alleen antwoorden die het filmpje en het overzicht niet al noemen: niet het aantal wedstrijden, de punten of het saldo */
  const samen = () => q("goals", "Je club maakte " + goal(dv) + " en kreeg er " + dt + " tegen. Hoeveel goals vielen er in al je wedstrijden samen?", "goals", dv + dt, "Tel de goals voor en tegen bij elkaar op.", dv + " + " + dt + " = " + (dv + dt) + ".");
  const anderen = () => q("goals", "Je club maakte " + goal(dv) + ". Topscorer " + t.naam + " maakte er " + t.g + ". Hoeveel goals maakten de andere spelers samen?", "goals", dv - t.g, "Haal de goals van je topscorer van het totaal af.", dv + " − " + t.g + " = " + (dv - t.g) + ".");
  if (niv <= 1){
    if (w && gl && v) q("wedstrijden", "Je club won " + keer(w) + " en speelde " + keer(gl) + " gelijk. In hoeveel wedstrijden verloor je club niet?", "wedstrijden", w + gl, "Als je wint of gelijkspeelt, verlies je niet. Tel die twee getallen bij elkaar op.", w + " + " + gl + " = " + (w + gl) + ".");
    else if (w && v && w !== v) q("wedstrijden", "Je club won " + keer(w) + " en verloor " + keer(v) + ". Hoeveel wedstrijden " + (w > v ? "won je club meer dan hij verloor?" : "verloor je club meer dan hij won?"), "wedstrijden", Math.abs(w - v), "Haal het kleinste getal van het grootste af.", Math.max(w, v) + " − " + Math.min(w, v) + " = " + Math.abs(w - v) + ".");
    if (w && gl) q("punten", "Voor een zege krijg je 3 punten. Je club won " + keer(w) + ". Hoeveel punten kreeg je club voor die zeges?", "punten", 3 * w, "Doe het aantal zeges keer 3.", w + " × 3 = " + 3 * w + ".");
    else q("punten", "Je club haalde " + pt(p) + ". Stel dat je club nog 2 keer had gewonnen. Voor een zege krijg je 3 punten. Hoeveel punten had je club dan gehad?", "punten", p + 6, "Twee zeges zijn 2 × 3 punten. Tel dat bij je punten op.", p + " + 2 × 3 = " + (p + 6) + ".");
    if (dv && dt) samen(); else if (t && dv > t.g) anderen();
  } else if (niv === 2){
    if (gl){ const k = Math.min(3, gl); q("punten", "Een zege is 3 punten en een gelijkspel 1 punt. Je club haalde " + pt(p) + " en speelde " + keer(gl) + " gelijk. Stel dat je club " + (k === gl ? (k === 1 ? "die wedstrijd" : "die " + k + " wedstrijden") : k + " van die wedstrijden") + " had gewonnen. Hoeveel punten had je club dan gehad?", "punten", p + 2 * k, "Een zege levert 2 punten meer op dan een gelijkspel.", k + " × 2 = " + 2 * k + ". " + p + " + " + 2 * k + " = " + (p + 2 * k) + "."); }
    else if (v) q("punten", "Een zege is 3 punten. " + seizoen + " Hoeveel punten had je club gehad als alles gewonnen was?", "punten", 3 * N, "Tel eerst op hoeveel wedstrijden je club speelde. Doe dat keer 3.", w + " + " + v + " = " + N + ". " + N + " × 3 = " + 3 * N + ".");
    if (w) pct("wedstrijden", w, N, "het aantal zeges", "het aantal wedstrijden", "Je club won " + w + " van de " + weds(N) + ". Hoeveel procent is dat?");
    else if (gl && v) pct("wedstrijden", gl, N, "het aantal gelijke spelen", "het aantal wedstrijden", "Je club speelde " + gl + " van de " + weds(N) + " gelijk. Hoeveel procent is dat?");
    if (t && dv > t.g) anderen(); else if (dv && dt) samen();
  } else if (niv === 3){
    if (p) q("punten", "Je club haalde " + pt(p) + " in " + weds(N) + ". Hoeveel punten is dat gemiddeld per wedstrijd?", "punten", p / N, "Deel de punten door het aantal wedstrijden.", p + " : " + N + is(p / N, 1) + ".", 1);
    if (w) pct("wedstrijden", w, N, "het aantal zeges", "het aantal wedstrijden", "Je club won " + w + " van de " + weds(N) + ". Hoeveel procent is dat?");
    else if (gl && v) pct("wedstrijden", v, N, "het aantal nederlagen", "het aantal wedstrijden", "Je club verloor " + v + " van de " + weds(N) + ". Hoeveel procent is dat?");
    if (dv) q("goals", "Je club maakte " + goal(dv) + " in " + weds(N) + ". Hoeveel goals is dat gemiddeld per wedstrijd?", "goals", dv / N, "Deel de goals door het aantal wedstrijden.", dv + " : " + N + is(dv / N, 1) + ".", 1);
    else if (dt) q("goals", "Je club kreeg " + goal(dt) + " tegen in " + weds(N) + ". Hoeveel goals is dat gemiddeld per wedstrijd?", "goals", dt / N, "Deel de goals tegen door het aantal wedstrijden.", dt + " : " + N + is(dt / N, 1) + ".", 1);
    if (t && dv > t.g) pct("speler", t.g, dv, "de goals van je topscorer", "alle goals", "Topscorer " + t.naam + " maakte " + t.g + " van de " + goal(dv) + " van je club. Hoeveel procent is dat?");
  } else {
    const M = N === 26 ? 40 : 26;
    if (p) q("punten", "Je club haalde " + pt(p) + " in " + weds(N) + ". Stel dat je club even goed blijft spelen. Hoeveel punten haal je dan in " + M + " wedstrijden?", "punten", M * p / N, "Reken eerst de punten per wedstrijd uit en rond nog niet af. Doe dat keer " + M + ".", p + " : " + N + " × " + M + is(M * p / N, 0) + ".", 0);
    if (p) pct("wedstrijden", p, 3 * N, "je punten", "het hoogste aantal punten (3 per wedstrijd)", "Je club haalde " + pt(p) + " in " + weds(N) + ". Voor een zege krijg je 3 punten. Hoeveel procent van het hoogste aantal punten haalde je club?");
    if (dt && dv !== dt){ const m = dv > dt, x = 100 * Math.abs(dv - dt) / dt; q("goals", "Je club maakte " + goal(dv) + " en kreeg er " + dt + " tegen. Hoeveel procent " + (m ? "meer" : "minder") + " goals maakte je club dan er tegen vielen?", "%", x, "Reken eerst het verschil uit. Deel dat door de goals tegen, want daarmee vergelijk je.", Math.max(dv, dt) + " − " + Math.min(dv, dt) + " = " + Math.abs(dv - dt) + ". " + Math.abs(dv - dt) + " : " + dt + " × 100" + is(x, 0) + ". Het is dus " + getal(rondAf(x, 0)) + "%.", 0); }
    else if (dv + dt) q("goals", "In de " + weds(N) + " van je club vielen " + goal(dv + dt) + ", voor en tegen samen. Hoeveel is dat gemiddeld per wedstrijd?", "goals", (dv + dt) / N, "Deel alle goals door het aantal wedstrijden.", dv + dt + " : " + N + is((dv + dt) / N, 2) + ".", 2);
    if (t && dv > t.g) pct("speler", dv - t.g, dv, "de goals van de andere spelers", "alle goals", "Je club maakte " + goal(dv) + ". Topscorer " + t.naam + " maakte er " + t.g + ". Hoeveel procent van de goals kwam van andere spelers?");
  }
  /* altijd genoeg, ook met een paar wedstrijden, zonder goal of zonder punt */
  if (van > 1) q("stand", plek < van ? "In je divisie zaten " + van + " clubs. Je club werd " + plek + "e. Hoeveel clubs eindigden onder je?" : "In je divisie zaten " + van + " clubs. Je club werd " + plek + "e. Hoeveel clubs eindigden boven je?", "clubs", plek < van ? van - plek : plek - 1, "Teken een rij met " + van + " plekken en zoek je eigen plek.", plek < van ? van + " − " + plek + " = " + (van - plek) + "." : plek + " − 1 = " + (plek - 1) + ".");
  q("vooruit", "Je club haalde " + pt(p) + ". Stel dat je club volgend seizoen 5 keer wint en 3 keer gelijkspeelt. Een zege is 3 punten en een gelijkspel 1 punt. Hoeveel punten heb je dan van die twee seizoenen samen?", "punten", p + 18, "Reken eerst de punten van volgend seizoen uit. Tel daar je punten van dit seizoen bij op.", "5 × 3 + 3 = 18. " + p + " + 18 = " + (p + 18) + ".");
  if (N) q("ronde", "Je club speelde " + weds(N) + " van 90 minuten. Hoeveel minuten voetbal is dat samen?", "minuten", 90 * N, "Doe het aantal wedstrijden keer 90.", N + " × 90 = " + 90 * N + ".");
  return l;
}
export function vragenVan(g, film, niv, zaad){
  niv = Math.max(1, Math.min(NIVEAUS, Math.floor(+niv) || 2));
  const top = (film && film.top) || g.topscorer || null, l = maak(g, top, niv), eigen = l.filter(x => ["stand", "vooruit", "ronde"].indexOf(x.th) < 0), rest = l.filter(x => eigen.indexOf(x) < 0);
  /* meer dan drie: een laat er dan een vallen, per club een andere */
  while (eigen.length > 3) eigen.splice(1 + (zaad >>> 0) % (eigen.length - 1), 1);
  return eigen.concat(rest).slice(0, 3);
}
/* het antwoord van de leerling: een getal, met punt of komma. Meer cijfers achter de komma dan gevraagd is ook goed */
export function keur(q, tekst){
  const t = String(tekst == null ? "" : tekst).toLowerCase().replace(/\s+|%|punten|punt|goals?|doelpunten|wedstrijden|clubs|minuten|procent/g, "").replace(",", ".");
  if (!/^\d{1,6}(\.\d{1,6})?$/.test(t)) return null;
  /* 1.620 met een punt voor de duizendtallen */
  if (q.g >= 1000 && !q.d && /^\d{1,3}\.\d{3}$/.test(t) && +t.replace(".", "") === q.g) return true;
  const v = +t, cijfers = (t.split(".")[1] || "").length;
  if (Math.abs(v - q.g) < 1e-9) return true;
  return cijfers > q.d && Math.abs(v - q.x) < Math.pow(10, -cijfers);
}

/* ---------- volg een talent ----------
   per: { [spelerId]: { k0: kwaliteit bij het begin, v: punten door goede antwoorden, m1, g1, n1: { t, tg } eerste wedstrijd, eerste goal
   en bij een keeper de eerste keer de nul (nx: niet meer te achterhalen) } }
   Bij het opzoeken telt p.tel mee hoeveel er gevonden is. t = 0: het was eerder, maar die uitslag is niet meer bewaard.
   Geeft terug wie er net zijn eerste goal maakte, of als keeper voor het eerst de nul hield (nul: 1). Oefenwedstrijden tellen niet mee. */
export function talentStap(per, spelers, x){
  const uit = []; if (!per || !x || x.vrij || x.walk || x.vriend) return uit;
  (spelers || []).forEach(s => {
    const p = per[s.id]; if (!p) return;
    const r = x.sp && x.sp[s.id], speelde = !!r || !!(x.moe && x.moe[s.id] != null), raak = r ? +r[1] > 0 : speelde && (x.scorers || []).indexOf(s.naam) >= 0, nu = { t: x.t || 0, tg: String(x.tegen || "").slice(0, 30) };
    if (p.tel && speelde){ p.tel.w++; p.tel.g += r ? +r[1] || 0 : (x.scorers || []).filter(n => n === s.naam).length; }
    if (speelde && !p.m1) p.m1 = nu;
    const kee = s.pos === "KEE";
    if (raak && !p.g1){ p.g1 = nu; if (!kee) uit.push({ id: s.id, naam: s.naam, tg: nu.tg, t: nu.t }); }
    if (kee && speelde && x.tegenGoals === 0 && !p.n1 && !p.nx){ p.n1 = nu; uit.push({ id: s.id, naam: s.naam, tg: nu.tg, t: nu.t, nul: 1 }); }
  });
  return uit;
}
