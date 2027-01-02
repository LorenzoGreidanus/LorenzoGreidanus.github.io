/* ============================================================================
   CLUBBAAS, NIEUWE RUBRIEKEN IN DE KRANT (v825), vanaf update 2.2.
   Naar het voorbeeld van echte voetbalmedia: cijfers voor de spelers, dingen die opvielen, een analyse en een club uitgelicht.
   Alles komt uit de gespeelde wedstrijden en de stand. Er wordt niets verzonnen: spelers zeggen dus ook niets.
   Over een club of speler die het slecht deed, staat hier niets lelijks: we noemen alleen wat goed ging of wat een feit is.

   x: { C, ronde, div, divNaam, weds: [{ A, B, sim, cf }], stand: [{ id, naam, bot, p, dv, dt, g, w, vorm, van, naar }], scorers: [{ naam, club, g }],
        geweest: [ids die al in Club in beeld stonden] }. cf: lijst van { naam, club, k, cijfer, g, a, pos, nul }
   ============================================================================ */
import { tw, hl, kies } from "./clubbaas-koppen.js";
const eens = (n, een, meer) => n === 1 ? "één " + een : tw(n) + " " + meer;
const cf1 = n => String(n).replace(".", ",");
const kop = c => ({ naam: c.naam, k1: c.k1, k2: c.k2, logo: c.logo, vorm: c.vorm, letters: c.letters, emb: c.emb });
const reeks = (v, f) => { let n = 0; for (let i = v.length - 1; i >= 0 && f(v[i]); i--) n++; return n; };
const metEn = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " en " + l[l.length - 1];
/* de vorm bewaart zes wedstrijden: bij zes weten we alleen dat het er minstens zes zijn */
const lang = n => (n >= 6 ? "minstens " : "") + tw(n);

/* een kop voor een rubriek. x.koppen: de koppen die al in deze krant staan; elke ronde begint de lijst een plek verder */
const kopVoor = (x, r, l, namen) => kies(r, l, x.st = x.st || { ed: (x.ronde || 0) + (x.div || 0) * 2, koppen: (x.koppen || []).slice(), nu: [], recent: x.recent || [], draai: 20 }, namen);
/* een grapje achter een feit: elke ronde een ander */
const staart = (x, l) => " " + l[((x.ronde || 0) + (x.div || 0)) % l.length];

/* ---------- Dit viel op: de vijf sterkste feiten van de ronde ---------- */
export function schrijfOpvallend(x){
  const f = [], zet = (w, t, s) => f.push({ w, t, s: s || t }), W = x.weds;
  const g = W.reduce((n, w) => n + w.sim.score[0] + w.sim.score[1], 0);
  W.forEach(w => {
    const s = w.sim.score, d = Math.abs(s[0] - s[1]), win = s[0] > s[1] ? w.A : w.B, ver = s[0] > s[1] ? w.B : w.A, goals = w.sim.momenten.filter(m => m.s === "goal");
    if (d){
      /* de winnaar stond ooit achter */
      const k = s[0] > s[1] ? 0 : 1; let a = 0, b = 0, diep = 0; goals.forEach(m => { if (m.k === k) a++; else b++; diep = Math.max(diep, b - a); });
      if (diep) zet(diep > 1 ? 96 : 62, win.naam + " stond " + eens(diep, "goal", "goals") + " achter tegen " + ver.naam + ", maar won toch met " + Math.max(...s) + "-" + Math.min(...s) + "." + (diep > 1 ? staart(x, ["Wie eerder naar huis ging, heeft spijt.", "Nooit te vroeg weggaan dus."]) : ""), "achter");
      if (d >= 4) zet(70 + d, win.naam + " won met " + Math.max(...s) + "-" + Math.min(...s) + " van " + ver.naam + "." + staart(x, ["Het scorebord had het druk.", "Dat past maar net op het scorebord.", "Tel maar na."]), "ruim");
      const l = goals[goals.length - 1]; if (d === 1 && l && l.k === k && l.m >= 85) zet(88, "Pas in minuut " + l.m + " viel de beslissing bij " + w.A.naam + " tegen " + w.B.naam + ". " + l.naam + " maakte de winnende goal.", "laat");
    }
    const eerste = goals[0]; if (eerste && eerste.m <= 3) zet(78, eerste.naam + " van " + [w.A, w.B][eerste.k].naam + " scoorde al in minuut " + eerste.m + "." + staart(x, ["Niet iedereen zat al.", "De koffie was nog heet.", "Sommige mensen zochten hun stoel nog.", "Snel, sneller, snelst."]), "vroeg");
    const per = {}; goals.forEach(m => { const q = m.k + "|" + m.naam; per[q] = (per[q] || 0) + 1; });
    Object.keys(per).forEach(q => { if (per[q] >= 3) zet(94 + per[q], q.slice(2) + " maakte " + tw(per[q]) + " goals voor " + [w.A, w.B][q[0]].naam + "."); });
    const inv = goals.filter(m => (w.bank[m.k] || []).indexOf(m.naam) >= 0)[0]; if (inv) zet(66, inv.naam + " begon op de bank bij " + [w.A, w.B][inv.k].naam + ", maar scoorde toch." + staart(x, ["Zijn stoel was nog warm.", "Goed gewisseld dus.", "Van de bank naar het scorebord.", "De trainer koos het goede moment."]), "bank");
    const sch = w.sim.schoten; if (sch) [0, 1].forEach(k => { if (sch[k] >= 12 && !s[k]) zet(58 + sch[k] / 10, "Het doel van " + [w.B, w.A][k].naam + " bleef dicht, ook al kwamen er " + tw(sch[k]) + " schoten.", "dicht"); });
    const hout = w.sim.momenten.filter(m => m.extra === "paal" || m.extra === "lat"); if (hout.length > 1) zet(60 + hout.length * 4, "Bij " + w.A.naam + " tegen " + w.B.naam + " ging de bal " + tw(hout.length) + " keer op paal of lat." + staart(x, ["Poing!", "Het doel trilt nog na.", "Net niet, en nog eens net niet.", "Iemand moet die paal eens bedanken."]), "hout");
  });
  x.stand.forEach(c => {
    const v = c.vorm || "", z = reeks(v, q => q === "w"), o = reeks(v, q => q !== "v");
    if (z >= 3) zet(72 + z * 3, c.naam + " won nu " + lang(z) + " wedstrijden op rij.", "reeks");
    else if (o >= 5) zet(60 + o, c.naam + " verloor de laatste " + tw(o) + " wedstrijden niet.", "reeks");
    /* na de eerste ronde zegt de vorige plek nog niets: toen had iedereen nul punten */
    if ((x.ronde || 0) > 1 && c.van && c.naar && c.van - c.naar >= 2) zet(64 + (c.van - c.naar) * 3, c.naam + " klimt van plek " + c.van + " naar plek " + c.naar + ".", "klim");
    if (c.g >= 3 && c.w === c.g) zet(90, c.naam + " won alle " + tw(c.g) + " de wedstrijden van dit seizoen.", "reeks");
  });
  const thuis = W.filter(w => w.sim.score[0] > w.sim.score[1]).length, uit = W.filter(w => w.sim.score[0] < w.sim.score[1]).length;
  if (W.length > 2 && !thuis) zet(84, "Geen enkele thuisclub won deze ronde." + staart(x, ["Thuis was het even niet zo fijn.", "De gasten waren lastig.", "Op bezoek gaan was nog nooit zo leuk."])); else if (W.length > 2 && uit > thuis) zet(50, "Uit spelen was geen probleem: " + eens(uit, "uitclub won", "uitclubs wonnen") + ", en " + eens(thuis, "thuisclub", "thuisclubs") + ".");
  zet(45, "Er vielen " + (g === 1 ? "één goal" : g ? tw(g) + " goals" : "geen goals") + " in " + eens(W.length, "wedstrijd", "wedstrijden") + ".");
  const nul = W.reduce((n, w) => n + (w.sim.score[0] ? 0 : 1) + (w.sim.score[1] ? 0 : 1), 0); if (nul) zet(40, hl(eens(nul, "keeper hield", "keepers hielden")) + " het doel leeg." + staart(x, ["Het net bleef er netjes bij hangen.", "Daar kwam niets langs.", "De deur zat op slot."]));
  /* van elk soort feit hoogstens een: anders staat er vijf keer wie er klimt */
  const al = {}, best = f.sort((a, b) => b.w - a.w).filter(q => al[q.s] ? false : (al[q.s] = 1)).slice(0, 5); if (best.length < 3) return null;
  const waar = x.waar || "ronde " + x.ronde, hoe = hl(tw(best.length)), k = kopVoor(x, "ro", ["Heb jij dit ook gezien?", hoe + " weetjes uit " + waar, "Hé, kijk nou! " + hoe + " dingen die opvielen", "Zo, dat wist je nog niet", hoe + " keer: wacht, echt waar?", "Voor op het schoolplein: " + tw(best.length) + " weetjes", [hoe + " dingen die opvielen in " + waar, 12]]);
  return { soort: "opvallend", kop: k.kop, kv: k.kv, intro: best[0].t, tekst: best.slice(1).map(q => q.t), lijst: best.map(q => q.t) };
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
  tekst.push("Hoe kom je aan zo'n cijfer? Een goal, een assist en een redding tellen mee. Winnen en de nul houden ook. Netjes schrijven niet.");
  const c = cf1(b.cijfer), k = kopVoor(x, "rr", ["Een " + c + "! Wie doet dat na?", "Dit rapport mag op de koelkast", c + " voor " + b.naam, b.naam + " mag zijn rapport laten zien", "Wie haalde de " + c + "?", "Beste cijfer van allemaal: " + b.naam, [b.naam + " krijgt een " + c, 12]], [b.naam]);
  return { soort: "rapport", kop: k.kop, kv: k.kv, intro: b.naam + " van " + b.club + " krijgt een " + c + ", het hoogste cijfer van " + (x.waar || "ronde " + x.ronde) + ". Waarom? " + (wat(b) === "sterke wedstrijd" ? "Hij speelde een sterke wedstrijd" : hl(wat(b)).replace(/^é/, "É")) + ".", tekst,
    rapport: top.map(s => ({ n: s.naam, c: s.club, cijfer: s.cijfer, w: wat(s) })) };
}

/* ---------- Tactiekhoek: een wedstrijd uitgelegd met opstelling, balbezit en schoten ---------- */
export function schrijfAnalyse(x){
  const kan = x.weds.filter(w => w.sim.schoten && w.sim.bezit && w.sim.score[0] !== w.sim.score[1] && (!w.A.bot || !w.B.bot)); if (!kan.length) return null;
  /* het leerzaamst is een winnaar die minder de bal had of minder schoot */
  const punt = w => { const k = w.sim.score[0] > w.sim.score[1] ? 0 : 1; return (w.sim.bezit[k] < 47 ? 3 : 0) + (w.sim.schoten[k] < w.sim.schoten[1 - k] ? 3 : 0) + Math.min(3, Math.abs(w.sim.schoten[0] - w.sim.schoten[1]) / 4); };
  const w = kan.slice().sort((a, b) => punt(b) - punt(a))[0], k = w.sim.score[0] > w.sim.score[1] ? 0 : 1, c = [w.A, w.B], W = c[k], L = c[1 - k], sc = w.sim.score, b = w.sim.bezit, s = w.sim.schoten, gk = w.sim.momenten.filter(m => m.s === "goal" && m.k === k);
  const minder = s[k] < s[1 - k], bal = b[k] < 47, tekst = [], per = s[k] / Math.max(1, sc[k]);
  const n = W.naam, k2 = kopVoor(x, bal ? "ra" : minder ? "rb" : b[k] > 53 ? "rc" : s[k] >= s[1 - k] * 1.5 ? "rd" : "re", bal ? ["Minder de bal, toch de winst voor " + n, "Hoe won " + n + " zonder de bal?", n + " liet de ander het werk doen", "Zo won " + n + " met minder balbezit"]
    : minder ? [n + " schoot minder, maar wel beter", "Minder schoten, meer goals: " + n, "Hoe win je met minder schoten? Vraag het " + n, "Zo won " + n + " met minder schoten"]
    : b[k] > 53 ? ["Wie de bal heeft, is de baas: " + n, n + " gaf de bal bijna niet weg", "Mag ik de bal terug? Zo won " + n, "Zo won " + n + " met veel balbezit"]
    : s[k] >= s[1 - k] * 1.5 ? ["Schieten, schieten, schieten: zo won " + n, n + " bleef maar schieten", "Waarom bleef " + n + " maar schieten?", "Zo won " + n + ": vaker schieten"]
    : ["Wat deed " + n + " beter?", n + " maakte meer van de kansen", "Bijna gelijk, maar " + n + " won", "Het geheim achter de winst van " + n]), kp = k2.kop.length > 60 ? "Zo won " + n : k2.kop;
  tekst.push(["Balbezit is hoelang een club de bal heeft. ", "Eerst de bal. Balbezit betekent: hoelang heb je hem? ", "Wie had de bal het langst? Dat noemen we balbezit. "][(x.ronde || 0) % 3] + W.naam + " had de bal " + Math.round(b[k]) + " procent van de tijd, " + L.naam + " " + Math.round(b[1 - k]) + " procent." + (bal ? " Toch won " + W.naam + ". De bal hebben is leuk, maar er iets mee doen is beter." : ""));
  tekst.push(W.naam + " schoot " + eens(s[k], "keer", "keer") + " op het doel of ernaast, " + L.naam + " " + eens(s[1 - k], "keer", "keer") + ". " + (minder ? "De winnaar had dus minder schoten, maar gebruikte ze beter." : (Math.round(per) < 2 ? "Bij de winnaar ging bijna elk schot erin." : "Bij de winnaar was ongeveer één op de " + tw(Math.round(per)) + " schoten raak.")));
  const na = gk.filter(m => m.m > 45).length; if (gk.length > 1) tekst.push(na === gk.length ? "Alle goals van " + W.naam + " vielen na de rust." : !na ? "Alle goals van " + W.naam + " vielen voor de rust." : "Voor de rust maakte " + W.naam + " " + eens(gk.length - na, "goal", "goals") + ", na de rust " + eens(na, "goal", "goals") + ".");
  const vt = x.formTelt && x.C.vormTegen ? x.C.vormTegen(W.formatie, L.formatie) : 0;
  if (vt) tekst.push(vt > 0 ? "De opstelling hielp ook: " + W.formatie + " is sterk tegen " + L.formatie + "." : "Opvallend: " + W.formatie + " is juist zwak tegen " + L.formatie + ". " + W.naam + " won toch.");
  tekst.push(["Wat kun jij hiervan leren? Kijk na je wedstrijd niet alleen naar de uitslag. Kijk ook naar balbezit en schoten.", "Probeer het zelf. Open je laatste wedstrijd. Wie had de bal, en wie schoot het vaakst?", "Dus: tel niet alleen de goals. De schoten vertellen waarom je won of verloor."][(x.ronde || 0) % 3]);
  return { soort: "analyse", kop: kp, kv: k2.kv, intro: (W.formatie === L.formatie ? W.naam + " en " + L.naam + " speelden allebei " + W.formatie : W.naam + " speelde " + W.formatie + " en " + L.naam + " " + L.formatie) + ". " + W.naam + " won " + (k ? "uit" : "thuis") + " met " + sc[k] + "-" + sc[1 - k] + ".", tekst, clubs: c.map(kop), score: sc.slice(), wed: w.wed, ana: { b: b.map(Math.round), s: s.slice(), f: c.map(q => q.formatie) } };
}

/* een leuk weetje uit de cijfers van een club: gewoon rekenen, niets verzonnen. Een doel is 2 meter 44 hoog */
export function weetje(c, x){
  const uur = c.g * 1.5, l = [c.dv >= 3 ? "Leuk weetje: zet voor elke goal een doel boven op elkaar. Dan krijg je een toren van " + Math.round(c.dv * 2.44) + " meter." : "", c.dv >= 2 ? "Leuk weetje: gemiddeld scoort " + c.naam + " elke " + Math.round(c.g * 90 / c.dv) + " minuten. Zet je wekker maar." : "",
    c.g >= 2 ? "Leuk weetje: " + c.naam + " speelde dit seizoen al " + String(uur).replace(".5", "") + (uur % 1 ? " en een half" : "") + " uur voetbal. Je krijgt er zelf dorst van." : "", c.g >= 2 ? "Leuk weetje: in elke wedstrijd beginnen elf spelers met 22 schoenen. In " + tw(c.g) + " wedstrijden zijn dat " + 22 * c.g + " veters om te strikken." : "",
    c.dv + c.dt >= 4 ? "Leuk weetje: bij wedstrijden van " + c.naam + " vielen al " + (c.dv + c.dt) + " goals. Ga daar dus niet te vroeg patat halen." : ""].filter(Boolean);
  return l.length ? l[(x.ronde + c.naam.length) % l.length] : "";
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
  const k = kopVoor(x, "ru", ["Op bezoek bij " + c.naam, "Ken je " + c.naam + " al?", "Even voorstellen: " + c.naam, c.naam + " onder het vergrootglas", "Wie is toch " + c.naam + "?", "Klop klop, hier is " + c.naam]);
  return { soort: "clubbeeld", kop: k.kop, kv: k.kv, intro: c.naam + " staat op plek " + c.naar + " van de " + x.divNaam + ", met " + (c.p === 1 ? "1 punt" : c.p + " punten") + ". " + (weetje(c, x) || ["Wat voor club is dit?", "Maar wat weet je nog meer van deze club?", "We namen een kijkje."][x.ronde % 3]), tekst: tekst.map(t => t.replace("won de club er geen een niet: ze wonnen ze allemaal", "won de club ze allemaal")), clubs: [kop(me)],
    beeld: [["Plek", c.naar], ["Gewonnen", c.w], ["Goals", c.dv]] };
}
/* ---------- bij een beker: Dit viel op en Op rapport over een bekerronde. bk zegt bij welke beker het hoort ----------
   dag moet erop: de pagina haalt daarmee weg wat de finale van de Lentebeker verklapt */
/* oud: de bewaarde krant. Daarin staat vaak al een rapport van een vorige bekerronde, en dan kiezen we een andere kop */
export function bekerRubrieken(x, beker, dag, oud){
  const y = Object.assign({ stand: [], scorers: [], ronde: 0, waar: "deze ronde van de " + beker, recent: (oud || []).filter(a => a.kv && a.bk).slice(0, 8).map(a => a.kv) }, x);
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
/* ============================================================================
   DE VASTE STUKJES: de column van Toon Kraak, de ingezonden brieven en het gerucht, vanaf update 2.2.
   Toon Kraak en de briefschrijvers bestaan niet echt: zij mogen dus verzinnen en overdrijven. Over clubs en spelers zeggen ze alleen
   wat in de stand staat. Simpele taal, korte zinnen. Over een club onderaan staat niets lelijks.
   ============================================================================ */
/* een herinnering per onderwerp; "los" past altijd */
export const ANEKDOTES = {
  top: ["Ik stond ooit in maart bovenaan. Ik bestelde alvast taart. In mei aten we die taart op als nummer vier. Hij smaakte prima.",
    "Wij stonden een keer tien punten voor. De voorzitter maakte een bord met Kampioen erop. Dat bord hangt nu in zijn schuur.",
    "Een koploper moet niet achterom kijken. Ik deed dat ook een keer, tijdens het rennen. Toen stond er een doelpaal.",
    "Mijn oude aanvoerder wilde de ranglijst nooit zien. Hij plakte er een foto van zijn kat overheen. Het hielp. We werden eerste."],
  reeks: ["We wonnen ooit zes keer op rij. Ik droeg elke keer dezelfde sokken. Bij wedstrijd zeven mocht ik niet meer in de bus.",
    "Mijn spits at voor elke wedstrijd brood met appelstroop. Na vijf zeges at het hele elftal dat. De bus plakte tot juni.",
    "Mijn keeper praatte vroeger tegen de doelpalen. Iedereen lachte. Tot hij acht keer de nul hield. Toen praatte iedereen mee.",
    "Na vier zeges vroeg iemand naar ons geheim. Ik zei: gewoon goed trainen. Hij keek alsof hij iets beters had verwacht."],
  goals: ["We wonnen ooit met 9-6. Na afloop vroeg ik wie er verdediger was. Niemand stak zijn hand op.",
    "Ik had een spits die alleen scoorde met oude schoenen. Zijn teen stak eruit. Nieuwe kreeg hij pas na het seizoen.",
    "Bij 7-5 ging ooit het scorebord stuk. De terreinman telde verder op zijn vingers. Bij de elfde goal deed hij zijn schoen uit.",
    "Mijn vrouw Ans kwam een keer kijken. Ze haalde koffie en miste vier goals. Nu neemt ze zelf koffie mee."],
  dicht: ["Ik had een verdediger die nooit hard liep. Hij stond altijd al op de goede plek. Slim zijn is ook snel zijn.",
    "Onze keeper was zo lang dat hij moest bukken voor de lat. Hij stootte elke week zijn hoofd. Maar de bal ging er niet in.",
    "Wij oefenden verdedigen een keer met vuilnisbakken. Die stonden goed en ze mopperden niet. Ik wilde ze bijna opstellen.",
    "Ooit hielden we een heel uur de nul. Op de lat zat een duif. We noemden hem onze laatste verdediger."],
  gelijk: ["Wij speelden ooit zeven keer gelijk op rij. De supporters namen een boek mee. Ik ook, als ik eerlijk ben.",
    "Bij een gelijkspel kreeg ik altijd een zak drop van de andere trainer. Aan het eind van dat jaar had ik een kast vol.",
    "Mijn neefje vroeg wie er had gewonnen. Niemand, zei ik. Wie had er dan verloren? Ook niemand. Hij vindt voetbal nu raar.",
    "Na een gelijkspel fietste ik naar huis. De helft van de weg was ik blij. De andere helft had ik spijt."],
  los: ["Ooit stelde ik per ongeluk twaalf spelers op. De scheidsrechter telde drie keer. Ik zei dat hij de keeper dubbel telde.",
    "In mijn eerste jaar schreeuwde ik negentig minuten. In mijn laatste jaar zei ik bijna niets. Raad eens wanneer we meer wonnen.",
    "Ik gaf in de rust altijd stukjes sinaasappel. Een keer had ik citroenen gekocht. Nog nooit keek een elftal zo fel.",
    "Mijn hond heet Buitenspel. Als ik hem roep in het park, stopt het hele veld met voetballen.",
    "We trainden een keer in dikke mist. Na een uur miste ik een speler. Hij deed al die tijd mee met een ander elftal.",
    "Onze bus ging ooit stuk bij een boer. We oefenden in zijn weiland. Een koe stond de hele tijd buitenspel.",
    "Ik schreef mijn tactiek een keer op een servet. De kok veegde er zijn handen aan af. We speelden met een soepvlek in de spits.",
    "Een oude trainer leerde me: kijk niet naar de bal, kijk naar de ruimte. Ik snapte het pas na tien jaar.",
    "Ik verloor ooit mijn fluitje. Drie weken floot ik op mijn vingers. Nu komt elke hond in de buurt naar mij toe.",
    "Mijn eerste elftal had elf spelers en tien shirts. De keeper kreeg de trui van mijn oma. Het werd 1-0. Mooie trui.",
    "Ik mocht op een feest een strafschop nemen. De bal ligt nog steeds in de vijver.",
    "Het regende een keer zo hard dat de hoekvlag wegdreef. Mijn hond bracht hem terug. We kregen nog een hoekschop ook."] };
/* een tip die in Clubbaas echt werkt (of waar je om moet lachen) */
export const TIPS = ["Kijk eerst hoe je tegenstander speelt. Kies dan pas je tactiek. Andersom is gokken.", "Laat moeie spelers een keer op de bank. Een frisse speler loopt langer door.", "Vier een zege één avond. Vergeet een verlies ook in één avond.",
  "Spaar niet al je munten op. Een volle kluis maakt nooit een goal.", "Geef de jeugd een kans. Op de bank leer je alleen zitten.", "Zet je keeper niet in de spits. Ik heb het geprobeerd. Eén keer is genoeg.",
  "Kijk je wedstrijd terug in de herhaling. Dan zie je wat je eerst miste.", "Zet je opstelling op tijd klaar. Op het laatste moment vergeet je altijd iemand.", "Kijk naar de laatste wedstrijden van je tegenstander. Dat zegt vaak meer dan zijn plek.",
  "Zorg voor een goede bank. Er is altijd wel iemand met een zere teen.", "Verander niet je hele elftal tegelijk. Soms is één andere speler genoeg.", "Kijk na afloop naar de cijfers. Veel schoten en geen goal? Kijk dan eens naar je spits.",
  "Laat de bal het werk doen. Die wordt nooit moe.", "Koop geen speler omdat je zijn naam kent. Kijk naar zijn kwaliteit.", "Vergeet je verdediging niet. Een goal is leuk. Nul tegen is ook leuk.",
  "Kijk of je thuis speelt. Je eigen publiek helpt echt mee.", "Hoge druk is mooi, maar je spelers worden er moe van. Gebruik het slim.", "Verloren? Verander één ding tegelijk. Dan weet je wat er hielp.",
  "Blijf tot het einde kijken. De mooiste goal valt als jij net je jas zoekt.", "Zeg eens iets aardigs tegen je tegenstander. Daar schrikt hij het meest van.", "Let op gele kaarten. Te veel geel, en je speler mist een wedstrijd.",
  "Doe een bod met je hoofd, niet met je hart. Mijn hart kocht ooit drie keepers.", "Bouw aan je stadion, maar vergeet je elftal niet. Een stoel kan niet koppen.", "Kijk ook eens naar de club onder je. Die kijkt ook naar jou.",
  "Voorspel een uitslag en zeg erbij waarom. Raden kan mijn hond ook.", "Maak een plan voor de aftrap. Een servet is groot genoeg.", "Rust is ook trainen. Dat zeg ik al jaren tegen mijn vrouw, vanaf de bank.", "Vraag een klasgenoot naar zijn tactiek. Zegt hij niets? Dan is het vast een goede."];
/* het begin van de column. dn: de naam van de divisie */
const OPENING = [dn => "Mijn vrouw Ans zegt dat ik te veel over de " + dn + " praat. Dus schrijf ik het maar op.", dn => "Mijn koffie werd deze week drie keer koud. Dat krijg je met de " + dn + ".", dn => "Bij de bakker vroegen ze wie er wint in de " + dn + ". Ik stond er een halfuur. Het brood was op.",
  dn => "Vroeger had ik een fluitje en een grote mond. Nu heb ik alleen nog dit stukje over de " + dn + ".", dn => "Ik heb veertig jaar langs de lijn gestaan. Toch snap ik de " + dn + " nog steeds niet helemaal.", dn => "Mijn hond Buitenspel blafte deze week naar de ranglijst van de " + dn + ". Ik snap hem wel.",
  dn => "Ik wilde deze week de schuur opruimen. Toen dacht ik aan de " + dn + ". De schuur is nog vol.", dn => "De dokter zegt dat ik rustig aan moet doen. Hij weet niet dat ik de " + dn + " volg.", dn => "Ans vroeg waarom ik zo hard lachte. Ik las de uitslagen van de " + dn + ".",
  dn => "Ik heb een nieuw notitieboekje. Na één week " + dn + " is het al halfvol.", dn => "Sommige mensen kijken naar de sterren. Ik kijk naar de stand van de " + dn + ".", dn => "Ik deed deze week een dutje en droomde over de " + dn + ". Ik stond in het doel, in mijn pyjama.",
  dn => "Mijn buurman praat graag over het weer. Ik praat graag over de " + dn + ". Wij praten dus langs elkaar heen.", dn => "Het is stil in huis. Ans is naar haar zus. Eindelijk tijd voor de " + dn + "."];
const GROET = ["Tot volgende week. Als ik mijn bril vind.", "Ik ga de hond uitlaten. Tot de volgende keer.", "Mijn soep wordt koud. Tot volgende week.", "Ans roept. Tot volgende week.", "Zo, en nu koffie.", "Tot volgende week, langs de lijn.", "Dat was het. Mijn pen is leeg."];
const puntT = n => n === 1 ? "één punt" : tw(n) + " punten";
/* waar de column over kan gaan. Elk onderwerp kent alleen feiten uit de stand: { kop: [...], t: alinea, s: soort herinnering, kort: een zin voor als het niet het onderwerp is } */
function kolomThemas(rijen, n){
  const st = rijen.slice().sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv), een = st[0], twee = st[1], gat = een.p - twee.p, uit = [], pak = l => l[n % l.length];
  if (!gat) uit.push({ id: "gelijkop", s: "top", kop: ["Kraak: 'Twee clubs op één stoel'", "Toon Kraak: 'Wie schuift er een stukje op?'", "Kraak: 'Bovenaan is het dringen'"], kort: een.naam + " en " + twee.naam + " hebben allebei " + puntT(een.p) + ".",
    t: een.naam + " en " + twee.naam + " hebben allebei " + puntT(een.p) + ". " + pak(["Twee clubs op één stoel. Dat zit niet lekker, maar het is wel leuk om te zien.", "Ze delen nu de eerste plek. Delen is mooi. Maar niemand wil het lang.", "Ik hou van zulke weken. Dan kijk je vanzelf twee keer naar de stand."]) });
  else if (gat >= 6) uit.push({ id: "groot", s: "top", kop: ["Kraak zoekt een verrekijker voor de koploper", "Toon Kraak: 'Een ranglijst is geen muur'", "Kraak: 'Laat de slingers nog in de doos'"], kort: een.naam + " staat " + puntT(gat) + " voor op " + twee.naam + ".",
    t: een.naam + " staat " + puntT(gat) + " voor op " + twee.naam + ". " + pak(["Ik heb een verrekijker nodig om het verschil te zien. Knap gedaan.", "Dat is een flink stuk. Maar een ranglijst is geen muur. Hij kan bewegen.", "Mooi werk. Toch zou ik de slingers nog even in de doos laten."]) });
  else uit.push({ id: "klein", s: "top", kop: ["Kraak: 'Dat gat past in mijn broekzak'", "Toon Kraak: 'Pas op voor een hond op het veld'", "Kraak: 'Bestel nog geen taart'"], kort: een.naam + " staat " + puntT(gat) + " voor op " + twee.naam + ".",
    t: een.naam + " staat " + puntT(gat) + " voor op " + twee.naam + ". " + pak(["Zo'n voorsprong past in mijn broekzak. Daar zit ook een gat in.", "Eén natte bal, één hond op het veld, en alles is anders.", "Ik heb grotere voorsprongen zien verdwijnen. Vraag maar aan mijn oude voorzitter."]) });
  const r = rijen.map(x => ({ x, n: reeks(String(x.vorm || ""), q => q === "w") })).filter(q => q.n >= 3).sort((a, b) => b.n - a.n)[0];
  if (r) uit.push({ id: "reeks", s: "reeks", kop: ["Toon Kraak: 'Winnen is net als chips'", "Kraak: 'Pas op voor " + r.x.naam + "'", "Kraak: 'Wat eten ze daar toch?'"], kort: r.x.naam + " won de laatste " + tw(r.n) + " wedstrijden.",
    t: r.x.naam + " won de laatste " + tw(r.n) + " wedstrijden. " + pak(["Winnen is net als chips eten. Na één keer wil je meer.", "Ik zou die club volgende week liever niet tegenkomen. Ik zou een griepje krijgen.", "Zulke reeksen komen niet uit de lucht vallen. Daar is goed over nagedacht."]) });
  const dv = rijen.slice().sort((a, b) => b.dv - a.dv), dt = rijen.slice().sort((a, b) => a.dt - b.dt);
  if (dv[0].dv >= 3 && dv[0].dv > dv[1].dv) uit.push({ id: "goals", s: "goals", kop: ["Kraak: 'Koop daar een extra net'", "Toon Kraak: 'Daar vliegt de bal erin'", "Kraak over " + dv[0].dv + " goals en koude koffie"], kort: dv[0].naam + " maakte de meeste goals: " + dv[0].dv + ".",
    t: "Niemand scoort zo veel als " + dv[0].naam + ". Ze maakten al " + dv[0].dv + " goals. " + pak(["Als keeper zou ik daar slecht van slapen. Of ik zou twee paar handschoenen meenemen.", "Ik zou er een tweede keeper neerzetten. Dat mag niet, ik weet het.", "Koop daar geen koffie tijdens de wedstrijd. Je mist altijd iets."]) });
  if (dt[0].g >= 2 && dt[0].dt < dt[1].dt) uit.push({ id: "dicht", s: "dicht", kop: ["Kraak: 'Daar komt nog geen muis langs'", "Toon Kraak: 'Een goed slot is ook mooi'", "Kraak: 'Verdedigen is geen straf'"], kort: dt[0].naam + " kreeg de minste goals tegen: " + dt[0].dt + ".",
    t: dt[0].naam + " kreeg pas " + (dt[0].dt === 1 ? "één goal" : dt[0].dt ? dt[0].dt + " goals" : "nul goals") + " tegen. Minder dan elke andere club. " + pak(["Daar komt nog geen muis langs. Zelfs niet een kleine.", "Iedereen klapt voor een goal. Ik klap ook voor een goed slot.", "Die deur zit op slot, en de sleutel ligt in de sloot."]) });
  const g = rijen.map(x => ({ x, v: String(x.vorm || "").slice(-5) })).map(q => Object.assign(q, { n: q.v.split("g").length - 1 })).filter(q => q.n >= 3).sort((a, b) => b.n - a.n)[0];
  if (g) uit.push({ id: "gelijk", s: "gelijk", kop: ["Kraak: 'Eerlijk delen is ook een kunst'", "Toon Kraak: 'Een punt is ook een punt'", "Kraak en het raadsel van het gelijkspel"], kort: g.x.naam + " speelde " + tw(g.n) + " van de laatste " + tw(g.v.length) + " wedstrijden gelijk.",
    t: g.x.naam + " speelde " + tw(g.n) + " van de laatste " + tw(g.v.length) + " wedstrijden gelijk. " + pak(["Eerlijk delen is ook een kunst. Mijn broer leert het nooit.", "Verslaan is dus lastig. Ik zou het best eens willen zien.", "Een punt is een punt. Spaar er genoeg, en je hebt een stapel."]) });
  const som = rijen.reduce((t, x) => t + x.dv, 0), wed = rijen.reduce((t, x) => t + x.g, 0) / 2, gem = Math.round(som / Math.max(1, wed));
  if (wed >= 4) uit.push({ id: "teller", s: "goals", kop: ["Kraak telt " + som + " goals op zijn vingers", "Toon Kraak: 'Ik was de tel kwijt'", "Kraak: 'Arme netten'"], kort: "In deze divisie vielen al " + som + " goals.",
    t: "Ik heb alle goals van dit seizoen geteld. Het zijn er " + som + ". Dat is ongeveer " + eens(gem, "goal", "goals") + " per wedstrijd. " + pak(["Ik kwam vingers tekort. De tenen van Ans telden ook mee.", "Ik was halverwege de tel kwijt. Toen moest ik opnieuw beginnen.", "Arme netten. Niemand vraagt ooit hoe het met hen gaat."]) });
  const vier = st[3] && een.p - st[3].p; if (st[3] && vier <= 4 && gat) uit.push({ id: "krap", s: "los", kop: ["Kraak: 'Vier clubs onder één paraplu'", "Toon Kraak: 'Ik durf het niet te zeggen'", "Kraak ziet een rij bij de kassa"], kort: "De nummers 1 en 4 schelen maar " + puntT(vier) + ".",
    t: "De nummers 1 en 4 schelen maar " + puntT(vier) + ". " + pak(["Die vier passen samen onder één paraplu. Wie wordt er het eerst nat?", "Ik durf niet te zeggen wie er wint. En ik durf altijd alles te zeggen.", "Het is net een rij bij de kassa. Iedereen wil voor."]) });
  return uit;
}
/* de column. rijen: [{ naam, p, dv, dt, g, vorm }]. week: een vast nummer dat elke week een hoger is: zo komt elk stukje aan de beurt */
export function schrijfKolom(C, div, rijen, week){
  if (rijen.length < 4 || !rijen.some(x => x.g > 0)) return null;
  const n = week + (div || 1) * 5, r = C.rng(C.hash("kolom:" + n)), th = kolomThemas(rijen, n), A = th[n % th.length], rest = th.filter(q => q !== A), B = rest.length ? rest[(n + 1) % rest.length] : null;
  /* om de week een herinnering over het onderwerp, anders een losse */
  const q = Math.floor(n / 2), lijst = n % 2 && A.s !== "los" ? ANEKDOTES[A.s] : ANEKDOTES.los, an = lijst[q % lijst.length];
  /* alleen een verhaal over vroeger krijgt "vroeger" ervoor. Gaat het over iets van nu, dan is het iets heel anders */
  const toen = /\b(ooit|vroeger|een keer|Na vier zeges|Na een gelijkspel|Bij een gelijkspel|eerste jaar|eerste elftal)\b/.test(an.split(". ").slice(0, 2).join(". "));
  const tekst = [A.t, kies2(r, toen ? ["", "Dat doet me denken aan vroeger. ", "Ik heb daar nog een verhaal over. "] : ["Iets heel anders. ", "O ja, nog iets. ", "Even iets tussendoor. "]) + an];
  if (B) tekst.push(kies2(r, ["En dan nog iets. ", "Ik zag nog meer. ", "Nog even over de stand. "]) + B.kort + " " + kies2(r, ["Schrijf dat maar op.", "Ik zeg niets. Ik zeg het alleen.", "Daar hoor je nog meer over.", "Dat vertel ik straks aan de hond."]));
  tekst.push("Mijn tip: " + TIPS[(n * 5) % TIPS.length].replace(/^./, c => c.toLowerCase()) + " " + GROET[n % GROET.length]);
  return { soort: "column", kop: A.kop[n % A.kop.length], intro: OPENING[(n * 3) % OPENING.length](C.divNaam(div)), tekst, schrijver: "Toon Kraak" };
}
const kies2 = (r, l) => l[Math.floor(r() * l.length)];
function schud(r, v, goed, fout){ const o = [goed].concat(fout).map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return { v, o, g: o.indexOf(goed) }; }

/* ---------- ingezonden brieven: twee verzonnen supporters, twee meningen ----------
   a is de eerste brief, b het antwoord. In b staat altijd de reden waar de leesvraag over gaat */
const SCHRIJVERS = [["Joke de Wit", "Karel Bos"], ["Hennie Kok", "Ruud Smit"], ["Tineke Vos", "Bram Dekker"], ["Wim Jansen", "Ria Mulder"], ["Sjaan Pool", "Gerrit Blik"], ["Koos Worst", "Annie Kaas"], ["Dirk Regenjas", "Truus Lawaai"]];
const BRIEVEN = [
  { over: "de toeter op de tribune", kop: "mag de toeter mee naar binnen?", a: "Mijn toeter hoort bij voetbal. Zonder lawaai is het net een bibliotheek. Bij elke goal toeter ik drie keer. En als mijn broodje op is ook.",
    b: "Ik zit vlak voor die toeter. Mijn hoed waait ervan af. Maar dit is het ergste: ik kan het fluitje niet meer horen. Juich met je mond. Dat kan ook hard.", v: "Wat vindt {B} het ergste aan de toeter?", goed: "Het fluitje is niet meer te horen", fout: ["De hoed waait weg", "De toeter is te duur"] },
  { over: "de VAR", kop: "weg met de VAR, of juist niet?", a: "De VAR duurt mij te lang. Ik had mijn buurman al omhelsd. Ik ken die man niet eens! En toen telde de goal niet.",
    b: "Wachten is vervelend, dat klopt. Maar een goal uit buitenspel is niet eerlijk. Ik wacht liever even op een eerlijke uitslag. En die buurman vond het vast gezellig.", v: "Waarom wil {B} wel even wachten?", goed: "Dan is de uitslag eerlijk", fout: ["Dan kun je een broodje halen", "Dan kan de buurman naar huis"] },
  { over: "kopen of zelf opleiden", kop: "kopen of zelf opleiden?", a: "Ik snap dat dure kopen niet. Een talent uit de jeugd wordt elk jaar beter. Mijn tomatenplant ook, maar die kan niet koppen.",
    b: "Mooi, zo'n talent. Maar hij moet nog groeien. Ik wil deze week al winnen! Dan heb je een speler nodig die nu goed is. Van wachten win je niet.", v: "Waarom wil {B} een speler kopen?", goed: "Om nu al te winnen", fout: ["Omdat kopen goedkoper is", "Omdat talenten niet kunnen koppen"] },
  { over: "de koploper", top: 1, kop: "is {K} al kampioen?", a: "{K} wordt kampioen. Dat ziet mijn kat ook. De club staat na {R} bovenaan. Ik heb de slingers al gekocht.",
    b: "Laat die slingers maar in de doos. Er kan nog veel gebeuren. Een paar blessures, en alles is anders. Ik heb zelf nog slingers van drie jaar geleden.", v: "Waarom is {B} nog niet zeker?", goed: "Er kan nog veel gebeuren", fout: ["De slingers zijn te duur", "De koploper speelt te vaak uit"] },
  { over: "hoge druk", kop: "altijd rennen of rustig wachten?", a: "Altijd aanvallen, altijd rennen! Pak de bal af bij hun doel. Dan ben je er al bijna. Ik word al moe van het kijken, zo mooi is het.",
    b: "Kijken is gratis, rennen niet. Hoge druk kost veel fitheid. Na een uur lopen je spelers als mijn opa. Ik wacht liever rustig af.", v: "Welk nadeel van hoge druk noemt {B}?", goed: "Het kost veel fitheid", fout: ["Het levert geen kansen op", "Het is saai om te zien"] },
  { over: "zingen op de tribune", kop: "moet iedereen meezingen?", a: "De halve tribune zit stil. Zing mee! Vals is niet erg. Ik zing al dertig jaar vals en niemand gaat weg. Nou ja, bijna niemand.",
    b: "Ik zit voor die zanger. Stil kijken is ook fijn. Dan zie ik wie er vrij loopt. Wie met zijn ogen dicht zingt, mist de goal.", v: "Wat ziet {B} door stil te kijken?", goed: "Wie er vrij loopt", fout: ["Wie er vals zingt", "Wie er naar huis gaat"] },
  { over: "de aanvoerder", kop: "wie verdient de band om de arm?", a: "De beste speler krijgt de band. Klaar! Iedereen kijkt toch al naar hem. En zo'n band staat vast mooi bij zijn schoenen.",
    b: "De beste speler zegt soms geen woord. Een aanvoerder moet juist praten en helpen. Mijn tante zou een goede zijn. Die praat negentig minuten door.", v: "Wat moet een aanvoerder doen volgens {B}?", goed: "Praten en helpen", fout: ["De meeste goals maken", "Mooie schoenen dragen"] },
  { over: "verdedigen", kop: "is verdedigen saai?", a: "Elf man voor het doel? Dan kijk ik liever naar de wasmachine. Die draait tenminste rond. Ik kom voor goals!",
    b: "Ik vind verdedigen juist spannend. Een kleine club kan zo van een grote winnen. Elke bal kan erin gaan. Mijn nagels zijn na afloop altijd op.", v: "Wat is er mooi aan verdedigen volgens {B}?", goed: "Een kleine club kan zo van een grote winnen", fout: ["Er vallen dan meer goals", "De wedstrijd is sneller klaar"] },
  { over: "een groter stadion", kop: "eerst stoelen of eerst spelers?", a: "Bouw eerst een groot stadion. Meer stoelen is meer publiek. Meer publiek is meer munten. En ik wil een stoel zonder kauwgom.",
    b: "Wat moet je met lege stoelen? Eerst moet je wedstrijden winnen. Dan komen de mensen vanzelf. Bouwen kan daarna nog. En kauwgom zit overal.", v: "Wat moet er eerst gebeuren volgens {B}?", goed: "Wedstrijden winnen", fout: ["Meer stoelen bouwen", "De kauwgom weghalen"] },
  { over: "juichen na een goal", kop: "hoelang mag je juichen?", a: "Een dansje, een salto, een rondje om het veld. Juichen mag van mij een kwartier duren. Een goal is een feest!",
    b: "Hou het kort. Ik zag ooit een ploeg nog dansen in het hoofd. Ze letten niet op. Een minuut later maakte de tegenstander gelijk. Dat was een kort feest.", v: "Wat ging er mis bij die ploeg?", goed: "De tegenstander maakte gelijk", fout: ["Een speler viel bij zijn salto", "De scheidsrechter danste mee"] },
  { over: "de rust", kop: "moet de rust langer duren?", a: "De rust is te kort. Ik sta in de rij voor patat. Kom ik terug, staat het ineens 2-0! Maak er een halfuur van.",
    b: "Een langere rust is niet slim. De spelers worden dan koud. Met koude benen raak je sneller geblesseerd. Neem brood mee van huis. Daar is geen rij.", v: "Waarom wil {B} geen langere rust?", goed: "De spelers worden dan koud", fout: ["De patat wordt dan koud", "De rij wordt dan langer"] },
  { over: "een mascotte", kop: "moet er een gans langs de lijn?", a: "Elke club moet een mascotte hebben. Een grote gans bijvoorbeeld. Kinderen vinden dat leuk. En de tegenstander raakt in de war.",
    b: "Ik zat ooit in zo'n pak. Het was warmer dan een oven. Je ziet ook bijna niets. Ik heb een uur lang voor de verkeerde club staan zwaaien.", v: "Waarom zwaaide {B} voor de verkeerde club?", goed: "In het pak zie je bijna niets", fout: ["De clubs hadden hetzelfde shirt", "Het was te warm in het pak"] },
  { over: "een vieze sjaal", kop: "brengt een vieze sjaal geluk?", a: "Ik was mijn sjaal nooit. We wonnen ooit terwijl er mosterd op zat. Dus die mosterd blijft.",
    b: "Ik zit naast die sjaal. Was hem! De mijne is schoon, en wij winnen ook. Dat komt door goed trainen. Mosterd kan niet voetballen.", v: "Waardoor win je volgens {B}?", goed: "Door goed te trainen", fout: ["Door een vieze sjaal", "Door veel mosterd"] },
  { over: "elke week een ander elftal", kop: "vaak wisselen of juist niet?", a: "Nieuwe week, nieuw elftal! Dan weet de tegenstander nooit wat er komt. Ik zet thuis ook elke week de bank ergens anders.",
    b: "Laat die ploeg eens staan. Spelers die elkaar kennen, vinden elkaar sneller. En zet die bank terug. Straks gaat er iemand naast zitten.", v: "Waarom wil {B} steeds hetzelfde elftal?", goed: "Spelers vinden elkaar dan sneller", fout: ["Wisselen kost te veel munten", "De tegenstander schrikt daarvan"] },
  { over: "eerder weggaan", kop: "mag je eerder naar huis?", a: "Ik ga altijd weg in minuut 80. Dan sta ik niet in de rij bij de fietsen. En de soep is nog warm.",
    b: "Ik blijf tot het fluitje. De spannendste goals vallen vaak laat. Mijn broer ging een keer eerder weg en miste er drie. De soep was wel lekker, zei hij.", v: "Waarom blijft {B} tot het einde?", goed: "Er vallen vaak late goals", fout: ["De soep is dan beter", "Er is dan geen rij bij de fietsen"] },
  { over: "de kleur van het shirt", kop: "moet het shirt feller?", a: "Maak ons shirt knalgeel. Dan zie je elkaar goed staan. Mijn kanarie is ook geel, en die raak ik nooit kwijt.",
    b: "Fel is mooi, maar de tegenstander ziet je dan ook beter. En mijn oma breide al zes sjaals in de oude kleur. Zij begint niet opnieuw.", v: "Welk nadeel van een fel shirt noemt {B}?", goed: "De tegenstander ziet je beter", fout: ["Een kanarie schrikt ervan", "Het shirt wordt sneller vies"] }
];
const BRIEFSLOT = ["Met wie ben jij het eens? Een mening is pas sterk als er een reden bij staat.", "Wie heeft er gelijk? Zoek in elke brief de reden. Die maakt een mening sterk.", "En jij? Kies een kant en bedenk zelf ook een reden."];
/* info: koploper (clubnaam), ronde, rondes (hoeveel er zijn in een seizoen) */
export function schrijfPost(C, nr, info, zaad){
  const r = C.rng(zaad), mod = (i, n) => ((i % n) + n) % n, [A, B] = SCHRIJVERS[mod(nr, SCHRIJVERS.length)];
  /* is het seizoen net begonnen of bijna klaar, dan is "kampioen" geen goede vraag */
  let x = BRIEVEN[mod(nr, BRIEVEN.length)]; if (x.top && (!info.koploper || (info.ronde || 0) < 3 || (info.rondes && info.rondes - info.ronde < 5))) x = BRIEVEN[mod(nr + 7, BRIEVEN.length)];
  const vul = t => t.split("{B}").join(B).split("{K}").join(info.koploper || "").split("{R}").join((info.ronde || 0) + " rondes");
  return { soort: "brieven", kop: "Brieven: " + vul(x.kop), intro: kies2(r, ["Twee supporters, twee meningen.", "Twee brieven, en ze zijn het niet eens.", "De postbode had het druk. Twee supporters kregen ruzie op papier."]) + " Deze keer gaat het over " + x.over + ".",
    tekst: [A + " schrijft: “" + vul(x.a) + "”", B + " reageert: “" + vul(x.b) + "”", BRIEFSLOT[mod(nr, BRIEFSLOT.length)]], lv: schud(r, vul(x.v), x.goed, x.fout) };
}

/* ---------- het gerucht ----------
   Dat is een oefening in zeker en niet zeker. De speler zelf zegt en doet niets: alleen naamloze mensen fluisteren.
   De kop eindigt op " voor <naam>?": daar haalt de krant het gezicht vandaan */
const GEFLUISTER = ["Een man met een zonnebril zou op de tribune hebben gezeten. Het regende die dag.", "Een buschauffeur zou het hebben gehoord. Van wie? Dat weet hij niet meer.", "In de kantine zou iemand er meer van weten. Je moet dan wel eerst een broodje kopen.", "Er zou al een shirt met zijn naam klaarliggen. Niemand heeft het gezien.",
  "De papegaai van de terreinman zou het steeds herhalen. Hij zegt ook dat de maan van kaas is.", "Iemand zou een geheime brief hebben gevonden. Het bleek een boodschappenlijstje.", "Een kapper zou het hebben verteld. Hij had net zijn bril af.", "Een vrouw in de bus zou alles weten. Ze stapte helaas bij de volgende halte uit.",
  "Er zou een dure auto bij het stadion hebben gestaan. Hij was van de tandarts.", "Het zou op een briefje staan, onder een bierviltje. Dat viltje is nu weg.", "De neef van een buurman zou het zeker weten. Die neef wist vorig jaar ook al alles.", "Er zou een vreemde man met een verrekijker zijn gezien. Hij zocht een uil."];
export function schrijfFluister(C, nr, info, zaad){
  const s = info.speler; if (!s || !s.naam || !s.club) return null;
  const r = C.rng(zaad), n = ((nr % 12) + 12) % 12, wie = info.div === 1 ? "een grote club uit het buitenland" : "een club uit een hogere divisie", w = ["Het schijnt dat", "Misschien", "Ze zeggen dat"][n % 3];
  const begin = w === "Misschien" ? "Misschien wil " + wie + " " + s.naam + " van " + s.club + " hebben. Die club zou al hebben gebeld." : w + " " + wie + " naar " + s.naam + " van " + s.club + " kijkt. Die club zou al een bod klaar hebben.";
  const feit = s.naam + " maakte dit seizoen " + (s.g === 1 ? "één goal" : s.g + " goals"), vraag = [
    () => schud(r, "Aan welke woorden zie je dat de krant het niet zeker weet?", "“" + w + "” en “zou”", ["“dit seizoen” en “goals”", "“feit” en “lijst”"]),
    () => schud(r, "Weet de krant zeker dat er een bod komt op " + s.naam + "?", "Nee, niemand heeft gezegd dat het klopt", ["Ja, de club heeft het zelf gezegd", "Ja, er is al betaald"]),
    () => schud(r, "Wat is in dit stukje wél een feit?", "Het aantal goals van " + s.naam, ["Het telefoontje van de andere club", "Het verhaal van de tribune"])][Math.floor(n / 3) % 3];
  return { soort: "gerucht", kop: ["Gerucht: komt er een grote club voor ", "Gerucht: een nieuw shirt voor ", "Gerucht: ligt er een bod voor ", "Gerucht: een dikke envelop voor "][n % 4] + s.naam + "?",
    intro: kies2(r, ["Op de tribune wordt gefluisterd.", "Iedereen heeft het gehoord. Niemand weet van wie.", "Psst. Heb je het al gehoord?", "Een gerucht gaat sneller dan een spits."]) + " Wat is zeker, en wat niet?",
    tekst: [begin + " " + GEFLUISTER[n], "Wat weten we wel? " + feit + ". Dat is een feit: het staat in de lijst van topscorers.", "Wat weten we niet? Of er echt een bod komt. Niemand heeft gezegd dat het klopt. Dus blijft het een gerucht, hoe hard je ook fluistert."], lv: vraag() };
}
