/* ============================================================================
   CLUBBAAS, DE KRANT: het verhaal van een wedstrijd (v823).
   De oude tekst somde de goals op. Dit bestand maakt er een verhaal van met wat er echt gebeurde: een snel antwoord, twee goals
   vlak na elkaar, de paal, een grote redding, een invaller die scoort, het slotoffensief en een reactie na afloop.
   Alles komt uit de wedstrijd zelf (sim.momenten). Alleen de reactie is verzonnen, en die zegt niets wat niet klopt.

   De leesvraag (leesVraagTekst in clubbaas.js) zoekt vaste woorden in de tekst. Laat daarom staan: "na een pass van X",
   "na een hoekschop", "uit een strafschop", "uit een vrije trap" en "X (club) kreeg in minuut N rood." Noem een hoekschop,
   strafschop of vrije trap nooit bij een schot dat mis ging: dan hoort de vraag bij het verkeerde moment.
   ============================================================================ */
const TW = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf"];
const tw = n => TW[n] || String(n);
/* de plek in een zin voor hoe het ging: een teken dat nooit in een clubnaam staat */
const PLEK = "\u0001";
/* wie de pass gaf. Bij een strafschop en een directe vrije trap is er geen pass */
export const passer = g => g.sh === "pen" || (g.sh === "vrij" && !g.kop) ? "" : g.asNaam || "";
const hoofd = t => t.charAt(0).toUpperCase() + t.slice(1);

/* kiest een zin die in deze krant nog niet gebruikt is. st.zin: de zinnen (als vorm, dus zonder namen) die al gebruikt zijn */
function kiezer(r, st){
  const al = st.zin = st.zin || {};
  return (soort, vormen) => {
    const l = vormen.map((v, i) => ({ v, id: soort + i })).filter(x => x.v), min = Math.min(...l.map(x => al[x.id] || 0)), kan = l.filter(x => (al[x.id] || 0) === min);
    const x = kan[Math.floor(r() * kan.length)]; al[x.id] = (al[x.id] || 0) + 1; return x.v;
  };
}
function afstand(x){
  const p = x.pad; if (!p || p.length < 2) return 0;
  const a = p[0], b = p[p.length - 1]; return Math.hypot((a[0] - b[0]) * 1.05, (a[1] - b[1]) * 0.68);
}
/* de reactie na afloop: altijd van een supporter zonder naam. Spelers en docenten heten naar echte mensen, en die krijgen geen
   verzonnen uitspraken */
function reactie(d, o, kies){
  const W = d.W, b = d.beslis, wie = club => kies("wie", ["een supporter van " + club, "een fan van " + club + " op de tribune", "een vrouw met een sjaal van " + club, "een jongen met een vlag van " + club, "een opa die al jaren bij " + club + " komt kijken"]);
  const zeg = (club, q) => { const e = /[?!]$/.test(q); return "“" + q + (e ? "”" : "”,") + " zegt " + wie(club) + "."; };
  if (d.drie) return zeg(W, kies("q1", ["Na zijn tweede zei ik al: er komt er nog een", "Drie keer juichen om dezelfde speler. Mijn stem is weg", "Die bal moet in een vitrine"]));
  if (W && d.ach[d.wk] && d.ach[d.wk].d >= 2) return zeg(W, kies("q2", ["Mijn buurman ging bij de achterstand naar huis. Die baalt nu", "Ik had mijn jas al aan. Gelukkig bleef ik zitten", "Zo'n wedstrijd vertel je over tien jaar nog"]));
  if (W && b && b.m >= 85) return zeg(W, kies("q3", ["Ik kon bijna niet meer kijken", "Mijn nagels zijn op, maar we hebben gewonnen", "Ik stond al bij de uitgang. Toen hoorde ik iedereen gillen"]));
  if (d.keeper && d.red >= 4) return zeg(W, kies("q4", ["Onze keeper verdient vandaag een standbeeld", "Wat je ook schiet, hij pakt hem", "Met zo'n keeper slaap ik rustig"]));
  if (d.gelijkLaat) return zeg([d.A, d.B][d.gelijkLaat.k], kies("q5", ["Dit voelt bijna als winst", "Zie je wel? Nooit te vroeg naar huis gaan", "Ik heb een vreemde omhelsd"]));
  if (W && +d.s.split("-")[0] - +d.s.split("-")[1] >= 3) return zeg(W, kies("q7", ["Van mij had het nog een uur mogen duren", "Ik raakte de tel bijna kwijt", "Hier heb ik de hele week naar uitgekeken"]));
  if (W) return zeg(W, kies("q6", ["Mooi was het niet altijd, maar gewonnen is gewonnen", "Vanavond eten we patat om het te vieren", "Mijn dag kan niet meer stuk", "Ik heb geen stem meer over", "Volgende keer zit ik er weer"]));
  return "";
}
/* w: { sim, A, B }, d: verslagFeiten, st: wat deze krant al gebruikte, o: { C, beker }.
   Geeft { goals: [alinea's], rood, reactie } */
export function verhaal(w, d, st, o){
  const sim = w.sim, c = [w.A.naam, w.B.naam], s = sim.score, C = o.C, mom = sim.momenten || [], goals = d.goals;
  const r = C.rng(C.hash("verhaal:" + c.join("|") + s.join("-") + goals.map(g => g.m).join())), kies = kiezer(r, st);
  const wissels = mom.filter(x => x.s === "wissel" && x.in), reds = mom.filter(x => x.s === "rood");
  const keeper = k => { const p = ((sim.elf || [])[k] || []).find(x => x.pos === "KEE"); return p && !wissels.some(x => x.k === k && x.uit === p.naam) ? "keeper " + p.naam : "de keeper van " + c[k]; };
  const tel = {}, druk = goals.length > 4;

  const wanneer = (g, v) => {
    const na = v && (v.m <= 45) === (g.m <= 45) ? g.m - v.m : 99;
    if (na === 0) return "In dezelfde minuut";
    if (na <= 5) return kies("wk", [hoofd(tw(na)) + (na === 1 ? " minuut" : " minuten") + " later", "In minuut " + g.m]);
    if (g.m <= 3) return kies("w1", ["Al in minuut " + g.m, "De wedstrijd is nog maar net begonnen, en in minuut " + g.m]);
    if (g.m >= 41 && g.m <= 45) return kies("w2", ["Vlak voor rust, in minuut " + g.m + ",", "Als iedereen al aan de rust denkt, in minuut " + g.m + ","]);
    if (g.m >= 46 && g.m <= 50) return kies("w3", ["Net na rust, in minuut " + g.m + ",", "Meteen na de pauze, in minuut " + g.m + ","]);
    if (g.m > 90) return "In de verlenging, in minuut " + g.m + ",";
    if (g.m >= 86) return kies("w4", ["Dan, in minuut " + g.m + ",", "Vlak voor tijd, in minuut " + g.m + ","]);
    return kies("w5", ["In minuut " + g.m, "Na " + g.m + " minuten", "In de " + g.m + "e minuut"]);
  };
  const hoe = g => g.sh === "pen" ? " uit een strafschop" : g.sh === "hoek" ? (g.kop ? " met het hoofd" : "") + " na een hoekschop" : g.sh === "vrij" ? " uit een vrije trap" : g.reb ? " uit de rebound" : g.kop ? " met het hoofd" : afstand(g) >= 22 ? kies("ver", [" met een schot van ver", " van grote afstand"]) : "";
  const zin = (g, i) => {
    const v = goals[i - 1] || null, club = c[g.k], ander = c[1 - g.k], a = g.stand[g.k], b = g.stand[1 - g.k], n = tel[g.naam + g.k] = (tel[g.naam + g.k] || 0) + 1;
    const kort = v && (v.m <= 45) === (g.m <= 45) ? g.m - v.m : 99, winnend = g === d.beslis && d.wk >= 0 && a === b + 1, laatste = i === goals.length - 1, wie = g.naam, stand = g.stand.join("-");
    let voor = "", kern;
    if (v && v.k !== g.k && kort <= 3) voor = kies("snel", [c[v.k] + " is nog aan het juichen, maar niet lang. ", "Het antwoord komt meteen. ", "Lang kan " + c[v.k] + " er niet van genieten. "]);
    else if (v && v.k === g.k && kort <= 5 && !druk) voor = kies("door", [club + " ruikt een kans en gaat door. ", "En het is nog niet klaar. ", "Het tempo gaat omhoog. "]);
    else if (v && kort >= 25 && kort < 99 && !druk && !rij.some(x => x.v && x.m >= v.m && x.m <= g.m)) voor = kies("stil", ["Daarna wil de bal er lang niet in. ", "Dan blijft het een tijd stil op het scorebord. "]);
    const t = wanneer(g, v);
    if (goals.length === 1) kern = kies("enige", [t + " maakt " + wie + " de enige goal van de wedstrijd", t + " scoort " + wie + PLEK + " voor " + club + ", en meer goals komen er niet"]);
    else if (!v) kern = kies("open", [t + " zet " + wie + " " + club + " op voorsprong", t + " maakt " + wie + " de eerste goal", t + " scoort " + wie + " voor " + club]);
    else if (a === b) kern = kies("gelijk", [t + " maakt " + wie + " gelijk voor " + club, t + " scoort " + wie + PLEK + ", en alles ligt weer open", t + " trekt " + wie + " de stand weer gelijk"]);
    else if (winnend) kern = kies("win", [t + " scoort " + wie + " de goal die " + club + " de winst geeft", t + " maakt " + wie + " het winnende doelpunt", t + " beslist " + wie + " de wedstrijd voor " + club]);
    else if (a === b + 1) kern = kies("weer", [t + " schiet " + wie + " " + club + " opnieuw aan de leiding", t + " scoort " + wie + PLEK + ", en " + club + " staat weer voor"]);
    else if (a >= b + 2 && g.m >= 80 && laatste) kern = kies("klaar", [t + " scoort " + wie + PLEK + " en is het echt klaar", t + " zet " + wie + " er een streep onder"]);
    else if (a > b) kern = kies("bij", [t + " maakt " + wie + " het verschil nog groter", t + " scoort ook " + wie + " voor " + club, t + " is het weer raak voor " + club + ": " + wie + " scoort"]);
    else kern = kies("terug", [t + " doet " + wie + " iets terug voor " + club, t + " scoort " + wie + PLEK + ", en " + club + " heeft weer hoop", t + " scoort " + wie + PLEK + ", en ineens kijkt iedereen weer op"]);
    if (g.kop && / schiet /.test(kern)) kern = kern.replace(" schiet ", " kopt ");
    /* "ook" alleen als hij nog niet scoorde */
    if (/ scoort ook /.test(kern) && n > 1) kern = kern.replace(" scoort ook ", " scoort weer ");
    /* PLEK is de plek voor hoe het ging. Is dat al een heel stuk, dan komt de pass in een eigen zin */
    const h = hoe(g), as = passer(g), pas = as && !h ? " na een pass van " + as : "", uit = (kern.indexOf(PLEK) >= 0 ? kern.replace(PLEK, () => h + pas) : kern + h + pas) + (/: /.test(kern) ? " (" + stand + ")." : ": " + stand + ".") + (as && h ? " Hij krijgt de pass van " + as + "." : "");
    const inval = wissels.find(x => x.k === g.k && x.in === wie && x.m <= g.m), na = [];
    if (inval && n === 1) na.push(g.m - inval.m <= 0 ? "Hij staat er net in." : "Hij staat dan pas " + tw(g.m - inval.m) + (g.m - inval.m === 1 ? " minuut" : " minuten") + " in het veld.");
    else if (n === 2) na.push(/ weer /.test(kern) ? "Het is zijn tweede van de wedstrijd." : kies("n2", ["Het is zijn tweede van de wedstrijd.", "Weer hij!"]));
    else if (n === 3) na.push(kies("n3", ["Zijn derde al.", "Dat zijn er drie voor hem."]));
    else if (n > 3) na.push("Zijn " + ["", "", "", "", "vierde", "vijfde", "zesde"][Math.min(n, 6)] + "!");
    else if (!druk && !v && g.m <= 5) na.push(kies("vroeg", ["Een snellere start kun je je bijna niet wensen.", "Sommige mensen zoeken hun stoel nog."]));
    else if (!druk && (winnend || (laatste && a === b)) && g.m >= 80) na.push(g.k === 0 ? kies("feest", ["Het hele stadion staat op de banken.", "De tribune trilt ervan."]) : kies("stilte", ["In het uitvak gaat het dak eraf.", "De meegereisde supporters worden gek."]));
    return voor + uit + (na.length ? " " + na[0] : "");
  };
  /* de spannendste momenten zonder goal: paal of lat, een dubbele redding, een grote kans */
  const standOp = m => { let x = [0, 0]; goals.forEach(g => { if (g.m < m) x = g.stand; }); return x; };
  const mis = mom.filter(x => (x.s === "redding" || x.s === "naast") && x.naam && x.sh !== "pen" && !goals.some(g => g.m === x.m)).map(x => {
    const q = standOp(x.m), dicht = Math.abs(q[0] - q[1]) <= 1;
    const p = x.extra === "paal" || x.extra === "lat" ? 8 : x.extra ? 0 : x.dubbel ? 8 : x.s === "redding" && x.groot ? 6 : x.s === "naast" && x.groot && !x.blok ? 4 : 0;
    return { x, q, p: p ? p + (dicht ? 1 : -2) + (dicht && x.m >= 75 ? 3 : 0) - (goals.some(g => g.naam === x.naam) ? 2 : 0) : 0 };
  }).filter(x => x.p >= 4).sort((a, b) => b.p - a.p || a.x.m - b.x.m);
  const mooi = []; mis.forEach(x => { if (mooi.length < (druk ? 1 : goals.length > 2 ? 2 : 3) && !mooi.some(y => y.x.naam === x.x.naam || Math.abs(y.x.m - x.x.m) < 4)) mooi.push(x); });
  const misZin = ({ x, q }) => {
    const achter = q[x.k] < q[1 - x.k], gelijk = q[x.k] === q[1 - x.k], t = "In minuut " + x.m, dit = achter && q[1 - x.k] - q[x.k] === 1 ? "de gelijkmaker" : gelijk ? "de voorsprong" : "";
    if (x.extra === "paal" || x.extra === "lat") return kies("paal", [t + " raakt " + x.naam + " de " + x.extra + "." + (dit ? " Zo dichtbij was " + dit + " voor " + c[x.k] + "." : " Pech voor " + c[x.k] + "."), "Pech voor " + c[x.k] + " in minuut " + x.m + ": " + x.naam + " schiet op de " + x.extra + "."]).replace(x.kop ? " schiet op " : "\u0000", " kopt op ");
    if (x.dubbel) return t + " schiet " + x.naam + " de losse bal nog een keer op doel, maar " + keeper(1 - x.k) + " redt opnieuw.";
    if (x.s === "redding") return kies("red", [t + " krijgt " + x.naam + " een grote kans, maar " + keeper(1 - x.k) + " zit ertussen.", hoofd(keeper(1 - x.k)) + " moet in minuut " + x.m + " vol aan de bak, en houdt een grote kans van " + x.naam + " tegen.", t + " denkt " + x.naam + " te scoren. " + hoofd(keeper(1 - x.k)) + " denkt daar anders over."]);
    return kies("naast", [t + " krijgt " + x.naam + " een grote kans" + (dit ? " op " + dit : "") + ". De bal gaat " + (x.over ? "over" : "naast") + ".", x.naam + " grijpt in minuut " + x.m + " naar zijn hoofd: een grote kans, maar de bal gaat " + (x.over ? "over" : "naast") + "."]);
  };
  /* wie achter staat en alles naar voren gooit */
  const slot = mom.find(x => x.s === "tactiek" && x.slot && x.m >= 70 && standOp(x.m)[x.k] < standOp(x.m)[1 - x.k]);
  const rij = goals.slice(0, 8).map((g, i) => ({ m: g.m, v: 0, z: () => zin(g, i) })).concat(mooi.map(x => ({ m: x.x.m, v: 1, z: () => misZin(x) })));
  if (slot && (Math.abs(s[0] - s[1]) <= 1 || goals.some(g => g.m > slot.m && g.k === slot.k))) rij.push({ m: slot.m, v: 0.5, z: () => kies("slot", [c[slot.k] + " heeft niets meer te verliezen en gaat vanaf minuut " + slot.m + " vol in de aanval.", "Vanaf minuut " + slot.m + " gooit " + c[slot.k] + " alles naar voren.", c[slot.k] + " zet in minuut " + slot.m + " bijna iedereen in de aanval.", "Nu of nooit, denkt " + c[slot.k] + ". In minuut " + slot.m + " gaat bijna iedereen mee naar voren."]) });
  rij.sort((a, b) => a.m - b.m || a.v - b.v);
  const deel = (van, tot) => rij.filter(x => x.m > van && x.m <= tot).map(x => x.z()), h1 = deel(0, 45), rust = standOp(46), na = goals.filter(g => g.m > 45);
  const n1 = rust[0] + rust[1], een = h1.slice(), h2 = deel(45, 999), twee = [];
  if (!n1) (een.length ? een : twee).push(kies("r0", een.length ? ["Bij rust staat het nog 0-0.", "Zo gaan ze met 0-0 de kleedkamer in."] : ["Voor rust valt er geen goal.", "De eerste helft levert geen goals op."]));
  else een.push(kies("r1", ["Bij rust staat het " + rust.join("-") + ".", "Met " + rust.join("-") + " gaan ze de kleedkamer in."]));
  if (!na.length && goals.length){
    const v = Math.abs(s[0] - s[1]), L = d.L;
    twee.push(...(h2.length ? h2 : []), v === 1 ? kies("e1", ["Hoe " + L + " het ook probeert, de gelijkmaker valt niet meer.", "De gelijkmaker komt er niet meer, en dus wint " + d.W + "."]) : v === 0 ? "Na rust scoort niemand meer." : kies("e2", ["Na rust valt er geen goal meer. Dat hoeft ook niet, want " + d.W + " heeft genoeg.", d.W + " geeft de voorsprong na rust niet meer weg."]));
  } else twee.push(...h2);
  if (goals.length > 8) twee.push(goals.length === 9 ? "Daarna valt er nog een goal." : "Daarna vallen er nog " + tw(goals.length - 8) + " goals.");
  if (!goals.length) twee.push(kies("nul", d.red >= 4 ? ["De keepers winnen het vandaag van de spitsen.", "Aan de keepers ligt het niet: die laten niets door."] : ["Een goal zit er vandaag gewoon niet in.", "De keepers krijgen weinig te doen."]));
  let rood = "";
  if (reds.length){
    rood = reds.map(x => x.naam + " (" + c[x.k] + ") kreeg in minuut " + x.m + " rood.").join(" ");
    if (reds.length === 1){
      const x = reds[0], erna = [0, 1].map(k => goals.filter(g => g.m > x.m && g.k === k).length), ik = erna[x.k], zij = erna[1 - x.k];
      rood += (x.tweede ? " Het was zijn tweede gele kaart." : "") + " " + (ik ? "Toch scoorde " + c[x.k] + " met tien man nog " + (ik === 1 ? "een keer." : tw(ik) + " keer.") : zij ? "Tegen tien man scoorde " + c[1 - x.k] + " nog " + (zij === 1 ? "een keer." : tw(zij) + " keer.") : x.m >= 85 ? "Veel maakte dat niet meer uit: het was bijna tijd." : "Met tien man hield " + c[x.k] + " de deur daarna dicht.");
    }
  }
  return { goals: [een.join(" "), twee.join(" ")].filter(Boolean), rood, reactie: reactie(d, o, kies) };
}

/* ---------- het overzicht van de ronde ----------
   De uitslagen zelf staan al op het bord naast het stuk. De tekst vertelt wat eraan opvalt */
export function rondeTekst(oud, w, x, C){
  const u = w.uitslagen, n = u.length, r = C.rng(C.hash("ronde:" + w.ronde + u.map(q => q.s.join("-")).join())), kies = kiezer(r, {}), tekst = [];
  if (n > 8) tekst.push(oud.find(t => /^De uitslagen: /.test(t)) || "");
  const som = q => q.s[0] + q.s[1], ver = q => Math.abs(q.s[0] - q.s[1]), uitslag = q => q.s[0] + "-" + q.s[1], win = q => q.s[0] > q.s[1] ? q.t : q.u, vl = q => q.s[0] > q.s[1] ? q.u : q.t;
  const meest = u.slice().sort((a, b) => som(b) - som(a))[0], groot = u.slice().sort((a, b) => ver(b) - ver(a))[0], keer = k => k === 1 ? "een keer" : tw(k) + " keer";
  const een = [], twee = [];
  if (som(meest) >= 5) een.push(kies("m", ["Wie van goals houdt, had bij " + meest.t + " tegen " + meest.u + " moeten zijn: " + uitslag(meest) + ".", "Het vuurwerk was te zien bij " + meest.t + " tegen " + meest.u + ". Daar werd het " + uitslag(meest) + "."]));
  if (groot !== meest && ver(groot) >= 3) een.push("De grootste zege was voor " + win(groot) + ": " + Math.max(...groot.s) + "-" + Math.min(...groot.s) + " tegen " + vl(groot) + ".");
  const nul = u.filter(q => !som(q)); if (nul.length === 1) een.push("Bij " + nul[0].t + " tegen " + nul[0].u + " hield iedereen de deur dicht: 0-0.");
  const nipt = u.filter(q => ver(q) === 1).length, gelijk = u.filter(q => !ver(q)).length, thuis = u.filter(q => q.s[0] > q.s[1]).length, uit = n - thuis - gelijk;
  if (n >= 3){
    if (uit > thuis && uit >= n / 2) twee.push(kies("u", ["Thuis spelen hielp deze ronde niet: " + keer(uit) + " won de club die op bezoek was.", "De bus terug was gezellig: " + keer(uit) + " ging de winst naar de bezoekers."]).replace(": een keer", ": één keer"));
    else if (thuis > uit && thuis >= n * 0.6) twee.push("Je eigen veld hielp deze ronde: " + keer(thuis) + " won de thuisclub.");
    if (nipt >= 2 && nipt >= n / 2) twee.push(hoofd(keer(nipt)) + " was het verschil maar één goal.");
    if (gelijk >= 2) twee.push("Bij " + tw(gelijk) + " wedstrijden kwam er geen winnaar.");
  }
  const stijg = (x.stijg || []).slice().sort((p, q) => (q.van - q.naar) - (p.van - p.naar))[0];
  if (stijg && stijg.van - stijg.naar >= 2 && x.al.indexOf(stijg.naam) < 0) twee.push("De grootste sprong op de ranglijst is voor " + stijg.naam + ": van plek " + stijg.van + " naar plek " + stijg.naar + ".");
  if (een.length) tekst.push(een.join(" ")); if (twee.length) tekst.push(twee.join(" "));
  oud.forEach(t => { if (/ bij de topscorers met /.test(t)) tekst.push(t); });
  if (!tekst.filter(Boolean).length) return oud;
  return tekst.filter(Boolean);
}

/* ---------- de vooruitblik op de topper ---------- */
export function vooruitTekst(oud, w, C){
  const i = w.info, A = w.A, B = w.B, r = C.rng(C.hash("vooruit:" + A.naam + B.naam + i.wanneer)), kies = kiezer(r, {}), tekst = [];
  const pa = i.plek[A.id], pb = i.plek[B.id], va = String(i.vorm[A.id] || "").slice(-5), vb = String(i.vorm[B.id] || "").slice(-5), wins = v => (v.match(/w/g) || []).length, zonder = v => v && v.length >= 3 && v.indexOf("v") < 0;
  const l = [];
  if (va && vb){
    const a = wins(va), b = wins(vb), beste = a >= b ? A : B, m = Math.max(a, b), k = Math.min(a, b), and = beste === A ? B : A, lang = beste === A ? va.length : vb.length;
    if (m - k >= 2 && m >= 3) l.push(beste.naam + " heeft de wind mee: " + tw(m) + " van de laatste " + tw(lang) + " wedstrijden werden gewonnen. " + kies("ond", [and.naam + " mag proberen dat feest te verstoren.", "Maar " + and.naam + " begint ook gewoon bij 0-0."]));
    else if (m === k && m >= 2) l.push("Aan de vorm kun je het niet zien: beide clubs wonnen " + tw(m) + " van hun laatste wedstrijden.");
    [[A, va], [B, vb]].forEach(q => { if (zonder(q[1]) && !(q[0] === beste && m - k >= 2)) l.push(q[0].naam + " verloor al " + (q[1].length >= 5 ? "zeker " : "") + tw(q[1].length) + " wedstrijden niet."); });
  }
  if (Math.abs(pa - pb) >= 5) l.push("Op de ranglijst zitten er " + tw(Math.abs(pa - pb) - 1) + " clubs tussen. " + kies("gat", ["Is dat verschil op het veld ook te zien?", "Maar in negentig minuten kan alles."]));
  if (l.length) tekst.push(l.slice(0, 3).join(" ")); else if (oud[0]) tekst.push(oud[0]);
  const sc = [A, B].map(c => i.scorers[c.naam]).filter(Boolean);
  if (sc.length === 2) tekst.push("Let op twee namen. " + sc[0].naam + " maakte dit seizoen " + (sc[0].g === 1 ? "1 goal" : sc[0].g + " goals") + " voor " + A.naam + ", " + sc[1].naam + " " + sc[1].g + " voor " + B.naam + ". " + kies("sc", ["Wie van de twee komt er een bij?", "Dekken dus, die twee!"]));
  else if (sc.length) tekst.push("Let op " + sc[0].naam + " van " + sc[0].club + ". Die maakte dit seizoen al " + (sc[0].g === 1 ? "1 goal" : sc[0].g + " goals") + ".");
  if (oud.length) tekst.push(oud[oud.length - 1]);
  return tekst;
}
