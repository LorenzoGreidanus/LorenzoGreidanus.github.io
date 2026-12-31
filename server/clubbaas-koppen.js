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
import { verhaal, rondeTekst, vooruitTekst } from "./clubbaas-verhaal.js";
const TW = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf", "dertien", "veertien", "vijftien", "zestien", "zeventien", "achttien", "negentien", "twintig"];
export const MAXKOP = 60;
export function tw(n){ return TW[n] || String(n); }
export function hl(t){ t = String(t || ""); return t.replace(/^een(?= )/, "eén").replace(/^(.)/, x => x.toUpperCase()); }
const eens = (n, een, meer) => n === 1 ? "één " + een : tw(n) + " " + meer;
const pt = n => n === 1 ? "1 punt" : n + " punten";

/* wat een schrijf-functie wist, voor bij het artikel. Staat niet in het artikel zelf en wordt dus nooit bewaard */
const WEET = new WeakMap();
export function weet(a, d){ if (a) WEET.set(a, d); return a; }

/* kiest een vorm. vormen: lijst van koppen. st (per krant): { recent: [vormen van de vorige twee edities], koppen: [koppen van nu], ed } */
export function kies(regel, vormen, st, namen){
  const kan = vormen.map((k, i) => ({ k, id: regel + "abcdefgh"[i], i })).filter(x => x.k);
  const straf = x => {
    let n = x.k.length > MAXKOP ? 1000 + x.k.length : 0;
    if ((st.recent || []).indexOf(x.id) >= 0) n += 40;
    if ((st.nu || []).indexOf(x.id) >= 0) n += 60;
    (namen || []).forEach(c => { if (c && x.k.indexOf(c) >= 0){ const al = (st.koppen || []).filter(k => k.indexOf(c) >= 0).length; if (al >= 2) n += 20; } });
    return n + ((x.i + (st.ed || 0)) % kan.length);
  };
  const best = kan.slice().sort((a, b) => straf(a) - straf(b))[0];
  (st.nu = st.nu || []).push(best.id); (st.koppen = st.koppen || []).push(best.k);
  return { kop: best.k, kv: best.id };
}

/* ---------- het wedstrijdverslag ---------- */
export function verslagFeiten(sim, A, B, info){
  const s = sim.score, wk = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1, c = [A, B], goals = (sim.momenten || []).filter(x => x.s === "goal" && x.stand);
  const W = wk >= 0 ? c[wk] : null, L = wk >= 0 ? c[1 - wk] : null, plek = (info || {}).plek || {}, d = { wk, W: W && W.naam, L: L && L.naam, A: A.naam, B: B.naam, goals };
  d.s = wk === 1 ? s[1] + "-" + s[0] : s[0] + "-" + s[1];
  /* drie goals of meer van een speler van de winnaar */
  const per = {}; goals.forEach(g => { const k = g.naam + "|" + g.k; (per[k] = per[k] || []).push(g.m); });
  const top = Object.keys(per).sort((a, b) => per[b].length - per[a].length)[0];
  if (top && per[top].length >= 3 && +top.slice(top.lastIndexOf("|") + 1) === wk) d.drie = { naam: top.slice(0, top.lastIndexOf("|")), n: per[top].length, van: per[top][0], tot: per[top][per[top].length - 1] };
  /* de grootste achterstand per kant */
  d.ach = [0, 1].map(k => { let b = null; goals.forEach(g => { const x = g.stand[1 - k] - g.stand[k]; if (x > (b ? b.d : 0)) b = { d: x, st: g.stand[k] + "-" + g.stand[1 - k], m: g.m }; }); return b; });
  const l = goals[goals.length - 1] || null;
  d.beslis = wk >= 0 ? goals.filter(g => g.k === wk && g.stand[wk] === s[1 - wk] + 1 && g.stand[1 - wk] <= s[1 - wk]).pop() || l : l;
  d.gelijkLaat = wk < 0 && l && l.m >= 85 ? l : null;
  if (W && plek[W.id] && plek[L.id] && plek[W.id] - plek[L.id] >= 3) d.stunt = [plek[W.id], plek[L.id]];
  const kee = k => ((sim.elf || [])[k] || []).filter(x => x.pos === "KEE")[0];
  if (W && s[1 - wk] === 0 && kee(wk)){ d.keeper = kee(wk).naam; d.red = (sim.opDoel || [])[1 - wk] || 0; }
  if (s[0] + s[1] === 0) d.red = ((sim.opDoel || [])[0] || 0) + ((sim.opDoel || [])[1] || 0);
  d.sch = sim.schoten || [0, 0];
  return d;
}
function verslagKop(d, st, o){
  o = o || {};
  const W = d.W, L = d.L, b = d.beslis, nm = [d.A, d.B].concat(d.drie ? d.drie.naam : b ? b.naam : []), k = (r, l) => Object.assign({ regel: r }, kies("v" + r, l, st, nm));
  const met = W ? W + " won met " + d.s + " van " + L + "." : "";
  if (d.drie){
    const min = d.drie.tot - d.drie.van;
    return Object.assign(k(1, [d.drie.n === 3 ? "Drie keer " + d.drie.naam + ": " + W + " wint" : hl(tw(d.drie.n)) + " goals van " + d.drie.naam, d.drie.naam + " scoort er " + tw(d.drie.n) + (min >= 3 && min <= 45 ? " in " + min + " minuten" : " tegen " + L), d.drie.naam + " neemt de bal mee naar huis"]),
      { intro: (min > 1 ? "Tussen zijn eerste en zijn laatste goal zaten " + min + " minuten. " : "") + met });
  }
  if (W && d.ach[d.wk] && d.ach[d.wk].d >= 2){
    const a = d.ach[d.wk];
    return Object.assign(k(2, [W + " stond " + a.st + " achter en wint toch", "Van " + a.st + " naar " + d.s + ": " + W + " draait het om", hl(tw(a.d)) + " goals achter, en toch winst voor " + W]),
      { intro: "Na " + a.m + " minuten leek het klaar. " + (b ? "De beslissing viel in minuut " + b.m + ", van " + b.naam + ". " : "") + met });
  }
  if (W && b && b.m >= 85) return Object.assign(k(3, [b.naam + " beslist het in minuut " + b.m, b.naam + " wacht tot minuut " + b.m + " en scoort dan", "Minuut " + b.m + ": " + (b.stand[d.wk] - 1 === b.stand[1 - d.wk] ? W + " wint alsnog" : "de beslissing voor " + W)]), { intro: "Het bleef heel lang spannend. " + (o.beker ? "Het werd " + d.s + " voor " + W + "." : "Met " + d.s + " gaan de punten naar " + W + ".") });
  if (d.stunt) return Object.assign(k(4, ["Nummer " + d.stunt[0] + " verslaat nummer " + d.stunt[1], W + " verrast de nummer " + d.stunt[1], "Verrassing: " + W + " wint van " + L]), { intro: (b ? b.naam + " scoorde in minuut " + b.m + ". " : "") + met });
  if (d.verras && W) return Object.assign(k(13, [W + " verrast " + L, "Verrassing: " + W + " wint van " + L]), { intro: (b ? b.naam + " scoorde in minuut " + b.m + ". " : "") + met });
  if (d.gelijkLaat){
    const g = d.gelijkLaat, c = [d.A, d.B][g.k], v = [d.A, d.B][1 - g.k];
    return Object.assign(k(5, [g.naam + " redt een punt voor " + c, "Minuut " + g.m + ": " + g.naam + " maakt gelijk", c + " pakt een punt in minuut " + g.m]), { intro: v + " was er bijna. Toen viel er toch nog een goal, en werd het " + d.s + "." });
  }
  if (!d.goals.length && !W){
    const n = d.red;
    return Object.assign(k(6, [n >= 6 ? hl(tw(n)) + " reddingen, geen goals" : "Geen goals bij " + d.A, n >= DRUK ? "De keepers stelen de show: 0-0" : "", "Het bleef 0-0 bij " + d.A]), { intro: "Samen schoten ze " + (d.sch[0] + d.sch[1]) + " keer. Toch bleef het 0-0." });
  }
  if (!W){
    const t = d.ach[0] && d.ach[0].d >= 2 ? 0 : d.ach[1] && d.ach[1].d >= 2 ? 1 : -1, c = t >= 0 ? [d.A, d.B][t] : "";
    if (c) return Object.assign(k(10, [c + " stond " + d.ach[t].st + " achter en haalt een punt", "Van " + d.ach[t].st + " naar " + d.s + ": een punt voor " + c]), { intro: "In minuut " + d.ach[t].m + " was het verschil nog " + tw(d.ach[t].d) + " goals. " + (b ? b.naam + " maakte in minuut " + b.m + " de laatste goal." : "") });
    return Object.assign(k(11, [d.s + ": " + d.A + " en " + d.B + " blijven gelijk", b.naam + " zorgt voor een gelijkspel", "Een punt voor " + d.A + ", een punt voor " + d.B]), { intro: "De laatste goal viel in minuut " + b.m + ", van " + b.naam + ". Het werd " + d.s + ", dus beide clubs krijgen een punt." });
  }
  if (d.keeper && d.red >= 4) return Object.assign(k(7, [d.keeper + " houdt " + tw(d.red) + " schoten tegen", W + " wint, en " + d.keeper + " houdt de nul", hl(tw(d.red)) + " reddingen van " + d.keeper]), { intro: (b ? "Aan de andere kant scoorde " + b.naam + " in minuut " + b.m + ". " : "") + met });
  if (d.sch[d.wk] <= 6 && d.sch[d.wk] > 0) return Object.assign(k(8, [d.sch[d.wk] === 1 ? "Eén schot was genoeg voor " + W : hl(tw(d.sch[d.wk])) + " schoten waren genoeg voor " + W, W + " schiet " + eens(d.sch[d.wk], "keer", "keer") + " en wint"]), { intro: (+d.s.split("-")[0] === 1 ? "Eén ging erin. " : hl(tw(+d.s.split("-")[0])) + " gingen erin. ") + met });
  if (+d.s.split("-")[0] - +d.s.split("-")[1] >= 3) return Object.assign(k(12, [hl(tw(+d.s.split("-")[0])) + " goals van " + W, W + " is op dreef: " + d.s, W + " scoort " + tw(+d.s.split("-")[0]) + " keer tegen " + L]), { intro: b ? b.naam + " maakte in minuut " + b.m + " de goal die de wedstrijd besliste. " + met : met });
  return Object.assign(k(9, d.goals.length === 1 ? ["Eén goal van " + b.naam + " maakt het verschil", b.naam + " schiet " + W + (o.beker ? " naar de winst" : " naar drie punten"), "In minuut " + b.m + " valt de beslissing voor " + W]
    : [b.naam + " schiet " + W + (o.beker ? " naar de winst" : " naar drie punten"), "In minuut " + b.m + " valt de beslissing voor " + W, W + " wint met " + d.s + " van " + L, "De beslissing komt van " + b.naam]), { intro: "De belangrijkste goal viel in minuut " + b.m + ". " + met });
}
export function cijfers(sim, A, C){
  const u = { sch: sim.schoten.slice(), bez: sim.bezit.map(Math.round) };
  if (C && !A.bot && A.fans > 0) u.toe = C.toeschouwers(A.fans, A.stadion);
  return u;
}
/* hoe sterk is dit nieuws (voor het hoofdverhaal): een lage regel gaat voor */
const KRACHT = { 4: 1, 13: 1, 1: 2, 2: 2, 3: 2, 10: 3, 5: 3, 12: 4, 7: 5, 8: 5, 9: 6, 11: 7, 6: 7 };
/* 0-0. Met weinig reddingen was het rustig, met veel juist niet: kop en tekst zeggen hetzelfde. En "schoot 7 keer" staat vlak bij
   "schoot 5 keer op doel": de leesvraag gaat over het tweede, dus het eerste schrijven we anders */
const DRUK = 4;
function nulNul(a, d){
  if (d.goals.length) return;
  a.tekst = a.tekst.map(t => (d.red >= DRUK ? t.replace("Beide keepers hadden een rustige middag.", "Kansen waren er wel, maar de keepers stonden hun mannetje.") : t.replace("Kansen waren er wel, maar de keepers stonden hun mannetje.", "Beide keepers hadden een rustige middag.")).replace(/ schoot (\d+) keer, (.+) (\d+) keer\.$/, " kwam $1 keer tot een schot, $2 $3 keer."));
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
  vertel(a, d, w, st, { C }); nulNul(a, d); a.kn = a.stunt ? 1 : KRACHT[x.regel] || 6; a.cij = cijfers(w.sim, w.A, C);
}
/* een bekerverslag: strafschoppen, een bekerstunt en de finale houden hun eigen kop */
export function beker(a, w, st, C){
  const s = w.sim.score, W = s[0] > s[1] ? w.A.naam : s[1] > s[0] ? w.B.naam : "", namen = [w.A.naam, w.B.naam, w.A.stadionNaam, w.B.stadionNaam];
  a.cij = cijfers(w.sim, w.A, C);
  /* toeschouwers en balbezit staan in het blokje In cijfers */
  a.intro = zinnen(a.intro, namen).filter(z => !/ toeschouwers(\.| op de tribune\.)$|^Het balbezit was | had de bal het meest /.test(z)).join(" ") || a.intro;
  { const d = verslagFeiten(w.sim, w.A, w.B, {}); vertel(a, d, w, st, { C, beker: 1 }); nulNul(a, d); }
  if (w.sim.pens){ a.kop = a.kop.replace(/^(Finale: )?(.+) struikelt in de strafschoppenserie$/, (m, f, l) => (f || "") + (l === w.A.naam ? w.B.naam : w.A.naam) + " wint na strafschoppen"); a.kn = 1; return zacht(a, namen); }
  /* op de hele naam zoeken: in een clubnaam kan een punt staan */
  const zin = W + " gaat door naar ", i = W ? a.intro.indexOf(zin) : -1, door = i < 0 ? "" : zin + a.intro.slice(i + zin.length).match(/^[^,.]*/)[0], finale = /^Finale: /.test(a.kop);
  if (!/stunt|Verrassing in de beker|oploper|klopt nummer|verrast /.test(a.kop)){ const d = verslagFeiten(w.sim, w.A, w.B, {}), x = verslagKop(d, st, { beker: 1 }); a.kop = (finale ? "Finale: " : "") + x.kop; a.kv = x.kv; a.intro = x.intro.trim() + (door ? " " + door.trim() + "." : ""); }
  else if (door) a.intro = a.intro.replace(/, voor .{1,60}? zit de beker erop\./, ".");
  a.kop = a.kop.replace(/^(Finale: )?Hekkensluiter /, "$1");
  a.kn = finale ? 0 : 2;
  zacht(a, namen);
}

/* ---------- het overzicht, de vooruitblik, het talent en de grafiek ---------- */
function overzicht(a, w, st, x){
  const s = w.stand || [], een = s[0], twee = s[1], u = w.uitslagen || []; if (!een || !twee || !u.length) return;
  const erbij = {}; u.forEach(q => { const p = q.s[0] > q.s[1] ? [3, 0] : q.s[0] === q.s[1] ? [1, 1] : [0, 3]; erbij[q.t] = p[0]; erbij[q.u] = p[1]; });
  const voor = s.map(c => c.p - (erbij[c.naam] || 0)).sort((p, q) => q - p), nu = een.p - twee.p, eerst = voor[0] - voor[1];
  const goals = u.reduce((n, q) => n + q.s[0] + q.s[1], 0), meest = u.slice().sort((p, q) => q.s[0] + q.s[1] - p.s[0] - p.s[1])[0], stijg = (x.stijg || []).slice().sort((p, q) => q.van - q.naar - p.van + p.naar)[0];
  const topper = x.topper && x.topper.indexOf(een.naam) >= 0 && x.topper.indexOf(twee.naam) >= 0 ? " De volgende ronde spelen de nummers 1 en 2 tegen elkaar." : "";
  let k, intro;
  if (een.nieuw){ k = kies("o1", [een.naam + " neemt de eerste plek over", een.naam + " staat nu bovenaan", "Bovenaan staat een nieuwe naam: " + een.naam], st, [een.naam]); intro = een.naam + " heeft nu " + pt(een.p) + ". " + (nu ? "Dat " + (nu === 1 ? "is er één" : "zijn er " + tw(nu)) + " meer dan " + twee.naam + "." : twee.naam + " heeft er evenveel."); }
  else if (w.ronde > 1 && eerst !== nu){
    k = nu === 0 ? kies("o2", ["Bovenaan staan twee clubs gelijk", een.naam + " en " + twee.naam + " hebben evenveel punten"], st, [een.naam, twee.naam]) : nu < eerst ? kies("o2", ["Het gat bovenaan is nog maar " + tw(nu) + (nu === 1 ? " punt" : " punten"), twee.naam + " komt dichter bij " + een.naam], st, [een.naam, twee.naam]) : kies("o3", [een.naam + " staat nu " + pt(nu).replace(/^\d+/, z => tw(+z)) + " los", een.naam + " loopt weg bij de rest"], st, [een.naam]);
    intro = "Vorige ronde " + (eerst ? "was het verschil nog " + pt(eerst).replace(/^\d+/, z => tw(+z)) : "stonden de nummers 1 en 2 nog gelijk") + "." + (topper || " " + een.naam + " heeft er nu " + een.p + ", " + twee.naam + " " + twee.p + ".");
  }
  else if (stijg && stijg.van - stijg.naar >= 3){ k = kies("o4", [stijg.naam + " springt van plek " + stijg.van + " naar " + stijg.naar, hl(tw(stijg.van - stijg.naar)) + " plekken erbij voor " + stijg.naam], st, [stijg.naam]); intro = "Een goede uitslag was genoeg om " + tw(stijg.van - stijg.naar) + " clubs voorbij te gaan. " + een.naam + " blijft eerste met " + pt(een.p) + "."; }
  else if (x.gem && goals >= x.gem * 1.4 && goals >= 8){ k = kies("o5", [goals + " goals in een ronde", "Het regende goals: " + goals + " in " + eens(u.length, "duel", "duels")], st); intro = "Normaal zijn het er ongeveer " + Math.round(x.gem) + ". Bij " + meest.t + " tegen " + meest.u + " vielen er de meeste."; }
  else { k = kies("o6", [(goals === 1 ? "Eén goal" : hl(tw(goals)) + " goals") + ", en bovenaan verandert niets", een.naam + " blijft eerste na ronde " + w.ronde, "Ronde " + w.ronde + ": " + eens(goals, "goal", "goals") + " in " + eens(u.length, "duel", "duels")], st, [een.naam]); intro = (nu ? "Het verschil tussen de nummers 1 en 2 is " + pt(nu).replace(/^\d+/, z => tw(+z)) + "." : een.naam + " en " + twee.naam + " hebben allebei " + pt(een.p) + ".") + topper; }
  a.kop = k.kop; a.kv = k.kv; a.intro = intro; if (x.C) a.tekst = rondeTekst(a.tekst, w, Object.assign({ al: /plek/.test(k.kop) ? k.kop : "" }, x), x.C);
}
function reeks(v){ v = String(v || ""); let n = 0; for (let i = v.length - 1; i >= 0 && v[i] === "w"; i--) n++; return n; }
function vooruit(a, w, st, C){
  const A = w.A.naam, B = w.B.naam, i = w.info, pa = i.plek[w.A.id], pb = i.plek[w.B.id], ver = Math.abs((i.punten[w.A.id] || 0) - (i.punten[w.B.id] || 0)), ra = reeks(i.vorm[w.A.id]), rb = reeks(i.vorm[w.B.id]);
  const wan = "Op " + i.wanneer + " ", sa = i.scorers[A], sb = i.scorers[B], laag = pa > pb ? A : B, hoog = pa > pb ? B : A, kort = n => String(n).split(" ").slice(-1)[0], N = [A, B];
  let k, intro;
  if (i.derby){ k = kies("t1", ["Derby: " + A + " tegen " + B, "Derby bij " + A], st); intro = wan + "staan de aartsrivalen " + A + " en " + B + " tegenover elkaar."; }
  else if (Math.max(pa, pb) === 2){ k = kies("t2", ["Nummer " + pa + " ontvangt nummer " + pb, ver < 3 ? "Wie wint, staat bovenaan" : ""], st); intro = (ver < 3 ? "Wint " + laag + ", dan is de club koploper. " : "Het verschil is " + pt(ver) + ". ") + wan + "speelt " + A + " thuis tegen " + B + "."; }
  else if (ver < 3){ k = kies("t3", [ver ? laag + " kan " + hoog + " voorbij" : "Evenveel punten, één wedstrijd", ver ? hl(tw(ver)) + (ver === 1 ? " punt verschil, één wedstrijd" : " punten verschil, één wedstrijd") : A + " en " + B + " staan precies gelijk"], st, N);
    intro = A + " en " + B + " staan vlak bij elkaar. " + wan + "spelen ze tegen elkaar."; }
  else if (Math.max(ra, rb) >= 3){ const S = ra >= rb ? A : B, T = S === A ? B : A, n = Math.max(ra, rb), vol = n >= 6 && n === String(i.vorm[S === A ? w.A.id : w.B.id]).length;
    /* de vorm bewaart alleen de laatste zes uitslagen: zijn dat allemaal zeges, dan kan de reeks langer zijn */
    k = kies("t4", ["Wie stopt " + S + "?", vol ? S + " blijft maar winnen" : S + " jaagt op zege nummer " + tw(n + 1)], st, [S]); intro = (vol ? S + " won de laatste " + tw(n) + " wedstrijden. " : S + " won " + tw(n) + " keer op rij. ") + wan + "mag " + T + " het proberen."; }
  else if (sa && sb && sa.g >= 2 && sb.g >= 2){ k = kies("t5", [kort(sa.naam) + " (" + sa.g + ") tegen " + kort(sb.naam) + " (" + sb.g + ")", "Twee topscorers op één veld"], st); intro = wan + "speelt " + A + " tegen " + B + ". " + sa.naam + " maakte " + tw(sa.g) + " goals, " + sb.naam + " " + tw(sb.g) + "."; }
  else { k = kies("t6", [A + " ontvangt " + B, B + " op bezoek bij " + A, "Nummer " + pa + " tegen nummer " + pb], st, N); intro = wan + "begint de wedstrijd tussen de nummers " + pa + " en " + pb + " van de divisie."; }
  a.kop = k.kop; a.kv = k.kv; a.intro = intro; if (C) a.tekst = vooruitTekst(a.tekst, w, C);
}
function talent(a, w, st){
  const t = w.t, vn = t.naam.split(" ")[0]; let k, intro;
  if (t.g >= 2){ k = kies("j1", [t.naam + " scoort er " + tw(t.g) + " tegen " + t.tegen, hl(tw(t.g)) + " goals van een jeugdspeler: " + t.naam, t.naam + " scoort " + tw(t.g) + " keer"], st); intro = "Hij leerde voetballen bij " + t.club + "."; }
  else if (t.g){ k = kies("j2", [t.naam + " scoort tegen " + t.tegen, "Raak! Een goal van talent " + t.naam], st); intro = vn + " komt uit de eigen jeugd van " + t.club + "." + (t.a ? " Hij gaf ook nog een assist." : ""); }
  else { k = kies("j3", [t.naam + " legt de bal klaar tegen " + t.tegen, "Van de jeugd naar de basis: " + t.naam], st); intro = "Hij gaf " + (t.a === 1 ? "een assist" : tw(t.a) + " assists") + ". " + vn + " komt uit de jeugd van " + t.club + "."; }
  a.kop = k.kop; a.kv = k.kv; a.intro = intro;
}
function grafiek(a, w, st){
  const g = a.grafiek, r = g.rijen, antw = a.lv ? a.lv.o[a.lv.g] : "", schoon = l => { const x = l.filter(k => k && !(antw && k.indexOf(antw) >= 0)); return x; };
  let k, intro;
  if (g.type === "schoten"){
    const win = (w.verslagen || []).map(v => { const s = v.sim.score, z = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1; return z < 0 ? null : { n: [v.A, v.B][z].naam, s: v.sim.schoten[z], t: v.sim.schoten[1 - z] }; }).filter(x => x && x.s > 0 && x.s < x.t).sort((p, q) => p.s - q.s)[0];
    k = kies("g1", schoon([win && win.n + " wint met maar " + eens(win.s, "schot", "schoten"), win && "Weinig schieten, toch winnen: " + win.n, "Veel schieten of raak schieten?"]), st);
    intro = "Veel schieten is niet hetzelfde als veel scoren. Dat zie je aan de balken.";
  } else if (g.type === "stijgers"){
    k = kies("g2", schoon(["Omhoog of omlaag? De stand na ronde " + w.ronde, "Wie ruilde er van plek in ronde " + w.ronde + "?"]), st); intro = "Niet elke club staat nog waar hij vorige ronde stond. Zoek ook je eigen club op.";
  } else if (g.type === "goals"){
    const s = r.slice().sort((p, q) => q.a - p.a), v = s[0].a - s[1].a;
    k = kies("g3", schoon([s[0].naam + " maakte al " + s[0].a + " goals", v > 1 ? hl(tw(v)) + " goals meer dan de nummer twee" : "", "Goals voor en goals tegen: wie doet het best?"]), st); intro = "Rechts zie je de goals die een club maakte, links de goals tegen. Zoek je eigen club op.";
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
