/* Clubbaas: de aanloop naar seizoen 2 (C.HYPE in clubbaas-data.js). Losse functies zonder opslag; de liga in clubbaas.js bewaart.

   trailerGoals(weds, max, mag) de mooiste goals uit bewaarde wedstrijden, elke goal uit een andere wedstrijd en van een andere club. mag(naam): alleen goals van deze clubs
   slotVan(o)                   de laatste speelronde van een divisie: de stand ervoor, elke goal met de minuut, en de kampioen
   indelingReden(oud, nieuw, door)   waarom een club in deze divisie speelt
   schrijfTrailer, schrijfJeugd, schrijfOpening   de artikelen in de krant */
import CLUBBAAS from "../leermiddelen/clubbaas-data.js";
import { momentPunt } from "./clubbaas-seizoen.js";
const C = CLUBBAAS, R = C.REGELS;
export const TRAILER_V = 2;
export const kopje = c => ({ naam: String((c && c.naam) || "").slice(0, 30), k1: c.k1, k2: c.k2, patroon: c.patroon, logo: c.logo, vorm: c.vorm, letters: c.letters, emb: c.emb, px: c.px, bot: c.bot ? 1 : undefined });
const pt = n => n + (n === 1 ? " punt" : " punten"), som = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0] || "";

/* weds: [{ dag, m, w: de bewaarde wedstrijd }]. Het tenue van de scorende club gaat mee: uit speelt in het uittenue. Geen eindstand, want niet
   iedereen heeft elke wedstrijd gekeken */
export function trailerGoals(weds, max, mag){
  const kan = [];
  weds.forEach(({ dag, m, w }) => {
    if (!w || !w.sim || !w.thuis || !w.uit) return;
    const l = (w.sim.momenten || []).filter(x => x.s === "goal" && x.naam && x.pad && x.pad.length > 1 && !(x.k ? w.uit : w.thuis).bot && (!mag || mag((x.k ? w.uit : w.thuis).naam))).map(x => ({ x, p: momentPunt(x).punt })).sort((a, b) => b.p - a.p)[0];
    if (!l) return;
    const elf = (w.sim.elf || [[], []]).map(e => (e || []).slice(0, 11).map(s => s.naam));
    kan.push({ dag, m, div: w.div, r: w.ronde, p: l.p, k: l.x.k, min: l.x.m, naam: l.x.naam, as: l.x.asNaam || "", sh: l.x.sh || "", clubs: [w.thuis, w.uit].map(c => Object.assign(kopje(c), { uitK1: c.uitK1, uitK2: c.uitK2, uitPat: c.uitPat })), elf });
  });
  kan.sort((a, b) => b.p - a.p || a.r - b.r);
  const uit = [], had = {};
  for (const strak of [1, 0]) kan.forEach(g => { if (uit.length >= max || uit.indexOf(g) >= 0) return; const n = g.clubs[g.k].naam; if (strak && had[n]) return; had[n] = 1; uit.push(g); });
  return uit;
}

/* o: { sz, ronde, div, dag, t, voor: [{ c: club, st }] (de stand voor de ronde), weds: [{ A, B, sim, mi }], promotie, omlaag, top: { naam, g, club } } */
export function slotVan(o){
  const nr = {}, clubs = o.voor.map((x, i) => { nr[x.c.id] = i; return Object.assign(kopje(x.c), { id: x.c.id, p: x.st.p, w: x.st.w, g: x.st.g, v: x.st.v, dv: x.st.dv, dt: x.st.dt }); });
  const weds = o.weds.filter(v => nr[v.A.id] != null && nr[v.B.id] != null).map(v => ({ m: v.mi, a: nr[v.A.id], b: nr[v.B.id], s: v.sim.score.slice(0, 2),
    g: v.sim.momenten.filter(x => x.s === "goal").map(x => [x.m, x.k, x.naam]) }));
  /* de eindstand: welke echte club is de beste. Staat er een computerclub boven, dan is er geen kampioen (net als op de erelijst): bot is dan de naam
     van die computerclub, en de pagina huldigt de beste club van de divisie */
  const eind = clubs.map((c, i) => ({ i, c, p: c.p, dv: c.dv, dt: c.dt }));
  weds.forEach(w => [[w.a, 0], [w.b, 1]].forEach(([i, k]) => { const e = eind[i], v = w.s[k], t = w.s[1 - k]; e.p += v > t ? 3 : v === t ? 1 : 0; e.dv += v; e.dt += t; }));
  eind.sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv);
  const k = eind.filter(e => !e.c.bot)[0]; let kamp = null;
  if (k){
    const v = o.weds.filter(x => x.A.id === k.c.id || x.B.id === k.c.id)[0], z = v && v.B.id === k.c.id ? 1 : 0, club = o.voor[k.i].c;
    kamp = { i: k.i, p: k.p, elf: ((v && v.sim.elf && v.sim.elf[z]) || club.elf || []).slice(0, 11).map(s => s.naam), bot: eind[0].c.bot ? eind[0].c.naam : undefined, stadion: club.stadion || 1, stoelen: club.stoelen || undefined, stadionNaam: club.stadionNaam || undefined, top: o.top && o.top.club === k.c.naam ? { naam: o.top.naam, g: o.top.g } : null };
  }
  return { sz: o.sz, ronde: o.ronde, div: o.div, dag: o.dag, t: o.t, promotie: o.promotie, omlaag: o.omlaag, clubs, weds, kamp };
}

/* oud en nieuw: divisienummers (oud 0: nieuw in de competitie) */
export function indelingReden(oud, nieuw, door){ return !oud ? "nieuw" : nieuw < oud ? "op" : nieuw === oud ? "blijft" : door ? "door" : "neer"; }

export function schrijfTrailer(){
  return { soort: "trailer", hype: "trailer", kop: "De trailer van seizoen 2 is er", intro: "Op maandag 1 maart begint seizoen 2. De trailer duurt nog geen halve minuut en staat vol clubs uit jouw divisie.",
    tekst: ["Je ziet stadions uit de divisie en een paar mooie goals van seizoen 1. Let op de clubnamen: misschien zit die van jou erbij.", "Eerst wordt seizoen 1 uitgespeeld. De laatste speelronde is uiterlijk op zaterdag 20 februari. Daarna is het vakantie en krijgt elke divisie een nieuwe indeling.", "Je kunt de trailer altijd terugkijken via de roadmap. Je docent kan hem ook op het digibord laten zien."] };
}
export function schrijfJeugd(){
  return { soort: "jeugdblik", hype: "jeugd", kop: "Eerste blik op de jeugddag: wie zijn deze vier?", intro: "Bij elke club staan vier talenten klaar voor de jeugddag van maandag 1 maart. Hun gezicht zie je nog niet, hun positie wel.",
    tekst: ["De scouts houden de namen geheim tot de jeugddag. Dan zie je wie het zijn en hoe goed ze kunnen worden. Je kiest er twee voor je selectie.", "Denk vast na: op welke positie kan jouw club wel een talent gebruiken? Kijk bij Opstelling wie je daar nu hebt.", "Een talent is in het begin nog niet zo sterk. Hij groeit van je goede antwoorden bij de vragen."] };
}
/* o: { div, komt: [naam], paren: [[naam, naam]], clubs, kampVan: naam (kampioen van vorig seizoen die nu hier speelt), rondes, zaad } */
export function schrijfOpening(o){
  const dn = C.divNaam(o.div), tekst = [];
  tekst.push("In de " + dn + " spelen " + o.clubs + " clubs. Iedereen begint met nul punten" + (o.kampVan ? ", ook " + o.kampVan + ", de kampioen van vorig seizoen" : "") + "." + (o.komt.length ? " Nieuw in de divisie: " + som(o.komt.slice(0, 6)) + (o.komt.length > 6 ? " en nog " + (o.komt.length - 6) + " clubs" : "") + "." : ""));
  if (o.paren.length) tekst.push("De eerste speelronde is op dinsdag 2 maart om 12.00 uur. Dan speelt onder meer " + som(o.paren.slice(0, 3).map(p => p[0] + " tegen " + p[1])) + ".");
  tekst.push("Op 1 maart is ook de jeugddag. Vier talenten willen bij je club, en jij kiest er twee.");
  tekst.push("Wie wordt kampioen? Je mag het een keer voorspellen. Klopt het aan het eind van het seizoen, dan krijg je " + R.kampVsp + " munten.");
  /* wat blijft en wat opnieuw begint: dezelfde regels als in de indelingsshow. De leesvraag gaat hierover */
  tekst.splice(1, 0, "Dit houd je: " + C.WISSEL.houd + ". Opnieuw beginnen " + C.WISSEL.nieuw + ". Ook gele kaarten vervallen. " + C.WISSEL.huur);
  const opt = ["Je munten", "Je punten", "Je gele kaarten", "Je seizoensdoel"];
  const r = C.rng(o.zaad), lijst = opt.slice(); for (let i = lijst.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [lijst[i], lijst[j]] = [lijst[j], lijst[i]]; }
  return { soort: "opening", hype: "opening", kop: "Seizoen 2 begint: wat houd je en wat begint opnieuw?", intro: "Nieuwe divisies, nieuwe talenten en een nieuwe kans op de titel. Dit moet je weten over de start in de " + dn + ".", tekst,
    lv: { v: "Wat houd je in seizoen 2?", o: lijst, g: lijst.indexOf(opt[0]) } };
}
