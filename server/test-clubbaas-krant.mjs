/* De krant van update 2.2: betere koppen (server/clubbaas-koppen.js). Draaien zonder server:

     node server/test-clubbaas-krant.mjs

   Speelt duizenden verzonnen uitslagen door de echte schrijf-functies en kijkt of elke kop past, of er niets lelijks over de
   verliezer staat, of de leesvraag altijd uit de tekst te halen is, en of oude artikelen blijven zoals ze zijn. */
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), P = await import("./clubbaas-koppen.js"), C = globalThis.CLUBBAAS;
let goed = 0; const fouten = {};
const klopt = (ok, wat, extra) => { if (ok) goed++; else (fouten[wat] = fouten[wat] || []).push(extra || ""); };
const LELIJK = /pak slaag|lesje|walst over|goede training|wacht al |nederlaag op rij|verloor \w+ keer op rij|zoekt de vorm|snel iets gebeuren|Hekkensluiter|vergiet|in de spiegel|Tijd voor een andere|\bundefined\b|\bNaN\b/;
const ENKEL = /^Een (goal|schot)|\b[Ee]en (schoten|goals|duels)\b|\b1 minuten|^Een ging|\. Een ging/;
const KLOK = ["Sportclub Heidebloem", "FC Valk", "De Zeeleeuwen", "Vv. St. Joris", "Bosrand 1", "SC Vuurtoren Noord", "Kometen", "Noorderlicht"];
const NAAM = ["Rachid Benali", "Sem Okafor", "Kofi Mensing", "Jan de Boer", "Jeremiah St. Juste", "Levi Oosterhof", "Dani Kroon", "Finn Hartog", "Noud Wessels", "Tygo Brands", "Milo Verhulst"];
const r = C.rng(20270125), kies = l => l[Math.floor(r() * l.length)];
const club = (n, i) => ({ id: "c" + i, naam: n, k1: "#204ECF", k2: "#FBF6F1", fans: r() < 0.5 ? 500 : 0, stadion: 1, bot: false, stadionNaam: r() < 0.3 ? "De Kuip" : "" });
const clubs = KLOK.map(club), elf = i => NAAM.map((n, j) => ({ id: "s" + i + j, naam: n.replace(/ /, " " + "ABCDEFGH"[i] + ". "), pos: j === 0 ? "KEE" : j < 5 ? "VER" : j < 8 ? "MID" : "AAN" }));
function wedstrijd(A, B, ia, ib){
  const e = [elf(ia), elf(ib)], n = Math.floor(r() * r() * 9), st = [0, 0], mom = [], min = Array.from({ length: n }, () => 1 + Math.floor(r() * 92)).sort((a, b) => a - b);
  min.forEach(m => { const k = r() < 0.5 ? 0 : 1, held = r() < 0.35 ? e[k][9] : kies(e[k].slice(1)), as = r() < 0.6 ? kies(e[k].filter(x => x !== held)) : null; st[k]++; mom.push({ s: "goal", k, m, naam: held.naam, asNaam: as ? as.naam : "", sh: "", stand: st.slice(), pad: [[60, 50], [90, 45], [100, 50]] }); });
  const op = [st[0] + Math.floor(r() * 9), st[1] + Math.floor(r() * 9)];
  if (r() < 0.2) mom.push({ s: "rood", k: 0, m: 60, naam: e[0][3].naam });
  return { sim: { score: st, momenten: mom, elf: e, bezit: [55, 45], opDoel: op, schoten: [op[0] + Math.floor(r() * 6), op[1] + Math.floor(r() * 6)], gespeeld: [{}, {}] }, A, B };
}
let lang = 0, tot = 0; const vormen = {};
/* (2.2) de leesvraag vraagt nooit naar iets wat naast het stuk al te zien is, en het antwoord is wel met lezen te vinden. "node ... lees" laat voorbeelden zien */
const soort22 = {}, proef22 = []; let tot22 = 0;
function leesvraag22(a, v, alles, zaad){
  a = Object.assign({ mvdw: M.manVanDeWedstrijd ? M.manVanDeWedstrijd(v.sim, v.A, v.B) : null }, a);
  const lv = M.leesVraagTekst(a, v.sim, v.A, v.B, zaad, clubs.length); klopt(!!lv, "2.2: geen leesvraag", alles); if (!lv) return; tot22++;
  const g = lv.o[lv.g], t = a.tekst.join(" "), wie = (lv.v.match(/(?:doelpunt van|maakte|kreeg) (.+?)(?: zijn doelpunt| rood)?\?/) || [])[1], f = a.film || {}, goals = v.sim.momenten.filter(x => x.s === "goal"), van = goals.filter(x => x.naam === wie), s = lv.v.replace(/ (schoot|van|staat|voor|maakte|kreeg) .*/, "");
  soort22[s] = (soort22[s] || 0) + 1; if (proef22.length < 40 && zaad % 11 === 0) proef22.push(a.kop + "\n  " + a.intro + "\n  " + a.tekst.join("\n  ") + "\n  > " + lv.v + "  " + lv.o.map((o, i) => (i === lv.g ? "*" : "") + o).join(" / "));
  klopt(new Set(lv.o).size === lv.o.length && lv.o.length >= 3 && lv.o.every(o => o && !/undefined|NaN/.test(o)), "2.2: rare antwoorden", lv.v + " " + lv.o.join(" / "));
  klopt(!/eerste doelpunt|toeschouwers|eindigde/.test(lv.v), "2.2: de vraag staat al onder de foto", lv.v);
  const los = lv.v.indexOf(" schoot ") > 0 ? (t.includes(v.A.naam + " schoot " + v.sim.opDoel[0] + " keer op doel, " + v.B.naam + " " + v.sim.opDoel[1] + " keer.") && [v.A, v.B].some((c, k) => lv.v === "Hoe vaak schoot " + c.naam + " op doel?" && String(v.sim.opDoel[k]) === g)) :
    /^Op welke plek/.test(lv.v) ? t.includes("naar plek " + g + ".") : /^De hoeveelste/.test(lv.v) ? t.includes(g + " zege op rij") : /^Wat betekent/.test(lv.v) ? t.includes(g + ".") : /rood\?$/.test(lv.v) ? t.includes("kreeg in minuut " + g + " rood") :
    /^Wie gaf/.test(lv.v) ? van.length === 1 && van[0].asNaam === g && t.includes(g) && !(f.s === "goal" && f.m === van[0].m && f.naam === wie) && !(a.mvdw && a.mvdw.naam === g) && a.kop.indexOf(g) < 0 :
    /^Hoe maakte/.test(lv.v) ? van.length === 1 && ({ hoek: "na een hoekschop", pen: "uit een strafschop", vrij: "uit een vrije trap" })[van[0].sh] === g && !(f.s === "goal" && f.m === van[0].m && f.naam === wie) : false;
  klopt(los, "2.2: het antwoord klopt niet met de tekst", lv.v + " " + g + " | " + alles);
  /* de hulp na een fout antwoord wijst de alinea aan waar het bewijs staat */
  const al = [a.intro].concat(a.tekst)[M.hintAlinea(Object.assign({}, a, { lv }))] || ""; klopt(lv.h >= 0 && bewijs(lv, al), "2.2: de gele alinea is de verkeerde", lv.v + " " + g + " | " + al);
  if (/^Op welke plek/.test(lv.v)){ const hoog = Math.max(...lv.o); if (+g === clubs.length) laatste22++; klopt(hoog <= clubs.length && lv.o.every(o => +o >= 1) && lv.o.length === 4, "2.2: een plek die niet bestaat", lv.v + " " + lv.o.join(" / "));
    const vier = M.leesVraagTekst(a, v.sim, v.A, v.B, zaad), mx = Math.max(...[...t.matchAll(/naar plek (\d+)/g)].map(q => +q[1])); if (/^Op welke plek/.test(vier.v)) klopt(vier.o.every(o => +o <= mx), "2.2: zonder aantal clubs een te hoge plek", vier.o.join(" / ")); }
}
let laatste22 = 0, oudMis = 0, oudTot = 0;
function bewijs(lv, al){ const g = lv.o[lv.g], wie = (lv.v.match(/(?:doelpunt van|maakte|kreeg) (.+?)(?: zijn doelpunt| rood)?\?/) || [])[1];
  return / op doel\?$/.test(lv.v) ? al.includes(" keer op doel") : /^Op welke plek staat /.test(lv.v) ? al.includes("naar plek " + g + ".") && al.includes(lv.v.slice(20, -20)) : /^De hoeveelste/.test(lv.v) ? al.includes(g + " zege op rij") : /^Wat betekent/.test(lv.v) ? al.includes(g + ".") :
    /rood\?$/.test(lv.v) ? al.includes(wie) && al.includes("minuut " + g + " rood") : /^Wie gaf/.test(lv.v) ? al.includes(wie) && (al.includes("pass van " + g) || al.includes("assist van " + g)) : /^Hoe maakte/.test(lv.v) ? al.includes(wie) : al.toLowerCase().includes(g.toLowerCase()); }
for (let ronde = 1; ronde <= 400; ronde++){
  const vorm = {}, plek = {}, na = {}, punten = {}; clubs.slice().sort(() => r() - 0.5).forEach((c, i) => { plek[c.id] = i + 1; na[c.id] = Math.max(1, Math.min(8, i + 1 + Math.floor(r() * 5) - 2)); vorm[c.id] = Array.from({ length: 5 }, () => kies(["w", "g", "v"])).join(""); if (r() < 0.2) vorm[c.id] = "vvvvv"; if (r() < 0.1) vorm[c.id] = "wwwww"; punten[c.id] = 30 - i * 2; });
  const info = { plek, plekNa: na, vorm }, ver = [0, 2, 4, 6].map(i => wedstrijd(clubs[i], clubs[i + 1], i, i + 1)), art = [];
  ver.forEach((v, i) => { const a = M.schrijfVerslag(v.A, v.B, v.sim, info, ronde * 10 + i); if (r() < 0.1 && v.sim.score[0] !== v.sim.score[1]) a.stunt = true; art.push(Object.assign(a, { wed: { dag: "d", div: 1, m: i } })); });
  const uitslagen = ver.map(v => ({ t: v.A.naam, u: v.B.naam, s: v.sim.score })), stand = clubs.map(c => ({ naam: c.naam, p: punten[c.id] })).sort((a, b) => b.p - a.p); if (r() < 0.2) stand[0].nieuw = true;
  art.push(M.schrijfOverzicht(1, ronde, uitslagen, stand, null, ronde));
  const gf = M.schrijfGrafiek(ver, clubs.map((c, i) => ({ id: c.id, naam: c.naam, k1: c.k1, dv: 20 + i, dt: 9 + (i * 5) % 8, g: 7 })), plek, na, ronde, ronde); if (gf) art.push(P.weet(gf, { verslagen: ver, ronde }));
  const vf = M.schrijfVorm(clubs.map(c => ({ naam: c.naam, vorm: vorm[c.id] })), ronde); if (vf) art.push(vf);
  art.push(M.schrijfTalent([{ naam: "Tygo Brands", club: "FC Valk", tegen: "Kometen", kw: 60, g: Math.floor(r() * 3), a: 1 }], ronde));
  art.push(M.schrijfVoorbeschouwing(clubs[0], clubs[1], { plek, punten, vorm, scorers: r() < 0.5 ? { [clubs[0].naam]: { naam: "Sem Okafor", club: clubs[0].naam, g: 6 }, [clubs[1].naam]: { naam: "Dani Kroon", club: clubs[1].naam, g: 5 } } : {}, wanneer: "dinsdag 9 maart om 12.00", om: 1, derby: r() < 0.1 }, ronde));
  const col = M.schrijfColumn(1, clubs.map(c => ({ naam: c.naam, p: punten[c.id], dv: 10, dt: 12, g: 5, vorm: vorm[c.id] })), ronde); if (col) art.push(col);
  const oudeKop = JSON.stringify(art.map(a => a.kop)), uit = P.beter(art, { C, ronde, recent: [], gem: 12, stijg: clubs.map(c => ({ naam: c.naam, van: plek[c.id], naar: na[c.id] })), topper: [] });
  klopt(oudeKop !== JSON.stringify(uit.map(a => a.kop)), "de koppen veranderen niet");
  uit.forEach(a => {
    tot++; if (a.kop.length > P.MAXKOP && a.kv) lang++; if (a.kv) vormen[a.kv] = 1;
    const alles = [a.kop, a.intro].concat(a.tekst || []).join(" | ");
    klopt(!LELIJK.test(alles), "lelijke zin", a.soort + ": " + (alles.match(LELIJK) || [""])[0] + " in " + alles.slice(0, 160));
    klopt(!ENKEL.test(a.kop) && !ENKEL.test(a.intro), "enkelvoud", a.kop + " | " + a.intro);
    klopt(!/Het seizoen is nog lang\./.test(alles), "losse slotzin", alles.slice(0, 160)); klopt(!/bij de stand/i.test(alles), "voorspellen staat niet meer bij de stand", alles.slice(-160));
    klopt(a.kop && a.intro && a.intro.trim(), "lege kop of inleiding", a.soort);
    klopt(!/  | \.|\.\.(?!\.)/.test(a.intro), "rare spaties", a.intro);
    if (a.soort === "grafiek") klopt((a.kop + a.intro).indexOf(a.lv.o[a.lv.g]) < 0, "de kop verklapt de grafiekvraag", a.kop);
    if (a.soort === "verslag"){
      klopt(!/toeschouwers|balbezit/i.test(alles), "toeschouwers of balbezit in de tekst", alles.slice(0, 200)); klopt(a.cij && a.cij.sch && a.cij.bez, "geen cijfers bij het verslag");
      const wd = ver[a.wed.m], sc = wd.sim.score, wn = sc[0] > sc[1] ? 0 : 1;
      if (sc[0] + sc[1] === 0) klopt(!(/reddingen, geen goals|keepers stelen de show/.test(a.kop) && /rustige middag/.test(alles)), "0-0: kop en tekst spreken elkaar tegen", alles.slice(0, 200));
      if (/wint alsnog/.test(a.kop)){ const m = +a.kop.match(/^Minuut (\d+)/)[1]; klopt(wd.sim.momenten.some(g => g.s === "goal" && g.m === m && g.k === wn && g.stand[wn] - 1 === g.stand[1 - wn]), "wint alsnog, maar het stond niet gelijk", a.kop); }
      const v = ver[a.wed.m], lv = M.leesVraag(a, v.sim, v.A, v.B, ronde * 7 + a.wed.m);
      klopt(!!lv, "geen leesvraag");
      if (lv) klopt([a.intro].concat(a.tekst).join(" ").indexOf(lv.o[lv.g]) >= 0, "leesvraag niet uit de tekst te halen", lv.v + " " + lv.o[lv.g] + " | " + alles);
      /* ook de vragen van voor 2.2: die weten hun alinea niet, daar zoekt de server op hele getallen en de woorden uit de vraag */
      if (lv && / op doel\?$|rood\?$|toeschouwers/.test(lv.v)){ oudTot++; if (!bewijs(lv, [a.intro].concat(a.tekst)[M.hintAlinea(Object.assign({}, a, { lv }))] || "")) oudMis++; }
      leesvraag22(a, v, alles, ronde * 7 + a.wed.m);
    }
  });
}
klopt(lang < tot * 0.02, "te veel lange koppen", lang + " van " + tot);
/* zachte zinnen: het goede antwoord en namen met een punt blijven staan */
klopt(P.zachtTekst("Vv. St. Joris wacht al vijf wedstrijden op een zege. FC Valk wint.", ["Vv. St. Joris"]) === "FC Valk wint.", "clubnaam met een punt");
klopt(P.zacht({ soort: "x", kop: "A geeft B een lesje", intro: "i", tekst: ["Onderaan staat FC Valk met 4 punten."], lv: { v: "?", o: ["FC Valk"], g: 0 } }).tekst.length === 1, "het antwoord blijft staan");
/* een column noemt clubs zonder ze te bewaren: ook met een punt in de naam verdwijnt de zin over de verliezer */
["Vv. St. Joris", "F.C. Valk", "S.V. Oost"].forEach(naam => { for (let z = 0; z < 60; z++){
  const rijen = [["Heide", 20, "wwgww", 22, 8], ["Kometen", 18, "wgwwg", 15, 9], ["Bosrand", 9, "gvwvg", 9, 14], [naam, 2, "gvvvv", 5, 25]].map(q => ({ naam: q[0], p: q[1], vorm: q[2], dv: q[3], dt: q[4], g: 8 }));
  const a = M.schrijfColumn(3, rijen, z), t = [a.kop, a.intro].concat(a.tekst).join(" "); klopt(/gaat het mis|vergiet/.test(t), "de column test niets", t);
  const b = P.beter([a], { C, ronde: 5, recent: [], gem: 9, stijg: [], topper: [], namen: rijen.map(q => q.naam) })[0], u = [b.kop, b.intro].concat(b.tekst).join(" ");
  klopt(!/gaat het mis|vergiet|andere aanpak|spiegel|verdediger neer/.test(u), "column: zin over de verliezer blijft staan", naam + ": " + u.slice(0, 200)); } });
/* bekerverslagen: geen punten in een knock-outduel, de hele naam van wie doorgaat, geen toeschouwers of balbezit */
{ const nm = ["halve finale", "kwartfinale", ""]; let door = 0;
  for (let z = 0; z < 1500; z++){
    const i = Math.floor(r() * 7), v = wedstrijd(clubs[i], clubs[i + 1], i, i + 1), s = v.sim.score, volg = nm[z % 3], W = s[0] > s[1] ? v.A : v.B;
    if (s[0] === s[1]) v.sim.pens = { stand: [4, 3], reeks: [{ k: 0, naam: "A", raak: true }, { k: 1, naam: "B", raak: false }] };
    const comp = {}; [v.A, v.B].forEach((c, k) => { comp[c.id] = { plek: kies([1, 4, 9, 14]), n: 14, p: 12, g: 8, vorm: kies(["vvvv", "wwww", "wgv"]), div: k + 1 }; });
    const a = M.schrijfBekerVerslag(v.A, v.B, v.sim, { div: { [v.A.id]: 1, [v.B.id]: 1 + z % 2 }, comp: z % 4 ? comp : {}, beker: "Klassenbeker", rondeNaam: volg ? "ronde" : "finale", ko: true, volgendeNaam: volg }, z);
    P.beker(a, { sim: v.sim, A: v.A, B: v.B }, { ed: z % 7, koppen: [], nu: [], recent: [] }, C); const t = a.kop + " | " + a.intro;
    klopt(!/\bpunt(en)?\b/.test(t), "beker: punten in een knock-outduel", t); klopt(!/toeschouwers|balbezit|de bal het meest/.test(t), "beker: cijfers in de inleiding", t); klopt(!ENKEL.test(a.kop) && !ENKEL.test(a.intro), "beker: enkelvoud", t);
    klopt(!LELIJK.test(t + a.tekst.join(" ")), "beker: lelijke zin", t); klopt(!/zit de beker erop/.test(t), "beker: zit de beker erop", t);
    if (volg && !v.sim.pens){ door++; klopt(a.intro.indexOf(W.naam + " gaat door naar de " + volg + ".") >= 0 && a.intro.split("gaat door naar").length === 2, "beker: wie gaat er door", t); }
    if (/reddingen, geen goals|keepers stelen/.test(a.kop)) klopt(!/rustige middag/.test(a.tekst.join(" ")), "beker: 0-0 spreekt zich tegen", t);
  }
  klopt(door > 300, "te weinig bekerzeges in de proef", door); }
/* (v823) het verhaal van de wedstrijd: elke goal op volgorde en met de goede stand, geen kans die er niet was, en nooit een
   verzonnen uitspraak van een speler. "node ... verhaal" laat voorbeelden zien */
{ const begin = {}; let n = 0;
  for (let z = 0; z < 2500; z++){
    const i = Math.floor(r() * 7), v = wedstrijd(clubs[i], clubs[i + 1], i, i + 1), A = v.A, B = v.B, goals = v.sim.momenten.filter(x => x.s === "goal"), stand = m => goals.filter(g => g.m < m).reduce((a, g) => g.stand, [0, 0]);
    goals.forEach(g => { g.sh = kies(["", "", "", "hoek", "vrij", "pen"]); if (g.sh === "pen" || g.sh === "vrij") g.asNaam = ""; if (r() < 0.1) g.reb = 1; });
    for (let q = 0; q < 4; q++){ const k = q % 2, m = 1 + Math.floor(r() * 89), x = { s: kies(["redding", "naast"]), k, m, naam: kies(v.sim.elf[k].slice(1)).naam, sh: kies(["", "hoek", "pen"]), groot: r() < 0.5 ? 1 : 0, stand: stand(m) }; if (x.s === "naast" && r() < 0.3) x.extra = kies(["paal", "lat"]); if (x.s === "redding" && r() < 0.2) x.dubbel = 1; v.sim.momenten.push(x); }
    if (r() < 0.6) v.sim.momenten.push({ s: "tactiek", slot: 1, k: Math.floor(r() * 2), m: 80, tekst: "" });
    v.sim.momenten.sort((a, b) => a.m - b.m);
    const a = P.beter([M.schrijfVerslag(A, B, v.sim, {}, z)], { C, ronde: z, recent: [], stijg: [], topper: [], namen: KLOK })[0], t = a.tekst.join(" "), wat = JSON.stringify(goals.map(g => [g.m, g.naam, g.stand])) + " " + t; n++;
    let plek = 0; goals.slice(0, 8).forEach(g => { const s = g.stand.join("-"), re = new RegExp("(: |\\()" + s + "[.)]"), q = t.slice(plek).search(re); klopt(q >= 0 && t.slice(plek, plek + q).indexOf(g.naam) >= 0, "verhaal: een goal ontbreekt of staat verkeerd", s + " " + wat); plek += Math.max(0, q) + 1; if (g.asNaam) klopt(t.indexOf("pass van " + g.asNaam) >= 0, "verhaal: de pass ontbreekt", wat); });
    klopt(!/undefined|NaN|null|#|  | ,|\.\.|: \d+-\d+ na/.test(t), "verhaal: rare tekens", t);
    const q = t.match(/“[^”]*”,? zegt ([^.]*)/); klopt(!q || !NAAM.some(x => q[1].indexOf(x.split(" ").pop()) >= 0), "verhaal: een speler doet een uitspraak", q && q[0]);
    [...t.matchAll(/raakt ([^.]+?) de (paal|lat)\./g)].forEach(x => klopt(v.sim.momenten.some(y => y.naam === x[1] && y.extra === x[2]), "verhaal: een paal die er niet was", x[0]));
    [...t.matchAll(/kans(?: van [^.]+?)? op de (gelijkmaker|voorsprong)/g)].forEach(x => { const m = +(t.slice(0, x.index).match(/minuut (\d+)[^]*?$/g) || ["0"]).pop().match(/(\d+)(?!.*minuut \d)/)[1], st = stand(m); if (m) klopt(x[1] === "voorsprong" ? st[0] === st[1] : Math.abs(st[0] - st[1]) === 1, "verhaal: gelijkmaker of voorsprong klopt niet", m + " " + st + " " + wat); });
    klopt(a.tekst.every(x => x.trim()), "verhaal: lege alinea", t); klopt(t.length < 1900, "verhaal: te lang", t.length + " " + t.slice(0, 200));
    const b = (a.tekst[0] || "").replace(/minuut \d+|\d+/g, "#").split(" ").slice(0, 3).join(" "); begin[b] = (begin[b] || 0) + 1;
    if (process.argv[2] === "verhaal" && z < 12) console.log("\n## " + a.kop + "\n" + a.intro + "\n\n" + a.tekst.join("\n\n"));
  }
  klopt(Object.keys(begin).length >= 12, "verhaal: te weinig verschillende openingen", JSON.stringify(begin)); }
/* zes zeges in de vorm: het kunnen er meer zijn, dus geen getal voor de volgende */
for (let e = 0; e < 4; e++){ const mk = vm => { const i = { plek: { c0: 3, c1: 8 }, punten: { c0: 30, c1: 12 }, vorm: { c0: vm, c1: "vgv" }, scorers: {}, wanneer: "dinsdag 9 maart om 12.00", om: 1 }; return P.beter([M.schrijfVoorbeschouwing(clubs[0], clubs[1], i, e)], { C, ronde: e, recent: [], stijg: [], topper: [] })[0]; };
  const a = mk("wwwwww"), b = mk("vvwwww"); klopt(!/zege nummer/.test(a.kop) && /won de laatste zes wedstrijden/.test(a.intro), "zes zeges op rij", a.kop + " | " + a.intro); klopt(/won vier keer op rij/.test(b.intro), "vier zeges op rij", b.intro); klopt(/bij Wedstrijden/.test(b.tekst.join(" ")), "voorspel bij Wedstrijden", b.tekst.join(" ")); }
/* zolang niemand beter() aanroept, is een artikel precies wat het was */
{ const v = wedstrijd(clubs[0], clubs[1], 0, 1), a = M.schrijfVerslag(v.A, v.B, v.sim, {}, 5); klopt(!("kv" in a) && !("cij" in a) && Object.keys(a).join() === ["soort", "kop", "intro", "tekst", "clubs", "score"].concat(["film", "foto"].filter(k => k in a)).join(), "het artikel zelf veranderde", Object.keys(a).join()); }
{ /* een hoekschop die niet in het filmpje zit, en een rode kaart voor iemand met een punt in zijn naam */
  const v = wedstrijd(clubs[0], clubs[1], 0, 1), g = (m, naam, sh, st) => ({ s: "goal", m, k: 0, naam, sh, stand: st, asNaam: "" }), sim = Object.assign({}, v.sim, { score: [2, 0], momenten: [g(12, "Bas Kok", "hoek", [1, 0]), g(50, "Tim Bos", "", [2, 0]), { s: "rood", m: 71, k: 1, naam: "Jan E. de Boer" }] }), a = { kop: "Tim Bos schiet raak", intro: "i", tekst: ["In minuut 12 opent Bas Kok de score na een hoekschop (1-0). Jan E. de Boer (" + v.B.naam + ") kreeg in minuut 71 rood."], film: { s: "goal", m: 50, naam: "Tim Bos" } }, zag = {};
  for (let z = 0; z < 60; z++){ const q = M.leesVraagTekst(a, sim, v.A, v.B, z); zag[q.v] = q.o[q.g]; } klopt(JSON.stringify(Object.entries(zag).sort()) === JSON.stringify([["Hoe maakte Bas Kok zijn doelpunt?", "na een hoekschop"], ["In welke minuut kreeg Jan E. de Boer rood?", "71"]]), "2.2: hoekschop en rood", JSON.stringify(zag)); }
klopt(laatste22 > 5, "2.2: geen vraag met de onderste plek in de proef", laatste22); klopt(oudTot > 100 && oudMis === 0, "de hulp bij een oude leesvraag wijst verkeerd", oudMis + " van " + oudTot);
{ const a = { intro: "SC Noord won met 3-2 van FC Valk.", tekst: ["In minuut 21 scoort Bas (1-0).", "SC Noord schoot 2 keer op doel, FC Valk 1 keer."], lv: { v: "Hoe vaak schoot SC Noord op doel?", o: ["1", "2"], g: 1 } }; klopt(M.hintAlinea(a) === 2, "een los getal in een uitslag telt als bewijs"); a.lv = { v: "?", o: ["Pieter", "x"], g: 0 }; klopt(M.hintAlinea(a) === -1, "een alinea zonder bewijs"); }
klopt(Object.keys(soort22).length >= 6, "2.2: te weinig soorten leesvragen", JSON.stringify(soort22)); klopt(Object.values(soort22).every(n => n < tot22 * 0.6), "2.2: bijna steeds dezelfde leesvraag", JSON.stringify(soort22));
if (process.argv[2] === "lees") console.log(JSON.stringify(soort22), "\n" + proef22.join("\n\n"));
console.log(goed + " goed, " + Object.keys(vormen).length + " vormen gebruikt, " + lang + " van " + tot + " koppen langer dan " + P.MAXKOP + " tekens");
Object.keys(fouten).forEach(k => console.log("FOUT " + k + " (" + fouten[k].length + "): " + fouten[k].slice(0, 3).join("\n     ")));
process.exit(Object.keys(fouten).length ? 1 : 0);
