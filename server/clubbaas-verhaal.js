/* ============================================================================
   CLUBBAAS, DE KRANT: het verhaal van een wedstrijd.
   Hooguit drie goals krijgen een eigen zin: die ertoe deden. De andere staan kort bij elkaar. Daaromheen: een eerste zin die
   nieuwsgierig maakt, de paal, een grote redding, het slotoffensief, de afloop en een reactie van de tribune.
   Alles komt uit de wedstrijd zelf (sim.momenten). Alleen de reactie is verzonnen, en die zegt niets wat niet klopt.
   Spelers heten naar echte mensen: schrijf dus nooit op wat een speler dacht, voelde of zei.
   De andere vormen (live, bal, tribune, vragen) staan in clubbaas-vormen.js en gebruiken dezelfde bouwstenen.

   De leesvraag (leesVraagTekst in clubbaas.js) zoekt vaste woorden in de tekst. Laat daarom staan: "na een pass van X",
   "na een hoekschop", "uit een strafschop", "uit een vrije trap", "na een vrije trap" (een kopbal) en "X (club) kreeg in minuut N rood." Noem een hoekschop,
   strafschop of vrije trap nooit bij een schot dat mis ging: dan hoort de vraag bij het verkeerde moment.
   ============================================================================ */
export const TW = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf"];
export const tw = n => TW[n] || String(n);
/* wie de pass gaf. Bij een strafschop en een directe vrije trap is er geen pass */
export const passer = g => g.sh === "pen" || (g.sh === "vrij" && !g.kop) ? "" : g.asNaam || "";
export const hoofd = t => t.charAt(0).toUpperCase() + t.slice(1);

/* kiest een zin die in deze krant nog niet gebruikt is. st.zin: de zinnen (als vorm, dus zonder namen) die al gebruikt zijn */
export function kiezer(r, st){
  const al = st.zin = st.zin || {};
  return (soort, vormen) => {
    const l = vormen.map((v, i) => ({ v, id: soort + i })).filter(x => x.v), min = Math.min(...l.map(x => al[x.id] || 0)), kan = l.filter(x => (al[x.id] || 0) === min);
    const x = kan[Math.floor(r() * kan.length)]; al[x.id] = (al[x.id] || 0) + 1; return typeof x.v === "function" ? x.v() : x.v;
  };
}
function afstand(x){
  const p = x.pad; if (!p || p.length < 2) return 0;
  const a = p[0], b = p[p.length - 1]; return Math.hypot((a[0] - b[0]) * 1.05, (a[1] - b[1]) * 0.68);
}
/* de reactie na afloop: altijd van een supporter zonder naam. Spelers en docenten heten naar echte mensen, en die krijgen geen
   verzonnen uitspraken */
export function reactie(d, o, kies){
  const W = d.W, b = d.beslis, wie = club => kies("wie", ["een supporter van " + club, "een fan van " + club, "een vrouw met een sjaal van " + club, "een jongen met een vlag van " + club, "een opa die al jaren bij " + club + " komt kijken"]);
  const zeg = (club, q) => { const e = /[?!]$/.test(q); return "“" + q + (e ? "”" : "”,") + " zegt " + wie(club) + "."; };
  if (d.drie) return zeg(W, kies("q1", ["Na zijn tweede zei ik al: er komt er nog een", "Drie keer juichen om dezelfde speler. Mijn stem is weg", "Die bal moet in een vitrine"]));
  if (W && d.ach[d.wk] && d.ach[d.wk].d >= 2) return zeg(W, kies("q2", ["Mijn buurman ging bij de achterstand naar huis. Die baalt nu", "Ik had mijn jas al aan. Gelukkig bleef ik zitten", "Zo'n wedstrijd vertel je over tien jaar nog"]));
  if (W && b && b.m >= 85) return zeg(W, kies("q3", ["Ik kon bijna niet meer kijken", "Mijn nagels zijn op, maar we hebben gewonnen", "Ik stond al bij de uitgang. Toen hoorde ik iedereen gillen"]));
  if (d.keeper && d.red >= 6) return zeg(W, kies("q4", ["Onze keeper verdient vandaag een standbeeld", "Wat je ook schiet, hij pakt hem", "Met zo'n keeper slaap ik rustig", "Die handschoenen zijn goud waard", "Zo'n keeper wil ik ook voor mijn voordeur", "Zelfs een mug kwam er vandaag niet langs", "Ik ga mijn hond naar onze keeper noemen"]));
  if (d.gelijkLaat) return zeg([d.A, d.B][d.gelijkLaat.k], kies("q5", ["Dit voelt bijna als winst", "Zie je wel? Nooit te vroeg naar huis gaan", "Ik heb een vreemde omhelsd"]));
  if (W && d.ver >= 3) return zeg(W, kies("q7", ["Van mij had het nog een uur mogen duren", "Ik raakte de tel bijna kwijt", "Hier heb ik de hele week naar uitgekeken"]));
  if (W) return zeg(W, kies("q6", ["Mooi was het niet altijd, maar gewonnen is gewonnen", "Vanavond eten we patat om het te vieren", "Mijn dag kan niet meer stuk", "Ik heb geen stem meer over", "Volgende keer zit ik er weer", "Mijn oma juichte het hardst van iedereen", "Morgen gaat mijn sjaal mee naar school", "Ik heb drie mensen omhelsd. Ik kende er geen een", "Ik sta vanavond in de keuken nog te zingen"]));
  return "";
}
/* ---------- de bouwstenen ----------
   Alle feiten van een wedstrijd, klaar om te vertellen. De andere vormen (clubbaas-vormen.js) gebruiken dezelfde, dus een goal
   betekent overal hetzelfde. w: { sim, A, B }, d: verslagFeiten, r: de vaste loting, kies: zie kiezer */
export function bouwstenen(w, d, r, kies){
  const sim = w.sim, c = [w.A.naam, w.B.naam], mom = sim.momenten || [], goals = d.goals, tel = {}, wissels = mom.filter(x => x.s === "wissel" && x.in);
  const keeper = k => { const p = ((sim.elf || [])[k] || []).find(x => x.pos === "KEE"); return p && !wissels.some(x => x.k === k && x.uit === p.naam) ? "keeper " + p.naam : "de keeper van " + c[k]; };
  const standOp = m => { let x = [0, 0]; goals.forEach(g => { if (g.m < m) x = g.stand; }); return x; };
  const helft = m => m <= 45 ? 1 : m <= 90 ? 2 : 3;
  /* wat een goal betekent: soort. punt: hoe belangrijk hij is voor het verhaal */
  const G = goals.map((g, i) => {
    const a = g.stand[g.k], b = g.stand[1 - g.k], v = goals[i - 1], n = tel[g.naam + "|" + g.k] = (tel[g.naam + "|" + g.k] || 0) + 1, laatste = i === goals.length - 1;
    const soort = goals.length === 1 ? "enige" : !i ? "open" : a === b ? "gelijk" : g === d.beslis && d.wk === g.k && a === b + 1 ? "winnend" : a === b + 1 ? "weer" : a > b ? (laatste && g.m >= 80 ? "klaar" : "bij") : "terug";
    const inv = n === 1 ? wissels.find(x => x.k === g.k && x.in === g.naam && x.m <= g.m) : null;
    const punt = ({ enige: 20, open: 20, winnend: 12, gelijk: 7, weer: 6, klaar: 4, terug: 4, bij: 2 })[soort] + (g === d.beslis ? 6 : 0) + (laatste && a === b ? 6 : 0) + (g.m >= 80 ? 2 : 0) + (n >= 3 ? 5 : 0) + (d.ach[1 - g.k] && d.ach[1 - g.k].d >= 2 && d.ach[1 - g.k].m === g.m ? 5 : 0);
    return { g, i, m: g.m, k: g.k, naam: g.naam, club: c[g.k], ander: c[1 - g.k], a, b, n, laatste, soort, punt, stand: g.stand.join("-"), as: passer(g), kort: v && helft(v.m) === helft(g.m) ? g.m - v.m : 99, v, inv: inv ? g.m - inv.m : -1 };
  });
  /* hoe de goal viel. Alleen woorden die de leesvraag kent, of iets wat echt in de wedstrijd zat */
  const hoe = x => { const g = x.g; return g.sh === "pen" ? " uit een strafschop" : g.sh === "hoek" ? (g.kop ? " met het hoofd" : "") + " na een hoekschop" : g.sh === "vrij" ? (g.kop ? " met het hoofd na een vrije trap" : " uit een vrije trap") : g.reb ? " uit een losse bal" : g.kop ? " met het hoofd" : afstand(g) >= 22 ? " van ver" : ""; };
  const wanneer = x => {
    const m = x.m;
    if (x.kort === 0) return "In dezelfde minuut";
    /* "twee minuten later" alleen als er niets anders tussen zat */
    if (x.kort <= 5 && !mom.some(y => y.naam && /^(rood|redding|naast)$/.test(y.s) && y.m >= x.v.m && y.m <= m)) return kies("wk", [hoofd(tw(x.kort)) + (x.kort === 1 ? " minuut" : " minuten") + " later", "In minuut " + m]);
    if (m <= 3) return "Al in minuut " + m;
    if (m >= 41 && m <= 45) return kies("w41", ["Het is bijna rust. In minuut " + m, "In minuut " + m]);
    if (m >= 46 && m <= 49) return kies("w46", ["De tweede helft is net begonnen. In minuut " + m, "In minuut " + m]);
    if (m >= 86 && m <= 90) return kies("w86", ["Het is bijna tijd. In minuut " + m, "In minuut " + m]);
    return kies("w5", ["In minuut " + m, "Na " + m + " minuten", "In minuut " + m]);
  };
  /* de spannendste momenten zonder goal: paal of lat, een dubbele redding, een grote kans */
  const alle = mom.filter(x => (x.s === "redding" || x.s === "naast") && x.naam).map(x => {
    const q = standOp(x.m), dicht = Math.abs(q[0] - q[1]) <= 1, paal = x.extra === "paal" || x.extra === "lat";
    const p = x.sh === "pen" ? 0 : paal ? 8 : x.extra ? 0 : x.dubbel ? 7 : x.s === "redding" && x.groot ? 6 : x.s === "naast" && x.groot && !x.blok ? 4 : x.s === "redding" ? 1.5 : 0;
    const achter = q[1 - x.k] - q[x.k];
    return { x, q, m: x.m, k: x.k, naam: x.naam, club: c[x.k], ander: c[1 - x.k], wat: paal ? x.extra : x.dubbel ? "dubbel" : x.s, groot: !!x.groot, kop: !!x.kop, over: !!x.over, doel: achter === 1 ? "de gelijkmaker" : achter === 0 ? "een goal" : "", keeper: keeper(1 - x.k), p: p ? p + (dicht ? 1 : -2) + (dicht && x.m >= 75 ? 3 : 0) : 0 };
  }), kans = alle.filter(x => x.p > 0 && !goals.some(g => g.m === x.m)).sort((a, b) => b.p - a.p || a.m - b.m);
  /* een moment dat in de kop staat (de paal), moet ook in het stuk staan: dat gaat voor */
  const moet = d.moet ? alle.find(x => x.x === d.moet) || null : null;
  /* hooguit zoveel kansen, van verschillende spelers en niet vlak na elkaar */
  const mooi = (max, min) => { const l = moet ? [moet] : []; kans.forEach(x => { if (x.p >= min && l.length < max && !l.some(y => y.naam === x.naam || Math.abs(y.m - x.m) < 4)) l.push(x); }); return l; };
  const slot = mom.find(x => x.s === "tactiek" && x.slot && x.m >= 70 && standOp(x.m)[x.k] < standOp(x.m)[1 - x.k]) || null;
  /* de belangrijkste goals in volgorde, met de goals ertussen als groepje: [{ een }] of [{ groep: [...] }] */
  const kern = max => { const top = G.slice().sort((a, b) => b.punt - a.punt || a.i - b.i).slice(0, max), uit = []; G.forEach(x => { if (top.indexOf(x) >= 0) uit.push({ m: x.m, een: x }); else if (uit.length && uit[uit.length - 1].groep && (uit[uit.length - 1].m <= 45) === (x.m <= 45)) { uit[uit.length - 1].groep.push(x); uit[uit.length - 1].m = x.m; } else uit.push({ m: x.m, groep: [x] }); }); return uit; };
  /* de pass noemen we een keer per stuk: bij een goal waar de leesvraag over kan gaan, dus niet de goal van het filmpje */
  const top3 = kern(3).filter(q => q.een).map(q => q.een).filter(x => x.as), f = d.film || {}, een = x => G.filter(y => y.naam === x.naam).length === 1, geef = top3.find(x => een(x) && !(f.s === "goal" && f.m === x.m && f.naam === x.naam)) || top3[0];
  if (geef) geef.pas = true;
  return { sim, c, G, mom, goals, kans, moet, mooi, slot, kern, keeper, standOp, hoe, wanneer, wissels, rood: mom.filter(x => x.s === "rood" && x.naam), rust: standOp(46), eind: sim.score.join("-") };
}
/* de goals die we kort houden: alleen de namen en de stand erna. al: iemand scoorde al eerder, dan past "ook" niet. club: leeg als ze van allebei zijn */
export function samen(l){
  const n = {}; l.forEach(x => { n[x.naam] = (n[x.naam] || 0) + 1; });
  const wie = Object.keys(n), rij = wie.map(x => x + (n[x] > 1 ? " (" + tw(n[x]) + " keer)" : ""));
  return { al: l.some(x => x.n > 1 && !(n[x.naam] >= x.n)), club: l.every(x => x.k === l[0].k) ? l[0].club : "", n: l.length, een: wie.length === 1, wie: wie.length === 1 ? wie[0] : wie.length > 4 ? "" : rij.slice(0, -1).join(", ") + " en " + rij[rij.length - 1], stand: l[l.length - 1].stand };
}
export function roodZin(B, x){ return x.naam + " (" + B.c[x.k] + ") kreeg in minuut " + x.m + " rood."; }

/* een goal in een of twee korte zinnen, zonder de pass */
export function goalZin(x, B, kies){
  const N = x.naam, c = x.club, h = B.hoe(x), hk = h.replace(" met het hoofd", ""), s = ": " + x.stand + ".", m = "in minuut " + x.m, t = () => B.wanneer(x), schiet = x.g.kop ? "kopt" : "schiet", zo = N + " scoort " + m + h + s, los = N + " scoort" + h + s;
  /* de club staat er altijd bij: de lezer kent de namen van de spelers nog niet */
  const V = {
    enige: [() => t() + " valt dan toch een goal, voor " + c + ". " + los, () => "De enige goal is voor " + c + ". " + zo, () => t() + " is het raak voor " + c + ". " + N + " " + schiet + " de bal erin" + hk + s, !/één goal/i.test(B.begin || "") && (() => "Het blijft bij één goal, en die is voor " + c + ". " + zo), () => "Eén keer mogen ze juichen bij " + c + ". " + zo],
    open: [() => c + " maakt de eerste goal. " + zo, () => c + " komt " + m + " op voorsprong. " + los, () => t() + " is het raak voor " + c + ". " + los, () => "De supporters van " + c + " juichen als eerste. " + zo, () => "De eerste goal is voor " + c + ". " + N + " " + schiet + " de bal er " + m + " in" + hk + s],
    gelijk: [() => t() + " maakt " + c + " gelijk. " + los, () => "Dan komt " + c + " terug. " + zo, () => "Alles begint opnieuw, want " + c + " maakt gelijk. " + zo, () => c + " geeft niet op. " + zo, () => "Gelijk! Dat doet " + c + ". " + zo],
    winnend: [() => t() + " valt de beslissing voor " + c + ". " + los, () => "Nog één goal is genoeg voor " + c + ". " + N + " maakt hem " + m + h + s, () => "De goal die telt, is voor " + c + ". " + zo, () => "Wie maakt de winnende voor " + c + "? " + N + ", " + m + h + s, () => c + " komt op voorsprong en geeft die niet meer weg. " + zo],
    weer: [() => c + " staat " + m + " weer voor. " + los, () => t() + " komt " + c + " weer op voorsprong. " + los, () => "Het blijft niet gelijk. " + c + " scoort " + m + ". Dat doet " + N + h + s, () => "Weer is het feest bij " + c + ". " + zo],
    bij: [() => c + " wil meer. " + zo, () => "Het wordt nog mooier voor " + c + ". " + zo, () => t() + " is het weer raak voor " + c + ". " + los, () => c + " maakt het verschil groter. " + zo],
    klaar: [() => c + " zet er een streep onder. " + zo, () => t() + " is het echt klaar. " + N + " scoort voor " + c + h + s, () => "De laatste goal is ook voor " + c + ". " + zo],
    terug: [() => t() + " doet " + c + " iets terug. " + los, () => c + " heeft weer hoop. " + zo, () => "Maar " + c + " is er nog. " + zo, () => "Dan laat " + c + " iets zien. " + zo]
  };
  return hoofd(kies("g-" + x.soort, V[x.soort]));
}
/* een kans zonder goal, in een of twee korte zinnen. Nooit een hoekschop, strafschop of vrije trap noemen: zie boven */
export function kansZin(x, kies){
  const N = x.naam, m = "in minuut " + x.m, M = "In minuut " + x.m, k = x.keeper, K = hoofd(k), kopt = x.kop ? "kopt" : "schiet", een = x.groot ? "een grote kans" : "een kans";
  if (x.wat === "paal" || x.wat === "lat") return kies("k-paal", [M + " raakt " + N + " de " + x.wat + "." + (x.doel ? " Zo dichtbij was " + x.doel + "." : ""), M + " klinkt er een harde tik. " + N + " raakt de " + x.wat + ".", "Pech voor " + x.club + " " + m + ". " + N + " " + kopt + " op de " + x.wat + ".", "De " + x.wat + " zit " + m + " in de weg. Het was een poging van " + N + "."]);
  if (x.wat === "dubbel") return kies("k-dub", [K + " redt " + m + " twee keer achter elkaar. " + N + " krijgt de bal er niet in.", M + " " + kopt + " " + N + " een losse bal op doel. " + K + " redt opnieuw."]);
  if (x.wat === "redding") return kies("k-red", [M + " krijgt " + N + " " + een + ". Maar " + k + " houdt de bal tegen.", K + " moet " + m + " aan het werk. Hij stopt " + een + " van " + N + ".", M + " is " + N + " dicht bij " + (x.doel || "een goal") + ". Dan is daar " + k + ".", N + " " + kopt + " " + m + " op doel. " + K + " zit ertussen."]);
  const mis = x.over ? "over" : "naast";
  return kies("k-naast", [M + " krijgt " + N + " " + een + ". De bal gaat " + mis + ".", hoofd(een) + " voor " + N + " " + m + ". De bal gaat " + mis + ".", "Bijna raak voor " + x.club + " " + m + ". De bal van " + N + " gaat " + mis + "."]);
}

/* ---------- de vorm "verhaal": twee of drie momenten die ertoe deden, met opbouw ----------
   w: { sim, A, B }, d: verslagFeiten, st: wat deze krant al gebruikte, o: { C, beker }.
   Geeft { goals: [alinea's], rood, reactie } */
export function verhaal(w, d, st, o){
  const s = w.sim.score, r = o.C.rng(o.C.hash("verhaal:" + w.A.naam + "|" + w.B.naam + s.join("-") + d.goals.map(g => g.m).join())), kies = kiezer(r, st), B = bouwstenen(w, d, r, kies), G = B.G, W = d.W, ver = Math.abs(s[0] - s[1]);
  const laat = d.beslis && d.beslis.m >= 80 && ver <= 1, om = d.wk >= 0 && d.ach[d.wk] ? d.ach[d.wk].d : 0;
  /* het begin: een zin die nieuwsgierig maakt, over wat er echt gebeurde */
  const begin = !G.length ? kies("b0", ["Soms wil de bal er gewoon niet in.", "Het scorebord had een rustige dag.", "Negentig minuten zoeken naar een goal. Niemand vond hem.", "Twee doelen, één bal en geen goal."]) :
    om >= 2 ? kies("b1", ["Even leek de winst heel ver weg. Dat bleef niet zo.", "Dit verhaal begint slecht voor " + W + ". Het eindigt heel anders.", "Wie vroeg naar huis ging, kent de uitslag niet.", "Een achterstand van twee goals. Dan ben je toch klaar? Nee dus."]) :
    d.drie ? kies("b2", ["Vandaag hoefde je maar één naam te onthouden: " + d.drie.naam + ".", "Het scorebord had genoeg aan één naam: " + d.drie.naam + ".", "Drie goals van één speler. Dat zie je niet elke week."].slice(0, d.drie.n === 3 ? 3 : 2)) :
    laat ? kies("b3", ["Wie eerder naar de bus liep, miste het mooiste.", "Dit was er een om tot het einde te blijven zitten.", "Bewaar je patat voor het einde. Daar gebeurt het."]) :
    G[0].m <= 5 ? kies("b4", ["Sommige mensen zoeken hun stoel nog. Dan valt de eerste goal.", "Te laat op de tribune? Dan miste je al iets.", "Even rustig beginnen? Vandaag niet."]) :
    ver >= 3 ? kies("b5", ["De man van het scorebord kreeg het druk.", W + " had er vandaag zin in.", "Eén goal is leuk. Maar het kan ook vaker."]) :
    d.wk < 0 ? kies("b6", ["Twee clubs, veel spanning en geen winnaar.", "Niemand wilde vandaag met lege handen naar huis.", "Voor, gelijk, en wie wint er dan? Niemand."]) :
    G.length === 1 ? kies("b7", ["Soms is één goal genoeg.", "Je kon even knipperen en dan miste je hem.", "Dit keer moest je geduld hebben."].slice(0, G[0].m > 30 ? 3 : 2)) :
    om ? kies("b8", [W + " stond achter en won toch. Dat ging zo.", G[0].k !== d.wk && W + " begint met een achterstand. Dat blijft niet zo.", G[0].k !== d.wk && "Het eerste feestje was voor de ander. De winst niet."]) :
    kies("b9", ["Een wedstrijd is soms net een boek. Dit is het kort.", "Dit is het verhaal van " + (d.wk === 0 ? "een thuiszege" : "een zege in een ander stadion") + ".", "Leg je telefoon even weg. Dit moet je lezen.", "Het werd geen wedstrijd om bij te slapen.", "Zo won " + W + " vandaag."]);
  B.begin = begin; const rij = B.kern(3), stuk = [];
  rij.forEach(q => {
    if (q.groep){ const x = samen(q.groep); stuk.push({ m: q.m, v: 0, z: () => x.n === 1 ? kies("sam1", [(x.al ? x.wie + " scoort nog een keer" : "Ook " + x.wie + " scoort") + ", voor " + x.club + ": " + x.stand + ".", (q === rij[rij.length - 1] ? "Aan het eind maakt " : "Tussendoor maakt ") + x.wie + " er " + x.stand + " van, voor " + x.club + "."]) : x.een ? x.wie + " scoort daarna " + tw(x.n) + " keer voor " + x.club + ". Dan is het " + x.stand + "." : x.wie ? kies("sam", [(x.al ? hoofd(x.wie) : "Ook " + x.wie) + " scoren" + (x.club ? " voor " + x.club : "") + ". Dan is het " + x.stand + ".", "Dan gaat het snel. " + hoofd(x.wie) + " scoren" + (x.club ? " voor " + x.club : "") + ": " + x.stand + "."].slice(0, q.groep[x.n - 1].m - q.groep[0].m <= 15 ? 2 : 1)) : "Er vallen nog " + tw(x.n) + " goals. Dan is het " + x.stand + "." }); return; }
    const x = q.een; stuk.push({ m: x.m, v: 0, x, z: () => {
      const voor = x.v && x.v.k !== x.k && x.kort <= 3 ? kies("snel", ["Het antwoord komt meteen. ", "De tribune is nog aan het juichen. ", "Lang duurt dat feest niet. "]) : x.kort >= 25 && x.kort < 99 && !stuk.some(y => y.v && y.m >= x.v.m && y.m <= x.m) ? kies("stil", ["Daarna valt er lang geen goal. ", "Dan blijft het een tijd stil op het scorebord. ", "Het wachten duurt lang. "]) : "";
      let na = x.inv >= 0 ? (x.inv ? x.inv <= 10 ? "Hij staat dan pas " + tw(x.inv) + (x.inv === 1 ? " minuut" : " minuten") + " in het veld." : "Hij kwam er in minuut " + (x.m - x.inv) + " in." : "Hij staat er net in.") : x.n === 2 ? kies("n2", ["Het is zijn tweede.", "Dat is al zijn tweede van vandaag."]) : x.n === 3 ? kies("n3", ["Zijn derde al!", "Dat zijn er drie."]) : x.n > 3 ? "Dat zijn er al " + tw(x.n) + "!" : "";
      /* de pass hoort erbij, maar niet elke keer met dezelfde woorden */
      if (x.pas) na = kies("pas", ["Dat doet hij na een pass van " + x.as + ".", "Met dank aan de pass van " + x.as + ".", "Het begon met een pass van " + x.as + ".", "En dat kwam door een mooie pass van " + x.as + "."]) + (x.n > 1 ? " " + na : "");
      if (!na && x.m >= 80 && (x.soort === "winnend" || (x.laatste && x.a === x.b))) na = x.k ? kies("uit", ["In het uitvak gaat het dak eraf.", "De meegereisde supporters springen op en neer."]) : kies("thuis", ["De tribune trilt ervan.", "Overal vliegen sjaals door de lucht."]);
      return voor + goalZin(x, B, kies) + (na ? " " + na : "");
    } });
  });
  B.mooi(G.length > 1 ? 1 : G.length ? 2 : 3, G.length > 2 ? 7 : G.length ? 4 : 1).forEach(x => stuk.push({ m: x.m, v: 1, z: () => kansZin(x, kies) }));
  if (B.slot && G.length <= 4 && (ver <= 1 || G.some(x => x.m > B.slot.m && x.k === B.slot.k))){ const c = B.c[B.slot.k], m = B.slot.m; stuk.push({ m, v: .5, z: () => kies("slot", [c + " gaat vanaf minuut " + m + " vol in de aanval.", "Vanaf minuut " + m + " gooit " + c + " alles naar voren.", "Nu of nooit voor " + c + ". Vanaf minuut " + m + " gaat bijna iedereen naar voren."]) }); }
  /* rood staat op zijn plek in de wedstrijd, woord voor woord zoals de leesvraag het zoekt */
  B.rood.forEach(x => stuk.push({ m: x.m, v: .8, z: () => roodZin(B, x) + (x.tweede ? " Het was zijn tweede gele kaart." : "") }));
  stuk.sort((a, b) => a.m - b.m || a.v - b.v);
  const h1 = stuk.filter(x => x.m <= 45), h2 = stuk.filter(x => x.m > 45), R = B.rust.join("-"), een = [begin].concat(h1.map(x => x.z()));
  if (h1.length && h2.length) een.push(kies("rust", ["Bij rust staat het " + R + ".", "Met " + R + " gaan ze rusten.", "Het is " + R + " bij rust. De thee staat klaar.", "Halverwege staat er " + R + " op het bord.", "Rust. Het is " + R + ", en de rij bij de patat is lang.", "Even pauze, bij " + R + "."]));
  const twee = h2.map(x => x.z()), lst = G[G.length - 1];
  if (!h1.length && twee.length) een.push(kies("r0", ["Voor rust gebeurt er weinig op het scorebord: 0-0.", "Bij rust staat het nog 0-0.", "De eerste helft eindigt zonder goals.", "Rust, en nog steeds 0-0. Het net verveelt zich."]));
  /* de afloop */
  if (!G.length) twee.push(kies("nul", ["Zo blijft het tot het laatste fluitje 0-0.", "Aan het eind staat er nog steeds 0-0.", "Niemand wint, en niemand verliest: 0-0."]));
  else if (d.wk < 0) twee.push(kies("e0", ["Meer goals komen er niet. Het blijft " + B.eind + ".", "Zo krijgt niemand de winst: " + B.eind + ".", "Dan klinkt het laatste fluitje. Het blijft " + B.eind + "."]));
  else if (ver === 1 && lst.k !== d.wk) twee.push(kies("e1", ["Nog één goal en het is gelijk. Die valt niet. " + W + " wint.", "Het wordt nog spannend. Maar het blijft " + B.eind + ". " + W + " wint."]));
  else if (ver === 1 && lst.m < 86) twee.push(kies("e2", ["Daarna valt er geen goal meer. " + W + " wint.", "Het blijft " + B.eind + ". " + W + " wint.", "Zo blijft het tot het laatste fluitje. " + W + " wint."]));
  else if (lst.m <= 75) twee.push(kies("e3", ["Daarna valt er geen goal meer. " + W + " wint.", "De rest van de tijd blijft het " + B.eind + ". " + W + " wint."]));
  else twee.push(kies("e4", ["Dan klinkt het laatste fluitje. " + W + " wint.", "Het is klaar: " + B.eind + ". " + W + " wint."]));
  const goals = [een.join(" "), twee.join(" ")].filter(Boolean), uit = { goals, rood: "", reactie: "" };
  /* een lang verhaal krijgt geen reactie meer: het moet uit te lezen blijven */
  if (goals.join(" ").split(" ").length <= 90) uit.reactie = reactie(d, o, kies);
  UIT.set(w.sim, uit); return uit;
}
/* wat verhaal() schreef, per wedstrijd: zo weet clubbaas-vormen.js of er nog iets anders in het stuk staat (de beker, een stunt) */
const UIT = new WeakMap();
export function geschreven(sim){ return UIT.get(sim) || null; }

/* ---------- de vooruitblik op de topper ---------- */
export function vooruitTekst(oud, w, C){
  const i = w.info, A = w.A, B = w.B, r = C.rng(C.hash("vooruit:" + A.naam + B.naam + i.wanneer)), kies = kiezer(r, {}), tekst = [];
  const pa = i.plek[A.id], pb = i.plek[B.id], va = String(i.vorm[A.id] || "").slice(-5), vb = String(i.vorm[B.id] || "").slice(-5), wins = v => (v.match(/w/g) || []).length, zonder = v => v && v.length >= 3 && v.indexOf("v") < 0;
  const l = [];
  if (va && vb){
    const a = wins(va), b = wins(vb), beste = a >= b ? A : B, m = Math.max(a, b), k = Math.min(a, b), and = beste === A ? B : A, lang = beste === A ? va.length : vb.length;
    if (m - k >= 2 && m >= 3) l.push(beste.naam + " heeft de wind mee: " + tw(m) + " van de laatste " + tw(lang) + " wedstrijden werden gewonnen. " + kies("ond", [and.naam + " mag proberen dat feest te verstoren.", "Maar " + and.naam + " begint ook gewoon bij 0-0."]));
    else if (m === k && m >= 2) l.push("Beide clubs wonnen " + tw(m) + " van hun laatste wedstrijden. " + kies("even", ["Wie wint er nu?", "Dat kan dus nog alle kanten op."]));
    [[A, va], [B, vb]].forEach(q => { if (zonder(q[1]) && !(q[0] === beste && m - k >= 2)) l.push(q[0].naam + " verloor al " + (q[1].length >= 5 ? "zeker " : "") + tw(q[1].length) + " wedstrijden niet."); });
  }
  if (Math.abs(pa - pb) >= 5) l.push("Op de ranglijst zitten er " + tw(Math.abs(pa - pb) - 1) + " clubs tussen. " + kies("gat", ["Is dat verschil op het veld ook te zien?", "Maar in negentig minuten kan alles."]));
  if (l.length) tekst.push(l.slice(0, 3).join(" "));
  else if (va && vb && wins(va) === 1 && wins(vb) === 1 && va.length > 1 && vb.length > 1) tekst.push("Beide clubs wonnen een van hun laatste wedstrijden. Wie wint er nu?");
  else if (va.length > 1 && vb.length > 1) tekst.push([[A, va], [B, vb]].map(q => { const g = (q[1].match(/g/g) || []).length, w = wins(q[1]), keer = n => n === 1 ? "een keer" : tw(n) + " keer", waar = " in de laatste " + tw(q[1].length) + " wedstrijden."; return w ? q[0].naam + " won " + keer(w) + waar : g ? q[0].naam + " speelde " + keer(g) + " gelijk" + waar : ""; }).filter(Boolean).join(" ") || "Alles begint weer bij 0-0. Dat is het mooie van voetbal.");
  else if (va === "w" && vb === "w") tekst.push("Beide clubs wonnen de vorige wedstrijd. Wie wint er nu?");
  else if (oud[0]) tekst.push(oud[0]);
  const sc = [A, B].map(c => i.scorers[c.naam]).filter(Boolean);
  if (sc.length === 2) tekst.push("Let op twee namen. " + sc[0].naam + " maakte dit seizoen " + (sc[0].g === 1 ? "1 goal" : sc[0].g + " goals") + " voor " + A.naam + ", " + sc[1].naam + " " + sc[1].g + " voor " + B.naam + ". " + kies("sc", ["Wie van de twee komt er een bij?", "Dekken dus, die twee!"]));
  else if (sc.length) tekst.push("Let op " + sc[0].naam + " van " + sc[0].club + ". Die maakte dit seizoen al " + (sc[0].g === 1 ? "1 goal" : sc[0].g + " goals") + ".");
  if (oud.length) tekst.push(oud[oud.length - 1]);
  return tekst;
}
