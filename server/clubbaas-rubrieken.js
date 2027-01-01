/* ============================================================================
   CLUBBAAS, NIEUWE RUBRIEKEN IN DE KRANT (v825), vanaf update 2.2.
   Naar het voorbeeld van echte voetbalmedia: cijfers voor de spelers, dingen die opvielen, een analyse en een club uitgelicht.
   Alles komt uit de gespeelde wedstrijden en de stand. Er wordt niets verzonnen: spelers zeggen dus ook niets.
   Over een club of speler die het slecht deed, staat hier niets lelijks: we noemen alleen wat goed ging of wat een feit is.

   x: { C, ronde, div, divNaam, weds: [{ A, B, sim, cf }], stand: [{ id, naam, bot, p, dv, dt, g, w, vorm, van, naar }], scorers: [{ naam, club, g }],
        geweest: [ids die al in Club in beeld stonden] }. cf: lijst van { naam, club, k, cijfer, g, a, pos, nul }
   ============================================================================ */
import { tw, hl } from "./clubbaas-koppen.js";
const eens = (n, een, meer) => n === 1 ? "één " + een : tw(n) + " " + meer;
const cf1 = n => String(n).replace(".", ",");
const kop = c => ({ naam: c.naam, k1: c.k1, k2: c.k2, logo: c.logo, vorm: c.vorm, letters: c.letters, emb: c.emb });
const reeks = (v, f) => { let n = 0; for (let i = v.length - 1; i >= 0 && f(v[i]); i--) n++; return n; };
const metEn = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " en " + l[l.length - 1];
/* de vorm bewaart zes wedstrijden: bij zes weten we alleen dat het er minstens zes zijn */
const lang = n => (n >= 6 ? "minstens " : "") + tw(n);

/* ---------- Dit viel op: de vijf sterkste feiten van de ronde ---------- */
export function schrijfOpvallend(x){
  const f = [], zet = (w, t, s) => f.push({ w, t, s: s || t }), W = x.weds;
  const g = W.reduce((n, w) => n + w.sim.score[0] + w.sim.score[1], 0);
  W.forEach(w => {
    const s = w.sim.score, d = Math.abs(s[0] - s[1]), win = s[0] > s[1] ? w.A : w.B, ver = s[0] > s[1] ? w.B : w.A, goals = w.sim.momenten.filter(m => m.s === "goal");
    if (d){
      /* de winnaar stond ooit achter */
      const k = s[0] > s[1] ? 0 : 1; let a = 0, b = 0, diep = 0; goals.forEach(m => { if (m.k === k) a++; else b++; diep = Math.max(diep, b - a); });
      if (diep) zet(diep > 1 ? 96 : 62, win.naam + " stond " + eens(diep, "goal", "goals") + " achter tegen " + ver.naam + ", maar won toch met " + Math.max(...s) + "-" + Math.min(...s) + ".", "achter");
      if (d >= 4) zet(70 + d, "De grootste zege was voor " + win.naam + ": " + Math.max(...s) + "-" + Math.min(...s) + " tegen " + ver.naam + ".");
      const l = goals[goals.length - 1]; if (d === 1 && l && l.k === k && l.m >= 85) zet(88, "In minuut " + l.m + " viel de beslissing bij " + w.A.naam + " tegen " + w.B.naam + ". " + l.naam + " maakte de winnende goal.", "laat");
    }
    const eerste = goals[0]; if (eerste && eerste.m <= 3) zet(78, eerste.naam + " van " + [w.A, w.B][eerste.k].naam + " scoorde al in minuut " + eerste.m + ".", "vroeg");
    const per = {}; goals.forEach(m => { const q = m.k + "|" + m.naam; per[q] = (per[q] || 0) + 1; });
    Object.keys(per).forEach(q => { if (per[q] >= 3) zet(94 + per[q], q.slice(2) + " maakte " + tw(per[q]) + " goals voor " + [w.A, w.B][q[0]].naam + "."); });
    const inv = goals.filter(m => (w.bank[m.k] || []).indexOf(m.naam) >= 0)[0]; if (inv) zet(66, inv.naam + " begon op de bank bij " + [w.A, w.B][inv.k].naam + ", maar scoorde toch.", "bank");
    const sch = w.sim.schoten; if (sch) [0, 1].forEach(k => { if (sch[k] >= 12 && !s[k]) zet(58 + sch[k] / 10, "Het doel van " + [w.B, w.A][k].naam + " bleef dicht, ook al kwamen er " + tw(sch[k]) + " schoten.", "dicht"); });
  });
  x.stand.forEach(c => {
    const v = c.vorm || "", z = reeks(v, q => q === "w"), o = reeks(v, q => q !== "v");
    if (z >= 3) zet(72 + z * 3, c.naam + " won nu " + lang(z) + " wedstrijden op rij.", "reeks");
    else if (o >= 5) zet(60 + o, c.naam + " verloor de laatste " + tw(o) + " wedstrijden niet.", "reeks");
    if (c.van && c.naar && c.van - c.naar >= 2) zet(64 + (c.van - c.naar) * 3, c.naam + " klimt van plek " + c.van + " naar plek " + c.naar + ".", "klim");
    if (c.g >= 3 && c.w === c.g) zet(90, c.naam + " won alle " + tw(c.g) + " wedstrijden van dit seizoen.", "reeks");
  });
  const thuis = W.filter(w => w.sim.score[0] > w.sim.score[1]).length, uit = W.filter(w => w.sim.score[0] < w.sim.score[1]).length;
  if (W.length > 2 && !thuis) zet(84, "Geen enkele thuisclub won deze ronde."); else if (W.length > 2 && uit > thuis) zet(50, "Uit spelen was geen probleem: " + eens(uit, "uitclub won", "uitclubs wonnen") + ", en " + eens(thuis, "thuisclub", "thuisclubs") + ".");
  zet(45, "Er vielen " + (g === 1 ? "één goal" : g ? tw(g) + " goals" : "geen goals") + " in " + eens(W.length, "wedstrijd", "wedstrijden") + ".");
  const nul = W.reduce((n, w) => n + (w.sim.score[0] ? 0 : 1) + (w.sim.score[1] ? 0 : 1), 0); if (nul) zet(40, hl(eens(nul, "keeper hield", "keepers hielden")) + " het doel leeg.");
  /* van elk soort feit hoogstens een: anders staat er vijf keer wie er klimt */
  const al = {}, best = f.sort((a, b) => b.w - a.w).filter(q => al[q.s] ? false : (al[q.s] = 1)).slice(0, 5); if (best.length < 3) return null;
  return { soort: "opvallend", kop: hl(tw(best.length)) + " dingen die opvielen in " + (x.waar || "ronde " + x.ronde), intro: best[0].t, tekst: best.slice(1).map(q => q.t), lijst: best.map(q => q.t) };
}

/* ---------- Op rapport: de vijf hoogste cijfers, en de beste keeper ---------- */
export function schrijfRapport(x){
  const al = [].concat(...x.weds.map(w => w.cf)).sort((a, b) => b.cijfer - a.cijfer || b.g - a.g || b.a - a.a || a.naam.localeCompare(b.naam)); if (al.length < 11) return null;
  const top = al.slice(0, 5), b = top[0], kee = al.filter(s => s.pos === "KEE")[0], wat = s => s.g && s.a ? eens(s.g, "goal", "goals") + " en " + eens(s.a, "assist", "assists") : s.g ? eens(s.g, "goal", "goals") : s.a ? eens(s.a, "assist", "assists") : s.nul ? "geen goal tegen" : "sterke wedstrijd";
  const clubs = {}; al.slice(0, 11).forEach(s => { clubs[s.club] = (clubs[s.club] || 0) + 1; }); const meest = Object.keys(clubs).sort((p, q) => clubs[q] - clubs[p])[0], tekst = [];
  if (top[1].cijfer === b.cijfer) tekst.push("Ook " + top[1].naam + " van " + top[1].club + " krijgt een " + cf1(b.cijfer) + ".");
  else tekst.push("Daarna " + (top[1].cijfer === top[2].cijfer ? "volgen " + top[1].naam + " van " + top[1].club + " en " + top[2].naam + " van " + top[2].club + " met een " + cf1(top[1].cijfer) : "volgt " + top[1].naam + " van " + top[1].club + " met een " + cf1(top[1].cijfer)) + ".");
  if (kee && top.indexOf(kee) < 0) tekst.push("De beste keeper is " + kee.naam + " van " + kee.club + ". Zijn cijfer: een " + cf1(kee.cijfer) + ".");
  if (clubs[meest] >= 3) tekst.push(meest + " heeft " + tw(clubs[meest]) + " spelers bij de beste elf cijfers.");
  tekst.push("Zo maken we het cijfer: een goal, een assist en een redding tellen mee. Winnen en de nul houden ook.");
  return { soort: "rapport", kop: b.naam + " krijgt een " + cf1(b.cijfer), intro: b.naam + " van " + b.club + " heeft het hoogste cijfer van " + (x.waar || "ronde " + x.ronde) + ": " + wat(b) + ".", tekst,
    rapport: top.map(s => ({ n: s.naam, c: s.club, cijfer: s.cijfer, w: wat(s) })) };
}

/* ---------- Tactiekhoek: een wedstrijd uitgelegd met opstelling, balbezit en schoten ---------- */
export function schrijfAnalyse(x){
  const kan = x.weds.filter(w => w.sim.schoten && w.sim.bezit && w.sim.score[0] !== w.sim.score[1] && (!w.A.bot || !w.B.bot)); if (!kan.length) return null;
  /* het leerzaamst is een winnaar die minder de bal had of minder schoot */
  const punt = w => { const k = w.sim.score[0] > w.sim.score[1] ? 0 : 1; return (w.sim.bezit[k] < 47 ? 3 : 0) + (w.sim.schoten[k] < w.sim.schoten[1 - k] ? 3 : 0) + Math.min(3, Math.abs(w.sim.schoten[0] - w.sim.schoten[1]) / 4); };
  const w = kan.slice().sort((a, b) => punt(b) - punt(a))[0], k = w.sim.score[0] > w.sim.score[1] ? 0 : 1, c = [w.A, w.B], W = c[k], L = c[1 - k], sc = w.sim.score, b = w.sim.bezit, s = w.sim.schoten, gk = w.sim.momenten.filter(m => m.s === "goal" && m.k === k);
  const minder = s[k] < s[1 - k], bal = b[k] < 47, tekst = [], per = s[k] / Math.max(1, sc[k]);
  let kp = W.naam + " maakte meer van de kansen"; if (bal) kp = "Zo won " + W.naam + " met minder balbezit"; else if (minder) kp = "Zo won " + W.naam + " met minder schoten"; else if (b[k] > 53) kp = "Zo won " + W.naam + " met veel balbezit"; else if (s[k] >= s[1 - k] * 1.5) kp = "Zo won " + W.naam + ": vaker schieten";
  if (kp.length > 60) kp = "Zo won " + W.naam;
  tekst.push("Balbezit is hoelang een club de bal heeft. " + W.naam + " had de bal " + Math.round(b[k]) + " procent van de tijd, " + L.naam + " " + Math.round(b[1 - k]) + " procent." + (bal ? " Toch won " + W.naam + ". Veel de bal hebben is dus niet genoeg." : ""));
  tekst.push(W.naam + " schoot " + eens(s[k], "keer", "keer") + " op het doel of ernaast, " + L.naam + " " + eens(s[1 - k], "keer", "keer") + ". " + (minder ? "De winnaar had dus minder schoten, maar gebruikte ze beter." : (Math.round(per) < 2 ? "Bij de winnaar ging bijna elk schot erin." : "Bij de winnaar was ongeveer één op de " + tw(Math.round(per)) + " schoten raak.")));
  const na = gk.filter(m => m.m > 45).length; if (gk.length > 1) tekst.push(na === gk.length ? "Alle goals van " + W.naam + " vielen na de rust." : !na ? "Alle goals van " + W.naam + " vielen voor de rust." : "Voor de rust maakte " + W.naam + " " + eens(gk.length - na, "goal", "goals") + ", na de rust " + eens(na, "goal", "goals") + ".");
  const vt = x.formTelt && x.C.vormTegen ? x.C.vormTegen(W.formatie, L.formatie) : 0;
  if (vt) tekst.push(vt > 0 ? "De opstelling hielp ook: " + W.formatie + " is sterk tegen " + L.formatie + "." : "Opvallend: " + W.formatie + " is juist zwak tegen " + L.formatie + ". " + W.naam + " won toch.");
  tekst.push("Wat kun jij hiervan leren? Kijk na je eigen wedstrijd niet alleen naar de uitslag, maar ook naar balbezit en schoten.");
  return { soort: "analyse", kop: kp, intro: (W.formatie === L.formatie ? W.naam + " en " + L.naam + " speelden allebei " + W.formatie : W.naam + " speelde " + W.formatie + " en " + L.naam + " " + L.formatie) + ". " + W.naam + " won " + (k ? "uit" : "thuis") + " met " + sc[k] + "-" + sc[1 - k] + ".", tekst, clubs: c.map(kop), score: sc.slice(), wed: w.wed, ana: { b: b.map(Math.round), s: s.slice(), f: c.map(q => q.formatie) } };
}

/* ---------- Club in beeld: elke ronde een andere echte club, tot ze allemaal zijn geweest ---------- */
export function schrijfClubbeeld(x){
  const echt = x.stand.filter(c => !c.bot && c.g); if (!echt.length) return null;
  const al = x.geweest || [], over = echt.filter(c => al.indexOf(c.id) < 0), lijst = over.length ? over : echt, c = lijst[x.ronde % lijst.length], w = x.weds.filter(q => q.A.id === c.id || q.B.id === c.id)[0], me = w && (w.A.id === c.id ? w.A : w.B), sp = x.stand.filter(q => q.naam === c.naam).length > 1 ? null : x.scorers.filter(s => s.club === c.naam && s.g > 0).sort((a, b) => b.g - a.g)[0];
  if (!me) return null;
  const tekst = [], v = c.vorm || "", zg = v.split("").filter(q => q === "w").length, meeste = echt.every(q => q === c || q.dv < c.dv), minste = echt.every(q => q === c || q.dt > c.dt);
  tekst.push(c.naam + " maakte dit seizoen " + (c.dv ? eens(c.dv, "goal", "goals") : "nog geen goal") + " in " + eens(c.g, "wedstrijd", "wedstrijden") + "." + (meeste && c.dv ? " Geen andere club van een clubbaas scoorde er meer." : minste ? " De club kreeg " + (c.dt ? "maar " + eens(c.dt, "goal", "goals") : "nog geen goal") + " tegen. Dat is het laagste aantal van alle clubs met een clubbaas." : ""));
  if (sp) tekst.push("De topscorer is " + sp.naam + ", met " + eens(sp.g, "goal", "goals") + ".");
  if (zg && v.length > 1) tekst.push("Van de laatste " + tw(v.length) + " wedstrijden won de club er " + (zg === v.length ? "geen een niet: ze wonnen ze allemaal" : zg === 1 ? "één" : tw(zg)) + ".");
  const beste = (me.elf || []).slice().sort((a, b) => b.kw - a.kw)[0]; if (beste) tekst.push("De sterkste speler op het veld is " + beste.naam + ". Zijn kwaliteit is " + Math.round(beste.kw) + ".");
  if (me.stadionNaam) tekst.push("Thuis speelt " + c.naam + " in " + me.stadionNaam + ".");
  /* het nummer van een club is het account van een leerling: dat gaat alleen terug naar de server en staat nooit in het artikel */
  x.nuBeeld = c.id;
  return { soort: "clubbeeld", kop: "Club in beeld: " + c.naam, intro: c.naam + " staat op plek " + c.naar + " van de " + x.divNaam + ", met " + (c.p === 1 ? "1 punt" : c.p + " punten") + ". Wat voor club is dit?", tekst: tekst.map(t => t.replace("won de club er geen een niet: ze wonnen ze allemaal", "won de club ze allemaal")), clubs: [kop(me)],
    beeld: [["Plek", c.naar], ["Gewonnen", c.w], ["Goals", c.dv]] };
}
/* ---------- bij een beker: Dit viel op en Op rapport over een bekerronde. bk zegt bij welke beker het hoort ----------
   dag moet erop: de pagina haalt daarmee weg wat de finale van de Lentebeker verklapt */
export function bekerRubrieken(x, beker, dag){
  const y = Object.assign({ stand: [], scorers: [], ronde: 0, waar: "deze ronde van de " + beker }, x);
  return [y.weds.length > 1 ? schrijfOpvallend : null, schrijfRapport].filter(Boolean).map(f => { try { return f(y); } catch (e){ console.warn("clubbaas: bekerrubriek mislukt", e && e.message); return null; } }).filter(Boolean).map(a => Object.assign(a, { bk: beker, dag }));
}
/* ---------- bijzondere momenten: een veiling die iedereen volgt, een legende en het Elftal van het jaar ---------- */
export function schrijfVeiling(o){
  /* o: { wat: "Pupil van de week" of "Topper van de week", club, naam, kw, pot, prijs, bieders, tweede } */
  const t = []; t.push(o.bieders > 1 ? hl(tw(o.bieders)) + " clubs deden een bod." + (o.tweede ? " Het op één na hoogste bod was " + o.tweede + " munten." : "") : "Geen andere club deed een bod.");
  if (o.pot && o.pot > o.kw) t.push(o.naam + " heeft nu kwaliteit " + o.kw + ". Met trainen kan dat " + o.pot + " worden."); else t.push(o.naam + " heeft kwaliteit " + o.kw + ".");
  return { soort: "moment", label: o.wat, kop: o.club + " wint " + o.naam, intro: o.club + " betaalde " + o.prijs + " munten voor de " + o.wat + ".", tekst: t };
}
export function schrijfLegende(o){ return { soort: "moment", label: "Legende", kop: "Legende " + o.naam + " naar " + o.club, intro: o.club + " haalt een legende binnen, voor " + o.prijs + " munten.", tekst: [o.naam + " heeft kwaliteit " + o.kw + ".", "Een legende speelt altijd maar bij één club tegelijk. Dat is nu " + o.club + "."] }; }
/* geen namen: wie de onthulling nog niet zag, mag hier niets lezen */
export function schrijfElfjaar(soort){
  return soort === "open" ? { soort: "moment", label: "Elftal van het jaar", kop: "Stem op het Elftal van het jaar", intro: "Het stemmen is begonnen. Jij kiest de beste spelers van het hele schooljaar.", tekst: ["Kijk niet alleen naar goals. Een keeper of verdediger kan net zo belangrijk zijn.", "De uitslag blijft geheim tot de onthulling in de klas."] }
    : { soort: "moment", label: "Elftal van het jaar", kop: "Het Elftal van het jaar is bekend", intro: "De stemmen zijn geteld. De onthulling kun je nu zelf bekijken.", tekst: ["Wie erin staat, lees je hier nog niet. Zo blijft het spannend voor wie de onthulling nog niet zag."] };
}
export function rubrieken(x){
  return [schrijfOpvallend, schrijfRapport, schrijfAnalyse, schrijfClubbeeld].map(f => { try { return f(x); } catch (e){ console.warn("clubbaas: rubriek mislukt", f.name, e && e.message); return null; } }).filter(Boolean);
}
