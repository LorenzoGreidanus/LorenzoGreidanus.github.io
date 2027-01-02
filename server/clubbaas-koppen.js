/* ============================================================================
   CLUBBAAS, DE KRANT VANAF UPDATE 2.2: betere koppen en eerste zinnen, en geen kwetsende zinnen meer.
   De schrijf-functies in clubbaas.js maken het artikel zoals altijd. Daarna loopt beter() er een keer overheen, voordat
   de krant het bewaart en voordat de leesvraag bij een verslag gemaakt wordt: de vraag past dus altijd bij de nieuwe tekst.
   Oude artikelen blijven zoals ze zijn. Zolang 2.2 dicht is, roept niemand beter() of zacht() aan.

   De regels: de kop vertelt wat er gebeurde; de eerste regel die klopt, wint; hoogstens 60 tekens; een vorm uit de vorige
   twee edities slaan we over; een club staat hoogstens in twee koppen, een speler in een; de eerste zin voegt iets toe;
   toeschouwers, schoten en balbezit staan in a.cij (het blokje In cijfers), niet in de inleiding; over een verliezer
   staat er niets lelijks. a.kv is de gebruikte vorm (soort, regel en variant), a.kn de sterkte van het nieuws (laag = sterk).
   ============================================================================ */
import { verhaal, vooruitTekst } from "./clubbaas-verhaal.js";
export const TW = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf", "dertien", "veertien", "vijftien", "zestien", "zeventien", "achttien", "negentien", "twintig"];
export const MAXKOP = 60;
export function tw(n){ return TW[n] || String(n); }
export function hl(t){ t = String(t || ""); return t.replace(/^een(?= )/, "eén").replace(/^(.)/, x => x.toUpperCase()); }
const eens = (n, een, meer) => n === 1 ? "één " + een : tw(n) + " " + meer;
const pt = n => n === 1 ? "1 punt" : n + " punten";

/* wat een schrijf-functie wist, voor bij het artikel. Staat niet in het artikel zelf en wordt dus nooit bewaard */
const WEET = new WeakMap();
export function weet(a, d){ if (a) WEET.set(a, d); return a; }

/* hoe een kop gebouwd is: een vraag, een citaat, een dubbele punt, twee zinnen... Te veel van dezelfde bouw in een krant leest saai */
export function bouw(k){
  return /\?/.test(k) ? "vraag" : /(^|: )['\u2018]/.test(k) ? "citaat" : /: /.test(k) ? "dubbel" : /[.!] ./.test(k) ? "zinnen" : /^(\d|E\u00e9n |Twee |Drie |Vier |Vijf |Zes |Zeven |Acht |Negen |Tien |Elf |Twaalf )/.test(k) ? "getal" : /, /.test(k) ? "komma" : "zin";
}
/* kiest een vorm. vormen: lijst van koppen; [kop, n] is een droge kop, alleen als de rest niet past. st (per krant): { recent: [vormen van de vorige twee edities], koppen: [koppen van nu], ed } */
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
export function kies(regel, vormen, st, namen){
  const kan = vormen.map((k, i) => Array.isArray(k) ? { k: k[0], droog: k[1], i } : { k, droog: 0, i }).filter(x => x.k).map(x => Object.assign(x, { id: regel + LETTERS[x.i] }));
  const start = (namen || []).join("").length + (st.ed || 0), al = (st.koppen || []).map(bouw);
  const straf = x => {
    let n = x.droog + (x.k.length > MAXKOP ? 1000 + x.k.length : 0);
    if ((st.recent || []).indexOf(x.id) >= 0) n += 40;
    if ((st.nu || []).indexOf(x.id) >= 0) n += 60;
    (namen || []).forEach(c => { if (c && x.k.indexOf(c) >= 0){ const q = (st.koppen || []).filter(k => k.indexOf(c) >= 0).length; if (q >= 2) n += 20; } });
    const b = bouw(x.k); n += al.filter(q => q === b).length * 7;
    return n + ((x.i + start) % vormen.length) * (st.draai || 6) / vormen.length;
  };
  const best = kan.slice().sort((a, b) => straf(a) - straf(b))[0];
  (st.nu = st.nu || []).push(best.id); (st.koppen = st.koppen || []).push(best.k);
  return { kop: best.k, kv: best.id };
}
/* een eerste zin: de vorm die deze krant het minst gebruikte, met een vast begin per wedstrijd */
function zeg(st, soort, z, vormen){
  const al = st.zeg = st.zeg || {}, l = vormen.map((t, i) => ({ t, id: soort + i, i })).filter(x => x.t), n = l.length;
  const x = l.sort((a, b) => (al[a.id] || 0) - (al[b.id] || 0) || (a.i + z) % n - (b.i + z) % n || a.i - b.i)[0]; al[x.id] = (al[x.id] || 0) + 1; return x.t;
}
const minuten = n => n === 1 ? "één minuut" : tw(n) + " minuten";

/* ---------- het wedstrijdverslag ---------- */
export const STUNT_VANAF = 4;
export function verslagFeiten(sim, A, B, info){
  const s = sim.score, wk = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1, c = [A, B], goals = (sim.momenten || []).filter(x => x.s === "goal" && x.stand);
  const W = wk >= 0 ? c[wk] : null, L = wk >= 0 ? c[1 - wk] : null, plek = (info || {}).plek || {}, d = { wk, W: W && W.naam, L: L && L.naam, A: A.naam, B: B.naam, goals };
  /* de stand altijd zoals op het scorebord: de thuisclub eerst. Draait hij halverwege om, dan denkt een lezer aan een fout */
  d.s = s[0] + "-" + s[1]; d.ver = Math.abs(s[0] - s[1]);
  /* drie goals of meer van een speler van de winnaar */
  const per = {}; goals.forEach(g => { const k = g.naam + "|" + g.k; (per[k] = per[k] || []).push(g.m); });
  const top = Object.keys(per).sort((a, b) => per[b].length - per[a].length)[0];
  if (top && per[top].length >= 3 && +top.slice(top.lastIndexOf("|") + 1) === wk) d.drie = { naam: top.slice(0, top.lastIndexOf("|")), n: per[top].length, van: per[top][0], tot: per[top][per[top].length - 1] };
  /* de grootste achterstand per kant */
  d.ach = [0, 1].map(k => { let b = null; goals.forEach(g => { const x = g.stand[1 - k] - g.stand[k]; if (x > (b ? b.d : 0)) b = { d: x, st: g.stand.join("-"), m: g.m }; }); return b; });
  const l = goals[goals.length - 1] || null;
  d.beslis = wk >= 0 ? goals.filter(g => g.k === wk && g.stand[wk] === s[1 - wk] + 1 && g.stand[1 - wk] <= s[1 - wk]).pop() || l : l;
  d.gelijkLaat = wk < 0 && l && l.m >= 85 ? l : null;
  /* in de eerste rondes zegt de ranglijst nog niets */
  if (W && ((info || {}).ronde || 99) >= STUNT_VANAF && plek[W.id] && plek[L.id] && plek[W.id] - plek[L.id] >= 3) d.stunt = [plek[W.id], plek[L.id]];
  const kee = k => ((sim.elf || [])[k] || []).filter(x => x.pos === "KEE")[0];
  const wissels = (sim.momenten || []).filter(x => x.s === "wissel" && x.in);
  if (W && s[1 - wk] === 0 && kee(wk) && !wissels.some(x => x.k === wk && x.uit === kee(wk).naam)){ d.keeper = kee(wk).naam; d.red = (sim.opDoel || [])[1 - wk] || 0; }
  if (s[0] + s[1] === 0) d.red = ((sim.opDoel || [])[0] || 0) + ((sim.opDoel || [])[1] || 0);
  d.sch = sim.schoten || [0, 0];
  /* kleine dingen waar een leuke kop in zit: de paal, een vroege goal, een invaller en twee goals vlak na elkaar */
  d.hout = (sim.momenten || []).filter(x => x.extra === "paal" || x.extra === "lat");
  if (goals[0] && goals[0].m <= 4) d.vroeg = goals[0];
  if (d.beslis && wk >= 0) d.inval = wissels.filter(x => x.k === wk && x.in === d.beslis.naam && x.m <= d.beslis.m)[0];
  goals.forEach((g, i) => { const v = goals[i - 1]; if (!d.snel && v && wk >= 0 && v.k === wk && g.k === wk && g.m - v.m <= 3 && (v.m <= 45) === (g.m <= 45)) d.snel = [v, g]; });
  return d;
}
/* de kop wil dat je verder leest, de eerste zinnen vertellen wat de kop nog niet zegt. Alles klopt met de wedstrijd.
   Let op de leesvraag: nooit "<club> schoot" in de inleiding, en niets over een pass */
function verslagKop(d, st, o){
  o = o || {};
  const W = d.W, L = d.L, b = d.beslis, nm = [d.A, d.B].concat(d.drie ? d.drie.naam : b ? b.naam : []), k = (r, l) => Object.assign({ regel: r }, kies("v" + r, l, st, nm));
  const z = nm.join("").length + d.goals.reduce((n, g) => n + g.m, 0), zin = (soort, l) => zeg(st, soort, z, l), totaal = d.goals.length, wl = d.s.split("-").map(Number), wg = W ? wl[d.wk] : 0, lg = W ? wl[1 - d.wk] : 0;
  const met = W ? zin("met", [d.A + " tegen " + d.B + " werd " + d.s + ". " + W + " wint dus.", "Het werd " + d.s + " bij " + d.A + " tegen " + d.B + ". De winst is voor " + W + ".", "De eindstand bij " + d.A + " tegen " + d.B + " is " + d.s + ". " + W + " wint."]) : "";
  const goal = b ? zin("goal", [b.naam + " maakte in minuut " + b.m + " de winnende goal.", "De winnende goal viel in minuut " + b.m + ", van " + b.naam + ".", "Het verschil? Dat maakte " + b.naam + " in minuut " + b.m + "."]) : "";
  if (d.drie){
    const min = d.drie.tot - d.drie.van, n = d.drie.n, naam = d.drie.naam;
    return Object.assign(k(1, [n === 3 ? "Drie keer " + naam : hl(tw(n)) + " goals, één naam: " + naam, n === 3 ? "Goal, goal, goal: " + naam : "", "Wie stopt " + naam + "? Vandaag niemand", "Eén speler, " + tw(n) + " goals", naam + " scoort. En scoort. En scoort", min >= 3 && min <= 45 ? hl(tw(n)) + " goals in " + min + " minuten" : "", "Hoe vaak past " + naam + " op het scorebord?", "De bal van vandaag is voor " + naam, [naam + " scoort er " + tw(n), 9]]),
      { intro: zin("drie", [min > 1 ? naam + " scoorde in minuut " + d.drie.van + " voor het eerst. In minuut " + d.drie.tot + " stond de teller op " + tw(n) + "." : "", min > 1 ? "Tussen de eerste en de laatste goal van " + naam + " zaten " + min + " minuten." : "", "Het scorebord kon de naam " + naam + " wel laten staan."]) + " " + met });
  }
  if (W && d.ach[d.wk] && d.ach[d.wk].d >= 2){
    const a = d.ach[d.wk];
    return Object.assign(k(2, [W + " stond " + a.st + " achter. En toen?", "Van " + a.st + " naar " + d.s + ". Hoe dan?", "Nooit te vroeg naar huis gaan", hl(tw(a.d)) + " goals achter? Geen probleem voor " + W, "Het leek voorbij, maar het begon pas", "De grote inhaalrace van " + W, "Ga nooit weg bij " + a.st, [W + " stond " + a.st + " achter en wint toch", 9]]),
      { intro: zin("om", ["Na " + a.m + " minuten leek het klaar. Dat was het niet.", "In minuut " + a.m + " stond " + W + " nog " + tw(a.d) + " goals achter.", "Wie na " + a.m + " minuten wegging, miste het mooiste deel."]) + " " + (b ? goal + " " : "") + met });
  }
  if (W && b && b.m >= 85) return Object.assign(k(3, ["Wie vroeg naar huis ging, miste minuut " + b.m, "Minuut " + b.m + ": " + (b.stand[d.wk] - 1 === b.stand[1 - d.wk] ? W + " wint alsnog" : "de beslissing voor " + W), "Bijna klaar. En toen kwam " + b.naam, "Geduld! De winnende goal viel in minuut " + b.m, "Waarom je altijd tot het einde blijft", "De klok stond op " + b.m + ". Toen ging hij erin", "Het mooiste kwam pas in minuut " + b.m, [b.naam + " beslist het in minuut " + b.m, 9]]),
    { intro: zin("laat", ["Het bleef heel lang spannend.", "Veel supporters zochten hun jas al.", "De scheidsrechter keek al bijna op zijn horloge."]) + " " + (o.beker ? "Het werd " + d.s + ". " + W + " wint." : zin("lpt", ["Het werd " + d.s + ". De drie punten gaan naar " + W + ".", "Toen werd het toch nog " + d.s + ". " + W + " wint."])) });
  if (d.stunt){ const er = d.stunt[0] - d.stunt[1] - 1;
    return Object.assign(k(4, ["Nummer " + d.stunt[0] + " wint van nummer " + d.stunt[1] + ". Knap!", "Een ranglijst kan niet voetballen", W + " verrast de nummer " + d.stunt[1], "Plek " + d.stunt[0] + "? Daar trekt " + W + " zich niets van aan", "De ranglijst klopte vandaag even niet", W + " doet het gewoon", ["Verrassing: " + W + " wint van " + L, 9]]),
      { intro: zin("stunt", ["Vooraf stonden er " + tw(er) + " clubs tussen " + W + " en " + L + ".", "Op de ranglijst was het verschil groot. Op het veld niet.", "Dit had je vooraf niet zomaar voorspeld."]) + " " + met }); }
  if (d.verras && W) return Object.assign(k(13, [W + " verrast " + L, "Een ranglijst kan niet voetballen", "Had jij dit voorspeld? " + W + " wint", "Grote verrassing bij " + d.A, W + " doet het gewoon", ["Verrassing: " + W + " wint van " + L, 9]]), { intro: goal + " " + met });
  if (d.gelijkLaat){
    const g = d.gelijkLaat, c = [d.A, d.B][g.k], v = [d.A, d.B][1 - g.k];
    return Object.assign(k(5, [g.naam + " redt een punt voor " + c, "Minuut " + g.m + ": " + g.naam + " maakt gelijk", "Dacht je dat het klaar was? Kijk naar minuut " + g.m, "Bijna tijd. En toen was het gelijk", "Voetbal duurt langer dan " + (g.m - 1) + " minuten", "Toch nog een punt voor " + c, [c + " pakt een punt in minuut " + g.m, 9]]),
      { intro: zin("gl", ["Tot minuut " + g.m + " stond " + v + " nog voor. Toen werd het " + d.s + ".", v + " was er bijna. Toen viel er toch nog een goal, en werd het " + d.s + ".", "Het werd " + d.s + " tussen " + d.A + " en " + d.B + ". Maar dat duurde wel even."]) });
  }
  const hout = d.hout.length, paal = hout ? d.hout[0].extra : "";
  if (!totaal && !W){
    const n = d.red, sch = d.sch[0] + d.sch[1];
    return Object.assign(k(6, [sch > 7 ? "Veel schoten, nul goals" : "", n >= 6 ? hl(tw(n)) + " reddingen, geen goals" : "", n >= DRUK ? "De keepers pakten alles: 0-0" : "", "Wie heeft de goals verstopt?", hout ? "De " + paal + " was de beste verdediger" : "", "De bal wilde er niet in", "Twee netten, en ze bleven allebei leeg", "Zoek de goal. Hij is er niet", ["Het bleef 0-0 bij " + d.A, 9]]),
      { intro: sch > 1 ? zin("nul", [d.A + " en " + d.B + " probeerden van alles. Toch bleef het 0-0.", "Negentig minuten voetbal en geen goal. Hoe kan dat?", d.A + " en " + d.B + " krijgen allebei een punt. Juichen kon niemand."]) : "Het werd 0-0. " + d.A + " en " + d.B + " krijgen allebei een punt." });
  }
  if (!W){
    const t = d.ach[0] && d.ach[0].d >= 2 ? 0 : d.ach[1] && d.ach[1].d >= 2 ? 1 : -1, c = t >= 0 ? [d.A, d.B][t] : "", een = "Het eindigde in " + d.s + ", dus beide clubs krijgen een punt.";
    if (c) return Object.assign(k(10, ["Van " + d.ach[t].st + " naar " + d.s + ". Wat een middag", hl(tw(d.ach[t].d)) + " goals achter, en toch niet verloren", "Opgeven? Niet bij " + c, c + " haalt een punt uit de prullenbak", "Denk je dat " + d.ach[t].st + " genoeg is? Lees dit", [c + " stond " + d.ach[t].st + " achter en haalt een punt", 9]]),
      { intro: c + " stond in minuut " + d.ach[t].m + " nog " + tw(d.ach[t].d) + " goals achter tegen " + [d.A, d.B][1 - t] + ". " + (b ? zin("trg", [b.naam + " maakte in minuut " + b.m + " gelijk.", "De gelijkmaker viel in minuut " + b.m + ", van " + b.naam + "."]) : "") });
    return Object.assign(k(11, [hl(tw(totaal)) + " goals, geen winnaar", "Eerlijk delen: " + d.s, "Wie was er beter? Het scorebord weet het niet", "Allebei een punt, niemand de winst", "Eén punt mee naar huis, voor allebei", "Geen winnaar. Wel " + tw(totaal) + " goals", b.naam + " zorgt voor een gelijkspel", [d.s + ": " + d.A + " en " + d.B + " blijven gelijk", 9]]),
      { intro: zin("gel", ["De laatste goal viel in minuut " + b.m + ", van " + b.naam + ". " + een, d.A + " en " + d.B + " kwamen er samen niet uit. " + een, b.naam + " maakte in minuut " + b.m + " gelijk. Daarna bleef het " + d.s + " tussen " + d.A + " en " + d.B + "."]) });
  }
  /* meer dan een ding klopt vaak: dan liefst iets wat deze krant nog niet had */
  const kan = [];
  if (totaal >= 7) kan.push([14, () => [[hl(tw(totaal)) + " goals. Het net was er moe van", "Even niet opletten? Dan miste je een goal", "Het scorebord had het druk: " + d.s, hl(tw(totaal)) + " keer raak bij " + d.A, "Goals, goals en nog meer goals"], "Ongeveer elke " + Math.round(90 / totaal) + " minuten viel er een goal. " + met]]);
  if (d.keeper && d.red >= 4) kan.push([7, () => [[hl(tw(d.red)) + " keer nee van " + d.keeper, "Langs " + d.keeper + " kwam niets", "Zat er een slot op dat doel?", d.keeper + " doet de deur op slot", hl(tw(d.red)) + " reddingen van " + d.keeper, "Klop, klop. Maar " + d.keeper + " deed niet open", [W + " wint, en " + d.keeper + " houdt de nul", 9]], zin("kee", ["Keeper " + d.keeper + " hield " + tw(d.red) + " schoten uit zijn doel. " + met, hl(tw(d.red)) + " ballen gingen op zijn doel af. Keeper " + d.keeper + " pakte ze allemaal. " + met, "Scoren tegen " + W + " lukte niet. Daar stond keeper " + d.keeper + ". " + met])]]);
  if (d.inval && totaal) kan.push([15, () => [["Eerst op de bank, daarna op het scorebord", b.naam + " zat op de bank. Toen niet meer", "Gouden wissel: " + b.naam + " beslist het", "Wie is de man die pas later meedeed?", "Van de bank naar de winnende goal"], b.naam + " kwam in minuut " + d.inval.m + " in het veld. In minuut " + b.m + " maakte hij de winnende goal. " + met]]);
  if (wg - lg >= 3) kan.push([12, () => [[hl(tw(wg)) + " goals van " + W, "Feest bij " + W + ": " + d.s, hl(tw(wg)) + " keer juichen op één middag", "De supporters van " + W + " bleven maar staan", W + " kon niet stoppen met scoren", "Wie telt er mee? " + W + " maakte er " + tw(wg), [W + " is op dreef: " + d.s, 9]], zin("ruim", ["Na de " + (wg === 3 ? "derde" : wg === 4 ? "vierde" : "laatste") + " goal had menig supporter geen stem meer. " + met, goal + " " + met, "Voor rust en na rust viel er genoeg te juichen. " + met].filter((q, i) => i !== 2 || (d.goals.some(g => g.k === d.wk && g.m <= 45) && d.goals.some(g => g.k === d.wk && g.m > 45))))]]);
  if (d.ach[d.wk]) kan.push([19, () => [["Eerst achter, toen toch gewonnen", "Een valse start, een mooi einde voor " + W, d.ach[d.wk].st + " achter? " + W + " ging gewoon door", "Het begin was niks, het einde wel", W + " draait de wedstrijd om"], "In minuut " + d.ach[d.wk].m + " stond " + W + " nog achter. " + goal + " " + met]]);
  if (d.snel){ const [p, q] = d.snel, na = q.m - p.m, zelf = p.naam === q.naam;
    kan.push([20, () => [[na ? "Twee goals binnen " + minuten(na + 1) : "Twee goals in dezelfde minuut", "Even knipperen, en het was twee keer raak", "Wie net een broodje haalde, miste twee goals", "Boem! En nog eens boem! Zo won " + W, "Hoe snel kun je twee keer scoren?"], (zelf ? p.naam + " scoorde in minuut " + p.m + (na ? " en nog eens in minuut " + q.m + ". " : ". Daarna meteen nog een keer. ") : p.naam + " scoorde in minuut " + p.m + (na ? ", " + q.naam + " in minuut " + q.m + ". " : ". Direct daarna was " + q.naam + " aan de beurt. ")) + met]]); }
  if (!lg && d.sch[1 - d.wk] >= 8) kan.push([17, () => [["Veel schoten. Maar het net bleef leeg", "Vaak schieten is nog niet raak schieten", "De bal wilde er maar aan één kant in", "Veel schoten, maar dit doel bleef leeg", "Hoe hou je al die schoten buiten?"], zin("veel", ["Kansen genoeg voor " + L + ", maar de goals vielen aan de andere kant. ", "Het lag niet aan de moed van " + L + ". De bal wilde gewoon niet. ", "Vaak schieten is niet genoeg. De bal moet er ook in. "]) + met]]);
  if (d.sch[d.wk] <= 6 && d.sch[d.wk] >= wg) kan.push([8, () => { const n = d.sch[d.wk]; return [[n === 1 ? "Eén schot. Eén goal. Klaar" : "Een paar schoten waren genoeg voor " + W, "Weinig schieten, wel winnen", n > 1 ? "Niet vaak schieten. Wel raak schieten" : "", n === wg && n > 1 ? "Elk schot was raak bij " + W : "", W + " spaart zijn schoten, en wint", [W + " schiet niet vaak en wint", 9]], (wg === 1 ? "Eén ging erin, en dat was genoeg. " : hl(tw(wg)) + " ballen gingen erin. Zuinig, maar slim. ") + met]; }]);
  if (d.vroeg) kan.push([18, () => [["Minuut " + d.vroeg.m + ": de eerste goal is er al", "Wie te laat kwam, miste de eerste goal", "Nog niet eens zitten, en het was al raak", d.vroeg.naam + " had aan " + minuten(d.vroeg.m) + " genoeg", "Hoe snel kan een goal vallen? Zo snel"], d.vroeg.naam + " van " + [d.A, d.B][d.vroeg.k] + " scoorde al in minuut " + d.vroeg.m + ". " + met]]);
  if (hout && wg - lg <= 2) kan.push([16, () => [[hout > 1 ? hl(tw(hout)) + " keer op paal of lat" : "De " + paal + " deed vandaag ook mee", paal === "lat" ? "De lat trilt nog na bij " + d.A : "Poing! Die bal kwam van de paal", "Het scheelde soms maar een paar centimeter", "Kan een " + paal + " man van de wedstrijd zijn?"], d.hout[0].naam + " raakte in minuut " + d.hout[0].m + " de " + paal + ". " + met]]);
  if (b && b.sh === "pen") kan.push([21, () => [["Elf meter was genoeg voor " + W, "Vanaf de stip: " + b.naam + " beslist het", "Eén bal op de stip, en iedereen stil", "Durf jij hem te nemen? " + b.naam + " wel"], b.naam + " schoot in minuut " + b.m + " een strafschop raak. " + met]]);
  if (b && b.kop) kan.push([22, () => [["Koppie, koppie: " + b.naam + " kopt " + W + " naar de winst", "De winst kwam van een hoofd", "Voetbal? Soms heb je vooral je hoofd nodig", "Hoge bal, hoofd, goal: " + b.naam], b.naam + " kopte in minuut " + b.m + " de winnende goal binnen. " + met]]);
  const vrij = kan.filter(x => !(st.nu || []).some(q => q.slice(0, -1) === "v" + x[0])), eerst = vrij[0] || kan[0];
  if (eerst){ const x = eerst[1](); return Object.assign(k(eerst[0], x[0]), { intro: x[1] }); }
  const dun = wg - lg === 1;
  return Object.assign(k(9, totaal === 1 ? ["Eén goal. Meer had " + W + " niet nodig", "Eén keer juichen was genoeg", b.naam + " maakt de enige goal", "Het verschil? Dat was " + b.naam, "Wat gebeurde er in minuut " + b.m + "?", "Klein verschil, grote lach bij " + W, [W + " wint met " + d.s + " van " + L, 30]]
    : ["Onthoud minuut " + b.m, "Het verschil? Dat was " + b.naam, dun ? "Het scheelde maar één goal" : "Twee goals verschil, één blije club", o.beker ? "" : W + " doet drie punten in de tas", b.naam + " zet " + W + " op het goede spoor", "Wat gebeurde er in minuut " + b.m + "?", "De slingers mogen op bij " + W, dun ? "Klein verschil, grote lach bij " + W : "", "De belangrijkste goal? Die kwam van " + b.naam, [W + " wint met " + d.s + " van " + L, 30]]),
    { intro: zin("rest", [totaal === 1 && b.m > 45 ? "Het bleef lang 0-0. Tot minuut " + b.m + "." : goal, "Eén moment telde het zwaarst: minuut " + b.m + ".", "Zoek in dit verslag de goal van " + b.naam + ". Die telde het zwaarst."]) + " " + met });
}
export function cijfers(sim, A, C){
  const u = { sch: sim.schoten.slice(), bez: sim.bezit.map(Math.round) };
  if (C && !A.bot && A.fans > 0) u.toe = C.toeschouwers(A.fans, A.stadion);
  return u;
}
/* hoe sterk is dit nieuws (voor het hoofdverhaal): een lage regel gaat voor */
const KRACHT = { 4: 1, 13: 1, 1: 2, 2: 2, 3: 2, 14: 2, 10: 3, 5: 3, 15: 4, 12: 4, 19: 4, 20: 4, 7: 5, 8: 5, 16: 5, 17: 5, 18: 5, 21: 6, 22: 6, 9: 6, 11: 7, 6: 7 };
/* 0-0. Met weinig reddingen was het rustig, met veel juist niet: kop en tekst zeggen hetzelfde. En "schoot 7 keer" staat vlak bij
   "schoot 5 keer op doel": de leesvraag gaat over het tweede, dus het eerste schrijven we anders */
const DRUK = 4;
function nulNul(a, d){
  if (d.goals.length) return;
  a.tekst = a.tekst.map(t => (d.red >= DRUK ? t.replace("Beide keepers hadden een rustige middag.", "Kansen waren er wel, maar de keepers stonden hun mannetje.") : t.replace("Kansen waren er wel, maar de keepers stonden hun mannetje.", "Beide keepers hadden een rustige middag.")).replace(/ schoot (\d+) keer, (.+) (\d+) keer\.$/, " kwam $1 keer tot een schot, $2 $3 keer."));
}
/* te moeilijke woorden in de vaste zinnen van clubbaas.js */
function eenvoudig(a){
  a.tekst = a.tekst.map(t => t.replace(/^Keeper (.+?) hield de nul\./, "Keeper $1 kreeg geen goal tegen.").replace(/^(.+?) bleef in het doel van .+? ongepasseerd\./, "Keeper $1 kreeg geen goal tegen.")
    .replace(/Een onderonsje uit de ([^:]+): in de competitie staat /, "Ze kennen elkaar uit de $1. Daar staat ")
    .replace(/^(.+?) uit de (.+?) won van (.+), dat in de (.+?) speelt\./, "$1 speelt in de $2. $3 speelt in de $4. Dat is hoger.").replace("Niemand had dat verwacht.", "Knap gedaan!")
    .replace("Bovenaan staan in de competitie is dus geen garantie in de beker.", "Bovenaan staan helpt niet in de beker.").replace("Voor de koploper is de uitschakeling een domper.", "In de beker kan alles.")
    .replace("Een opsteker voor de hekkensluiter, die in de competitie nog moeite heeft.", "In de beker begint iedereen weer bij nul."));
}
/* (v823) de alinea's met goals en de rode kaart worden een verhaal; wat eromheen staat (de beker, de stand, de schoten) blijft.
   Lukt het niet, dan blijft de gewone tekst staan */
function vertel(a, d, w, st, o){
  const oud = (WEET.get(a) || {}).delen; if (!oud || !oud.goals.length) return;
  try {
    const n = verhaal(w, d, st, o), i = a.tekst.indexOf(oud.goals[0]); if (i < 0 || !n.goals.length) return;
    const weg = oud.goals.concat(oud.rood || []);
    const voor = a.tekst.slice(0, i), na = a.tekst.slice(i).filter(t => weg.indexOf(t) < 0);
    a.tekst = voor.concat(n.goals, n.rood || [], na.slice(0, -1), n.reactie || [], na.slice(-1));
  } catch (e){ console.warn("clubbaas: het verhaal bij een verslag mislukt", e && e.message); }
}
function verslag(a, w, st, C){
  const d = verslagFeiten(w.sim, w.A, w.B, w.info), x = verslagKop(Object.assign(d, { verras: !!a.stunt }), st);
  a.kop = x.kop; a.intro = x.intro.trim(); a.kv = x.kv;
  d.moet = x.regel === 16 ? d.hout[0] : null; d.film = a.film; vertel(a, d, w, st, { C }); nulNul(a, d); eenvoudig(a); a.kn = a.stunt ? 1 : KRACHT[x.regel] || 6; a.cij = cijfers(w.sim, w.A, C);
}
/* een bekerverslag: strafschoppen, een bekerstunt en de finale houden hun eigen kop */
export function beker(a, w, st, C){
  const s = w.sim.score, W = s[0] > s[1] ? w.A.naam : s[1] > s[0] ? w.B.naam : "", namen = [w.A.naam, w.B.naam, w.A.stadionNaam, w.B.stadionNaam];
  a.cij = cijfers(w.sim, w.A, C);
  /* toeschouwers en balbezit staan in het blokje In cijfers */
  a.intro = zinnen(a.intro, namen).filter(z => !/ toeschouwers(\.| op de tribune\.)$|^Het balbezit was | had de bal het meest /.test(z)).join(" ") || a.intro;
  /* eerst de kop kiezen: staat daar de paal in, dan hoort dat moment ook in het verhaal */
  const d = verslagFeiten(w.sim, w.A, w.B, {}), eigen = w.sim.pens || /stunt|Verrassing in de beker|oploper|klopt nummer|verrast /.test(a.kop), x = eigen ? null : verslagKop(d, st, { beker: 1 });
  d.moet = x && x.regel === 16 ? d.hout[0] : null; d.film = a.film; vertel(a, d, w, st, { C, beker: 1 }); nulNul(a, d); eenvoudig(a);
  if (w.sim.pens){ a.kop = a.kop.replace(/^(Finale: )?(.+) struikelt in de strafschoppenserie$/, (m, f, l) => (f || "") + (l === w.A.naam ? w.B.naam : w.A.naam) + " wint na strafschoppen"); a.kn = 1; return zacht(a, namen); }
  /* op de hele naam zoeken: in een clubnaam kan een punt staan */
  const zin = W + " gaat door naar ", i = W ? a.intro.indexOf(zin) : -1, door = i < 0 ? "" : zin + a.intro.slice(i + zin.length).match(/^[^,.]*/)[0], finale = /^Finale: /.test(a.kop);
  if (x){ a.kop = (finale ? "Finale: " : "") + x.kop; a.kv = x.kv; a.intro = x.intro.trim() + (door ? " " + door.trim() + "." : ""); }
  /* een stunt of een koploper eruit: de kop blijft, de eerste zin wordt kort en houdt de stand van het scorebord aan */
  else if (W) a.intro = w.A.naam + " tegen " + w.B.naam + " werd " + s.join("-") + ". " + W + " wint." + (door ? " " + door.trim() + "." : "");
  a.kop = a.kop.replace(/^(Finale: )?Hekkensluiter /, "$1");
  a.kn = finale ? 0 : 2;
  zacht(a, namen);
}

/* ---------- het overzicht, de vooruitblik, het talent en de grafiek ---------- */
function overzicht(a, w, st, x){
  const s = w.stand || [], een = s[0], twee = s[1], u = w.uitslagen || []; if (!een || !twee || !u.length) return;
  const erbij = {}; u.forEach(q => { const p = q.s[0] > q.s[1] ? [3, 0] : q.s[0] === q.s[1] ? [1, 1] : [0, 3]; erbij[q.t] = p[0]; erbij[q.u] = p[1]; });
  const voor = s.map(c => c.p - (erbij[c.naam] || 0)).sort((p, q) => q - p), nu = een.p - twee.p, eerst = voor[0] - voor[1], inW = t => t.replace(/^\d+/, z => z === "1" ? "één" : tw(+z));
  const goals = u.reduce((n, q) => n + q.s[0] + q.s[1], 0), meest = u.slice().sort((p, q) => q.s[0] + q.s[1] - p.s[0] - p.s[1])[0], stijg = (x.stijg || []).slice().sort((p, q) => q.van - q.naar - p.van + p.naar)[0];
  const topper = x.topper && x.topper.indexOf(een.naam) >= 0 && x.topper.indexOf(twee.naam) >= 0 ? " De volgende ronde spelen de nummers 1 en 2 tegen elkaar." : "";
  let k, intro;
  if (w.ronde === 1){ k = kies("o7", ["Het seizoen is los", "De eerste ronde zit erop. Wie staat waar?", "Ronde één: " + eens(goals, "goal", "goals") + " om mee te beginnen"], st); intro = een.naam + " begint bovenaan. Maar lees de stand niet te streng: er is pas één ronde gespeeld."; }
  else if (een.nieuw){ k = kies("o1", ["Kijk eens wie er bovenaan staat: " + een.naam, "Schuif eens op! " + een.naam + " staat bovenaan", een.naam + " neemt de eerste plek over", "Wie is de nieuwe nummer één?", "Bovenaan hangt een ander vlaggetje", ["Bovenaan staat een nieuwe naam: " + een.naam, 9]], st, [een.naam]); intro = een.naam + " klimt naar plek 1 met " + pt(een.p) + ". " + (nu ? "Dat " + (nu === 1 ? "is er één" : "zijn er " + tw(nu)) + " meer dan " + twee.naam + "." : twee.naam + " heeft er evenveel."); }
  else if (eerst !== nu){
    k = nu === 0 ? kies("o2", ["Twee clubs, één eerste plek", "Bovenaan staan twee clubs gelijk", "Wie is er nou nummer één?", "Dringen aan de top: " + een.naam + " en " + twee.naam], st, [een.naam, twee.naam]) : nu < eerst ? kies("o8", ["Het gat bovenaan is nog maar " + inW(pt(nu)), twee.naam + " komt dichter bij " + een.naam, "Hoor je dat? " + twee.naam + " komt eraan", "Bovenaan wordt het krap", "De top schuift dichter naar elkaar"], st, [een.naam, twee.naam]) : kies("o3", ["Wie haalt " + een.naam + " nog in?", een.naam + " staat nu " + inW(pt(nu)) + " los", een.naam + " loopt weg bij de rest", "Het gat bovenaan wordt groter", "Dag allemaal, zwaait de koploper"], st, [een.naam]);
    intro = "Vorige ronde " + (eerst ? "was het verschil nog " + inW(pt(eerst)) : "stonden de nummers 1 en 2 nog gelijk") + "." + (topper || " " + een.naam + " heeft nu " + pt(een.p) + ", " + twee.naam + (nu ? " " + twee.p : " ook") + ".");
  }
  else if (stijg && stijg.van - stijg.naar >= 3){ k = kies("o4", ["Met de lift omhoog: " + stijg.naam, stijg.naam + " springt van plek " + stijg.van + " naar " + stijg.naar, hl(tw(stijg.van - stijg.naar)) + " plekken erbij voor " + stijg.naam, "Wie sprong er van plek " + stijg.van + " naar plek " + stijg.naar + "?"], st, [stijg.naam]); intro = stijg.naam + " ging in één ronde " + tw(stijg.van - stijg.naar) + " clubs voorbij. " + een.naam + " blijft eerste met " + pt(een.p) + "."; }
  else if (x.gem && goals >= x.gem * 1.4 && goals >= 8){ k = kies("o5", ["Het regende goals, en niemand had een paraplu", goals + " goals in één ronde", "De netten hadden het druk: " + goals + " goals", "Wie heeft al die goals geteld?"], st); intro = "Het waren er " + goals + ". Normaal zijn het er ongeveer " + Math.round(x.gem) + ". Bij " + meest.t + " tegen " + meest.u + " vielen er de meeste."; }
  else { k = kies("o6", ["Nummer één blijft nummer één", "Wie duwt " + een.naam + " van plek één?", (goals === 1 ? "Eén goal" : hl(tw(goals)) + " goals") + ", en bovenaan verandert niets", "Bovenaan zit de lijm goed vast", "Alles schuift, behalve " + een.naam, [een.naam + " blijft eerste na ronde " + w.ronde, 9]], st, [een.naam]); intro = (nu ? "Het verschil tussen de nummers 1 en 2 is " + inW(pt(nu)) + "." : een.naam + " en " + twee.naam + " hebben allebei " + pt(een.p) + ".") + (topper || " Dat was vorige ronde ook zo."); }
  a.kop = k.kop; a.kv = k.kv; a.intro = intro; a.tekst = rondeVerhaal(a.tekst, w, x, k.kop + intro, goals, st);
}
/* de tekst onder het overzicht. De uitslagen zelf staan al op het bord naast het stuk: hier staat wat eraan opvalt. al: wat de kop en de inleiding al zeggen */
function rondeVerhaal(oud, w, x, al, goals, st){
  const u = w.uitslagen, n = u.length, z = (w.ronde || 0) + goals, zin = (s, l) => zeg(st, "r" + s, z, l), tekst = [], een = [], twee = [], keer = q => q === 1 ? "één keer" : tw(q) + " keer";
  const som = q => q.s[0] + q.s[1], ver = q => Math.abs(q.s[0] - q.s[1]), win = q => q.s[0] > q.s[1] ? q.t : q.u, vl = q => q.s[0] > q.s[1] ? q.u : q.t, meest = u.slice().sort((a, b) => som(b) - som(a))[0], groot = u.slice().sort((a, b) => ver(b) - ver(a))[0];
  if (n > 8) tekst.push(oud.find(t => /^De uitslagen: /.test(t)) || "");
  if (som(meest) >= 5){ const q = meest.t + " tegen " + meest.u; een.push(zin("m", ["Wie van goals houdt, zat goed bij " + q + ". Daar werd het " + meest.s.join("-") + ".", "Bij " + q + " werd het " + meest.s.join("-") + ". Het net is nog aan het bijkomen.", "Het meeste vuurwerk was bij " + q + ": " + meest.s.join("-") + "."])); }
  if (groot !== meest && ver(groot) >= 3) een.push(win(groot) + " won het ruimst: " + Math.max(...groot.s) + "-" + Math.min(...groot.s) + " tegen " + vl(groot) + ".");
  const nul = u.filter(q => !som(q)); if (nul.length === 1) een.push("Bij " + nul[0].t + " tegen " + nul[0].u + " " + zin("n", ["hield iedereen de deur dicht: 0-0.", "bleef het 0-0. De bal kreeg daar geen net te zien."]));
  const nipt = u.filter(q => ver(q) === 1).length, gelijk = u.filter(q => !ver(q)).length, thuis = u.filter(q => q.s[0] > q.s[1]).length, uit = n - thuis - gelijk;
  if (n >= 3){
    if (uit > thuis && uit >= n / 2) twee.push(hl(keer(uit)) + " won de club die op bezoek was. " + zin("u", ["De bus terug was vast gezellig.", "Zo'n bezoek vergeet je niet.", "Dat is nog eens lekker uit."]));
    else if (thuis > uit && thuis >= n * 0.6) twee.push(hl(keer(thuis)) + " won de thuisclub. " + zin("t", ["Je eigen veld is toch het fijnste veld.", "Thuis weet je waar de kuilen zitten."]));
    if (nipt >= 2 && nipt >= n / 2) twee.push(hl(keer(nipt)) + " was het verschil maar één goal. " + zin("p", ["Spannender wordt het bijna niet.", "Daar gingen heel wat nagels aan."]));
    if (gelijk >= 2) twee.push("Bij " + tw(gelijk) + " wedstrijden kwam er geen winnaar.");
  }
  const stijg = (x.stijg || []).slice().sort((p, q) => (q.van - q.naar) - (p.van - p.naar))[0];
  if (w.ronde > 1 && stijg && stijg.van - stijg.naar >= 2 && al.indexOf(stijg.naam) < 0) twee.push("Kijk ook naar " + stijg.naam + ": van plek " + stijg.van + " naar plek " + stijg.naar + ".");
  if (een.length) tekst.push(een.join(" ")); if (twee.length) tekst.push(twee.join(" "));
  oud.forEach(t => { const m = /^(.+) gaat aan kop bij de topscorers met (.+) doelpunt(en)?\.$/.exec(t); if (m) tekst.push("Wie maakte tot nu toe de meeste goals? " + m[1] + ": " + (m[2] === "1" ? "één" : m[2]) + " dit seizoen."); });
  if (goals > 1 && !/\d goals|oals/.test(al)) tekst.push(zin("b", ["De bal belandde deze ronde " + goals + " keer in een net. Hij klaagt niet.", "Alles bij elkaar vielen er " + goals + " goals. Dat is " + goals + " keer schrikken voor het net.", "We telden " + goals + " goals. De paal doet niet mee met tellen."]));
  return tekst.filter(Boolean).length ? tekst.filter(Boolean) : oud;
}
function reeks(v){ v = String(v || ""); let n = 0; for (let i = v.length - 1; i >= 0 && v[i] === "w"; i--) n++; return n; }
function vooruit(a, w, st, C){
  const A = w.A.naam, B = w.B.naam, i = w.info, pa = i.plek[w.A.id], pb = i.plek[w.B.id], ver = Math.abs((i.punten[w.A.id] || 0) - (i.punten[w.B.id] || 0)), ra = reeks(i.vorm[w.A.id]), rb = reeks(i.vorm[w.B.id]);
  const wan = "Op " + i.wanneer + " ", sa = i.scorers[A], sb = i.scorers[B], laag = pa > pb ? A : B, hoog = pa > pb ? B : A, kort = n => String(n).split(" ").slice(-1)[0], N = [A, B];
  let k, intro;
  if (i.derby){ k = kies("t1", ["Derby: " + A + " tegen " + B, "Vandaag vrienden, straks even niet", "De wedstrijd die niemand wil verliezen", "Wie wint de derby bij " + A + "?"], st); intro = wan + "staan de aartsrivalen " + A + " en " + B + " tegenover elkaar."; }
  else if (Math.max(pa, pb) === 2){ k = kies("t2", ["Hoger dan dit kan niet: 1 tegen 2", ver < 3 ? "Wie wint, staat bovenaan" : "", "Nummer " + pa + " ontvangt nummer " + pb, "Wie is de echte nummer één?"], st); intro = (ver < 3 ? "Wint " + laag + ", dan is de club koploper. " : "Het verschil is " + pt(ver) + ". ") + wan + "speelt " + A + " thuis tegen " + B + "."; }
  else if (ver < 3){ k = kies("t3", [ver ? laag + " kan " + hoog + " voorbij" : "Evenveel punten, één wedstrijd", ver ? hl(tw(ver)) + (ver === 1 ? " punt verschil, één wedstrijd" : " punten verschil, één wedstrijd") : A + " en " + B + " staan precies gelijk", "Dichter bij elkaar kan bijna niet", "Wie stapt er straks omhoog?", ver ? "Kijk uit, " + hoog + ": hier komt " + laag : "Wie gaat er straks over de ander heen?"], st, N);
    intro = A + " en " + B + " staan vlak bij elkaar. " + wan + "spelen ze tegen elkaar."; }
  else if (Math.max(ra, rb) >= 3){ const S = ra >= rb ? A : B, T = S === A ? B : A, n = Math.max(ra, rb), vol = n >= 6 && n === String(i.vorm[S === A ? w.A.id : w.B.id]).length;
    /* de vorm bewaart alleen de laatste zes uitslagen: zijn dat allemaal zeges, dan kan de reeks langer zijn */
    k = kies("t4", ["Wie stopt " + S + "?", vol ? S + " blijft maar winnen" : S + " jaagt op zege nummer " + tw(n + 1), "Is " + T + " de stok tussen de spaken?", "De trein van " + S + " rijdt door. Of niet?"], st, [S]); intro = (vol ? S + " won de laatste " + tw(n) + " wedstrijden. " : S + " won " + tw(n) + " keer op rij. ") + wan + "mag " + T + " het proberen."; }
  else if (sa && sb && sa.g >= 2 && sb.g >= 2){ k = kies("t5", ["Wie scoort er meer: " + kort(sa.naam) + " of " + kort(sb.naam) + "?", "Keepers, let op: hier komen twee topscorers", "Twee topscorers op één veld", "Wie maakt er straks nog eentje bij?"], st); intro = wan + "speelt " + A + " tegen " + B + ". " + sa.naam + " maakte " + tw(sa.g) + " goals, " + sb.naam + " " + tw(sb.g) + "."; }
  else { k = kies("t6", ["Wat denk jij? " + A + " tegen " + B, "Durf jij deze te voorspellen?", "Zet hem vast op je kalender: " + A + " tegen " + B, "Hoe heet wordt het bij " + A + "?", [A + " ontvangt " + B, 9], [B + " op bezoek bij " + A, 9], ["Nummer " + pa + " tegen nummer " + pb, 9]], st, N); intro = wan + "speelt " + A + " thuis tegen " + B + ". Dat is nummer " + pa + " tegen nummer " + pb + "."; }
  a.kop = k.kop; a.kv = k.kv; a.intro = intro;
  if (C){ a.tekst = vooruitTekst(a.tekst, w, C); const l = a.tekst.length - 1; if (/^(Wie wint\?|Denk je dat je het weet\?) Voorspel /.test(a.tekst[l] || "")) a.tekst[l] = zeg(st, "vs", (A + B).length + (st.ed || 0), ["Wie wint? Voorspel de uitslag bij Wedstrijden en verdien munten.", "Denk je dat je het weet? Voorspel de uitslag bij Wedstrijden.", "Opa zegt 2-1, de hond zegt niets. En jij? Voorspel de uitslag bij Wedstrijden.", "Heb je een goed gevoel in je grote teen? Voorspel de uitslag bij Wedstrijden.", "Na afloop weet iedereen het. Knap is het vooraf! Voorspel de uitslag bij Wedstrijden."]); }
}
function talent(a, w, st){
  const t = w.t, vn = t.naam.split(" ")[0]; let k, intro;
  if (t.g >= 2){ k = kies("j1", ["Onthoud deze naam: " + t.naam, t.naam + " scoort er " + tw(t.g) + " tegen " + t.tegen, hl(tw(t.g)) + " goals van een jeugdspeler: " + t.naam, "Zo jong, en dan al " + tw(t.g) + " goals"], st); intro = t.naam + " speelt bij " + t.club + " en scoorde " + tw(t.g) + " keer tegen " + t.tegen + ". Hij leerde voetballen bij die club."; }
  else if (t.g){ k = kies("j2", ["Raak! Een goal van talent " + t.naam, "Van het jeugdveld naar de goals: " + t.naam, "Wie is " + t.naam + "?", "Zelf opgeleid, zelf gescoord"], st); intro = t.naam + " scoorde tegen " + t.tegen + ". " + vn + " komt uit de eigen jeugd van " + t.club + "." + (t.a ? " Hij gaf ook nog een assist." : ""); }
  else { k = kies("j3", [t.naam + " legt de bal klaar tegen " + t.tegen, "De man van de goede pass: " + t.naam, "Van de jeugd naar de basis: " + t.naam], st); intro = "Hij gaf " + (t.a === 1 ? "een assist" : tw(t.a) + " assists") + ". " + vn + " komt uit de jeugd van " + t.club + "."; }
  a.kop = k.kop; a.kv = k.kv; a.intro = intro;
}
function grafiek(a, w, st){
  const g = a.grafiek, r = g.rijen, antw = a.lv ? a.lv.o[a.lv.g] : "", schoon = l => { const x = l.filter(k => k && !(antw && k.indexOf(antw) >= 0)); return x; };
  let k, intro;
  if (g.type === "schoten"){
    const win = (w.verslagen || []).map(v => { const s = v.sim.score, z = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1; return z < 0 ? null : { n: [v.A, v.B][z].naam, s: v.sim.schoten[z], t: v.sim.schoten[1 - z] }; }).filter(x => x && x.s > 0 && x.s < x.t).sort((p, q) => p.s - q.s)[0];
    k = kies("g1", schoon([win && win.n + " wint met maar " + eens(win.s, "schot", "schoten"), win && "Weinig schieten, toch winnen: " + win.n, "Veel schieten of raak schieten?", "Raad eens wie het vaakst schoot", "Lange balk, veel schoten. En de winst?"]), st);
    intro = "Veel schieten is niet hetzelfde als veel scoren. Dat zie je aan de balken.";
  } else if (g.type === "stijgers"){
    k = kies("g2", schoon(["Omhoog of omlaag? De stand na ronde " + w.ronde, "Wie ruilde er van plek in ronde " + w.ronde + "?", "De stand leek deze ronde wel een trap", "Trap op, trap af na ronde " + w.ronde]), st); intro = "Niet elke club staat nog waar hij vorige ronde stond. Zoek ook je eigen club op.";
  } else if (g.type === "goals"){
    const s = r.slice().sort((p, q) => q.a - p.a), v = s[0].a - s[1].a;
    k = kies("g3", schoon([s[0].naam + " maakte al " + s[0].a + " goals", v > 1 ? hl(tw(v)) + " goals meer dan de nummer twee" : "", "Goals voor en goals tegen: wie doet het best?", "Wie heeft de langste balk met goals?"]), st); intro = "Rechts zie je de goals die een club maakte, links de goals tegen. Zoek je eigen club op.";
  } else return;
  a.kop = k.kop; a.kv = k.kv; a.intro = intro;
}

/* ---------- niets lelijks over wie verloor ---------- */
const KOPZACHT = [[/^(.*?)Oppermachtig (.+) deelt een pak slaag uit$/, "$1$2 is op dreef"], [/^(.+) walst over (.+) heen$/, "$1 wint ruim van $2"], [/^(.+) geeft (.+) een lesje$/, "$1 wint ruim van $2"],
  [/^(Toon )?Kraak over .+: 'Tijd voor een andere aanpak'$/, "Toon Kraak: 'Een seizoen is lang'"], [/^Toon Kraak: 'Die koppositie is niks waard'$/, "Toon Kraak: 'Bovenin kan alles nog'"],
  [/^Volle ziekenboeg bij (.+)$/, "$1 mist een paar spelers"], [/^Hekkensluiter /, ""], [/^Einde bekeravontuur voor (.+)$/, "$1 speelde zijn laatste bekerwedstrijd"]];
const ZINWEG = [/ wacht al [\wéë]+(?: of meer)? wedstrijden op een (overwinning|zege)/, / zoekt de vorm: /, / verloor (de laatste )?[\wéë]+ (keer op rij|wedstrijden)/, /^Voor .+ is het de [\wéë]+ nederlaag op rij/, /^Onderaan staat .+ punt(en)?\.$/, /^Daar moet snel iets gebeuren\.$/, /^Tijd voor een goede training\.$/, /^Het seizoen is nog lang\.$/,
  /^Achterin lekt .+ vergiet/, /^Daar zou ik eens een extra verdediger neerzetten\.$/, /^Een goede keeper doet wonderen, zeg ik altijd\.$/, /^Bij .+ gaat het mis: /, /^Als trainer zou ik nu de opstelling eens flink omgooien\.$/, /^Daar moet de trainer de spelers eens goed toespreken\.$/, /^Of zelf in de spiegel kijken\.$/, /^Een slechte middag en ze zijn het kwijt\.$/, /^Ik zou daar nog niet gaan juichen\.$/, /^Uit vorm: /, /^In de competitie gaat het nog niet, maar /, /^Een opsteker voor de hekkensluiter/, /^Voor de koploper is de uitschakeling een domper\.$/];
const ZINZACHT = [[/ stelt dat weinig voor\./, " is er nog niets beslist."], [/hekkensluiter van/g, "laatste van"], [/, dus deze zege komt als geroepen\./, "."], [/ en wie kan wel een zege gebruiken\?/, "?"], [/Uitgeschakeld (is|zijn) /, "Klaar in de beker $1 "],
  /* voorspellen staat vanaf 2.2 bij Wedstrijden */
  [/([Vv]oorspel(?:t)? de uitslag(?:en)?) bij de stand/g, "$1 bij Wedstrijden"], [/Bij de stand voorspel je/g, "Bij Wedstrijden voorspel je"]];
/* zinnen splitsen zonder te struikelen over punten in clubnamen */
function zinnen(t, namen){
  const vak = []; (namen || []).slice().sort((a, b) => String(b || "").length - String(a || "").length).forEach((n, i) => { if (n && /[.!?]/.test(n)) { vak.push([n, "\u0001" + i + "\u0002"]); } });
  vak.forEach(v => { t = t.split(v[0]).join(v[1]); });
  return t.split(/(?<=[.!?][”’']?) (?=[^a-z])/).map(z => { vak.forEach(v => { z = z.split(v[1]).join(v[0]); }); return z; });
}
export function zachtTekst(t, namen, antwoord){
  if (typeof t !== "string") return t;
  const l = zinnen(t, namen).filter(z => (antwoord && z.indexOf(antwoord) >= 0) || !ZINWEG.some(r => r.test(z)));
  let uit = l.join(" "); ZINZACHT.forEach(r => { uit = uit.replace(r[0], r[1]); });
  return uit;
}
/* over een heel artikel. erbij: namen van clubs die niet in a.clubs staan (een column noemt clubs, maar bewaart ze niet). Geeft hetzelfde artikel terug. Het goede antwoord op een leesvraag blijft altijd staan */
export function zacht(a, erbij){
  if (!a || a.kz) return a;
  const namen = (a.clubs || []).map(c => c.naam).concat((a.duels || []).reduce((l, d) => l.concat(d.clubs.map(c => c.naam)), [])).concat(erbij || []), antw = a.lv ? a.lv.o[a.lv.g] : "";
  if (typeof a.kop === "string") KOPZACHT.forEach(r => { a.kop = a.kop.replace(r[0], r[1]); });
  if (typeof a.intro === "string") a.intro = zachtTekst(a.intro, namen, antw) || a.intro;
  if (Array.isArray(a.tekst)) a.tekst = a.tekst.map(t => zachtTekst(t, namen, antw)).filter(Boolean);
  return a;
}

/* ---------- alles bij elkaar ----------
   art: de artikelen van een krant, nog niet bewaard. x: { C, ronde, recent: [oude artikelen], stijg: [{ naam, van, naar }], gem, topper: [A, B], namen: [alle clubs] }.
   Geeft de lijst terug: een stuk dat alleen over een slechte reeks gaat, vervalt. */
export function beter(art, x){
  const st = { ed: x.ronde || 0, recent: (x.recent || []).filter(a => a.kv && (a.ronde || 0) >= (x.ronde || 0) - 2).map(a => a.kv), koppen: [], nu: [] };
  const uit = [], namen = x.namen || (x.stijg || []).map(c => c.naam);
  art.forEach(a => {
    const w = WEET.get(a);
    try {
      if (w){
        if (a.soort === "verslag") verslag(a, w, st, x.C);
        else if (a.soort === "overzicht") overzicht(a, w, st, x);
        else if (a.soort === "voorbeschouwing" && !a.alle) vooruit(a, w, st, x.C);
        else if (a.soort === "talent") talent(a, w, st);
        else if (a.soort === "grafiek") grafiek(a, w, st);
      }
      if (a.soort === "vorm"){
        if (/ wacht al /.test(a.kop)) return;
        a.intro = "Deze clubs wonnen de laatste wedstrijden allemaal.";
      }
    } catch (e){ console.warn("clubbaas: betere kop mislukt", a.soort, e && e.message); }
    uit.push(zacht(a, namen));
  });
  return uit;
}
