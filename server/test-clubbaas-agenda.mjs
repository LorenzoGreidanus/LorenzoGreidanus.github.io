/* Test voor de agenda van update 2.2 (leermiddelen/clubbaas-agenda.js en server/clubbaas-agenda.js), zonder server en zonder browser.
   Draaien: node server/test-clubbaas-agenda.mjs */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import { leesAgenda, mijnBod } from "./clubbaas-agenda.js";
const C = createRequire(import.meta.url)("../leermiddelen/clubbaas-data.js");
let mis = 0, n = 0;
const klopt = (naam, echt, moet) => { n++; const a = JSON.stringify(echt), b = JSON.stringify(moet); if (a !== b){ mis++; console.log("FOUT  " + naam + "\n      is   " + a + "\n      moet " + b); } else console.log("ok    " + naam); };

/* ---------- de server ---------- */
const kast = new Map(), wed = (m, t, u, a, b) => ({ m, t, u, s: [a, b] });
["a", "b", "c"].forEach(x => kast.set("snap:" + x, { naam: x.toUpperCase(), k1: "#204ECF", k2: "#FBF6F1", logo: "ster", vorm: "schild", elf: [1, 2, 3], geheim: 1 }));
kast.set("uit:2027-02-16:3", { ronde: 1, wedstrijden: [wed(0, "A", "B", 2, 1)] }); kast.set("uit:2027-02-18:3", { ronde: 2, wedstrijden: [wed(0, "C", "A", 3, 0)] });
kast.set("bres:2026-12-04", { a: { rondeNaam: "eerste ronde", walk: true, door: true } }); kast.set("bres:2026-12-19-k", { a: { kerst: true, rondeNaam: "poule A, ronde 1", m: 4, thuis: true, tegen: "B", voor: 1, tegenGoals: 1, tk: { k1: "#F26749", k2: "#14224C", logo: "zon", vorm: "rond" } } }); kast.set("bres:2026-12-22-k", { b: {} });
let vraag = 0;
const opslag = { async get(k){ vraag++; if (!Array.isArray(k)) return kast.get(k); const u = new Map(); k.forEach(x => { if (kast.has(x)) u.set(x, kast.get(x)); }); return u; } };
const einden = [{ seizoen: 1, per: { a: { div: 3 }, b: { div: 3 }, c: { div: 3 } }, dagen: ["2027-02-16", "2027-02-18"] }], bekerDagen = ["2026-12-04", "2026-12-19-k", "2026-12-22-k"];
const x = await leesAgenda(opslag, { seizoen: 2, ronde: 1, einden, bekerDagen }, "a", C.SEIZOENEN);
klopt("eerder seizoen, met je eigen goals voorop", x.comp, [[1, 1, "2027-02-16", 3, 0, 1, 2, 1, 0], [1, 2, "2027-02-18", 3, 0, 0, 0, 3, 1]]);
klopt("bekers, met de vrije ronde", x.beker, [["b", "eerste ronde", "2026-12-04", 0, 0, 0, 0, -1, 1], ["k", "poule A, ronde 1", "2026-12-19-k", 4, 1, 1, 1, 0, -1]]);
klopt("clubs zonder geheimen", Object.keys(x.clubs[0]).sort().join(), "emb,k1,k2,letters,logo,naam,vorm");
klopt("in de zomer hoort het laatste seizoen erbij", (await leesAgenda(opslag, { seizoen: 4, ronde: 0, einden: [Object.assign({}, einden[0], { seizoen: 3 })], bekerDagen }, "a", C.SEIZOENEN)).comp.length, 2);
klopt("een ander schooljaar niet", (await leesAgenda(opslag, { seizoen: 4, ronde: 3, einden: [Object.assign({}, einden[0], { seizoen: 3 })], bekerDagen }, "a", C.SEIZOENEN)).comp.length, 0);
klopt("een seizoen buiten de kalender geeft niets", (await leesAgenda(opslag, { seizoen: 99, einden, bekerDagen }, "a", C.SEIZOENEN)).comp, []);
klopt("alleen je eigen biedingen", mijnBod([{ naam: "P", eind: 9, door: "a", biedingen: [{ i: "a" }] }, { naam: "Q", eind: 9, door: "b", biedingen: [{ i: "a" }, { i: "b" }] }, { naam: "R", eind: 9, door: "b" }, { naam: "S", eind: 4, door: "a" }, { naam: "T", eind: 9, door: "a", klaar: true }], "a", 5), [["P", 9, 1], ["Q", 9, 0]]);

/* ---------- de pagina ---------- */
let bewaard = null;   /* wat er in localStorage staat onder cb-agenda */
const nl = s => C.lokaal ? C.lokaal(s) : (t => t - C.verschil(t))(Date.parse(s + ":00Z"));
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const kit = { k1: "#204ECF", k2: "#FBF6F1", logo: "ster", vorm: "schild" }, KWAAD = '<img src=x onerror="alert(1)">';
function pagina(nu, club, liga, klein){
  const t = nl(nu), win = { matchMedia: () => ({ matches: !!klein }) };
  win.CBKERN = { C, R: C.REGELS, esc, club: Object.assign({ naam: "Ik", spelers: [], jobs: [], nieuws: [] }, club), liga, nu: () => t, rustig: () => true, oefenKaart: () => "<form></form>", wedSleutel: q => q.dag + "|" + q.div + "|" + q.m };
  vm.runInNewContext(readFileSync(new URL("../leermiddelen/clubbaas-agenda.js", import.meta.url), "utf8"), { window: win, matchMedia: win.matchMedia, document: { getElementById: () => null, addEventListener(){} }, localStorage: { getItem: () => bewaard, setItem(){} }, setTimeout, console });
  return win.CLUBBAASAGENDA;
}
const later = (r, naam, dag, o) => ({ soort: "comp", dag, t: nl(dag + "T12:00"), komt: true, r: Object.assign({ ronde: r, naam, thuis: true, t: nl(dag + "T12:00") }, kit, o) });
const gespeeld = (r, naam, dag, a, b, dicht) => ({ soort: "comp", dag, t: nl(dag + "T12:00"), dicht, r: Object.assign({ ronde: r, naam, thuis: false, uitslag: { voor: a, tegen: b, dag, div: 2, m: 1 } }, kit) });
const maak = (l, A, o) => Object.assign({ M: { l, bij: true, los: [], per: {} }, A: { lijst: A, zonder: [] }, dicht: {}, oefen: [], kaal: () => "<svg></svg>" }, o);
const op = (X, dag) => (X.per[dag] || []).map(q => q.k + ":" + q.n), sp = (X, k) => X.SP.filter(s => s.k === k).map(s => s.van + " " + s.tot + " " + s.n);
{
  const l = { seizoen: 1, ronde: 12, rondes: 31, div: 2, krimp: { omlaag: 2 }, open: true, venster: { open: true, dicht: nl("2027-01-19T16:00") }, veilAgenda: { pupil: { vanaf: "2027-01-04", divMax: 3 } }, programma: [{ ronde: 13, t: nl("2027-01-13T12:00"), naam: "B" }, { ronde: 14, t: nl("2027-01-27T12:00"), vrij: true, rust: true }, { ronde: 31, t: nl("2027-02-18T12:00"), naam: "Z" }] };
  const o = maak(l, [gespeeld(11, "Oud FC", "2027-01-09", 5, 4), gespeeld(12, KWAAD, "2027-01-12", 7, 6, true), later(13, "B", "2027-01-13"), later(31, "Z", "2027-02-18")], { M: { l, bij: false, los: [], per: {} } });
  const club = { rivaal: { naam: "B" }, gesprek: { open: { id: "g-2027-01-kerstbeker" }, lijst: [] }, jobs: [{ wat: "stadion", eind: nl("2027-01-14T10:15") }, { wat: "tr.x", eind: nl("2027-01-14T10:15") }], spelers: [{ naam: KWAAD, blessure: nl("2027-01-15T08:00") }, { naam: "Noor", academie: nl("2027-01-18T09:00") }] };
  const P = pagina("2027-01-13T08:40", club, l), X = P.maak(o), h = P.html(o), hk = pagina("2027-01-13T08:40", club, l, true).html(o);
  klopt("de transferweek, met de inhaaldag ervoor", sp(X, "m").filter(s => s.startsWith("2027-01")), ["2027-01-12 2027-01-12 Voor inhalers", "2027-01-13 2027-01-19 Transferweek"]);
  klopt("de Pupil, niet in een vakantie", [sp(X, "p")[0], sp(X, "p").some(s => /^2027-02-22|^2027-04-26|^2027-05-03/.test(s))], ["2027-01-11 2027-01-15 Pupil van de week", false]);
  klopt("het gesprek, tot en met de laatste hele dag", sp(X, "g")[0], "2027-01-04 2027-01-24 Beoordelingsgesprek");
  klopt("bouw, blessure en academie", [op(X, "2027-01-14"), op(X, "2027-01-15"), op(X, "2027-01-18")], [["bo:Stadion klaar"], ["bl:" + KWAAD + " is weer fit"], ["ac:Noor is terug"]]);
  klopt("alleen een grotere divisie speelt", op(X, "2027-01-27"), ["o:Vriendschappelijk"]);
  klopt("seizoen 1 eindigt met de laatste speelronde", op(X, "2027-02-18").filter(q => /^s:/.test(q)), ["s:Seizoen 1 klaar"]);
  klopt("begin van seizoen 2", op(X, "2027-03-01").sort(), ["h:Opening", "j:Jeugddag", "s:Seizoen 2 begint", "u:Update 2.3"]);
  klopt("de beker van seizoen 2", op(X, "2027-03-05"), ["b:Beker begint"]);
  klopt("geen play-offs als de divisies krimpen", X.EV.filter(q => q.k === "po").length, 0);
  for (const [naam, t] of [["laptop", h], ["telefoon", hk]]){
    klopt("geen spoiler, " + naam, /7-6|6-7/.test(t), false);
    klopt("namen ontsnapt, " + naam, t.includes("<img"), false);
    klopt("eerst je wedstrijd kijken, " + naam, /cb-koraal[^>]*data-kijk="2027-01-12\|2\|1"/.test(t), true);
    klopt("elke knop met een kleurklasse, " + naam, (t.match(/class="cb-knop[^"]*"/g) || []).every(k => /cb-(koraal|rand|oker|blauw)/.test(k)), true);
    klopt("geen gedachtestreepjes, " + naam, /[\u2013\u2014]/.test(t), false);
  }
  klopt("de uitslag van een bekeken wedstrijd staat er in de strook wel", (h.match(/ka-mini[^\n]*?ka-w"/) || []).length > 0, true);
  klopt("vijf weken in beeld, niet het hele jaar", (h.match(/data-karij/g) || []).length, 4);
}
{ /* met de hand dicht, en een uitstaande play-off terwijl je laatste wedstrijd nog dicht is */
  const l = { seizoen: 2, ronde: 26, rondes: 26, div: 2, open: false, venster: { handDicht: true, opent: 0 }, playoff: { seizoen: 2, t: nl("2027-04-22T12:00"), weds: [] }, programma: [{ ronde: 26, naam: "B", uitslag: { voor: 1, tegen: 0, dag: "2027-04-20", div: 2, m: 1 } }] };
  const po = { soort: "beker", beker: true, dag: "2027-04-22", t: nl("2027-04-22T12:00"), komt: true, r: { soort: "Play-offs", ronde: "play-off", t: nl("2027-04-22T12:00"), tegen: Object.assign({ naam: "P" }, kit), thuis: true } };
  const dicht = pagina("2027-04-21T09:30", {}, l).maak(maak(l, [po], { M: { l, bij: false, los: [], per: {} } })), open = pagina("2027-04-21T09:30", {}, l).maak(maak(l, [po]));
  klopt("play-offs pas als je bij bent", [op(dicht, "2027-04-22"), op(open, "2027-04-22")], [["s:Seizoen 2 klaar"], ["po:P", "s:Seizoen 2 klaar"]]);
  const l3 = { seizoen: 1, ronde: 12, rondes: 31, open: false, venster: { handDicht: true, opent: 0 }, programma: [] }, X = pagina("2027-01-14T09:00", {}, l3).maak(maak(l3, []));
  klopt("de docent deed de markt dicht", X.SP.filter(s => s.dichtM).map(s => [s.n, s.doe]), [["Transfermarkt dicht", ""]]);
  const l4 = { seizoen: 1, ronde: 15, rondes: 31, open: true, venster: { open: true, dicht: 0 }, programma: [] };
  klopt("de docent deed de markt open", sp(pagina("2027-01-28T09:00", {}, l4).maak(maak(l4, [])), "m").pop(), "2027-01-28 2027-01-28 Transfermarkt open");
}
{ /* vakantie, zomer en een club die net begint */
  const l = { seizoen: 2, ronde: 0, rondes: 26, open: false, venster: {}, programma: [{ ronde: 1, t: nl("2027-03-02T12:00"), naam: "B" }] }, h = pagina("2027-02-24T11:00", {}, l).html(maak(l, [later(1, "B", "2027-03-02")]));
  klopt("voorjaarsvakantie", [/fijne vakantie/.test(h), /Na de vakantie/.test(h), /Vandaag hoef je niets te doen/.test(h)], [true, true, true]);
  const z = { seizoen: 4, ronde: 0, rondes: 26, open: false, venster: {}, programma: [] }, X = pagina("2027-07-20T11:00", {}, z).maak(maak(z, []));
  klopt("zomer: vier weken terug en door tot de volgende zomer", [X.W0, X.NW > 50 && X.NW < 58], ["2027-06-21", true]);
  const nw = { seizoen: 1, ronde: 21, rondes: 31, programma: [{ ronde: 21, niet: true }, { ronde: 22, t: nl("2027-02-02T12:00"), naam: "B" }] }, hn = pagina("2027-02-01T15:10", { gemaakt: nl("2027-02-01T15:00") }, nw).html(maak(nw, [later(22, "B", "2027-02-02")]));
  klopt("eerste dag van een club", [/Morgen speel je je eerste wedstrijd/.test(hn), /Ronde 21 speelde je club nog niet mee/.test(hn), /Beantwoord vragen/.test(hn)], [true, true, true]);
  const gek = { seizoen: 40 }, hg = pagina("2027-01-13T08:40", {}, gek).html(maak(gek, []));
  klopt("een seizoen buiten de kalender en een lege stand geven geen fout", /ka-strook/.test(hg), true);
}
{ /* de Lentebeker uit het geheugen van de server: na een wedstrijd die je nog niet zag, staan de knock-outrondes er niet */
  const l = { seizoen: 2, ronde: 0, programma: [] }, rij = (r, dag) => ["le", r, dag, 1, 1, 2, 1, 0, 1], b = [rij("poule B, ronde 2", "2027-02-21-l1200"), rij("poule B, ronde 3", "2027-02-22-l1200"), rij("achtste finale", "2027-02-24-l1200"), rij("kwartfinale", "2027-02-26-l1200")];
  bewaard = JSON.stringify({ sl: ["Ik", 2, "2027-02-22", 1].join("|"), j: { clubs: [Object.assign({ naam: "Q" }, kit)], comp: [], beker: b } });
  const dagen = d => { const X = pagina("2027-02-26T13:00", {}, l).maak(maak(l, [], { dicht: d ? { Lentebeker: d } : {} })); return X.EV.filter(q => q.k === "le" && q.wed).map(q => q.d.slice(8) + (q.dicht ? "dicht" : "")); };
  klopt("Lentebeker: alles gezien", dagen(""), ["21", "22", "24", "26"]);
  klopt("Lentebeker: een poulewedstrijd nog dicht", dagen("2027-02-21-l1200"), ["21dicht", "22dicht"]);
  klopt("Lentebeker: een knock-outwedstrijd nog dicht", dagen("2027-02-24-l1200"), ["21", "22", "24dicht"]);
  const h = pagina("2027-02-26T13:00", {}, l).html(maak(l, [], { dicht: { Lentebeker: "2027-02-21-l1200" } })); klopt("Lentebeker: niet zeggen dat je klaar bent", [/niet meer/.test(h), /volgende wedstrijd is/i.test(h)], [false, false]);
  bewaard = null;
}
{ /* klaar voor deze week: wanneer dan wel. In een andere week, of als er nog een wedstrijd komt, staat die zin er niet */
  const l = { seizoen: 1, ronde: 10, rondes: 26, open: false, venster: {}, programma: [{ ronde: 10, naam: "A", uitslag: { voor: 1, tegen: 0, dag: "2027-01-14", div: 1, m: 1 } }, { ronde: 11, t: nl("2027-01-19T12:00"), naam: "B" }] };
  const zin = (nu, l2) => /class="ka-wzin"[^>]*>([^<]*)</.exec(pagina(nu, {}, l2 || l).html(maak(l2 || l, [later(11, "B", "2027-01-19")])))[1];
  klopt("de week is klaar: de volgende wedstrijd staat erachter", /Je volgende wedstrijd is dinsdag 19 januari om 12\.00 uur, (thuis tegen|uit bij) B\.$/.test(zin("2027-01-15T14:00")), true);
  klopt("er komt deze week nog een wedstrijd", /volgende wedstrijd is/.test(zin("2027-01-18T09:00")), false);
}
console.log(mis ? "\n" + mis + " van de " + n + " klopt niet." : "\nAlle " + n + " punten kloppen."); process.exit(mis ? 1 : 0);
