/* ============================================================================
   CLUBBAAS: de voetbalmanager voor wie is ingelogd.

   Elke leerling met een account heeft een voetbalclub met een selectie van
   zestien spelers. Met munten (vooral uit goed beantwoorde vragen) train je het
   elftal, bouw je het stadion en het trainingscomplex uit en koop je spelers.
   Een training duurt even; elk goed antwoord maakt hem tien minuten korter.
   Elke woensdag om 16.00 en zaterdag om 14.00 speelt de server in elke divisie
   een speelronde. De leerling kijkt de wedstrijd daarna terug van boven.

   Een Durable Object-klasse, twee soorten objecten (idFromName):
     "c:<account>"  een club: munten, selectie, opstelling, training, vragen
     "liga"         de divisies, het schema, de stand, de speelrondes (alarm)
   De club stuurt de liga na elke wijziging een momentopname van wat in de
   wedstrijd telt; de liga speelt met die momentopnamen. Na een speelronde haalt
   de club bij het volgende bezoek zijn munten en de vermoeidheid op.

   Routes (index.js geeft alles onder /api/clubbaas hierheen, met het account):
     GET  /api/clubbaas                    de club, de divisie, de volgende wedstrijd
     POST /api/clubbaas/start              { naam, k1, k2, logo } een nieuwe club
     POST /api/clubbaas/upgrade            { wat } tr.snelheid ... tr.keepen, complex, stadion
     GET  /api/clubbaas/vraag?vak=&niv=    een vraag (de server kent het antwoord)
     POST /api/clubbaas/antwoord           { token, keuze, job }
     POST /api/clubbaas/opstelling         { formatie, basis, tactiek }
     POST /api/clubbaas/kleding            { tenues: { thuis, uit, keeper }, logo, vorm, letters, stadionNaam }
     GET  /api/clubbaas/markt              de transfermarkt
     POST /api/clubbaas/koop               { id, prijs }   prijs (2.2, mag weg): wat de leerling zag. Is het meer geworden, dan gaat de koop niet door
     POST /api/clubbaas/transferplan       { plek, kw } of { weg: 1 }   (2.2, zie clubbaas-transfer.js)
     POST /api/clubbaas/gepresenteerd      { id } of { alles: 1 }   (2.2, zie clubbaas-nummers.js)
     POST /api/clubbaas/gehuldigd          { id }   (2.3, zie clubbaas-hulde.js)
     POST /api/clubbaas/verkoop            { id }
     POST /api/clubbaas/bod                { ja }
     GET  /api/clubbaas/wedstrijd?dag=&div=&m=   een wedstrijd om terug te kijken
     POST /api/clubbaas/test/speel         alleen lokaal: speel nu een speelronde
   ============================================================================ */
import { DurableObject } from "cloudflare:workers";
import { vies, doekVies, zaak } from "./naamfilter.js";
import { laadVragen, laadTopo, VRAAGVAKKEN } from "./stadvragen.js";
import { veiligSvg } from "./kamer.js";
import { magMunten, noteerVak, vakInfo, weekVan } from "./vakregels.js";
import { laadOpen, kanOpen, openVraag, openJuist, keurOpen, kenmerk, rekenHulp, antwoordVorm } from "./typen-server.js";
import CLUBBAAS from "../leermiddelen/clubbaas-data.js";
import "./clubbaas-namen.js";
import "../leermiddelen/clubbaas-plaatsen.js";
import "../leermiddelen/clubbaas-bus.js";
import "../leermiddelen/clubbaas-tenue.js";
import "../leermiddelen/clubbaas-embleem.js";
import { maakKleding } from "./clubbaas-kleding.js";
import CBMOTOR from "../leermiddelen/clubbaas-motor.js";
import { erelijstStap, erelijstLees, erelijstWeg, erelijstUit } from "./clubbaas-erelijst.js";
import { zetStappen, stappenKlaar, stapMunten, doelUit as doelVoorPagina, dit as ditSeizoen, ditVan, ditWissel } from "./clubbaas-doel.js";
import { BOEK_V, boekSeizoen, samenRec, maakBoek, boekUit } from "./clubbaas-boek.js";
import { leesRondes, zetReeks } from "./clubbaas-ronde.js";
import { leesAgenda, mijnBod } from "./clubbaas-agenda.js";
import { planVan, planUit, planAf } from "./clubbaas-transfer.js";
import { maakDoek } from "./clubbaas-doek.js";
import { zetNummers, leenNummer, presenteer, nieuweUit, gepresenteerd } from "./clubbaas-nummers.js";
import { huldeErbij, huldeUit, gehuldigd, zonderFinale, zetFinales, zoekFinales } from "./clubbaas-hulde.js";
import { rubrieken, bekerRubrieken, schrijfVeiling, schrijfLegende, schrijfElfjaar, schrijfKolom, schrijfPost, schrijfFluister } from "./clubbaas-rubrieken.js";
import { FILM_V, VRAAG_V, momentPunt, filmVan, vragenVan, keur as keurSeizoen, getal as seizoenGetal, talentStap } from "./clubbaas-seizoen.js";
import { TRAILER_V, trailerGoals, slotVan, indelingReden, kopje as hypeKop, schrijfTrailer, schrijfJeugd, schrijfOpening } from "./clubbaas-hype.js";
import { passer } from "./clubbaas-verhaal.js";
import { STUNT_VANAF, weet, beter as beterKoppen, beker as bekerKoppen, zacht as zachteTekst } from "./clubbaas-koppen.js";
import { bron, vormen } from "./clubbaas-vormen.js";
import { lenteBeurt, lenteLoten, lenteStap, lenteParen, lenteClub, lenteOpen, lenteWek, lenteDuel, lenteStraks, lenteOverzicht, lentePlan, lentePrijzen, lenteBeheer, lenteZet, handelDicht, meldStap, meldTijden, voorspel as lenteVoorspel, dagSleutel as lenteDag, zaad as lenteZaad, thuis as lenteThuis } from "./clubbaas-lente.js";
import { clubsUit, filmFetch, filmSpeel } from "./clubbaas-film.js";
import { elfStap, elfNu, elfWek, elfWeg, elfMerk, elfKort, elfLees, elfStem, elfShow, elfPrijs, elfBoek, elfBeheer, elfNakijken, elfVoor, elfNa, elfFase } from "./clubbaas-elfjaar.js";
import { geldig as pushGeldig, openbaar as pushOpenbaar, stuur as pushStuur } from "./push.js";

const C = CLUBBAAS, R = C.REGELS;
/* (2.1) het atelier: keuren, prijzen en wat anderen zien (server/clubbaas-kleding.js) */
const KLEDING = maakKleding(C, vies);
/* (2.3) alleen een prijs die na de opening van de update gewonnen is, krijgt vanzelf een huldiging. t: wanneer dat was. Wie zijn club pas in maart weer
   opent, krijgt dus niet de titel van seizoen 1 en de Lentebeker achter elkaar: oudere prijzen vier je na in de prijzenkast */
const huldeMag = t => (t || Date.now()) >= C.updateT("2.3");
/* (2.3) het spandoek en de sjaal (server/clubbaas-doek.js) */
const DOEK = maakDoek(C, doekVies);
/* een club zonder gebruik is na twee jaar weg (net als een account); met het account gaat hij meteen mee */
const TERMIJN = 730 * 24 * 3600 * 1000;
/* het vroegste moment waarop een seizoen zijn eerste speelronde speelt: seizoen 2 vanaf maandag 1 maart 2027 (de eerste speeldag is dinsdag 2 maart) */
/* (C.seizoenVanaf); C.zetVanaf zorgt dat er daarvoor ook geen speeldag wordt aangekondigd */
/* een NIEUWE clubnaam (starten of hernoemen): strenger dan het gewone naamfilter, net als de teksten in het Clubatelier. Wat al bestaat, blijft staan.
   Gewone letters mogen, ook met een accent of uit het Turks of Pools; andere schriften, symbolen en emoji niet, want die leest het filter niet */
function clubnaamFout(naam){
  if (naam.length < 2) return "kies een andere clubnaam";
  if (!/^[\p{Script=Latin}\p{M}0-9 &.,!?\u2019()#+\/@%:_-]+$/u.test(naam) || !/[\p{L}0-9]/u.test(naam)) return "gebruik in je clubnaam alleen gewone letters, cijfers en leestekens";
  return zaak(naam) || C.clubVies(naam, vies) || C.clubVies(naam.normalize("NFD").replace(/\p{M}/gu, ""), vies) ? "kies een andere clubnaam" : "";
}
/* (snel 10) zie naarStand; aan op false stuurt weer alles meteen */
export const SPAAR = { aan: true, wacht: 5 * 60000 };
/* (snel 4) wat de liga in het geheugen houdt om de schermen snel te maken: de momentopnamen van de clubs, de deelnemers van een divisie, het
   restprogramma, de bekerdagen en de slotdag. Alleen wie leest gebruikt dit; wedstrijden spelen, vooraf rekenen en winkansen lezen altijd vers.
   Klopt er iets niet: zet aan op false, dan leest alles weer uit de opslag. controle is voor de tests: de kopieen zijn dan bevroren en elke
   keer dat er een gebruikt wordt, kijkt de server of de opslag hetzelfde zegt */
export const GEHEUGEN = { aan: true, controle: false, raak: 0 };
const vries = x => { if (GEHEUGEN.controle && x && typeof x === "object" && !Object.isFrozen(x)){ Object.freeze(x); Object.values(x).forEach(vries); if (x.vrij) vries(x.vrij); } return x; };
const zelfde = (wat, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error("geheugen loopt achter: " + wat); };
function zetSeizoen(n){ LIGA_SEIZOEN = n; C.zetVanaf(C.seizoenVanaf(n)); }
/* pushmeldingen (server/push.js): een herinnering PUSH_VOOR voor de aftrap van een speelronde, en elke dag om
   16.30 uur (PUSH_VRAGEN_MIN, minuten na middernacht; ook in het weekend en in korte vakanties, niet in de zomer) een seintje voor wie die dag nog geen vraag heeft beantwoord */
const PUSH_VOOR = 3600000, PUSH_VRAGEN_MIN = 16 * 60 + 30, PUSH_MARGE = 20 * 60000;
const pushVragenMoment = nu => {
  for (let i = 0; i < 80; i++){
    let t = Date.parse(C.dagVan(nu + i * 864e5) + "T00:00:00Z") + PUSH_VRAGEN_MIN * 60000; t -= C.verschil(t);
    if (t > nu + 60000 && (C.vakantieVan(t) || [])[2] !== "zomer") return t;
  }
  return nu + 864e5;
};
/* oude uitslagen van de Kerstbeker kunnen nog "poule undefined, ronde 1" heten (de poule had toen geen letter): dat gaat nooit naar de pagina */
function zonderKapottePoule(s){ return s.indexOf("oule undefined") < 0 ? s : s.replace(/\bin poule undefined/g, "in de poulefase").replace(/\b([Pp])oule undefined/g, "$1oulefase"); }
/* (2.1) teksten die de docent uit een embleem haalde: [{ i: merk van de club, t: tekst }]. De liga bewaart de lijst ("embweg"), een club houdt een
   kopie (tm.embLijst). In de krant, oude wedstrijden en uitslagen zitten kopieen van dat embleem: die gaan nooit meer met de tekst naar buiten */
const EMBWEG = [], EMBWEG_MAX = 100, NAAMWEG_MAX = 200;
function voegEmbWeg(l){ (Array.isArray(l) ? l : []).forEach(x => { if (x && x.i && x.t && !EMBWEG.some(y => y.i === x.i && y.t === x.t)) EMBWEG.push({ i: String(x.i), t: String(x.t) }); }); if (EMBWEG.length > 4 * EMBWEG_MAX) EMBWEG.splice(0, EMBWEG.length - 4 * EMBWEG_MAX); }
function zonderEmbWeg(s){
  if (!EMBWEG.length || s.indexOf('"eigen":') < 0 || !EMBWEG.some(x => s.indexOf('"i":"' + x.i + '"') >= 0)) return s;
  const o = JSON.parse(s); KLEDING.zonderWeg(o, EMBWEG); return JSON.stringify(o);
}
function json(o, status){ return new Response(zonderEmbWeg(zonderKapottePoule(JSON.stringify(o))), { status: status || 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }); }
function willekeur(n){ const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join(""); }
const klem = (x, a, b) => Math.max(a, Math.min(b, x));

/* ============================================================================
   DE WEDSTRIJD
   Negentig minuten. De sterkte van een elftal komt uit de spelers op hun plek
   (kwaliteit, fitheid, of ze op hun eigen positie staan), de training en de
   tactiek. Per minuut heeft een van de twee de bal (naar het middenveld en het
   druk zetten); soms wordt dat een aanval, soms een schot, soms een goal.
   Elk schot is een moment voor de herhaling: de weg van de bal over het veld,
   wie aangeeft en wie schiet. Na een uur wisselt de trainer wie moe is.

   Sinds v644 (SIM hieronder; afgesteld met de losse simulator, zie .trail/learnings):
   - spelers worden tijdens de wedstrijd moe (naar druk, tempo en linie), dus verse wissels tellen;
   - een schot is een grote of een kleine kans, en elke kans heeft een verwachte-goalwaarde (xg);
   - verdedigers blokken schoten, de keeper telt daardoor iets minder zwaar;
   - wie in de slotfase achter staat, valt vaker aan en staat achterin open;
   - de vorm (de laatste drie competitiewedstrijden) telt een klein beetje mee.
   ============================================================================ */
const SIM = { moeIn: 0.75, moeMacht: 2, moeTempo: { rustig: 0.8, normaal: 1, snel: 1.3 }, moeKeeper: 0.3, wisselMin: 0.95, vers: 1.05, schot: 0.162, keeperMacht: 0.9, grootBasis: 0.1, grootQ: 0.3, grootF: 1.9, kleinF: 0.75, grootMax: 0.6, blok: 0.22, blokMacht: 2, blokGroot: 0.6, slotVan: 80, slotAan: 1.4, slotOpen: 0.5, slotTegen: 1.3, slotGelijk: 1.4, vormPer: 0.01 };
const effVan = s => s.kw * (0.7 + 0.3 * s.fit / 100) * s.pf;
/* de vorm: de laatste drie uitslagen (w, g, v), elke zege een stapje erbij en elke nederlaag eraf */
/* een keeper volgens zijn eigen positie: een geplande wissel van of naar het doel moet keeper voor keeper zijn */
const keeperIs = s => !!s && (C.ROLLEN[C.rolVan(s)] || [0, s.pos])[1] === "KEE";
const vormFactor = v => { let n = 0; String(v || "").slice(-3).split("").forEach(x => { n += x === "w" ? 1 : x === "v" ? -1 : 0; }); return 1 + SIM.vormPer * n; };
function opzet(c, tv, uit, vorm){
  /* uit: een club kan een aparte tactiek voor uitwedstrijden hebben */
  const pl = C.plekken(c.formatie), tr = c.tr || {}, tk = C.tactiek(uit && c.tactiekUit ? c.tactiekUit : c.tactiek);
  const b = k => 1 + 0.04 * ((tr[k] || 1) - 1);
  const elf = c.elf.map((s, i) => {
    const p = pl[i] || pl[pl.length - 1], fit = s.fitW == null ? 100 : s.fitW;
    const pf = C.pasBij(C.rolVan(s), p.rol, p.pos);
    return { id: s.id, naam: s.naam, pos: p.pos, rol: p.rol, eigen: C.rolVan(s), kw: s.kw, fit, pf, eff: s.kw * (0.7 + 0.3 * fit / 100) * pf, x: p.x, y: p.y };
  });
  const sp = c.specialisten || {}, focus = c.focus || "";
  const z = { elf, tk: Object.assign({}, tk), b, bank: (c.bank || []).map(s => Object.assign({}, s)), tv, sp, focus, gewisseld: 0, geheim: !!c.geheim, nw: c.nietWissel || [], eerst: c.eersteWissel || [], plan: c.wedplan || null, vorm: vormFactor(vorm) };
  herreken(z);
  return z;
}
/* staat een speler (nog) op het veld? */
function opVeld(z, id){ return !!id && z.elf.some(s => s.id === id && !s.weg); }
function herreken(z){
  const { elf, tk, b, tv } = z;
  /* wie met rood van het veld is, telt niet meer mee */
  const lijn = pos => { const l = elf.filter(s => s.pos === pos && !s.weg); return l.length ? l.reduce((a, s) => a + s.eff, 0) / l.length : 40; };
  const n = pos => elf.filter(s => s.pos === pos && !s.weg).length;
  const minder = 1 - 0.07 * (z.rood || 0);
  /* de getallen staan in C.TKF, zodat de meters op de pagina hetzelfde rekenen */
  const F = C.TKF;
  const drukF = F.drukF[tk.druk];
  const stijlAan = F.stijlAan[tk.stijl];
  const stijlVer = F.stijlVer[tk.stijl];
  /* verdedigingslinie: hoog wint de bal eerder terug maar staat open, diep staat vast maar zet minder druk */
  const linieC = F.linieC[tk.linie], linieV = F.linieV[tk.linie];
  /* tempo: rustig houdt de bal, snel zoekt de goal */
  const tempoC = F.tempoC[tk.tempo];
  const breedC = tk.breedte === "smal" ? 1.03 : 1, breedA = tk.breedte === "breed" && tk.via === "vleugels" ? 1.05 : 1;
  /* de aanvoerder op het veld: iets meer rust en kracht */
  const aanvoerder = opVeld(z, z.sp.aanvoerder) ? 1.02 : 1;
  const focusA = z.focus === "aanval" ? 1.04 : 1, focusV = z.focus === "verdediging" ? 1.04 : 1;
  const A = lijn("AAN") * (0.85 + 0.06 * n("AAN")), M = lijn("MID") * (0.8 + 0.05 * n("MID")), D = lijn("VER") * (0.8 + 0.05 * n("VER"));
  const S = (lijn("AAN") + lijn("MID")) / 2 * b("snelheid");
  z.K = lijn("KEE") * b("keepen");
  const vorm = z.vorm || 1;
  z.controle = M * b("passen") * drukF * linieC * tempoC * breedC * aanvoerder * (1 + tv) * minder * vorm;
  z.aanval = (tk.via === "midden" ? A * 0.5 + M * 0.5 * b("passen") : tk.via === "vleugels" ? A * 0.5 + S * 0.5 : A * 0.75 * b("schieten") + M * 0.25) * stijlAan * breedA * focusA * (1 + tv) * vorm;
  z.verdedig = D * b("verdedigen") * stijlVer * linieV * aanvoerder * focusV * (1 + tv * 0.5) * minder * vorm;
  /* hoe goed de verdedigers een schot blokken */
  z.blok = D * b("verdedigen") * focusV * minder;
  /* hoe moe een speler tijdens de wedstrijd wordt: zoveel punten fitheid na negentig minuten, het meeste aan het eind */
  z.moeTot = R.moe[tk.druk] * SIM.moeTempo[tk.tempo] * (tk.linie === "hoog" ? 1.05 : 1) * SIM.moeIn;
  z.aanvalKans = F.aanvalKans[tk.tempo];
}
/* tactiek tegen tactiek: hoe goed de aanval van a past tegen de verdediging van d */
/* de regels staan in C.TEGEN: achter een hoge linie lopen, een volle zestien, counteren op hoge druk,
   open flanken bij een smalle ploeg en een open hart bij een brede ploeg */
function tegenTactiek(a, d){ return C.tegenFactor(a.tk, d.tk); }
/* wanneer en hoe er gewisseld wordt: [minuut, hoeveel, onder welke fitheid] */
/* de fitheid is die van dat moment in de wedstrijd, niet die van de aftrap */
const WISSELBELEID = { geen: [], normaal: [[62, 2, 85]], vroeg: [[55, 3, 90]], vijf: [[60, 3, 95], [75, 2, 100]] };
function kiesGewogen(r, lijst, gewicht){
  const w = lijst.map(gewicht), som = w.reduce((a, x) => a + x, 0);
  let x = r() * som;
  for (let i = 0; i < lijst.length; i++){ x -= w[i]; if (x <= 0) return i; }
  return lijst.length - 1;
}
export function speelWedstrijd(A, B, zaad, thuisVoordeel, opties){
  const vormIn = (opties && opties.vorm) || [];
  const r = C.rng(zaad), kant = [opzet(A, thuisVoordeel || 0, false, vormIn[0]), opzet(B, 0, true, vormIn[1])], beginTk = kant.map(z => Object.assign({}, z.tk));
  const score = [0, 0], schoten = [0, 0], opDoel = [0, 0], bezit = [0, 0], momenten = [];
  const gespeeld = [{}, {}], kaarten = [{}, {}], xg = [0, 0], groot = [0, 0], geblokt = [0, 0], slot = [0, 0];
  kant.forEach((z, k) => z.elf.forEach(s => { gespeeld[k][s.id] = 1; }));
  const spiegel = (k, x, y) => k ? [Math.round(100 - x), Math.round(100 - y)] : [Math.round(x), Math.round(y)];
  const namen = [A.naam, B.naam];
  /* de beste schutter op het veld (een aanwijzing van de trainer gaat voor) */
  const schutter = (z, voorkeur) => {
    if (opVeld(z, voorkeur)) return z.elf.findIndex(s => s.id === voorkeur);
    const veld = z.elf.map((s, i) => i).filter(i => z.elf[i].pos !== "KEE" && !z.elf[i].weg);
    return veld.sort((x, y) => (z.elf[y].pos === "AAN") - (z.elf[x].pos === "AAN") || z.elf[y].eff - z.elf[x].eff)[0];
  };
  /* met opties.verlenging en een gelijke stand na 90 minuten: nog 30 minuten verlenging */
  const verlengen = !!(opties && opties.verlenging);
  let verlengd = false;
  for (let m = 1; m <= 90 || (m <= 120 && (verlengd || (verlengd = m === 91 && verlengen && score[0] === score[1]))); m++){
    /* elke vijf minuten worden de spelers op het veld moeier: weinig in het begin, veel aan het eind (de keeper veel minder).
       Een invaller begint vers: voor hem telt de tijd vanaf zijn wissel. */
    if (m % 5 === 0) kant.forEach(z => {
      z.elf.forEach(s => {
        if (s.weg) return;
        const nu2 = (m - (s.sinds || 0)) / 90, toen = Math.max(0, m - 5 - (s.sinds || 0)) / 90;
        s.fit = Math.max(0, s.fit - z.moeTot * (Math.pow(nu2, SIM.moeMacht) - Math.pow(toen, SIM.moeMacht)) * (s.pos === "KEE" ? SIM.moeKeeper : 1)); s.eff = effVan(s);
      });
      herreken(z);
    });
    /* wissels volgens het wisselbeleid: de moeiste spelers eruit, als er een invaller op dezelfde plek is
       (en die invaller de ploeg niet duidelijk zwakker maakt) */
    kant.forEach((z, k) => {
      (WISSELBELEID[z.tk.wissels] || []).forEach(([minuut, hoeveel, onder]) => {
        if (m !== minuut) return;
        const moe = z.elf.map((s, i) => [s, i]).filter(x => x[0].pos !== "KEE" && !x[0].weg && x[0].fit < onder && z.nw.indexOf(x[0].id) < 0).sort((a, b2) => a[0].fit - b2[0].fit);
        /* is er voor de moeiste geen invaller in zijn linie, dan is de volgende aan de beurt */
        let gedaan = 0;
        moe.forEach(([s, i]) => {
          if (z.gewisseld >= 5 || gedaan >= hoeveel) return;
          /* de invaller die het best op die plek past, en minstens in dezelfde linie
             (een andere linie past voor 0,8: tot v644 glipte die er net doorheen en maakte de ploeg zwakker) */
          let bi = -1, beste = 0.9;
          z.bank.forEach((x, j) => { if (z.nw.indexOf(x.id) >= 0) return; const f = C.pasBij(C.rolVan(x), s.rol, s.pos); if (f > beste){ beste = f; bi = j; } });
          if (bi < 0) return;
          { const kand = z.bank[bi], kf = kand.fitW == null ? 100 : kand.fitW; if (kand.kw * (0.7 + 0.3 * kf / 100) * beste * SIM.vers < SIM.wisselMin * s.eff) return; }
          const nieuw = z.bank.splice(bi, 1)[0], fit = nieuw.fitW == null ? 100 : nieuw.fitW;
          z.elf[i] = { id: nieuw.id, naam: nieuw.naam, pos: s.pos, rol: s.rol, eigen: C.rolVan(nieuw), kw: nieuw.kw, fit, pf: beste * SIM.vers, sinds: m, eff: nieuw.kw * (0.7 + 0.3 * fit / 100) * beste * SIM.vers, x: s.x, y: s.y };
          gespeeld[k][nieuw.id] = 0.5; z.gewisseld++; gedaan++;
          momenten.push({ m, s: "wissel", k, sp: i, uit: s.naam, in: nieuw.naam });
        });
        herreken(z);
      });
    });
    /* plan B na een uur: achter, dan alles naar voren; voor, dan de bus parkeren */
    if (m === 60) kant.forEach((z, k) => {
      const plan = z.tk.planB, voor = score[k] - score[1 - k];
      if ((plan === "aanvallen" || plan === "beide") && voor < 0){ z.tk.stijl = "aanvallend"; z.tk.tempo = "snel"; herreken(z); momenten.push({ m, s: "tactiek", k, tk: Object.assign({}, z.tk), tekst: namen[k] + " staat achter en gaat vol in de aanval." }); }
      else if ((plan === "verdedigen" || plan === "beide") && voor > 0){ z.tk.stijl = "verdedigend"; z.tk.linie = "diep"; herreken(z); momenten.push({ m, s: "tactiek", k, tk: Object.assign({}, z.tk), tekst: namen[k] + " staat voor en trekt zich terug om de voorsprong vast te houden." }); }
    });
    /* de slotfase: wie achter staat, gooit alles naar voren (meer aanvallen, achterin open) */
    const slotNu = (m >= SIM.slotVan && m <= 90) || m >= 110, jaagt = [slotNu && score[0] < score[1], slotNu && score[1] < score[0]];
    jaagt.forEach((j, k) => { if (j && !slot[k]){ slot[k] = 1; momenten.push({ m, s: "tactiek", k, slot: 1, tk: Object.assign({}, kant[k].tk), tekst: namen[k] + " staat achter en neemt in de slotfase alle risico." }); } });
    /* een overtreding met een kaart: verdedigers en middenvelders het vaakst, wie hoog druk zet vaker, wie al geel heeft
       speelt voorzichtiger, en een aanvoerder houdt de boel rustiger. Twee keer geel is rood. */
    let naKaart = null;
    for (let kk = 0; kk < 2; kk++){
      const z = kant[kk];
      if (r() >= R.kaartKans[z.tk.druk] * (opVeld(z, z.sp.aanvoerder) ? 0.85 : 1)) continue;
      const op = z.elf.map((x, i) => i).filter(i => !z.elf[i].weg);
      const i = op[kiesGewogen(r, op, j => ({ VER: 3, MID: 2.4, AAN: 1.2, KEE: 0.15 })[z.elf[j].pos] * ((kaarten[kk][z.elf[j].id] || {}).geel ? 0.3 : 1))], sp = z.elf[i];
      const kt = kaarten[kk][sp.id] = kaarten[kk][sp.id] || { geel: 0, rood: false };
      let soort = "geel", tweede = false;
      if (r() < R.directRood) soort = "rood";
      else { kt.geel++; if (kt.geel >= 2){ soort = "rood"; tweede = true; } }
      if (soort === "rood"){ kt.rood = true; sp.weg = true; z.rood = (z.rood || 0) + 1; herreken(z); }
      momenten.push({ m, s: soort, k: kk, sp: i, naam: sp.naam, tweede });
      /* na de overtreding krijgt de tegenstander een vrije trap, of een strafschop als een verdediger of de keeper het deed */
      naKaart = { k: 1 - kk, pen: r() < ({ VER: 0.08, KEE: 0.15, MID: 0.02, AAN: 0.01 }[sp.pos] || 0.02) };
    }
    const p0 = kant[0].controle / (kant[0].controle + kant[1].controle);
    const k = naKaart ? naKaart.k : r() < p0 ? 0 : 1, a = kant[k], d = kant[1 - k];
    bezit[k]++;
    /* een spelhervatting: een vrije trap of een hoekschop, genomen door de specialist (na een kaart altijd een vrije trap) */
    if ((naKaart && !naKaart.pen) || (!naKaart && r() < 0.016)){
      const hoek = !naKaart && r() < 0.6, si = schutter(a, a.sp.spelhervatting), spec = opVeld(a, a.sp.spelhervatting);
      if (si == null) continue;
      const kans = klem((hoek ? 0.07 : naKaart ? 0.045 : 0.09) * (spec ? 1.35 : 1) * (a.focus === "spelhervattingen" ? 1.25 : 1) * Math.pow(a.elf[si].eff / Math.max(30, d.K), 0.8), 0.03, 0.2);
      const s = r() < kans ? "goal" : r() < 0.4 ? "redding" : "naast";
      schoten[k]++; if (s !== "naast") opDoel[k]++; if (s === "goal") score[k]++; xg[k] += kans;
      const zij = r() < 0.5 ? 2 : 98, pad = hoek ? [[99, zij], [90, 46 + r() * 8], [93, 48 + r() * 4]] : [[70 + r() * 6, 25 + r() * 50], [74, 50], [86, 48]];
      pad.push(s === "goal" ? [100, 45 + r() * 10] : s === "redding" ? [95, 47 + r() * 6] : [100, r() < 0.5 ? 34 : 66]);
      momenten.push({ m, s, k, sp: si, as: -1, naam: a.elf[si].naam, sh: hoek ? "hoek" : "vrij", xg: Math.round(kans * 100) / 100, pad: pad.map(p => spiegel(k, p[0], p[1])), stand: score.slice() });
      continue;
    }
    /* een strafschop in de wedstrijd: de aangewezen nemer, of de beste aanvaller (ook na een overtreding in de zestien) */
    if ((naKaart && naKaart.pen) || (!naKaart && r() < 0.0024)){
      const si = schutter(a, a.sp.strafschop), spec = opVeld(a, a.sp.strafschop);
      if (si == null) continue;
      const s = r() < (spec ? 0.82 : 0.75) ? "goal" : r() < 0.6 ? "redding" : "naast";
      schoten[k]++; if (s !== "naast") opDoel[k]++; if (s === "goal") score[k]++; xg[k] += spec ? 0.82 : 0.75;
      const pad = [[88, 50], [88.5, 50], s === "goal" ? [100, r() < 0.5 ? 45 : 55] : s === "redding" ? [96, 48] : [100, 38]];
      momenten.push({ m, s, k, sp: si, as: -1, naam: a.elf[si].naam, sh: "pen", xg: spec ? 0.82 : 0.75, pad: pad.map(p => spiegel(k, p[0], p[1])), stand: score.slice() });
      continue;
    }
    if (r() >= a.aanvalKans * (jaagt[k] ? SIM.slotAan : jaagt[1 - k] ? SIM.slotTegen : slotNu ? SIM.slotGelijk : 1)) continue;
    const dVer = d.verdedig * (jaagt[1 - k] ? SIM.slotOpen : 1);
    const q = a.aanval * tegenTactiek(a, d) / (a.aanval * tegenTactiek(a, d) + dVer);
    if (r() >= 0.12 + 0.6 * q) continue;
    /* een schot: wie schiet en wie geeft aan */
    const veld = a.elf.map((s, i) => i).filter(i => a.elf[i].pos !== "KEE" && !a.elf[i].weg);
    const si = veld[kiesGewogen(r, veld, i => ({ AAN: 3, MID: 1.4, VER: 0.35 })[a.elf[i].pos] * a.elf[i].eff)];
    if (si == null) continue;
    const rest = veld.filter(i => i !== si && a.elf[i].pos !== "VER");
    const ai = rest.length ? rest[kiesGewogen(r, rest, i => a.elf[i].eff)] : -1;
    /* een grote kans (vaker als de aanval de verdediging de baas is) of een kleine */
    const isGroot = r() < SIM.grootBasis + SIM.grootQ * q;
    /* de verdedigers kunnen het schot blokken; een grote kans is lastiger te blokken */
    const blokKans = klem(SIM.blok * Math.pow(d.blok / Math.max(30, a.elf[si].eff), SIM.blokMacht) * (isGroot ? SIM.blokGroot : 1), 0.02, 0.3);
    const kans = klem(SIM.schot * (isGroot ? SIM.grootF : SIM.kleinF) * Math.pow(a.elf[si].eff * a.b("schieten") / Math.max(30, d.K), SIM.keeperMacht), 0.03, isGroot ? SIM.grootMax : 0.38);
    const isBlok = r() < blokKans;
    const x = r(), s = isBlok ? "naast" : x < kans ? "goal" : r() < 0.45 ? "redding" : "naast";
    const verwacht = (1 - blokKans) * kans;
    schoten[k]++; if (s !== "naast") opDoel[k]++; if (s === "goal") score[k]++; xg[k] += verwacht; if (isGroot) groot[k]++; if (isBlok) geblokt[k]++;
    /* de weg van de bal, gezien vanuit de aanvallende ploeg (die speelt naar x = 100) */
    const via = a.tk.via, kant2 = r() < 0.5 ? 1 : -1, pad = [];
    if (via === "vleugels"){ pad.push([38 + r() * 10, 50 + kant2 * (20 + r() * 10)], [72 + r() * 8, 50 + kant2 * (38 + r() * 4)]); }
    else if (via === "lang"){ pad.push([18 + r() * 8, 40 + r() * 20], [74 + r() * 6, 38 + r() * 24]); }
    else { pad.push([40 + r() * 8, 42 + r() * 16], [62 + r() * 6, 40 + r() * 20]); }
    const sx = 80 + r() * 9, sy = 36 + r() * 28;
    pad.push([sx, sy]);
    if (s === "goal") pad.push([100, 45 + r() * 10]);
    else if (s === "redding") pad.push([95, 46 + r() * 8]);
    else pad.push([100, r() < 0.5 ? 30 + r() * 8 : 62 + r() * 8]);
    momenten.push({ m, s, k, sp: si, as: ai, naam: a.elf[si].naam, asNaam: ai >= 0 ? a.elf[ai].naam : "", xg: Math.round(verwacht * 100) / 100, groot: isGroot ? 1 : 0, blok: isBlok ? 1 : 0, pad: pad.map(p => spiegel(k, p[0], p[1])), stand: score.slice() });
  }
  const tot = bezit[0] + bezit[1] || 1;
  /* hoe moe een ploeg wordt: naar het druk zetten, het tempo en een hoge linie */
  const moeKost = kant.map(z => Math.round(R.moe[z.tk.druk] * C.TKF.moeTempo[z.tk.tempo] * (z.tk.linie === "hoog" ? 1.05 : 1)) + (z.geheim ? 2 : 0));
  return {
    score, schoten, opDoel, bezit: [Math.round(bezit[0] / tot * 100), 100 - Math.round(bezit[0] / tot * 100)], momenten,
    formatie: [A.formatie, B.formatie], tactiek: beginTk,
    /* kw, fit en pf: waarmee de speler begon (voor de proef met de vrije voetbalmotor) */
    elf: [A, B].map(c => c.elf.map((s, i) => { const q = C.plekken(c.formatie)[i] || {}; return { naam: s.naam, pos: q.pos || s.pos, kw: s.kw, fit: Math.round(s.fitW == null ? 100 : s.fitW), pf: q.rol ? C.pasBij(C.rolVan(s), q.rol, q.pos) : 1 }; })),
    bank: [A, B].map(c => (c.bank || []).map(s => ({ naam: s.naam, pos: s.pos, kw: s.kw, fit: Math.round(s.fitW == null ? 100 : s.fitW) }))),
    invallers: kant.map(z => Object.keys(gespeeld[kant.indexOf(z)]).length - 11),
    gespeeld, kaarten, moeKost, verlengd,
    /* v: de versie van de berekening (2: grote kansen, blokken en moe worden), voor de herhaling en de uitleg */
    v: 2, xg: xg.map(x => Math.round(x * 100) / 100), groot, geblokt,
    eindFit: kant.map(z => { const l = z.elf.filter(s => !s.weg && s.pos !== "KEE"); return l.length ? Math.round(l.reduce((t2, s) => t2 + s.fit, 0) / l.length) : 0; }),
    vorm: kant.map(z => z.vorm || 1)
  };
}

/* PROEF: een competitiewedstrijd die de voetbalmotor (clubbaas-motor.js) zelf speelt. De uitslag komt uit de motor; de herhaling
   rekent hem met dezelfde invoer na en toont dezelfde wedstrijd. Alleen de invoer die in sim staat telt: kwaliteit, fitheid,
   plek (pf, met thuisvoordeel en vorm erin), bank, formatie en tactiek. Nog niet erin: training, specialisten, focus,
   geheim wapen, tactiek tijdens de wedstrijd en een aparte uittactiek. Geeft dezelfde vorm terug als speelWedstrijd. */
export function speelMotor(A, B, zaad, thuisVoordeel, opties){
  const vormIn = (opties && opties.vorm) || [];
  const kant = [opzet(A, thuisVoordeel || 0, false, vormIn[0]), opzet(B, 0, true, vormIn[1])];
  /* de training telt per linie: keepen voor de keeper, verdedigen achterin, passen op het middenveld, schieten en snelheid voorin */
  /* (2.3) vanaf motorversie 11 hebben schieten en snelheid een eigen effect in de motor (ploeg.ts en ploeg.tv): eerder telden ze allebei half, en
     alleen voor de aanvallers. Daardoor maakten ze bijna geen verschil */
  const mv = motorVersie();
  const trF = (z, pos) => pos === "AAN" && mv >= 11 ? 1 : pos === "KEE" ? z.b("keepen") : pos === "VER" ? z.b("verdedigen") : pos === "MID" ? z.b("passen") : (z.b("schieten") + z.b("snelheid")) / 2;
  const af = x => Math.round(x * 10000) / 10000, alg = z => (1 + (z.tv || 0)) * (z.vorm || 1);
  const elf = kant.map(z => z.elf.map(s => ({ naam: s.naam, pos: s.pos, kw: s.kw, fit: Math.round(s.fit), pf: af(s.pf * alg(z) * trF(z, s.pos)) })));
  /* (versie 11) staat iemand op een andere linie, dan gaat zijn eigen linie mee: daar horen zijn eigen waardes bij */
  if (mv >= 11) kant.forEach((z, k) => z.elf.forEach((s, i) => { const l = (C.ROLLEN[s.eigen] || [])[1]; if (l && l !== s.pos) elf[k][i].l = l; }));
  const bankIn = kant.map(z => z.bank.filter(s => !weg(s)));
  const bank = bankIn.map((l, k) => l.map(s => ({ naam: s.naam, pos: s.pos, kw: s.kw, fit: Math.round(s.fitW == null ? 100 : s.fitW), pf: af(alg(kant[k]) * trF(kant[k], s.pos)) })));
  const tactiek = kant.map(z => Object.assign({}, z.tk)), formatie = [A.formatie, B.formatie];
  /* focus van de week, de aanvoerder, de specialisten en wie niet gewisseld mag worden (als plek in de elf of op de bank) */
  const plek = (z, id) => id ? z.elf.findIndex(s => s.id === id) : -1;
  const ploeg = kant.map((z, k) => ({ aan: z.focus === "aanval" ? 1.04 : 1, ver: z.focus === "verdediging" ? 1.04 : 1, sh: z.focus === "spelhervattingen" ? 1.25 : 1,
    cap: plek(z, z.sp.aanvoerder), penSp: plek(z, z.sp.strafschop), shSp: plek(z, z.sp.spelhervatting),
    nw: z.elf.map((s, i) => z.nw.indexOf(s.id) >= 0 ? i : -1).filter(i => i >= 0), nwBank: bankIn[k].map((s, i) => z.nw.indexOf(s.id) >= 0 ? i : -1).filter(i => i >= 0) }));
  /* (v759) wie de leerling als eerste wil laten invallen (plekken op de bank, in zijn volgorde); alleen meegestuurd als hij koos, zodat oude wedstrijden gelijk blijven */
  kant.forEach((z, k) => { const e = (z.eerst || []).map(id => bankIn[k].findIndex(s => s.id === id)).filter(i => i >= 0); if (e.length) ploeg[k].eerst = e; });
  /* (v764) het wedstrijdplan: wissels op een vaste minuut en een wijziging in de rust; alleen meegestuurd als de trainer het invulde */
  kant.forEach((z, k) => { const w = z.plan; if (!w) return;
    const pw = (w.wissels || []).map(x => ({ m: x.m, i: z.elf.findIndex(s => s.id === x.uit), bi: bankIn[k].findIndex(s => s.id === x.in) })).filter(x => x.i >= 0 && x.bi >= 0 && (z.elf[x.i].pos !== "KEE" || keeperIs(bankIn[k][x.bi]))); if (pw.length) ploeg[k].plan = pw;
    const pp = w.rust && C.PLANNEN.filter(q => q[0] === w.rust.plan)[0]; if (pp) ploeg[k].rust = { als: w.rust.als, tk: Object.assign({}, pp[3]) }; else if (w.rust && w.rust.plan === "eigen") ploeg[k].rust = { als: w.rust.als, tk: C.rustTk(w.rust.tk) }; });
  const verl = !!(opties && opties.verlenging);
  if (mv >= 11) kant.forEach((z, k) => { ploeg[k].ts = af(z.b("schieten")); ploeg[k].tv = af(z.b("snelheid")); });
  /* dezelfde invoer geeft dezelfde wedstrijd: is die vooraf al uitgerekend (motorVooraf), dan komt hij uit het geheugen */
  const sleutelTekst = JSON.stringify([mv, zaad, formatie, tactiek, elf, bank, ploeg, verl, kant.map(z => [z.geheim, z.elf.map(s => s.id), z.bank.map(s => s.id)])]);
  const sleutel = C.hash(sleutelTekst) + "." + C.hash("m" + sleutelTekst) + "." + sleutelTekst.length;
  if (MOTOR_GEHEUGEN.has(sleutel)){ MOTOR_STAT.raak++; return JSON.parse(MOTOR_GEHEUGEN.get(sleutel)); }
  if (MOTOR_REM && MOTOR_TEL >= MOTOR_MAX) throw new Error("rekentijd op");
  MOTOR_STAT.gerekend++; MOTOR_TEL++;
  const V = CBMOTOR.wedstrijd({ C, formatie, tk: tactiek, zaad, elf, bank, clubs: [A.naam, B.naam], ploeg, verlenging: verl, v: mv }), MO = V.MO;
  /* wie er op elke plek staat, voor de speeltijd en de kaarten per speler */
  const op = kant.map(z => z.elf.map(s => s.id)), gespeeld = [{}, {}], kaarten = [{}, {}], geblokt = [0, 0];
  op.forEach((l, k) => l.forEach(id => { gespeeld[k][id] = 1; }));
  V.momenten.forEach(x => {
    if (x.s === "wissel"){ const nw = bankIn[x.k][x.bi]; if (nw){ op[x.k][x.sp] = nw.id; gespeeld[x.k][nw.id] = 0.5; } }
    else if (x.s === "geel" || x.s === "rood"){ const id = op[x.k][x.sp], kt = kaarten[x.k][id] = kaarten[x.k][id] || { geel: 0, rood: false }; if (x.s === "geel") kt.geel++; if (x.s === "rood") kt.rood = true; }
    else if (x.blok) geblokt[x.k]++;
  });
  /* (2.3) vanaf seizoen 2 telt elke tactiek voor de minuten dat hij gespeeld is: ook na een wijziging in de rust en bij plan B. Wat de ploeg in de
     slotfase vanzelf doet (x.slot), telt niet mee: dat koos de trainer niet. In seizoen 1 telt alleen de tactiek van het begin */
  const moeKost = kant.map((z, k) => C.wedMoe(z.tk, LIGA_SEIZOEN >= 2 ? V.momenten.filter(x => x.s === "tactiek" && x.k === k && x.tk && !x.slot).map(x => ({ m: x.m, tk: x.tk })) : [], V.verlengd ? 120 : 90, z.geheim));
  const uitkomst = {
    score: MO.score.slice(), schoten: MO.schoten.slice(), opDoel: MO.opDoel.slice(), bezit: V.bezit, momenten: V.momenten,
    formatie, tactiek, elf, bank,
    invallers: gespeeld.map(g => Object.keys(g).length - 11), gespeeld, kaarten, moeKost, verlengd: V.verlengd,
    v: 3, motor: { zaad, v: mv, ploeg, verl }, xg: MO.xg.map(x => Math.round(x * 100) / 100), groot: [0, 1].map(k => V.momenten.filter(x => x.k === k && x.groot).length), geblokt,
    eindFit: MO.eindFit.map((l, k) => { const pl = C.plekken(formatie[k]), v = l.filter((f, i) => (pl[i] || {}).pos !== "KEE"); return v.length ? Math.round(v.reduce((a, f) => a + f, 0) / v.length) : 0; }),
    vorm: kant.map(z => z.vorm || 1)
  };
  if (MOTOR_BEWAAR) MOTOR_BEWAAR.push([sleutel, JSON.stringify(uitkomst)]);
  return uitkomst;
}
/* (v759) de winkans in beheer narekenen met de voetbalmotor: een paar per aanroep en een klein aantal wedstrijden, omdat de
   motor veel meer rekentijd kost dan de snelle schatting. ko: na een gelijkspel strafschoppen. Geeft kale tellingen terug. */
function kansMotor(A, B, zaadBasis, tv, opties, ko, van, n){
  const tel = [0, 0, 0], door = [0, 0], uit = {}, goals = [0, 0], ja = JSON.stringify(A), jb = JSON.stringify(B);
  for (let i = van; i < van + n; i++){
    const zaad = zaadBasis + ":m" + i, x = speelMotor(JSON.parse(ja), JSON.parse(jb), C.hash(zaad), tv, opties || {}).score;
    let wn = x[0] > x[1] ? 0 : x[0] < x[1] ? 1 : -1, sl = x[0] + "-" + x[1];
    if (ko && wn < 0){ const ps = strafschoppen(A, B, C.hash(zaad + ":pens")).stand; wn = ps[0] > ps[1] ? 0 : 1; sl += " (" + ps[0] + "-" + ps[1] + " ns)"; }
    tel[x[0] > x[1] ? 0 : x[0] === x[1] ? 1 : 2]++; if (wn >= 0) door[wn]++; uit[sl] = (uit[sl] || 0) + 1; goals[0] += x[0]; goals[1] += x[1];
  }
  return { motor: true, tel, door, goals, uit, n };
}
const kansVraag = o => o && o.motor ? { i: Math.max(0, +o.motor.i || 0), van: Math.max(0, Math.min(5000, +o.motor.van || 0)), n: Math.max(1, Math.min(8, +o.motor.n || 6)) } : null;
/* het geheugen van vooraf uitgerekende wedstrijden (sleutel: de hele invoer), en een telling voor de test */
const MOTOR_GEHEUGEN = new Map(), MOTOR_STAT = { raak: 0, gerekend: 0 };
let MOTOR_BEWAAR = null;
/* hoeveel wedstrijden een wekker vooraf uitrekent, en hoe lang voor de aftrap dat begint */
const MOTOR_PER_KEER = 4, MOTOR_VOORAF = 10 * 60000;
/* PROEF: alleen de lokale testroute zet dit aan. Dan speelt de voetbalmotor competitie, bekers en oefenwedstrijden. */
/* (v740) de finale van de Klassenbeker met de voetbalmotor */
const MOTOR_FINALE = true;
/* (v742) alle wedstrijden spelen met de voetbalmotor. Per aanroep van de server rekent de motor hooguit MOTOR_MAX wedstrijden
   (rekentijd bij Cloudflare); wat daarboven komt of een fout geeft, speelt de gewone berekening. Een competitieronde wordt
   daarom vooraf uitgerekend (motorVooraf) en komt op het speelmoment uit het geheugen. */
/* (2.3) vanaf seizoen 2, als update 2.3 open is, spelen de wedstrijden met de nieuwste motor (versie 11, gevaarlijker middenveld).
   Nooit halverwege een seizoen: LIGA_SEIZOEN komt uit de liga. De versie staat bij elke wedstrijd, dus terugkijken blijft kloppen. */
let LIGA_SEIZOEN = 1;
export function testSeizoen(n){ LIGA_SEIZOEN = n; }   /* alleen voor de tests: speel alsof het seizoen n is */
function motorVersie(){ return LIGA_SEIZOEN >= 2 && C.updateAan("2.3") ? CBMOTOR.NIEUWST : CBMOTOR.VERSIE; }
let MOTOR_PROEF = true, MOTOR_TEL = 0, MOTOR_REM = false, MOTOR_TERUG = 0;
/* (2.0) van 30 naar 48 (een hele competitieronde): bij Cloudflare kost een wedstrijd ongeveer 0,4 seconde en de grens is 30 seconden per aanroep. Wat al
   vooraf is uitgerekend telt niet mee. MOTOR_TERUG telt wat toch met de oude berekening ging; dat staat in het logboek van de klok. */
const MOTOR_MAX = 48;
const speel = (A, B, zaad, tv, opties) => {
  if (MOTOR_PROEF){
    MOTOR_REM = true;
    try { return speelMotor(A, B, zaad, tv, opties); } catch (e){ MOTOR_TERUG++; console.error("clubbaas: wedstrijd met de motor mislukt", e && e.stack || e); } finally { MOTOR_REM = false; }
  }
  return speelWedstrijd(A, B, zaad, tv, opties);
};

/* Beheer: speel met steeds een ander zaad tot de uitkomst precies doel is (tot 4000 keer). Lukt dat niet,
   dan de eerste met hetzelfde resultaat (winst, gelijk of verlies), anders de eerste poging. Zonder doel gewoon de eerste. stand(x) geeft [thuis, uit]. */
export function zoekUitslag(speel, stand, doel){
  if (!doel) return speel(0);
  const soort = x => Math.sign(x[0] - x[1]), raak = x => x[0] === doel[0] && x[1] === doel[1];
  const eerste = speel(0); let zelfde = soort(stand(eerste)) === soort(doel) ? eerste : null;
  if (raak(stand(eerste))) return eerste;
  for (let p = 1; p < 4000; p++){
    const x = speel(p);
    if (raak(stand(x))) return x;
    if (!zelfde && soort(stand(x)) === soort(doel)) zelfde = x;
  }
  return zelfde || eerste;
}
/* een vastgezette uitslag lezen: "3-1" of in de beker "1-1 4-3" (strafschoppen na een gelijkspel) */
function leesVast(u){ const d = String(u || "").split(" "); return { score: d[0].split("-").map(Number), pens: d[1] ? d[1].split("-").map(Number) : null }; }

/* Strafschoppen na een gelijkspel in de beker: vijf per ploeg, de beste veldspelers eerst, daarna om
   en om tot er een mist. Een betere speler schiet iets vaker raak. Geeft { reeks, stand }. */
export function strafschoppen(A, B, zaad){
  const r = C.rng(zaad), reeks = [], s = [0, 0];
  const schutters = [A, B].map(c => { const sp = (c.specialisten || {}).strafschop; return (c.elf || []).filter(x => C.rolVan(x) !== "K").sort((x, y) => (y.id === sp) - (x.id === sp) || y.kw - x.kw); });
  for (let i = 0; i < 80; i++){
    const k = i % 2, rij = schutters[k], sp = rij.length ? rij[Math.floor(i / 2) % rij.length] : { naam: "", kw: 60 };
    const raak = r() < klem(0.72 + (sp.kw - 60) / 400, 0.6, 0.88);
    if (raak) s[k]++;
    reeks.push({ k, naam: sp.naam, raak });
    const a = Math.ceil((i + 1) / 2), b = Math.floor((i + 1) / 2);
    if (i < 10){ if (s[0] + (5 - a) < s[1] || s[1] + (5 - b) < s[0]) break; }
    else if (k === 1 && s[0] !== s[1]) break;
  }
  if (s[0] === s[1]) s[r() < 0.5 ? 0 : 1]++;
  return { reeks, stand: s };
}

/* ============================================================================
   DE CLUB
   ============================================================================ */
function nieuweClub(id, naam, k1, k2, logo){
  const spelers = C.startSelectie(id + ":start", 56);
  return { id, naam, k1, k2, patroon: "strepen", logo: C.logoOk(logo), munten: R.startMunten, complex: 1, stadion: 1,
    tr: { snelheid: 1, schieten: 1, passen: 1, verdedigen: 1, keepen: 1 }, spelers, formatie: "4-3-3", basis: C.besteElf(spelers, "4-3-3", Date.now()),
    tactiek: C.tactiek({}), jobs: [], hist: "", dag: { d: "", m: 0 }, vraag: null, div: 0, laatste: "", gemaakt: Date.now(), nieuws: [],
    gekocht: [], seizoen: 1, bod: null, zeges: 0, namen: C.NAMEN_VERSIE,
    tenues: C.tenues({ k1, k2, patroon: "strepen" }), vorm: "schild", letters: "", stadionNaam: "", bezit: [] };
}
/* (v739) het beoordelingsgesprek (burgerschap): wat het spel zelf zag sinds het vorige gesprek, per onderdeel in een
   gewone zin. De tellers staan in tm.gt en beginnen na elk gesprek opnieuw. Eerlijk spel kan het spel niet meten. */
const GT_START = Date.parse("2026-12-17T00:00:00+01:00");
function gesprekOpen(tm, nu){
  const g = C.gesprekNu(nu) || (tm.gtTest ? { id: tm.gtTest, titel: "Proefgesprek" } : null);
  return g && !(tm.gesprekken || []).some(x => x.id === g.id) ? { id: g.id, titel: g.titel } : null;
}
function gesprekFeiten(tm){
  const g = tm.gt || {}, n = k => g[k] || 0, e = tm.eco || {}, mv = (a, een, meer) => a + " " + (a === 1 ? een : meer);
  return {
    deal: n("vs") || n("deal") ? "Je deed " + mv(n("vs"), "voorstel", "voorstellen") + " aan andere clubs en sloot " + mv(n("deal"), "deal", "deals") + "." : "Je deed geen voorstel aan een andere club en sloot geen deal.",
    eerlijk: "Dit kan het spel niet meten. Bedenk zelf: bood je eerlijke prijzen en hield je je aan de regels?",
    geld: "Je hebt " + tm.munten + " munten. Deze week kwam er " + (e.in || 0) + " bij en ging er " + (e.uit || 0) + " uit. Stadion niveau " + (tm.stadion || 1) + ", trainingscomplex niveau " + (tm.complex || 1) + ".",
    verlies: n("verl") ? "Je verloor " + mv(n("verl"), "wedstrijd", "wedstrijden") + ". Na " + n("terug") + " daarvan was je binnen twee dagen weer bij je club." : "Je verloor geen wedstrijd in de competitie.",
    online: n("woord") ? "Het spel hield " + mv(n("woord"), "bericht", "berichten") + " van je tegen om de woorden." : "Het spel hield geen bericht van je tegen.",
    samen: "Je nodigde " + n("nodig") + " keer een klasgenoot uit voor een oefenwedstrijd, nam " + mv(n("oefen"), "uitnodiging", "uitnodigingen") + " aan en sloot " + mv(n("huur"), "huurdeal", "huurdeals") + "."
  };
}
/* is dit de laatste keeper van de club zelf? Een gehuurde keeper telt niet mee: als die teruggaat, staat er anders niemand op doel */
function laatsteKeeper(tm, sp){ return sp.pos === "KEE" && tm.spelers.filter(s => s.pos === "KEE" && !s.huur).length <= 1; }
/* klopt de opstelling nog (na een verkoop bijvoorbeeld)? Anders de beste elf. */
/* elf eigen spelers is het minimum: gehuurde spelers gaan weer terug en dan moet er nog een elftal staan */
function teWeinigEigen(tm, sp){ return !sp.huur && tm.spelers.filter(s => !s.huur).length <= 11; }
const EIGEN11 = "je hebt minstens elf eigen spelers nodig. Gehuurde spelers gaan weer terug";
/* een club met minder dan elf spelers kan niet openen: vul aan met jeugdspelers van hoogstens kwaliteit 50 */
function noodElf(tm){
  if (tm.spelers.length >= 11) return false;
  const bezet = {}; tm.spelers.forEach(s => { bezet[s.naam] = 1; });
  while (tm.spelers.length < 11){ const t = maakTalent(tm.id + ":nood:" + Date.now() + ":" + tm.spelers.length, bezet); bezet[t.naam] = 1; delete t.jeugd; delete t.pot; delete t.groei; t.kw = Math.min(t.kw, 50); tm.spelers.push(t); }
  return true;
}
function zorgElf(tm){
  noodElf(tm);
  const ids = tm.spelers.map(s => s.id), b = tm.basis || [];
  const ok = b.length === 11 && b.every(x => ids.indexOf(x) >= 0) && new Set(b).size === 11;
  if (!ok){
    tm.basis = C.besteElf(tm.spelers, tm.formatie, Date.now());
    /* (v718) een basisspeler is weg (verkocht, verhuurd, terug na huur): de assistent zette een nieuwe elf neer. Meld dat,
       zodat je ziet dat je opstelling veranderde (niet bij een nieuwe club, die heeft nog geen basis). */
    if (b.length === 11 && Array.isArray(tm.nieuws)){
      const pl = C.plekken(tm.formatie), per = {}; tm.spelers.forEach(s => { per[s.id] = s; });
      const scheef = tm.basis.filter((id, i) => per[id] && C.pasBij(C.rolVan(per[id]), pl[i].rol, pl[i].pos) < 0.9).length;
      if (!(tm.nieuws[0] && tm.nieuws[0].s === "opstauto" && Date.now() - tm.nieuws[0].t < 60000)) tm.nieuws.unshift({ t: Date.now(), s: "opstauto", weg: b.filter(x => ids.indexOf(x) < 0).length, scheef });
      tm.nieuws = tm.nieuws.slice(0, 12);
    }
  }
}
function huidig(tm, wat){
  if (wat === "complex" || wat === "stadion") return tm[wat] || 1;
  const m = /^tr\.(snelheid|schieten|passen|verdedigen|keepen)$/.exec(wat);
  return m ? tm.tr[m[1]] || 1 : null;
}
function zetNiveau(tm, wat, n){
  if (wat === "complex" || wat === "stadion"){ tm[wat] = n; return; }
  const m = /^tr\.(\w+)$/.exec(wat); if (m) tm.tr[m[1]] = n;
}
function prijs(wat, naar){ return wat === "complex" ? R.complex(naar) : wat === "stadion" ? R.stadion(naar) : R.training(naar); }
const isBouw = wat => wat === "complex" || wat === "stadion";
/* de medische staf: elke speler krijgt de herstelfactor van zijn club. Eerst de fitheid tot nu vastzetten, zodat
   de nieuwe factor pas vanaf nu telt. Geeft true als er iets veranderde. */
function zetHerstel(tm, nu){
  const f = R.medischHerstel[tm.medisch || 1] || 1; let iets = false;
  for (const s of tm.spelers) if ((s.herst || 1) !== f){ s.fit = C.fitNu(s, nu); s.fitT = nu; if (f === 1) delete s.herst; else s.herst = f; iets = true; }
  return iets;
}
/* de stille teller per vak en onderdeel (het scherm Wat kan ik al? komt met update 2.2), los van tm.zwak, dat fouten laat vervagen.
   tm.kent[vak] = { n: [goed, fout], o: { onderdeel: "1101..." }, d: { onderdeel: naam } }: per onderdeel de laatste KENT_LAATSTE antwoorden, nieuwste achteraan.
   'Ik weet het niet' telt als niet gekend. Hoogstens KENT_DELEN onderdelen per vak: wat het langst niet geoefend is, valt af */
const KENT_LAATSTE = 20, KENT_DELEN = 40;
function kentTel(tm, v, goed){
  if (!v.vak) return;
  const k = (tm.kent = tm.kent || {})[v.vak] = tm.kent[v.vak] || { n: [0, 0], o: {} };
  k.n[goed ? 0 : 1]++;
  if (!v.tp) return;
  const rij = ((k.o[v.tp] || "") + (goed ? "1" : "0")).slice(-KENT_LAATSTE);
  delete k.o[v.tp]; k.o[v.tp] = rij;
  if (v.deel) (k.d = k.d || {})[v.tp] = v.deel;
  Object.keys(k.o).slice(0, -KENT_DELEN).forEach(x => { delete k.o[x]; if (k.d) delete k.d[x]; });
}
/* (2.2) hoe het met een onderdeel gaat: 0 net begonnen, 1 onderweg, 2 gaat goed. Gaat goed pas na 10 antwoorden, als er van de laatste 10 minstens 8 goed zijn */
const KENT_BEGIN = 5, KENT_GOED = 8;
function kentStand(rij){ return rij.length < KENT_BEGIN ? 0 : rij.length >= 10 && rij.slice(-10).replace(/0/g, "").length >= KENT_GOED ? 2 : 1; }
/* voor de pagina: { vak: { n: aantal antwoorden, o: [[onderdeel, naam, stand]] } }, wat je het laatst oefende vooraan. Een onderdeel waarvoor een
   oefenset klaarstaat, staat er altijd bij: dat kan ouder zijn dan de teller */
function kentVan(tm){
  const uit = {}, per = tm.kent || {}, naam = (vak, tp) => ((per[vak] || {}).d || {})[tp] || ((tm.zwak || {})[vak + "|" + tp] || [])[2] || "";
  Object.keys(per).forEach(vak => { const k = per[vak]; uit[vak] = { n: k.n[0] + k.n[1], o: Object.keys(k.o).reverse().filter(tp => !deelWeg(vak, tp)).map(tp => [tp, naam(vak, tp), kentStand(k.o[tp])]) }; });
  zwakNu(tm).forEach(z => { const u = uit[z.vak] = uit[z.vak] || { n: z.g + z.f, o: [] }; if (!u.o.some(x => x[0] === z.tp)) u.o.push([z.tp, z.deel, z.g + z.f < KENT_BEGIN ? 0 : 1]); });
  return uit;
}
/* wat in de wedstrijd telt, voor de liga */
function uiterlijk(tm){
  const tn = C.tenues(tm);
  /* staat de naam in het logo, dan gaan de clubnaam en het jaar van oprichting mee in de vorm */
  return { vorm: C.vormVol(tm.vorm, tm.naam, new Date(tm.gemaakt || Date.now()).getFullYear()), letters: C.lettersOk(tm.letters), uitK1: tn.uit.k1, uitK2: tn.uit.k2, uitPat: tn.uit.patroon, keeK1: tn.keeper.k1, keeK2: tn.keeper.k2, keePat: tn.keeper.patroon, stadionNaam: tm.stadionNaam || "", sponsor: tm.sponsor || "", rug: C.rugOk(tm.rug), stoelen: C.stoelenOk(tm.stoelen) || undefined, ...KLEDING.uiterlijkExtra(tm) };
}
/* wanneer een huur begon: staat erbij sinds v654, anders uit het nieuwsbericht van de huur; 0 als het niet meer te vinden is */
const huurSinds = (tm, sp) => (sp.huur && sp.huur.sinds) || ((tm.nieuws || []).filter(n => n.s === "gehuurd" && n.naam === sp.naam)[0] || {}).t || 0;
/* wie niet kan spelen: geschorst of nog geblesseerd */
const weg = s => !!(s && (s.geschorst || (s.blessure || 0) > Date.now() || (s.academie || 0) > Date.now() || (s.huur && s.huur.tot <= Date.now())));
/* de elf die echt speelt: een geschorste of geblesseerde speler wordt vervangen door wie het best op zijn plek past */
function speelElf(tm){
  zorgElf(tm);
  const per = {}, pl = C.plekken(tm.formatie), basis = tm.basis.slice();
  tm.spelers.forEach(s => { per[s.id] = s; });
  const bezet = new Set(basis.filter(id => per[id] && !weg(per[id])));
  basis.forEach((id, i) => {
    if (!per[id] || !weg(per[id])) return;
    /* (v718) eerst wie echt op die plek past; pas als er niemand is, iemand van een andere plek */
    const past = s => C.pasBij(C.rolVan(s), pl[i].rol, pl[i].pos), kand = tm.spelers.filter(s => !weg(s) && !bezet.has(s.id)).sort((a, b) => (past(b) >= 1) - (past(a) >= 1) || past(b) * b.kw - past(a) * a.kw)[0];
    if (kand){ basis[i] = kand.id; bezet.add(kand.id); }
  });
  return basis;
}
/* de gemiddelde kwaliteit van de elf van een club of computerclub */
const kortingPrijs = (p, k) => k ? Math.max(10, Math.round(p * (1 - k) / 10) * 10) : p;
const elfKw = c => c ? (c.kw || ((c.elf || []).length ? c.elf.reduce((a, s) => a + (s.kw || 0), 0) / c.elf.length : 0)) : 0;
/* hoeveel de elf van een club onder het gemiddelde van de klasgenoten in zijn divisie zit (tm.divGem, van de liga) */
/* vanaf seizoen 2 telt de hele club: de beste elf van de selectie en de training (C.clubKracht). Zo krijgt ook wie met de training achterloopt hulp, en
   levert een zwakke opstelling geen korting meer op. tm.divKr is het gemiddelde van de divisie, van de liga */
const hulpHeel = sz => (sz || 1) >= 2 && C.updateAan("2.3");
const trGemVan = tr => Object.keys(tr || {}).reduce((a, k) => a + tr[k], 0) / 5;
const hulpNieuw = tm => !!(tm && tm.divKr && hulpHeel(tm.seizoen));
const achterstand = tm => hulpNieuw(tm) ? Math.round((tm.divKr - C.clubKracht(tm.spelers, trGemVan(tm.tr))) * 10) / 10 : tm && tm.divGem ? Math.round((tm.divGem - elfKw(snap(tm))) * 10) / 10 : 0;
const achter = tm => achterstand(tm) >= R.achterstand;
/* de kracht van een club uit zijn momentopname */
const krachtVan = s => C.clubKracht(s.selectie || (s.elf || []).concat(s.bank || []), s.trGem || trGemVan(s.tr));
/* (v722) Boven de 80 is de waarde steil omhoog gegaan. Wie een speler nog voor de oude prijs kreeg (of hem trainde), krijgt
   bij verkoop de oude waarde: anders zou iedereen met een topspeler in een klap rijk zijn. s.betaald is wat je voor hem gaf. */
function basisWaarde(s){ return Math.min(C.waarde(s.kw), Math.max(C.waardeOud(s.kw), s.betaald || 0)); }
/* de maandag van de week waarin dag d valt */
function maandagVan(d){ const wd = new Date(d + "T12:00:00Z").getUTCDay(); return new Date(Date.parse(d + "T12:00:00Z") - ((wd + 6) % 7) * 864e5).toISOString().slice(0, 10); }
/* (v722) wat de liga van de portemonnee van een club bijhoudt voor het economie-overzicht van de docent (nooit voor andere clubs) */
function ecoKort(tm){ const e = tm.eco || {}; return { m: tm.munten, w: e.w || "", in: e.in || 0, uit: e.uit || 0, vw: e.vw || "", vin: e.vin || 0, vuit: e.vuit || 0, sw: tm.spelers.reduce((a, x) => a + C.waarde(x.kw), 0), sal: C.salarisVan(tm.spelers), st: tm.stadion || 1, cx: tm.complex || 1 }; }
/* (v752) een club aanwijzen uit de lijst van een divisie. De pagina stuurde alleen het plaatsnummer; komt er een club bij of
   gaat er een weg, dan schuift de lijst en wees dat nummer een andere club aan. De naam gaat nu mee en beslist. Een oude pagina
   zonder naam werkt nog op het nummer. Geeft false als de naam niet meer in de lijst staat. */
function opNaam(deel, o){
  const nm = String(o.naam || "").trim().toLowerCase();
  if (!nm) return deel[+o.plek];
  const op = deel[+o.plek];
  if (op && String(op.naam).toLowerCase() === nm) return op;
  return deel.find(c => String(c.naam).toLowerCase() === nm) || false;
}
/* (2.0) een momentopname van een club die niet meer langskwam: wie intussen van zijn huur terug is, speelt niet meer mee.
   De beste bankspeler voor die plek valt in (anders zou hij bij twee clubs tegelijk kunnen spelen). */
function huurVoorbij(s){
  const nu = Date.now(), om = x => x && x.ht && x.ht <= nu;
  if (!(s.elf || []).some(om) && !(s.bank || []).some(om)) return s;
  s.bank = (s.bank || []).filter(x => !om(x));
  const pl = C.plekken(s.formatie);
  s.elf = s.elf.map((x, i) => {
    if (!om(x)) return x;
    const past = y => pl[i] ? C.pasBij(y.rol, pl[i].rol, pl[i].pos) : 1, k = s.bank.slice().sort((a, b) => past(b) * b.kw - past(a) * a.kw)[0];
    if (!k) return x;
    s.bank = s.bank.filter(y => y !== k); return k;
  });
  return s;
}
function snap(tm){
  const basis = speelElf(tm);
  const per = {}; tm.spelers.forEach(s => { per[s.id] = s; });
  const elf = basis.map(id => per[id]);
  const bank = tm.spelers.filter(s => basis.indexOf(s.id) < 0 && !weg(s)).sort((a, b) => b.kw - a.kw).slice(0, 6);
  /* bl: tot wanneer een speler geblesseerd is; jg: een talent uit de eigen jeugdopleiding (voor de ziekenboeg en het talent van de week in de krant) */
  const kort = s => Object.assign({ id: s.id, naam: s.naam, pos: s.pos, rol: C.rolVan(s), kw: s.kw, fit: s.fit, fitT: s.fitT, herst: s.herst }, (s.blessure || 0) > Date.now() ? { bl: s.blessure } : {}, s.huur ? { ht: s.huur.tot } : {}, s.jeugd ? { jg: 1 } : {}, s.jeugd && s.pot > s.kw ? { pt: s.pot } : {});
  return { id: tm.id, naam: tm.naam, k1: tm.k1, k2: tm.k2, patroon: tm.patroon, logo: tm.logo, stadion: tm.stadion, tr: tm.tr, formatie: tm.formatie, tactiek: tm.tactiek,
    tactiekUit: tm.tactiekUit || null, specialisten: tm.specialisten || {}, geheim: !!tm.geheim, nietWissel: tm.nietWissel || [], eersteWissel: tm.eersteWissel || [], wedplan: tm.wedplan || null, rivaal: tm.rivaal ? tm.rivaal.id : "", focus: tm.focus && tm.focus.w === weekVan(C.dagVan(Date.now())) ? tm.focus.f : "",
    ...uiterlijk(tm), eigen: (tm.basis || []).slice(), naamVast: !!tm.naamVast, marktUit: !!tm.marktUit, doek: tm.doek, doekWeg: tm.doekWeg, plaats: tm.plaats || undefined, bus: tm.bus, fans: tm.fans || R.fansStart, titels: (tm.bekers || []).filter(b => !b.plek).length + (tm.geschiedenis || []).filter(g => g.plek === 1).length, ster: C.sterVoor(tm), elf: elf.map(kort), bank: bank.map(kort), selectie: tm.spelers.map(s => Object.assign(kort(s), s.huur ? { huur: 1 } : {}, (s.academie || 0) > Date.now() ? { ac: s.academie } : {}, s.car && (s.car.w || s.car.g) ? { cw: s.car.w || 0, cg: s.car.g || 0 } : {})), kw: elf.reduce((a, s) => a + s.kw, 0) / 11,
    trGem: Object.keys(tm.tr).reduce((a, k) => a + tm.tr[k], 0) / 5 };
}
/* (2.1) de plaats van de club op de kaart, uit de vaste lijst. null: nog niet gekozen */
function plaatsUit(tm){ const p = globalThis.CBPLAATSEN.plek(tm.plaats); return p ? { id: p.id, naam: p.naam } : null; }
/* de kop van een club bij een wedstrijd: naam, kleuren, logo, stadion */
/* ============================================================================
   DE KRANT: na elke speelronde een wedstrijdverslag van de topper en een rondeoverzicht.
   Alles is verzonnen tekst rond echte uitslagen; geen citaten van echte mensen.
   ============================================================================ */
function kies(r, l){ return l[Math.floor(r() * l.length)]; }
function telwoord(n){ return ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien"][n] || String(n); }
function goalZin(r, g, club){
  const hoe = g.sh === "pen" ? kies(r, ["benut een strafschop", "schiet een penalty raak", "maakt geen fout vanaf elf meter"]) :
    g.sh === "hoek" ? kies(r, ["kopt een hoekschop binnen", "is er het eerst bij na een hoekschop"]) :
    g.sh === "vrij" ? kies(r, ["krult een vrije trap in de hoek", "schiet een vrije trap binnen"]) :
    kies(r, ["schiet raak", "werkt de bal binnen", "rondt koel af", "schuift de bal in de hoek", "is het eindstation van een mooie aanval"]);
  return "In minuut " + g.m + " " + hoe.replace(/^(\S+)/, "$1 " + g.naam) + (g.asNaam ? " na een pass van " + g.asNaam : "") + " (" + g.stand[0] + "-" + g.stand[1] + ")." ;
}
/* het beeld bij een verslag: het beslissende doelpunt als filmpje (of bij 0-0 de mooiste redding) en de held op de foto */
function verslagBeeld(sim){
  const s0 = sim.score[0], s1 = sim.score[1], goals = (sim.momenten || []).filter(x => x.s === "goal" && x.pad);
  let beslis = null;
  if (s0 !== s1){ const kw = s0 > s1 ? 0 : 1, ander = sim.score[1 - kw]; beslis = goals.find(g => g.k === kw && g.stand[kw] === ander + 1) || null; }
  else if (goals.length) beslis = goals[goals.length - 1];
  const mom = beslis || (sim.momenten || []).find(x => x.s === "redding" && x.pad);
  const uit = {};
  if (mom) uit.film = { m: mom.m, k: mom.k, s: mom.s, sh: mom.sh || "", naam: mom.naam, asNaam: passer(mom), stand: mom.stand ? mom.stand.slice() : [s0, s1], pad: mom.pad.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]) };
  const per = {}; goals.forEach(g => { const k = g.naam + "|" + g.k; per[k] = (per[k] || 0) + 1; });
  const held = Object.keys(per).sort((a, b) => per[b] - per[a])[0];
  if (held && per[held] >= 2){ const n = per[held], naam = held.split("|")[0]; uit.foto = { naam, k: +held.split("|")[1], bij: naam + (n === 2 ? " scoorde twee keer." : " scoorde " + telwoord(n) + " keer.") }; }
  else if (beslis) uit.foto = { naam: beslis.naam, k: beslis.k, bij: beslis.naam + " juicht na de " + beslis.stand[0] + "-" + beslis.stand[1] + "." };
  return uit;
}
/* ---------- de krant: verslagen met een verhaal ---------- */
function minuutTekst(r, m){
  if (m <= 3) return kies(r, ["Al na " + m + (m === 1 ? " minuut" : " minuten"), "Meteen in minuut " + m]);
  if (m >= 40 && m <= 45) return kies(r, ["Vlak voor rust", "Net voor de pauze"]);
  if (m >= 46 && m <= 50) return kies(r, ["Direct na rust", "Kort na de pauze"]);
  if (m >= 88) return kies(r, ["In de slotminuut", "Diep in de slotfase"]);
  return kies(r, ["In minuut " + m, "In de " + m + "e minuut", "Na " + m + " minuten"]);
}
function hoeTekst(r, g){
  return g.sh === "pen" ? kies(r, [" vanaf de strafschopstip", " uit een strafschop"]) : g.sh === "hoek" ? kies(r, [" met het hoofd na een hoekschop", " na een hoekschop"]) : g.sh === "vrij" ? kies(r, [" uit een vrije trap", " met een vrije trap in de kruising"]) : "";
}
/* elk doelpunt met zijn betekenis: de openingstreffer, de gelijkmaker, de winnende, de aansluiting. Werkwoord voor de naam. */
function goalVerhaal(r, goals, A, B, beslis){
  const zin = (g, i) => {
    const club = [A, B][g.k].naam, eigen = g.stand[g.k], ander = g.stand[1 - g.k], voor = i ? [goals[i - 1].stand[0], goals[i - 1].stand[1]] : [0, 0];
    const t = minuutTekst(r, g.m), wie = g.naam, s = " (" + g.stand[0] + "-" + g.stand[1] + ")", ps = passer(g), as = ps ? kies(r, [" met een assist van " + ps, " na een pass van " + ps]) : "", hoe = hoeTekst(r, g);
    let w;
    if (g === beslis && goals.length === 1) w = kies(r, [t + " maakt " + wie + " het enige doelpunt van de wedstrijd" + hoe, t + " beslist " + wie + " de wedstrijd" + hoe]);
    else if (g === beslis && i > 0) w = kies(r, [t + " maakt " + wie + " het winnende doelpunt" + hoe, t + " schiet " + wie + " " + club + " naar de zege" + hoe]);
    else if (!i) w = kies(r, [t + " opent " + wie + " de score" + hoe, t + " zet " + wie + " " + club + " op voorsprong" + hoe]);
    else if (eigen === ander) w = kies(r, [t + " maakt " + wie + " de gelijkmaker" + hoe, t + " brengt " + wie + " " + club + " weer op gelijke hoogte" + hoe]);
    else if (eigen === ander + 1 && voor[g.k] === voor[1 - g.k]) w = kies(r, [t + " zet " + wie + " " + club + " weer op voorsprong" + hoe, t + " brengt " + wie + " " + club + " opnieuw aan de leiding" + hoe]);
    else if (eigen > ander) w = kies(r, [t + " bouwt " + wie + " de voorsprong uit" + hoe, t + " maakt " + wie + " er " + g.stand[0] + "-" + g.stand[1] + " van" + hoe]);
    else w = kies(r, [t + " doet " + wie + " wat terug" + hoe, t + " brengt " + wie + " de spanning terug" + hoe]);
    return w + as + (w.indexOf(g.stand[0] + "-" + g.stand[1]) >= 0 ? "" : s) + ".";
  };
  const eerste = [], tweede = [];
  goals.slice(0, 8).forEach((g, i) => (g.m <= 45 ? eerste : tweede).push(zin(g, i)));
  const uit = [];
  if (eerste.length) uit.push(eerste.join(" "));
  if (tweede.length) uit.push((eerste.length ? "" : kies(r, ["De eerste helft bleef doelpuntloos. ", "Voor rust viel er niets te juichen. "])) + tweede.join(" "));
  if (goals.length > 8) uit.push(goals.length - 8 === 1 ? "Daarna viel er nog een doelpunt." : "Daarna vielen er nog " + telwoord(goals.length - 8) + " doelpunten.");
  return uit;
}
/* de laatste reeks in een vorm als "WWGVW": hoeveel keer op rij hetzelfde, en hoeveel duels zonder winst */
function reeksVan(v){
  v = String(v || ""); const l = v.slice(-1); let n = 0; for (let i = v.length - 1; i >= 0 && v[i] === l; i--) n++;
  let zonder = 0; for (let i = v.length - 1; i >= 0 && v[i] !== "w"; i--) zonder++;
  return { laatste: l, n, zonder };
}
const RANG = ["", "eerste", "tweede", "derde", "vierde", "vijfde", "zesde", "zevende", "achtste", "negende", "tiende"];
export function schrijfVerslag(A, B, sim, info, zaad){
  const r = C.rng(zaad), s0 = sim.score[0], s1 = sim.score[1], verschil = Math.abs(s0 - s1);
  const winst = s0 > s1 ? A : s1 > s0 ? B : null, verlies = winst === A ? B : winst === B ? A : null, wk = winst === A ? 0 : winst === B ? 1 : -1;
  const goals = sim.momenten.filter(x => x.s === "goal"), rood = sim.momenten.filter(x => x.s === "rood");
  const per = {}; goals.forEach(g => { const k = g.naam + "|" + g.k; per[k] = (per[k] || 0) + 1; });
  const held = Object.keys(per).sort((a, b) => per[b] - per[a])[0];
  const heldNaam = held ? held.split("|")[0] : "", heldAantal = held ? per[held] : 0, heldClub = held ? [A, B][+held.split("|")[1]].naam : "";
  /* wat er bijzonder was */
  const achter = [0, 0], achterM = [0, 0];
  goals.forEach(g => { [0, 1].forEach(k => { const d = g.stand[1 - k] - g.stand[k]; if (d > achter[k]){ achter[k] = d; achterM[k] = g.m; } }); });
  const beslis = wk >= 0 ? goals.find(g => g.k === wk && g.stand[wk] === sim.score[1 - wk] + 1 && g.stand[1 - wk] === sim.score[1 - wk]) || null : null;
  const comeback = wk >= 0 ? achter[wk] : 0, laat = beslis && beslis.m >= 85;
  const laatst = goals[goals.length - 1], laatGelijk = !winst && laatst && laatst.m >= 85 && laatst.stand[0] === laatst.stand[1];
  const terugGelijk = !winst ? (achter[0] >= 2 ? 0 : achter[1] >= 2 ? 1 : -1) : -1;
  const plek = info.plek || {}, plekNa = info.plekNa || {}, vorm = info.vorm || {};
  const stunt = winst && plek[winst.id] && plek[verlies.id] && plek[winst.id] > plek[verlies.id] + 2;
  const rw = winst ? reeksVan(vorm[winst.id]) : null, rv = verlies ? reeksVan(vorm[verlies.id]) : null;
  const keeper = k => ((sim.elf || [])[k] || []).find(s => s.pos === "KEE");
  const nul = wk >= 0 && sim.score[1 - wk] === 0 && keeper(wk);
  let kop;
  if (heldAantal >= 3) kop = winst && winst.naam === heldClub ? heldNaam + " schiet " + heldClub + " met " + telwoord(heldAantal) + " goals naar de zege" : heldNaam + " scoort " + telwoord(heldAantal) + " keer, maar " + heldClub + (winst ? " verliest toch" : " speelt gelijk");
  else if (comeback >= 2) kop = kies(r, [winst.naam + " komt van " + comeback + " goals achter terug en wint", "Wat een ommekeer: " + winst.naam + " wint na een achterstand van " + telwoord(comeback) + " goals"]);
  else if (laat) kop = kies(r, ["Late winnaar: " + beslis.naam + " beslist het in minuut " + beslis.m, winst.naam + " wint in de slotfase van " + verlies.naam]);
  else if (laatGelijk) kop = kies(r, [[A, B][laatst.k].naam + " redt in de slotfase een punt", "Gelijkmaker in de slotfase: " + laatst.naam + " redt " + [A, B][laatst.k].naam]);
  else if (terugGelijk >= 0) kop = [A, B][terugGelijk].naam + " knokt zich terug van een achterstand van twee goals";
  else if (stunt) kop = kies(r, ["Stunt: " + winst.naam + " verrast " + verlies.naam, winst.naam + " zet de ranglijst op zijn kop"]);
  else if (verschil >= 3) kop = kies(r, [winst.naam + " walst over " + verlies.naam + " heen", "Oppermachtig " + winst.naam + " deelt een pak slaag uit", winst.naam + " geeft " + verlies.naam + " een lesje"]);
  else if (comeback === 1) kop = kies(r, [winst.naam + " draait de wedstrijd om", winst.naam + " wint na een achterstand van " + verlies.naam]);
  else if (rw && rw.laatste === "w" && rw.n >= 3 && rw.n <= 10) kop = winst.naam + " pakt de " + RANG[rw.n] + " zege op rij";
  else if (!winst) kop = s0 === 0 ? kies(r, [A.naam + " en " + B.naam + " houden elkaar in bedwang", "Geen doelpunten in " + (A.stadionNaam || "het stadion van " + A.naam)]) : kies(r, ["Punten gedeeld na een open wedstrijd", A.naam + " en " + B.naam + " delen de buit (" + s0 + "-" + s1 + ")"]);
  else if (verschil === 1) kop = kies(r, [winst.naam + " wint nipt van " + verlies.naam, "Krappe zege voor " + winst.naam, winst.naam + " houdt stand tegen " + verlies.naam]);
  else kop = kies(r, [winst.naam + " wint verdiend van " + verlies.naam, "Overtuigende zege voor " + winst.naam]);
  const waar = A.stadionNaam || "het stadion van " + A.naam;
  const uitslag = Math.max(s0, s1) + "-" + Math.min(s0, s1);
  let intro = winst && !A.stadionNaam ? (winst === B ? B.naam + " heeft uit bij " + A.naam + " met " + uitslag + " gewonnen." : A.naam + " heeft thuis met " + uitslag + " gewonnen van " + B.naam + ".") : winst ? winst.naam + " heeft in " + waar + " met " + Math.max(s0, s1) + "-" + Math.min(s0, s1) + " gewonnen van " + verlies.naam + "." : A.naam + " en " + B.naam + " speelden in " + waar + " met " + s0 + "-" + s1 + " gelijk.";
  if (!A.bot && A.fans > 0){
    const toe = C.toeschouwers(A.fans, A.stadion), dz = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    intro += toe >= R.plaatsen(A.stadion || 1) ? " Het stadion was uitverkocht: " + dz(toe) + " toeschouwers." : " Er zaten " + dz(toe) + " toeschouwers op de tribune.";
  }
  if (comeback >= 1) intro += " In minuut " + achterM[wk] + " stond " + winst.naam + " nog met " + (comeback === 1 ? "een doelpunt" : telwoord(comeback) + " doelpunten") + " achter.";
  else if (terugGelijk >= 0) intro += " " + [A, B][terugGelijk].naam + " stond in minuut " + achterM[terugGelijk] + " nog met twee doelpunten achter.";
  else intro += " " + (sim.bezit[0] > 58 ? A.naam + " had de bal het meest (" + sim.bezit[0] + "%)." : sim.bezit[1] > 58 ? B.naam + " had de bal het meest (" + sim.bezit[1] + "%)." : "Het balbezit was ongeveer gelijk verdeeld.");
  const tekst = [];
  const delen = { goals: [], rood: [] };
  if (goals.length) goalVerhaal(r, goals, A, B, beslis).forEach(p => tekst.push(p));
  else tekst.push(kies(r, ["Beide keepers hadden een rustige middag.", "Kansen waren er wel, maar de keepers stonden hun mannetje."]) + " " + A.naam + " schoot " + sim.schoten[0] + " keer, " + B.naam + " " + sim.schoten[1] + " keer.");
  delen.goals = tekst.slice();
  if (rood.length) tekst.push(rood.map(x => x.naam + " (" + [A, B][x.k].naam + ") kreeg in minuut " + x.m + " rood.").join(" ") + " " + kies(r, ["Dat gaf de wedstrijd een andere wending.", "Met een man minder werd het lastig."]));
  delen.rood = tekst.slice(delen.goals.length);
  /* wat de uitslag betekent */
  const gevolg = [];
  if (nul) gevolg.push(kies(r, ["Keeper " + nul.naam + " hield de nul.", nul.naam + " bleef in het doel van " + winst.naam + " ongepasseerd."]));
  if (winst && plekNa[winst.id] && plek[winst.id]){
    if (plekNa[winst.id] === 1) gevolg.push(plek[winst.id] === 1 ? winst.naam + " blijft koploper." : winst.naam + " is de nieuwe koploper.");
    else if (plekNa[winst.id] < plek[winst.id]) gevolg.push("Door de zege stijgt " + winst.naam + " naar plek " + plekNa[winst.id] + ".");
  }
  if (verlies && plekNa[verlies.id] && plek[verlies.id] && plekNa[verlies.id] > plek[verlies.id]) gevolg.push(verlies.naam + " zakt naar plek " + plekNa[verlies.id] + ".");
  if (rw && rw.laatste === "w" && rw.n >= 3 && rw.n <= 10 && !/zege op rij/.test(kop)) gevolg.push("Het is de " + RANG[rw.n] + " zege op rij voor " + winst.naam + ".");
  if (rv && rv.zonder >= 4) gevolg.push(verlies.naam + " wacht al " + telwoord(rv.zonder) + " wedstrijden op een overwinning.");
  else if (rw && rv && rv.laatste === "v" && rv.n >= 3) gevolg.push("Voor " + verlies.naam + " is het de " + RANG[Math.min(rv.n, 10)] + " nederlaag op rij.");
  if (!winst){ [A, B].forEach(c => { const x = reeksVan(vorm[c.id]); if (x.zonder >= 4) gevolg.push(c.naam + " wacht al " + telwoord(x.zonder) + " wedstrijden op een overwinning."); }); }
  tekst.push((gevolg.length ? gevolg.join(" ") + " " : "") + A.naam + " schoot " + sim.opDoel[0] + " keer op doel, " + B.naam + " " + sim.opDoel[1] + " keer.");
  return weet(bron(Object.assign({ soort: "verslag", kop, intro, tekst, clubs: [kopVan(A), kopVan(B)], score: [s0, s1] }, verslagBeeld(sim)), { sim, A, B, info }), { sim, A, B, info, delen });
}
/* (2.2) een bekerverslag: eerst de kop en het verhaal, daarna de vorm (clubbaas-vormen.js) */
function bekerKop(a, w, st, x){ const oud = st.oud || []; bekerKoppen(a, w, Object.assign({ koppen: [], nu: [], recent: oud.filter(q => q.kv).slice(0, 25).map(q => q.kv) }, st), x); vormen([a], { C: x, ronde: st.ed, recent: oud, vers: oud.filter(q => q.beker && q.vorm).slice(0, 2).map(q => q.vorm) }); }
/* een vooruitblik op de topper van de volgende ronde: stand, vorm en de topscorers. Geen winkans. */
export function schrijfVoorbeschouwing(A, B, info, zaad){
  const r = C.rng(zaad), pa = info.plek[A.id], pb = info.plek[B.id], va = String(info.vorm[A.id] || "").slice(-5), vb = String(info.vorm[B.id] || "").slice(-5);
  const kop = info.derby ? kies(r, ["Derby in aantocht: " + A.naam + " tegen " + B.naam, "De derby komt eraan: " + A.naam + " ontvangt aartsrivaal " + B.naam]) :
    pa + pb <= 3 ? kies(r, ["Topper: nummer " + telwoord(Math.min(pa, pb)) + " tegen nummer " + telwoord(Math.max(pa, pb)), "De koppositie staat op het spel bij " + A.naam + " tegen " + B.naam]) :
    kies(r, ["Vooruitblik: " + A.naam + " ontvangt " + B.naam, "Volgende ronde: " + A.naam + " tegen " + B.naam, "Alle ogen op " + A.naam + " tegen " + B.naam]);
  const pnt = p => p + (p === 1 ? " punt" : " punten");
  const intro = "Op " + info.wanneer + " speelt " + A.naam + " (plek " + pa + ", " + pnt(info.punten[A.id]) + ") thuis tegen " + B.naam + " (plek " + pb + ", " + pnt(info.punten[B.id]) + ").";
  const vormZin = (c, v) => {
    if (!v) return c.naam + " speelt de eerste wedstrijd van het seizoen.";
    const w = (v.match(/w/g) || []).length, x = reeksVan(v);
    if (x.laatste === "w" && x.n >= 3) return c.naam + " is in vorm: de laatste " + telwoord(x.n) + " wedstrijden werden allemaal gewonnen.";
    if (x.zonder >= 4) return c.naam + " zoekt de vorm: al " + telwoord(x.zonder) + " wedstrijden geen zege.";
    const g = (v.match(/g/g) || []).length, l = v.length - w - g;
    if (v.length === 1) return c.naam + (w ? " won de vorige wedstrijd." : g ? " speelde de vorige wedstrijd gelijk." : " verloor de vorige wedstrijd.");
    const deel = [];
    if (w) deel.push(w + (w === 1 ? " zege" : " zeges"));
    if (g) deel.push(g + (g === 1 ? " gelijkspel" : " gelijkspelen"));
    if (l) deel.push(l + (l === 1 ? " nederlaag" : " nederlagen"));
    return c.naam + " haalde in de laatste " + telwoord(v.length) + " wedstrijden " + (deel.length > 1 ? deel.slice(0, -1).join(", ") + " en " + deel[deel.length - 1] : deel[0]) + ".";
  };
  const tekst = [vormZin(A, va) + " " + vormZin(B, vb)];
  const sc = [A, B].map(c => info.scorers[c.naam]).filter(Boolean);
  if (sc.length) tekst.push(sc.map(x => "Bij " + x.club + " moet het vooral van " + x.naam + " komen (" + x.g + (x.g === 1 ? " goal" : " goals") + ").").join(" "));
  tekst.push(kies(r, ["Wie wint? Voorspel de uitslag bij de stand en verdien munten.", "Denk je dat je het weet? Voorspel de uitslag bij de stand."]));
  return weet({ soort: "voorbeschouwing", kop, intro, tekst, clubs: [kopVan(A), kopVan(B)], vorm: [va, vb], plekken: [pa, pb], om: info.om, derby: !!info.derby }, { A, B, info });
}
/* De voorbeschouwing van de hele speelronde (v680), een dag voor de aftrap: elke wedstrijd in een paar zinnen.
   Wat er op het spel staat volgt uit de stand, daarna de vorm, de vorige ontmoeting en de topscorer. Geen winkans.
   duels: [{ A, B, derby }], het belangrijkste eerst. info: plek, punten, vorm (per id), scorers (per clubnaam),
   eerder (per "idA|idB": { voor, tegen } van de thuisclub van nu gezien), ronde, divNaam, dagwoord, om. */
export function schrijfVoorRonde(duels, info, zaad){
  if (!duels.length) return null;
  const r = C.rng(zaad), pnt = p => p + (p === 1 ? " punt" : " punten");
  const vormKort = c => {
    const v = String(info.vorm[c.id] || "").slice(-5), x = reeksVan(v);
    if (!v) return "";
    if (x.laatste === "w" && x.n >= 3) return c.naam + " won de laatste " + telwoord(x.n) + " wedstrijden.";
    if (x.zonder >= 4) return c.naam + " wacht al " + telwoord(x.zonder) + " wedstrijden op een zege.";
    if (x.laatste === "v" && x.n >= 3) return c.naam + " verloor " + telwoord(x.n) + " keer op rij.";
    return "";
  };
  /* dezelfde zin niet twee keer achter elkaar: de varianten om de beurt, met een willekeurig begin */
  let wissel = Math.floor(r() * 4);
  const regel = d => {
    const A = d.A, B = d.B, pa = info.plek[A.id], pb = info.plek[B.id], qa = info.punten[A.id] || 0, qb = info.punten[B.id] || 0, uit = [];
    uit.push(A.naam + " (plek " + pa + ", " + pnt(qa) + ") ontvangt " + B.naam + " (plek " + pb + ", " + pnt(qb) + ").");
    const hoog = pa < pb ? A : B, laag = pa < pb ? B : A, verschil = Math.abs(qa - qb);
    if (d.derby) uit.push(kies(r, ["Het is de derby: de stand telt dan even niet.", "Een derby, dus er staat meer op het spel dan drie punten."]));
    else if (!info.ronde) uit.push("Het is de eerste wedstrijd van het seizoen: iedereen begint op nul.");
    else if (Math.max(pa, pb) <= 2) uit.push(kies(r, ["De nummers een en twee tegenover elkaar: de winnaar staat bovenaan.", "Dit is de topper van de ronde: het gaat om de koppositie."]));
    else if (verschil === 0) uit.push("Ze staan gelijk in punten: de winnaar loopt weg bij de ander.");
    else if (verschil < 3) uit.push("Bij winst gaat " + laag.naam + " over " + hoog.naam + " heen.");
    else if (verschil === 3) uit.push("Bij winst komt " + laag.naam + " op gelijke hoogte met " + hoog.naam + ".");
    else { const v = [hoog.naam + " staat " + pnt(verschil) + " voor en wil dat gat groter maken.", "Het verschil is " + pnt(verschil) + " in het voordeel van " + hoog.naam + ".",
      laag.naam + " kan het gat van " + pnt(verschil) + " met " + hoog.naam + " kleiner maken.", hoog.naam + " heeft " + pnt(verschil) + " meer, maar dat zegt in een wedstrijd niet alles."]; uit.push(v[(wissel++) % v.length]); }
    const extra = [];
    [A, B].forEach(c => { const z = vormKort(c); if (z) extra.push(z); });
    const e = info.eerder[A.id + "|" + B.id];
    if (e) extra.push("Eerder dit seizoen " + (e.voor === e.tegen ? "werd het " + e.voor + "-" + e.tegen : "won " + (e.voor > e.tegen ? A.naam : B.naam) + " met " + Math.max(e.voor, e.tegen) + "-" + Math.min(e.voor, e.tegen)) + ".");
    const sc = [A, B].map(c => info.scorers[c.naam]).filter(Boolean).sort((x, y) => y.g - x.g)[0];
    if (sc && sc.g >= 2) extra.push("Let op " + sc.naam + " van " + sc.club + ": al " + sc.g + " goals.");
    return uit.concat(extra.slice(0, 2)).join(" ");
  };
  const eerste = duels[0], n = info.ronde + 1;
  const kop = kies(r, [info.dagwoord + ": speelronde " + n + " in de " + info.divNaam, info.dagwoord + " om 12.00 uur: dit staat er op het spel in ronde " + n, "De voorbeschouwing van speelronde " + n]);
  const intro = info.dagwoord + " om 12.00 uur speelt de " + info.divNaam + " speelronde " + n + ". " + (duels.length === 1 ? "Er is een wedstrijd." : "De " + telwoord(duels.length) + " wedstrijden op een rij.");
  const tekst = duels.map(regel);
  tekst.push(kies(r, ["Zet je opstelling klaar voor de aftrap en voorspel de uitslagen bij de stand.", "Check je opstelling: wie moe of geblesseerd is, kun je nog wisselen tot de aftrap."]));
  const kort = c => String(info.vorm[c.id] || "").slice(-5);
  return { soort: "voorbeschouwing", alle: true, kop, intro, tekst, om: info.om, derby: false,
    clubs: [kopVan(eerste.A), kopVan(eerste.B)], vorm: [kort(eerste.A), kort(eerste.B)], plekken: [info.plek[eerste.A.id], info.plek[eerste.B.id]],
    duels: duels.map(d => ({ clubs: [kopVan(d.A), kopVan(d.B)], plekken: [info.plek[d.A.id], info.plek[d.B.id]], vorm: [kort(d.A), kort(d.B)], derby: !!d.derby })) };
}
/* het elftal van de week in een 4-3-3: per linie de beste spelers op punten; een verdediger krijgt 2 extra per keer de nul */
export function kiesElftal(spelers){
  const score = s => s.p + (s.pos === "VER" ? 2 * (s.cs || 0) : 0);
  const lijst = Object.values(spelers).filter(s => s.n > 0).sort((x, y) => score(y) - score(x) || y.g - x.g || y.a - x.a), gekozen = new Set(), elf = [];
  [["KEE", 1], ["VER", 4], ["MID", 3], ["AAN", 3]].forEach(([pos, n]) => {
    let rij = lijst.filter(s => s.pos === pos && !gekozen.has(s)).slice(0, n);
    rij.forEach(s => gekozen.add(s));
    /* te weinig op deze plek: de beste van de rest erbij (geen keeper in het veld) */
    while (rij.length < n){ const x = lijst.find(s => !gekozen.has(s) && (pos === "KEE") === (s.pos === "KEE")) || lijst.find(s => !gekozen.has(s)); if (!x) break; gekozen.add(x); rij.push(x); }
    rij.forEach(s => elf.push({ naam: s.naam, club: s.club, pos, k1: s.k1 || "#204ECF", k2: s.k2 || "#FBF6F1", logo: s.logo || "", vorm: s.vorm || "", letters: s.letters || "", p: score(s), g: s.g, a: s.a }));
  });
  return elf.length === 11 ? elf : null;
}
export function schrijfElftal(div, elf, top, zaad){
  const r = C.rng(zaad), clubs = {}; elf.forEach(s => { clubs[s.club] = (clubs[s.club] || 0) + 1; });
  const meest = Object.keys(clubs).sort((a, b) => clubs[b] - clubs[a])[0], kee = elf[0], spits = elf.slice(8).slice().sort((a, b) => b.g - a.g)[0];
  const tekst = [];
  if (clubs[meest] >= 3) tekst.push(meest + " levert met " + telwoord(clubs[meest]) + " spelers de meeste namen.");
  if (kee) tekst.push("Onder de lat staat " + kee.naam + " (" + kee.club + ").");
  if (spits && spits.g) tekst.push("Voorin is " + spits.naam + " de gevaarlijkste man, met " + spits.g + (spits.g === 1 ? " goal." : " goals."));
  tekst.push(kies(r, ["Elke goal, assist, zege en de nul houden levert punten op.", "De punten: een goal 3, een assist 2, een zege 1 en de nul houden 3 voor een keeper en 2 voor een verdediger."]));
  return { soort: "elftal", kop: kies(r, ["Het elftal van de week", "Dit is het elftal van de week"]), intro: "De elf beste spelers van de " + C.divNaam(div) + (top ? ", met " + top + " als speler van de week" : "") + ".", tekst, elf };
}
/* transfernieuws: de veilingen die sinds de vorige ronde zijn afgelopen, de duurste voorop */
/* het voorspelspel in de krant: hoe de klas voorspelde, wie alles goed had en waar iedereen naast zat.
   weds: [{ A, B, s: [thuis, uit], uit: "1" | "X" | "2" }], keuzes: { clubId: { "idA|idB": k } } */
/* ---------- de krant: man van de wedstrijd, leesvraag, column, foto van de week ---------- */
/* de man van de wedstrijd: elke speler een cijfer uit goals, assists, de nul en de uitslag; de hoogste wint */
/* (v779) de cijfers van een wedstrijd: { "k|naam": { naam, k, club, x, g, a, r } }. Met metInvallers ook wie van de bank meespeelde
   (voor de spelerskaart); de man van de wedstrijd kijkt alleen naar de basisspelers, zoals altijd. */
function wedstrijdCijfers(sim, A, B, metInvallers){
  const cijfer = {}, mom = sim.momenten || [];
  const zet = (c, k, sp) => {
    let x = 6 + (sim.score[k] > sim.score[1 - k] ? 0.5 : sim.score[k] < sim.score[1 - k] ? -0.5 : 0);
    if (sim.score[1 - k] === 0 && sp.pos === "KEE") x += 0.9;
    if (sim.score[1 - k] === 0 && sp.pos === "VER") x += 0.4;
    cijfer[k + "|" + sp.naam] = { naam: sp.naam, k, club: c.naam, x, g: 0, a: 0, r: 0 };
  };
  [A, B].forEach((c, k) => (sim.elf && sim.elf[k] || []).forEach(sp => zet(c, k, sp)));
  if (metInvallers) [A, B].forEach((c, k) => { const gs = (sim.gespeeld || [])[k] || {}; ((c && c.bank) || []).forEach(sp => { if (gs[sp.id] && !cijfer[k + "|" + sp.naam]) zet(c, k, sp); }); });
  mom.forEach(m => {
    const g = cijfer[m.k + "|" + m.naam];
    if (m.s === "goal" && g){ g.x += 1.1; g.g++; }
    if (m.s === "goal" && m.asNaam){ const a = cijfer[m.k + "|" + m.asNaam]; if (a){ a.x += 0.6; a.a++; } }
    if (m.s === "redding"){ const kp = Object.values(cijfer).filter(y => y.k !== m.k && (sim.elf[y.k] || []).some(s => s.naam === y.naam && s.pos === "KEE"))[0]; if (kp && (kp.rd || 0) < 4){ kp.x += 0.25; kp.rd = (kp.rd || 0) + 1; } }
    if (m.s === "rood" && g){ g.x -= 2; g.r++; }
  });
  return cijfer;
}
export function cijferVan(x){ return Math.max(1, Math.min(x.g >= 3 ? 10 : 9.5, Math.round(x.x * 10) / 10)); }
export function manVanDeWedstrijd(sim, A, B){
  const cijfer = wedstrijdCijfers(sim, A, B, false);
  const best = Object.values(cijfer).sort((a, b) => b.x - a.x || b.g - a.g || b.a - a.a)[0];
  if (!best) return null;
  return { naam: best.naam, club: best.club, k: best.k, cijfer: Math.max(1, Math.min(best.g >= 3 ? 10 : 9.5, Math.round(best.x * 10) / 10)), g: best.g, a: best.a };
}
/* ---------- (v779) de spelerskaart ----------
   Per wedstrijd en per club: { spelerId: [cijfer (0 = geen), goals, assists, geel, rood] } voor iedereen die meespeelde.
   Alleen extra gegevens: de uitslag verandert er niet door. */
export function spelerCijfers(sim, A, B){
  const cf = Object.values(wedstrijdCijfers(sim, A, B, true)), uit = [{}, {}];
  [A, B].forEach((c, k) => {
    const id = {}; ((c && c.elf) || []).concat((c && c.bank) || []).forEach(s => { id[s.naam] = s.id; });
    const gs = (sim.gespeeld || [])[k] || {}, kt = (sim.kaarten || [])[k] || {};
    Object.keys(gs).forEach(i => { uit[k][i] = [0, 0, 0, 0, 0]; });
    cf.forEach(x => { const r = x.k === k && uit[k][id[x.naam]]; if (r){ r[0] = cijferVan(x); r[1] = x.g; r[2] = x.a; } });
    /* twee keer geel is een gele en een rode kaart */
    Object.keys(kt).forEach(i => { const r = uit[k][i], q = kt[i]; if (r && q){ r[3] = q.rood && q.geel >= 2 ? 1 : q.geel || 0; r[4] = q.rood ? 1 : 0; } });
  });
  return uit;
}
/* s.car: { w: wedstrijden, g: goals, a: assists, ge: geel, ro: rood, c: som van de cijfers maal tien, cn: aantal cijfers,
   b: { c: beste cijfer, t: wanneer, tg: tegen wie }, cl: [{ id: club, n: clubnaam, t: vanaf (0 = onbekend), h: 1 bij huur }],
   s: vanaf wanneer wedstrijden, assists, kaarten en cijfers tellen (spelers van voor v779), og: goals van daarvoor } */
/* (v780) de herbouw: versie, wedstrijden per stuk, aantal sleutels voor de tellingen, en hoe ver een speelmoment minstens weg moet zijn */
const CARH_V = 1, CARH_STUK = 50, CARH_BAKKEN = 64, CARH_RUST = 5 * 60000;
const carBak = naam => "carhb:" + (C.hash(naam) % CARH_BAKKEN);
const CAR_CLUBS = 12, CAR_VELD = ["w", "g", "a", "ge", "ro", "c", "cn"];
export function carSchoon(car){
  const n = v => Math.max(0, Math.floor(+v || 0)), c = car && typeof car === "object" ? car : {};
  const uit = { w: n(c.w), g: n(c.g), a: n(c.a), ge: n(c.ge), ro: n(c.ro), c: n(c.c), cn: n(c.cn),
    cl: (Array.isArray(c.cl) ? c.cl : []).filter(x => x && typeof x === "object").slice(-CAR_CLUBS).map(x => Object.assign({ id: String(x.id || "").slice(0, 40), n: String(x.n || "").slice(0, 30), t: n(x.t) }, x.h ? { h: 1 } : {})) };
  if (c.b && +c.b.c > 0) uit.b = { c: Math.min(10, Math.round(+c.b.c * 10) / 10), t: n(c.b.t), tg: String(c.b.tg || "").slice(0, 30) };
  if (c.s) uit.s = n(c.s);
  if (c.og) uit.og = n(c.og);
  /* (v780) hv: de kaart is herbouwd uit alle bewaarde wedstrijden tot en met dat tijdstip (T0 van de herbouw).
     n: wat de speler na T0 speelde zolang zijn kaart nog niet herbouwd is; dat komt bij de herbouwde kaart op. */
  if (c.hv) uit.hv = n(c.hv);
  /* (2.4) ej: stond in het Elftal van het jaar: [{ j: schooljaar, s: 1 bij de speler van het jaar }] */
  if (Array.isArray(c.ej) && c.ej.length) uit.ej = c.ej.slice(-4).map(x => Object.assign({ j: String(x.j || "").slice(0, 9) }, x.s ? { s: 1 } : {}));
  /* h0: de totalen van de herbouw zelf (zonder car.n), zodat carErbij weet wat de club na de herbouw speelde */
  if (c.h0 && typeof c.h0 === "object"){ const q = {}; CAR_VELD.forEach(k => { q[k] = n(c.h0[k]); }); uit.h0 = q; }
  if (c.n && typeof c.n === "object"){
    const q = {}; CAR_VELD.forEach(k => { q[k] = n(c.n[k]); });
    if (c.n.b && +c.n.b.c > 0) q.b = { c: Math.min(10, Math.round(+c.n.b.c * 10) / 10), t: n(c.n.b.t), tg: String(c.n.b.tg || "").slice(0, 30) };
    uit.n = q;
  }
  return uit;
}
/* een speler komt bij club tm (gekocht, gehuurd, terug van huur of nieuw): zijn kaart gaat mee en de club komt erbij */
export function carNaar(car, tm, t, huur){
  const c = carSchoon(car), laatst = c.cl[c.cl.length - 1];
  if (!laatst || laatst.id !== tm.id || !!laatst.h !== !!huur) c.cl.push(Object.assign({ id: String(tm.id || ""), n: String(tm.naam || "").slice(0, 30), t: t == null ? Date.now() : t }, huur ? { h: 1 } : {}));
  c.cl = c.cl.slice(-CAR_CLUBS);
  return c;
}
/* na een wedstrijd in de competitie, een beker, de Supercup of de play-offs; een oefenwedstrijd telt niet */
export function carNa(tm, x){
  if (!x || x.vrij || x.walk || !tm.spelers) return false;
  const per = {}; tm.spelers.forEach(s => { per[s.id] = s; });
  let rij = x.sp;
  if (!rij || typeof rij !== "object"){
    /* een uitslag van voor v779: alleen wie meespeelde, wie scoorde en de kaarten */
    const goals = {}; (x.scorers || []).forEach(n => { goals[n] = (goals[n] || 0) + 1; });
    rij = {};
    Object.keys(x.moe || {}).forEach(id => { const s = per[id], q = (x.kaarten || {})[id] || {}; if (s) rij[id] = [0, goals[s.naam] || 0, 0, q.rood && q.geel >= 2 ? 1 : q.geel || 0, q.rood ? 1 : 0]; });
  }
  let iets = false;
  Object.keys(rij).forEach(id => {
    const s = per[id], r = rij[id];
    if (!s || !Array.isArray(r)) return;
    const c = s.car = s.car || carNaar(null, tm, x.t || Date.now()), t = x.t || 0;
    /* (v780) deze wedstrijd zit al in de herbouwde kaart */
    if (c.hv && t && t <= c.hv) return;
    const cf = +r[0] || 0;
    const tel = q => {
      q.w = (q.w || 0) + 1; q.g = (q.g || 0) + (+r[1] || 0); q.a = (q.a || 0) + (+r[2] || 0); q.ge = (q.ge || 0) + (+r[3] || 0); q.ro = (q.ro || 0) + (+r[4] || 0);
      if (cf > 0){ q.c = (q.c || 0) + Math.round(cf * 10); q.cn = (q.cn || 0) + 1; if (!q.b || cf > q.b.c) q.b = { c: cf, t, tg: String(x.tegen || "").slice(0, 30) }; }
    };
    tel(c);
    /* (v780) de herbouw telt tot en met T0; wat daarna gespeeld is, apart bewaren tot de kaart herbouwd is */
    if (!c.hv && tm.carT0 && t > tm.carT0) tel(c.n = c.n || {});
    iets = true;
  });
  return iets;
}
/* (v779) de kaart van een speler die terug is van huur: tel er bij op wat hij bij de lener deed (lener min basis, de kaart bij het begin
   van de huur). Zo blijven ook de wedstrijden staan die hij na zijn terugkeer al voor zijn eigen club speelde. */
export function carErbij(eigen, lener, basis, tm, t){
  const l = carSchoon(lener);
  if (!basis || typeof basis !== "object") return !eigen || l.w >= (+eigen.w || 0) ? carNaar(l, tm) : eigen;
  /* (v780) de lener herbouwde de kaart tijdens de huur (de hele carrière zit erin), de basis is van daarvoor: de kaart van de lener
     is dan de beste; had de eigen club hem ook al herbouwd, dan de kaart met de meeste wedstrijden */
  if (l.hv && !basis.hv){
    const b0 = carSchoon(basis), e0 = carSchoon(eigen || b0), bn0 = b0.n || {};
    /* de eigen club herbouwde zonder h0 (kan niet meer sinds v780): de kaart met de meeste wedstrijden */
    if (e0.hv && !e0.h0) return eigen && (+eigen.w || 0) > l.w ? eigen : carNaar(l, tm, t);
    /* de kaart van de lener heeft alles tot T0 plus basis.n plus de huur. Daarbij komt wat de eigen club na de terugkeer speelde:
       herbouwd: eigen min h0 min basis.n (h0 is alles tot T0); niet herbouwd: eigen min basis (de kaart begon bij de terugkeer als basis) */
    const r = carNaar(l, tm, t);
    CAR_VELD.forEach(k => { r[k] += Math.max(0, e0.hv ? e0[k] - e0.h0[k] - (bn0[k] || 0) : e0[k] - b0[k]); });
    if (e0.b && (!r.b || e0.b.c > r.b.c)) r.b = e0.b;
    return r;
  }
  const b = carSchoon(basis), e = carSchoon(eigen || carNaar(null, tm, 0)), sl = x => x.id + "|" + x.t + "|" + (x.h ? 1 : 0);
  /* (v780) de eigen kaart is herbouwd en die van de lener niet: alleen wat de lener na T0 telde, is nieuw */
  const alleenNa = !!e.hv && !l.hv, ln = l.n || {}, bn = b.n || {};
  const kent = {}; b.cl.forEach(x => { kent[sl(x)] = 1; });
  const nieuw = l.cl.filter(x => !kent[sl(x)] && x.id !== String(tm.id || ""));
  const d = {}; let iets = false;
  CAR_VELD.forEach(k => { d[k] = alleenNa ? Math.max(0, (ln[k] || 0) - (bn[k] || 0)) : Math.max(0, l[k] - b[k]); if (d[k]) iets = true; });
  if (!iets && !nieuw.length) return eigen || e;
  Object.keys(d).forEach(k => { e[k] += d[k]; });
  const lb = alleenNa ? ln.b : l.b;
  if (lb && (!e.b || lb.c > e.b.c)) e.b = lb;
  /* (v780) nog niet herbouwd: ook wat na T0 telde gaat mee, zodat het na de herbouw niet verloren gaat */
  if (!e.hv && (l.n || b.n)){ const q = e.n = e.n || {}; CAR_VELD.forEach(k => { q[k] = (q[k] || 0) + Math.max(0, (ln[k] || 0) - (bn[k] || 0)); }); if (ln.b && (!q.b || ln.b.c > q.b.c)) q.b = ln.b; }
  if (nieuw.length){
    let k = 0; while (k < e.cl.length && k < b.cl.length && sl(e.cl[k]) === sl(b.cl[k])) k++;
    e.cl = e.cl.slice(0, k).concat(nieuw, e.cl.slice(k));
    if (k === e.cl.length - nieuw.length) return carNaar(e, tm, t);
  }
  e.cl = e.cl.slice(-CAR_CLUBS);
  return e;
}
/* eenmalig: elke speler een kaart; de goals die hij bij deze club al maakte, komen uit de clubrecords */
export function carMigreer(tm){
  if (tm.carV) return false;
  const nu = Date.now(), goals = (tm.rec && tm.rec.goals) || (tm.dit && tm.dit.goals) || {};
  (tm.spelers || []).forEach(s => {
    if (s.car) return;
    const c = carNaar(null, tm, 0, !!s.huur), g = Math.max(0, Math.floor(+goals[s.naam] || 0));
    c.s = nu; if (g){ c.g = g; c.og = g; }
    s.car = c;
  });
  tm.carV = 1;
  return true;
}
/* voor de pagina: de clubs zonder id, je eigen club met zijn naam van nu */
export function carUit(tm, c){
  return Object.assign({}, c, { n: undefined, h0: undefined, cl: (c.cl || []).map(x => Object.assign({ n: x.id === tm.id ? tm.naam : x.n, t: x.t }, x.h ? { h: 1 } : {}, x.id === tm.id ? { jij: 1 } : {})) });
}
/* ---------- (v780) de spelerskaart met terugwerkende kracht ----------
   De liga bewaart elke gespeelde wedstrijd als wed:<dag>:<div>:<m> (sinds v481, nooit opgeruimd). Bij de namen in sim.elf en sim.bank
   staan geen spelerId's; wie meespeelde zijn de basisspelers en de invallers uit de wissels. carVanWed geeft per kant (thuis, uit)
   null (computerclub, of een wedstrijd die niet telt) of { id: club, n: clubnaam, t: tijdstip, tg: tegenstander,
   rij: { naam: [cijfer, goals, assists, geel, rood] } }, met dezelfde regels als spelerCijfers. Oefenwedstrijden (owed:),
   het vriendentoernooi en de oefenwedstrijd tegen een vrije club tellen niet mee, net als in carNa. */
export function carVanWed(wd){
  const sim = wd && wd.sim;
  if (!sim || !sim.score || !Array.isArray(wd.ids) || wd.vrij || wd.vriend || wd.oefen) return null;
  const kop = [wd.thuis || {}, wd.uit || {}], mom = sim.momenten || [];
  const namen = [0, 1].map(k => ((sim.elf && sim.elf[k]) || []).map(s => s.naam));
  const inval = [0, 1].map(k => { const l = []; mom.forEach(m => { if (m.s === "wissel" && m.k === k && m.in && namen[k].indexOf(m.in) < 0 && l.indexOf(m.in) < 0) l.push(m.in); }); return l; });
  /* de positie van een invaller: van de bank (sinds v740), anders die van de plek waar hij inviel */
  const club = [0, 1].map(k => ({ naam: kop[k].naam, bank: inval[k].map(nm => {
    const bk = ((sim.bank && sim.bank[k]) || []).filter(x => x.naam === nm)[0], m = mom.filter(x => x.s === "wissel" && x.k === k && x.in === nm)[0], pl = m && sim.elf && sim.elf[k] && sim.elf[k][m.sp];
    return { id: nm, naam: nm, pos: bk && bk.pos ? bk.pos : pl && pl.pos ? pl.pos : "MID" };
  }) }));
  const gesp = [0, 1].map(k => { const g = {}; namen[k].concat(inval[k]).forEach(n => { g[n] = 1; }); return g; });
  const cf = Object.values(wedstrijdCijfers(Object.assign({}, sim, { gespeeld: gesp }), club[0], club[1], true));
  return [0, 1].map(k => {
    if (kop[k].bot || !wd.ids[k]) return null;
    const rij = {};
    Object.keys(gesp[k]).forEach(n => { rij[n] = [0, 0, 0, 0, 0]; });
    cf.forEach(x => { const r = x.k === k && rij[x.naam]; if (r){ r[0] = cijferVan(x); r[1] = x.g; r[2] = x.a; } });
    /* kaarten: elke gele kaart telt (ook de eerste van twee keer geel), rood hooguit een keer; gelijk aan spelerCijfers */
    mom.forEach(m => { const r = m.k === k && rij[m.naam]; if (!r) return; if (m.s === "geel") r[3]++; else if (m.s === "rood") r[4] = 1; });
    return { id: String(wd.ids[k]), n: String(kop[k].naam || "").slice(0, 30), t: +wd.gespeeld || 0, tg: String(kop[1 - k].naam || "").slice(0, 30), rij };
  });
}
/* de clubs van een speler op volgorde: [club, eerste wedstrijd, laatste wedstrijd] per periode. Speelt dezelfde naam op hetzelfde
   moment bij twee clubs, dan zijn het twee verschillende spelers: geeft false. */
export function carPeriode(sg, id, t){
  let i = -1; for (let j = 0; j < sg.length; j++) if (sg[j][1] <= t) i = j;
  if (i >= 0 && t <= sg[i][2]) return sg[i][0] === id;
  if (i >= 0 && sg[i][0] === id){ sg[i][2] = t; return true; }
  if (sg[i + 1] && sg[i + 1][0] === id){ sg[i + 1][1] = t; return true; }
  sg.splice(i + 1, 0, [id, t, t]); return true;
}
/* een wedstrijd (uit carVanWed) bij de herbouw optellen. e: { pc: { club: { n, nt, v, w, g, a, ge, ro, c, cn, b } }, sg: perioden, dub?: 1 } */
export function carHerbouwTel(e, d, nm){
  const r = d.rij[nm], p = e.pc[d.id] = e.pc[d.id] || { n: d.n, nt: 0, v: d.t, w: 0, g: 0, a: 0, ge: 0, ro: 0, c: 0, cn: 0 };
  if (d.t >= p.nt){ p.n = d.n; p.nt = d.t; }
  if (d.t < p.v) p.v = d.t;
  p.w++; p.g += r[1]; p.a += r[2]; p.ge += r[3]; p.ro += r[4];
  if (r[0] > 0){ p.c += Math.round(r[0] * 10); p.cn++; if (!p.b || r[0] > p.b.c) p.b = { c: r[0], t: d.t, tg: d.tg }; }
  if (!e.dub && (!carPeriode(e.sg, d.id, d.t) || e.sg.length > 24)){ e.dub = 1; e.sg = []; }
}
/* de herbouwde kaart van speler s bij club tm. e: wat de liga over zijn naam vond (of null), T0: tot en met wanneer de herbouw telde.
   Alles tot T0 komt uit de herbouw (de oude tellingen vervallen, dus niets dubbel); wat de club na T0 zelf telde (car.n) komt erbij.
   Doelpunten uit de clubrecords die niet in een bewaarde wedstrijd zitten, blijven staan als og.
   e.dub: er zijn twee spelers met deze naam (tegelijk gespeeld, of de liga ziet hem nu ook bij een andere club). Dan tellen alleen de duels
   van deze club, van de clubs waar deze speler volgens zijn eigen kaart echt speelde (gekocht of gehuurd) en van clubs die hem huurden voor
   de kaart dat bijhield (e.ook, zie carHuurclubs), nooit die van de naamgenoot. */
export function carHerbouwd(tm, s, e, T0){
  const oud = carSchoon(s.car), n = oud.n || {}, id = String(tm.id || ""), uit = { w: 0, g: 0, a: 0, ge: 0, ro: 0, c: 0, cn: 0, cl: [] };
  let pc = (e && e.pc) || {};
  if (e && e.dub){ const eigen = {}; [id].concat(oud.cl.map(x => x.id), e.ook || []).forEach(k => { if (pc[k]) eigen[k] = pc[k]; }); pc = eigen; }
  Object.keys(pc).map(k => pc[k]).concat([n]).forEach(q => {
    CAR_VELD.forEach(k => { uit[k] += Math.max(0, Math.floor(+q[k] || 0)); });
    if (q.b && +q.b.c > 0 && (!uit.b || +q.b.c > uit.b.c)) uit.b = { c: +q.b.c, t: +q.b.t || 0, tg: String(q.b.tg || "") };
  });
  /* de clubs: de perioden uit de wedstrijden, aangevuld met de overgangen die de kaart sinds v779 zelf bijhield (met huur) */
  const rij = [];
  if (e && (!e.dub || (e.sg || []).length)) (e.sg || []).forEach(x => { if (pc[x[0]]) rij.push({ id: x[0], n: pc[x[0]].n, t: x[1] }); });
  else Object.keys(pc).forEach(k => { rij.push({ id: k, n: pc[k].n, t: pc[k].v || 0 }); });
  oud.cl.forEach(x => { if (x.t > 0) rij.push(Object.assign({ id: x.id, n: x.n, t: x.t, e: 1 }, x.h ? { h: 1 } : {})); });
  rij.sort((a, b) => a.t - b.t || (b.e || 0) - (a.e || 0));
  rij.forEach(x => { const l = uit.cl[uit.cl.length - 1]; if (l && l.id === x.id){ if (x.h) l.h = 1; return; } uit.cl.push(Object.assign({ id: x.id, n: x.n, t: x.t }, x.h ? { h: 1 } : {})); });
  if (!uit.cl.length) uit.cl = oud.cl.map(x => Object.assign({}, x));
  const l = uit.cl[uit.cl.length - 1];
  if (l && l.id === id){ if (s.huur) l.h = 1; else delete l.h; }
  else uit.cl.push(Object.assign({ id, n: String(tm.naam || "").slice(0, 30), t: 0 }, s.huur ? { h: 1 } : {}));
  const rec = (tm.rec && tm.rec.goals) || (tm.dit && tm.dit.goals) || {}, gHier = pc[id] ? Math.floor(+pc[id].g || 0) : 0;
  const og = Math.max(0, Math.floor(+rec[s.naam] || 0) - gHier - Math.floor(+n.g || 0));
  if (og){ uit.g += og; uit.og = og; }
  uit.hv = Math.max(1, Math.floor(+T0 || 0)); if (oud.ej) uit.ej = oud.ej;
  uit.h0 = {}; CAR_VELD.forEach(k => { uit.h0[k] = Math.max(0, uit[k] - Math.max(0, Math.floor(+n[k] || 0))); });
  return carSchoon(uit);
}
/* de kaart van een nieuw jeugdtalent of een startspeler van een nieuwe club: leeg, en meteen als herbouwd gemerkt (hv, h0). Zo krijgt hij later nooit de duels van een naamgenoot */
export function carNieuw(tm, t){
  const c = carNaar(null, tm, t); c.hv = Math.max(1, Math.floor(t || Date.now())); c.h0 = {}; CAR_VELD.forEach(k => { c.h0[k] = 0; });
  return c;
}
/* Welke andere clubs kunnen deze speler gehuurd hebben? Huur van voor v779 staat niet op de kaart. Speelde de naam bij club id, dan bij een
   ander en daarna weer bij id, dan was hij verhuurd. Ook de club waar hij speelde toen een huur van id afliep (huurT: tijdstippen uit
   lg.huurOud). Twijfel telt mee: een te volle kaart is minder erg dan een kwijtgeraakte. */
export function carHuurclubs(e, id, huurT){
  const sg = (e && !e.dub && e.sg) || [], uit = new Set(), eigen = sg.map((x, i) => x[0] === id ? i : -1).filter(i => i >= 0);
  if (eigen.length) for (let i = eigen[0]; i < eigen[eigen.length - 1]; i++) if (sg[i][0] !== id) uit.add(sg[i][0]);
  (huurT || []).forEach(t => { const l = sg.filter(x => x[0] !== id && x[1] <= t).pop(); if (l) uit.add(l[0]); });
  return Array.from(uit);
}
/* Staat vast dat deze speler bij deze club begon? Het id van een startspeler komt uit het id van de club. Een talent heeft een los id, maar
   zijn naam en positie volgen uit de club, het seizoen en het nummer. Een speler van de markt houdt het id van de verkoper en valt dus af. */
export function carBegonHier(tm, s){
  const id = String(s.id || ""), club = String(tm.id || "");
  if (s.huur || s.legende || !club) return false;
  if (C.startSelectie(club + ":start", 56).some(x => x.id === id)) return true;
  if (!/^j.{7}$/.test(id)) return false;
  for (let sz = 1; sz <= Math.min(40, +tm.seizoen || 1); sz++) for (let i = 0; i < R.jeugdPerSeizoen; i++){ const x = maakTalent(club + ":jeugd:" + sz + ":" + i, {}); if (x.naam === s.naam && x.rol === s.rol) return true; }
  return false;
}
/* Eenmalig herstel van een kaart die bij de herbouw de duels van een naamgenoot kreeg. Alleen als het zeker is: de speler begon bij deze club,
   en de andere club speelde al zijn duels met die naam voordat deze club bestond. Bij elke twijfel blijft de kaart zoals hij is.
   carVreemd kijkt eerst of er iets te herstellen kan zijn, zodat de liga niet voor niets gevraagd wordt. */
export function carVreemd(tm, s){
  const c = s.car, g = +tm.gemaakt || 0;
  if (!g || !c || !c.hv || !c.h0 || !(c.cl || []).some(x => x.id !== String(tm.id || "") && !x.h && x.t > 0 && x.t < g)) return false;
  return carBegonHier(tm, s);
}
export function carHersteld(tm, s, e, T0){
  const c = carSchoon(s.car), id = String(tm.id || ""), g = +tm.gemaakt || 0, sg = (e && !e.dub && e.sg) || [], n = {};
  if (!c.h0 || c.hv !== Math.max(1, Math.floor(+T0 || 0)) || !sg.length || sg.some(x => x[0] === id && x[1] < g) || !carVreemd(tm, s)) return s.car;
  const weg = Object.keys(e.pc).filter(k => k !== id && !c.cl.some(x => x.id === k && x.h) && sg.some(x => x[0] === k) && sg.every(x => x[0] !== k || x[2] < g));
  /* de kaart moet precies uit deze herbouw komen, anders zit er iets anders in */
  if (!weg.length || Object.keys(e.pc).reduce((a, k) => a + (+e.pc[k].w || 0), 0) !== c.h0.w) return s.car;
  const pc = {}; Object.keys(e.pc).forEach(k => { if (weg.indexOf(k) < 0) pc[k] = e.pc[k]; });
  CAR_VELD.forEach(k => { n[k] = Math.max(0, c[k] - c.h0[k]); });
  if (c.b && c.b.t > c.hv) n.b = c.b;
  return carHerbouwd(tm, Object.assign({}, s, { car: { cl: c.cl.filter(x => weg.indexOf(x.id) < 0), n } }), { pc, sg: sg.filter(x => weg.indexOf(x[0]) < 0) }, T0);
}
/* een leesvraag bij een verslag: het antwoord staat altijd in de tekst van het artikel */
export function leesVraag(a, sim, A, B, zaad){
  const r = C.rng(zaad), tekst = [a.intro || ""].concat(a.tekst || []).join(" "), kandidaten = [];
  const schud = l => { const x = l.slice(); for (let i = x.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), h = x[i]; x[i] = x[j]; x[j] = h; } return x; };
  const getallen = (n, min) => { const s = new Set([n]); [1, -1, 2, -2, 3].forEach(d => { if (s.size < 4 && n + d >= (min || 0)) s.add(n + d); }); return Array.from(s); };
  const namen = [].concat((sim.elf && sim.elf[0] || []).map(s => s.naam), (sim.elf && sim.elf[1] || []).map(s => s.naam));
  const goals = (sim.momenten || []).filter(x => x.s === "goal");
  if (goals.length && tekst.indexOf(goals[0].naam) >= 0){
    const fout = schud(namen.filter(n => n !== goals[0].naam && tekst.indexOf(n) >= 0)).concat(schud(namen.filter(n => n !== goals[0].naam && tekst.indexOf(n) < 0)));
    if (fout.length >= 2) kandidaten.push({ v: "Wie maakte het eerste doelpunt?", goed: goals[0].naam, o: fout.slice(0, 3) });
  }
  const tw = tekst.match(/Er zaten ([\d.]+) toeschouwers/);
  if (tw){ const n = +tw[1].replace(/\./g, ""), f = [0.7, 0.85, 1.25, 1.5].map(x => Math.round(n * x / 10) * 10).filter(x => x !== n); kandidaten.push({ v: "Hoeveel toeschouwers zaten er op de tribune?", goed: String(n), o: schud(f).slice(0, 3).map(String) }); }
  [A, B].forEach(c => {
    const i = tekst.indexOf(c.naam + " schoot "); if (i < 0) return;
    const m = tekst.slice(i + c.naam.length).match(/^ schoot (\d+) keer op doel/); if (!m) return;
    const n = +m[1]; kandidaten.push({ v: "Hoe vaak schoot " + c.naam + " op doel?", goed: String(n), o: getallen(n).filter(x => x !== n).slice(0, 3).map(String) });
  });
  const rood = tekst.match(/([^.]+?) \(([^)]+)\) kreeg in minuut (\d+) rood/);
  if (rood){ const m = +rood[3]; kandidaten.push({ v: "In welke minuut kreeg " + rood[1].trim() + " rood?", goed: String(m), o: schud([m - 12, m + 9, m - 4, m + 15].filter(x => x > 0 && x <= 90 && x !== m)).slice(0, 3).map(String) }); }
  const as = goals.find(g => passer(g) && tekst.indexOf(g.asNaam) >= 0 && tekst.indexOf(g.naam) >= 0);
  if (as){ const fout = schud(namen.filter(n => n !== as.asNaam && n !== as.naam)); if (fout.length >= 3) kandidaten.push({ v: "Wie gaf de pass bij het doelpunt van " + as.naam + "?", goed: as.asNaam, o: fout.slice(0, 3) }); }
  const s = a.score || sim.score;
  if (!kandidaten.length && s){ const goed = s[0] + "-" + s[1], f = [s[1] + "-" + s[0], (s[0] + 1) + "-" + s[1], s[0] + "-" + (s[1] + 1)].filter(x => x !== goed); kandidaten.push({ v: "Hoe eindigde de wedstrijd?", goed, o: f }); }
  const k = kandidaten.filter(x => x.o.length >= 2);
  if (!k.length) return null;
  const q = kies(r, k), opties = schud([q.goed].concat(q.o.slice(0, 3)));
  return { v: q.v, o: opties, g: opties.indexOf(q.goed) };
}
/* (2.2) een leesvraag die je niet zonder lezen kunt beantwoorden. Naast het stuk staan de makers van de goals (op de lijn), de goal van het filmpje
   met de pass en de minuut, het totaal aantal schoten, de toeschouwers en de man van de wedstrijd. Daar vraagt de krant dus niet naar, en ook
   niet naar iets uit de kop. De foute antwoorden komen zoveel mogelijk uit het stuk zelf: wie maar half leest, trapt erin. Per soort hoogstens
   een kans, zodat het niet steeds over dezelfde soort gaat. aantal: zoveel clubs telt de divisie, zodat er geen plek staat die niet bestaat.
   h in het antwoord: de alinea met het bewijs (0 = de inleiding), voor de hulp na een fout antwoord. zonderAntwoord houdt hem achter */
export function leesVraagTekst(a, sim, A, B, zaad, aantal){
  const r = C.rng(zaad), tekst = [a.intro || ""].concat(a.tekst || []).join(" "), goals = (sim.momenten || []).filter(x => x.s === "goal" && x.stand), soorten = [], bij = l => { l = l.filter(Boolean); if (l.length) soorten.push(l); };
  const kop = " " + [a.kop || "", (a.foto || {}).bij || ""].join(" ").toLowerCase() + " ", inKop = x => new RegExp("[^a-z0-9]" + String(x).toLowerCase().replace(/[^a-z0-9 ]/g, "\\$&") + "[^a-z0-9]").test(kop), getalInKop = n => inKop(n) || inKop(telwoord(n)) || (n === 1 && inKop("e\u00e9n")) || (n === 1 && /\u00e9\u00e9n/.test(kop));
  const schud = l => { const x = l.slice(); for (let i = x.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), h = x[i]; x[i] = x[j]; x[j] = h; } return x; };
  const alineas = [a.intro || ""].concat(a.tekst || []), waar = z => alineas.findIndex(t => typeof z === "string" ? String(t).indexOf(z) >= 0 : z.test(t)), vast = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /* goed: het goede getal, eerst: getallen uit het stuk of uit de cijfers ernaast, daarna wat er vlakbij ligt, binnen min en max */
  const getal = (v, goed, eerst, min, max) => { const o = []; eerst.filter(n => !getalInKop(n)).concat(schud([goed + 1, goed - 1, goed + 2]), [goed + 3, goed + 4, goed - 2, goed - 3]).forEach(n => { if (o.length < 3 && n >= min && !(n > max) && n !== goed && o.indexOf(n) < 0) o.push(n); }); return { v, goed: String(goed), o: o.map(String) }; };
  /* hoe vaak op doel: het totaal aantal schoten staat ernaast en is dus een goed fout antwoord */
  const opDoel = [A, B].map(c => { const i = tekst.indexOf(c.naam + " schoot "), m = i < 0 ? null : tekst.slice(i + c.naam.length).match(/^ schoot (\d+) keer op doel/); return m ? +m[1] : -1; });
  if (opDoel[1] < 0){ const m = tekst.match(/ schoot \d+ keer op doel, (.+?) (\d+) keer\./); if (m && m[1] === B.naam) opDoel[1] = +m[2]; }
  const schoten = [A, B].map((c, k) => opDoel[k] < 0 ? null : Object.assign(getal("Hoe vaak schoot " + c.naam + " op doel?", opDoel[k], [opDoel[1 - k], (sim.schoten || [])[k]].filter(x => x >= 0 && x != null), 0), { kop: getalInKop(opDoel[k]), h: waar(" keer op doel") }));
  bij(schoten.filter(x => x && !x.kop));
  /* de ranglijst na deze wedstrijd */
  const plekken = [A, B].map(c => { const i = [" stijgt " + c.naam + " naar plek ", c.naam + " zakt naar plek "].map(z => { const j = tekst.indexOf(z); return j < 0 ? 0 : parseInt(tekst.slice(j + z.length), 10) || 0; }); return i[0] || i[1]; });
  bij([A, B].map((c, k) => plekken[k] && Object.assign(getal("Op welke plek staat " + c.naam + " na deze wedstrijd?", plekken[k], [plekken[1 - k]].filter(Boolean), 1, Math.max(aantal || 0, plekken[0], plekken[1])), { h: waar(c.naam + " zakt naar plek " + plekken[k] + ".") >= 0 ? waar(c.naam + " zakt naar plek " + plekken[k] + ".") : waar(" stijgt " + c.naam + " naar plek " + plekken[k] + ".") })));
  const kopl = [A, B].map(c => tekst.indexOf(c.naam + " blijft koploper") >= 0 ? [c.naam, "blijft koploper"] : tekst.indexOf(c.naam + " is de nieuwe koploper") >= 0 ? [c.naam, "is de nieuwe koploper"] : null).filter(Boolean)[0];
  if (kopl && !/koploper/.test(kop)) bij([{ v: "Wat betekent deze uitslag voor " + kopl[0] + "?", goed: kopl[0] + " " + kopl[1], o: [kopl[0] + " " + (kopl[1] === "blijft koploper" ? "is de nieuwe koploper" : "blijft koploper"), kopl[0] + " is geen koploper meer"], h: waar(kopl.join(" ")) }]);
  const rij = tekst.match(/Het is de (\S+) zege op rij voor /), nr = rij ? RANG.indexOf(rij[1]) : -1;
  if (nr > 0 && !/op rij/.test(kop)) bij([{ v: "De hoeveelste zege op rij is dit voor " + (sim.score[0] > sim.score[1] ? A : B).naam + "?", goed: "de " + RANG[nr], o: schud([nr - 1, nr + 1, nr + 2].filter(x => x > 1 && x <= 10)).map(x => "de " + RANG[x]), h: waar(rij[0]) }]);
  const rood = (sim.momenten || []).filter(x => x.s === "rood" && tekst.indexOf(x.naam + " (" + [A, B][x.k].naam + ") kreeg in minuut " + x.m + " rood") >= 0)[0];
  if (rood){ const m = rood.m, uit = goals.map(g => g.m).filter((x, i, l) => x !== m && l.indexOf(x) === i && tekst.indexOf("inuut " + x) >= 0); bij([{ v: "In welke minuut kreeg " + rood.naam + " rood?", goed: String(m), o: schud(uit).concat(schud([m - 12, m + 9, m - 4, m + 15].filter(x => x > 0 && x <= 90 && x !== m && uit.indexOf(x) < 0))).slice(0, 3).map(String), h: waar(") kreeg in minuut " + m + " rood") }]); }
  /* een goal die niet in het filmpje zit, van iemand die er maar een maakte */
  const f = a.film || {}, los = goals.filter(g => !(f.s === "goal" && f.m === g.m && f.naam === g.naam) && goals.filter(x => x.naam === g.naam).length === 1 && tekst.indexOf(g.naam) >= 0);
  const namen = [0, 1].reduce((l, k) => l.concat(((sim.elf || [])[k] || []).map(s => s.naam)), []).filter((n, i, l) => l.indexOf(n) === i), inStuk = namen.filter(n => tekst.indexOf(n) >= 0), mv = (a.mvdw || {}).naam;
  /* de pass moet echt bij deze goal in het stuk staan: "... na een pass van" */
  const pas = g => waar(new RegExp(vast(g.naam) + ".{0,160}? (?:assist|pass) van " + vast(g.asNaam)));
  bij(los.filter(g => passer(g) && g.asNaam !== mv && !inKop(g.asNaam) && pas(g) >= 0).map(g => { const fout = schud(inStuk.filter(n => n !== g.asNaam && n !== g.naam)).concat(schud(((sim.elf || [])[g.k] || []).map(s => s.naam).filter(n => n !== g.asNaam && n !== g.naam && inStuk.indexOf(n) < 0))); return { v: "Wie gaf de pass bij het doelpunt van " + g.naam + "?", goed: g.asNaam, o: fout.slice(0, 3), h: pas(g) }; }));
  /* het verhaal zelf: de ruststand, wie de paal raakte en wie er redde */
  const R = goals.filter(g => g.m <= 45).reduce((q, g) => g.stand, [0, 0]).join("-"), eind = sim.score.join("-"), bijRust = goals.length ? waar(new RegExp("(?:[Rr]ust|[Pp]auze|[Hh]alverwege)[^0-9]{0,60}" + R + "(?!\\d)|(?:^|[^\\d-])" + R + " bij rust")) : -1;
  if (bijRust >= 0 && !inKop(R)) bij([{ v: "Hoe stond het bij rust?", goed: R, o: [eind].concat(schud([R.split("-").reverse().join("-"), "0-0", "1-0", "0-1", "1-1", "2-1"])).filter((x, i, l) => x !== R && l.indexOf(x) === i && !(x !== eind && inKop(x))).slice(0, 3), h: bijRust }]);
  const anders = (goed, wie) => schud(inStuk.filter(n => n !== goed && n !== wie)).concat(schud(namen.filter(n => n !== goed && n !== wie && inStuk.indexOf(n) < 0))).slice(0, 3);
  const geraakt = (sim.momenten || []).filter(x => x.extra).map(x => x.naam), hout = (sim.momenten || []).filter(x => (x.extra === "paal" || x.extra === "lat") && x.naam && waar(new RegExp(vast(x.naam) + "[^]{0,90}? " + x.extra + "|" + x.extra + "[^]{0,60}?" + vast(x.naam))) >= 0);
  if (hout.length === 1 && !inKop(hout[0].naam)) bij([{ v: "Wie raakte de " + hout[0].extra + "?", goed: hout[0].naam, o: anders(hout[0].naam, "").filter(n => geraakt.indexOf(n) < 0), h: waar(new RegExp(vast(hout[0].naam) + "[^]{0,90}? " + hout[0].extra + "|" + hout[0].extra + "[^]{0,60}?" + vast(hout[0].naam))) }]);
  const keeper = k => (((sim.elf || [])[k] || []).filter(s => s.pos === "KEE")[0] || {}).naam, red = (sim.momenten || []).filter(x => x.s === "redding" && x.naam && keeper(1 - x.k) && !goals.some(g => g.naam === x.naam) && !inKop(keeper(1 - x.k))).map(x => { const K = keeper(1 - x.k), h = waar(new RegExp("eeper " + vast(K) + "[^]{0,90}?" + vast(x.naam) + "|" + vast(x.naam) + "[^]{0,90}?eeper " + vast(K))); return h < 0 || K === mv ? null : { v: "Welke keeper stopte een bal van " + x.naam + "?", goed: K, o: [keeper(x.k)].filter(Boolean).concat(anders(K, x.naam).filter(n => n !== keeper(x.k))).slice(0, 3), h }; });
  bij(red);
  const HOE = [["na een hoekschop", "hoek"], ["uit een strafschop", "pen"], ["uit een vrije trap", "vrij"], ["met een schot van heel ver", ""]];
  bij(los.filter(g => /^(hoek|pen|vrij)$/.test(g.sh || "")).map(g => { const i = tekst.indexOf(g.naam), z = i < 0 ? "" : tekst.slice(i).split(".")[0]; /* een kopbal is "na een vrije trap": hij nam hem niet zelf */
    return !/hoekschop|strafschop|vrije trap/.test(z) ? null : { v: "Hoe maakte " + g.naam + " zijn doelpunt?", goed: g.sh === "vrij" && /na een vrije trap/.test(z) ? "na een vrije trap" : HOE.filter(x => x[1] === g.sh)[0][0], o: schud(HOE.filter(x => x[1] !== g.sh).map(x => x[0])), h: waar(g.naam) }; }));
  let k = soorten.map(l => l.filter(x => x.o.length >= 2)).filter(l => l.length);
  /* de schoten staan in elk stuk: zijn er ook andere vragen, dan komen die vaker aan de beurt */
  if (k.length > 1 && /^Hoe vaak schoot /.test(k[0][0].v) && r() < 0.9) k = k.slice(1);
  if (!k.length) k = [schoten.filter(Boolean)].filter(l => l.length);
  if (!k.length) return null;
  const q = kies(r, kies(r, k)), opties = schud([q.goed].concat(q.o.slice(0, 3)));
  return Object.assign({ v: q.v, o: opties, g: opties.indexOf(q.goed) }, q.h >= 0 ? { h: q.h } : {});
}
/* (v748) de alinea waar het antwoord staat, als hulp na een fout antwoord (0 = de inleiding), of -1. Weet de vraag het zelf (h), dan die.
   Anders de alinea met de meeste woorden uit het goede antwoord; een getal telt alleen als heel getal, dus 2 niet in 21. Bij gelijke stand
   de alinea met de meeste woorden uit de vraag: "schoot ... op doel" wint van een 2 in een tussenstand */
export function hintAlinea(a){
  const lv = a.lv, alineas = [a.intro].concat(a.tekst || []); if (lv.h >= 0 && lv.h < alineas.length) return lv.h;
  const woorden = t => String(t || "").toLowerCase().match(/[a-z\u00c0-\u017f]{4,}|\d+/g) || [], goed = woorden(lv.o[lv.g]), vraag = woorden(lv.v);
  let hint = -1, best = 0;
  alineas.forEach((t, i) => { const tk = String(t || "").toLowerCase(), heel = woorden(t), raak = w => /^\d/.test(w) ? heel.indexOf(w) >= 0 : tk.indexOf(w) >= 0, n = goed.filter(raak).length, p = n + vraag.filter(raak).length / 1000; if (n && p > best){ best = p; hint = i; } });
  return hint;
}
/* het mooiste moment van een week: een doelpunt van ver, een vrije trap, een late gelijkmaker of winnaar */
export function besteMoment(lijst){
  let best = null;
  for (const w of lijst){
    for (const x of (w.sim.momenten || [])){
      if (x.s !== "goal" || !x.pad || x.pad.length < 2) continue;
      const { punt, ver } = momentPunt(x);
      if (!best || punt > best.punt) best = { punt, x, w, ver };
    }
  }
  return best;
}
export function schrijfFotoWeek(best, div, zaad){
  const r = C.rng(zaad), x = best.x, w = best.w, A = w.A, B = w.B, wie = [A, B][x.k], tegen = [B, A][x.k];
  const waarom = x.sh === "vrij" ? kies(r, ["een vrije trap die precies in de kruising viel", "een vrije trap waar de keeper niet bij kon"]) : x.sh === "hoek" ? "een kopbal na een hoekschop" : best.ver >= 22 ? kies(r, ["een schot van heel ver", "een knal van buiten de zestien"]) : passer(x) ? "een mooie aanval met een pass van " + x.asNaam : kies(r, ["een slim afgerond doelpunt", "een doelpunt uit het niets"]);
  const laat = x.m >= 85 ? kies(r, [" En dat in de slotfase.", " Het viel pas in de laatste minuten."]) : "";
  return { soort: "fotoweek", kop: kies(r, ["Foto van de week: " + x.naam + " tegen " + tegen.naam, "Het moment van de week: " + x.naam, x.naam + " maakt het mooiste doelpunt van de week"]),
    intro: "De foto van de week komt uit " + A.naam + " tegen " + B.naam + " (" + w.sim.score[0] + "-" + w.sim.score[1] + "). In minuut " + x.m + " maakte " + x.naam + " van " + wie.naam + " er " + x.stand[0] + "-" + x.stand[1] + " van, met " + waarom + "." + laat,
    tekst: [], clubs: [kopVan(A), kopVan(B)], score: w.sim.score.slice(), wed: { dag: w.dag, div, m: w.m },
    film: { m: x.m, k: x.k, s: "goal", sh: x.sh || "", naam: x.naam, asNaam: passer(x), stand: x.stand.slice(), pad: x.pad.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]) } };
}
/* de column van oud-trainer Toon Kraak: een eigen mening over de stand, de vorm, de aanval en de verdediging */
/* ---------- drie leesrubrieken (v689): de regel uitgelegd, ingezonden brieven en het gerucht. Elk met een leesvraag
   die een andere vaardigheid oefent: een instructie volgen, een argument herkennen, zeker en onzeker onderscheiden. ---------- */
function schudVraag(r, v, goed, fout){
  const o = [goed].concat(fout).map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return { v, o, g: o.indexOf(goed) };
}
const LEESREGELS = [
  { kop: "De regel uitgelegd: buitenspel",
    intro: "De krant legt geregeld een regel uit. Deze keer: wanneer sta je buitenspel?",
    tekst: ["Een aanvaller staat buitenspel als hij op het moment van de pass dichter bij het doel staat dan de bal en dan de op een na laatste tegenstander. Meestal is dat de laatste verdediger, want de keeper staat daar nog achter.",
      "Het gaat om het moment waarop de bal wordt gespeeld, niet om het moment waarop hij aankomt. Wie pas na de pass voorbij de verdediger rent, staat dus niet buitenspel.",
      "Op je eigen helft kun je nooit buitenspel staan. In de herhaling zie je bij buitenspel een gele lijn bij de laatste verdediger: de aanvaller staat daar dan net voorbij."],
    lv: ["Op welk moment telt of een speler buitenspel staat?", "Op het moment dat de bal wordt gespeeld", ["Op het moment dat de bal aankomt", "Op het moment dat de speler schiet"]] },
  { kop: "De regel uitgelegd: gele kaarten",
    intro: "De krant legt geregeld een regel uit. Deze keer: wat gebeurt er met gele kaarten?",
    tekst: ["Een gele kaart is een waarschuwing van de scheidsrechter. De speler mag gewoon doorspelen.",
      "Toch tellen gele kaarten mee. Wie in een seizoen " + R.geelSchorsing + " gele kaarten verzamelt, is daarna geschorst en kan een wedstrijd niet meedoen.",
      "Kijk daarom voor elke wedstrijd naar je opstelling. Staat er een geschorste speler in je basis, dan meldt het clubhuis dat bij Wat nu?"],
    lv: ["Na hoeveel gele kaarten in een seizoen is een speler geschorst?", "Na " + R.geelSchorsing, ["Na " + (R.geelSchorsing - 2), "Na " + (R.geelSchorsing + 3)]] },
  { kop: "De regel uitgelegd: strafschoppen in de beker",
    intro: "De krant legt geregeld een regel uit. Deze keer: wanneer komen er strafschoppen?",
    tekst: ["In de competitie mag een wedstrijd gelijk eindigen. Beide clubs krijgen dan een punt.",
      "In de knock-out van de beker moet er altijd een winnaar zijn, want maar een van de twee clubs gaat door. Staat het na negentig minuten gelijk, dan volgen er strafschoppen.",
      "De ploegen nemen om de beurt een strafschop, tot er een winnaar is. In de uitslag staat dat als ns: na strafschoppen."],
    lv: ["Wanneer worden er strafschoppen genomen?", "Bij een gelijkspel in de knock-out van de beker", ["Bij elk gelijkspel in de competitie", "Als een ploeg een rode kaart krijgt"]] },
  { kop: "De regel uitgelegd: fitheid",
    intro: "De krant legt geregeld een regel uit. Deze keer: waarom worden spelers moe?",
    tekst: ["Een wedstrijd kost fitheid. Hoe meer minuten een speler maakt, hoe vermoeider hij daarna is.",
      "Ook je tactiek telt mee. Een ploeg die hoge druk zet, loopt meer en verliest dus meer fitheid dan een ploeg die rustig afwacht.",
      "Tussen de wedstrijden herstellen spelers vanzelf. Is iemand bij de aftrap nog erg moe, zet dan een frisse speler van de bank in de basis. Het clubhuis waarschuwt je daarvoor."],
    lv: ["Wat kost volgens de tekst extra fitheid?", "Hoge druk zetten", ["Thuis spelen", "Een doelpunt maken"]] },
  { kop: "De regel uitgelegd: thuisvoordeel",
    intro: "De krant legt geregeld een regel uit. Deze keer: waarom speelt een club thuis beter?",
    tekst: ["De club die thuis speelt, heeft een klein voordeel. Het publiek staat achter de ploeg en de spelers kennen het veld.",
      "Hoe groter het stadion, hoe groter dat voordeel. Een club die zijn stadion uitbouwt, helpt daarmee dus ook het elftal.",
      "In het programma zie je per wedstrijd of je thuis of uit speelt. Bij een uitwedstrijd heeft juist je tegenstander het voordeel."],
    lv: ["Waardoor wordt het thuisvoordeel groter?", "Door een groter stadion", ["Door een duurder tenue", "Door meer spelers op de bank"]] }
];
export function schrijfRegel(nr, zaad){
  const x = LEESREGELS[((nr % LEESREGELS.length) + LEESREGELS.length) % LEESREGELS.length], r = C.rng(zaad);
  return { soort: "regel", kop: x.kop, intro: x.intro, tekst: x.tekst.slice(), lv: schudVraag(r, x.lv[0], x.lv[1], x.lv[2]) };
}
/* info: koploper (clubnaam), ronde */
export function schrijfBrieven(nr, info, zaad){
  const r = C.rng(zaad), kop1 = info.koploper || "de koploper";
  const paren = [["Joke de Wit", "Karel Bos"], ["Hennie Kok", "Ruud Smit"], ["Tineke Vos", "Bram Dekker"], ["Wim Jansen", "Ria Mulder"]];
  const [A, B] = paren[((nr % paren.length) + paren.length) % paren.length];
  const lijst = [
    { over: "de VAR", kop: "Brieven: weg met de VAR, of juist niet?",
      a: "De VAR haalt de vreugde uit het voetbal. Je juicht, en een minuut later telt de goal niet. Laat de scheidsrechter op het veld beslissen.",
      b: "Daar ben ik het niet mee eens. Zonder de VAR telt een goal mee die buitenspel was. Dat is pas oneerlijk. Een minuut wachten heb ik graag over voor een eerlijke uitslag.",
      v: "Welk argument gebruikt " + B + " voor de VAR?", goed: "De uitslag wordt er eerlijker van", fout: ["Juichen wordt er leuker van", "De wedstrijd duurt er korter door"] },
    { over: "kopen of opleiden", kop: "Brieven: kopen of zelf opleiden?",
      a: "Clubs kopen veel te snel een dure speler. Een talent uit de eigen jeugd kost niets en wordt elk jaar beter. Heb geduld.",
      b: "Geduld is mooi, maar een talent heeft tijd nodig om goed te worden. Wie nu wil winnen, heeft nu een goede speler nodig. Kopen is dan slimmer, zolang je de munten hebt.",
      v: "Waarom vindt " + B + " kopen slimmer?", goed: "Een talent heeft tijd nodig om goed te worden", fout: ["Een talent kost te veel munten", "Gekochte spelers raken nooit geblesseerd"] },
    { over: "de koploper", kop: "Brieven: is " + kop1 + " al kampioen?",
      a: kop1 + " wordt kampioen, dat ziet iedereen. Wie na " + (info.ronde || 1) + " speelrondes bovenaan staat, staat daar niet toevallig.",
      b: "Niet zo snel. Het seizoen is nog lang. Een paar blessures of een slechte week, en alles ligt weer open. Ik heb vaker een koploper zien struikelen.",
      v: "Wat is het argument van " + B + "?", goed: "Er kan in de rest van het seizoen nog veel gebeuren", fout: ["De koploper heeft te weinig punten", "De koploper speelt te vaak uit"] },
    { over: "hoge druk", kop: "Brieven: hoge druk of rustig afwachten?",
      a: "Hoge druk is het mooiste voetbal dat er is. Je pakt de bal af dicht bij het doel van de tegenstander en krijgt zo meer kansen.",
      b: "Mooi is het zeker, maar hoge druk kost veel fitheid. Halverwege het seizoen zijn je spelers dan op. Ik speel liever rustig en houd een fit elftal.",
      v: "Welk nadeel van hoge druk noemt " + B + "?", goed: "Het kost veel fitheid", fout: ["Het levert weinig kansen op", "Het is saai om naar te kijken"] },
    { over: "zingen op de tribune", kop: "Brieven: moet iedereen zingen op de tribune?",
      a: "Op onze tribune zit de helft stil op zijn telefoon te kijken. Zing mee of blijf thuis! Spelers rennen harder als het stadion lawaai maakt.",
      b: "Ik zit graag stil te kijken. Zo zie ik wie er vrij loopt en waarom een aanval mislukt. Wie schreeuwt, mist de helft van de wedstrijd.",
      v: "Waarom zit " + B + " liever stil?", goed: "Dan ziet hij of zij beter wat er op het veld gebeurt", fout: ["Dan worden de spelers minder zenuwachtig", "Dan is er meer plek op de tribune"] },
    { over: "de aanvoerder", kop: "Brieven: wie verdient de band om de arm?",
      a: "De beste speler moet aanvoerder zijn. Naar hem kijkt iedereen toch al. Wie goals maakt, mag ook de baas zijn.",
      b: "Een aanvoerder moet vooral praten en anderen helpen. De beste speler is soms juist heel stil. Geef de band aan wie de ploeg bij elkaar houdt.",
      v: "Wat moet een aanvoerder volgens " + B + " vooral doen?", goed: "Praten en anderen helpen", fout: ["De meeste goals maken", "Het hardst lopen"] },
    { over: "de bus parkeren", kop: "Brieven: is verdedigen saai?",
      a: "Elf man voor je eigen doel zetten is geen voetbal. Mensen komen voor goals. Een ploeg die alleen verdedigt, maakt een mooie middag kapot.",
      b: "Een kleine club kan van een grote winnen door slim te verdedigen. Dat vind ik juist spannend. Iedere aanval kan de goal zijn, en toch houden ze stand.",
      v: "Waarom vindt " + B + " verdedigen spannend?", goed: "Een kleine club kan zo van een grote winnen", fout: ["Er vallen dan meer goals", "De wedstrijd is dan sneller klaar"] },
    { over: "een groter stadion", kop: "Brieven: eerst een stadion of eerst spelers?",
      a: "Bouw eerst een groter stadion. Meer plaatsen betekent meer supporters, en dus elke thuiswedstrijd meer munten. Die spelers komen later wel.",
      b: "Een groot stadion met een zwak elftal blijft half leeg. Win eerst wedstrijden, dan komen de mensen vanzelf. Bouwen kan daarna nog altijd.",
      v: "Wat moet er volgens " + B + " eerst gebeuren?", goed: "Eerst wedstrijden winnen", fout: ["Eerst meer plaatsen bouwen", "Eerst munten sparen"] },
    { over: "juichen bij een goal", kop: "Brieven: mag je lang juichen na een goal?",
      a: "Een salto, een dansje, een rondje langs het publiek: het kan mij niet lang genoeg duren. Een goal is het mooiste wat er is, dus geniet ervan.",
      b: "Juichen mag, maar hou het kort. Ik zag een ploeg nog dansen terwijl de tegenstander alweer klaarstond. Een minuut later was het gelijk.",
      v: "Waarom wil " + B + " dat het juichen kort duurt?", goed: "De tegenstander kan snel terugslaan", fout: ["Spelers raken geblesseerd door een salto", "Het publiek vindt een dansje niet mooi"] }
  ];
  const x = lijst[((nr % lijst.length) + lijst.length) % lijst.length];
  return { soort: "brieven", kop: x.kop, intro: "Twee lezers, twee meningen. Deze keer gaat het over " + x.over + ".",
    tekst: [A + " schrijft: “" + x.a + "”", B + " reageert: “" + x.b + "”", "Lees beide brieven goed. Een mening wordt pas sterk als er een argument bij staat: een reden waarom de schrijver dat vindt."],
    lv: schudVraag(r, x.v, x.goed, x.fout) };
}
/* info: speler { naam, club, g }; zonder topscorer geen gerucht */
export function schrijfGerucht(nr, info, zaad){
  const s = info.speler; if (!s || !s.naam || !s.club) return null;
  const r = C.rng(zaad), w = [["Naar verluidt", "naar verluidt"], ["Volgens ingewijden", "volgens ingewijden"], ["Het schijnt dat er", "het schijnt"]][((nr % 3) + 3) % 3];
  const wie = info.div === 1 ? "een grote club uit het buitenland" : "een club uit een hogere divisie";
  const begin = w[0] === "Het schijnt dat er" ? "Het schijnt dat er belangstelling is voor " + s.naam + " van " + s.club + ". " + wie.charAt(0).toUpperCase() + wie.slice(1) + " zou de speler volgen."
    : w[0] + " staat " + s.naam + " van " + s.club + " in de belangstelling van " + wie + ".";
  const twee = nr % 2 === 1;
  /* wat er op de tribune verteld wordt: duidelijk een gerucht, met "zou" erin */
  const praat = kies(r, ["Dat zou iemand dicht bij de club hebben verteld.", "Er zou een man met een zonnebril en een notitieboekje op de tribune hebben gezeten. Het regende die dag.", "Een buschauffeur zou het hebben gehoord. Van wie, dat wil hij niet zeggen.", "De vrouw van de kantine zou er meer van weten. Ze geeft alleen antwoord als je ook een broodje koopt.", "Er zou al een shirt met zijn naam klaarliggen. Niemand heeft het gezien."]);
  return { soort: "gerucht", kop: "Gerucht: belangstelling voor " + s.naam + "?", intro: kies(r, ["Op de tribune wordt gefluisterd.", "In de kantine gaat het nergens anders over.", "Iedereen heeft het gehoord, maar niemand weet van wie."]) + " De krant zet op een rij wat zeker is en wat niet.",
    tekst: [begin + " " + praat,
      s.naam + " maakte dit seizoen " + (s.g === 1 ? "1 goal" : s.g + " goals") + ". Dat is een feit: het staat in de lijst van topscorers. Of er echt een bod komt, heeft niemand bevestigd.",
      s.club + " wilde niet reageren. Zolang niemand het bevestigt, blijft het een gerucht. Er is niets beslist."],
    lv: twee ? schudVraag(r, "Aan welke woorden zie je dat de krant het niet zeker weet?", "“" + w[1] + "” en “zou”", ["“dit seizoen” en “goals”", "“feit” en “lijst”"])
      : schudVraag(r, "Weet de krant zeker dat er een bod komt op " + s.naam + "?", "Nee, niemand heeft het bevestigd", ["Ja, de club heeft het bevestigd", "Ja, de speler heeft al getekend"]) };
}
/* de voorbeschouwing van een bekerronde. duels: [{ A, B, groep, div, plek, vorm, poule }]; info: soort (Klassenbeker of
   Kerstbeker), rondeNaam, poule, stap, om, dagwoord. De lijst in de krant is dezelfde als bij de competitie. */
export function schrijfVoorBeker(duels, info, zaad){
  if (!duels || !duels.length) return null;
  const r = C.rng(zaad), n = duels.length, kerst = info.soort === "Kerstbeker", tekst = [];
  const getal = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien"];
  let uur = "12.00"; try { uur = new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "numeric", minute: "2-digit", hour12: false }).format(new Date(info.om)).replace(":", "."); } catch (e){}
  const pt = p => p === 1 ? "1 punt" : p + " punten";
  duels.forEach((x, i) => {
    const A = x.A.naam, B = x.B.naam; let z = "";
    if (kerst && info.poule){
      const pa = x.poule[0] || { p: 0, plek: 0 }, pb = x.poule[1] || { p: 0, plek: 0 };
      z = "Poule " + x.groep + ": " + A + " tegen " + B + ". ";
      if (info.stap === 0) z += "Allebei beginnen op nul, dus een goede start is meteen veel waard.";
      else if (pa.p === pb.p) z += "Ze hebben allebei " + pt(pa.p) + ". De winnaar zet een grote stap.";
      else { const voor = pa.p > pb.p ? [A, pa, B, pb] : [B, pb, A, pa]; z += voor[0] + " heeft " + pt(voor[1].p) + ", " + voor[2] + " " + pt(voor[3].p) + ". " + (info.stap === 2 ? "Het is de laatste poulewedstrijd: voor " + voor[2] + " is dit de laatste kans." : voor[2] + " kan het gat met een zege dichten."); }
    } else if (kerst){
      const pa = x.poule[0], pb = x.poule[1], hoe = (nm, p) => p ? nm + " werd " + (p.plek === 1 ? "eerste" : p.plek === 2 ? "tweede" : p.plek === 3 ? "derde" : p.plek === 4 ? "vierde" : p.plek + "e") + " in poule " + p.naam + " met " + pt(p.p) : "";
      z = A + " tegen " + B + ". " + [hoe(A, pa), hoe(B, pb)].filter(Boolean).join(", ") + (pa || pb ? ". " : "") + "Wie verliest, ligt eruit.";
    } else {
      z = A + " (" + C.divNaam(x.div[0] || 1) + ", plek " + (x.plek[0] || "-") + ") ontvangt " + B + " (" + C.divNaam(x.div[1] || 1) + ", plek " + (x.plek[1] || "-") + "). ";
      if (x.div[0] && x.div[1] && x.div[0] !== x.div[1]){ const hoog = x.div[0] < x.div[1] ? A : B, laag = x.div[0] < x.div[1] ? B : A; z += hoog + " speelt hoger en is op papier de favoriet. " + kies(r, ["Maar in de beker kan " + laag + " stunten.", "Voor " + laag + " is dit de kans om te verrassen.", laag + " heeft niets te verliezen."]); }
      else if (x.plek[0] && x.plek[1] && Math.abs(x.plek[0] - x.plek[1]) >= 5){ const hoog = x.plek[0] < x.plek[1] ? A : B; z += hoog + " staat in de competitie " + Math.abs(x.plek[0] - x.plek[1]) + " plekken hoger. In de beker begint iedereen weer op nul."; }
      else z += kies(r, ["In de competitie ontlopen ze elkaar weinig. Dit kan alle kanten op.", "Twee clubs van hetzelfde niveau: de vorm van de dag beslist."]);
    }
    tekst.push(z);
  });
  if (!(kerst && info.poule)) tekst.push("In de beker is er altijd een winnaar. Staat het na negentig minuten gelijk, dan volgen er strafschoppen.");
  const kop = "De voorbeschouwing van de " + info.soort + ": " + info.rondeNaam;
  const intro = info.dagwoord + " om " + uur + " uur speelt de " + info.soort + " de " + info.rondeNaam + ". " + (n === 1 ? "Een wedstrijd met een club uit deze divisie." : "De " + (getal[n] || n) + " wedstrijden met clubs uit deze divisie op een rij.");
  const e = duels[0];
  return { soort: "voorbeschouwing", alle: true, beker: info.soort, rondeNaam: info.rondeNaam, kop, intro, tekst, om: info.om,
    clubs: [kopVan(e.A), kopVan(e.B)], vorm: e.vorm, plekken: e.plek,
    duels: duels.map(x => ({ clubs: [kopVan(x.A), kopVan(x.B)], plekken: kerst ? (info.poule && info.stap === 0 ? [0, 0] : [(x.poule[0] || {}).plek || 0, (x.poule[1] || {}).plek || 0]) : x.plek, vorm: x.vorm, derby: false, label: x.groep ? "poule " + x.groep : "" })) };
}
export function schrijfColumn(div, rijen, zaad){
  const r = C.rng(zaad), dn = C.divNaam(div), alin = [];
  if (rijen.length < 4 || !rijen.some(x => x.g > 0)) return null;
  const st = rijen.slice().sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv);
  const kop1 = st[0], twee = st[1], gat = kop1.p - twee.p;
  const reeks = v => { v = String(v || ""); const l = v.slice(-1); let n = 0; for (let i = v.length - 1; i >= 0 && v[i] === l; i--) n++; return { l, n }; };
  let kop = "";
  alin.push(kies(r, ["Veertig jaar heb ik langs de lijn gestaan, en nog steeds verrast de " + dn + " me elke week.", "Elke week zit ik op mijn vaste plek op de tribune van de " + dn + ". En wat ik deze week zag, moet ik even kwijt.", "Mensen vragen me vaak of ik het trainersvak mis. Na een week als deze in de " + dn + ": ja, een beetje.",
    "Mijn vrouw zegt dat ik te veel over de " + dn + " praat. Dus schrijf ik het maar op.", "Mijn koffie werd deze week drie keer koud. Dat krijg je met de " + dn + ".", "Vroeger had ik een fluitje en een grote mond. Nu heb ik alleen nog deze column over de " + dn + ".", "Bij de bakker vroegen ze me wie er wint in de " + dn + ". Ik stond er een halfuur."]));
  if (gat >= 4){ alin.push(kop1.naam + " staat bovenaan met " + gat + " punten voorsprong. " + kies(r, ["Als je het mij vraagt, is dat gat niet meer te dichten.", "Daar moet iemand anders een heel goede reeks voor neerzetten. Ik zie het nog niet gebeuren."])); kop = kies(r, ["Toon Kraak: 'Niemand houdt " + kop1.naam + " nog tegen'", "Kraak ziet " + kop1.naam + " al met de schaal"]); }
  else if (gat <= 1){ alin.push(kop1.naam + " is koploper, maar met " + (gat === 0 ? "evenveel punten als " : "een punt meer dan ") + twee.naam + " stelt dat weinig voor. " + kies(r, ["Een slechte middag en ze zijn het kwijt.", "Ik zou daar nog niet gaan juichen."])); kop = kies(r, ["Toon Kraak: 'Die koppositie is niks waard'", "Kraak: 'Bovenin kan alles nog'"]); }
  else alin.push(kop1.naam + " staat bovenaan, " + gat + " punten voor " + twee.naam + ". " + kies(r, ["Netjes, maar beslist is er nog niets.", "Een mooie voorsprong, maar ik heb grotere voorsprongen zien verdwijnen.", "Dat is een wedstrijd. Een natte bal en een hond op het veld, en je bent hem kwijt.", "Wie nu al een feest plant, moet de slingers nog even in de doos laten."]));
  const vorm = rijen.map(x => Object.assign({ rk: reeks(x.vorm) }, x));
  const goed = vorm.filter(x => x.rk.l === "w" && x.rk.n >= 2).sort((a, b) => b.rk.n - a.rk.n)[0], slecht = vorm.filter(x => x.rk.l === "v" && x.rk.n >= 2).sort((a, b) => b.rk.n - a.rk.n)[0];
  if (goed && goed.naam !== kop1.naam){ alin.push("Let op " + goed.naam + ". Die won de laatste " + telwoord(goed.rk.n) + " wedstrijden. " + kies(r, ["Zulke reeksen komen niet uit de lucht vallen: daar wordt goed getraind.", "Ik zou die club volgende week niet graag tegenkomen.", "Zo'n ploeg loopt op het veld alsof de wind altijd mee staat.", "Vraag daar maar niet wat het geheim is. Ze zeggen toch: gewoon hard werken."])); if (!kop) kop = "Kraak: 'Pas op voor " + goed.naam + "'"; }
  if (slecht){ alin.push("Bij " + slecht.naam + " gaat het mis: " + telwoord(slecht.rk.n) + " keer op rij verloren. " + kies(r, ["Als trainer zou ik nu de opstelling eens flink omgooien.", "Daar moet de trainer de spelers eens goed toespreken. Of zelf in de spiegel kijken."])); if (!kop) kop = "Kraak over " + slecht.naam + ": 'Tijd voor een andere aanpak'"; }
  const aan = rijen.slice().sort((a, b) => b.dv - a.dv)[0], lek = rijen.slice().sort((a, b) => b.dt - a.dt)[0];
  if (aan && aan.dv >= 3) alin.push("Niemand scoort zo makkelijk als " + aan.naam + ": al " + aan.dv + " doelpunten. " + (lek && lek !== aan && lek.dt >= 3 ? "Achterin lekt " + lek.naam + " juist als een vergiet, met " + lek.dt + " tegengoals. " + kies(r, ["Daar zou ik eens een extra verdediger neerzetten.", "Een goede keeper doet wonderen, zeg ik altijd."]) : kies(r, ["Als keeper zou ik daar slecht van slapen.", "Daar mag de tegenstander wel twee keepers neerzetten. Mag niet, ik weet het."])));
  /* een herinnering van vroeger: kost geen feiten en geeft de column een eigen stem */
  alin.push(kies(r, ["Ik had ooit een spits die alleen scoorde met zijn oude schoenen. Ze vielen bijna uit elkaar. Nieuwe schoenen kreeg hij van mij pas na het seizoen.", "Ik gaf in de rust altijd sinaasappels. Een keer was ik ze vergeten. We verloren met 5-0. Toeval bestaat niet.", "Mijn keeper van vroeger praatte tegen de doelpalen. Iedereen lachte. Tot hij acht wedstrijden de nul hield.",
    "Ooit stelde ik per ongeluk twaalf spelers op. De scheidsrechter telde drie keer. Ik zei dat hij beter moest leren tellen.", "In mijn eerste jaar als trainer schreeuwde ik negentig minuten. In mijn laatste jaar zei ik bijna niets. Raad eens wanneer we meer wonnen.", "Ik had een verdediger die nooit won met rennen. Hij stond gewoon altijd al op de goede plek. Slim zijn is ook snel zijn.",
    "Een oude trainer leerde me: kijk niet naar de bal, kijk naar de ruimte. Ik snapte het pas na tien jaar."]));
  alin.push(kies(r, ["Mijn tip voor volgende week: kijk naar de onderste helft. Daar wordt het spannend.", "Mijn tip: geef de jeugd een kans. Talent groeit alleen door te spelen.", "Mijn tip: laat je niet gek maken door een nederlaag. Een seizoen is lang.", "Mijn tip: kijk eerst hoe je tegenstander speelt, en kies dan pas je tactiek. Andersom is gokken.", "Mijn tip: laat moeie spelers een keer op de bank. Een frisse tweede keus loopt een vermoeide ster voorbij.", "Mijn tip: vier een zege een avond, en vergeet een verlies in een avond. De volgende dag is er weer training.", "Mijn tip: spaar niet al je munten op. Van een volle kluis win je geen wedstrijd."]));
  return { soort: "column", kop: kop || kies(r, ["Toon Kraak kijkt terug op de week", "De week van Toon Kraak"]), intro: alin[0], tekst: alin.slice(1), schrijver: "Toon Kraak" };
}
export function schrijfVoorspel(ronde, weds, keuzes, naamVan, zaad){
  const r = C.rng(zaad), sl = w => w.A.id + "|" + w.B.id;
  const ids = Object.keys(keuzes).filter(id => weds.some(w => keuzes[id][sl(w)]));
  if (ids.length < 2) return null;
  const logo = c => ({ k1: c.k1, k2: c.k2, logo: c.logo, vorm: c.vorm, letters: c.letters, emb: c.emb });
  const rij = weds.map(w => {
    const n = { "1": 0, X: 0, "2": 0 };
    ids.forEach(id => { const k = keuzes[id][sl(w)]; if (n[k] != null) n[k]++; });
    const tot = n["1"] + n.X + n["2"];
    return { t: w.A.naam, u: w.B.naam, tk: logo(w.A), uk: logo(w.B), s: w.s, uit: w.uit, n: [n["1"], n.X, n["2"]], tot, goed: n[w.uit] };
  }).filter(x => x.tot);
  if (!rij.length) return null;
  const score = ids.map(id => {
    const k = keuzes[id], van = weds.filter(w => k[sl(w)]).length, goed = weds.filter(w => k[sl(w)] === w.uit).length;
    return { naam: naamVan(id), van, goed };
  }).filter(x => x.naam && x.van);
  const lijstje = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0] || "";
  const groot = w => w.charAt(0).toUpperCase() + w.slice(1);
  const wat = (x, k) => k === "1" ? "een zege van " + x.t : k === "2" ? "een zege van " + x.u : "een gelijkspel";
  const watDe = (x, k) => k === "1" ? "de zege van " + x.t : k === "2" ? "de zege van " + x.u : "het gelijkspel tussen " + x.t + " en " + x.u;
  const meest = x => ["1", "X", "2"][x.n.indexOf(Math.max.apply(null, x.n))];
  const totVan = score.reduce((a, x) => a + x.van, 0), totGoed = score.reduce((a, x) => a + x.goed, 0), pct = totVan ? Math.round(100 * totGoed / totVan) : 0;
  const alles = score.filter(x => x.van >= 3 && x.goed === x.van).map(x => x.naam);
  const verrast = rij.filter(x => x.tot >= 3 && x.goed / x.tot <= 0.34).sort((a, b) => a.goed / a.tot - b.goed / b.tot || b.tot - a.tot)[0];
  const eens = rij.filter(x => x.tot >= 3 && x.goed === x.tot && x !== verrast)[0];
  const kop = alles.length === 1 ? kies(r, [alles[0] + " voorspelt de hele ronde goed", "Helderziend: " + alles[0] + " heeft alles goed"]) :
    alles.length > 1 ? groot(telwoord(alles.length)) + " clubs voorspellen de hele ronde goed" :
    verrast ? (verrast.goed === 0 ? "Niemand zag " : "Bijna niemand zag ") + watDe(verrast, verrast.uit) + " aankomen" :
    kies(r, ["De clubs voorspellen " + pct + " procent goed", "Voorspelspel: " + totGoed + " van de " + totVan + " goed"]);
  const intro = groot(telwoord(ids.length)) + " clubs voorspelden de uitslagen van ronde " + ronde + ". Samen hadden ze " + totGoed + " van de " + totVan + " voorspellingen goed, dat is " + pct + " procent.";
  const tekst = [];
  if (alles.length) tekst.push("Alles goed: " + lijstje(alles) + ". " + (alles.length === 1 ? "Die club krijgt" : "Zij krijgen") + " naast de munten per goede voorspelling nog " + R.voorspelAlles + " munten extra.");
  else {
    const best = Math.max.apply(null, score.map(x => x.goed)), wie = score.filter(x => x.goed === best);
    if (best > 0 && wie.length <= 4) tekst.push("Het beste " + (wie.length === 1 ? "deed " : "deden ") + lijstje(wie.map(x => x.naam)) + " met " + best + " van de " + wie[0].van + " goed.");
    else if (best > 0) tekst.push(groot(telwoord(wie.length)) + " clubs hadden er " + best + " goed. Niemand had de hele ronde goed.");
  }
  if (verrast){
    const m = meest(verrast);
    tekst.push("Bij " + verrast.t + " tegen " + verrast.u + " (" + verrast.s[0] + "-" + verrast.s[1] + ") zaten de meeste clubs ernaast. " + (verrast.goed === 0 ? "Niemand koos" : verrast.goed === 1 ? "Maar een van de " + telwoord(verrast.tot) + " clubs koos" : "Maar " + telwoord(verrast.goed) + " van de " + telwoord(verrast.tot) + " clubs kozen") + " voor " + wat(verrast, verrast.uit) + ". De meesten rekenden op " + wat(verrast, m) + ".");
  }
  if (eens) tekst.push("Over " + eens.t + " tegen " + eens.u + " was iedereen het eens, en terecht: " + wat(eens, eens.uit) + " (" + eens.s[0] + "-" + eens.s[1] + ").");
  tekst.push(kies(r, ["Volgende ronde weer meedoen? Je voorspelt de uitslagen bij de stand.", "Denk je het beter te weten? Bij de stand voorspel je de volgende ronde."]));
  return { soort: "voorspel", kop, intro, tekst, vsp: rij, deed: ids.length };
}
/* transfernieuws: alle transfers sinds het vorige transferartikel. De kop gaat over het bijzonderste:
   een record, een docent, een koop tussen klasgenoten, een huur voor het hele seizoen, een topspeler,
   een koopje of een dure aankoop, of een club die flink inkoopt. Een item: { naam, kw, bod, club, k1, k2,
   soort: "veiling" | "markt" | "koop" | "huur", van (de verkopende club), dagen (bij huur, 0 = seizoen) } */
export function schrijfTransfer(lijst, record, zaad){
  const r = C.rng(zaad), l = lijst.slice().sort((a, b) => b.bod - a.bod), top = l[0];
  const waarde = x => C.waarde(x.kw), soort = x => x.soort || "veiling";
  /* een speler van een club uit een andere divisie (x.vanDiv) */
  const uitDiv = x => x.vanDiv ? " uit de " + C.divNaam(x.vanDiv) : "";
  const hoe = x => soort(x) === "veiling" ? "wint de veiling om " + x.naam : soort(x) === "markt" ? "koopt " + x.naam + " op de transfermarkt" :
    soort(x) === "koop" ? "koopt " + x.naam + " van " + x.van + uitDiv(x) : "huurt " + x.naam + " van " + x.van + uitDiv(x) + (x.dagen ? " voor " + x.dagen + " dagen" : " voor de rest van het seizoen");
  const zin = x => x.club + " " + hoe(x) + " (kwaliteit " + x.kw + ") voor " + x.bod + " munten.";
  const perClub = {}; l.forEach(x => { if (soort(x) !== "huur") perClub[x.club] = (perClub[x.club] || 0) + 1; });
  const shopper = Object.keys(perClub).filter(c => perClub[c] >= 3).sort((a, b) => perClub[b] - perClub[a])[0];
  /* de bijzondere dingen, de bijzonderste eerst */
  const bijz = [];
  const rec = record && l.find(x => soort(x) !== "huur" && x.bod > record);
  if (rec) bijz.push({ x: rec, kop: kies(r, ["Recordaankoop: " + rec.club + " betaalt " + rec.bod + " munten voor " + rec.naam, rec.club + " breekt het transferrecord met " + rec.naam]), zin: "Niemand in de divisie betaalde dit seizoen meer voor een speler." });
  const doc = l.find(x => C.isDocent && C.isDocent(x.naam));
  if (doc) bijz.push({ x: doc, kop: kies(r, ["Verrassing: docent " + doc.naam + " tekent bij " + doc.club, doc.naam + " ruilt het lokaal in voor " + doc.club]), zin: "Een docent op het veld: dat zie je niet vaak. " + doc.club + " heeft er " + doc.bod + " munten voor over." });
  const kg = l.find(x => soort(x) === "koop");
  if (kg) bijz.push({ x: kg, kop: kies(r, ["Transferbom: " + kg.naam + " van " + kg.van + " naar " + kg.club, kg.club + " haalt " + kg.naam + " weg bij " + kg.van]), zin: (kg.vanDiv ? "Een transfer tussen twee divisies: dat kan pas sinds kort. " : "Een transfer tussen twee clubs uit dezelfde divisie: dat gebeurt niet vaak. ") + kg.van + " moet het nu zonder " + kg.naam + " doen." });
  const sz = l.find(x => soort(x) === "huur" && !x.dagen);
  if (sz) bijz.push({ x: sz, kop: kies(r, [sz.club + " huurt " + sz.naam + " het hele seizoen", sz.naam + " speelt de rest van het seizoen bij " + sz.club]), zin: sz.naam + " komt van " + sz.van + " en speelt de rest van het seizoen bij " + sz.club + ". Daarna gaat hij terug." });
  const ster = l.filter(x => x.kw >= 80).sort((a, b) => b.kw - a.kw)[0];
  if (ster) bijz.push({ x: ster, kop: kies(r, ["Topspeler " + ster.naam + " naar " + ster.club, ster.club + " strikt topper " + ster.naam]), zin: "Met kwaliteit " + ster.kw + " is " + ster.naam + " een van de beste spelers van de divisie." });
  const koopje = l.filter(x => soort(x) !== "huur" && x.bod > 0 && x.bod <= waarde(x) * 0.75).sort((a, b) => b.bod / waarde(b) - a.bod / waarde(a)).pop();
  if (koopje) bijz.push({ x: koopje, kop: kies(r, ["Koopje: " + koopje.club + " haalt " + koopje.naam + " voor " + koopje.bod + " munten", koopje.club + " slaat zijn slag met " + koopje.naam]), zin: koopje.naam + " is " + waarde(koopje) + " munten waard, maar " + koopje.club + " betaalde maar " + koopje.bod + " munten." });
  const duur = l.filter(x => soort(x) !== "huur" && x.bod >= waarde(x) * 1.5).sort((a, b) => b.bod / waarde(b) - a.bod / waarde(a))[0];
  if (duur) bijz.push({ x: duur, kop: kies(r, [duur.club + " diept de schatkist uit voor " + duur.naam, "Flinke prijs: " + duur.bod + " munten voor " + duur.naam]), zin: duur.club + " betaalde " + duur.bod + " munten voor " + duur.naam + ", terwijl hij " + waarde(duur) + " munten waard is." });
  if (shopper) bijz.push({ x: l.find(x => x.club === shopper), kop: kies(r, [shopper + " gaat flink winkelen", "Inkoopwoede bij " + shopper]), zin: shopper + " haalde " + telwoord(perClub[shopper]) + " nieuwe spelers binnen." });
  const hoofd = bijz[0] || { x: top, kop: kies(r, [top.club + " haalt " + top.naam + " binnen", "Transfermarkt: " + top.naam + " naar " + top.club, top.naam + " tekent bij " + top.club]), zin: "" };
  const h = hoofd.x;
  const intro = zin(h) + (hoofd.zin ? " " + hoofd.zin : "");
  const tekst = [];
  bijz.slice(1).filter(b => b.x !== h).slice(0, 2).forEach(b => tekst.push(zin(b.x).replace(/\.$/, ". ") + b.zin));
  const genoemd = new Set([h].concat(bijz.slice(1, 3).map(b => b.x)));
  const rest = l.filter(x => !genoemd.has(x));
  if (rest.length) tekst.push("Ook gewisseld van club: " + rest.slice(0, 6).map(x => x.naam + " (" + x.kw + ") naar " + x.club + (soort(x) === "huur" ? ", gehuurd," : "") + " voor " + x.bod + " munten").join(", ") + (rest.length > 6 ? ", en nog " + telwoord(rest.length - 6) + " anderen." : "."));
  tekst.push(kies(r, ["Een speler van een klasgenoot kopen of huren kan altijd, bij Spelers van andere clubs.", "Wie is de volgende aankoop? Houd de veilingen en de markt in de gaten.", "Ook een topper in je selectie? Bied mee in de veiling of doe een klasgenoot een voorstel."]));
  return { soort: "transfer", kop: hoofd.kop, intro, tekst, foto: { naam: h.naam, k: 0, bij: h.naam + " in het shirt van " + h.club + "." }, clubs: [{ naam: h.club, k1: h.k1 || "#204ECF", k2: h.k2 || "#FBF6F1" }] };
}
/* ---------- rubrieken die alleen verschijnen als er iets te melden is (v669) ---------- */
/* wie de volgende wedstrijd mist. lijst: [{ club, naam, reden: "rood" | "blessure", tot }] */
export function schrijfZiekenboeg(lijst, wanneer, zaad){
  if (!lijst.length) return null;
  const r = C.rng(zaad), perClub = {};
  lijst.forEach(x => { (perClub[x.club] = perClub[x.club] || []).push(x); });
  /* kort per club: de beste spelers eerst, hoogstens drie geblesseerden en twee geschorsten bij naam */
  const rij = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0];
  const regel = c => {
    const bl = perClub[c].filter(x => x.reden !== "rood").sort((a, b) => (b.kw || 0) - (a.kw || 0)), gs = perClub[c].filter(x => x.reden === "rood");
    const deel = [];
    if (bl.length) deel.push((bl.length > 3 ? bl.slice(0, 3).map(x => x.naam).join(", ") + " en nog " + telwoord(bl.length - 3) + (bl.length - 3 === 1 ? " ander" : " anderen") : rij(bl.map(x => x.naam))) + " geblesseerd");
    if (gs.length) deel.push(rij(gs.slice(0, 2).map(x => x.naam)) + " geschorst na rood");
    return c + ": " + deel.join(", ") + ".";
  };
  const clubs = Object.keys(perClub).sort((a, b) => perClub[b].length - perClub[a].length);
  const tekst = clubs.slice(0, 8).map(regel);
  tekst.push("Een blessure uit deze speelronde staat hier pas als de club zijn selectie heeft bekeken.");
  const eerste = lijst[0], meest = clubs[0];
  const kop = lijst.length === 1 ? eerste.club + " moet het doen zonder " + eerste.naam : perClub[meest].length >= 3 ? "Volle ziekenboeg bij " + meest : kies(r, ["Wie ontbreekt er " + wanneer + "?", "Ziekenboeg en schorsingen: " + telwoord(lijst.length) + " spelers kijken toe"]);
  return { soort: "ziekenboeg", kop, intro: (lijst.length === 1 ? "Deze speler kan" : "Deze spelers kunnen") + " " + wanneer + " niet meespelen. Kijk of je tegenstander erbij staat.", tekst };
}
/* een speler uit de eigen jeugdopleiding die opviel. kand: [{ naam, club, tegen, k1, k2, kw, g, a, winst }], de beste eerst */
export function schrijfTalent(kand, zaad){
  const t = kand[0]; if (!t) return null;
  const r = C.rng(zaad), deed = [];
  if (t.g) deed.push("scoorde " + (t.g === 1 ? "een keer" : telwoord(t.g) + " keer"));
  if (t.a) deed.push("gaf " + (t.a === 1 ? "een assist" : telwoord(t.a) + " assists"));
  const tekst = [t.naam + " heeft nu kwaliteit " + t.kw + "." + (t.winst ? " " + t.club + " won de wedstrijd." : "")];
  if (kand.length > 1) tekst.push("Ook goed bezig: " + kand.slice(1, 4).map(x => x.naam + " (" + x.club + ")").join(", ") + ".");
  tekst.push(kies(r, ["Een talent uit je eigen jeugdopleiding wordt beter door te spelen.", "Onthoud die naam. Over een paar jaar zegt iedereen dat hij het altijd al wist.", "Elke ster begon ooit als het jongetje dat de ballen moest halen.", "Zet je talenten in de basis: van spelen worden ze beter."]));
  return weet({ soort: "talent", kop: kies(r, ["Talent van de week: " + t.naam, t.naam + " laat zich zien bij " + t.club]), intro: t.naam + " komt uit de jeugdopleiding van " + t.club + " en " + deed.join(" en ") + " tegen " + t.tegen + ".", tekst,
    foto: { naam: t.naam, k: 0, bij: t.naam + " in het shirt van " + t.club + "." }, clubs: [{ naam: t.club, k1: t.k1 || "#204ECF", k2: t.k2 || "#FBF6F1" }] }, { t });
}
/* wie wint er steeds en wie wacht al lang op een zege. rijen: [{ naam, vorm }] met vorm de laatste uitslagen (w, g, v) */
/* een wedstrijd zoals clubbaas-rubrieken.js hem wil: met de cijfers van alle spelers en de namen op de bank */
function rubWed(A, B, sim, wed){
  return { A, B, sim, wed, bank: [A, B].map(c => ((c && c.bank) || []).map(s => s.naam)),
    cf: Object.values(wedstrijdCijfers(sim, A, B, true)).map(q => { const p = ((sim.elf || [])[q.k] || []).filter(s => s.naam === q.naam)[0] || {}; return { naam: q.naam, club: q.club, k: q.k, cijfer: cijferVan(q), g: q.g, a: q.a, pos: p.pos || "", nul: sim.score[1 - q.k] === 0 && (p.pos === "KEE" || p.pos === "VER") }; }) };
}
/* Dit viel op en Op rapport over een hele bekerronde. Alleen vanaf 2.2: de oude krant kent deze soorten niet */
function bekerRub(weds, beker, dag, oud){
  if (!C.updateAan("2.2")) return [];
  try { return bekerRubrieken({ C, weds: weds.map(w => rubWed(w.A, w.B, w.sim, { dag, div: 0, m: w.m })) }, beker, dag, oud); } catch (e){ console.warn("clubbaas: bekerrubrieken mislukt", e && e.message); return []; }
}
/* met de nieuwe rubrieken heeft een ronde vier artikelen meer: dan bewaren we er ook meer, zodat er evenveel oude kranten blijven liggen */
const KRANTMAX = () => C.updateAan("2.2") ? 54 : 40;
export function schrijfVorm(rijen, zaad){
  const r = C.rng(zaad), x = rijen.map(c => Object.assign({ naam: c.naam, lang: String(c.vorm || "").length }, reeksVan(c.vorm)));
  const aantal = (n, lang) => n >= 6 && n === lang ? "zes of meer" : telwoord(n);
  const goed = x.filter(c => c.laatste === "w" && c.n >= 3).sort((a, b) => b.n - a.n), slecht = x.filter(c => c.zonder >= 4).sort((a, b) => b.zonder - a.zonder);
  if (!goed.length && !slecht.length) return null;
  const tekst = [];
  if (goed.length) tekst.push("In vorm: " + goed.slice(0, 4).map(c => c.naam + " (" + aantal(c.n, c.lang) + " zeges op rij)").join(", ") + ".");
  if (slecht.length) tekst.push("Uit vorm: " + slecht.slice(0, 4).map(c => c.naam + " (" + aantal(c.zonder, c.lang) + " wedstrijden zonder zege)").join(", ") + ".");
  tekst.push(kies(r, ["Een reeks stopt een keer. De vraag is alleen wanneer.", "Wie durft de volgende te zijn die deze reeks stopt?", "Vorm zegt veel, maar niet alles: elke wedstrijd begint bij 0-0."]));
  const kop = goed.length ? goed[0].naam + " is niet te stoppen: " + aantal(goed[0].n, goed[0].lang) + " zeges op rij" : slecht[0].naam + " wacht al " + aantal(slecht[0].zonder, slecht[0].lang) + " wedstrijden op een zege";
  return { soort: "vorm", kop, intro: "Wie zit er in een goede reeks en wie kan wel een zege gebruiken? De vorm van de laatste wedstrijden op een rij.", tekst };
}
/* de titelstrijd en de onderkant. stand: [{ naam, p }] op volgorde; over: speelrondes die nog komen; o: { div, hoger, lager, promotie } */
export function schrijfTitel(stand, over, o, zaad){
  if (stand.length < 4 || over < 1) return null;
  const r = C.rng(zaad), top = stand[0], max = c => c.p + 3 * (c.rest == null ? over : c.rest), kan = stand.filter(c => max(c) >= top.p), pt = n => n + (n === 1 ? " punt" : " punten");
  const tekst = [], n = o.promotie || 2;
  tekst.push("Er " + (over === 1 ? "is nog een speelronde" : "zijn nog " + telwoord(over) + " speelrondes") + ", dus er zijn nog " + pt(3 * over) + " te verdienen.");
  tekst.push(top.naam + " staat bovenaan met " + pt(top.p) + "." + (stand[1] ? " " + stand[1].naam + (top.p === stand[1].p ? " heeft er evenveel" : " volgt op " + pt(top.p - stand[1].p)) + (stand[2] ? ", " + stand[2].naam + " staat op " + pt(top.p - stand[2].p) + " van de koploper" : "") + "." : ""));
  /* computerclubs promoveren niet: dan gaat het om de beste echte clubs */
  const echt = stand.filter(c => !c.bot), metBot = echt.length > n && stand.slice(0, n + 1).some(c => c.bot);
  if (o.hoger && metBot) tekst.push("De beste " + telwoord(n) + " clubs promoveren, en computerclubs tellen daarbij niet mee. Dat zijn nu " + echt.slice(0, n).map(c => c.naam).join(" en ") + ". " + echt[n].naam + " staat " + pt(echt[n - 1].p - echt[n].p) + " achter " + echt[n - 1].naam + ".");
  else if (o.hoger) tekst.push("De bovenste " + telwoord(n) + " promoveren. Dat zijn nu " + stand.slice(0, n).map(c => c.naam).join(" en ") + "." + (stand[n] ? " " + stand[n].naam + " staat " + pt(stand[n - 1].p - stand[n].p) + " achter plek " + n + "." : ""));
  /* de aanloop naar seizoen 2: de divisies worden kleiner. o.door: { namen: wie er nu omlaag zou gaan (de laatste n degraderen), veilig: { naam, p }, max, munten } */
  if (o.door && o.door.namen.length){
    const l = o.door.namen, weg = l.slice(-n), dr = l.slice(0, -n), lijst = a => a.length > 1 ? a.slice(0, -1).join(", ") + " en " + a[a.length - 1] : a[0];
    tekst.push("Volgend seizoen heeft een divisie hoogstens " + o.door.max + " clubs. Daarom gaan er meer clubs naar de " + C.divNaam(o.div + 1) + " dan anders. " + lijst(weg) + (weg.length === 1 ? " staat" : " staan") + " nu op een degradatieplek." +
      (dr.length ? " " + lijst(dr) + (dr.length === 1 ? " zou" : " zouden") + " doorschuiven. Dat is geen straf: wie doorschuift, krijgt " + o.door.munten + " munten." : "") + (o.door.veilig ? " " + o.door.veilig.naam + " staat er net boven, met " + pt(o.door.veilig.p) + "." : ""));
  }
  /* waarom een club de titel niet meer kan halen: de som erbij */
  let lv;
  if (o.som){
    const af = stand.filter(c => max(c) < top.p && c.rest !== 0)[0], ja = kan.length > 1 ? kan[kan.length - 1] : null, c = af || ja, nog = c ? max(c) - c.p : 0;
    if (c && c !== top && nog){
      const l = [max(c)]; [c.p, top.p, max(c) + 3, max(c) + 6, max(c) - 3].forEach(x => { if (l.length < 4 && l.indexOf(x) < 0) l.push(x); });
      for (let i = l.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
      lv = { v: "Op hoeveel punten kan " + c.naam + " dit seizoen hoogstens uitkomen?", o: l.map(pt), g: l.indexOf(max(c)) };
    }
    if (c && c !== top && nog) tekst.push("Reken maar mee. " + c.naam + " heeft " + pt(c.p) + " en speelt nog " + telwoord(nog / 3) + (nog === 3 ? " wedstrijd" : " wedstrijden") + ". Dat zijn hoogstens " + pt(nog) + " erbij: " + c.p + " + " + nog + " = " + max(c) + ". " + top.naam + " heeft er nu " + top.p + ". " + (af ? "Dat haalt " + c.naam + " niet meer in." : "Het kan dus nog, maar dan moet bijna alles meezitten."));
  }
  if (o.lager && stand.length > n + 2){
    const onder = stand.slice(-n), veilig = stand[stand.length - n - 1];
    tekst.push("Onderaan staan " + onder.map(c => c.naam).join(" en ") + " op een degradatieplek. " + veilig.naam + " staat er net boven, met " + pt(veilig.p - onder[0].p) + " meer.");
  }
  const kop = kan.length === 1 ? top.naam + " kan de titel niet meer ontgaan" : kan.length === 2 ? "Titelstrijd: " + kan[0].naam + " of " + kan[1].naam : kies(r, ["Nog " + telwoord(kan.length) + " clubs in de race om de titel", "Titelstrijd: " + telwoord(kan.length) + " clubs kunnen nog kampioen worden"]);
  return { soort: "titel", kop, intro: kan.length === 1 ? "Niemand kan " + top.naam + " nog inhalen in de " + C.divNaam(o.div) + "." : "Wie wordt kampioen van de " + C.divNaam(o.div) + "? Op papier kunnen " + telwoord(kan.length) + " clubs het nog worden.", tekst,
    lv };
}
/* een record van dit seizoen dat sneuvelde. nieuw: [{ wat: "vs" | "gl" | "rk", tekst, oud }] */
export function schrijfRecord(nieuw, div, zaad){
  if (!nieuw.length) return null;
  const e = nieuw[0], kop = e.wat === "vs" ? "Record: " + e.tekst : e.wat === "gl" ? "Record: " + telwoord(e.n) + " goals in een wedstrijd" : "Record: " + e.naam + " wint " + telwoord(e.n) + " keer op rij";
  const zin = x => x.wat === "vs" ? "De grootste zege van dit seizoen: " + x.tekst + "." + (x.oud ? " Het oude record was " + x.oud + "." : "") :
    x.wat === "gl" ? "Nog nooit vielen er dit seizoen zoveel goals in een wedstrijd: " + x.tekst + "." + (x.oud ? " Het oude record was " + x.oud + "." : "") :
    x.naam + " won " + telwoord(x.n) + " keer op rij. Dat is de langste reeks van dit seizoen." + (x.oud ? " Het oude record was " + x.oud + "." : "");
  return { soort: "record", kop, intro: zin(e), tekst: nieuw.slice(1).map(zin).concat(["De records gelden voor dit seizoen in de " + C.divNaam(div) + "."]) };
}
/* de cartoon van de week: het gekste moment van de ronde. De pagina tekent hem met gezichtjes en een tekstballon. */
export function schrijfCartoon(verslagen, ronde, zaad){
  const r = C.rng(zaad), kand = [];
  const kit = c => ({ naam: c.naam, k1: c.k1 || "#204ECF", k2: c.k2 || "#FBF6F1" });
  verslagen.forEach(v => {
    const s = v.sim, M = s.momenten || [], cl = [v.A, v.B], goals = M.filter(x => x.s === "goal");
    M.filter(x => x.sh === "pen" && x.s !== "goal").forEach(x => kand.push({ w: 9, scene: "pen", naam: x.naam, club: kit(cl[x.k]), tegen: kit(cl[1 - x.k]), m: x.m, red: x.s === "redding" }));
    const laatste = goals[goals.length - 1];
    if (laatste && laatste.m >= 85 && s.score[laatste.k] === s.score[1 - laatste.k] + 1) kand.push({ w: 8, scene: "laat", naam: laatste.naam, club: kit(cl[laatste.k]), tegen: kit(cl[1 - laatste.k]), m: laatste.m });
    const achter = [0, 0]; goals.forEach(g => [0, 1].forEach(k => { const d = g.stand[1 - k] - g.stand[k]; if (d > achter[k]) achter[k] = d; }));
    [0, 1].forEach(k => { if (achter[k] >= 2 && s.score[k] >= s.score[1 - k]) kand.push({ w: 7, scene: "comeback", club: kit(cl[k]), tegen: kit(cl[1 - k]), score: [s.score[k], s.score[1 - k]], won: s.score[k] > s.score[1 - k] }); });
    const per = {}; goals.forEach(g => { const k = g.naam + "|" + g.k; per[k] = (per[k] || 0) + 1; });
    Object.keys(per).filter(k => per[k] >= 3).forEach(k => { const kk = +k.split("|")[1]; kand.push({ w: 7, scene: "hattrick", naam: k.split("|")[0], club: kit(cl[kk]), tegen: kit(cl[1 - kk]), n: per[k] }); });
    M.filter(x => x.s === "rood").forEach(x => kand.push({ w: 6, scene: "rood", naam: x.naam, club: kit(cl[x.k]), tegen: kit(cl[1 - x.k]), m: x.m, tweede: !!x.tweede }));
    const marge = Math.abs(s.score[0] - s.score[1]);
    if (marge >= 4){ const kk = s.score[0] > s.score[1] ? 0 : 1; kand.push({ w: 5, scene: "groot", club: kit(cl[kk]), tegen: kit(cl[1 - kk]), score: [s.score[kk], s.score[1 - kk]] }); }
    if (s.score[0] + s.score[1] === 0 && s.schoten[0] + s.schoten[1] >= 14) kand.push({ w: 4, scene: "nul", club: kit(cl[0]), tegen: kit(cl[1]), sch: s.schoten[0] + s.schoten[1] });
  });
  if (!kand.length) return null;
  const top = Math.max(...kand.map(x => x.w)), c = kies(r, kand.filter(x => x.w === top));
  let ballon = "", spreker = "speler", onder = "";
  if (c.scene === "pen"){
    if (c.red){ spreker = "keeper"; ballon = kies(r, ["Deze had ik al zien aankomen.", "Vandaag niet, vriend!", "Links? Rechts? Ik wist het!"]); }
    else ballon = kies(r, ["Wie heeft dat doel verplaatst?", "Die bal had een eigen wil.", "Ik mikte op de vogels."]);
    onder = c.naam + " mist een strafschop in minuut " + c.m + " tegen " + c.tegen.naam + ".";
  } else if (c.scene === "laat"){
    ballon = kies(r, ["Ik hou het graag spannend!", "Wie gaat er nou al naar huis?", "Altijd doorgaan tot het fluitsignaal!"]);
    onder = c.naam + " beslist de wedstrijd tegen " + c.tegen.naam + " in minuut " + c.m + ".";
  } else if (c.scene === "comeback"){
    ballon = kies(r, ["Wie zei dat we het opgaven?", "Twee achter? Dan beginnen we pas!", "Dit was het plan, echt waar."]);
    onder = c.club.naam + (c.won ? " wint na een achterstand van twee goals: " : " komt terug van twee goals achter: ") + c.score[0] + "-" + c.score[1] + " tegen " + c.tegen.naam + ".";
  } else if (c.scene === "hattrick"){
    ballon = kies(r, ["Mag ik de bal mee naar huis?", "Drie keer raak. Tijd voor een ijsje.", "Mijn kamer is net groot genoeg voor deze bal."]);
    onder = c.naam + " scoort " + telwoord(c.n) + " keer voor " + c.club.naam + ".";
  } else if (c.scene === "rood"){
    spreker = "scheids"; ballon = kies(r, ["Zo is het genoeg. Douchen!", "Dit kaartje is speciaal voor jou.", "Rood! Je mag alvast naar binnen."]);
    onder = c.naam + " (" + c.club.naam + ") krijgt " + (c.tweede ? "een tweede gele kaart en dus rood" : "rood") + " in minuut " + c.m + ".";
  } else if (c.scene === "groot"){
    spreker = "keeper"; ballon = kies(r, ["Is het al rust?", "Ik ben de tel kwijt.", "Wie telt er mee? Ik ben bij vier gestopt."]);
    onder = c.club.naam + " wint met " + c.score[0] + "-" + c.score[1] + " van " + c.tegen.naam + ".";
  } else {
    spreker = "doel"; ballon = kies(r, ["Hallo? Ik ben er ook nog!", "Mag er vandaag nog iemand in?", "Ik voel me een beetje vergeten."]);
    onder = c.sch + " schoten en toch 0-0 tussen " + c.club.naam + " en " + c.tegen.naam + ".";
  }
  /* (2.2) spelers heten naar echte mensen en zeggen hier niets meer: alleen de bal, de paal en het net praten. De tekening
     (clubbaas-krantpret.js) laat dan ook alleen die drie zien */
  if (C.updateAan("2.2")){
    const P = { pen: [["bal", "Ik had vandaag geen zin in het net."], ["bal", "Ik wilde eens een andere kant zien."], ["paal", "Ik bleef gewoon staan. Slim van mij."]], laat: [["bal", "Beter laat dan nooit."], ["net", "Ik sliep al bijna."], ["paal", "Ik blijf altijd tot het einde. Ik moet wel."]],
      comeback: [["bal", "Eerst dat net, toen dit net. Ik ben duizelig."], ["paal", "Ik ging niet weg. Gelukkig maar."], ["net", "Het was ineens heel druk bij mij."]], hattrick: [["net", "Ik zit vol. Mag ik even pauze?"], ["bal", "Ik ken de weg hier nu wel."], ["paal", "Hij kwam nog een keer langs. En nog een keer."]],
      rood: [["paal", "Ik krijg nooit een kaart. Ik doe ook nooit iets."], ["bal", "Ik heb niets gezien. Ik lag op de stip."]], groot: [["net", "Mag ik even zitten?"], ["net", "Is het al rust?"], ["bal", "Ik heb hier straks een eigen kamer."]], nul: [["net", "Hallo? Ik ben er ook nog!"], ["net", "Ik ben nog zo goed als nieuw."], ["bal", "Waar was dat net nou?"]] }[c.scene], x = kies(r, P);
    spreker = x[0]; ballon = x[1];
    if (c.scene === "pen") onder = "Een strafschop ging er niet in bij " + (c.club.naam + " tegen " + c.tegen.naam) + ", in minuut " + c.m + ".";
    if (c.scene === "nul") onder = "Veel schoten en toch 0-0 tussen " + c.club.naam + " en " + c.tegen.naam + ".";
  }
  return { soort: "cartoon", kop: "De cartoon van de week", intro: onder, cartoon: Object.assign({ ballon, spreker }, c, { w: undefined }) };
}
/* de grafiek van de week: elke ronde een ander soort grafiek, met een vraag om hem te leren lezen */
export function schrijfGrafiek(verslagen, stand, plekVoor, plekNa, ronde, zaad){
  const r = C.rng(zaad), schud = l => { const x = l.slice(); for (let i = x.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), h = x[i]; x[i] = x[j]; x[j] = h; } return x; };
  const vraag = (v, goed, fout) => { const o = schud([goed].concat(fout.filter((x, i, a) => x !== goed && a.indexOf(x) === i).slice(0, 3))); return o.length >= 3 ? { v, o, g: o.indexOf(goed) } : null; };
  const soorten = ["schoten", "stijgers", "goals"];
  for (let poging = 0; poging < 3; poging++){
    const soort = soorten[(ronde + poging) % 3];
    if (soort === "schoten"){
      const rijen = [];
      verslagen.forEach(v => [0, 1].forEach(k => { const c = [v.A, v.B][k]; rijen.push({ naam: c.naam, k1: c.k1 || "#204ECF", a: v.sim.schoten[k], b: v.sim.score[k] }); }));
      if (rijen.length < 4) continue;
      rijen.sort((x, y) => y.a - x.a);
      const best = rijen.filter(x => x.a > 0).map(x => Object.assign({ p: x.b / x.a }, x)).sort((x, y) => y.p - x.p || y.b - x.b)[0];
      const meest = rijen[0];
      const lv = vraag("Welke club schoot deze ronde het vaakst?", meest.naam, schud(rijen.slice(1).map(x => x.naam)));
      return { soort: "grafiek", kop: "Grafiek van de week: wie schoot het best raak?", intro: "Hoeveel schoten elke club deze ronde, en hoeveel daarvan waren een doelpunt?",
        tekst: ["De lichte balk is het aantal schoten, de donkere balk het aantal doelpunten. Hoe dichter de donkere balk bij de lichte komt, hoe beter een club raak schoot." + (best && best.b ? " " + best.naam + " scoorde " + best.b + " keer uit " + best.a + (best.a === 1 ? " schot." : " schoten.") : "")],
        grafiek: { type: "schoten", a: "schoten", b: "doelpunten", rijen: rijen.slice(0, 12) }, lv };
    }
    if (soort === "stijgers"){
      const rijen = stand.map(c => ({ naam: c.naam, k1: c.k1 || "#204ECF", a: (plekVoor[c.id] || 0) - (plekNa[c.id] || 0), b: plekNa[c.id] || 0 })).filter(x => x.b);
      if (!rijen.some(x => x.a)) continue;
      rijen.sort((x, y) => x.b - y.b);
      const stijg = rijen.slice().sort((x, y) => y.a - x.a)[0], daal = rijen.slice().sort((x, y) => x.a - y.a)[0];
      const lv = vraag("Welke club steeg deze ronde het meeste plekken?", stijg.naam, schud(rijen.filter(x => x.a < stijg.a).map(x => x.naam)));
      return { soort: "grafiek", kop: "Grafiek van de week: stijgers en dalers", intro: "Welke clubs gingen omhoog in de stand en welke zakten er?",
        tekst: ["Een balk naar rechts betekent dat een club plekken steeg, een balk naar links dat hij zakte. De clubs staan op volgorde van de stand." + (stijg.a > 0 ? " " + stijg.naam + " steeg " + stijg.a + (stijg.a === 1 ? " plek" : " plekken") + (daal.a < 0 ? ", " + daal.naam + " zakte er " + (-daal.a) : "") + "." : "")],
        grafiek: { type: "stijgers", rijen: rijen.slice(0, 14) }, lv };
    }
    if (soort === "goals"){
      const rijen = stand.filter(c => c.g > 0).map(c => ({ naam: c.naam, k1: c.k1 || "#204ECF", a: c.dv, b: c.dt }));
      if (rijen.length < 4) continue;
      rijen.sort((x, y) => (y.a - y.b) - (x.a - x.b));
      const minst = rijen.slice().sort((x, y) => x.b - y.b)[0];
      const lv = vraag("Welke club kreeg dit seizoen de minste doelpunten tegen?", minst.naam, schud(rijen.filter(x => x.b > minst.b).map(x => x.naam)));
      return { soort: "grafiek", kop: "Grafiek van de week: aanval en verdediging", intro: "Hoeveel doelpunten maakten de clubs dit seizoen, en hoeveel kregen ze tegen?",
        tekst: ["Rechts van de lijn staan de doelpunten die een club maakte, links de doelpunten tegen. Bovenaan staat de club met het beste doelsaldo: de meeste doelpunten voor min tegen."],
        grafiek: { type: "goals", a: "voor", b: "tegen", rijen: rijen.slice(0, 14) }, lv };
    }
  }
  return null;
}
/* cijfers van de ronde, voor de kolom naast de krant */
export function cijfersVan(verslagen, stand, plekVoor, plekNa, ronde){
  const rijen = [];
  let sch = null, bez = null;
  verslagen.forEach(v => [0, 1].forEach(k => { const c = [v.A, v.B][k]; if (!sch || v.sim.schoten[k] > sch.n) sch = { n: v.sim.schoten[k], c: c.naam }; if (!bez || v.sim.bezit[k] > bez.n) bez = { n: v.sim.bezit[k], c: c.naam }; }));
  if (sch) rijen.push({ l: "Meeste schoten", w: String(sch.n), c: sch.c });
  if (bez) rijen.push({ l: "Meeste balbezit", w: bez.n + "%", c: bez.c });
  const stijg = stand.map(c => ({ c: c.naam, d: (plekVoor[c.id] || 0) - (plekNa[c.id] || 0) })).sort((a, b) => b.d - a.d)[0];
  if (stijg && stijg.d >= 2) rijen.push({ l: "Grootste stijger", w: "+" + stijg.d, c: stijg.c });
  const gesp = stand.filter(c => c.g > 0);
  const verd = gesp.slice().sort((a, b) => a.dt / a.g - b.dt / b.g)[0], aanv = gesp.slice().sort((a, b) => b.dv - a.dv)[0];
  if (aanv) rijen.push({ l: "Meeste goals (seizoen)", w: String(aanv.dv), c: aanv.naam });
  if (verd) rijen.push({ l: "Minste tegengoals (seizoen)", w: String(verd.dt), c: verd.naam });
  return { soort: "cijfers", kop: "Cijfers van ronde " + ronde, rijen };
}
/* (2.2) de finale in gewone zinnen, met de stand zoals op het scorebord */
function finaleZin(u){ return " De finale was " + u.t + " tegen " + u.u + ". Het werd " + u.s.join("-") + (u.p ? ", en daarna " + u.p.join("-") + " met strafschoppen" : "") + "."; }
export function schrijfBeker(beker, rondeNaam, uitslagen, winnaar, zaad){
  const r = C.rng(zaad), pens = uitslagen.filter(w => w.p), groot = uitslagen.slice().sort((a, b) => Math.abs(b.s[0] - b.s[1]) - Math.abs(a.s[0] - a.s[1]))[0];
  const finale = /^finale/.test(rondeNaam);
  const kop = winnaar ? winnaar + " wint de " + beker + "!" : finale ? "De finale van de " + beker : kies(r, ["Bekeravond: dit is de " + rondeNaam, beker + ": de " + rondeNaam + " is gespeeld", "Spanning in de " + beker]);
  const intro = winnaar ? winnaar + " is de winnaar van de " + beker + "." + (uitslagen[0] ? (C.updateAan("2.2") ? finaleZin(uitslagen[0]) : " In de finale was het " + uitslagen[0].t + " - " + uitslagen[0].u + " " + uitslagen[0].s[0] + "-" + uitslagen[0].s[1] + (uitslagen[0].p ? ", na strafschoppen (" + uitslagen[0].p[0] + "-" + uitslagen[0].p[1] + ")" : "") + ".") : "") :
    "In de " + rondeNaam + " van de " + beker + " werden " + uitslagen.length + (uitslagen.length === 1 ? " wedstrijd" : " wedstrijden") + " gespeeld.";
  const tekst = [];
  if (!winnaar && uitslagen.length) tekst.push("De uitslagen: " + uitslagen.map(w => w.t + " - " + w.u + " " + w.s[0] + "-" + w.s[1] + (w.p ? " (" + w.p[0] + "-" + w.p[1] + " ns)" : "")).join(", ") + ".");
  if (pens.length && !winnaar) tekst.push(pens.length === 1 ? "Eén wedstrijd werd beslist met strafschoppen." : telwoord(pens.length).replace(/^./, c => c.toUpperCase()) + " wedstrijden werden beslist met strafschoppen.");
  if (groot && Math.abs(groot.s[0] - groot.s[1]) >= 3 && !winnaar) tekst.push("De grootste uitslag was " + groot.t + " tegen " + groot.u + ": " + groot.s[0] + "-" + groot.s[1] + ".");
  if (winnaar) tekst.push(kies(r, ["De beker krijgt een mooie plek in de prijzenkast.", "Op het shirt komt er een gouden ster bij.", "Het feest in het clubhuis kan beginnen."]));
  return { soort: "beker", kop, intro, tekst, beker, rondeNaam, winnaar: winnaar || "" };
}
/* een verslag van een bekerwedstrijd: het gewone verslag, maar met wie doorgaat, de strafschoppen en een bekerstunt
   (een club uit een lagere divisie die wint van een club uit een hogere). ko: wie verliest, ligt eruit. */
export function schrijfBekerVerslag(A, B, sim, o, zaad){
  const r = C.rng(zaad + 7), n = schrijfVerslag(A, B, sim, {}, zaad), s0 = sim.score[0], s1 = sim.score[1];
  const wk = sim.pens ? (sim.pens.stand[0] > sim.pens.stand[1] ? 0 : 1) : s0 > s1 ? 0 : s1 > s0 ? 1 : -1;
  const W = wk >= 0 ? [A, B][wk] : null, L = wk >= 0 ? [A, B][1 - wk] : null;
  const dW = W ? o.div[W.id] || 0 : 0, dL = L ? o.div[L.id] || 0 : 0, stunt = !o.na && W && dW && dL && dW > dL;
  const finale = /^finale/.test(o.rondeNaam || ""), verder = o.volgendeNaam ? "de " + o.volgendeNaam : "de volgende ronde";
  if (sim.pens){
    const p = sim.pens, ps = p.stand[wk] + "-" + p.stand[1 - wk];
    n.kop = kies(r, [W.naam + " wint na strafschoppen van " + L.naam, "Strafschoppen beslissen: " + W.naam + " " + (finale ? "wint de finale" : "gaat door"), L.naam + " struikelt in de strafschoppenserie"]);
    n.intro = "Na negentig minuten stond het " + s0 + "-" + s1 + " tussen " + A.naam + " en " + B.naam + ". In de strafschoppenserie won " + W.naam + " met " + ps + (finale || o.na ? "." : " en gaat door naar " + verder + ".");
    /* een inhaalrace in de wedstrijd zelf */
    const achter = [0, 0]; sim.momenten.filter(x => x.s === "goal").forEach(g => { [0, 1].forEach(k => { const d = g.stand[1 - k] - g.stand[k]; if (d > achter[k]) achter[k] = d; }); });
    const terug = achter[0] >= 2 ? 0 : achter[1] >= 2 ? 1 : -1;
    if (terug >= 0) n.intro += " " + [A, B][terug].naam + " kwam in de wedstrijd nog van " + telwoord(achter[terug]) + " doelpunten achterstand terug.";
    const laatst = p.reeks[p.reeks.length - 1], lijst = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0];
    const misK = [0, 1].map(k => p.reeks.filter(x => x.k === k && !x.raak).map(x => x.naam));
    let zin = [0, 1].filter(k => misK[k].length).map(k => "bij " + [A, B][k].naam + " " + (misK[k].length === 1 ? "miste " : "misten ") + lijst(misK[k])).join(", ");
    zin = zin ? zin.charAt(0).toUpperCase() + zin.slice(1) + "." : "";
    if (laatst) zin += (zin ? " " : "") + (laatst.raak ? laatst.naam + " schoot de beslissende strafschop binnen." : "De laatste strafschop van " + laatst.naam + " ging mis, en daarmee was het voorbij.");
    if (zin) n.tekst.splice(Math.max(0, n.tekst.length - 1), 0, zin);
  } else if (W && o.ko){
    n.intro += finale ? "" : " " + W.naam + " gaat door naar " + verder + ", voor " + L.naam + " zit de beker erop.";
  }
  if (stunt){
    const z = W.naam + " uit de " + C.divNaam(dW) + " won van " + L.naam + ", dat in de " + C.divNaam(dL) + " speelt.";
    if (!sim.pens) n.kop = kies(r, ["Bekerstunt: " + W.naam + " verrast " + L.naam, W.naam + " zorgt voor een bekerstunt tegen " + L.naam, "Verrassing in de beker: " + W.naam + " wint van " + L.naam]);
    n.tekst.unshift(z + " " + kies(r, ["Zo gaat dat in de beker.", "Daarom is de beker zo mooi.", "Niemand had dat verwacht."]));
  }
  /* de competitie erbij: koploper eruit, de hekkensluiter die wint, de vorm van beide clubs */
  const cp = o.comp || {}, cA = cp[A.id], cB = cp[B.id];
  if (cA && cB && cA.g && cB.g){
    const cW = W ? cp[W.id] : null, cL = L ? cp[L.id] : null, zin = [];
    const plekTekst = (c, x) => x.plek === 1 ? "koploper van de " + C.divNaam(x.div) : x.plek === x.n ? "hekkensluiter van de " + C.divNaam(x.div) : "nummer " + x.plek + " van de " + C.divNaam(x.div);
    const reeks = v => { v = String(v || ""); const l = v.slice(-1); let n = 0; for (let i = v.length - 1; i >= 0 && v[i] === l; i--) n++; return { l, n }; };
    let kopC = "";
    if (cA.div === cB.div) zin.push("Een onderonsje uit de " + C.divNaam(cA.div) + ": in de competitie staat " + A.naam + " op plek " + cA.plek + " met " + cA.p + (cA.p === 1 ? " punt" : " punten") + ", " + B.naam + " op plek " + cB.plek + " met " + cB.p + (cB.p === 1 ? " punt." : " punten."));
    else zin.push("In de competitie " + (o.na ? "werd " : "is ") + A.naam + " " + plekTekst(A, cA) + " (" + cA.p + (cA.p === 1 ? " punt" : " punten") + ") en " + B.naam + " " + plekTekst(B, cB) + " (" + cB.p + (cB.p === 1 ? " punt" : " punten") + ").");
    if (W && cW && cL){
      if (cL.plek === 1){ zin.push(kies(r, ["Bovenaan staan in de competitie is dus geen garantie in de beker.", "Voor de koploper is de uitschakeling een domper."])); kopC = kies(r, ["Koploper " + L.naam + " ligt eruit", W.naam + " schakelt koploper " + L.naam + " uit"]); }
      else if (cW.plek === cW.n && cW.n > 3){ zin.push(kies(r, ["In de competitie gaat het nog niet, maar in de beker staat " + W.naam + " er wel.", "Een opsteker voor de hekkensluiter, die in de competitie nog moeite heeft."])); kopC = kies(r, ["Hekkensluiter " + W.naam + " stunt in de beker", W.naam + " vergeet de stand en wint"]); }
      else if (cA.div === cB.div && cW.plek - cL.plek >= 4){ zin.push("De nummer " + cW.plek + " klopt de nummer " + cL.plek + ". " + kies(r, ["In de beker telt de stand niet.", "De ranglijst zegt in de beker niets."])); kopC = kies(r, ["Nummer " + cW.plek + " klopt nummer " + cL.plek, W.naam + " verrast " + L.naam]); }
      const vW = reeks(cW.vorm), vL = reeks(cL.vorm);
      if (vW.l === "v" && vW.n >= 3) zin.push(W.naam + " verloor de laatste " + telwoord(vW.n) + " competitiewedstrijden, dus deze zege komt als geroepen.");
      else if (vW.l === "w" && vW.n >= 3) zin.push(W.naam + " is in vorm: ook de laatste " + telwoord(vW.n) + " competitiewedstrijden werden gewonnen.");
      if (vL.l === "w" && vL.n >= 3) zin.push(L.naam + " won de laatste " + telwoord(vL.n) + " competitiewedstrijden, maar die reeks hielp in de beker niet.");
    }
    n.tekst.splice(stunt ? 1 : 0, 0, zin.join(" "));
    if (kopC && !sim.pens && !stunt) n.kop = kopC;
  }
  if (W && o.na){ const na = o.na(W, L, r, !!sim.pens); n.intro += " " + na.zin; if (na.kop) n.kop = na.kop; }
  if (finale) n.kop = "Finale: " + n.kop;
  return Object.assign(n, { beker: o.beker, rondeNaam: o.rondeNaam || "", pens: sim.pens ? sim.pens.stand.slice() : null });
}
export function schrijfOverzicht(div, ronde, uitslagen, stand, topscorer, zaad){
  const r = C.rng(zaad), koploper = stand[0], tweede = stand[1];
  const meeste = uitslagen.slice().sort((a, b) => (b.s[0] + b.s[1]) - (a.s[0] + a.s[1]))[0];
  const goals = uitslagen.reduce((a, w) => a + w.s[0] + w.s[1], 0);
  const kop = koploper ? (koploper.nieuw ? koploper.naam + " is de nieuwe koploper" : kies(r, [koploper.naam + " blijft bovenaan", koploper.naam + " houdt de koppositie vast", "Niemand krijgt " + koploper.naam + " van de eerste plek"])) : "Speelronde " + ronde + " gespeeld";
  const intro = "In speelronde " + ronde + " van de " + C.divNaam(div) + " vielen " + goals + " doelpunten in " + uitslagen.length + " wedstrijden." + (koploper ? " " + koploper.naam + " staat bovenaan met " + koploper.p + " punten" + (tweede ? ", " + (koploper.p - tweede.p === 0 ? "evenveel als " + tweede.naam : (koploper.p - tweede.p) + (koploper.p - tweede.p === 1 ? " punt" : " punten") + " voor " + tweede.naam) : "") + "." : "");
  const tekst = ["De uitslagen: " + uitslagen.map(w => w.t + " - " + w.u + " " + w.s[0] + "-" + w.s[1]).join(", ") + "."];
  if (meeste && meeste.s[0] + meeste.s[1] >= 4) tekst.push("De meeste goals vielen bij " + meeste.t + " tegen " + meeste.u + " (" + meeste.s[0] + "-" + meeste.s[1] + ").");
  if (topscorer) tekst.push(topscorer.naam + " (" + topscorer.club + ") gaat aan kop bij de topscorers met " + topscorer.g + (topscorer.g === 1 ? " doelpunt." : " doelpunten."));
  const onder = stand[stand.length - 1];
  if (onder && stand.length > 4) tekst.push("Onderaan staat " + onder.naam + " met " + onder.p + (onder.p === 1 ? " punt" : " punten") + ". " + kies(r, ["Daar moet snel iets gebeuren.", "Het seizoen is nog lang.", "Tijd voor een goede training."]));
  return weet({ soort: "overzicht", kop, intro, tekst, bord: uitslagen.slice(0, 8).map(w => ({ t: w.t, u: w.u, s: w.s })) }, { stand, uitslagen, ronde });
}
/* clubrecords opnieuw opbouwen uit de bewaarde wedstrijden (lijst, op volgorde) en de seizoensgeschiedenis.
   Wat al in de records stond blijft staan als het beter is: oudere wedstrijden zijn niet meer bewaard */
export function herbouwRecords(oud, lijst, geschiedenis){
  const rec = { groot: null, meeste: null, reeks: 0, reeksNu: 0, goals: {} };
  const marge = g => g.voor - g.tegen;
  for (const g of geschiedenis) if (g.groot && (!rec.groot || marge(g.groot) > marge(rec.groot))) rec.groot = Object.assign({ seizoen: g.seizoen }, g.groot);
  const perSz = {};
  let reeks = 0;
  for (const x of lijst){
    if (x.voor > x.tegen && (!rec.groot || marge(x) > marge(rec.groot))) rec.groot = { voor: x.voor, tegen: x.tegen, naam: x.naam, seizoen: x.seizoen };
    if (!rec.meeste || x.voor > rec.meeste.voor) rec.meeste = { voor: x.voor, tegen: x.tegen, naam: x.naam, seizoen: x.seizoen };
    reeks = x.u === "w" ? reeks + 1 : 0; rec.reeks = Math.max(rec.reeks, reeks);
    const s = perSz[x.seizoen] = perSz[x.seizoen] || {};
    for (const n of x.scorers) s[n] = (s[n] || 0) + 1;
  }
  rec.reeksNu = reeks;
  /* goals: seizoenen in de lijst geteld, oudere seizoenen alleen hun topscorer; het eerste seizoen in de lijst kan half zijn */
  const eerste = lijst.length ? lijst[0] : null;
  for (const g of geschiedenis){
    if (!g.topscorer) continue;
    const s = perSz[g.seizoen];
    if (!s) rec.goals[g.topscorer.naam] = (rec.goals[g.topscorer.naam] || 0) + g.topscorer.g;
    else if (eerste && g.seizoen === eerste.seizoen && eerste.ronde > 1) s[g.topscorer.naam] = Math.max(s[g.topscorer.naam] || 0, g.topscorer.g);
  }
  for (const k of Object.keys(perSz)) for (const n of Object.keys(perSz[k])) rec.goals[n] = (rec.goals[n] || 0) + perSz[k][n];
  if (oud){
    if (oud.groot && (!rec.groot || marge(oud.groot) > marge(rec.groot))) rec.groot = oud.groot;
    if (oud.meeste && (!rec.meeste || oud.meeste.voor > rec.meeste.voor)) rec.meeste = oud.meeste;
    rec.reeks = Math.max(rec.reeks, oud.reeks || 0);
    for (const n of Object.keys(oud.goals || {})) rec.goals[n] = Math.max(rec.goals[n] || 0, oud.goals[n]);
  }
  const nm = Object.keys(rec.goals); if (nm.length > 60){ const keep = {}; nm.sort((a, b) => rec.goals[b] - rec.goals[a]).slice(0, 40).forEach(n => { keep[n] = rec.goals[n]; }); rec.goals = keep; }
  return rec;
}
/* eenmalige munten van de beheerder voor een club: een keer per club, alleen voor een club die zo heette
   voordat de gift erin kwam (wie zijn club later zo noemt, krijgt niets) en alleen tot de einddatum */
/* (v728) op deze dag mag deze club een speler verkopen die net van club wisselde (de wachttijd R.vsVastDagen geldt dan niet) */
const VASTUIT = [
  { hash: 1461135039, dag: "2026-12-17" }
];
/* eenmalig een transfer met klasgenoten extra in een week (de week begint op maandag); de club als hash van de naam in kleine letters */
const VSEXTRA = [
  { hash: 1257823738, week: "2026-12-07", n: 1 },
  { hash: 1461135039, week: "2026-12-14", n: 2 },
  /* met dag erbij: alleen op die ene dag */
  { hash: 1461135039, week: "2026-12-14", dag: "2026-12-17", n: 4 }
];
const GIFTEN = [
  { id: "g2026-12-strafregels", naam: "fc strafregels", munten: 350, voor: Date.UTC(2026, 11, 1, 16, 15, 0), tot: "2026-12-15" },
  { id: "g2026-12-02-strafregels", naam: "fc strafregels", munten: 360, voor: Date.UTC(2026, 11, 2, 4, 30, 0), tot: "2026-12-16" },
  { id: "g2026-12-03-girls4thewin", naam: "fc girls4thewin", munten: 250, voor: 1796298115877, tot: "2026-12-17", stil: true },
  /* (v605) een stille gift: de club alleen als hash van de naam in kleine letters */
  { id: "g2026-12-08-a", hash: 1720470605, munten: 350, voor: 1796751450049, tot: "2026-12-22", stil: true },
  { id: "g2026-12-10-a", hash: 594010856, munten: 1800, voor: 1796919823445, tot: "2026-12-24", stil: true },
  { id: "g2026-12-10-b", hash: 1581095474, munten: 500, voor: 1796919844559, tot: "2026-12-24", stil: true },
  { id: "g2026-12-10-c", hash: 1257823738, munten: 1500, voor: 1796920163626, tot: "2026-12-24", stil: true },
  { id: "g2026-12-15-a", hash: 1257823738, munten: 340, voor: 1797330094935, tot: "2026-12-29", stil: true },
  { id: "g2026-12-15-b", hash: 1257823738, munten: 250, voor: 1797331623958, tot: "2026-12-29", stil: true },
  { id: "g2026-12-28-a", hash: 1257823738, munten: 25, voor: 1798413048176, tot: "2027-01-11", stil: true },
  /* (v701) geen munten maar uiterlijk: de patronen met pompeblêden en het logo-icoon, gratis in club.bezit */
  { id: "g2026-12-14-pomp", hash: 1107502724, munten: 0, bezit: ["p:pompebled", "p:pompstrepen", "s:pompebled"], voor: 1797271786683, tot: "2026-12-28", stil: true }
];
/* eenmalig een speler van de beheerder: een vrije speler van de markt (linie pos, kwaliteit min tot max), stil.
   De club staat er als hash van de naam in (C.hash van de naam in kleine letters), zoals bij GIFTEN alleen
   voor een club die zo heette voor 'voor'. Is er nu niemand vrij, dan probeert de club het bij het volgende laden opnieuw. */
const SPELERGIFTEN = [
  { id: "s2026-12-07-a", h: 1257823738, pos: "VER", min: 60, max: 65, voor: 1796659066249, tot: "2026-12-21" }
];
/* staat deze clubnaam in een lijst met hashes? De hele naam (kleine letters, getrimd) of alleen de eerste 14 tekens,
   voor een naam die alleen afgekort bekend is */
/* een club op zo'n lijst mag alleen mee zolang zijn basiself gemiddeld onder deze kwaliteit zit (het getal van de ranglijst in de krant) */
const LIJST_TOT_KW = 71;
/* de ranglijst van de sterkste elftallen in de krant: dit nummer ophogen laat hem voor elke divisie opnieuw schrijven
   met de stand van dat moment (de vorige gaat eruit) */
const STERKTE_NR = 4;
/* het artikel over de seizoensdoelen van alle clubs: een keer per divisie per seizoen; dit nummer ophogen schrijft het opnieuw */
const DOELKRANT_NR = 2;
/* (v780) nieuwe spelers op de markt en onder de hamer blijven onder de zwakste docent of legende */
const KW_PLAFOND = Math.min(...(C.DOCENTEN || []).map(d => +d[2]).concat((C.LEGENDES || []).map(l => +l[2])).filter(k => k > 0), 87) - 1;
const naamIn = (namen, naam) => { const n = String(naam || "").trim().toLowerCase(); return namen.indexOf(C.hash(n)) >= 0 || namen.indexOf(C.hash(n.slice(0, 14))) >= 0; };
/* verlengde transferdagen voor clubs met de inhaalregeling (en de clubs in namen, als hash van de naam):
   kopen en verkopen op de markt kan voor hen van van tot tot, zonder nieuwe veilingen */
const VERLENG = [
  /* tot donderdag 10 december 16.00 uur de hele lijst; daarna tot dinsdag 15 december 16.00 uur alleen nog twee clubs (en wie de inhaalregeling heeft) */
  { van: Date.UTC(2026, 11, 7, 7), tot: Date.UTC(2026, 11, 10, 15), namen: [2156428498, 1720470605, 428618952, 4236863407, 526658360, 926833177, 3562102214, 819625987, 3509391419, 2775994215, 341021846, 2290449828, 2247171162] },
  { van: Date.UTC(2026, 11, 10, 15), tot: Date.UTC(2026, 11, 15, 15), namen: [819625987, 3509391419] }
];
/* (v780) de inhaaldag van een extra transferperiode (C.MARKTEXTRA, vierde veld): clubs met de inhaalregeling mogen er een dag eerder in */
C.extraLijst().filter(e => e.inhaal).forEach(e => VERLENG.push({ van: e.inhaal, tot: e.tot, namen: [] }));
const verlengNu = nu => VERLENG.filter(g => nu >= g.van && nu < g.tot);
/* clubs (als hash van de naam) voor wie de verlengde transferdagen en de veilingen voor inhalers dicht zijn,
   ook als ze op een lijst staan of de inhaalregeling hebben */
const VERLENG_UIT = [];
const verlengUit = tm => !!(tm && tm.marktUit) || naamIn(VERLENG_UIT, tm && tm.naam);
/* de bekertijden uit de code (C.BEKERANDERS) en die van het beheerscherm (lg.inst.beker) samen: de liga zet ze bij het laden
   en na elke wijziging in C.BEKERANDERS, zodat volgendeBeker en bekerNetGeweest ze volgen */
const BEKER_BASIS = Object.assign({}, C.BEKERANDERS);
function zetBekerTijden(extra){ Object.keys(C.BEKERANDERS).forEach(k => { delete C.BEKERANDERS[k]; }); Object.assign(C.BEKERANDERS, BEKER_BASIS, extra || {}); }
/* veilingen alleen voor clubs met de inhaalregeling (en de clubs in namen, als hash van de naam): op zo'n dag komen er n spelers
   onder de hamer in divisie div, van van tot tot. Andere clubs zien deze veilingen niet en kunnen er niet op bieden. */
const INHAALVEIL = [
  { id: "i2026-12-09", div: 1, n: 2, van: Date.UTC(2026, 11, 9, 7), tot: Date.UTC(2026, 11, 9, 15), namen: [2156428498, 1720470605, 428618952, 4236863407, 526658360, 926833177, 3562102214, 819625987, 3509391419, 2775994215, 341021846, 2290449828, 2247171162] },
  { id: "i2026-12-10", div: 1, n: 2, van: Date.UTC(2026, 11, 10, 7), tot: Date.UTC(2026, 11, 10, 11), namen: [2156428498, 1720470605, 428618952, 4236863407, 526658360, 926833177, 3562102214, 819625987, 3509391419, 2775994215, 341021846, 2290449828, 2247171162] }
];
/* op zo'n dag komen er op de markt van de divisies in divs n nieuwe spelers, die de n zwakste van de markt vervangen (een keer per divisie) */
const MARKTVERS = [
  { id: "m2026-12-08", dag: "2026-12-08", divs: [1, 2], n: 6 },
  { id: "m2026-12-09", dag: "2026-12-09", divs: [1, 2], n: 6 },
  { id: "m2026-12-09b", dag: "2026-12-09", divs: [1], n: 6 },
  { id: "m2026-12-10", dag: "2026-12-10", divs: [1, 2, 3], n: 6 },
  { id: "m2026-12-11", dag: "2026-12-11", divs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], n: 6 }   /* alle divisies */
];
/* de kans op een docent in de veiling op een bepaalde dag, in plaats van R.docentKans (0 = zeker niet, 1 = zeker wel) */
const DOCENTDAG = { "2026-12-15": 0, "2026-12-17": 0 };
/* een docent onder de hamer voor alle clubs van de divisie, ook als de transfermarkt dicht is (als die docent nog vrij is) */
const DOCENTVEIL = [{ id: "d2026-12-15", div: 1, naam: "Mevrouw Schipper", van: Date.UTC(2026, 11, 15, 7), tot: Date.UTC(2026, 11, 15, 15) },
  /* dinsdag 5 januari 2027: Meneer Greidanus onder de hamer, van 8.00 tot 16.00 uur */
  { id: "d2027-01-05", div: 1, naam: "Meneer Greidanus", van: Date.UTC(2027, 0, 5, 7), tot: Date.UTC(2027, 0, 5, 15) }];
const inhaalVeilNu = nu => INHAALVEIL.filter(g => nu >= g.van && nu < g.tot);
/* de beheerder zet de transfermarkt van een divisie eenmalig open voor de volgende rondes speelrondes
   (lg.divOpen[div] = { seizoen, tot }: open zolang lg.ronde < tot), uiterlijk op dag tot */
/* op deze dagen kiest de beheerder de legende: dinsdag 15 december 2026 een middenvelder van 2.000 tot 2.400 munten (kwaliteit 87 of 88) */
const LEGENDEDAG = { "2026-12-15": ["Wim van Hanegem", "Phillip Cocu"] };
/* zoveel eerder dan de finale speelt de troostfinale van de Klassenbeker */
const TROOST_VOOR = 10 * 60000;
/* (v732) Vriendentoernooi: acht clubs spelen voor de lol een knock-out op het digibord. Het telt nergens voor mee:
   geen munten, geen vermoeidheid, geen blessures, geen krant, geen topscorers. De clubs staan hier als hash van hun naam. */
/* de clubs als hash van de naam in kleine letters, zonder spaties en leestekens (vriendNorm) */
const vriendNorm = n => String(n || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const VRIEND = { dag: "vriend-2026-12-17d", naam: "Vriendentoernooi", clubs: [3617993462, 2194832790, 763852882, 359629702, 4006133673, 496421464, 1736061388, 3208942082, 2202255603, 569285161] };
const DIVMARKT = [
  { id: "d2026-12-07-2", div: 2, rondes: 5, tot: "2026-12-21", dicht: Date.UTC(2026, 11, 15, 11) }
];
/* geen nieuwe veilingen in een divisie van en tot en met deze dagen (v684: divisie 2 sluit dinsdag 15 december om 12.00 uur
   en krijgt vanaf zondag 13 december geen veilingen meer). Wat al onder de hamer staat, loopt gewoon af. */
const VEILSTOP = { 2: ["2026-12-13", "2026-12-21"] };
/* het eigen venster van een divisie sluit uiterlijk op dit moment (dicht in DIVMARKT), en telt dan in plaats van het aantal speelrondes; 0 = geen eindmoment */
const divDicht = div => { let t = 0; DIVMARKT.forEach(g => { if (g.div === div && g.dicht) t = Math.max(t, g.dicht); }); return t; };
/* eenmalig een kwaliteitsgift van de beheerder: elke eigen speler (geen huur) met kwaliteit tot en met max krijgt er
   min tot en met plus punten bij (per speler vast gekozen). De club als hash van de naam, zoals bij SPELERGIFTEN; stil. */
const KWGIFTEN = [
  { id: "k2026-12-07-a", h: 428618952, max: 75, min: 2, plus: 4, voor: 1796661789767, tot: "2026-12-21" }
];
/* clubnamen die de docent vastzet: een club in divisie div die zo heette voordat de regel erin kwam, krijgt de nieuwe
   naam en kan die daarna niet meer veranderen (tm.naamVast). Vergelijken zonder hoofdletters, spaties en tekens; de naam mag langer zijn (Bob House FC telt ook). */
const NAAMVAST = [
  { naam: "bob house", div: 2, nieuw: "FC Adam", voor: 1796215449764 }
];
const naamSleutel = s => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
/* de jeugdopleiding: verzonnen namen, nooit een echte voetballer */
const JEUGD_VOOR = ["Daan", "Sem", "Milan", "Levi", "Luuk", "Noah", "Bram", "Jesse", "Thijs", "Finn", "Mees", "Siem", "Stijn", "Ruben", "Jayden", "Mohamed", "Yassin", "Ilias", "Rayan", "Owen", "Jens", "Teun", "Gijs", "Tobias", "Mats", "Sven", "Dex", "Jairo", "Kian", "Ravi", "Lucas", "Amir", "Omar", "Sami", "Hamza", "Joep", "Pepijn", "Floris", "Hidde", "Wout"];
const JEUGD_ACHTER = ["de Vries", "van Dijk", "Bakker", "Visser", "Smit", "Meijer", "de Boer", "Mulder", "de Groot", "Bos", "Vos", "Peters", "Hendriks", "van Leeuwen", "Dekker", "Brouwer", "de Wit", "Dijkstra", "Smits", "de Graaf", "van der Meer", "Kok", "Jacobs", "Vermeulen", "van den Berg", "Kramer", "Postma", "Hoekstra", "Willems", "Koster", "El Amrani", "Yilmaz", "Benali", "Kaya", "Ouali", "Aydin", "Haddou", "Tahiri", "Mensah", "Pinas"];
function maakTalent(zaad, bezet){
  const r = C.rng(C.hash(zaad)), rollen = Object.keys(C.ROLLEN);
  let naam = "";
  for (let i = 0; i < 20; i++){ naam = JEUGD_VOOR[Math.floor(r() * JEUGD_VOOR.length)] + " " + JEUGD_ACHTER[Math.floor(r() * JEUGD_ACHTER.length)]; if (!bezet[naam]) break; }
  const rol = rollen[Math.floor(r() * rollen.length)], kw = 46 + Math.floor(r() * 7), pot = 76 + Math.floor(r() * 9);
  return { id: "j" + willekeur(7), naam, rol, pos: C.ROLLEN[rol][1], kw, pot, jeugd: true, groei: 0, fit: 100, fitT: Date.now() };
}
/* prestaties: [id, naam, uitleg] */
const PRESTATIES = [
  ["zege", "Eerste zege", "Win je eerste competitiewedstrijd."],
  ["nul", "De nul gehouden", "Speel een wedstrijd zonder tegengoal."],
  ["muur", "De muur", "Houd drie competitiewedstrijden op rij de nul."],
  ["hattrick", "Hattrick", "Een van je spelers scoort drie keer in een wedstrijd."],
  ["festijn", "Doelpuntenfestijn", "Scoor vijf keer of meer in een wedstrijd."],
  ["reeks", "Ongeslagen", "Vijf competitiewedstrijden op rij niet verloren."],
  ["derby", "Derbywinnaar", "Win een derby tegen je aartsrivaal."],
  ["beker", "Bekerwinnaar", "Win een beker."],
  ["svw", "Speler van de week", "Een van je spelers wordt speler van de week."],
  ["voorspeller", "Helderziende", "Voorspel een hele speelronde goed."],
  ["veiling", "Hoogste bieder", "Win een veiling op de transfermarkt."],
  ["talent", "Eigen kweek", "Een talent uit je jeugdopleiding groeit tot zijn plafond."],
  ["stadion", "Groot stadion", "Bouw je stadion uit tot niveau 5."],
  ["vragen", "Bolleboos", "Geef 250 goede antwoorden."],
  ["kampioen", "Kampioen", "Word eerste van je divisie aan het eind van een seizoen."]
];
/* de zwakke plekken van een club: onderwerpen met genoeg fouten en minder dan twee op de drie goed, de zwakste eerst */
/* een artikel naar de client: de leesvraag zonder het goede antwoord */
/* "divisie 2" in een tekst wordt "de Kantine Kampioen Divisie" (v681). Ook voor artikelen die al bewaard zijn:
   de krant wordt zo uitgestuurd, de opslag blijft zoals hij was. Aan het begin van een zin met een hoofdletter. */
export function divTekst(t){
  if (typeof t !== "string" || !/ivisie \d/.test(t)) return t;
  return t.replace(/(de |De )?\b[Dd]ivisie (\d{1,2})(?!\d)/g, (m, lid, n, plek) => {
    if (+n < 1 || +n > C.DIVNAMEN.length) return m;
    const begin = plek === 0 || /[.!?:]\s$/.test(t.slice(0, plek));
    return (lid || (begin ? "De " : "de ")) + C.divNaam(+n);
  });
}
function zonderAntwoord(a){
  if (!a) return a;
  const uit = Object.assign({}, a);
  if (a.lv) uit.lv = { v: a.lv.v, o: a.lv.o };
  delete uit.ids;   /* (snel 8) de club-ids van het verslag zijn voor de server: die gaan nooit naar de pagina */
  ["kop", "intro", "onder"].forEach(k => { if (typeof a[k] === "string") uit[k] = divTekst(a[k]); });
  if (Array.isArray(a.tekst)) uit.tekst = a.tekst.map(divTekst);
  return uit;
}
/* topografie als vak: elke kaart is een onderdeel (de plek licht op, je kiest of typt de naam) */
const TOPO = [["nlp", "Nederland: provincies"], ["nlh", "Nederland: hoofdsteden van de provincies"], ["nlw", "Nederland: Waddeneilanden"], ["eu", "Europa: landen"], ["euh", "Europa: hoofdsteden"],
  ["af", "Afrika: landen"], ["afh", "Afrika: hoofdsteden"], ["wl", "Wereld: landen"], ["wlh", "Wereld: hoofdsteden"]];
/* vanaf seizoen 2 (update 2.3) vraagt aardrijkskunde niet meer wat het vak topografie al op de kaart vraagt: de vormen van landen en de
   hoofdsteden gaan eruit. Wat overblijft van die twee onderdelen (rivieren, bergen, zeeen) wordt een eigen onderdeel met een nieuwe id, zodat oude
   antwoorden over hoofdsteden er niet voor meetellen. Vlaggen stelt Clubbaas nooit, dus die staan ook niet meer in de keuzelijst */
const AARD_WEG = ["landvormen", "topografie", "vlaggen"], AARD_RIVIER = "rivieren";
const aardApart = () => C.updateAan("2.3");
const vraagtTopo = q => !!q.svg || /^(Welk land is dit|Wat is de hoofdstad van|Van welk(e provincie| land) is .* de hoofdstad)/.test(q.v);
export function aardZonderTopo(bank){
  const uit = bank.filter(q => q.t !== "vlaggen" && !((q.t === "landvormen" || q.t === "topografie") && vraagtTopo(q))).map(q => AARD_WEG.indexOf(q.t) >= 0 ? Object.assign({}, q, { t: AARD_RIVIER }) : q);
  uit.delen = {}; Object.keys(bank.delen || {}).forEach(t => { if (AARD_WEG.indexOf(t) < 0) uit.delen[t] = bank.delen[t]; });
  uit.delen[AARD_RIVIER] = "rivieren, bergen en zeeën"; uit.lijsten = bank.lijsten || {};
  return uit;
}
/* een onderdeel dat niet meer bestaat, staat niet meer bij Wat kan ik al? en niet bij de zwakke plekken */
const deelWeg = (vak, tp) => vak === "aard" && AARD_WEG.indexOf(tp) >= 0 && aardApart();
/* wat een club deze week leerde. tm.leer { w, vak: { vak: [goed, fout] }, vorig, vorigW, t } en het weekdoel
   tm.weekdoel { w, keus, vak, n, doel, klaar }: een nieuwe week begint leeg, de vorige schuift door. Het weekdoel kies je
   zelf, uit alle vakken behalve het vak waarin je vorige week de meeste goede antwoorden gaf. */
function leerWeek(tm, vandaag){
  const w = weekVan(vandaag);
  if (!tm.leer || tm.leer.w !== w) tm.leer = { w, vak: {}, vorig: tm.leer ? tm.leer.vak : null, vorigW: tm.leer ? tm.leer.w : "", t: tm.leer ? tm.leer.t || 0 : 0 };
  if (!tm.weekdoel || tm.weekdoel.w !== w){
    if (tm.weekdoel && tm.weekdoel.vak) tm.doelOoit = 1;   /* voor Zo begin je: dit vinkje blijft, ook in een nieuwe week */
    const vorig = tm.leer.vorig || {}, meest = Object.keys(vorig).sort((a, b) => vorig[b][0] - vorig[a][0])[0];
    tm.weekdoel = { w, keus: VRAAGVAKKEN.concat("topo").filter(v => !(meest && vorig[meest][0] > 0 && v === meest)), vak: "", n: 0, doel: R.weekDoelN, klaar: 0 };
  }
  return tm.leer;
}
/* (v717) persoonlijke records: goede antwoorden deze week en vandaag, de beste week en dag tot nu toe (zonder de lopende),
   en de langste reeks goed op rij. De eerste keer telt de vorige week uit tm.leer (sinds v666) als beste week; al: het
   antwoord dat net in tm.leer is geteld en zo niet dubbel meetelt. */
function leerRecVan(tm, vandaag, al){
  const w = weekVan(vandaag);
  if (!tm.leerRec){
    const l = tm.leer, som = x => Object.keys(x || {}).reduce((a, k) => a + ((x[k] || [])[0] || 0), 0);
    const vorigN = l ? (l.w === w ? som(l.vorig) : som(l.vak)) : 0, vorigW = l ? (l.w === w ? l.vorigW || "" : l.w) : "";
    const nuN = l && l.w === w ? Math.max(0, som(l.vak) - (al || 0)) : 0;
    tm.leerRec = { week: { w, n: nuN }, weekBest: vorigN, vorig: { w: vorigW, n: vorigN }, dag: { d: vandaag, n: 0 }, dagBest: 0, reeks: 0, reeksVoor: 0 };
  }
  const rc = tm.leerRec;
  if (rc.week.w !== w){ rc.weekBest = Math.max(rc.weekBest, rc.week.n); if (rc.week.n || !rc.vorig.w) rc.vorig = { w: rc.week.w, n: rc.week.n }; rc.week = { w, n: 0 }; }
  if (rc.dag.d !== vandaag){ rc.dagBest = Math.max(rc.dagBest, rc.dag.n); rc.dag = { d: vandaag, n: 0 }; }
  return rc;
}
function vorigeWeek(w){ return new Date(Date.parse(w + "T12:00:00Z") - 7 * 864e5).toISOString().slice(0, 10); }
/* (v717) welkom terug na een vakantie; lokaal kan een testdag (/test/welkom) de echte dag vervangen */
function welkomVan(tm, nu){ return C.welkomNa(tm.testWelkom ? Date.parse(tm.testWelkom + "T09:00:00Z") : nu); }
function welkomOpen(tm, nu){ const w = welkomVan(tm, nu); return w && tm.welkom !== w.id && (tm.gemaakt || 0) < Date.parse(w.van + "T00:00:00Z") ? w : null; }
function doelWinterKan(tm, nu){ const w = welkomVan(tm, nu); return !!w && tm.doelWinter !== w.id; }
/* het leren van een club in het kort, voor het overzicht van de docent (de liga bewaart het los van de club) */
function leerKort(tm){
  const l = tm.leer; if (!l) return null;
  const wd = tm.weekdoel && tm.weekdoel.w === l.w ? tm.weekdoel : null;
  return { w: l.w, vak: l.vak, vorig: l.vorig || null, vorigW: l.vorigW || "", t: l.t || 0, totaal: tm.goedTotaal || 0,
    zwak: zwakkePlekken(tm.zwak, R).filter(z => !deelWeg(z.vak, z.tp)).map(x => ({ vak: x.vak, deel: x.deel, g: x.g, f: x.f })), doel: wd && wd.vak ? { vak: wd.vak, n: wd.n, doel: wd.doel, klaar: !!wd.klaar } : null };
}
/* de zwakke plekken voor de leerling. Vanaf 2.2 valt af wat volgens de stille teller al goed gaat: tm.zwak telt alle antwoorden samen en loopt dus achter */
/* (2.3) een talent dat je kunt volgen: van jezelf, en nog niet volgroeid */
function volgbaar(s){ return !!(s && s.jeugd && s.pot > s.kw && !s.huur); }
/* wat de pagina van het gevolgde talent weet: wie, of hij weg of volgroeid is, en van je spelers hun eerste stappen */
function volgtUit(tm){
  const q = tm.tal, s = q && tm.spelers.find(x => x.id === q.id), per = {};
  if (q) tm.spelers.forEach(x => { const y = q.per[x.id]; if (y) per[x.id] = { k0: y.k0, v: y.v || 0, m1: y.m1, g1: y.g1, n1: y.n1, nx: y.nx, h: y.h }; });
  return { id: s && volgbaar(s) ? s.id : "", naam: q ? q.naam : "", uit: !q ? undefined : !s ? "weg" : volgbaar(s) ? undefined : "klaar", per };
}
/* Jouw seizoen: een afgerond seizoen waarin de club echt speelde (niet een los seizoen uit een lokale test) */
function seizoenVan(tm, sz){ return (tm.geschiedenis || []).filter(g => g.seizoen === sz && !g.test && g.w + g.g + g.v > 0)[0] || null; }
/* de vragen zonder het goede antwoord; dat en de uitleg komen pas als een vraag klaar is */
function szvUit(sv){
  return { niv: sv.niv, lijst: sv.q.map((q, i) => { const a = sv.a[i]; return Object.assign({ v: q.v, e: q.e, waard: a && a.n ? R.leesTwee || 0 : R.leesGoed }, a && a.n ? { n: a.n, k: a.k } : {}, a && a.klaar ? { klaar: 1, goed: a.goed, m: a.m || 0, juist: seizoenGetal(q.g, q.d), u: q.u } : a && a.n ? { h: q.h } : {}); }) };
}
function zwakNu(tm){ return zwakkePlekken(tm.zwak, R, C.updateAan("2.2") ? tm.kent : null).filter(z => !deelWeg(z.vak, z.tp)); }
function zwakkePlekken(zwak, R, kent){
  return Object.keys(zwak || {}).map(k => { const z = zwak[k], i = k.indexOf("|"); return { vak: k.slice(0, i), tp: k.slice(i + 1), deel: z[2] || "", g: z[0], f: z[1] }; })
    .filter(x => x.f >= R.zwakMin && x.g / (x.g + x.f) < 2 / 3 && kentStand((((kent || {})[x.vak] || {}).o || {})[x.tp] || "") < 2)
    .sort((a, b) => a.g / (a.g + a.f) - b.g / (b.g + b.f) || b.f - a.f).slice(0, 3);
}
/* speelden A en B in deze uitslagen (res) in de competitie tegen elkaar? Dan de uitslag van A. Twee clubs kunnen dezelfde naam hebben, daarom telt
   wie dezelfde wedstrijd heeft staan. Een computerclub heeft geen uitslagen: dan mag er niemand anders bij staan en moet de naam kloppen */
function samenGespeeld(res, A, B){
  const u = res && res[A.id]; if (!u || u.vrij || u.beker || typeof u.voor !== "number") return null;
  const ander = Object.keys(res).filter(id => id !== A.id && res[id] && !res[id].vrij && !res[id].beker && res[id].m === u.m && res[id].div === u.div);
  return (B.bot ? !ander.length && u.tegen === B.naam : ander.length === 1 && ander[0] === B.id) ? u : null;
}
function kopVan(c){ return { stoelen: c.stoelen || undefined, ster: c.ster || null, naam: c.naam, k1: c.k1, k2: c.k2, patroon: c.patroon, logo: c.logo, vorm: c.vorm, letters: c.letters, emb: c.emb, uitK1: c.uitK1, uitK2: c.uitK2, uitPat: c.uitPat, keeK1: c.keeK1, keeK2: c.keeK2, keePat: c.keePat, px: c.px, stadionNaam: c.stadionNaam || "", bot: !!c.bot, stadion: c.stadion || 1 }; }
/* spelers van voor de echte posities hebben alleen een linie: geef ze een positie, de beste eerst */
const ROLPATROON = { KEE: ["K"], VER: ["CV", "LA", "RA", "CV", "CV", "LA", "RA"], MID: ["CM", "VM", "AM", "CM", "AM", "VM", "CM"], AAN: ["SP", "LB", "RB", "SP", "LB", "RB"] };
function geefRollen(spelers){
  Object.keys(ROLPATROON).forEach(pos => {
    spelers.filter(s => s.pos === pos).sort((a, b) => b.kw - a.kw).forEach((s, i) => {
      if (!C.ROLLEN[s.rol]) s.rol = ROLPATROON[pos][i % ROLPATROON[pos].length];
    });
  });
}
/* de namen die de liga uitdeelt in de club zetten */
function zetNamen(tm, namen){
  if (!namen) return false;
  tm.spelers.forEach(s => { const k = namen[s.id]; if (k && C.ROLLEN[k.rol]){ s.naam = k.naam; s.rol = k.rol; s.pos = C.ROLLEN[k.rol][1]; } });
  if (tm.bod){ const s = tm.spelers.filter(x => x.id === tm.bod.id)[0]; if (s) tm.bod.naam = s.naam; }
  tm.basis = C.besteElf(tm.spelers, tm.formatie, Date.now());
  return true;
}
/* de posities op de transfermarkt van een divisie */
/* (v719) Pupil van de week: een groot talent waar de clubs van divisie 1 t/m 3 een week lang geheim op bieden */
/* vanaf (week die op maandag begint): de eerste week met een pupil. Plafond 78 tot 84 (keuze van de gebruiker). */
const PUPIL = { min: 150, divMax: 3, kwVan: 60, kwTot: 65, potVan: 78, potTot: 84, vanaf: "2027-01-04" };
/* de eerste week met een pupil: volgt update 2.0.1 uit het schema, zodat beheer hem kan verzetten of uitzetten */
const pupilVanaf = () => { const t = C.updateT("2.0.1"), d = t < Infinity ? C.dagVan(t) : "9999-12-31"; return d > PUPIL.vanaf ? d : PUPIL.vanaf; };
/* (v722) Topper van de week: per divisie een topspeler met geheim bod. kw: vaste kwaliteit voor divisie 1 en 2; lager: zoveel
   boven het gemiddelde van de divisie, hoogstens max. Startbod: start keer de waarde. Hamer op vrijdag om eindUur. */
/* (v723) uitgezet: de gebruiker wil geen Topper van de week naast de Pupil van de week. Zet vanaf op een echte maandag om hem aan te zetten. */
const TOPPER = { vanaf: "9999-01-01", kw: { 1: [86, 89], 2: [81, 84] }, boven: [7, 9], max: 79, start: 0.6, eindUur: 15 };
const MARKT = ["K", "LA", "CV", "CV", "RA", "VM", "CM", "CM", "AM", "LB", "RB", "SP", "SP", "K", "CV", "AM"];

/* de verliezers van de halve finale (wie echt speelde) voor de troostfinale; met een verliezer gaat die zo naar de derde plek */
function troostVan(halve){
  const l = halve.filter(w => w.a && w.b && w.door && !w.walk).map(w => w.door === w.a ? w.b : w.a);
  return l.length ? { a: l[0], b: l[1] || null } : null;
}
/* (v608) elftallen van de week van voor het logo: het clublogo erbij uit de clubs van de divisie (op clubnaam), bij het lezen */
function elfLogo(lijst, clubs){
  const per = {}; (clubs || []).forEach(c => { if (c && c.naam) per[c.naam] = c; });
  return lijst.map(a => {
    if (a.soort !== "elftal" || !a.elf || a.elf.every(s => s.logo)) return a;
    return Object.assign({}, a, { elf: a.elf.map(s => { const c = per[s.club]; return s.logo || !c || !c.logo ? s : Object.assign({}, s, { logo: c.logo, vorm: c.vorm || "", letters: c.letters || "" }); }) });
  });
}
/* (v604) de krant voor de client: de 16 nieuwste artikelen, plus altijd de nieuwste speler, het nieuwste elftal en de nieuwste grafiek van de week */
function krantVoor(lijst){
  /* een onderdeel van de aanloop dat in beheer uit staat, is ook uit de krant */
  lijst = lijst.filter(a => !a.hype || C.hypeAan(a.hype));
  /* met de nieuwe rubrieken (v825) is een krant langer: anders vallen er stukken van deze ronde af */
  const uit = lijst.slice(0, C.updateAan("2.2") ? 28 : 16);
  /* de aanloop naar seizoen 2 blijft twee weken te lezen: wie een paar dagen niet speelt, mist niets */
  lijst.forEach(a => { if (a.hype && uit.indexOf(a) < 0 && Date.now() - a.t < 14 * 864e5) uit.push(a); });
  ["svw", "elftal", "grafiek"].forEach(x => { if (!uit.some(a => a.soort === x)){ const a = lijst.find(y => y.soort === x); if (a) uit.push(a); } });
  return uit;
}
/* (privacy) een club-id is het account van een leerling. Bij de voorstellen kiest de pagina een club met deze sleutel in plaats van met het id */
const vsSleutel = id => "v" + C.hash("vs:" + id);
/* het updateschema zoals beheer het verzette. C.schemaBekend: dit proces hoorde het al van de liga, dat is nieuwer dan wat een club bewaarde */
function zetSchema(x){ C.zetUpdates(x); C.schemaBekend = true; }
/* bij een prijs hoort de wedstrijd waarin hij gewonnen is: { div: 0, dag, m }, te halen met /wedstrijd. Zo is de finale later terug te kijken.
   Niet gespeeld (de tegenstander was gestopt): dan is er geen wedstrijd */
const finaleVan = x => x.dag && !x.walk && Number.isInteger(x.m) ? { wed: { div: 0, dag: x.dag, m: x.m } } : {};
/* deze opdrachten van een club gaan een voor een (clubFetch) */
const RIJ = new Set(["/lees", "/leesvraag", "/koop", "/verkoop", "/bod", "/bied", "/pupil-bied", "/topper-bied", "/legende", "/vs-nieuw", "/vs-antwoord", "/huur-terug", "/jeugddag",
  "/upgrade", "/academie", "/goaltune", "/kleding", "/doek", "/plaats", "/bus", "/scout", "/scoutniveau"]);
/* deze opdrachten voert de liga met hetzelfde kenmerk (bn) maar een keer uit (zeker) */
const EENS = new Set(["/liga/koop", "/liga/legende-koop", "/liga/vs-nieuw", "/liga/vs-antwoord", "/liga/vs-uitvoer"]);
export class Clubbaas extends DurableObject {
  constructor(ctx, env){
    super(ctx, env);
    this.ctx = ctx; this.env = env; this.vragen = {}; this.open = {}; this.waarom = {};
  }
  liga(){ return this.env.CLUBBAAS.get(this.env.CLUBBAAS.idFromName("liga")); }
  /* een bod waarvan het antwoord wegvalt, kan toch staan. Daarom nog een keer vragen (nog: 1). Aan bn, het kenmerk van dit ene bod,
     ziet de liga of het er al staat: een ouder bod met hetzelfde bedrag telt niet, anders betaalt de club twee keer */
  async bodNaar(pad, o){ o = Object.assign({ bn: Date.now() + "." + (this.bodNr = (this.bodNr || 0) + 1) }, o); try { return await this.naarLiga(pad, o); } catch (e){ try { return await this.naarLiga(pad, Object.assign({}, o, { nog: 1 })); } catch (e2){ return { fout: "de veiling is nu niet bereikbaar" }; } } }
  /* valt het antwoord weg, dan nog een keer vragen: voerde de liga hem al uit, dan geeft die het bewaarde antwoord (eens:<club>) */
  async zeker(pad, o){ o = Object.assign({ bn: Date.now() + "." + (this.bodNr = (this.bodNr || 0) + 1) }, o); try { return await this.naarLiga(pad, o); } catch (e){ return await this.naarLiga(pad, Object.assign({ nog: 1 }, o)); } }
  async naarLiga(pad, body){
    const r = await this.liga().fetch("https://liga/liga/" + pad + "?club=1", { method: "POST", body: JSON.stringify(body || {}) });
    const j = await r.json();
    /* de speeldagen die de liga erbij plande: ook de club rekent ermee */
    if (j && Array.isArray(j.extra)) C.zetExtra(j.extra);
    if (j && typeof j.vanaf === "number") C.zetVanaf(j.vanaf);
    if (j && j.updates && typeof j.updates === "object"){
      zetSchema(j.updates);
      /* ook in de club bewaren: na het inslapen kent dit object anders alleen het vaste schema (zie laadClub) */
      if (this.tm && JSON.stringify(this.tm.upd || {}) !== JSON.stringify(j.updates)){ this.tm.upd = j.updates; this.updNieuw = true; }
    }
    if (j && j.embWeg){
      voegEmbWeg(j.embWeg);
      if (this.tm && JSON.stringify(this.tm.embLijst || []) !== JSON.stringify(j.embWeg)){ this.tm.embLijst = j.embWeg; this.updNieuw = true; }
      delete j.embWeg;
    }
    return j;
  }
  async fetch(req){
    MOTOR_TEL = 0;
    const url = new URL(req.url), p = url.pathname;
    if (p === "/liga/live") return this.ligaLijn(url, req);
    /* alleen de objecten "film" en "film2": de besloten trailer (clubbaas-film.js) */
    if (p.startsWith("/film/")) return filmFetch(this, p, req, url);
    let o = {};
    if (req.method === "POST"){ try { o = await req.json(); } catch (e){ o = {}; } }
    if (p.startsWith("/liga/")){
      const k = EENS.has(p) && o.id && o.bn ? "eens:" + o.id : "";
      /* vs-uitvoer: viel de club om voor het bewaren, dan komt dezelfde melding terug en geldt het eerste antwoord */
      if (k && (o.nog || p === "/liga/vs-uitvoer")){ const x = await this.ctx.storage.get(k); if (x && x.bn === o.bn) return json(x.j); }
      const r = await this.ligaFetch(p.slice(5), o, url);
      if (k){ const j = await r.clone().json(); if (!j.fout){ delete j.lijst; await this.ctx.storage.put(k, { bn: o.bn, j }); } }
      this.seinen(); return r;
    }
    return this.clubFetch(p, o, url);
  }
  /* De directe lijn (v676): de pagina van een club houdt een WebSocket open met de liga. Na elk verzoek aan de liga
     en na een speelronde rekent de liga voor elke open lijn het kenmerk (stempel) opnieuw uit; is het veranderd, dan
     krijgt die pagina een seintje ("n" + het kenmerk) en haalt hij alles opnieuw op. Zo komt een bod, een huur of een
     uitnodiging binnen een paar seconden in beeld. De lijn draagt geen gegevens en neemt geen opdrachten aan; valt hij
     weg, dan vraagt de pagina het kenmerk nog elke halve minuut op (/hier). De lijnen slapen mee met het object. */
  async ligaLijn(url, req){
    if (req.headers.get("Upgrade") !== "websocket") return json({ fout: "hier hoort een WebSocket" }, 426);
    const id = String(url.searchParams.get("id") || "").slice(0, 200);
    if (!id) return json({ fout: "geen club" }, 400);
    await this.laadLiga();
    /* hoogstens drie lijnen per club (tabbladen, telefoon): de oudste gaat dicht */
    const al = this.ctx.getWebSockets(id);
    if (al.length >= 3) try { al[0].close(1000, "vervangen"); } catch (e){}
    const paar = new WebSocketPair();
    this.ctx.acceptWebSocket(paar[1], [id]);
    paar[1].serializeAttachment({ id, s: this.stempel(id), t: Date.now(), weg: url.searchParams.get("weg") === "1" });
    try { this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "p")); } catch (e){}
    await this.zieGezien(id);
    await this.statusSein(id);
    return new Response(null, { status: 101, webSocket: paar[0] });
  }
  seinen(){
    if (!this.lg) return;
    let lijnen = [];
    try { lijnen = this.ctx.getWebSockets(); } catch (e){ return; }
    for (const ws of lijnen){
      try {
        const a = ws.deserializeAttachment() || {}, s = this.stempel(a.id);
        if (s !== a.s){ ws.serializeAttachment(Object.assign({}, a, { s })); ws.send("n" + s); }
      } catch (e){}
    }
  }
  /* de pagina zegt alleen of het tabblad in beeld is: "z" (zichtbaar) of "w" (weg) */
  async webSocketMessage(ws, m){
    if (m !== "z" && m !== "w") return;
    let a = {}; try { a = ws.deserializeAttachment() || {}; } catch (e){ return; }
    if (!a.id) return;
    try { ws.serializeAttachment(Object.assign({}, a, { weg: m === "w", t: Date.now() })); } catch (e){}
    if (m === "w"){
      (this.wegT = this.wegT || {})[a.id] = Date.now();
      /* even wachten: wie de pagina herlaadt, is zo terug en hoeft niet eerst op weg te springen */
      try { await scheduler.wait(2500); } catch (e){}
    } else await this.zieGezien(a.id);
    await this.statusSein(a.id);
  }
  async webSocketClose(ws, code){
    let a = {}; try { a = ws.deserializeAttachment() || {}; } catch (e){}
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, "dicht"); } catch (e){}
    if (!a.id) return;
    (this.wegT = this.wegT || {})[a.id] = Date.now();
    /* even wachten: wie de pagina herlaadt, is zo terug en hoeft niet eerst op weg te springen */
    try { await scheduler.wait(2500); } catch (e){}
    await this.statusSein(a.id);
  }
  async webSocketError(ws){ try { ws.close(1011, "fout"); } catch (e){} }

  /* ---------------- de club ---------------- */
  async laadClub(){
    if (this.tm === undefined){ this.tm = (await this.ctx.storage.get("club")) || null; this.meldOp = ((this.tm || {}).meldG || []).slice(); }
    if (this.tm && this.tm.upd && !C.schemaBekend) C.zetUpdates(this.tm.upd);
    if (this.tm && this.tm.embLijst) voegEmbWeg(this.tm.embLijst);
    return this.tm;
  }
  /* (snel 10) de momentopname naar de liga, maar niet bij elk antwoord op een vraag: is er voor andere clubs niets veranderd, dan gaan de cijfers
     voor de docent en de munten hoogstens eens per SPAAR.wacht mee. De rest gaat mee als de pagina opent, bij /hier en als de leerling weggaat
     (standRest). Een echte wijziging (training, opstelling, verkoop, een behaald weekdoel) gaat altijd meteen. Alleen wat goed aankwam telt als verstuurd.
     Wat er verstuurd is, staat in de opslag (stand): dit object slaapt na een seconde of tien in en weet het anders niet meer.
     Gebruik hier geen timer, want die houdt het object wakker en die tijd kost geld, en nooit de wekker, want die wist de club (de bewaartermijn) */
  async standLees(){ if (this.stand === undefined) this.stand = (await this.ctx.storage.get("stand")) || null; return this.stand; }
  async standRest(){ if (this.tm && this.tm.div){ const st = await this.standLees(); if (st && st.open) await this.naarStand(true); } }
  async naarStand(altijd){
    const st = await this.standLees(), tm = this.tm; if (!tm) return;
    const s = snap(tm), leer = leerKort(tm), nu = Date.now(), tekst = JSON.stringify([s, !!(leer && leer.doel && leer.doel.klaar)]), h = C.hash(tekst) + ":" + tekst.length, nr = this.standNr = (this.standNr || 0) + 1;
    if (!altijd && SPAAR.aan && st && st.h === h && nu - st.t < SPAAR.wacht){
      if (!st.open){ st.open = 1; await this.ctx.storage.put("stand", st); }
      return;
    }
    /* kwam er tijdens het versturen nog iets bij (standNr), dan staat er weer iets open */
    const zet = async x => { if (SPAAR.aan && this.tm === tm){ this.stand = x; await this.ctx.storage.put("stand", x); } };
    try {
      const r = await this.naarLiga("zet", Object.assign(s, { leer, eco: ecoKort(tm) }));
      if (r && r.ok) await zet(this.standNr === nr ? { h, t: nu } : { h, t: nu, open: 1 });
      if (r && r.gem && this.tm && (r.gem !== this.tm.divGem || (r.kr || 0) !== (this.tm.divKr || 0))){ this.tm.divGem = r.gem; if (r.kr) this.tm.divKr = r.kr; else delete this.tm.divKr; await this.ctx.storage.put("club", this.tm); }
    } catch (e){ await zet({ h: "", t: 0, open: 1 }); console.warn("clubbaas: liga niet bereikt", e && e.message); }
  }
  async bewaarClub(stuurLiga){
    /* (v722) per week bijhouden wat er bij kwam en af ging: het verschil in munten sinds de vorige keer bewaren */
    { const tm = this.tm, wk = maandagVan(C.dagVan(Date.now())), e = tm.eco;
      if (!e) tm.eco = { w: wk, in: 0, uit: 0, m: tm.munten };
      else if (e.w !== wk) tm.eco = { w: wk, in: 0, uit: 0, m: e.m, vw: e.w, vin: e.in, vuit: e.uit };
      const d = tm.munten - tm.eco.m; if (d > 0) tm.eco.in += d; else if (d < 0) tm.eco.uit -= d; tm.eco.m = tm.munten; }
    if (C.updateAan("2.2")) zetNummers(this.tm, Date.now());
    /* een bod op een speler die hier niet meer is, kan niet doorgaan */
    if (this.tm.bod && !this.tm.spelers.some(s => s.id === this.tm.bod.id)) this.tm.bod = null;
    { const op = (this.tm.meldG || []).slice(); await this.ctx.storage.put("club", this.tm); this.meldOp = op; }
    if (stuurLiga && this.tm.div) await this.naarStand();
  }
  /* eenmalig (v615) voor een club (de hash van de naam): aanvullen tot twee talenten, en de twee beste talenten naar 71.
     Zonder melding in het clubnieuws. Ook als de liga om de stand vraagt, zodat de ranglijst in de krant ermee rekent. */
  talentGift(){
    const tm = this.tm;
    if (!tm || !tm.spelers || tm.talentGift || C.hash(String(tm.naam || "").trim().toLowerCase()) !== 428618952) return false;
    const bezet = {}; tm.spelers.forEach(s => { bezet[s.naam] = 1; });
    for (let i = tm.spelers.filter(s => s.jeugd).length; i < 2; i++){ const t2 = maakTalent(tm.id + ":gift:" + i, bezet); bezet[t2.naam] = 1; t2.car = carNieuw(tm); tm.spelers.push(t2); }
    tm.spelers.filter(s => s.jeugd).sort((x, y) => y.kw - x.kw).slice(0, 2).forEach(s => { if (s.kw < 71){ s.kw = 71; if (!s.pot || s.pot < 76) s.pot = 76; } });
    tm.talentGift = 1;
    return true;
  }
  /* tot wanneer deze club een verlengde transferdag heeft (0 = geen) */
  verlengd(){
    const tm = this.tm;
    let tot = 0;
    if (verlengUit(tm)) return 0;
    for (const g of verlengNu(Date.now())) if (achter(tm) || (naamIn(g.namen, tm.naam) && elfKw(snap(tm)) < LIJST_TOT_KW)) tot = Math.max(tot, g.tot);
    return tot;
  }
  /* mag deze club nu meedoen aan een veiling voor inhalers? */
  inhaalVeil(){
    const tm = this.tm;
    if (verlengUit(tm)) return false;
    return inhaalVeilNu(Date.now()).some(g => g.div === (tm.div || 1) && (achter(tm) || (naamIn(g.namen, tm.naam) && elfKw(snap(tm)) < LIJST_TOT_KW)));
  }
  /* de stand van de liga aanvullen met de verlengde transferdag van deze club */
  metVerleng(liga){
    const ext = liga && !liga.open && !(liga.venster && liga.venster.handDicht) ? this.verlengd() : 0;
    /* (v780) een inhaaldag die nog komt: zeg erbij of deze club dan al mag */
    if (!ext && liga && liga.venster && liga.venster.inhaal && !verlengUit(this.tm)) liga.venster = Object.assign({}, liga.venster, { inhaalIk: achter(this.tm) });
    if (!ext) return liga;
    liga.open = true;
    liga.venster = Object.assign({}, liga.venster, { open: true, extra: true, verleng: true, dicht: ext, opent: 0, opentExtra: false, weer: "" });
    return liga;
  }
  kwGiften(){
    const tm = this.tm, nu = Date.now();
    let iets = false;
    for (const g of KWGIFTEN){
      tm.giften = tm.giften || [];
      if (tm.giften.indexOf(g.id) >= 0 || C.dagVan(nu) > g.tot) continue;
      if (C.hash(String(tm.naam || "").trim().toLowerCase()) !== g.h || (tm.naamT && tm.naamT > g.voor)) continue;
      tm.giften.push(g.id); iets = true;
      tm.spelers.forEach(s => {
        if (s.huur || s.kw > g.max) return;
        const erbij = g.min + C.hash(g.id + ":" + s.id) % (g.plus - g.min + 1);
        s.kw += erbij;
        if (s.pot && s.pot < s.kw) s.pot = s.kw;
      });
    }
    return iets;
  }
  async spelerGiften(){
    const tm = this.tm, nu = Date.now();
    let iets = false;
    for (const g of SPELERGIFTEN){
      tm.giften = tm.giften || [];
      if (tm.giften.indexOf(g.id) >= 0 || C.dagVan(nu) > g.tot || !tm.div) continue;
      if (C.hash(String(tm.naam || "").trim().toLowerCase()) !== g.h || (tm.naamT && tm.naamT > g.voor)) continue;
      let r = null;
      try { r = await this.naarLiga("giftspeler", { id: tm.id, div: tm.div, pos: g.pos, min: g.min, max: g.max }); } catch (e){ r = null; }
      if (!r || !r.speler) continue;
      const sp = r.speler;
      tm.giften.push(g.id);
      tm.spelers.push({ id: sp.id, naam: sp.naam, rol: sp.rol, pos: sp.pos, kw: sp.kw, fit: 100, fitT: nu, car: carNaar(sp.car, tm) });
      iets = true;
    }
    return iets;
  }
  afronden(){
    const nu = Date.now(), tm = this.tm; let iets = false;
    tm.jobs = tm.jobs.filter(j => {
      if (j.eind > nu) return true;
      zetNiveau(tm, j.wat, j.naar); iets = true;
      if (tm.stadion >= 5) this.prestatie("stadion");
      tm.nieuws.unshift({ t: j.eind, s: "klaar", wat: j.wat, naar: j.naar });
      return false;
    });
    for (const v of NAAMVAST){
      if (tm.naamVast || tm.div !== v.div || naamSleutel(tm.naam).replace(/[^a-z0-9]/g, "").indexOf(v.naam.replace(/[^a-z0-9]/g, "")) !== 0 || (tm.naamT && tm.naamT > v.voor)) continue;
      tm.nieuws.unshift({ t: nu, s: "naamvast", oud: tm.naam, naam: v.nieuw });
      tm.naam = v.nieuw; tm.naamT = nu; tm.naamVast = true; iets = true;
    }
    for (const g of GIFTEN){
      tm.giften = tm.giften || [];
      if (tm.giften.indexOf(g.id) >= 0 || C.dagVan(nu) > g.tot) continue;
      { const nm = String(tm.naam || "").trim().toLowerCase(); if ((g.hash ? C.hash(nm) !== g.hash : nm !== g.naam) || (tm.naamT && tm.naamT > g.voor)) continue; }
      tm.giften.push(g.id); tm.munten += g.munten; iets = true;
      if (g.bezit){ tm.bezit = tm.bezit || []; g.bezit.forEach(b => { if (tm.bezit.indexOf(b) < 0) tm.bezit.push(b); }); }
      if (!g.stil) tm.nieuws.unshift({ t: nu, s: "gift", munten: g.munten });   /* stil: zonder bericht in het clubnieuws */
    }
    /* goaltunes zijn uit het spel gehaald: wie er een kocht, krijgt per tune de prijs terug. Een keer per club (tm.tuneTerug). */
    if (!tm.tuneTerug){
      tm.tuneTerug = true; iets = true;
      const oud = (tm.bezit || []).filter(b => C.TUNES_OUD.some(id => b === "tune:" + id));
      if (oud.length){
        tm.bezit = tm.bezit.filter(b => oud.indexOf(b) < 0); tm.munten += oud.length * R.tunePrijs;
        tm.nieuws.unshift({ t: nu, s: "tuneterug", n: oud.length, munten: oud.length * R.tunePrijs });
      }
      if (tm.goaltune && !C.TUNES.some(x => x[0] === tm.goaltune)) tm.goaltune = "";
    }
    /* een dag niet (of weinig) gespeeld: de dag erna aanvullen tot de helft van wat je per dag kunt verdienen,
       zodat je niet ver achterraakt. tm.aanvulTot is de laatste dag die al is afgerekend. */
    const vandaag = C.dagVan(nu), gisteren = C.dagVan(nu - 864e5);
    if (!tm.aanvulTot) { tm.aanvulTot = gisteren; iets = true; }
    else if (tm.aanvulTot < gisteren){
      let d = tm.aanvulTot, dagen = 0, munten = 0;
      for (let i = 0; i < 40 && d < gisteren; i++){
        d = C.dagVan(Date.parse(d + "T12:00:00Z") + 864e5);
        if (d >= vandaag) break;
        const verdiend = tm.dag && tm.dag.d === d ? tm.dag.m : 0, erbij = Math.max(0, R.dagMinimum - verdiend);
        if (erbij){ munten += erbij; dagen++; }
      }
      dagen = Math.min(dagen, R.inhaalDagen); munten = Math.min(munten, R.inhaalDagen * R.dagMinimum);
      tm.aanvulTot = gisteren; iets = true;
      if (munten){ tm.munten += munten; tm.nieuws.unshift({ t: nu, s: "aanvul", munten, dagen }); }
    }
    /* (v722) salarissen: elke week (vanaf maandag, bij je eerste bezoek) een deel van de waarde van je selectie. Niet in een
       vakantie, nooit meer dan je hebt, en een gemiste week wordt niet ingehaald. Een club die later begint betaalt pas de week erna. */
    { const wk = maandagVan(vandaag);
      if (R.salaris && wk >= R.salarisVanaf && tm.salarisWeek !== wk && !C.vakantieVan(nu)){
        const betaalt = !!tm.salarisWeek || wk === R.salarisVanaf;
        tm.salarisWeek = wk; iets = true;
        const sal = betaalt ? Math.min(tm.munten, C.salarisVan(tm.spelers)) : 0;
        if (sal > 0){ tm.munten -= sal; tm.nieuws.unshift({ t: nu, s: "salaris", munten: sal }); }
      } }
    tm.nieuws = tm.nieuws.slice(0, 12);
    return iets;
  }
  /* twee pagina's van dezelfde club (laptop en telefoon) halen na een speelronde tegelijk hun uitslagen op. /lees wacht daarom op de
     vorige: anders verwerken ze allebei dezelfde wedstrijd en tellen munten, zeges en goals dubbel.
     (2.2) Hetzelfde geldt voor alles wat munten kost of een speler laat komen of gaan (RIJ): twee opdrachten tegelijk zagen allebei nog de oude
     munten en plekken, en dan kocht je voor meer dan je had. De liga roept een club nooit met een van deze paden aan, dus wachten op elkaar kan niet */
  async clubFetch(p, o, url){
    if (!RIJ.has(p)) return this.clubVraag(p, o, url);
    const vorige = this.leesRij; let klaar;
    this.leesRij = new Promise(k => { klaar = k; });
    try { await vorige; return await this.clubVraag(p, o, url); } finally { klaar(); }
  }
  async clubVraag(p, o, url){
    const tm = await this.laadClub();
    if (p === "/weg") return json(await this.weg());
    /* is er een club? Voor de besloten trailer: die is alleen voor wie meedoet */
    if (p === "/heeft") return json({ ja: !!tm });
    /* alleen voor de liga: de stand van de club van dit moment (de basiself zoals hij nu staat) */
    if (p === "/snapnu"){ if (tm && this.talentGift()) await this.ctx.storage.put("club", tm); return json(tm ? Object.assign(snap(tm), { doel: tm.doel && tm.doel.seizoen === tm.seizoen && C.doel(tm.doel.k) ? tm.doel.k : "" }) : {}); }
    /* alleen voor de liga: een pushmelding naar de apparaten van deze club */
    if (p === "/pushnu") return json(tm ? await this.pushNu(o) : { geen: true });
    /* meldingen aan of uit op een apparaat, en welke soorten de club wil */
    if (p === "/push"){
      if (!tm) return json({ fout: "je hebt nog geen club" });
      if (!pushOpenbaar(this.env)) return json({ fout: "meldingen staan nog niet aan op de server" });
      let subs = (await this.ctx.storage.get("push")) || [];
      const eerst = subs.length;
      if (o.sub){
        const x = pushGeldig(o.sub);
        if (!x) return json({ fout: "dit apparaat kan geen meldingen krijgen" });
        subs = subs.filter(y => y.e !== x.e); x.t = Date.now(); subs.push(x); subs = subs.slice(-5);
      }
      if (typeof o.uit === "string") subs = subs.filter(y => y.e !== o.uit);
      if (o.sub || typeof o.uit === "string") await this.ctx.storage.put("push", subs);
      if (o.soort && typeof o.soort === "object"){ tm.pushSoort = { wed: o.soort.wed !== false, vragen: o.soort.vragen !== false, bod: o.soort.bod !== false }; await this.ctx.storage.put("club", tm); }
      if (!!eerst !== !!subs.length || o.sub){ try { await this.naarLiga("pushclub", { id: tm.id, aan: subs.length > 0 }); } catch (e){} }
      return json({ ok: true, n: subs.length, soort: tm.pushSoort || { wed: true, vragen: true, bod: true } });
    }
    if (p === "/termijn"){ if (tm && !(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + TERMIJN); return json({ ok: true }); }
    /* (2.4) de clubs op de spelerskaart, voor het Elftal van het jaar: alleen lezen, voor de liga */
    if (p === "/elfkaart"){ const cl = {}, n = new Set(Array.isArray(o.namen) ? o.namen : []); ((tm && tm.spelers) || []).forEach(s => { if (n.has(s.naam) && s.car && Array.isArray(s.car.cl)) cl[s.naam] = s.car.cl.map(x => ({ id: x.id, t: x.t || 0 })); }); return json({ cl }); }
    if (tm) await this.houdVast();
    /* de beheerder (docent) past een club aan: naam (en vastzetten), stadionnaam, sponsor, letters, rugnaam */
    if (p === "/beheer-zet"){
      if (!tm) return json({ fout: "deze club bestaat niet meer" }, 404);
      const nu = Date.now(), schoon = (s, n) => String(s || "").replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, n), wat = [];
      /* (2.1) de eigen tekst van een embleem: eerst weet de liga ervan, want daar staan de kopieen. Lukt dat niet, dan verandert er niets */
      const embWas = o.embleemTekst !== undefined && tm.embleem ? KLEDING.eigenTeksten(tm.embleem) : [];
      if (embWas.length){
        const r = await this.naarLiga("embleemweg", { i: KLEDING.merk(tm), t: embWas }).catch(() => null);
        if (!r || !r.ok) return json({ fout: "de tekst weghalen lukte niet. Probeer het nog eens" }, 503);
      }
      if (o.naam !== undefined){
        const naam = schoon(o.naam, 24);
        if (naam.length < 2) return json({ fout: "een clubnaam van minstens twee tekens" }, 400);
        if (naam !== tm.naam){
          /* (2.4) de oude naam staat ook in clubboeken, van deze club en van tegenstanders: de liga houdt bij wat er nu moet staan */
          const r = await this.naarLiga("naamweg", { i: tm.id, o: tm.naam, n: naam }).catch(() => null);
          if (!r || !r.ok) return json({ fout: "de naam veranderen lukte niet. Probeer het nog eens" }, 503);
          (tm.geschiedenis || []).forEach(g => { if (g.naam === tm.naam) g.naam = naam; });
          tm.nieuws.unshift({ t: nu, s: "naamvast", oud: tm.naam, naam, vast: !!o.vast }); tm.naam = naam; tm.naamT = nu; wat.push("naam");
        }
      }
      if (o.vast !== undefined && !!o.vast !== !!tm.naamVast){ tm.naamVast = !!o.vast; wat.push(o.vast ? "vast" : "vrij"); }
      if (o.stadionNaam !== undefined){ const s = schoon(o.stadionNaam, 28); if (s !== (tm.stadionNaam || "")){ tm.stadionNaam = s; wat.push("stadion"); } }
      if (o.sponsor !== undefined){ const s = C.sponsorOk(o.sponsor); if (s !== (tm.sponsor || "")){ tm.sponsor = s; wat.push("sponsor"); } }
      if (o.letters !== undefined){ const s = C.lettersOk(o.letters); if (s !== C.lettersOk(tm.letters)){ tm.letters = s; wat.push("letters"); } }
      if (o.rugnaam !== undefined){ const rug = C.rugOk(tm.rug), s = schoon(o.rugnaam, 12); if (s !== (rug.naam || "")){ tm.rug = C.rugOk(Object.assign({}, rug, { naam: s })); wat.push("rug"); } }
      /* de leerling kan de tekst ook niet terughalen uit Mijn ontwerpen of opnieuw typen (tm.embWeg) */
      if (embWas.length && KLEDING.zonderEigenTekst(tm.embleem)){
        wat.push("embleem"); tm.embWeg = (tm.embWeg || []).filter(t => embWas.indexOf(t) < 0).concat(embWas).slice(-20);
        const l = await this.ctx.storage.get("ontwerpen");
        if (Array.isArray(l) && l.filter(x => KLEDING.zonderEigenTekst(x.embleem, embWas)).length) await this.ctx.storage.put("ontwerpen", l);
      }
      /* (2.3) het spandoek of de sjaal weghalen, of toch terugzetten */
      if (o.doekWeg !== undefined && DOEK.haalWeg(tm, String(o.doekWeg))) wat.push("doek");
      if (o.doekTerug !== undefined && DOEK.zetTerug(tm, String(o.doekTerug))) wat.push("doek");
      /* buiten de verlengde transferdagen en de veilingen voor inhalers houden (stil: geen nieuwsbericht) */
      if (o.marktUit !== undefined && !!o.marktUit !== !!tm.marktUit){ if (o.marktUit) tm.marktUit = true; else delete tm.marktUit; wat.push("markt"); }
      if (wat.some(w => w !== "naam" && w !== "vast" && w !== "vrij" && w !== "markt")) tm.nieuws.unshift({ t: nu, s: "beheer" });
      tm.nieuws = tm.nieuws.slice(0, 12);
      if (wat.length) await this.bewaarClub(true);
      return json({ ok: true, wat, club: { naam: tm.naam, vast: !!tm.naamVast, marktUit: verlengUit(tm), ...uiterlijk(tm), embleemTekst: KLEDING.eigenTeksten(tm.embleem).join(" / "), doek: DOEK.vol(tm), doekEigen: !!(tm.doek && tm.doek.d && tm.doek.d.tekst !== undefined), doekWeg: tm.doekWeg } });
    }
    if (p === "/lees"){
      if (!tm) return json({ nieuw: true });
      const licht = !!(url && url.searchParams && url.searchParams.get("licht"));
      let veranderd = this.afronden();
      if (await this.spelerGiften()) veranderd = true;
      if (this.kwGiften()) veranderd = true;
      if (noodElf(tm)){ zorgElf(tm); veranderd = true; }
      if (zetHerstel(tm, Date.now())) veranderd = true;
      /* genezen spelers: de blessure eraf */
      { const nu = Date.now(); tm.spelers.forEach(s => { if (s.blessure && s.blessure <= nu){ delete s.blessure; veranderd = true; } }); }
      /* (v604) terug van de academie: beter geworden en weer inzetbaar */
      { const nu = Date.now(); let terug = false;
        tm.spelers.forEach(s => {
          if (!s.academie || s.academie > nu) return;
          const van = s.kw; s.kw = Math.min(99, s.kw + R.academiePlus); if (s.pot && s.kw > s.pot) s.pot = s.kw;
          tm.nieuws.unshift({ t: s.academie, s: "academie", naam: s.naam, van, kw: s.kw });
          delete s.academie; s.fit = 100; s.fitT = nu; terug = true;
        });
        if (terug){ tm.nieuws = tm.nieuws.slice(0, 12); zorgElf(tm); veranderd = true; } }
      /* gehuurde spelers waarvan de huur voorbij is, gaan terug naar hun club (die krijgt ze via de liga) */
      /* (v779) huurspelers die weggaan: hun spelerskaart gaat pas terug als de uitslagen van hun laatste wedstrijden hier verwerkt zijn */
      let huurWeg = []; const talRaak = [];
      { const nu = Date.now(), weg = tm.spelers.filter(s => s.huur && s.huur.tot <= nu);
        /* een gehuurd talent is hier doorgegroeid: dat gaat mee terug */
        huurWeg = weg.filter(s => s.car);
        for (const s of weg) if (s.jeugd){ try { await this.naarLiga("huur-kw", { naam: s.naam, kw: s.kw, groei: s.groei || 0 }); } catch (e){ console.warn("clubbaas: groei van huurtalent niet gemeld", e && e.message); } }
        if (weg.length){ tm.spelers = tm.spelers.filter(s => weg.indexOf(s) < 0); weg.forEach(s => tm.nieuws.unshift({ t: nu, s: "huurklaar", naam: s.naam, club: s.huur.club })); tm.nieuws = tm.nieuws.slice(0, 12); zorgElf(tm); veranderd = true; } }
      /* clubs van voor de echte posities: elke speler krijgt een positie in zijn linie en een echte
         naam die nog niemand heeft (de liga deelt ze uit); de spelers zelf blijven */
      if (tm.namen !== C.NAMEN_VERSIE){
        geefRollen(tm.spelers);
        let namen = null;
        try { namen = (await this.naarLiga("namen", { id: tm.id, spelers: tm.spelers.filter(s => !s.jeugd).map(s => ({ id: s.id, rol: s.rol, kw: s.kw })) })).namen; } catch (e){ console.warn("clubbaas: namen ophalen mislukt", e && e.message); }
        if (zetNamen(tm, namen)){ tm.namen = C.NAMEN_VERSIE; veranderd = true; }
      }
      if (tm.div){
        try {
          const u = await this.naarLiga("uitslag", { id: tm.id, gehad: this.meldOp || [], sinds: tm.laatste, bekerSinds: tm.laatsteBeker || "", zoek: zonderFinale(tm), sp: C.updateAan("2.4") ? tm.spelers.map(s => [s.id, s.naam]) : undefined });
          /* bekers van voor v803: de finale erbij zoeken, een keer */
          if (u && u.fin && zetFinales(tm, u.fin)) veranderd = true;
          if (this.updNieuw){ this.updNieuw = false; veranderd = true; }
          /* (v780) vanaf wanneer de herbouw van de spelerskaarten niet meer telt */
          if (u && u.carT0 && tm.carT0 !== u.carT0){ tm.carT0 = u.carT0; veranderd = true; }
          /* (v779) wedstrijden die een huurspeler hier nog speelde voor zijn huur afliep */
          if (huurWeg.length){ const tw = { id: tm.id, naam: tm.naam, spelers: huurWeg, carT0: tm.carT0 }; (u.beker || []).concat(u.lijst || []).forEach(x => carNa(tw, x)); }
          /* (v779) de spelerskaart: eenmalig opbouwen, daarna bij elke wedstrijd bijwerken */
          if (carMigreer(tm)) veranderd = true;
          /* de Klassenbeker: munten, moeheid (net als een gewone wedstrijd) en de beker voor de winnaar */
          (u.beker || []).forEach(x => {
            tm.munten += x.munten || 0; tm.laatsteBeker = x.dag;
            /* (v780) supporters ook na een bekerwedstrijd, net als in de competitie; niet na een walk-over of een vriendschappelijk toernooi */
            if (!x.walk && !x.vriend && (x.u === "w" || x.u === "g" || x.u === "v") && typeof x.voor === "number"){ tm.fansVorig = tm.fans || R.fansStart; tm.fans = C.fansNa(tm.fansVorig, x.u, false, tm.stadion); }
            tm.spelers.forEach(s => { const f = x.moe && x.moe[s.id]; if (f){ s.fit = Math.max(0, C.fitNu(s, x.t) - f); s.fitT = x.t; } });
            if (x.winnaar){ tm.bekers = (tm.bekers || []).concat([{ nr: x.nr, t: x.t, soort: x.kerst ? "kerst" : x.supercup ? "super" : "klassen", seizoen: tm.seizoen, ...finaleVan(x) }]); if (huldeMag(x.t)) huldeErbij(tm, tm.bekers[tm.bekers.length - 1], Date.now()); this.prestatie("beker"); }
            else if (x.plek === 2 || x.plek === 3) tm.bekers = (tm.bekers || []).concat([{ nr: x.nr, t: x.t, soort: x.kerst ? "kerst" : "klassen", plek: x.plek, seizoen: tm.seizoen, ...finaleVan(x) }]);
            carNa(tm, x);
            const n = Object.assign({ s: "beker" }, x); delete n.moe; delete n.tk; delete n.sp;
            tm.nieuws.unshift(n);
            veranderd = true;
          });
          /* de prijzen van de Lentebeker: de liga noemt ze elke keer, de club zet erbij wat er nog niet staat. Zilver heeft altijd een plek (geen ster) */
          (u.lente || []).forEach(x => {
            if ((tm.bekers || []).some(b => b.soort === x.soort && b.nr === x.nr)) return;
            const goud = x.soort === "lente" && x.plek === 1;
            tm.bekers = (tm.bekers || []).concat([Object.assign({ nr: x.nr, t: x.t || Date.now(), soort: x.soort, seizoen: x.sz }, goud ? {} : { plek: x.plek }, x.wed ? { wed: x.wed } : {})]);
            if (goud && this.prestatie("beker")) tm.nieuws[0].lente = 1;   /* zo wacht dit bericht op de pagina tot je de finale zag */
            veranderd = true;
          });
          /* (2.4) het Elftal van het jaar: na de onthulling een teken op de spelerskaart en een prijs voor de club. De liga noemt ze elke keer */
          if (u.elfjaar){
            const e = u.elfjaar;
            e.teken.forEach(w => tm.spelers.filter(s => s.naam === w.naam).forEach(s => { const c = s.car = s.car || carNaar(null, tm, Date.now()); if ((c.ej || []).some(x => x.j === e.jaar)) return; c.ej = (c.ej || []).concat([Object.assign({ j: e.jaar }, w.ster ? { s: 1 } : {})]); veranderd = true; }));
            if (e.prijs.length && !(tm.elfjaar || []).some(x => x.jaar === e.jaar)){ tm.elfjaar = (tm.elfjaar || []).concat([{ jaar: e.jaar, t: e.t, sp: e.prijs }]); tm.nieuws.unshift({ t: e.t, s: "elfjaar", namen: e.prijs.map(x => x.naam) }); veranderd = true; }
          }
          if (await this.meldingen(u.meld)) veranderd = true;
          /* (2.3) het gevolgde talent: zijn eerste wedstrijd en zijn eerste goal. De krant hoort het pas als de club bewaard is */
          if (tm.tal) (u.lijst || []).concat(u.beker || []).sort((a, b) => (a.t || 0) - (b.t || 0)).forEach(x => { talRaak.push(...talentStap(tm.tal.per, tm.spelers, x)); });
          (u.lijst || []).concat(u.beker || []).forEach(x => {
            /* talenten groeien door te spelen */
            tm.spelers.forEach(s => {
              if (!s.jeugd || !(x.moe && x.moe[s.id] != null) || s.kw >= s.pot) return;
              s.groei = (s.groei || 0) + 1;
              if (s.groei % R.jeugdGroeiPer === 0){ s.kw++; if (s.kw % 5 === 0 || s.kw >= s.pot) tm.nieuws.unshift({ t: x.t, s: "talent", naam: s.naam, kw: s.kw, klaar: s.kw >= s.pot }); if (s.kw >= s.pot) this.prestatie("talent"); }
            });
          });
          (u.lijst || []).forEach(x => {
            const szVan = x.sz || tm.seizoen;
            tm.munten += x.munten; tm.laatste = x.dag; if (x.u === "w" && !x.vrij) tm.zeges++;
            if (x.derby && tm.rivaal && x.derbyId === tm.rivaal.id){
              tm.rivaal[x.u] = (tm.rivaal[x.u] || 0) + 1;
              /* de laatste onderlinge duels, en de Derbybeker: die staat bij wie de laatste derby won (gelijk: hij blijft staan) */
              tm.rivaal.lijst = (tm.rivaal.lijst || []).concat({ t: x.t, voor: x.voor, tegen: x.tegenGoals, thuis: !!x.thuis, u: x.u }).slice(-6);
              const had = tm.rivaal.beker || "";
              if (x.u === "w") tm.rivaal.beker = "ik"; else if (x.u === "v") tm.rivaal.beker = "rivaal";
              if (tm.rivaal.beker === "ik" && had !== "ik"){ tm.munten += R.derbyBeker; tm.nieuws.unshift({ t: x.t, s: "derbybeker", naam: tm.rivaal.naam, munten: R.derbyBeker }); }
              else if (tm.rivaal.beker === "rivaal" && had === "ik") tm.nieuws.unshift({ t: x.t, s: "derbybeker", naam: tm.rivaal.naam, kwijt: true });
            }
            if (!x.vrij){
              carNa(tm, x);
              const r = tm.reeks = tm.reeks || { nul: 0, ong: 0 };
              if (x.u === "v"){ this.gtel("verl"); tm.gtV = Date.now(); }
              r.nul = x.tegenGoals === 0 ? r.nul + 1 : 0; r.ong = x.u !== "v" ? r.ong + 1 : 0;
              if (x.u === "w") this.prestatie("zege");
              if (r.nul >= 3) this.prestatie("muur");
              if (r.ong >= 5) this.prestatie("reeks");
              if (x.derby && x.u === "w") this.prestatie("derby");
              /* het seizoen tot nu toe, voor de geschiedenis. Een uitslag van het volgende seizoen telt daar mee, niet bij het oude (zie ditVan) */
              const sz = ditVan(tm, szVan);
              (x.scorers || []).forEach(n => { sz.goals[n] = (sz.goals[n] || 0) + 1; });
              /* (2.4) punten en goals voor de tussenstappen van het seizoensdoel */
              sz.dv = (sz.dv || 0) + (x.voor || 0); sz.pt = (sz.pt || 0) + (x.u === "w" ? 3 : x.u === "g" ? 1 : 0);
              if (szVan === tm.seizoen) stappenKlaar(tm, x.t);
              const marge = x.voor - x.tegenGoals;
              if (marge > 0 && (!sz.groot || marge > sz.groot.voor - sz.groot.tegen)) sz.groot = { voor: x.voor, tegen: x.tegenGoals, naam: x.tegen };
              /* supporters: winst trekt publiek, verlies kost wat */
              tm.fansVorig = tm.fans || R.fansStart;
              tm.fans = C.fansNa(tm.fansVorig, x.u, !!(x.derby && tm.rivaal && x.derbyId === tm.rivaal.id), tm.stadion);
              if (x.underdog && x.u === "w") tm.fans = Math.min(R.fansMax, Math.round(tm.fans * (1 + R.underdogFans / 100)));
              /* clubrecords over alle seizoenen; de eerste keer opgebouwd uit de geschiedenis */
              if (!tm.rec){
                const rec = tm.rec = { groot: null, meeste: null, reeks: 0, reeksNu: 0, goals: {} };
                const beter = (a, b) => !a || (b.voor - b.tegen) > (a.voor - a.tegen);
                (tm.geschiedenis || []).forEach(g => {
                  if (g.groot && beter(rec.groot, g.groot)) rec.groot = Object.assign({ seizoen: g.seizoen }, g.groot);
                  if (g.topscorer) rec.goals[g.topscorer.naam] = (rec.goals[g.topscorer.naam] || 0) + g.topscorer.g;
                });
                if (sz.groot && beter(rec.groot, sz.groot)) rec.groot = Object.assign({ seizoen: sz.seizoen }, sz.groot);
                Object.keys(sz.goals).forEach(n => { rec.goals[n] = (rec.goals[n] || 0) + sz.goals[n]; });
              } else {
                const rec = tm.rec;
                if (marge > 0 && (!rec.groot || marge > rec.groot.voor - rec.groot.tegen)) rec.groot = { voor: x.voor, tegen: x.tegenGoals, naam: x.tegen, seizoen: szVan };
                (x.scorers || []).forEach(n => { rec.goals[n] = (rec.goals[n] || 0) + 1; });
              }
              {
                const rec = tm.rec;
                if (!rec.meeste || x.voor > rec.meeste.voor) rec.meeste = { voor: x.voor, tegen: x.tegenGoals, naam: x.tegen, seizoen: szVan };
                rec.reeksNu = x.u === "w" ? (rec.reeksNu || 0) + 1 : 0;
                rec.reeks = Math.max(rec.reeks || 0, rec.reeksNu);
                /* niet eindeloos groeien: de beste 40 scorers bewaren */
                const nm = Object.keys(rec.goals); if (nm.length > 60){ const keep = {}; nm.sort((a, b) => rec.goals[b] - rec.goals[a]).slice(0, 40).forEach(n => { keep[n] = rec.goals[n]; }); rec.goals = keep; }
              }
            }
            if (x.tegenGoals === 0 && !x.vrij) this.prestatie("nul");
            if (x.voor >= 5) this.prestatie("festijn");
            { const tel = {}; (x.scorers || []).forEach(n => { tel[n] = (tel[n] || 0) + 1; }); if (Object.keys(tel).some(n => tel[n] >= 3)) this.prestatie("hattrick"); }
            /* schorsingen gelden alleen in de competitie */
            if (!x.vrij){
              tm.spelers.forEach(s => { if (s.geschorst > 0 && !(x.moe && x.moe[s.id])) s.geschorst--; });
              Object.keys(x.kaarten || {}).forEach(id => {
                const s = tm.spelers.filter(y => y.id === id)[0], k = x.kaarten[id];
                if (!s || !k) return;
                if (k.rood){ s.geschorst = 1; s.geel = 0; tm.nieuws.unshift({ t: x.t, s: "schorsing", naam: s.naam, rood: true }); }
                else if (k.geel){ s.geel = (s.geel || 0) + k.geel; if (s.geel >= R.geelSchorsing){ s.geschorst = 1; s.geel = 0; tm.nieuws.unshift({ t: x.t, s: "schorsing", naam: s.naam }); } }
              });
              /* soms raakt een speler geblesseerd: wie moe was, vaker. De medische staf maakt het korter */
              const rb = C.rng(C.hash("blessure:" + tm.id + ":" + x.t)), kand = tm.spelers.filter(s => x.moe && x.moe[s.id] && !((s.blessure || 0) > x.t));
              if (kand.length && rb() < R.blessureKans){
                const gew = kand.map(s => C.fitNu(s, x.t) < 40 ? 2 : 1), som = gew.reduce((a, b) => a + b, 0); let k = rb() * som, s = kand[0];
                for (let i = 0; i < kand.length; i++){ k -= gew[i]; if (k < 0){ s = kand[i]; break; } }
                const dagen = Math.max(1, Math.round((R.blessureDagen[0] + Math.floor(rb() * (R.blessureDagen[1] - R.blessureDagen[0] + 1))) * (R.medischBlessure[tm.medisch || 1] || 1)));
                s.blessure = x.t + dagen * 864e5;
                tm.nieuws.unshift({ t: x.t, s: "blessure", naam: s.naam, dagen, tot: s.blessure });
              }
            }
            /* wie speelde, is moe; herstel telt vanaf de wedstrijd */
            tm.spelers.forEach(s => { const f = x.moe[s.id]; if (f){ s.fit = Math.max(0, C.fitNu(s, x.t) - f); s.fitT = x.t; } });
            if (x.ronde && szVan !== tm.seizoen){ const d = ditVan(tm, szVan); d.r = Math.max(x.ronde, d.r || 0); }
            else if (x.ronde) tm.szRonde = { seizoen: tm.seizoen, r: Math.max(x.ronde, tm.szRonde && tm.szRonde.seizoen === tm.seizoen ? tm.szRonde.r : 0) };
            if (!x.vrij){
              const elfNu = (tm.basis || []).map(id => tm.spelers.find(s => s.id === id)).filter(Boolean);
              const gemNu = elfNu.length ? Math.round(elfNu.reduce((a, s) => a + s.kw, 0) / elfNu.length) : 0;
              tm.vormlijst = [{ t: x.t, dag: x.dag, r: x.ronde, u: x.u, v: x.voor, tg: x.tegenGoals, naar: x.tegen, th: !!x.thuis, g: gemNu }].concat(tm.vormlijst || []).slice(0, 30);
            }
            tm.nieuws.unshift({ t: x.t, s: x.vrij ? "vrij" : "wedstrijd", ronde: x.ronde, dag: x.dag, div: x.div, m: x.m, tegen: x.tegen, thuis: x.thuis, voor: x.voor, tegenGoals: x.tegenGoals, u: x.u, munten: x.munten, goals: x.goals || [], derby: !!x.derby, underdog: x.underdog || undefined });
            /* in de transferperiode biedt soms een computerclub op een van je spelers */
            if (u.open && !tm.bod && Math.random() < 0.35){
              const kan = tm.spelers.filter(s => s.pos !== "KEE" && !s.huur && !((s.academie || 0) > Date.now()));
              const s = kan[Math.floor(Math.random() * kan.length)];
              if (s) tm.bod = { id: s.id, naam: s.naam, club: C.BOTCLUBS[Math.floor(Math.random() * C.BOTCLUBS.length)], prijs: Math.round(basisWaarde(s) * (1.1 + Math.random() * 0.3) / 10) * 10 };
            }
            veranderd = true;
          });
          if (u.div && u.div !== tm.div){ tm.div = u.div; veranderd = true; }
          /* (v780) de spelerskaart met terugwerkende kracht: is de herbouw in de liga klaar, dan krijgt elke speler die nog geen
             herbouwde kaart heeft (ook wie later binnenkomt) zijn hele carriere uit alle bewaarde wedstrijden */
          if (u.carKlaar && tm.spelers.some(s => !s.car || !s.car.hv)){
            try {
              const h = await this.naarLiga("car-herbouw", { id: tm.id, namen: tm.spelers.filter(s => !s.car || !s.car.hv).map(s => s.naam) });
              if (h && h.ok && h.lijst){ tm.spelers.forEach(s => { if (!s.car || !s.car.hv) s.car = carHerbouwd(tm, s, h.lijst[s.naam] || null, h.T0); }); veranderd = true; }
            } catch (e){ console.warn("clubbaas: herbouwde spelerskaarten niet opgehaald", e && e.message); }
          }
          /* eenmalig: een kaart die bij de herbouw de duels van een naamgenoot kreeg, alsnog goed zetten */
          if (u.carKlaar && !tm.carNaamH){
            const l = tm.spelers.filter(s => carVreemd(tm, s));
            try {
              const h = l.length ? await this.naarLiga("car-herbouw", { namen: l.map(s => s.naam) }) : { ok: true, lijst: {} };
              if (h && h.ok && h.lijst){ l.forEach(s => { s.car = carHersteld(tm, s, h.lijst[s.naam], h.T0); }); tm.carNaamH = 1; veranderd = true; }
            } catch (e){ console.warn("clubbaas: kaarten van naamgenoten niet nagekeken", e && e.message); }
          }
          /* eenmalig: talenten groeien tot tussen 76 en 84 */
          /* eenmalig (v560): leesvragen die door het dagmaximum minder dan R.leesGoed opleverden, alsnog uitbetalen.
             Welk bedrag er toen bij kwam is niet bewaard: een club die vandaag aan het maximum zit, krijgt ze voor elk goed antwoord */
          if (!tm.leesTerug){
            const goed = (tm.gelezen || []).filter(x => x.goed && x.m === undefined).length;
            const vol = tm.dag && tm.dag.d === C.dagVan(Date.now()) && tm.dag.m >= R.dagMax;
            if (goed && vol){ tm.munten += goed * 15; (tm.nieuws = tm.nieuws || []).unshift({ t: Date.now(), s: "leesterug", n: goed, munten: goed * 15 }); }
            tm.leesTerug = 1; veranderd = true;
          }
          if (!tm.potV){ tm.spelers.forEach(s => { if (s.jeugd && (s.pot < 76 || s.pot > 84)) s.pot = 76 + C.hash(s.id + ":pot") % 9; }); tm.potV = 1; veranderd = true; }
          /* herstel: een talent dat voor v601 werd gekocht of gehuurd, hield zijn plafond maar was geen talent meer */
          tm.spelers.forEach(s => { if (s.pot && !s.jeugd){ s.jeugd = true; s.groei = s.groei || 0; veranderd = true; } });
          if (this.talentGift()) veranderd = true;
          /* eenmalig: de supporters uitrekenen over de competitiewedstrijden die al gespeeld zijn */
          /* eenmalig (v561): de clubrecords opnieuw opbouwen uit alle bewaarde competitiewedstrijden */
          if (!tm.recHer){
            try {
              const h = await this.naarLiga("rechist", { id: tm.id });
              if (h && h.ok){ tm.rec = herbouwRecords(tm.rec, h.lijst, tm.geschiedenis || []); tm.recHer = 1; veranderd = true; }
            } catch (e){}
          }
          if (!tm.fansHer){
            try {
              const h = await this.naarLiga("fanshist", { id: tm.id });
              if (h && h.ok){
                let f = R.fansStart, vorig = f;
                for (const x of h.lijst){ vorig = f; f = C.fansNa(f, x.u, !!(x.derby && tm.rivaal && x.derbyId === tm.rivaal.id)); }
                tm.fans = f; tm.fansVorig = vorig; tm.fansHer = 1; veranderd = true;
              }
            } catch (e){}
          }
          (u.einden || []).forEach(e => {
            const mijn = e.per && e.per[tm.id];
            tm.geschiedenis = tm.geschiedenis || [];
            if (!mijn || tm.geschiedenis.some(g => g.seizoen === e.seizoen)) return;
            const sz = tm.dit && tm.dit.seizoen === e.seizoen ? tm.dit : (tm.ditNa || {})[e.seizoen] || { goals: {}, groot: null };
            const top = Object.keys(sz.goals).sort((a, b) => sz.goals[b] - sz.goals[a])[0];
            /* het seizoensdoel: gehaald levert munten op */
            let doelUit = null;
            if (tm.doel && tm.doel.seizoen === e.seizoen && C.doel(tm.doel.k)){
              /* (2.4) met tussenstappen is een deel van de beloning al betaald */
              const st = stapMunten(tm.doel), ok = C.doelGehaald(tm.doel.k, mijn.plek, mijn.van), m = ok ? (tm.doel.st ? tm.doel.rest || 0 : C.doel(tm.doel.k)[3]) : 0;
              doelUit = Object.assign({ k: tm.doel.k, ok, m: m + (ok ? st : 0) }, tm.doel.st ? { st } : {});
              if (m) tm.munten += m;
              tm.nieuws.unshift({ t: Date.now(), s: "doel", k: tm.doel.k, ok, munten: m, st: st || undefined, seizoen: e.seizoen, plek: mijn.plek });
            }
            /* het gala: munten per gewonnen prijs */
            const galaWon = mijn.gala || [];
            /* de voorspelling wie er kampioen wordt */
            if (mijn.kv){ if (mijn.kv.m) tm.munten += mijn.kv.m; tm.nieuws.unshift({ t: Date.now(), s: "kampvsp", naam: mijn.kv.naam, kamp: mijn.kv.kamp, ok: !!mijn.kv.ok, munten: mijn.kv.m || 0, seizoen: e.seizoen }); }
            if (galaWon.length){ const m = galaWon.length * R.galaMunten; tm.munten += m; tm.nieuws.unshift({ t: Date.now(), s: "gala", k: galaWon, munten: m, seizoen: e.seizoen }); }
            /* de duurste aankoop van dit seizoen, uit het nieuws */
            const sinds = tm.szStart || Date.now() - 120 * 864e5;
            const aank = (tm.nieuws || []).filter(n => n.t >= sinds && (n.s === "koop" || n.s === "veiling" || n.s === "overgenomen" || n.s === "legende"))
              .map(n => ({ naam: n.naam, prijs: n.prijs || n.bedrag || 0 })).sort((a, b) => b.prijs - a.prijs)[0] || null;
            tm.geschiedenis.push(Object.assign({ seizoen: e.seizoen, naam: tm.naam, topscorer: top ? { naam: top, g: sz.goals[top] } : null, groot: sz.groot,
              prijzen: (tm.bekers || []).filter(b => b.seizoen === e.seizoen).map(b => b.plek ? b.soort + ":" + b.plek : b.soort), doel: doelUit, aankoop: aank, galaLijst: e.gala || [] }, mijn));
            tm.geschiedenis = tm.geschiedenis.slice(-20);
            if (mijn.plek === 1) { const w = tm.nieuws.filter(n => n.s === "wedstrijd" && n.dag)[0]; if (huldeMag(e.t || (w && w.t))) huldeErbij(tm, { soort: "schaal", seizoen: e.seizoen, div: mijn.div, na: w && { dag: w.dag, div: w.div, m: w.m, t: w.t } }, Date.now()); }
            if (mijn.plek === 1) this.prestatie("kampioen");
            /* (2.4) het laatste seizoen van een schooljaar: de tellers van dit moment vasthouden voor het clubboek */
            { const j = C.boekJaren(tm.geschiedenis)[0], sl = j && j.seizoenen[j.seizoenen.length - 1] === e.seizoen ? j.jaar : ""; if (sl){ const f = tm.boekFoto = tm.boekFoto || {}; f[sl] = { goed: tm.goedTotaal || 0, kent: kentVan(tm) }; Object.keys(f).sort().slice(0, -3).forEach(k => { delete f[k]; }); } }
            veranderd = true;
          });
          if (u.seizoen && u.seizoen !== tm.seizoen){ tm.seizoen = u.seizoen; tm.szStart = Date.now(); tm.gekocht = []; tm.spelers.forEach(s => { s.geel = 0; }); veranderd = true; }
          if (tm.ditNa){ ditWissel(tm); veranderd = true; }
          if (!u.open && tm.bod){ tm.bod = null; veranderd = true; }
          /* (2.4) wie zijn doel koos voordat de update openging, krijgt de tussenstappen er in de eerste rondes bij. Loopt het seizoen al langer, dan
             blijft het doel precies zoals het was */
          if (C.updateAan("2.4") && tm.doel && tm.doel.seizoen === tm.seizoen && !tm.doel.st && (tm.szRonde && tm.szRonde.seizoen === tm.seizoen ? tm.szRonde.r : 0) < R.doelTot && zetStappen(C, tm, Date.now())){ stappenKlaar(tm, Date.now()); tm.nieuws = tm.nieuws.slice(0, 12); veranderd = true; }
          /* de eerste blik op de jeugddag: de vier posities liggen vanaf nu vast, zodat de krant niets laat zien wat later anders is */
          if (tm.seizoen === 1 && tm.jeugdSeizoen && !tm.jeugdBlik && C.hypeAan("jeugd") && C.updateT("2.3") < Infinity){
            const bezet = {}, r = []; tm.spelers.forEach(s => { bezet[s.naam] = 1; });
            for (let i = 0; i < 4; i++){ const t2 = maakTalent(tm.id + ":jeugddag:2:" + i, bezet); bezet[t2.naam] = 1; r.push(t2.rol); }
            tm.jeugdBlik = { sz: 2, r }; veranderd = true;
          }
          if (tm.jeugdBlik && tm.seizoen > tm.jeugdBlik.sz){ delete tm.jeugdBlik; veranderd = true; }
          /* (2.3) de jeugddag: vier talenten melden zich en de leerling kiest er twee. Wie niet kiest (drie weken, of tot het
             volgende seizoen) krijgt er vanzelf twee. Een nieuwe club begint zoals altijd met twee talenten. */
          /* zolang de selectie vol is, wachten de talenten dit seizoen: anders gaan ze ongemerkt verloren */
          if (tm.jeugddag && tm.jeugddag.sz === tm.seizoen && tm.jeugddag.tot < Date.now() + 7 * 864e5 && tm.spelers.length >= R.selectieMax(tm.complex)){ if (tm.jeugddag.tot < Date.now() + 6 * 864e5){ tm.jeugddag.tot = Date.now() + 7 * 864e5; veranderd = true; } }
          if (tm.jeugddag && (tm.jeugddag.sz !== tm.seizoen || tm.jeugddag.tot < Date.now())){ this.jeugdKies([]); veranderd = true; }
          /* wisselt het seizoen net voor de update opengaat, dan wachten de talenten daarop */
          const jd = C.updateT("2.3") - Date.now(), wachtJd = !!tm.jeugdSeizoen && jd > 0 && jd < 30 * 864e5;
          if (tm.seizoen && tm.jeugdSeizoen && tm.jeugdSeizoen !== tm.seizoen && C.updateAan("2.3")){
            const bezet = {}, kand = []; tm.spelers.forEach(s => { bezet[s.naam] = 1; });
            for (let i = 0; i < 4; i++){ const t2 = maakTalent(tm.id + ":jeugddag:" + tm.seizoen + ":" + i, bezet); bezet[t2.naam] = 1; t2.pot--; const rb = tm.jeugdBlik && tm.jeugdBlik.sz === tm.seizoen && tm.jeugdBlik.r[i]; if (rb && C.ROLLEN[rb]){ t2.rol = rb; t2.pos = C.ROLLEN[rb][1]; } kand.push(t2); }
            tm.jeugddag = { sz: tm.seizoen, tot: Date.now() + 21 * 864e5, kand }; tm.jeugdSeizoen = tm.seizoen; veranderd = true;
          }
          if (tm.seizoen && tm.jeugdSeizoen !== tm.seizoen && !wachtJd){
            const bezet = {}; tm.spelers.forEach(s => { bezet[s.naam] = 1; });
            const nieuw = [];
            for (let i = 0; i < R.jeugdPerSeizoen && tm.spelers.length < R.selectieMax(tm.complex); i++){ const t2 = maakTalent(tm.id + ":jeugd:" + tm.seizoen + ":" + i, bezet); bezet[t2.naam] = 1; t2.car = carNieuw(tm); tm.spelers.push(t2); nieuw.push(t2.naam); }
            tm.jeugdSeizoen = tm.seizoen; veranderd = true;
            if (nieuw.length) tm.nieuws.unshift({ t: Date.now(), s: "jeugd", namen: nieuw });
          }
          /* pas hier: de wedstrijden van voor dit bezoek zijn nu verwerkt, dus het is te zien of de club al gespeeld heeft */
          if (tm.namenOpen && await this.namenLater()) veranderd = true;
        } catch (e){ console.warn("clubbaas: uitslag ophalen mislukt", e && e.message); }
      }
      /* (v779) de spelerskaart van een huurspeler die weg is, met de wedstrijden die hij hier speelde */
      for (const s of huurWeg){ try { await this.naarLiga("huur-car", { id: tm.id, naam: s.naam, car: s.car }); } catch (e){ console.warn("clubbaas: spelerskaart van huurspeler niet gemeld", e && e.message); } }
      /* veilingen: overboden (munten terug) of gewonnen (de speler komt erbij) */
      if (tm.div && tm.biedt && Object.keys(tm.biedt).length){
        try {
          const vm = await this.naarLiga("veilmeld", { id: tm.id, gehad: this.meldOp || [], div: tm.div });
          if (await this.meldingen(vm.lijst)) veranderd = true;
        } catch (e){ console.warn("clubbaas: veilingen ophalen mislukt", e && e.message); }
      }
      /* (2.2) de eerste keer na de update krijgt iedereen zijn vaste rugnummer */
      if (C.updateAan("2.2") && zetNummers(tm, Date.now())) veranderd = true;
      if (veranderd) await this.bewaarClub(true); await this.standRest();   /* (snel 10) */
      if (talRaak.length) await this.talentGoal(talRaak);
      let liga = null;
      try { liga = this.metVerleng(await this.naarLiga("stand", { div: tm.div, id: tm.id, licht })); } catch (e){ liga = null; console.error("clubbaas: de stand ophalen mislukt", e && e.stack || e); }
      { const oef = liga && liga.oefen && liga.oefen.vandaag && this.oefenGespeeld(liga.oefen.vandaag); if (oef || this.updNieuw){ this.updNieuw = false; await this.bewaarClub(false); } }
      return json({ club: this.publiek(), liga });
    }
    if (p === "/start"){
      if (tm) return json({ fout: "je hebt al een club" }, 409);
      const naam = String(o.naam || "").replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
      { const f = clubnaamFout(naam); if (f) return json({ fout: f }, 400); }
      const k1 = C.kleurOk(o.k1) ? o.k1 : "#F26749", k2 = C.kleurOk(o.k2) && o.k2 !== k1 ? o.k2 : (k1 === "#FBF6F1" ? "#204ECF" : "#FBF6F1");
      this.tm = nieuweClub(String(o.id || "").slice(0, 80), naam, k1, k2, o.logo);
      /* een logovorm bij de start: alleen onderdelen die niets kosten (schild of rond, effen, met of zonder naam) */
      if (o.vorm){ const v = C.vormOk(o.vorm), dl = C.vormDelen(v); if (!C.vormPrijs(v) && !C.vulPrijs(dl.vul)) this.tm.vorm = v; }
      const d = await this.naarLiga("inschrijven", snap(this.tm));
      this.tm.div = d.div || 1; this.tm.laatste = d.dag || ""; this.tm.seizoen = d.seizoen || 1;
      /* het startpakket: iedere speler evenveel beter, tot de elf op het afgesproken niveau zit. Voor de namen, want die passen bij de kwaliteit */
      if (d.pakket){
        const erbij = Math.round(d.pakket.kw - elfKw(snap(this.tm))), tr = Math.max(1, d.pakket.tr || 1);
        if (erbij > 0) this.tm.spelers.forEach(s => { s.kw = Math.min(KW_PLAFOND, s.kw + erbij); });
        Object.keys(this.tm.tr).forEach(k => { this.tm.tr[k] = Math.max(this.tm.tr[k], tr); });
        if (erbij > 0 || tr > 1) this.tm.nieuws.unshift({ t: Date.now(), s: "startpakket", kw: Math.round(elfKw(snap(this.tm))), tr });
      }
      /* instaphulp (v679): wie instapt als de divisie al een paar rondes gespeeld heeft, krijgt munten per gemiste ronde
         en een week lang snellere inhaalgroei. De gemiste punten in de stand krijg je niet terug. */
      { const g = Math.max(0, +d.gespeeld || 0);
        if (g >= R.instapVanaf){
          const extra = Math.min(R.instapMax, g * R.instapPerRonde);
          this.tm.munten += extra; this.tm.instap = { tot: Date.now() + R.instapDagen * 864e5, munten: extra, rondes: g };
          this.tm.nieuws.unshift({ t: Date.now(), s: "instap", munten: extra, rondes: g, dagen: R.instapDagen });
        } }
      /* echte spelers die nog niemand heeft */
      let gelukt = false;
      try { gelukt = zetNamen(this.tm, (await this.naarLiga("namen", { id: this.tm.id, spelers: this.tm.spelers.map(s => ({ id: s.id, rol: s.rol, kw: s.kw })) })).namen); } catch (e){ console.warn("clubbaas: namen ophalen mislukt", e && e.message); }
      /* niet gelukt: bij een volgend bezoek opnieuw (namenLater) */
      if (!gelukt) this.tm.namenOpen = 1;
      /* een nieuwe club begint met lege kaarten: de duels van een speler die eerder zo heette (bij een gestopte club) horen er niet bij */
      this.tm.spelers.forEach(s => { s.car = carNieuw(this.tm); });
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    if (!tm) return json({ fout: "je hebt nog geen club" }, 404);
    this.afronden();
    if (p === "/upgrade" && o.wat === "academie"){
      const naar = (tm.academie || 1) + 1;
      if (naar > R.academieMax) return json({ fout: "dit is al het hoogste niveau" }, 409);
      const k = R.academie(naar);
      if (tm.munten < k.munten) return json({ fout: "niet genoeg munten" }, 409);
      tm.munten -= k.munten; tm.academie = naar;
      tm.nieuws.unshift({ t: Date.now(), s: "klaar", wat: "academie", naar }); tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    /* (v604) een speler naar de academie sturen, of hem eerder terughalen (dan wordt hij niet beter) */
    if (p === "/academie"){
      const nu = Date.now(), sp = tm.spelers.filter(s => s.id === String(o.id || ""))[0];
      if (!sp) return json({ fout: "deze speler zit niet in je selectie" }, 404);
      if (o.terug){
        if (!((sp.academie || 0) > nu)) return json({ fout: sp.naam + " zit niet op de academie" }, 409);
        delete sp.academie;
        tm.nieuws.unshift({ t: nu, s: "academieterug", naam: sp.naam }); tm.nieuws = tm.nieuws.slice(0, 12);
        zorgElf(tm); await this.bewaarClub(true);
        return json({ club: this.publiek() });
      }
      const niveau = tm.academie || 1, tot = R.academieTot[niveau];
      { const plekken = R.academiePlekken(niveau); if (tm.spelers.filter(s => (s.academie || 0) > nu).length >= plekken) return json({ fout: plekken > 1 ? "er zitten al " + plekken + " spelers op de academie" : "er zit al een speler op de academie" }, 409); }
      if (sp.huur) return json({ fout: sp.naam + " is gehuurd en kan niet naar de academie" }, 409);
      if ((sp.blessure || 0) > nu) return json({ fout: sp.naam + " is geblesseerd: wacht tot hij hersteld is" }, 409);
      if (sp.kw > tot) return json({ fout: "je academie traint spelers tot kwaliteit " + tot + ": bouw hem eerst uit" }, 409);
      if (sp.kw >= 99) return json({ fout: sp.naam + " kan niet beter worden" }, 409);
      if (tm.bod && tm.bod.id === sp.id) return json({ fout: "er ligt een bod op " + sp.naam + ": beslis daar eerst over" }, 409);
      const over = tm.spelers.filter(s => s !== sp && !weg(s));
      if (over.length < 11) return json({ fout: "je houdt dan geen elf spelers over" }, 409);
      if (!over.some(s => s.pos === "KEE")) return json({ fout: "je hebt een keeper nodig" }, 409);
      if (tm.munten < R.academiePrijs) return json({ fout: "niet genoeg munten" }, 409);
      tm.munten -= R.academiePrijs; sp.academie = nu + R.academieDagen * 864e5;
      tm.nieuws.unshift({ t: nu, s: "academieheen", naam: sp.naam, tot: sp.academie }); tm.nieuws = tm.nieuws.slice(0, 12);
      zorgElf(tm); await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    if (p === "/upgrade" && o.wat === "medisch"){
      const naar = (tm.medisch || 1) + 1;
      if (naar > R.medischMax) return json({ fout: "dit is al het hoogste niveau" }, 409);
      const k = R.medisch(naar);
      if (tm.munten < k.munten) return json({ fout: "niet genoeg munten" }, 409);
      tm.munten -= k.munten; tm.medisch = naar; zetHerstel(tm, Date.now());
      tm.nieuws.unshift({ t: Date.now(), s: "klaar", wat: "medisch", naar }); tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    if (p === "/upgrade"){
      const wat = String(o.wat || ""), nu = huidig(tm, wat);
      if (nu === null || nu === undefined) return json({ fout: "onbekende upgrade" }, 400);
      if (tm.jobs.some(j => j.wat === wat)) return json({ fout: "daar wordt al aan gewerkt" }, 409);
      const naar = nu + 1, bouw = isBouw(wat);
      const max = wat === "complex" ? R.complexMax : wat === "stadion" ? R.stadionMax : R.maxTraining(tm.complex);
      if (naar > max) return json({ fout: bouw ? "dit is al het hoogste niveau" : "eerst je trainingscomplex uitbouwen" }, 409);
      if (bouw && tm.jobs.some(j => isBouw(j.wat))) return json({ fout: "er wordt al gebouwd" }, 409);
      if (!bouw && tm.jobs.filter(j => !isBouw(j.wat)).length >= R.trainingen(tm.complex)) return json({ fout: "alle trainingsvelden zijn bezet" }, 409);
      const k = prijs(wat, naar);
      if (tm.munten < k.munten) return json({ fout: "niet genoeg munten" }, 409);
      tm.munten -= k.munten;
      tm.jobs.push({ id: willekeur(6), wat, naar, start: Date.now(), eind: Date.now() + k.tijd, duur: k.tijd });
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    if (p === "/eregalerij"){
      if (!tm) return json({ fout: "je hebt nog geen club" }, 404);
      return json(await this.naarLiga("eregalerij", { id: tm.id, namen: tm.spelers.map(s => s.naam) }));
    }
    if (p === "/jeugddag"){
      if (!tm.jeugddag) return json({ fout: "er is nu geen jeugddag" }, 409);
      const ids = (Array.isArray(o.ids) ? o.ids : []).map(String).filter((x, i, a) => a.indexOf(x) === i && tm.jeugddag.kand.some(k => k.id === x)), plek = Math.max(0, R.selectieMax(tm.complex) - tm.spelers.length);
      if (!plek) return json({ fout: "je selectie is vol. Maak eerst plek" }, 409);
      if (ids.length !== Math.min(2, plek)) return json({ fout: plek === 1 ? "je hebt nog een plek: kies een talent" : "kies twee talenten" }, 400);
      const erbij = this.jeugdKies(ids);
      await this.bewaarClub(true);
      try { await this.naarLiga("jeugdnieuws", { div: tm.div, club: tm.naam, namen: erbij }); } catch (e){ console.warn("clubbaas: jeugddag niet gemeld", e && e.message); }
      return json({ erbij, club: this.publiek() });
    }
    /* (2.3) een talent volgen: hij groeit als eerste van goede antwoorden. De teller tot de volgende groei loopt gewoon door */
    if (p === "/volgtalent"){
      if (!tm) return json({ fout: "je hebt nog geen club" }, 404);
      if (!C.updateAan("2.3")) return json({ fout: "dit kan vanaf seizoen 2" }, 409);
      const s = tm.spelers.find(x => x.id === String(o.id || ""));
      if (!s || !volgbaar(s)) return json({ fout: "dit talent kun je nu niet volgen" }, 409);
      const tal = tm.tal = tm.tal || { id: "", per: {} };
      const q = tal.per[s.id] = tal.per[s.id] || { k0: s.k0 || s.kw, v: 0 };
      q.t = Date.now(); tal.id = s.id; tal.naam = s.naam;
      /* zijn wedstrijden van voor vandaag: een keer opzoeken. Lukt dat niet, dan tellen ze vanaf nu */
      if (!q.h) try { const r = await this.naarLiga("talentbegin", { id: tm.id, sp: s.id, naam: s.naam, pos: s.pos }); if (r && r.ok){
        q.h = 1; if (r.m1) q.m1 = r.m1; if (r.g1) q.g1 = r.g1; if (r.n1) q.n1 = r.n1;
        /* de liga bewaart veertig speeldagen. Speelde hij volgens zijn spelerskaart vaker, dan was de eerste keer eerder */
        const c = s.car, een = c && (c.cl || []).length === 1;
        if (een && c.w > r.tel.w) q.m1 = { t: c.cl[0].t || 0, tg: "" };
        if (een && c.g > r.tel.g) q.g1 = { t: 0, tg: "" };
        /* een keeper: of hij in die oude wedstrijden de nul hield, is niet meer te zien */
        if (een && s.pos === "KEE" && c.w > r.tel.w){ delete q.n1; q.nx = 1; }
      } } catch (e){ console.warn("clubbaas: begin van talent niet gevonden", e && e.message); }
      const ids = Object.keys(tal.per); if (ids.length > 12) ids.filter(x => x !== s.id).sort((a, b) => (tal.per[a].t || 0) - (tal.per[b].t || 0)).slice(0, ids.length - 12).forEach(x => { delete tal.per[x]; });
      await this.bewaarClub(false);
      return json({ naam: s.naam, club: this.publiek() });
    }
    /* Jouw seizoen: het filmpje en drie rekenvragen met de eigen cijfers. De vragen staan met het antwoord in tm.szv en blijven gelijk
       zodra er een beantwoord is; tot die tijd volgen ze het gekozen niveau */
    if (p === "/seizoen" || p === "/seizoen-antwoord"){
      if (!tm) return json({ fout: "je hebt nog geen club" }, 404);
      const sz = Math.floor(+(p === "/seizoen" ? url.searchParams.get("sz") : o.sz)) || 0, g = seizoenVan(tm, sz);
      if (!g) return json({ fout: "van dit seizoen is geen filmpje te maken" }, 404);
      if (p === "/seizoen"){
        const niv = Math.max(1, Math.min(4, parseInt(url.searchParams.get("niv"), 10) || 2)); let film = null;
        try { const r = await this.naarLiga("seizoenfilm", { id: tm.id, seizoen: sz }); film = (r && r.film) || null; } catch (e){ console.warn("clubbaas: seizoensfilm niet gemaakt", e && e.message); }
        /* de topscorer en de grootste zege in het overzicht: gelijk aan die in het filmpje, als dat het hele seizoen kent */
        if (film && film.n === g.w + g.g + g.v){ if (film.top) g.topscorer = { naam: film.top.naam, g: film.top.g }; if (film.groot){ const k = film.groot.k; g.groot = { voor: film.groot.s[k], tegen: film.groot.s[1 - k], naam: film.groot.clubs[1 - k].naam }; } }
        const alles = tm.szv = tm.szv || {}, oud = alles[sz];
        if (!oud || ((oud.niv !== niv || oud.vv !== VRAAG_V) && !oud.a.some(Boolean))) alles[sz] = { niv, vv: VRAAG_V, q: vragenVan(g, film && film.n === g.w + g.g + g.v ? film : null, niv, C.hash(tm.id + ":" + sz)), a: [] };
        /* net zo lang bewaren als het seizoen zelf: anders levert een oud seizoen nog eens munten op */
        Object.keys(alles).forEach(k => { if (!seizoenVan(tm, +k)) delete alles[k]; });
        await this.bewaarClub(false);
        return json({ film, vragen: szvUit(alles[sz]), club: this.publiek() });
      }
      const sv = (tm.szv || {})[sz], i = Math.floor(+o.i), q = sv && sv.q[i];
      if (!q) return json({ fout: "die vraag is er niet" }, 404);
      const a = sv.a[i] || { n: 0 };
      if (a.klaar) return json({ fout: "deze vraag heb je al beantwoord", vragen: szvUit(sv) }, 409);
      const goed = keurSeizoen(q, o.tekst);
      if (goed === null) return json({ fout: "typ een getal, bijvoorbeeld 12 of 1,5" }, 400);
      a.n++;
      /* net als bij een leesvraag: in een keer goed, of een tweede kans voor de helft. Buiten het dagmaximum om */
      const munten = goed ? (a.n > 1 ? R.leesTwee || 0 : R.leesGoed) : 0;
      if (goed || a.n > 1){ a.klaar = 1; a.goed = goed ? 1 : 0; a.m = munten; tm.munten += munten; }
      a.k = String(o.tekst).trim().slice(0, 12); while (sv.a.length < i) sv.a.push(null); sv.a[i] = a;
      await this.bewaarClub(!!munten);
      return json({ goed, munten, vragen: szvUit(sv), club: this.publiek() });
    }
    /* (2.4) het clubboek van een schooljaar. Een keer gemaakt en daarna bewaard: het verandert niet meer als de leerling verder speelt */
    if (p === "/boek"){
      if (!tm) return json({ fout: "je hebt nog geen club" }, 404);
      if (!C.updateAan("2.4")) return json({ fout: "het clubboek is nog niet open" }, 409);
      const jaren = C.boekJaren(tm.geschiedenis), wil = String(url.searchParams.get("jaar") || ""), jaar = wil ? jaren.find(x => x.jaar === wil) : jaren[0];
      if (!jaar) return json({ fout: "je clubboek is klaar als het laatste seizoen van het schooljaar voorbij is" }, 404);
      /* clubnamen die de docent weghaalde, ook die van tegenstanders. Is die lijst er niet, dan liever even geen boek */
      const nw = await this.naarLiga("naamweg", {}).catch(() => null); if (!nw || !nw.lijst) return json({ fout: "je clubboek openen lukte niet. Probeer het zo nog eens" }, 503);
      const ejB = await this.naarLiga("elfboek", { id: tm.id, jaar: jaar.jaar }).catch(() => null), metElf = b => Object.assign(b, ejB && ejB.elf && ejB.elf.length ? { elfjaar: ejB.elf } : {});
      const sl = "boek:" + jaar.jaar, oud = await this.ctx.storage.get(sl); if (oud && oud.v === BOEK_V) return json({ boek: metElf(boekUit(oud, tm.id, nw.lijst)) });
      const per = {}, foto = (tm.boekFoto || {})[jaar.jaar] || { goed: tm.goedTotaal || 0, kent: kentVan(tm) }, eerder = Object.keys(tm.boekFoto || {}).filter(x => x < jaar.jaar).sort().pop();
      for (const nr of jaar.seizoenen) if ((tm.geschiedenis || []).some(g => g.seizoen === nr && !g.test)) try { const r = await this.naarLiga("boekseizoen", { id: tm.id, seizoen: nr }); per[nr] = (r && r.boek) || null; } catch (e){ console.warn("clubbaas: seizoen voor het clubboek niet gemaakt", e && e.message); }
      /* begon de club pas laat, dan mag een speler ook met minder wedstrijden in de elf */
      const n = Object.values(per).reduce((a, x) => a + (x ? x.n : 0), 0), elf = erelijstUit(samenRec(Object.values(per).map(x => x && x.rec)), tm.spelers.map(s => s.naam), [], true, Math.max(1, Math.min(5, Math.floor(n / 3))));
      const boek = maakBoek({ C, tm, jaar, per, elf, foto, goedVoor: eerder ? tm.boekFoto[eerder].goed : 0 });
      if (boek.heel) await this.ctx.storage.put(sl, boek);
      return json({ boek: metElf(boekUit(boek, tm.id, nw.lijst)) });
    }
    /* (2.0) welke onderdelen deze club vandaag gebruikt: elk onderdeel telt een keer per dag mee in het dagtotaal van de liga */
    if (p === "/gebruikt"){
      if (!tm) return json({ ok: true });
      const d = C.dagVan(Date.now()); if (!tm.gebr || tm.gebr.d !== d) tm.gebr = { d, f: [] };
      const f = (Array.isArray(o.f) ? o.f : []).map(String).filter((x, i, a) => /^[a-z:-]{2,24}$/.test(x) && a.indexOf(x) === i && tm.gebr.f.indexOf(x) < 0).slice(0, 40 - tm.gebr.f.length);
      if (f.length){ if (!tm.gebr.f.length) f.unshift("club"); tm.gebr.f = tm.gebr.f.concat(f); await this.ctx.storage.put("club", tm); await this.naarLiga("gebruik", { f }); }
      return json({ ok: true });
    }
    if (p === "/vraag"){
      let vak = String(url.searchParams.get("vak") || "reken"), niv = Math.max(1, Math.min(4, parseInt(url.searchParams.get("niv"), 10) || 2));
      if (vak !== "topo" && VRAAGVAKKEN.indexOf(vak) < 0) vak = "reken";
      const nu = Date.now(), deelVraag = String(url.searchParams.get("deel") || "");
      /* na een fout eerst even wachten */
      if ((tm.wachtTot || 0) > nu) return json({ wacht: tm.wachtTot - nu, club: this.publiek() });
      /* de oefenset voor je zwakke plek: die begint meteen, ook als er nog een vraag openstaat */
      const zw = String(url.searchParams.get("zwak") || "");
      if (zw){
        const z = (tm.zwak || {})[vak + "|" + zw];
        if (!tm.zwakSet || tm.zwakSet.vak !== vak || tm.zwakSet.tp !== zw){ if (z && z[1] >= R.zwakMin) tm.zwakSet = { vak, tp: zw, deel: z[2] || "", n: R.zwakSet }; }
      }
      /* een vraag die nog openstaat, komt terug: wegklikken helpt niet */
      /* de bank: de vragen van het vak, of bij topografie de namen van de gekozen kaart tot en met dit niveau */
      let bank, delen;
      if (vak === "topo"){
        const zsK = tm.zwakSet && tm.zwakSet.vak === "topo" ? tm.zwakSet.tp : "", kaart = TOPO.some(k => k[0] === (zsK || deelVraag)) ? (zsK || deelVraag) : "eu", sl = "topo:" + kaart + ":" + niv;
        if (!this.vragen[sl]){
          const l = (await laadTopo(this.env, url.searchParams.get("o") || "", kaart, Math.min(3, niv))).filter(q => q.topo && q.topo.soort === "naam");
          const naam = (TOPO.filter(k => k[0] === kaart)[0] || [0, ""])[1];
          this.vragen[sl] = l.map(q => Object.assign({}, q, { t: kaart, n: niv, u: "Dit is " + q.o[q.g] + "." }));
          this.vragen[sl].delen = { [kaart]: naam };
        }
        bank = this.vragen[sl]; delen = TOPO;
        if (!this.open[vak]) this.open[vak] = {};
      } else {
        if (!this.vragen[vak]) this.vragen[vak] = await samen("v:" + vak, () => laadVragen(this.env, url.searchParams.get("o") || "", vak), x => x.length);
        await this.zorgOpen(vak, url);
        bank = this.vragen[vak]; if (vak === "aard" && aardApart()) bank = this.vragen.aardApart = this.vragen.aardApart || aardZonderTopo(bank);
        delen = Object.keys(bank.delen || {}).map(t => [t, bank.delen[t]]);
      }
      /* een vraag die nog openstaat, komt terug: wegklikken helpt niet (een andere kaart kiezen mag wel) */
      if (tm.vraag && tm.vraag.vak === vak && tm.vraag.vt && nu - tm.vraag.t < 3600000 && (vak !== "topo" || !deelVraag || tm.vraag.tp === deelVraag || tm.zwakSet)) return json(Object.assign(this.vraagUit(tm.vraag), { zwakSet: tm.zwakSet || null, delen,
        /* (2.0) zeg erbij waarom je niet krijgt wat je net koos */
        nog: vak === "topo" || tm.zwakSet ? undefined : deelVraag && delen.some(x => x[0] === deelVraag) && tm.vraag.tp !== deelVraag ? "deel" : tm.vraag.niv && tm.vraag.niv !== niv ? "niveau" : undefined }));
      const alle = bank.filter(q => !q.vlag && (!q.svg || veiligSvg(q.svg)));
      if (!alle.length) return json({ fout: "er zijn even geen vragen" }, 503);
      let lijst = alle.filter(q => (q.n | 0) === niv);
      if (lijst.length < 20) lijst = alle.filter(q => (q.n | 0) <= niv);
      if (!lijst.length) lijst = alle;
      const zs = tm.zwakSet && tm.zwakSet.vak === vak ? tm.zwakSet : null;
      if (zs){ let zl = lijst.filter(q => q.t === zs.tp); if (zl.length < 3) zl = alle.filter(q => q.t === zs.tp); if (zl.length) lijst = zl; else tm.zwakSet = null; }
      /* een onderdeel dat de leerling zelf koos: alleen vragen daaruit (de oefenset gaat voor) */
      const kies = vak !== "topo" && !zs && deelVraag && (bank.delen || {})[deelVraag] ? deelVraag : "";
      if (kies){ let dl = lijst.filter(q => q.t === kies); if (dl.length < 3) dl = alle.filter(q => q.t === kies); if (dl.length) lijst = dl; }
      /* af en toe komt een vraag vanzelf uit het onderwerp van dit vak dat het vaakst fout gaat */
      let uitZwak = "";
      if (!zs && !kies && vak !== "topo" && Math.random() < R.zwakKans){
        const zp = zwakNu(tm).filter(x => x.vak === vak)[0], zl = zp ? lijst.filter(q => q.t === zp.tp) : [];
        if (zl.length >= 3){ lijst = zl; uitZwak = zp.deel || ""; }
      }
      if (!lijst.length) return json({ fout: "er zijn even geen vragen" }, 503);
      /* geen herhalingen: de laatste vragen van dit vak komen niet terug (zijn ze allemaal geweest, dan opnieuw) */
      tm.gezien = tm.gezien || {};
      const gezien = tm.gezien[vak] || [], km = x => kenmerk(x.v + "|" + x.o[x.g]);
      let vers = lijst.filter(x => gezien.indexOf(km(x)) < 0);
      if (!vers.length){ tm.gezien[vak] = []; vers = lijst; }
      /* een terugkomer: een vraag die eerder fout ging, komt na een paar andere vragen nog eens langs */
      const mk = vak === "topo" ? "topo:" + bank[0].t : vak, mis = ((tm.mis = tm.mis || {})[mk]) || [];
      tm.misTel = tm.misTel || {}; tm.misTel[mk] = (tm.misTel[mk] || 0) + 1;
      let q = null, her = false;
      if (!zs && mis.length && tm.misTel[mk] > R.herNa && Math.random() < R.herKans){
        /* (2.0) alleen wat vandaag aan de beurt is (tm.misS: de stap en de dag vanaf wanneer) */
        const dagNu = C.dagVan(nu), stap = tm.misS || {}, opMis = alle.filter(x => mis.indexOf(km(x)) >= 0), kand = opMis.filter(x => (!kies || x.t === kies) && !(stap[km(x)] && stap[km(x)][1] > dagNu));
        if (kand.length){ q = kand[Math.floor(Math.random() * kand.length)]; her = true; tm.misTel[mk] = 0; uitZwak = ""; }
        else if (!opMis.length && vak !== "topo") tm.mis[mk] = [];
      }
      if (!q) q = vers[Math.floor(Math.random() * vers.length)];
      tm.gezien[vak] = (tm.gezien[vak] || []).filter(x => x !== km(q)).concat(km(q)).slice(-R.gezienMax);
      const volgorde = q.o.map((x, i) => i);
      for (let i = volgorde.length - 1; i > 0; i--){ const k = Math.floor(Math.random() * (i + 1)), h = volgorde[i]; volgorde[i] = volgorde[k]; volgorde[k] = h; }
      const nv = Math.max(1, Math.min(4, q.n | 0 || niv)), rh = rekenHulp(q, vak), open = rh.open && kanOpen(q, vak, q.ook ? { [km(q)]: { a: q.ook } } : this.open[vak]) && Math.random() < (R.openKans[nv] || 0);
      tm.vraag = { zwak: !!(tm.zwakSet && tm.zwakSet.vak === vak && tm.zwakSet.tp === q.t) || undefined, token: willekeur(10), g: volgorde.indexOf(q.g), o: volgorde.map(i => q.o[i]), u: q.u || "", n: nv, niv, t: nu, vak,
        vt: open ? openVraag(q, this.open[vak]) : q.v, vo: q.v, tp: q.t, deel: (bank.delen || {})[q.t] || "", km: km(q), mk, her: her || undefined, uitZwak: uitZwak || undefined, topo: q.topo || undefined, ook: open && q.ook || undefined, vorm: open ? antwoordVorm(q, vak) || undefined : undefined, open: open || undefined, hulp: open && rh.hulp ? rh.hulp : undefined, bron: open && rh.bron ? rh.bron : undefined, svg: q.svg || undefined };
      await this.bewaarClub(false);
      return json(Object.assign(this.vraagUit(tm.vraag), { zwakSet: tm.zwakSet || null, delen }));
    }
    /* de beloning voor de eerste stappen van een nieuwe club: een vraag beantwoord, een weekdoel gekozen en een oefenwedstrijd
       gespeeld. Eén keer, en alleen voor een jonge club. */
    if (p === "/startklaar"){
      if (tm.startBeloond) return json({ fout: "je hebt deze munten al gehad" }, 409);
      if (!tm.gemaakt || Date.now() - tm.gemaakt > 21 * 864e5) return json({ fout: "dit kan alleen in de eerste weken van je club" }, 409);
      if (!tm.hist.length) return json({ fout: "beantwoord eerst een vraag" }, 409);
      if (!tm.doelOoit && !(tm.weekdoel && tm.weekdoel.vak)) return json({ fout: "kies eerst je weekdoel bij Vragen" }, 409);
      if (!tm.oefen && !tm.oefenOoit) return json({ fout: "speel eerst een oefenwedstrijd" }, 409);
      tm.startBeloond = true; tm.munten += R.startBeloning;
      tm.nieuws.unshift({ t: Date.now(), s: "start", munten: R.startBeloning }); tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    /* het weekdoel kiezen: een vak uit de keuze van deze week; wisselen kan tot het eerste goede antwoord */
    if (p === "/weekdoel"){
      leerWeek(tm, C.dagVan(Date.now()));
      const wd = tm.weekdoel, vak = String(o.vak || "");
      if (wd.klaar || wd.n > 0) return json({ fout: "je weekdoel staat vast: je bent er al aan begonnen" }, 409);
      if (wd.keus.indexOf(vak) < 0) return json({ fout: "dit vak kun je deze week niet als weekdoel kiezen" }, 400);
      wd.vak = vak;
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    /* (2.0) 'Ik weet het niet': je ziet het antwoord met de uitleg, zonder munten en zonder dat het als gok telt. De vraag komt
       terug, je reeks goede antwoorden begint opnieuw en het mag hooguit weetNietMax keer op rij. */
    if (p === "/weetniet"){
      const v = tm.vraag;
      if (!v || o.token !== v.token) return json({ fout: "deze vraag is al beantwoord" }, 409);
      if (v.open) await this.zorgOpen(v.vak, url);
      if (tm.vraag !== v) return json({ fout: "deze vraag is al beantwoord" }, 409);
      if ((tm.wnReeks || 0) >= R.weetNietMax) return json({ fout: "je hebt dit al " + R.weetNietMax + " keer op rij gekozen. Probeer deze vraag zelf" }, 409);
      kentTel(tm, v, false);
      tm.vraag = null; tm.wnReeks = (tm.wnReeks || 0) + 1; tm.goedReeks = 0; tm.reeksGoed = 0;
      tm.wachtTot = Date.now() + R.weetNietWacht * 1000;
      if (v.tp){ tm.zwak = tm.zwak || {}; const zk = v.vak + "|" + v.tp, z = tm.zwak[zk] || [0, 0, v.deel || ""]; z[1]++; z[3] = Date.now(); tm.zwak[zk] = z; }
      if (v.zwak && tm.zwakSet && --tm.zwakSet.n <= 0) tm.zwakSet = null;
      if (v.km) this.misZet(v, false, C.dagVan(Date.now()));
      await this.bewaarClub(true);
      return json({ weetniet: true, goed: false, juist: v.open ? openJuist({ v: v.vo || v.vt, o: v.o, g: v.g }, this.open[v.vak]) : v.o[v.g], uitleg: v.u, munten: 0, wacht: R.weetNietWacht * 1000, club: this.publiek() });
    }
    if (p === "/antwoord"){
      /* viel het antwoord onderweg weg en stuurt de pagina hetzelfde nog eens: dezelfde uitslag, er telt niets dubbel */
      const hz = o.token + "|" + o.keuze + "|" + (o.tekst == null ? "" : o.tekst);
      if (this.uitslag && this.uitslag.hz === hz) return json(Object.assign({}, this.uitslag.j, { wacht: Math.max(0, (tm.wachtTot || 0) - Date.now()), club: this.publiek() }));
      const v = tm.vraag;
      if (!v || o.token !== v.token) return json({ fout: "deze vraag is al beantwoord" }, 409);
      /* de goede antwoorden van open vragen staan alleen in het geheugen. Is het object tussen de vraag en het antwoord ingeslapen, dan
         eerst opnieuw laden: anders telt een goed antwoord als fout. Lukt dat niet, dan blijft de vraag staan. */
      if (v.open){
        await this.zorgOpen(v.vak, url);
        if (tm.vraag !== v) return json({ fout: "deze vraag is al beantwoord" }, 409);
        if (v.vo && v.vt !== v.vo && !Object.keys(this.open[v.vak] || {}).length) return json({ fout: "nakijken lukt nu even niet, probeer het zo nog een keer" }, 503);
      }
      tm.vraag = null;
      /* een open vraag kijkt de server na met dezelfde regels als typen.js */
      const invoer = String(o.tekst == null ? "" : o.tekst).slice(0, 80);
      const keur = v.open ? keurOpen({ v: v.vo || v.vt, o: v.o, g: v.g, t: v.tp }, invoer, v.vak, v.ook ? { [v.km]: { a: v.ook } } : this.open[v.vak] || {}) : null;
      const juist = v.open ? openJuist({ v: v.vo || v.vt, o: v.o, g: v.g }, this.open[v.vak]) : v.o[v.g];
      const goed = v.open ? keur.goed : (o.keuze | 0) === v.g;
      /* bij een fout gekozen antwoord: wat de leerling koos, en als die er is de zin die zegt waarom dat niet klopt */
      let koos, waaromNiet;
      if (!goed && !v.open){
        const k = o.keuze | 0;
        if (k >= 0 && k < v.o.length && k !== v.g){
          koos = v.o[k];
          try {
            if (!this.waarom[v.vak]) this.waarom[v.vak] = await samen("w:" + v.vak, () => laadWaarom(this.env, url.searchParams.get("o") || "", v.vak), x => Object.keys(x).length);
            const w = this.waarom[v.vak][waaromSleutel((v.vo || v.vt) + "|" + v.o[v.g])];
            if (w && typeof w[koos] === "string") waaromNiet = w[koos];
          } catch (e){ waaromNiet = undefined; }
        }
      }
      /* na een fout even wachten, langer bij meer fouten op rij */
      let wacht = 0;
      tm.wnReeks = 0;
      if (goed) tm.foutReeks = 0;
      else { tm.foutReeks = (tm.foutReeks || 0) + 1; wacht = R.foutWacht[Math.min(tm.foutReeks, R.foutWacht.length) - 1] * 1000; tm.wachtTot = Date.now() + wacht; }
      tm.hist = (tm.hist + (goed ? "1" : "0")).slice(-30);
      kentTel(tm, v, goed);
      /* per onderwerp goed en fout bijhouden: zo vindt de club je zwakke plek */
      if (v.tp){
        tm.zwak = tm.zwak || {};
        const zk = v.vak + "|" + v.tp, z = tm.zwak[zk] || [0, 0, v.deel || ""];
        z[goed ? 0 : 1]++; z[2] = v.deel || z[2]; z[3] = Date.now();
        tm.zwak[zk] = z;
        const sl = Object.keys(tm.zwak);
        if (sl.length > 60) sl.sort((a, b) => (tm.zwak[a][3] || 0) - (tm.zwak[b][3] || 0)).slice(0, sl.length - 60).forEach(k => { delete tm.zwak[k]; });
      }
      /* trainingskamp: een reeks goede antwoorden op rij geeft de hele selectie een dag herstel extra */
      let kamp = false;
      tm.goedReeks = goed ? (tm.goedReeks || 0) + 1 : 0;
      if (goed && tm.goedReeks >= R.kampReeks && tm.kampDag !== C.dagVan(Date.now())){
        const nu2 = Date.now();
        tm.spelers.forEach(s => { s.fit = Math.min(100, C.fitNu(s, nu2) + R.kampFit); s.fitT = nu2; });
        tm.kampDag = C.dagVan(nu2); tm.goedReeks = 0; kamp = true;
        tm.nieuws.unshift({ t: nu2, s: "kamp", fit: R.kampFit }); tm.nieuws = tm.nieuws.slice(0, 12);
      }
      /* de oefenset voor je zwakke plek: een vraag minder te gaan */
      let zwakKlaar = null;
      if (v.zwak && tm.zwakSet){
        tm.zwakSet.n--; tm.zwakSet.g = (tm.zwakSet.g || 0) + (goed ? 1 : 0);
        if (tm.zwakSet.n <= 0){
          zwakKlaar = { deel: tm.zwakSet.deel, goed: tm.zwakSet.g, van: R.zwakSet };
          /* goed geoefend: de oude fouten tellen minder zwaar */
          const z = (tm.zwak || {})[tm.zwakSet.vak + "|" + tm.zwakSet.tp];
          if (z && tm.zwakSet.g >= R.zwakSet - 1) z[1] = Math.floor(z[1] / 2);
          tm.zwakSet = null;
        }
      }
      let doelStap = null;
      if (goed && tm.seizoen){ const d = ditSeizoen(tm); d.goed = (d.goed || 0) + 1; doelStap = stappenKlaar(tm, Date.now())[0] || null; if (doelStap) tm.nieuws = tm.nieuws.slice(0, 12); }
      if (goed){ tm.goedTotaal = (tm.goedTotaal || 0) + 1; if (tm.goedTotaal >= 250 && this.prestatie("vragen")) await this.bewaarClub(false); }
      /* een talent groeit ook van goede antwoorden: elke zoveel goede een punt voor het talent dat het verst van zijn plafond is */
      let talent = null;
      if (goed){
        const tal = tm.spelers.filter(s => s.jeugd && s.kw < s.pot);
        if (tal.length){
          tm.talentV = (tm.talentV || 0) + 1;
          if (tm.talentV >= R.jeugdVraagPer){
            tm.talentV = 0;
            /* (2.3) het talent dat de leerling volgt, gaat voor. Volgt hij niemand, of is die weg of volgroeid, dan kiest het spel */
            const volgt = C.updateAan("2.3") && tm.tal && tal.find(x => x.id === tm.tal.id), s = volgt || tal.sort((a, b) => (b.pot - b.kw) - (a.pot - a.kw))[0];
            if (volgt && tm.tal.per[s.id]) tm.tal.per[s.id].v = (tm.tal.per[s.id].v || 0) + 1;
            s.kw++; talent = { naam: s.naam, kw: s.kw, klaar: s.kw >= s.pot };
            tm.nieuws.unshift({ t: Date.now(), s: "talent", naam: s.naam, kw: s.kw, klaar: s.kw >= s.pot, vraag: true }); tm.nieuws = tm.nieuws.slice(0, 12);
            if (s.kw >= s.pot) this.prestatie("talent");
          }
        }
      }
      /* inhaalgroei: een club die achter staat, laat met goede antwoorden zijn zwakste basisspeler groeien (tot het divisiegemiddelde) */
      let inhaal = null;
      if (goed && achter(tm)){
        tm.inhaalV = (tm.inhaalV || 0) + 1;
        if (tm.inhaalV >= (tm.instap && Date.now() < tm.instap.tot ? R.instapPer : R.inhaalPer)){
          const basis = speelElf(tm), zw = tm.spelers.filter(s => basis.indexOf(s.id) >= 0 && !s.jeugd && !s.huur && s.kw < tm.divGem).sort((a, b) => a.kw - b.kw)[0];
          if (zw){
            tm.inhaalV = 0; zw.kw++;
            inhaal = { naam: zw.naam, kw: zw.kw };
            tm.nieuws.unshift({ t: Date.now(), s: "inhaal", naam: zw.naam, kw: zw.kw }); tm.nieuws = tm.nieuws.slice(0, 12);
          }
        }
      }
      const vandaag = C.dagVan(Date.now());
      if (tm.dag.d !== vandaag) tm.dag = { d: vandaag, m: 0 };
      /* een foute vraag onthouden (hij komt terug); goed beantwoord gaat hij van de lijst */
      let herDag = null;
      if (v.km){
        herDag = this.misZet(v, goed, vandaag);
      }
      /* wat de club deze week leerde, en het weekdoel */
      const lr = leerWeek(tm, vandaag), lv = lr.vak[v.vak] || [0, 0];
      lv[goed ? 0 : 1]++; lr.vak[v.vak] = lv; lr.t = Date.now();
      let weekDoel = null;
      const wd = tm.weekdoel;
      if (goed && wd.vak === v.vak && !wd.klaar){
        wd.n++;
        if (wd.n >= wd.doel){
          wd.klaar = Date.now(); tm.munten += R.weekDoelMunten; weekDoel = { vak: wd.vak, munten: R.weekDoelMunten };
          tm.nieuws.unshift({ t: Date.now(), s: "weekdoel", vak: wd.vak, munten: R.weekDoelMunten }); tm.nieuws = tm.nieuws.slice(0, 12);
        }
      }
      let munten = 0, sneller = 0, bonus = 0;
      /* met je hoofdvak van gisteren verdien je vandaag geen munten; wel gaat je training of bouw sneller */
      const mag = magMunten(tm, v.vak, vandaag);
      if (goed){
        munten = mag ? Math.max(0, Math.min(Math.round((R.perGoed[v.n] || 10) * (v.open ? R.openFactor : 1) * (v.zwak ? R.zwakFactor : 1) * (v.her ? R.herFactor : 1)), R.dagMax - tm.dag.m)) : 0;
        tm.munten += munten; tm.dag.m += munten;
        bonus = noteerVak(tm, v.vak, vandaag, munten, R);
        const job = tm.jobs.filter(j => j.id === o.job)[0] || tm.jobs.slice().sort((a, b) => a.eind - b.eind)[0];
        if (job){ const voor = job.eind; job.eind = Math.max(Date.now(), job.eind - (R.versnelPer[v.n] || 10) * 60000); sneller = voor - job.eind; }
      }
      /* (v717) persoonlijke records: een nieuw weekrecord levert een keer munten op; een dagrecord of een langere reeks
         goed op rij alleen een melding. Elk record meldt zich een keer: de grens is het record van voor deze week, dag of reeks. */
      let record = null;
      {
        const rc = leerRecVan(tm, vandaag, goed ? 1 : 0);
        if (goed){
          rc.week.n++; rc.dag.n++;
          tm.reeksGoed = (tm.reeksGoed || 0) + 1;
          if (tm.reeksGoed === 1) rc.reeksVoor = rc.reeks;
          if (rc.week.n === rc.weekBest + 1 && rc.weekBest >= R.recordMin){
            tm.munten += R.recordMunten; record = { soort: "week", n: rc.week.n, munten: R.recordMunten };
            tm.nieuws.unshift({ t: Date.now(), s: "record", soort: "week", n: rc.week.n, munten: R.recordMunten }); tm.nieuws = tm.nieuws.slice(0, 12);
          } else if (rc.dag.n === rc.dagBest + 1 && rc.dagBest >= R.recordMin) record = { soort: "dag", n: rc.dag.n };
          else if (tm.reeksGoed === rc.reeksVoor + 1 && rc.reeksVoor >= 5) record = { soort: "reeks", n: tm.reeksGoed };
          rc.reeks = Math.max(rc.reeks, tm.reeksGoed);
        } else tm.reeksGoed = 0;
      }
      this.afronden();
      await this.bewaarClub(true);
      const uit = { record, goed, juist, uitleg: v.u, koos, waarom: waaromNiet, munten, sneller, talent, inhaal, kamp, zwak: !!v.zwak, zwakKlaar, her: !!v.her, weekDoel, doelStap: doelStap || undefined, eenheid: !!(keur && keur.eenheid), geblokt: goed && !mag, weekBonus: bonus, dagVol: tm.dag.m >= R.dagMax, open: !!v.open, bijna: !!(keur && keur.bijna), herDag, wacht, reeks: tm.foutReeks || 0 };
      this.uitslag = { hz, j: uit };
      return json(Object.assign({}, uit, { club: this.publiek() }));
    }
    if (p === "/opstelling"){
      const formatie = C.FORMATIES[o.formatie] ? o.formatie : tm.formatie;
      const ids = tm.spelers.map(s => s.id), b = Array.isArray(o.basis) ? o.basis.map(String).slice(0, 11) : [];
      tm.formatie = formatie;
      tm.basis = b.length === 11 && b.every(x => ids.indexOf(x) >= 0) && new Set(b).size === 11 ? b : C.besteElf(tm.spelers, formatie, Date.now());
      tm.tactiek = C.tactiek(o.tactiek || tm.tactiek);
      if (o.tactiekUit !== undefined) tm.tactiekUit = o.tactiekUit ? C.tactiek(o.tactiekUit) : null;
      if (o.specialisten){ const ids = tm.spelers.map(s => s.id), sp = {}; ["aanvoerder", "strafschop", "spelhervatting"].forEach(k => { if (ids.indexOf(o.specialisten[k]) >= 0) sp[k] = o.specialisten[k]; }); tm.specialisten = sp; }
      if (o.geheim !== undefined) tm.geheim = !!o.geheim;
      /* (v654) wie de trainer niet wisselt: een basisspeler blijft staan, een bankspeler valt niet in */
      if (Array.isArray(o.nietWissel)) tm.nietWissel = o.nietWissel.map(String).filter((x, i, a) => ids.indexOf(x) >= 0 && a.indexOf(x) === i).slice(0, 40);
      /* (v759) wie als eerste invalt: de volgorde waarin je ze koos, hooguit zes */
      if (Array.isArray(o.eersteWissel)) tm.eersteWissel = o.eersteWissel.map(String).filter((x, i, a) => ids.indexOf(x) >= 0 && a.indexOf(x) === i).slice(0, 6);
      /* (v764) wedstrijdplan: hooguit drie geplande wissels (minuut 46 tot 85) en een wijziging in de rust */
      if (o.wedplan !== undefined){ const w = o.wedplan && typeof o.wedplan === "object" ? o.wedplan : {}, uit = { rust: null, wissels: [] }, gez = {};
        if (w.rust && ["altijd", "voor", "gelijk", "achter"].indexOf(w.rust.als) >= 0 && (w.rust.plan === "eigen" || C.PLANNEN.some(q => q[0] === w.rust.plan))) uit.rust = w.rust.plan === "eigen" ? { als: w.rust.als, plan: "eigen", tk: C.rustTk(w.rust.tk), naam: String(w.rust.naam || "").slice(0, 18) } : { als: w.rust.als, plan: String(w.rust.plan) };
        (Array.isArray(w.wissels) ? w.wissels : []).slice(0, 8).forEach(x => { const m = Math.round(+x.m), a = String(x.uit), b = String(x.in); if (uit.wissels.length < 3 && m >= 46 && m <= 85 && ids.indexOf(a) >= 0 && ids.indexOf(b) >= 0 && a !== b && !gez[a] && !gez[b] && (tm.basis[0] !== a || keeperIs(tm.spelers.find(s => s.id === b)))){ gez[a] = gez[b] = 1; uit.wissels.push({ m, uit: a, in: b }); } });
        tm.wedplan = uit.rust || uit.wissels.length ? uit : null; }
      if (o.focus !== undefined) tm.focus = ["aanval", "verdediging", "spelhervattingen"].indexOf(o.focus) >= 0 ? { w: weekVan(C.dagVan(Date.now())), f: o.focus } : null;
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    /* bewaarde opstellingen: tot drie, elk met een naam, formatie, basis en tactiek */
    /* het seizoensdoel: kiezen of wijzigen tot en met speelronde doelTot */
    /* (v717) welkom terug na een vakantie: het cadeau een keer, en daarna verschijnt het venster niet meer */
    if (p === "/welkom"){
      const w = welkomOpen(tm, Date.now());
      if (!w) return json({ fout: "er ligt geen welkomstcadeau klaar" }, 409);
      tm.welkom = w.id; tm.munten += R.welkomMunten;
      tm.nieuws.unshift({ t: Date.now(), s: "welkom", naam: w.naam, munten: R.welkomMunten }); tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(true);
      return json({ club: this.publiek(), munten: R.welkomMunten });
    }
    if (p === "/testcarterug"){ /* alleen bereikbaar via /test/carterug, en die werkt alleen lokaal: de kaarten weer als niet herbouwd */
      tm.spelers.forEach(s => { if (s.car){ delete s.car.hv; delete s.car.n; } });
      await this.bewaarClub(true);
      return json({ ok: true });
    }
    if (p === "/testwelkom"){ /* alleen bereikbaar via /test/welkom, en die werkt alleen lokaal */
      tm.testWelkom = o.dag || ""; if (o.wis){ delete tm.welkom; delete tm.doelWinter; }
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    if (p === "/doel"){
      if (!C.doel(o.k)) return json({ fout: "kies een doel" }, 400);
      const gespeeld = tm.szRonde && tm.szRonde.seizoen === tm.seizoen ? tm.szRonde.r : 0;
      const gewoon = R.doelKan(gespeeld, Date.now()), winter = !gewoon && doelWinterKan(tm, Date.now());
      if (!gewoon && !winter) return json({ fout: tm.doel && tm.doel.seizoen === tm.seizoen ? "je doel staat vast: je kunt het niet meer wijzigen" : "je kunt dit seizoen geen doel meer kiezen" }, 409);
      const oudDoel = tm.doel && tm.doel.seizoen === tm.seizoen ? tm.doel : null;
      /* hetzelfde doel nog eens aanklikken verandert niets, en kost ook de ene wissel na een vakantie niet */
      if (oudDoel && oudDoel.k === o.k && oudDoel.st) return json({ club: this.publiek() });
      tm.doel = { seizoen: tm.seizoen, k: o.k, t: Date.now() };
      /* (2.4) de tussenstappen. Wat al gehaald is, blijft staan, en waar je mee bezig was, telt door. Een doel van voor de update dat halverwege nog wisselt, krijgt ze ook */
      if (C.updateAan("2.4") || (oudDoel && oudDoel.st)){ zetStappen(C, tm, Date.now(), oudDoel, gespeeld >= R.doelTot); stappenKlaar(tm, Date.now()); tm.nieuws = tm.nieuws.slice(0, 12); }
      /* na een vakantie mag het een keer (v717) */
      if (winter) tm.doelWinter = welkomVan(tm, Date.now()).id;
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    if (p === "/opstsets"){
      const sets = tm.opstSets = Array.isArray(tm.opstSets) ? tm.opstSets : [];
      if (o.actie === "weg"){ const i = Math.floor(+o.nr); if (i >= 0 && i < sets.length) sets.splice(i, 1); }
      else if (o.actie === "bewaar"){
        const naam = String(o.naam || "").replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 18);
        if (naam.length < 1 || vies(naam)) return json({ fout: "kies een andere naam" }, 400);
        if (sets.length >= 3 && !sets.some(x => x.naam === naam)) return json({ fout: "je kunt drie opstellingen bewaren; gooi er eerst een weg" }, 409);
        const nieuw = { naam, formatie: tm.formatie, basis: (tm.basis || []).slice(0, 11), tactiek: C.tactiek(tm.tactiek) };
        const i = sets.findIndex(x => x.naam === naam);
        if (i >= 0) sets[i] = nieuw; else sets.push(nieuw);
      }
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    /* een andere clubnaam: een keer per maand, door het naamfilter */
    if (p === "/clubnaam"){
      const nu = Date.now(), kan = (tm.naamT || 0) + R.naamWachten * 86400000;
      if (tm.naamVast) return json({ fout: "je docent heeft je clubnaam vastgezet" }, 409);
      if (nu < kan) return json({ fout: "je kunt je clubnaam pas weer veranderen op " + C.dagVan(kan).split("-").reverse().join("-") }, 409);
      const naam = String(o.naam || "").replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
      { const f = clubnaamFout(naam); if (f) return json({ fout: f }, 400); }
      if (naam === tm.naam) return json({ fout: "zo heet je club al" }, 400);
      tm.nieuws.unshift({ t: nu, s: "naam", oud: tm.naam, naam }); tm.nieuws = tm.nieuws.slice(0, 12);
      tm.naam = naam; tm.naamT = nu;
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    /* goaltune kiezen: kopen kost R.tunePrijs, daarna mag je hem altijd weer kiezen; leeg is geen tune */
    if (p === "/goaltune"){
      const id = String(o.id || "");
      if (id && !C.TUNES.some(x => x[0] === id)) return json({ fout: "onbekende goaltune" }, 400);
      tm.bezit = tm.bezit || [];
      if (id && tm.bezit.indexOf("tune:" + id) < 0){
        if (tm.munten < R.tunePrijs) return json({ fout: "niet genoeg munten" }, 409);
        tm.munten -= R.tunePrijs; tm.bezit.push("tune:" + id);
      }
      tm.goaltune = id;
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    /* (v754) hoe je titelsterren eruitzien en welke prijzen meetellen; de liga krijgt de club opnieuw, zodat anderen het zien */
    if (p === "/ster"){ tm.ster = C.sterOk(o); await this.bewaarClub(true); return json({ club: this.publiek() }); }
    /* (2.3) het spandoek en de sjaal: gratis. Wat er niet bij zit, blijft zoals het was */
    if (p === "/doek"){
      if (!C.doekAan()){ try { await this.naarLiga("updates"); } catch (e){} if (!C.doekAan()) return json({ fout: "je kunt nu geen spandoek maken" }, 409); }
      const r = DOEK.zet(tm, o); if (r.fout) return json({ fout: r.fout }, r.status);
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    /* (2.1) een plaats op de kaart: alleen uit de vaste lijst, of leeg om eraf te gaan. En de kaart zelf, met alle clubs */
    if (p === "/plaats" || p === "/landkaart" || p === "/bus"){
      if (!C.landkaartAan()){ try { await this.naarLiga("updates"); } catch (e){} if (!C.landkaartAan()) return json({ fout: "de kaart is nu niet open" }, 409); }
      if (p === "/landkaart") return json(await this.naarLiga("landkaart", { id: tm.id, bus: o.bus, d: o.d, pl: o.pl }));
      /* de spelersbus: gratis, en zonder eigen tekst. Wat er niet bij zit, blijft zoals het was */
      if (p === "/bus"){ const r = globalThis.CBBUS.zet(tm, o); if (r.fout) return json({ fout: r.fout }, 400); await this.bewaarClub(true); return json({ club: this.publiek() }); }
      if (o.plaats !== "" && !globalThis.CBPLAATSEN.plek(o.plaats)) return json({ fout: "kies een plaats uit de lijst" }, 400);
      if (o.plaats) tm.plaats = o.plaats; else delete tm.plaats;
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    /* (2.1) het atelier. Weet dit object nog niet dat de update in beheer eerder openging, dan vraagt het dat eerst aan de liga */
    if ((o.atelier || p === "/ontwerpen") && !C.atelierOpen()){ try { await this.naarLiga("updates"); } catch (e){} if (!C.atelierOpen()) return json({ fout: "het Clubatelier is nog niet open" }, 409); }
    if (p === "/ontwerpen"){
      const r = KLEDING.keurOntwerpen(await this.ctx.storage.get("ontwerpen"), o, willekeur(8), Date.now(), tm.embWeg);
      if (r.fout) return json({ fout: r.fout }, r.status);
      if (r.veranderd) await this.ctx.storage.put("ontwerpen", r.lijst);
      return json({ ontwerpen: r.lijst });
    }
    if (p === "/kleding" && C.atelierOpen()){
      const r = KLEDING.keurKleding(tm, o);
      if (r.fout) return json({ fout: r.fout, kosten: r.kosten }, r.status);
      KLEDING.pasToe(tm, r);
      await this.bewaarClub(true);
      return json({ club: this.publiek(), kosten: r.kosten });
    }
    if (p === "/kleding"){
      o = KLEDING.zonderNieuw(tm, o);
      const oud = C.tenues(tm), tn = o.tenues || {}, nieuw = { thuis: C.tenue(tn.thuis, oud.thuis), uit: C.tenue(tn.uit, oud.uit), keeper: C.tenue(tn.keeper, oud.keeper) };
      if (nieuw.thuis.k1 === nieuw.thuis.k2) return json({ fout: "kies voor je thuisshirt twee verschillende kleuren" }, 400);
      const vorm = o.vorm ? C.vormOk(o.vorm) : C.vormOk(tm.vorm), letters = o.letters === undefined ? C.lettersOk(tm.letters) : C.lettersOk(o.letters);
      if (letters && vies(letters)) return json({ fout: "kies andere letters" }, 400);
      const sponsor = o.sponsor === undefined ? (tm.sponsor || "") : C.sponsorOk(o.sponsor);
      if (sponsor && (sponsor.length < 2 || vies(sponsor))) return json({ fout: "kies een andere sponsor" }, 400);
      const logo = o.logo ? C.logoOk(o.logo) : tm.logo;
      /* de rug: naam en nummer op de achterkant van de shirts */
      const rug = o.rug === undefined ? C.rugOk(tm.rug) : C.rugOk(o.rug);
      if (rug.naam && vies(rug.naam)) return json({ fout: "kies een andere rugnaam" }, 400);
      /* (2.1) de stoelen in het stadion: gratis. De datum bewaakt de pagina: dit object kent een in beheer verzette update niet altijd */
      const stoelen = o.stoelen === undefined ? tm.stoelen : String(o.stoelen);
      if (stoelen && stoelen !== "effen" && C.stoelenOk(stoelen) !== stoelen) return json({ fout: "kies effen, strepen of twee kleuren voor je stoelen" }, 400);
      let stadionNaam = o.stadionNaam === undefined ? (tm.stadionNaam || "") : String(o.stadionNaam || "").replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 28);
      if (stadionNaam && (stadionNaam.length < 3 || vies(stadionNaam) || (stadionNaam !== tm.stadionNaam && zaak(stadionNaam)))) return json({ fout: "kies een andere naam voor je stadion" }, 400);
      /* extra patronen, halzen, logovormen, vullingen, symbolen en de sponsor koop je een keer;
         daarna mag je ze altijd gebruiken (club.bezit, de prijs per sleutel in C.uiterlijkPrijs) */
      tm.bezit = tm.bezit || [];
      const nodig = [], wil = k => { if (C.uiterlijkPrijs(k) && tm.bezit.indexOf(k) < 0 && nodig.indexOf(k) < 0) nodig.push(k); };
      ["thuis", "uit", "keeper"].forEach(k => { wil("p:" + nieuw[k].patroon); wil("h:" + nieuw[k].hals); wil("n:" + nieuw[k].nrStijl); if (nieuw[k].band) wil("a:band"); });
      const dl = C.vormDelen(vorm);
      wil("v:" + dl.vorm); wil("l:" + dl.vul);
      if (!letters) wil("s:" + logo);
      if (sponsor) wil("b:sponsor");
      const kosten = nodig.reduce((s, x) => s + C.uiterlijkPrijs(x), 0);
      if (tm.munten < kosten) return json({ fout: "niet genoeg munten" }, 409);
      tm.munten -= kosten; tm.bezit = tm.bezit.concat(nodig);
      tm.tenues = nieuw; tm.k1 = nieuw.thuis.k1; tm.k2 = nieuw.thuis.k2; tm.patroon = nieuw.thuis.patroon;
      if (tm.embleem && KLEDING.anderLogo(tm, logo, vorm, letters)) delete tm.embleem;
      tm.logo = logo; tm.vorm = vorm; tm.letters = letters; tm.stadionNaam = stadionNaam; tm.sponsor = sponsor; tm.rug = rug;
      if (C.stoelenOk(stoelen)) tm.stoelen = stoelen; else delete tm.stoelen;
      await this.bewaarClub(true);
      return json({ club: this.publiek(), kosten });
    }
    if (p === "/markt"){
      const m = await this.naarLiga("markt", { div: tm.div || 1, id: tm.id, inhaal: this.inhaalVeil() }), k = achter(tm) ? R.marktKorting : 0;
      const spelers = (m.spelers || []).map(s => Object.assign({}, s, k && !s.terug ? { prijs: kortingPrijs(s.prijs, k), was: s.prijs } : {}, s.car ? { car: carUit(tm, s.car) } : {}));   /* (snel 8) de clubs van een speler zonder hun id */
      /* (2.2) met het venster erbij: na een koop of verkoop en na het sluiten ververst de pagina alles met deze ene vraag */
      const v = C.updateAan("2.2") && m.venster ? this.metVerleng({ open: m.venster.open, venster: m.venster }).venster : undefined;
      return json({ spelers, veilingen: m.veilingen || [], korting: k, venster: v });
    }
    /* Een oefenwedstrijd: gratis, twee keer per dag (R.oefenPerDag), niemand wordt moe en hij telt niet mee. Tegen een
       computerclub speel je meteen; een klasgenoot krijgt een uitnodiging en moet eerst accepteren.
       De liga houdt bij wie vandaag al gespeeld heeft en bewaart de wedstrijd. */
    if (p === "/oefen" || p === "/oefen-ja" || p === "/oefen-nee"){
      if (!tm.div) return json({ fout: "je club zit nog niet in een divisie" }, 409);
      const r = p === "/oefen" ? await this.naarLiga("oefen", { snap: snap(tm), div: tm.div, plek: o.plek | 0, naam: String(o.naam || "").slice(0, 60), bij: String(o.bij || "") })
        : await this.naarLiga(p.slice(1), { id: tm.id, code: String(o.code || ""), snap: snap(tm), div: tm.div });
      if (r.fout) return json({ fout: r.fout }, 409);
      if (r.gespeeld) this.oefenGespeeld(r.gespeeld);
      if (p === "/oefen-ja" && r.gespeeld) this.gtel("oefen"); else if (p === "/oefen" && r.verstuurd) this.gtel("nodig");
      await this.bewaarClub(false);
      let liga = null;
      try { liga = this.metVerleng(await this.naarLiga("stand", { div: tm.div, id: tm.id })); } catch (e){ liga = null; }
      return json({ club: this.publiek(), liga, verstuurd: r.verstuurd || "", gespeeld: !!r.gespeeld });
    }
    /* alleen lokaal te bereiken (behandel kent hem alleen met hulp.lokaal): munten om te testen */
    /* alleen lokaal: prijzen om de titelsterren te testen. n kampioenschappen, plus een Klassenbeker en een Kerstbeker */
    if (p === "/testster"){ const n = Math.max(0, Math.min(9, o.n | 0)); tm.geschiedenis = (tm.geschiedenis || []).filter(g => !g.test); for (let i = 0; i < n; i++) tm.geschiedenis.push({ seizoen: i + 1, plek: 1, div: 1, test: true }); tm.bekers = (tm.bekers || []).filter(b => !b.test); if (o.bekers){ tm.bekers.push({ soort: "klassen", nr: 1, seizoen: 1, test: true }, { soort: "kerst", nr: 1, seizoen: 1, test: true }); } await this.bewaarClub(true); return json({ club: this.publiek() }); }
    if (p === "/testzwak"){ tm.zwak = Object.assign(tm.zwak || {}, { "reken|breuk": [2, 6, "breuken", Date.now()], "reken|procent": [3, 4, "procenten", Date.now()], "ned|spelling": [1, 3, "spelling", Date.now()] }); tm.goedReeks = 5; tm.kampDag = ""; await this.bewaarClub(false); return json({ club: this.publiek() }); }
    if (p === "/testjuist"){ const v = tm.vraag; return json(v ? { token: v.token, keuze: v.g, tekst: v.o[v.g] } : { fout: "geen vraag" }); }
    if (p === "/testhuurklaar"){ tm.spelers.forEach(s => { if (!s.huur) return; if (o && o.oud) s.huur.sinds = Date.now() - 8 * 864e5; else s.huur.tot = 0; }); await this.bewaarClub(false); return json({ ok: true }); }
    if (p === "/testacademie"){ tm.spelers.forEach(s => { if (s.academie) s.academie = Date.now() - 1000; }); await this.bewaarClub(false); return json({ ok: true }); }
    /* het kerstcadeau van vandaag uitpakken (KERSTCADEAUS): een keer per dag, alleen op de dag zelf */
    if (p === "/cadeau"){
      const nu = Date.now(), dag = cadeauDag(tm, nu), c = KERSTCADEAUS[dag];
      if (!c) return json({ fout: "vandaag ligt er geen cadeau" }, 409);
      tm.kerstC = tm.kerstC || {};
      if (tm.kerstC[dag]) return json({ fout: "je hebt dit cadeau al uitgepakt" }, 409);
      const kreeg = { t: nu };
      if (c.soort === "training"){
        /* de leerling kiest zelf wie beter wordt; een gehuurde speler niet, die gaat weer terug */
        if (!o.speler) return json({ kies: true, plus: c.plus, titel: c.titel });
        const sp = tm.spelers.filter(x => x.id === String(o.speler || ""))[0];
        if (!sp) return json({ fout: "kies een speler" }, 400);
        if (sp.huur) return json({ fout: sp.naam + " is gehuurd: kies een eigen speler" }, 409);
        if (sp.kw >= 99) return json({ fout: sp.naam + " kan niet beter worden: kies een andere speler" }, 409);
        kreeg.naam = sp.naam; kreeg.van = sp.kw; sp.kw = Math.min(99, sp.kw + c.plus); if (sp.pot && sp.kw > sp.pot) sp.pot = sp.kw; kreeg.naar = sp.kw;
      }
      if (c.munten) tm.munten += c.munten;
      if (c.soort === "fit" || c.soort === "groot" || c.fit) tm.spelers.forEach(s => { s.fit = 100; s.fitT = nu; if (c.soort === "groot" && (s.blessure || 0) > nu) s.blessure = 0; });
      tm.kerstC[dag] = kreeg;
      tm.nieuws.unshift({ t: nu, s: "kerstcadeau", dag, titel: c.titel, tekst: c.tekst, naam: kreeg.naam, van: kreeg.van, naar: kreeg.naar, ...(c.nieuwjaar ? { nj: c.munten } : {}) }); tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(true);
      return json({ club: this.publiek(), cadeau: Object.assign({ dag }, kreeg) });
    }
    /* alleen lokaal: doen alsof het een andere dag is voor het kerstcadeau (leeg = weer de echte dag) */
    if (p === "/testcadeau"){ tm.testCadeauDag = String((o && o.dag) || ""); if (o && o.wis) delete tm.kerstC; await this.bewaarClub(false); return json({ club: this.publiek() }); }
    if (p === "/testmunten"){ tm.munten += 5000; await this.bewaarClub(false); return json({ club: this.publiek() }); }
    if (p === "/oefenwed"){
      if (tm.oefen && tm.oefen.sleutel){ const w = await this.naarLiga("oefen-wed", { id: tm.id, sleutel: url.searchParams.get("sl") || tm.oefen.sleutel }); return w.sim ? json(Object.assign({ eigen: 0 }, w)) : json({ fout: "deze oefenwedstrijd is er niet meer" }, 404); }
      const w = await this.ctx.storage.get("oefen");
      return w ? json(Object.assign({ eigen: 0 }, w)) : json({ fout: "je hebt nog geen oefenwedstrijd gespeeld" }, 404);
    }
    /* Een scout naar de volgende tegenstander: een rapport dat nooit alles zegt en zich kan vergissen. Hoe hoger
       je scoutniveau, hoe meer onderdelen en hoe zekerder; een club die zijn tactiek geheim houdt, is lastiger. */
    if (p === "/scout"){
      /* het rapport hoort bij een wedstrijd: de volgende competitieronde, of de bekerwedstrijd die daarvoor nog komt (x.tijd) */
      const x = await this.naarLiga("tegen-scout", { id: tm.id, div: tm.div || 1 });
      if (x.fout) return json({ fout: x.fout }, 409);
      const sleutel = x.tijd || C.volgendeWedstrijd(Date.now());
      if (tm.scoutRapport && tm.scoutRapport.sleutel === sleutel && tm.scoutRapport.tegen === x.naam) return json({ club: this.publiek() });
      if (tm.munten < R.scoutPrijs) return json({ fout: "niet genoeg munten voor een scout" }, 409);
      const L = Math.max(1, Math.min(5, tm.scout || 1)), r = Math.random, kans = klem(0.62 + 0.07 * L - (x.geheim ? 0.2 : 0), 0.4, 0.92);
      const delen = ["formatie", "stijl", "druk", "via", "linie", "tempo", "breedte", "planB"].sort(() => r() - 0.5).slice(0, Math.min(7, 2 + L));
      const items = delen.map(k => {
        if (k === "formatie"){ const goed = L >= 3 || r() < kans; const alle = Object.keys(C.FORMATIES); return { k, naam: "Formatie", w: goed ? x.formatie : alle[Math.floor(r() * alle.length)], zeker: L >= 3 }; }
        const g = C.TACTIEK[k], echt = x.tactiek[k], goed = r() < kans, anders = g.keuzes.filter(c => c[0] !== echt);
        const w = goed ? echt : anders[Math.floor(r() * anders.length)][0];
        return { k, naam: g.naam, w, label: g.keuzes.filter(c => c[0] === w)[0][1], zeker: false };
      });
      const elf = x.elf || [], gevaar = elf.filter(s => s.pos === "AAN" || s.pos === "MID").sort((a2, b2) => b2.kw - a2.kw)[0];
      const fit = elf.length ? Math.round(elf.reduce((a2, s) => a2 + s.fit, 0) / elf.length / 10) * 10 : null;
      /* hun gemiddelde kwaliteit als schatting: een betere scout zit er dichter bij */
      let gem = null;
      if (elf.length){
        const echt = elf.reduce((a2, s) => a2 + s.kw, 0) / elf.length, marge = [0, 5, 4, 3, 2, 1][L] + (x.geheim ? 1 : 0), mid = echt + (r() - 0.5) * marge;
        gem = { laag: Math.round(mid - marge / 2 - 0.5), hoog: Math.round(mid + marge / 2 + 0.5) };
      }
      tm.munten -= R.scoutPrijs;
      tm.scoutRapport = { sleutel, tegen: x.naam, niveau: L, items, gevaar: L >= 2 && gevaar ? gevaar.naam : "", fit: L >= 3 ? fit : null, geheim: x.geheim && L >= 4, gem, t: Date.now() };
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    if (p === "/scoutniveau"){
      const L = tm.scout || 1, prijs = R.scoutNiveau[L + 1];
      if (!prijs) return json({ fout: "je scout is al op het hoogste niveau" }, 409);
      if (tm.munten < prijs) return json({ fout: "niet genoeg munten" }, 409);
      tm.munten -= prijs; tm.scout = L + 1;
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    /* de legende van vandaag kopen: ook buiten de transferperiode */
    if (p === "/pupil-bied"){
      const bedrag = Math.floor(+o.bedrag || 0);
      if (!(tm.div >= 1 && tm.div <= PUPIL.divMax)) return json({ fout: "alleen clubs uit divisie 1 tot en met " + PUPIL.divMax + " kunnen bieden" }, 409);
      if (!(bedrag >= PUPIL.min)) return json({ fout: "bied minstens " + PUPIL.min + " munten" }, 400);
      if (bedrag > tm.munten) return json({ fout: "zoveel munten heb je niet" }, 409);
      if (tm.spelers.length + Object.keys(tm.biedt || {}).length + Object.keys(tm.vsGeld || {}).length >= R.selectieMax(tm.complex)) return json({ fout: "je selectie is (bijna) vol: verkoop eerst iemand of bouw je trainingscomplex uit" }, 409);
      /* eerst de munten vastzetten, dan bieden; lukt het niet, dan krijg je ze terug. Verlies je, dan komen ze terug via de veilingmeldingen */
      tm.munten -= bedrag; await this.bewaarClub(false);
      let r = null;
      r = await this.bodNaar("pupil-bied", { id: tm.id, club: tm.naam, div: tm.div, bedrag });
      if (!r || !r.ok){ tm.munten += bedrag; await this.bewaarClub(false); return json({ fout: (r && r.fout) || "dat bod lukte niet" }, 409); }
      tm.biedt = tm.biedt || {}; tm.biedt["P" + r.week] = bedrag;
      await this.bewaarClub(false);
      let liga = null;
      try { liga = this.metVerleng(await this.naarLiga("stand", { div: tm.div, id: tm.id })); } catch (e){ liga = null; }
      return json({ club: this.publiek(), liga });
    }
    if (p === "/topper-bied"){
      const bedrag = Math.floor(+o.bedrag || 0);
      if (!(bedrag >= 50)) return json({ fout: "bied meer munten" }, 400);
      if (bedrag > tm.munten) return json({ fout: "zoveel munten heb je niet" }, 409);
      if (tm.spelers.length + Object.keys(tm.biedt || {}).length + Object.keys(tm.vsGeld || {}).length >= R.selectieMax(tm.complex)) return json({ fout: "je selectie is (bijna) vol: verkoop eerst iemand of bouw je trainingscomplex uit" }, 409);
      tm.munten -= bedrag; await this.bewaarClub(false);
      let r = null;
      r = await this.bodNaar("topper-bied", { id: tm.id, club: tm.naam, div: tm.div || 1, bedrag });
      if (!r || !r.ok){ tm.munten += bedrag; await this.bewaarClub(false); return json({ fout: (r && r.fout) || "dat bod lukte niet" }, 409); }
      tm.biedt = tm.biedt || {}; tm.biedt[r.sleutel] = bedrag;
      await this.bewaarClub(false);
      let liga = null;
      try { liga = this.metVerleng(await this.naarLiga("stand", { div: tm.div, id: tm.id })); } catch (e){ liga = null; }
      return json({ club: this.publiek(), liga });
    }
    if (p === "/legende"){
      if (tm.spelers.length >= R.selectieMax(tm.complex)) return json({ fout: "je selectie is vol: verkoop eerst iemand of bouw je trainingscomplex uit" }, 409);
      const k = await this.zeker("legende-koop", { id: tm.id, club: tm.naam, speler: String(o.id || ""), munten: tm.munten });
      if (!k.speler) return json({ fout: k.fout || "dat lukte niet" }, 409);
      const sp = k.speler;
      tm.munten = Math.max(0, tm.munten - sp.prijs);
      tm.spelers.push({ id: sp.id, naam: sp.naam, rol: sp.rol, pos: sp.pos, kw: sp.kw, fit: 100, fitT: Date.now(), legende: true, betaald: sp.prijs, car: carNaar(null, tm) }); planAf(tm, sp); this.welkom3d(sp, "legende", sp.prijs);
      tm.nieuws.unshift({ t: Date.now(), s: "legende", naam: sp.naam, prijs: sp.prijs }); tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(true);
      let liga = null;
      try { liga = this.metVerleng(await this.naarLiga("stand", { div: tm.div, id: tm.id })); } catch (e){ liga = null; }
      return json({ club: this.publiek(), liga });
    }
    if (p === "/hier"){
      let s = "";
      /* (snel 10) wat nog niet bij de liga was. Gaat de leerling weg (rest), dan alleen dat: hij telt niet opnieuw als gezien */
      await this.standRest(); if (o.rest) return json({ ok: true });
      /* (v739) terug bij je club binnen twee dagen na een verloren wedstrijd: dat telt voor het beoordelingsgesprek */
      if (tm.gtV){ if (Date.now() - tm.gtV < 2 * 864e5 && Date.now() - tm.gtV > 20 * 60000) this.gtel("terug"); if (Date.now() - tm.gtV > 20 * 60000){ delete tm.gtV; await this.bewaarClub(false); } }
      if (tm.div) try { s = (await this.naarLiga("hier", { id: tm.id })).s || ""; } catch (e){}
      return json({ ok: true, s });
    }
    if (p === "/rivaal"){
      const nu = Date.now();
      if (tm.rivaal && nu - (tm.rivaal.sinds || 0) < R.rivaalWachten * 864e5) return json({ fout: "je kunt pas na " + R.rivaalWachten + " dagen een andere rivaal kiezen" }, 409);
      let r = null;
      try { r = await this.naarLiga("rivaalid", { id: tm.id, div: tm.div || 1, plek: +o.plek, naam: String(o.naam || "").slice(0, 60) }); } catch (e){ r = null; }
      if (!r || !r.id) return json({ fout: (r && r.fout) || "die club kun je niet kiezen" }, 409);
      tm.rivaal = { id: r.id, naam: r.naam, sinds: nu, w: 0, g: 0, v: 0 };
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    if (p === "/leesvraag"){
      const art = String(o.art || "").slice(0, 20);
      tm.gelezen = tm.gelezen || [];
      if (tm.gelezen.some(x => x.id === art)) return json({ fout: "deze vraag heb je al beantwoord" }, 409);
      if (!tm.div) return json({ fout: "je club speelt nog niet mee" }, 409);
      let r = null;
      try { r = await this.naarLiga("leescheck", { div: tm.div, art, keuze: +o.keuze }); } catch (e){ r = null; }
      if (!r || !r.ok) return json({ fout: (r && r.fout) || "dat lukte niet" }, 409);
      /* de leesvraag telt niet mee voor het dagmaximum: ook wie zijn munten voor vandaag al heeft, krijgt ze */
      /* (v748) een fout antwoord geeft een tweede kans voor R.leesTwee: de pagina wijst de alinea met het antwoord aan.
         tm.leesMis = [{ id, k: de foute keuze, h: de alinea }] onthoudt wie zijn eerste kans al gebruikte */
      tm.leesMis = tm.leesMis || [];
      const tweede = tm.leesMis.some(x => x.id === art);
      if (!r.goed && !tweede){
        tm.leesMis = tm.leesMis.concat([{ id: art, k: +o.keuze, h: typeof r.hint === "number" ? r.hint : -1 }]).slice(-20);
        await this.bewaarClub(true);
        return json({ goed: false, opnieuw: true, club: this.publiek() });
      }
      const munten = r.goed ? (tweede ? (R.leesTwee || 0) : R.leesGoed) : 0;
      tm.munten += munten;
      tm.gelezen = tm.gelezen.concat([{ id: art, goed: !!r.goed, m: munten }]).slice(-60);
      tm.leesMis = tm.leesMis.filter(x => x.id !== art);
      await this.bewaarClub(true);
      return json({ goed: r.goed, juist: r.juist, munten, club: this.publiek() });
    }
    if (p === "/stem"){
      let r = null;
      try { r = await this.naarLiga("stem", { id: tm.id, div: tm.div || 1, keuze: +o.keuze }); } catch (e){ r = null; }
      if (!r || !r.ok) return json({ fout: (r && r.fout) || "dat lukte niet" }, 409);
      return json({ ok: true, poll: r.poll });
    }
    /* (v736) de poules van de Kerstbeker voorspellen: per poule de nummers 1 en 2 */
    /* (v739) het beoordelingsgesprek van de manager: zes scores van jezelf, een leerdoel in eigen woorden en,
       als er een vorig gesprek was, of dat doel gelukt is. Een keer per gesprek; het levert R.gesprekMunten op.
       De docent leest het in beheer: de liga bewaart een kopie onder gesprek:<id>, los van de momentopname. */
    if (p === "/testgesprek"){ tm.gtTest = String((o && o.id) || ""); if (!tm.gtTest) delete tm.gtTest; if (o && o.wis){ delete tm.gesprekken; } await this.bewaarClub(false); return json({ club: this.publiek() }); }
    if (p === "/gesprek"){
      const nu = Date.now(), open = gesprekOpen(tm, nu);
      if (!open) return json({ fout: "Er is nu geen beoordelingsgesprek, of je hebt het al gevoerd." }, 409);
      const zelf = {}, oz = (o.zelf && typeof o.zelf === "object") ? o.zelf : {}, od = (o.doel && typeof o.doel === "object") ? o.doel : {};
      for (const d of C.GESPREK_DELEN){ const v = Math.floor(+oz[d[0]]); if (!(v >= 1 && v <= 4)) return json({ fout: "Geef elk onderdeel een score." }, 400); zelf[d[0]] = v; }
      /* remmen tegen doorklikken: niet overal hetzelfde cijfer en een echte zin (dezelfde regel als op de pagina: C.gesprekZin) */
      if (new Set(Object.keys(zelf).map(k => zelf[k])).size === 1) return json({ fout: "Je gaf overal hetzelfde cijfer. Kies per zin wat echt bij je past." }, 400);
      const schoonZin = t => String(t || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
      const dk = String(od.k || ""), tekst = schoonZin(od.tekst);
      if (!C.GESPREK_DELEN.some(d => d[0] === dk)) return json({ fout: "Kies waar je aan gaat werken." }, 400);
      { const zf = C.gesprekZin(tekst, 6); if (zf) return json({ fout: zf }, 400); }
      tm.gesprekken = tm.gesprekken || [];
      const vorig = tm.gesprekken[tm.gesprekken.length - 1], gelukt = ["ja", "deels", "nee"].indexOf(o.vorig) >= 0 ? o.vorig : "";
      if (vorig && !gelukt) return json({ fout: "Zeg eerst of je vorige doel gelukt is." }, 400);
      const g = { id: open.id, titel: open.titel, t: nu, zelf, feiten: gesprekFeiten(tm), doel: { k: dk, tekst } };
      if (vorig) g.vorig = gelukt;
      g.duur = Math.max(0, Math.min(3600, Math.floor(+o.duur || 0)));
      tm.gesprekken.push(g); tm.gesprekken = tm.gesprekken.slice(-12);
      tm.gt = { t0: nu };
      tm.munten += R.gesprekMunten;
      tm.nieuws.unshift({ t: nu, s: "gesprek", munten: R.gesprekMunten }); tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(false);
      try { await this.naarLiga("gesprek", { id: tm.id, naam: tm.naam, div: tm.div || 0, lijst: tm.gesprekken }); } catch (e){}
      return json({ club: this.publiek() });
    }
    if (p === "/kerstvoorspel"){
      let r = null;
      try { r = await this.naarLiga("kerstvoorspel", { id: tm.id, g: String(o.g || ""), a: o.a | 0, b: o.b | 0 }); } catch (e){ r = null; }
      if (!r || !r.ok) return json({ fout: (r && r.fout) || "dat lukte niet" }, 409);
      return json({ ok: true });
    }
    if (p === "/lentevoorspel"){
      let r = null;
      try { r = await this.naarLiga("lentevoorspel", { id: tm.id, g: String(o.g || ""), a: o.a | 0, b: o.b | 0 }); } catch (e){ r = null; }
      if (!r || !r.ok) return json({ fout: (r && r.fout) || "dat lukte niet" }, 409);
      return json({ ok: true });
    }
    if (p === "/kampvsp"){
      let r = null;
      try { r = await this.naarLiga("kampvsp", { id: tm.id, h: +o.h || 0 }); } catch (e){ r = null; }
      if (!r || !r.ok) return json({ fout: (r && r.fout) || "dat lukte niet" }, 409);
      return json({ ok: true, kampvsp: r.kampvsp });
    }
    if (p === "/voorspel"){
      let r = null;
      try { r = await this.naarLiga("voorspel", { id: tm.id, div: tm.div || 1, i: +o.i, k: String(o.k || "") }); } catch (e){ r = null; }
      if (!r || !r.ok) return json({ fout: (r && r.fout) || "dat lukte niet" }, 409);
      return json({ ok: true, mijn: r.mijn });
    }
    /* de persconferentie: een reactie op je laatste competitiewedstrijd, gebouwd uit vaste blokken */
    if (p === "/pers"){
      const w = (tm.nieuws || []).filter(n => n.s === "wedstrijd")[0];
      if (!w || !tm.div) return json({ fout: "je hebt nog geen competitiewedstrijd gespeeld" }, 409);
      const keuze = [o.b, o.k, o.s].map(Number);
      let r = null;
      try { r = await this.naarLiga("pers", { id: tm.id, div: tm.div, ronde: w.ronde, u: w.u, tegen: w.tegen, keuze, naam: tm.naam }); } catch (e){ r = null; }
      if (!r || !r.ok) return json({ fout: (r && r.fout) || "dat lukte niet" }, 409);
      tm.pers = { ronde: w.ronde, div: tm.div, keuze, zin: r.zin };
      await this.bewaarClub(false);
      return json({ ok: true, zin: r.zin, club: this.publiek() });
    }
    if (p === "/bied"){
      const bedrag = Math.floor(+o.bedrag || 0);
      if (!(bedrag > 0)) return json({ fout: "kies een bedrag" }, 400);
      if (bedrag > tm.munten) return json({ fout: "zoveel munten heb je niet" }, 409);
      if (tm.spelers.length + Object.keys(tm.biedt || {}).length >= R.selectieMax(tm.complex)) return json({ fout: "je selectie is (bijna) vol: verkoop eerst iemand of bouw je trainingscomplex uit" }, 409);
      /* eerst de munten vastzetten, dan bieden; lukt het niet, dan krijg je ze terug */
      tm.munten -= bedrag; await this.bewaarClub(false);
      let r = null;
      r = await this.bodNaar("bied", { id: tm.id, club: tm.naam, div: tm.div || 1, veiling: String(o.veiling || ""), bedrag, inhaal: this.inhaalVeil() });
      if (!r || !r.ok){ tm.munten += bedrag; await this.bewaarClub(false); return json({ fout: (r && r.fout) || "dat bod lukte niet", minimum: r && r.minimum }, 409); }
      tm.biedt = tm.biedt || {}; tm.biedt[String(o.veiling)] = bedrag;
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    /* (2.2) het transferplan: een plek in je elftal en hoe sterk de nieuwe speler moet zijn. Bij de club, dus op elk apparaat gelijk */
    if (p === "/transferplan"){
      if (!C.updateAan("2.2")) return json({ fout: "een transferplan maken kan nog niet" }, 409);
      if (o.weg) delete tm.plan;
      else {
        const plan = planVan(C, o, tm.formatie, Date.now()); if (!plan) return json({ fout: "kies een plek en hoe sterk de speler moet zijn" }, 400);
        tm.plan = plan;
      }
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    /* (2.2) mag de presentatie van deze nieuwe speler beginnen? Maar een keer ja */
    if (p === "/gepresenteerd"){
      if (!C.updateAan("2.2")) return json({ fout: "dat kan nog niet" }, 409);
      const had = !!tm.nieuwe, mag = gepresenteerd(tm, o, Date.now()); if (had) await this.bewaarClub(false);
      return json({ mag, nieuwe: nieuweUit(tm, Date.now()) });
    }
    /* (2.3) mag de huldiging van deze prijs beginnen? Maar een keer ja */
    if (p === "/gehuldigd"){
      if (!C.updateAan("2.3")) return json({ fout: "dat kan nog niet" }, 409);
      const had = !!tm.hulde, mag = gehuldigd(tm, String(o.id || ""), Date.now()); if (had) await this.bewaarClub(false);
      return json({ mag, hulde: huldeUit(tm, Date.now()) });
    }
    /* de volglijst: spelers die je in de gaten houdt (ook als de markt dicht is) */
    if (p === "/volg"){
      const sp = o.speler || {}, id = String(sp.id || "").slice(0, 80);
      if (!id) return json({ fout: "welke speler?" }, 400);
      tm.volg = (tm.volg || []).filter(x => x.id !== id);
      if (o.aan){
        tm.volg.unshift({ id, naam: String(sp.naam || "").slice(0, 40), pos: ["KEE", "VER", "MID", "AAN"].indexOf(sp.pos) >= 0 ? sp.pos : "MID", kw: klem(+sp.kw || 50, 1, 99), prijs: Math.max(0, Math.floor(+sp.prijs || 0)) });
        tm.volg = tm.volg.slice(0, R.volgMax);
      }
      await this.bewaarClub(false);
      return json({ club: this.publiek() });
    }
    /* Voorstellen aan andere leerlingenclubs in je divisie, altijd (ook als de transfermarkt dicht is):
       een speler kopen of huren (3, 7 of 14 dagen, of de rest van het seizoen) voor een
       bedrag dat je zelf kiest. Je munten gaan meteen opzij (tm.vsGeld); de andere club zegt ja, nee of doet een
       tegenbod, waarop jij ja of nee zegt. De liga houdt de voorstellen en de huur bij. */
    if (p === "/vs-lijst"){
      if (!tm.div) return json({ fout: "je club zit nog niet in een divisie" }, 409);
      return json(await this.naarLiga("vs-lijst", { id: tm.id, div: tm.div, kijk: +url.searchParams.get("kijk") || 0 }));
    }
    if (p === "/vs-nieuw"){
      if (!tm.div) return json({ fout: "je club zit nog niet in een divisie" }, 409);
      const bedrag = Math.floor(+o.bedrag || 0), soort = o.soort === "huur" ? "huur" : "koop", dagen = soort === "huur" ? [3, 7, 14, 0].indexOf(+o.dagen) >= 0 ? +o.dagen : 7 : 0;
      if (!(bedrag >= R.vsMin)) return json({ fout: "bied minstens " + R.vsMin + " munten" }, 400);
      if (bedrag > tm.munten) return json({ fout: "zoveel munten heb je niet" }, 409);
      const zinB = vsBericht(o.zin);
      if (zinB === null){ this.gtel("woord"); await this.bewaarClub(false); return json({ fout: "kies andere woorden voor je bericht" }, 400); }
      tm.vsGeld = tm.vsGeld || {};
      if (tm.spelers.length + Object.keys(tm.vsGeld).length + Object.keys(tm.biedt || {}).length >= R.selectieMax(tm.complex)) return json({ fout: "je selectie is (bijna) vol: verkoop eerst iemand of bouw je trainingscomplex uit" }, 409);
      const r = await this.zeker("vs-nieuw", { id: tm.id, naam: tm.naam, div: tm.div, naar: String(o.naar || ""), speler: String(o.speler || ""), soort, dagen, bedrag, zin: zinB });
      if (!r.ok) return json({ fout: r.fout || "dat lukte niet" }, 409);
      tm.munten -= bedrag; tm.vsGeld[r.vs] = bedrag; this.gtel("vs");
      await this.bewaarClub(false);
      return json({ club: this.publiek(), lijst: r.lijst || await this.naarLiga("vs-lijst", { id: tm.id, div: tm.div }) });
    }
    if (p === "/vs-antwoord"){
      if (!tm.div) return json({ fout: "je club zit nog niet in een divisie" }, 409);
      const l = await this.naarLiga("vs-lijst", { id: tm.id, div: tm.div }), vid = String(o.vs || ""), keuze = String(o.keuze || "");
      const bij = (l.in || []).filter(x => x.id === vid)[0], van = (l.uit || []).filter(x => x.id === vid)[0];
      if (!bij && !van) return json({ fout: "dit voorstel is er niet meer" }, 404);
      tm.vsGeld = tm.vsGeld || {};
      /* een bericht bij een nee of een tegenbod */
      const zinA = vsBericht(o.zin);
      if (zinA === null){ this.gtel("woord"); await this.bewaarClub(false); return json({ fout: "kies andere woorden voor je bericht" }, 400); }
      let r;
      if (bij){
        /* een voorstel aan jou: ja, nee of een tegenbod */
        if (bij.status !== "open") return json({ fout: "je hebt al een tegenbod gedaan; nu is de andere club aan de beurt" }, 409);
        if (keuze === "ja"){
          const sp = tm.spelers.filter(y => y.id === bij.speler.id)[0];
          if (!sp) return json({ fout: "deze speler zit niet meer in je selectie" }, 409);
          if (sp.huur) return json({ fout: sp.naam + " is zelf gehuurd" }, 409);
          if ((sp.academie || 0) > Date.now()) return json({ fout: sp.naam + " zit op de academie: haal hem eerst terug" }, 409);
          if (tm.spelers.length <= R.selectieMin) return json({ fout: "je hebt minstens " + R.selectieMin + " spelers nodig" }, 409);
          if (laatsteKeeper(tm, sp)) return json({ fout: "je hebt een eigen keeper nodig. Een gehuurde keeper gaat weer terug" }, 409);
          if (teWeinigEigen(tm, sp)) return json({ fout: EIGEN11 }, 409);
          r = await this.zeker("vs-antwoord", { id: tm.id, vs: vid, keuze, speler: sp });
          if (!r.ok) return json({ fout: r.fout || "dat lukte niet" }, 409);
          tm.spelers = tm.spelers.filter(y => y !== sp); tm.munten += bij.bedrag; if (bij.soort === "huur") leenNummer(tm, sp, r.tot, Date.now()); zorgElf(tm);
          tm.nieuws.unshift({ t: Date.now(), s: bij.soort === "huur" ? "verhuurd" : "vsverkocht", naam: sp.naam, club: bij.vanNaam, bedrag: bij.bedrag, tot: r.tot });
          this.gtel(bij.soort === "huur" ? "huur" : "deal");
        } else if (keuze === "tegen"){
          const b = Math.floor(+o.bedrag || 0);
          if (!(b >= R.vsMin) || b === bij.bedrag) return json({ fout: "kies een ander bedrag" }, 400);
          r = await this.zeker("vs-antwoord", { id: tm.id, vs: vid, keuze, bedrag: b, zin: zinA });
        } else r = await this.zeker("vs-antwoord", { id: tm.id, vs: vid, keuze: "nee", zin: zinA });
      } else {
        /* je eigen voorstel: intrekken, of ja of nee op het tegenbod */
        const apart = tm.vsGeld[vid] || 0;
        if (keuze === "ja"){
          if (van.status !== "tegen") return json({ fout: "er is nog geen tegenbod" }, 409);
          const extra = van.tegen - apart;
          if (extra > tm.munten) return json({ fout: "je hebt " + extra + " munten extra nodig" }, 409);
          r = await this.zeker("vs-antwoord", { id: tm.id, vs: vid, keuze: "ja" });
          if (!r.ok) return json({ fout: r.fout || "dat lukte niet" }, 409);
          tm.munten -= extra; tm.vsGeld[vid] = van.tegen;
        } else {
          if (van.status === "akkoord") return json({ fout: "de koop is al afgesproken" }, 409);
          r = await this.zeker("vs-antwoord", { id: tm.id, vs: vid, keuze: "nee" });
          if (!r.ok) return json({ fout: r.fout || "dat lukte niet" }, 409);
          tm.munten += apart; delete tm.vsGeld[vid];
        }
      }
      if (!r.ok) return json({ fout: r.fout || "dat lukte niet" }, 409);
      tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(true);
      return json({ club: this.publiek(), lijst: await this.naarLiga("vs-lijst", { id: tm.id, div: tm.div }) });
    }
    /* (v654) een gehuurde speler eerder terugsturen: hij gaat meteen terug naar zijn club, de huur krijg je niet terug */
    if (p === "/huur-terug"){
      const sp = tm.spelers.filter(s => s.id === String(o.id || ""))[0];
      if (!sp || !sp.huur) return json({ fout: "deze speler is niet gehuurd" }, 404);
      /* pas na een week; een huur van voor v654 heeft geen begin, daar telt het nieuwsbericht van de huur (of niets) */
      { const sinds = huurSinds(tm, sp), kan = sinds + R.huurTerugDagen * 864e5;
        if (sinds && Date.now() < kan) return json({ fout: "terugsturen kan pas na " + R.huurTerugDagen + " dagen" }, 409); }
      if (tm.spelers.length <= R.selectieMin) return json({ fout: "je hebt minstens " + R.selectieMin + " spelers nodig" }, 409);
      if (sp.pos === "KEE" && tm.spelers.filter(s => s.pos === "KEE").length <= 1) return json({ fout: "je hebt een keeper nodig" }, 409);
      const r = await this.naarLiga("huur-terug", { id: tm.id, naam: sp.naam, kw: sp.kw, groei: sp.groei || 0, jeugd: !!sp.jeugd, car: sp.car });
      if (!r || r.fout) return json({ fout: (r && r.fout) || "terugsturen lukt nu niet, probeer het zo nog eens" }, 409);
      tm.spelers = tm.spelers.filter(s => s !== sp);
      tm.nieuws.unshift({ t: Date.now(), s: "huurklaar", naam: sp.naam, club: sp.huur.club, eerder: true }); tm.nieuws = tm.nieuws.slice(0, 12);
      zorgElf(tm); await this.bewaarClub(true);   /* de liga moet weten dat hij hier weg is */
      return json({ club: this.publiek() });
    }
    if (p === "/koop" || p === "/verkoop" || p === "/bod"){
      const v = await this.naarLiga("venster", { div: tm.div || 1 }), ext = v.open || v.handDicht ? 0 : this.verlengd();
      if (!v.open && !ext) return json({ fout: v.weer === "midden" ? "de transfermarkt is dicht tot halverwege het seizoen" : "de transfermarkt is dicht tot het volgende seizoen" }, 409);
      if (v.seizoen !== tm.seizoen){ tm.seizoen = v.seizoen; tm.gekocht = []; }
      if (p === "/koop"){
        if (tm.spelers.length >= R.selectieMax(tm.complex)) return json({ fout: "je selectie is vol: verkoop eerst iemand of bouw je trainingscomplex uit" }, 409);
        /* de markt is van de hele divisie: de liga kijkt of de speler er nog is en geeft hem aan jou */
        const korting = achter(tm) ? R.marktKorting : 0;
        const k = await this.zeker("koop", { id: tm.id, club: tm.naam, div: tm.div || 1, speler: String(o.id || ""), munten: tm.munten, korting, verleng: !!ext, gezien: o.prijs });
        if (!k.speler) return json({ fout: k.fout || "deze speler is er niet meer", prijs: k.prijs }, 409);
        const sp = k.speler;
        if (korting && !sp.terug) sp.prijs = kortingPrijs(sp.prijs, korting);
        tm.munten = Math.max(0, tm.munten - sp.prijs);
        tm.spelers.push({ id: sp.id, naam: sp.naam, rol: sp.rol, pos: sp.pos, kw: sp.kw, fit: 100, fitT: Date.now(), betaald: sp.prijs, car: carNaar(sp.car, tm), ...(sp.jeugd && sp.pot > sp.kw ? { jeugd: true, pot: sp.pot, groei: sp.groei || 0 } : {}) });
        tm.volg = (tm.volg || []).filter(x => x.id !== sp.id); planAf(tm, sp); if (sp.club && sp.club === tm.naam) this.welkom3d(sp, "terug", sp.prijs); else this.welkom3d(sp, "koop", sp.prijs, sp.club);
        tm.nieuws.unshift({ t: Date.now(), s: "koop", naam: sp.naam, prijs: sp.prijs });
      } else {
        /* (2.2) een nieuw bod kan het oude vervangen terwijl de vraag nog openstaat: dan geldt je antwoord niet */
        if (p === "/bod" && o.id && !(tm.bod && tm.bod.id === o.id && (!o.prijs || tm.bod.prijs === o.prijs))) return json({ fout: "dit bod is er niet meer" }, 409);
        const id = p === "/bod" ? (tm.bod && tm.bod.id) : String(o.id || "");
        if (p === "/bod" && !o.ja){ tm.bod = null; await this.bewaarClub(false); return json({ club: this.publiek() }); }
        const sp = tm.spelers.filter(s => s.id === id)[0];
        if (!sp) return json({ fout: "deze speler zit niet in je selectie" }, 404);
        if (sp.huur) return json({ fout: sp.naam + " is gehuurd: hij gaat terug naar " + sp.huur.club }, 409);
        if ((sp.academie || 0) > Date.now()) return json({ fout: sp.naam + " zit op de academie: haal hem eerst terug" }, 409);
        if (tm.spelers.length <= R.selectieMin) return json({ fout: "je hebt minstens " + R.selectieMin + " spelers nodig" }, 409);
        if (laatsteKeeper(tm, sp)) return json({ fout: "je hebt een eigen keeper nodig. Een gehuurde keeper gaat weer terug" }, 409);
          if (teWeinigEigen(tm, sp)) return json({ fout: EIGEN11 }, 409);
        const opbrengst = p === "/bod" ? tm.bod.prijs : Math.round(basisWaarde(sp) * R.verkoop / 10) * 10;
        tm.munten += opbrengst; tm.spelers = tm.spelers.filter(s => s.id !== id);
        if (tm.bod && tm.bod.id === id) tm.bod = null;
        /* verkocht op de markt: hij staat daarna op de markt van je divisie; naar een computerclub: zijn naam is weer vrij */
        try { await this.naarLiga("verkocht", { id: tm.id, div: tm.div || 1, markt: p === "/verkoop", verleng: !!ext, club: tm.naam, speler: { id: sp.id, naam: sp.naam, rol: C.rolVan(sp), pos: sp.pos, kw: sp.kw, ...(sp.jeugd && sp.pot ? { pot: sp.pot, groei: sp.groei || 0 } : {}), ...(sp.car ? { car: sp.car } : {}) } }); } catch (e){ console.warn("clubbaas: verkoop niet gemeld", e && e.message); }
        tm.nieuws.unshift({ t: Date.now(), s: "verkoop", naam: sp.naam, prijs: opbrengst });
        zorgElf(tm);
      }
      tm.nieuws = tm.nieuws.slice(0, 12);
      await this.bewaarClub(true);
      return json({ club: this.publiek() });
    }
    return json({ fout: "onbekend" }, 404);
  }
  /* (v739) een teller voor het beoordelingsgesprek: wat de manager deed sinds het vorige gesprek */
  gtel(k){ const tm = this.tm; tm.gt = tm.gt || { t0: Date.now() }; tm.gt[k] = (tm.gt[k] || 0) + 1; }
  /* de liga gaf bij de start geen namen (storing): nu alsnog. Heeft de club nog niet gespeeld, dan krijgt alleen wie de naam van een ander
     heeft een nieuwe. Is er al gespeeld, dan houdt iedereen zijn naam en legt de liga vast welke namen van deze club zijn. */
  async namenLater(){
    const tm = this.tm, vast = !!tm.oefen || (tm.nieuws || []).some(n => n.s === "wedstrijd" || n.s === "beker") || !!(tm.rec && (tm.rec.groot || tm.rec.meeste || Object.keys(tm.rec.goals || {}).length)) || tm.spelers.some(s => s.car && s.car.w > 0) || !!tm.zeges;
    const vraag = v => this.naarLiga("namen", { id: tm.id, later: 1, vast: v, alle: tm.spelers.map(s => s.naam), spelers: tm.spelers.filter(s => !s.huur && !s.jeugd && !s.legende).map(s => ({ id: s.id, naam: s.naam, rol: s.rol, kw: s.kw })) }), had = {};
    let r = null; tm.spelers.forEach(s => { had[s.id] = 1; });
    try {
      r = await vraag(vast);
      /* kwam er intussen een speler bij (net gekocht), dan kende de liga die niet: zijn naam alsnog vastleggen. Hier verandert geen naam door */
      if (r && r.namen && tm.spelers.some(s => !had[s.id])){ tm.spelers.forEach(s => { const k = r.namen[s.id]; if (k) had[s.id] = k.naam; }); await this.naarLiga("namen", { id: tm.id, later: 1, vast: true, alle: tm.spelers.map(s => typeof had[s.id] === "string" ? had[s.id] : s.naam), spelers: tm.spelers.filter(s => !had[s.id] && !s.huur && !s.jeugd && !s.legende).map(s => ({ id: s.id, naam: s.naam, rol: s.rol, kw: s.kw })) }); }
    } catch (e){ console.warn("clubbaas: namen ophalen mislukt", e && e.message); }
    if (!r || !r.namen) return false;
    delete tm.namenOpen;
    if (r.gespeeld) return true;
    let anders = false;
    tm.spelers.forEach(s => { const k = r.namen[s.id]; if (!k || !C.ROLLEN[k.rol] || k.naam === s.naam) return; s.naam = k.naam; if (k.rol !== s.rol) anders = true; s.rol = k.rol; s.pos = C.ROLLEN[k.rol][1]; });
    if (tm.bod){ const s = tm.spelers.filter(x => x.id === tm.bod.id)[0]; if (s) tm.bod.naam = s.naam; }
    if (anders) tm.basis = C.besteElf(tm.spelers, tm.formatie, Date.now());
    return true;
  }
  /* (2.2) een nieuwe speler klaarzetten voor zijn presentatie; voor de update gebeurt er niets */
  welkom3d(sp, s, prijs, van){ if (C.updateAan("2.2")) presenteer(this.tm, sp, s, prijs, van, Date.now()); }
  /* een prestatie toekennen (een keer) met een bericht in het nieuws */
  prestatie(id){
    const tm = this.tm; tm.prestaties = tm.prestaties || {};
    if (tm.prestaties[id]) return false;
    const p = PRESTATIES.filter(x => x[0] === id)[0];
    if (!p) return false;
    tm.prestaties[id] = Date.now();
    tm.nieuws.unshift({ t: Date.now(), s: "prestatie", id, naam: p[1] }); tm.nieuws = tm.nieuws.slice(0, 12);
    return true;
  }
  /* meldingen van de liga verwerken: veilingen, speler van de week en voorspellingen */
  /* de liga geeft een melding (munten terug, een gewonnen speler) opnieuw tot de club laat weten dat hij bewaard is (gehad). meldG: wat al
     verwerkt is, in dezelfde opslag als de munten en de spelers zelf. mi ontbreekt als de liga nog een oudere versie draait */
  meldNieuw(x){ const tm = this.tm; if (!x.mi) return true; if ((tm.meldG || []).indexOf(x.mi) >= 0) return false; tm.meldG = (tm.meldG || []).concat(x.mi).slice(-80); return true; }
  async meldingen(lijst){
    let iets = false;
    /* een melding die een fout geeft, telt als verwerkt: anders komt hij elk bezoek terug en houdt hij de rest tegen */
    for (const x of (lijst || [])) if (this.meldNieuw(x)){ iets = true; try { await this.meldEen([x]); } catch (e){ console.warn("clubbaas: melding overgeslagen", x && x.s, e && e.message); } }
    if (this.tm.nieuws) this.tm.nieuws = this.tm.nieuws.slice(0, 12);   /* ook zonder melding: het nieuws blijft kort */
    return iets;
  }
  async meldEen(lijst){
    const tm = this.tm; let iets = false;
    tm.biedt = tm.biedt || {};
    for (const x of (lijst || [])){
      iets = true;
      if (x.s === "overboden"){ tm.munten += x.bedrag || 0; delete tm.biedt[x.veiling]; tm.nieuws.unshift(Object.assign({ t: Date.now(), s: "overboden", naam: x.naam, door: x.door, bedrag: x.bedrag }, x.pupil ? { pupil: 1 } : x.topper ? { topper: 1 } : {})); }
      else if (x.s === "gewonnen"){
        delete tm.biedt[x.veiling];
        if (tm.spelers.length >= R.selectieMax(tm.complex)){
          tm.munten += x.bedrag || 0;
          try { await this.naarLiga("verkocht", { id: tm.id, div: tm.div || 1, markt: false, club: tm.naam, speler: x.speler }); } catch (e){}
          tm.nieuws.unshift({ t: Date.now(), s: "veilvol", naam: x.speler.naam, bedrag: x.bedrag });
        } else {
          planAf(tm, x.speler); this.welkom3d(x.speler, x.pupil ? "pupil" : x.topper ? "topper" : "veiling", x.bedrag);
          /* (v719) de Pupil van de week is een talent: plafond en groei gaan mee */
          tm.spelers.push(Object.assign({ id: x.speler.id, naam: x.speler.naam, rol: x.speler.rol, pos: x.speler.pos, kw: x.speler.kw, fit: 100, fitT: Date.now(), betaald: x.bedrag || 0, car: carNaar(x.speler.car, tm) }, x.speler.jeugd && x.speler.pot > x.speler.kw ? { jeugd: true, pot: x.speler.pot, groei: 0 } : {}));
          tm.nieuws.unshift(Object.assign({ t: Date.now(), s: "veiling", naam: x.speler.naam, prijs: x.bedrag }, x.pupil ? { pupil: 1 } : x.topper ? { topper: 1 } : {}));
          if (!tm.duurste || x.bedrag > tm.duurste.prijs) tm.duurste = { naam: x.speler.naam, prijs: x.bedrag, t: Date.now(), seizoen: tm.seizoen };
        }
      }
      else if (x.s === "svw"){ this.prestatie("svw"); }
      else if (x.s === "vsTerug"){ tm.vsGeld = tm.vsGeld || {}; const b = tm.vsGeld[x.vs] != null ? tm.vsGeld[x.vs] : (x.bedrag || 0); delete tm.vsGeld[x.vs]; tm.munten += b; tm.nieuws.unshift({ t: Date.now(), s: "vsterug", naam: x.naam, club: x.club, reden: x.reden, bedrag: b, zin: x.zin || undefined }); }
      else if (x.s === "vsJa"){
        /* je bod is aangenomen: de speler komt erbij (gehuurd: tot x.tot) */
        tm.vsGeld = tm.vsGeld || {}; delete tm.vsGeld[x.vs]; this.gtel(x.soort === "huur" ? "huur" : "deal");
        const sp = x.speler || {}, nieuw = { id: (x.soort === "huur" ? "h" : "k") + willekeur(7), naam: sp.naam, rol: sp.rol, pos: sp.pos, kw: sp.kw, fit: sp.fit == null ? 100 : sp.fit, fitT: sp.fitT || Date.now() };
        /* een talent blijft een talent bij zijn nieuwe club (gekocht of gehuurd): hij groeit daar verder */
        if (sp.pot) nieuw.pot = sp.pot;
        if (sp.jeugd || sp.pot){ nieuw.jeugd = true; nieuw.groei = sp.groei || 0; }
        if (x.soort === "huur") nieuw.huur = { club: x.club, tot: x.tot, sinds: Date.now() }; else nieuw.betaald = x.bedrag || 0;
        nieuw.car = carNaar(sp.car, tm, null, x.soort === "huur");
        tm.spelers.push(nieuw); if (x.soort !== "huur"){ planAf(tm, sp); this.welkom3d(nieuw, "klas", x.bedrag, x.club); }
        tm.nieuws.unshift({ t: Date.now(), s: x.soort === "huur" ? "gehuurd" : "overgenomen", naam: sp.naam, club: x.club, bedrag: x.bedrag, tot: x.tot });
      }
      else if (x.s === "vsAkkoord"){
        /* de bieder zegt ja op jouw tegenbod: de verkoop gebeurt nu */
        const sp = tm.spelers.filter(y => y.id === x.spelerId)[0], kan = sp && !sp.huur && tm.spelers.length > R.selectieMin && !laatsteKeeper(tm, sp) && !teWeinigEigen(tm, sp);
        let r = null;
        try { r = await this.zeker("vs-uitvoer", { bn: "vs" + x.vs, id: tm.id, vs: x.vs, speler: kan ? sp : null }); } catch (e){ r = null; }
        if (kan && r && r.ok){
          tm.spelers = tm.spelers.filter(y => y !== sp); tm.munten += x.bedrag; if (x.soort === "huur") leenNummer(tm, sp, r.tot, Date.now()); zorgElf(tm);
          tm.nieuws.unshift({ t: Date.now(), s: x.soort === "huur" ? "verhuurd" : "vsverkocht", naam: sp.naam, club: x.club, bedrag: x.bedrag, tot: r.tot });
        }
      }
      else if (x.s === "huurKw"){ tm.spelers.forEach(y => { if (y.naam === x.naam && !y.huur && x.kw > y.kw && (!y.pot || x.kw <= y.pot)){ y.kw = x.kw; y.groei = x.groei || 0; } }); }
      else if (x.s === "huurCar"){ tm.spelers.forEach(y => { if (y.naam === x.naam && !y.huur && x.car) y.car = carErbij(y.car, x.car, x.basis, tm, x.t); }); }
      else if (x.s === "verdeeld"){ tm.munten += x.munten || 0; tm.nieuws.unshift({ t: Date.now(), s: "verdeeld", div: x.div, munten: x.munten }); }
      else if (x.s === "huurEind"){ tm.spelers.forEach(y => { if (y.huur && y.naam === x.naam) y.huur.tot = 0; }); }
      else if (x.s === "huurTerug"){
        const sp = x.speler || {};
        if (!tm.spelers.some(y => y.id === sp.id)) tm.spelers.push({ id: sp.id, naam: sp.naam, rol: sp.rol, pos: sp.pos, kw: sp.kw, fit: 100, fitT: Date.now(), car: carNaar(sp.car, tm), ...(sp.betaald !== undefined ? { betaald: sp.betaald } : {}), ...(sp.pot ? { pot: sp.pot } : {}), ...(sp.jeugd ? { jeugd: sp.jeugd } : {}), ...(sp.groei ? { groei: sp.groei } : {}) });
        tm.nieuws.unshift({ t: Date.now(), s: "huurterug", naam: sp.naam, club: x.club, eerder: !!x.eerder });
      }
      if (x.s === "gewonnen") this.prestatie("veiling");
      if (x.s === "voorspeld" && x.van >= 3 && x.goed === x.van) this.prestatie("voorspeller");
      if (x.s === "svw"){ tm.svw = (tm.svw || []).concat([{ naam: x.naam, week: x.week, t: Date.now(), g: x.g, a: x.a }]).slice(-30); tm.nieuws.unshift({ t: Date.now(), s: "svw", naam: x.naam, g: x.g, a: x.a }); }
      else if (x.s === "kerstvoorspeld"){ tm.munten += x.munten || 0; tm.nieuws.unshift({ t: Date.now(), s: "kerstvoorspeld", goed: x.goed, van: x.van, munten: x.munten, ...(x.lente ? { lente: 1 } : {}) }); }
      else if (x.s === "voorspeld"){ tm.munten += x.munten || 0; tm.nieuws.unshift({ t: Date.now(), s: "voorspeld", goed: x.goed, van: x.van, munten: x.munten, ronde: x.ronde }); }
    }
    tm.nieuws = tm.nieuws.slice(0, 12);
    return iets;
  }
  /* een gespeelde oefenwedstrijd (van de liga) in de club en het nieuws zetten, een keer */
  oefenGespeeld(x){
    const tm = this.tm;
    if (!x || (tm.oefen && (tm.oefen.sleutel === x.sleutel || (tm.oefen.vorige && tm.oefen.vorige.sleutel === x.sleutel)))) return false;
    /* (v609) de eerdere oefenwedstrijd van dezelfde dag blijft erbij, zodat je ze allebei kunt terugkijken */
    { const oud = tm.oefen; x = Object.assign({}, x);
      if (!x.vorige && oud && oud.d === x.d && oud.sleutel){ const v = Object.assign({}, oud); delete v.vorige; x.vorige = v; }
      if (!x.vorige) delete x.vorige;
      /* de eerste is gespeeld terwijl deze club niet keek: die komt dan ook nog in het nieuws */
      const v = x.vorige;
      if (v && !(oud && oud.sleutel === v.sleutel) && !tm.nieuws.some(n => n.s === "oefen" && n.sl === v.sleutel)) tm.nieuws.unshift({ t: v.t, s: "oefen", sl: v.sleutel, tegen: v.tegen, voor: v.voor, tegenGoals: v.tegenGoals, u: v.u, pens: v.pens || null, verl: !!v.verl }); }
    tm.oefen = x;
    tm.nieuws.unshift({ t: x.t, s: "oefen", sl: x.sleutel, tegen: x.tegen, voor: x.voor, tegenGoals: x.tegenGoals, u: x.u, pens: x.pens || null, verl: !!x.verl }); tm.nieuws = tm.nieuws.slice(0, 12);
    return true;
  }
  /* de vraag zoals de pagina hem krijgt: bij een open vraag zonder de antwoorden */
  /* de gekozen talenten (of, zonder keuze, de twee beste van dit moment) bij de selectie, zolang er plek is */
  jeugdKies(ids){
    const tm = this.tm, j = tm.jeugddag, plek = Math.max(0, R.selectieMax(tm.complex) - tm.spelers.length);
    const l = (ids.length ? j.kand.filter(k => ids.indexOf(k.id) >= 0) : j.kand.slice().sort((a, b) => b.kw - a.kw).slice(0, 2)).slice(0, plek);
    l.forEach(k => tm.spelers.push(Object.assign({}, k, { fitT: Date.now(), dag: j.sz, k0: k.kw, car: carNieuw(tm) })));
    delete tm.jeugddag;
    if (l.length){ tm.nieuws.unshift({ t: Date.now(), s: "jeugd", namen: l.map(k => k.naam) }); tm.nieuws = tm.nieuws.slice(0, 12); }
    return l.map(k => k.naam);
  }
  /* (2.3) de eerste goal van een gevolgd talent (bij een keeper: de eerste keer de nul): een regel in de krant van de divisie. De liga onthoudt wie er al in stond */
  async talentGoal(l){
    const tm = this.tm;
    for (const x of l) try { await this.naarLiga("talentgoal", { id: tm.id, sp: x.id, div: tm.div || 1, club: tm.naam, naam: x.naam, tegen: x.tg, t: x.t, nul: x.nul }); } catch (e){ console.warn("clubbaas: eerste goal niet gemeld", e && e.message); }
  }
  /* (2.0) Een vraag die fout ging, komt terug tot hij drie keer goed is: dezelfde dag, twee dagen later en een week later.
     tm.mis: de vragen per vak (zoals altijd); tm.misS: per vraag de stap en vanaf welke dag hij weer mag (geen regel: nu).
     Geeft terug over hoeveel dagen hij weer komt, 0 als hij er nu echt inzit, of null als er niets verandert. */
  misZet(v, goed, vandaag){
    const tm = this.tm, mk = v.mk || v.vak; tm.mis = tm.mis || {}; tm.misS = tm.misS || {};
    const oud = tm.mis[mk] || [], was = oud.indexOf(v.km) >= 0, st = tm.misS[v.km]; let uit = null;
    if (!goed){ tm.mis[mk] = oud.filter(x => x !== v.km).concat(v.km).slice(-R.misMax); delete tm.misS[v.km]; }
    else if (was && !(st && st[1] > vandaag)){
      const n = (st ? st[0] : 0) + 1;
      if (n > R.herDagen.length){ tm.mis[mk] = oud.filter(x => x !== v.km); delete tm.misS[v.km]; tm.knie = (tm.knie || 0) + 1; uit = 0; }
      else { uit = R.herDagen[n - 1]; tm.misS[v.km] = [n, C.dagVan(Date.parse(vandaag + "T12:00:00Z") + uit * 864e5)]; }
    }
    const alle = new Set([].concat(...Object.values(tm.mis))); Object.keys(tm.misS).forEach(k => { if (!alle.has(k)) delete tm.misS[k]; });
    return uit;
  }
  vraagUit(v){
    const uit = { token: v.token, v: v.vt || v.v, vak: v.vak, n: v.n, deel: v.deel || "" };
    if (v.open){ uit.open = true; if (v.hulp) uit.hulp = v.hulp; if (v.bron) uit.bron = v.bron; } else uit.o = v.o;
    if (v.svg) uit.svg = v.svg;
    if (v.topo) uit.topo = v.topo;
    if (v.her) uit.her = true;
    if (v.uitZwak) uit.uitZwak = v.uitZwak;
    if (v.vorm) uit.vorm = v.vorm;
    return uit;
  }
  publiek(){
    const tm = this.tm, nu = Date.now();
    zorgElf(tm);
    const goed = (tm.hist.match(/1/g) || []).length, na22 = C.updateAan("2.2");
    return { naam: tm.naam, k1: tm.k1, k2: tm.k2, patroon: tm.patroon, logo: tm.logo, embleem: tm.embleem || undefined, jaar: new Date(tm.gemaakt || nu).getFullYear(), tenues: C.tenues(tm), bezit: tm.bezit || [], ...uiterlijk(tm), munten: tm.munten, complex: tm.complex, medisch: tm.medisch || 1, academie: tm.academie || 1, goaltune: tm.goaltune || "", stadion: tm.stadion, tr: tm.tr,
      push: { sleutel: pushOpenbaar(this.env), soort: tm.pushSoort || { wed: true, vragen: true, bod: true } },
      spelers: tm.spelers.map(s => ({ id: s.id, naam: s.naam, pos: s.pos, rol: C.rolVan(s), kw: s.kw, fit: C.fitNu(s, nu), waarde: basisWaarde(s), geel: s.geel || 0, geschorst: s.geschorst || 0, blessure: (s.blessure || 0) > nu ? s.blessure : undefined, academie: (s.academie || 0) > nu ? s.academie : undefined, legende: !!s.legende, jeugd: !!s.jeugd, pot: s.jeugd ? s.pot : undefined, groei: s.jeugd ? s.groei || 0 : undefined, huur: s.huur ? Object.assign({}, s.huur, { sinds: huurSinds(tm, s) }) : undefined, car: s.car ? carUit(tm, s.car) : undefined, nr: na22 && tm.nrs ? tm.nrs[s.id] : undefined })),
      oefen: tm.oefen && tm.oefen.d === C.dagVan(nu) ? tm.oefen : null,
      formatie: tm.formatie, basis: tm.basis, tactiek: tm.tactiek, tactiekUit: tm.tactiekUit || null, specialisten: tm.specialisten || {}, focus: tm.focus && tm.focus.w === weekVan(C.dagVan(nu)) ? tm.focus.f : "", geheim: !!tm.geheim, nietWissel: tm.nietWissel || [], eersteWissel: tm.eersteWissel || [], wedplan: tm.wedplan || null, scout: tm.scout || 1,
      rivaal: tm.rivaal ? { naam: tm.rivaal.naam, w: tm.rivaal.w || 0, g: tm.rivaal.g || 0, v: tm.rivaal.v || 0, lijst: tm.rivaal.lijst || [], beker: tm.rivaal.beker || "", kan: (tm.rivaal.sinds || 0) + R.rivaalWachten * 864e5 } : null, achter: tm.divGem ? Object.assign({ gem: tm.divGem, verschil: achterstand(tm), korting: achter(tm) ? R.marktKorting : 0 }, hulpNieuw(tm) ? { heel: tm.divKr } : {}) : null, svw: tm.svw || [], gesprek: { open: gesprekOpen(tm, nu), lijst: tm.gesprekken || [], feiten: gesprekFeiten(tm), sinds: (tm.gt && tm.gt.t0) || GT_START }, prestaties: tm.prestaties || {}, geschiedenis: tm.geschiedenis || [], dit: tm.dit && tm.dit.seizoen === tm.seizoen ? tm.dit : null, goedTotaal: tm.goedTotaal || 0, biedt: tm.biedt || {}, scoutRapport: tm.scoutRapport && tm.scoutRapport.sleutel > nu ? tm.scoutRapport : null, vormlijst: tm.vormlijst || [], opstSets: tm.opstSets || [], doel: doelVoorPagina(tm), boeken: C.updateAan("2.4") ? C.boekJaren(tm.geschiedenis).map(x => x.jaar) : undefined, szRonde: tm.szRonde && tm.szRonde.seizoen === tm.seizoen ? tm.szRonde.r : 0, jobs: tm.jobs, div: tm.div, seizoen: tm.seizoen, bod: tm.bod, zeges: tm.zeges, volg: tm.volg || [], ...(na22 ? { plan: planUit(tm), vsGeld: tm.vsGeld || {}, nieuwe: nieuweUit(tm, nu) } : {}), wachtTot: tm.wachtTot || 0, reeks: tm.reeks || { nul: 0, ong: 0 },
      fans: tm.fans || R.fansStart, fansVorig: tm.fansVorig || tm.fans || R.fansStart, talentV: tm.talentV || 0,
      elfjaar: tm.elfjaar && tm.elfjaar.length ? tm.elfjaar : undefined, volgt: C.updateAan("2.3") ? volgtUit(tm) : undefined, doek: C.doekAan() ? DOEK.vol(tm) : undefined, plaats: C.landkaartAan() ? plaatsUit(tm) : undefined, bus: C.landkaartAan() ? globalThis.CBBUS.vol(tm) : undefined, hulde: C.updateAan("2.3") ? huldeUit(tm, nu) : undefined, szv: Object.keys(tm.szv || {}).reduce((a, k) => { a[k] = tm.szv[k].a.filter(x => x && x.klaar).length; return a; }, {}),
      rec: tm.rec ? { groot: tm.rec.groot, meeste: tm.rec.meeste, reeks: tm.rec.reeks || 0, top: Object.keys(tm.rec.goals || {}).sort((a, b) => tm.rec.goals[b] - tm.rec.goals[a]).slice(0, 3).map(n => ({ naam: n, g: tm.rec.goals[n] })) } : null,
      pers: tm.pers || null, persWed: (() => { const w = (tm.nieuws || []).filter(n => n.s === "wedstrijd")[0]; return w ? { ronde: w.ronde, u: w.u, tegen: w.tegen, thuis: w.thuis, voor: w.voor, tegenGoals: w.tegenGoals } : null; })(),
      dag: tm.dag.d === C.dagVan(nu) ? tm.dag.m : 0, vakken: vakInfo(tm, C.dagVan(Date.now()), R), antwoorden: tm.hist.length, goed, bekers: tm.bekers || [], ster: C.sterOk(tm.ster), naamVast: !!tm.naamVast, naamKan: (tm.naamT || 0) + R.naamWachten * 86400000, nieuws: tm.nieuws.slice(0, 6), nu,
      weekdoel: (() => { const w = weekVan(C.dagVan(nu)), wd = tm.weekdoel && tm.weekdoel.w === w ? tm.weekdoel : null, vorig = tm.leer && tm.leer.w !== w ? tm.leer.vak : (tm.leer && tm.leer.vorig) || {}, meest = Object.keys(vorig).sort((a, b) => vorig[b][0] - vorig[a][0])[0];
        return wd ? { vak: wd.vak, n: wd.n, doel: wd.doel, klaar: !!wd.klaar, keus: wd.keus, munten: R.weekDoelMunten } : { vak: "", n: 0, doel: R.weekDoelN, klaar: false, keus: VRAAGVAKKEN.concat("topo").filter(v => !(meest && vorig[meest][0] > 0 && v === meest)), munten: R.weekDoelMunten }; })(),
      /* ook na de seizoenswissel, tot de jeugddag er echt is */
      jeugdBlik: tm.jeugdBlik && tm.seizoen <= tm.jeugdBlik.sz && (tm.jeugdSeizoen || 0) < tm.jeugdBlik.sz && C.hypeAan("jeugd") ? tm.jeugdBlik.r : undefined,
      /* na de seizoenswissel, zolang de jeugddag nog moet komen: hoeveel plek is er voor de twee talenten? */
      jeugdStraks: (() => { const op = C.updateT("2.3"), over = op - nu; return tm.seizoen && tm.jeugdSeizoen && tm.jeugdSeizoen !== tm.seizoen && over > 0 && over < 30 * 864e5 ? { op, plek: Math.max(0, R.selectieMax(tm.complex) - tm.spelers.length) } : undefined; })(),
      /* de jeugddag: het plafond alleen als schatting, smaller bij een betere scout. Het echte getal is nooit de onderkant: dat voelt als pech */
      jeugddag: tm.jeugddag ? { tot: tm.jeugddag.tot, plek: Math.max(0, R.selectieMax(tm.complex) - tm.spelers.length), kand: tm.jeugddag.kand.map(k => { const br = 9 - Math.min(5, tm.scout || 1), van = k.pot - 1 - C.hash(k.id + ":plafond") % br; return { id: k.id, naam: k.naam, rol: k.rol, pos: k.pos, kw: k.kw, van, tot: van + br }; }) } : null,
      mis: Object.keys(tm.mis || {}).reduce((a, k) => a + tm.mis[k].length, 0), knie: tm.knie || 0, wnOver: Math.max(0, R.weetNietMax - (tm.wnReeks || 0)),
      /* (v717) vooruitgang: deze week, vorige week (null als je toen niet speelde), je records */
      leerRec: (() => { const d = C.dagVan(nu), w = weekVan(d), pw = vorigeWeek(w), rc = leerRecVan(tm, d, 0);
        return { week: rc.week.n, vorig: rc.vorig.w === pw ? rc.vorig.n : null, weekBest: Math.max(rc.weekBest, rc.week.n), weekGrens: rc.weekBest >= R.recordMin ? rc.weekBest : 0,
          dag: rc.dag.n, dagBest: Math.max(rc.dagBest, rc.dag.n), reeks: tm.reeksGoed || 0, reeksBest: rc.reeks }; })(),
      /* (v717) welkom terug na een vakantie, en een keer je seizoensdoel bijstellen */
      welkom: (() => { const w = welkomOpen(tm, nu); if (!w) return null; const van = Date.parse(w.van + "T00:00:00Z") - 2 * 864e5;
        return { id: w.id, naam: w.naam, munten: R.welkomMunten, nieuws: (tm.nieuws || []).filter(n => n.t >= van && n.s !== "welkom" && !n.lente).slice(0, 6) }; })(),
      doelWinter: (() => { const w = welkomVan(tm, nu); return w && tm.doelWinter !== w.id ? { tot: w.eind } : null; })(),
      goedReeks: tm.goedReeks || 0, kampVandaag: tm.kampDag === C.dagVan(nu), zwakSet: tm.zwakSet || null, zwak: zwakNu(tm), kent: C.updateAan("2.2") ? kentVan(tm) : undefined, gelezen: (tm.gelezen || []).slice(-30), leesMis: tm.leesMis || [],
      cadeau: (() => { const d = cadeauDag(tm, nu), c = KERSTCADEAUS[d]; if (!c) return null; const dagen = Object.keys(KERSTCADEAUS).filter(x => !KERSTCADEAUS[x].nieuwjaar).sort(), k = (tm.kerstC || {})[d];
        return { dag: d, nr: dagen.indexOf(d) + 1, van: dagen.length, open: !!k, titel: k ? c.titel : undefined, tekst: k ? c.tekst : undefined, naam: k ? k.naam : undefined, vanKw: k ? k.van : undefined, naarKw: k ? k.naar : undefined, ...(c.nieuwjaar ? { nj: 1, nr: 1, van: 1, hand: c.hand, kop: c.kop, zin: c.zin, slot: c.slot, munten: k ? c.munten : undefined } : {}) }; })(),
      gemaakt: tm.gemaakt || 0, startBeloond: !!tm.startBeloond, oefenOoit: !!(tm.oefen || tm.oefenOoit), doelOoit: tm.doelOoit || (tm.weekdoel && tm.weekdoel.vak) ? true : undefined, duurste: tm.duurste || (tm.nieuws || []).filter(n => n.s === "veiling" && n.prijs).sort((a, b) => b.prijs - a.prijs).map(n => ({ naam: n.naam, prijs: n.prijs, t: n.t, seizoen: tm.seizoen }))[0] || null };
  }

  /* de klok van de bewaartermijn: hoogstens een keer per uur opnieuw zetten */
  async houdVast(){
    const nu = Date.now();
    if (nu - (this.vast || 0) < 3600000) return;
    this.vast = nu;
    await this.ctx.storage.setAlarm(nu + TERMIJN);
  }
  /* de club weg: eerst uit de liga, dan alles van dit object */
  /* de melding van de liga naar elk apparaat van de club. De club beslist zelf: staat deze soort aan, en
     (bij de vragen) is er vandaag nog niets beantwoord? Een abonnement dat niet meer bestaat, gaat weg. */
  async pushNu(o){
    const tm = this.tm, soort = tm.pushSoort || {};
    if (o.soort !== "wed" && o.soort !== "vragen" && o.soort !== "bod") return { n: 0 };
    if (soort[o.soort] === false) return { n: 0 };
    if (o.soort === "vragen" && tm.dag && tm.dag.d === C.dagVan(Date.now())) return { n: 0, gedaan: true };
    let subs = (await this.ctx.storage.get("push")) || [];
    if (!subs.length) return { geen: true };
    const st = await Promise.all(subs.map(x => pushStuur(this.env, x, { titel: String(o.titel || "Clubbaas").slice(0, 80), tekst: String(o.tekst || "").slice(0, 200), tag: "cb-" + o.soort }, o.ttl)));
    const weg = subs.filter((x, i) => st[i] === 404 || st[i] === 410).map(x => x.e);
    if (weg.length){ subs = subs.filter(x => weg.indexOf(x.e) < 0); await this.ctx.storage.put("push", subs); }
    return { n: st.filter(x => x >= 200 && x < 300).length, weg: weg.length, geen: !subs.length };
  }
  async weg(){
    const tm = await this.laadClub();
    if (tm && tm.div){ try { await this.naarLiga("uit", { id: tm.id }); } catch (e){ console.warn("clubbaas: liga niet bereikt bij wissen", e && e.message); } }
    await this.ctx.storage.deleteAll();
    this.tm = null; this.stand = null;
    return { ok: true };
  }

  /* ---------------- de liga ---------------- */
  async laadLiga(){
    if (!this.lg){
      this.lg = (await this.ctx.storage.get("liga")) || { divs: {}, seizoen: 1, ronde: 0, dagen: [], speeldagen: 3 };
      zetBekerTijden(this.lg.inst && this.lg.inst.beker);
      C.zetExtra(this.lg.extra);
      zetSchema(this.lg.inst && this.lg.inst.updates);
      this.embWeg = (await this.ctx.storage.get("embweg")) || []; voegEmbWeg(this.embWeg);
      /* (2.0) poules zonder letter (meer dan zestien poules) krijgen er alsnog een */
      if (this.lg.kerst && this.lg.kerst.groepen) this.lg.kerst.groepen.forEach((g, i) => { if (!g.naam) g.naam = pouleNaam(i); });
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(C.volgendeWedstrijd(Date.now()));
      /* sinds december 2026 drie speeldagen (di, do, za 12.00): de klok een keer verzetten; wie tegen wie blijft hetzelfde */
      if (this.lg.speeldagen !== 3){ this.lg.speeldagen = 3; await this.ctx.storage.setAlarm(C.volgendeWedstrijd(Date.now())); await this.bewaarLiga(); }
      /* sinds de Klassenbeker wekt het alarm ook op vrijdag */
      if (!this.lg.bekerKlok){ this.lg.bekerKlok = 1; await this.ctx.storage.setAlarm(Math.min(C.volgendeWedstrijd(Date.now()), C.volgendeBeker(Date.now()))); await this.bewaarLiga(); }
      /* een bekerronde op een andere tijd (C.BEKERANDERS: 4 december 9.55, 18 december 10.00): de klok een keer verzetten, nummer ophogen bij een nieuwe */
      if (this.lg.bekerAnders !== 3){ this.lg.bekerAnders = 3; await this.ctx.storage.setAlarm(this.volgendAlarm(Date.now())); await this.bewaarLiga(); }
      /* (v708) eenmalig: de speelronde van dinsdag 15 december 12.00 is niet gespeeld, en daarna kwam woensdag 16 december
         als extra speeldag in het schema. Die dag weer weg en de ronde nu alsnog spelen (netGeweest kijkt drie uur terug) */
      if (!this.lg.inhaal1215 && C.dagVan(Date.now()) === "2026-12-15" && this.lg.dagen.indexOf("2026-12-15") < 0){
        this.lg.inhaal1215 = 1;
        this.lg.extra = (this.lg.extra || []).filter(s => !(s >= "2026-12-15" && s < "2027-01-01")); C.zetExtra(this.lg.extra);
        await this.bewaarLiga(); await this.ctx.storage.setAlarm(Date.now() + 2000);
      }
      for (const g of DIVMARKT){
        const lg = this.lg; lg.divGedaan = lg.divGedaan || [];
        if (lg.divGedaan.indexOf(g.id) >= 0 || C.dagVan(Date.now()) > g.tot) continue;
        lg.divGedaan.push(g.id); lg.divOpen = lg.divOpen || {};
        lg.divOpen[g.div] = { seizoen: lg.seizoen, tot: lg.ronde + g.rondes };
        await this.bewaarLiga();
        if (lg.divs[g.div]) await this.nieuws(g.div, "transfer", "De transfermarkt van de " + C.divNaam(g.div) + " is open, voor de volgende " + g.rondes + " speelrondes. Er staan nieuwe spelers op.");
      }
      if (this.lg.kerstKlok !== 1){ this.lg.kerstKlok = 1; await this.ctx.storage.setAlarm(this.volgendAlarm(Date.now())); await this.bewaarLiga(); }
      /* (v807) een kleine divisie krijgt extra rondes: een keer nu al, zodat de clubs het voor de volgende speeldag zien. Niet tijdens een speelmoment */
      if (!this.lg.vul1 && this.lg.ronde > 0 && !(this.lg.playoff && !this.lg.playoff.klaar) && !this.openMomenten(Date.now()).length) try { this.lg.vul1 = 1; await this.werkRondes(); this.vies = false; await this.bewaarLiga(); } catch (e){ console.warn("clubbaas: extra rondes mislukt", e && e.message); }
      /* (v796) zijn de poules al klaar en staat de knock-out er nog niet: nu alsnog indelen */
      try { if (await this.kerstKoZet(this.lg.kerst)) await this.bewaarLiga(); } catch (e){ console.warn("clubbaas: knock-out indelen mislukt", e && e.message); }
    }
    zetSeizoen(this.lg.seizoen || 1);
    return this.lg;
  }
  async bewaarLiga(){ await this.ctx.storage.put("liga", this.lg); }
  /* wie welke echte speler heeft: { naam: club-id } (of "markt:<divisie>" voor wie op de markt staat).
     Een speler bestaat maar een keer; computerclubs kiezen uit wat vrij is. */
  async laadEig(){ if (!this.eig) this.eig = (await this.ctx.storage.get("eig")) || {}; return this.eig; }
  async bewaarEig(){ this.eigV = (this.eigV || 0) + 1; await this.ctx.storage.put("eig", this.eig); }
  geefNaam(rol, kw, wie, zaad){ const k = C.kiesNaam(rol, kw, this.eig, zaad); if (!this.eig[k.naam]) this.eig[k.naam] = wie; return k; }
  /* Welke club heeft welke speler, uit de momentopnamen van alle clubs: { naam: [club, ...] }. Een verhuurde speler staat alleen bij de club
     die hem huurt. Alleen lezen; de telling blijft een minuut in het geheugen, zodat er nooit vaker dan dat door alle clubs gelopen wordt */
  async namenBij(){
    const nu = Date.now(); if (this.nbij && nu - this.nbij.t < 60000 && nu >= this.nbij.t) return this.nbij.per;
    const per = new Map(), ids = [].concat(...Object.values(this.lg.divs).map(d => d.clubs || [])), telt = this.snapTelt();
    for (let i = 0; i < ids.length; i += 25){
      const deel = ids.slice(i, i + 25), m = await this.ctx.storage.get(deel.map(id => "snap:" + id));
      deel.forEach(id => { const s = m.get("snap:" + id); if (!s) return;
        new Set((s.selectie || (s.elf || []).concat(s.bank || [])).filter(x => x && x.naam && telt(x, id)).map(x => x.naam)).forEach(n => { const l = per.get(n); if (l) l.push(id); else per.set(n, [id]); }); });
    }
    this.nbij = { t: nu, per };
    return per;
  }
  /* een gehuurde speler in een momentopname telt alleen als die huur nu echt loopt: na eerder terugsturen kan de momentopname oud zijn */
  snapTelt(){ const nu = Date.now(), h = new Set((this.lg.huur || []).filter(x => x.speler).map(x => x.naar + "|" + x.speler.naam)); return (x, id) => !x.ht || (x.ht > nu && h.has(id + "|" + x.naam)); }
  /* heeft deze club zelf een speler met deze naam: in de selectie (niet gehuurd), verhuurd, of gekregen maar nog niet opgehaald? */
  async clubHeeft(club, naam){
    if ((this.lg.huur || []).some(h => h.van === club && h.speler && h.speler.naam === naam)) return true;
    const s = await this.snapLees(club);
    if (s && (s.selectie || (s.elf || []).concat(s.bank || [])).some(x => x && x.naam === naam && !x.huur && !x.ht)) return true;
    return (await this.meldOpen(club)).some(x => x.speler && x.speler.naam === naam && x.soort !== "huur");
  }
  /* de naam gaat naar club id (gekocht of gewonnen). Hebben twee clubs een speler die zo heet en staat de naam op de ander, dan blijft dat zo */
  async naamNaar(naam, id, van){
    const nu = this.eig[naam];
    if (nu && nu !== id && nu !== van && !/^(markt|veil|topper):|^pupil$/.test(nu) && await this.clubHeeft(nu, naam)) return;
    this.eig[naam] = id;
  }
  /* de naam komt vrij, als hij van van is. Heeft een andere club nog zo'n speler, dan gaat hij op die club: anders deelt de liga hem nog eens uit */
  async naamVrij(naam, van){
    if (this.eig[naam] && this.eig[naam] !== van) return;
    const h = (this.lg.huur || []).filter(x => x.speler && x.speler.naam === naam && x.van !== van)[0]; let wie = h ? h.van : "";
    if (!wie) for (const c of (await this.namenBij()).get(naam) || []) if (c !== van && await this.clubHeeft(c, naam)){ wie = c; break; }
    if (wie) this.eig[naam] = wie; else delete this.eig[naam];
  }
  /* hoort deze naam (ook) bij een andere club dan id? Volgens de namenlijst, of omdat een andere club nu zo'n speler heeft.
     Huurt id hem, dan is de club die hem verhuurt geen ander. ook: clubs om sowieso na te kijken */
  async naamElders(naam, id, ook){
    await this.laadEig();
    const huur = (this.lg.huur || []).filter(h => h.speler && h.speler.naam === naam), van = huur.filter(h => h.naar === id).map(h => h.van), eig = this.eig[naam];
    if (eig && eig !== id && van.indexOf(eig) < 0) return true;
    /* wie hem van id huurt, heeft dezelfde speler */
    const zelf = van.concat(huur.filter(h => h.van === id).map(h => h.naar), id);
    /* de telling kan een minuut oud zijn: kijk bij de club zelf of hij die speler nog heeft (net verkocht telt niet) */
    for (const c of new Set((ook || []).concat((await this.namenBij()).get(naam) || []))){
      if (zelf.indexOf(c) >= 0) continue;
      const s = await this.snapLees(c), telt = this.snapTelt();
      if (s && (s.selectie || (s.elf || []).concat(s.bank || [])).some(x => x && x.naam === naam && telt(x, c))) return true;
    }
    return false;
  }
  /* beheer: per linie hoeveel namen er zijn en nog vrij zijn, en hoeveel spelersnamen bij twee of meer clubs horen. Er wordt niets veranderd */
  async namenTelling(){
    await this.laadEig();
    const per = await this.namenBij(), lijn = {}, linieVan = {}, bezet = n => !!this.eig[n] || per.has(n);
    Object.keys(C.NAMEN).forEach(r => {
      const l = C.ROLLEN[r][1], t = lijn[l] = lijn[l] || { linie: l, gewoon: 0, gewoonVrij: 0, extra: 0, extraVrij: 0, dubbel: 0 };
      ["ster", "rest", "extra"].forEach(k => (C.NAMEN[r][k] || []).forEach(n => { const q = k === "extra" ? "extra" : "gewoon"; linieVan[n] = l; t[q]++; if (!bezet(n)) t[q + "Vrij"]++; }));
    });
    let jeugd = 0, over = 0;
    per.forEach((ids, n) => { if (ids.length < 2) return; if (linieVan[n]) lijn[linieVan[n]].dubbel++; else if (C.isLegende(n) || C.isDocent(n)) over++; else jeugd++; });
    return { clubs: new Set([].concat(...per.values())).size, linies: ["KEE", "VER", "MID", "AAN"].map(l => lijn[l]), jeugd, over, t: this.nbij.t };
  }
  async laatLos(wie){ for (const n of Object.keys(this.eig)) if (this.eig[n] === wie) await this.naamVrij(n, wie); }
  /* is de transfermarkt open? Aan het begin van het seizoen tot en met speelronde transferTot,
     en halverwege R.middenRondes speelrondes lang (lg.midden: na die ronde open tot er nog R.middenRondes zijn gespeeld) */
  marktOpen(div){ const h = this.hand(div); return h ? !!h.open : this.gewoonOpen(div) || !!C.extraVenster(Date.now()); }
  /* de beheerder zette de markt van deze divisie met de hand open (tot een moment) of dicht (tot een moment, of tot hij het weghaalt):
     lg.inst.markt[div] = { open, tot }. Dat gaat voor alle andere regels; na tot gelden die weer. */
  hand(div){ const i = this.lg && this.lg.inst, h = i && i.markt && i.markt[div]; return h && (!h.tot || Date.now() < h.tot) ? h : null; }
  instUit(){
    const i = (this.lg && this.lg.inst) || {}, markt = {};
    Object.keys(i.markt || {}).forEach(k => { const h = this.hand(+k); if (h) markt[k] = { open: !!h.open, tot: h.tot || 0 }; });
    const vast = {}, vandaag = C.dagVan(Date.now());
    Object.keys(BEKER_BASIS).forEach(d => { if (d >= vandaag) vast[d] = BEKER_BASIS[d]; });
    return { markt, beker: Object.assign({}, i.beker || {}), updates: i.updates || {}, vast, bekerVolgende: C.volgendeBeker(Date.now()), lente: lenteBeheer(this.lg || {}) };
  }
  /* het gewone venster, zonder de extra transferperiodes (C.MARKTEXTRA) */
  gewoonOpen(div){ const lg = this.lg; return lg.ronde < R.transferTot || this.inMidden() || this.inDiv(div); }
  /* een eigen venster voor een divisie (DIVMARKT) */
  inDiv(div){ const lg = this.lg, o = div && lg.divOpen && lg.divOpen[div]; const dd = divDicht(div); return !!o && o.seizoen === lg.seizoen && (dd ? Date.now() < dd : lg.ronde < o.tot); }
  /* tot welke ronde het gewone venster loopt (de ronde waarna hij dichtgaat) */
  openTot(div){
    const lg = this.lg; let tot = lg.ronde < R.transferTot ? R.transferTot : 0;
    if (this.inMidden()) tot = Math.max(tot, lg.midden + (R.middenRondes || 1));
    if (this.inDiv(div)) tot = Math.max(tot, lg.divOpen[div].tot);
    return tot;
  }
  inMidden(){ const lg = this.lg; return !!lg.midden && lg.middenWeg !== lg.midden && lg.ronde >= lg.midden && lg.ronde < lg.midden + (R.middenRondes || 1); }
  venster(div){
    const lg = this.lg, nu = Date.now(), h = this.hand(div), open = this.marktOpen(div), eigen = this.inDiv(div), midden = !h && this.inMidden() && !eigen, extra = !h && !this.gewoonOpen(div) && !!C.extraVenster(nu), op = this.marktOpent(nu, div);
    return { open, handDicht: !!h && !h.open, seizoen: lg.seizoen, midden, extra, tot: this.openTot(div) || R.transferTot, weer: open ? "" : lg.midden || C.middenWeg(this.halverweg(nu)) ? "seizoen" : "midden", dicht: this.marktDicht(nu, div), totDag: this.divTotDag(div), opent: op, opentExtra: !!op && op === C.volgendExtra(nu), extraTot: op && op === C.volgendExtra(nu) ? (C.extraVenster(op) || [0, 0])[1] : 0, inhaal: (C.extraLijst().filter(e => e.inhaal && e.van === op)[0] || {}).inhaal || 0, koopVanaf: open ? C.koopVanaf(nu) : null };
  }
  /* het moment waarop een dichte markt weer opengaat: de speelronde waarna lg.ronde halverwege is (lg.midden),
     of de laatste speelronde van het seizoen (dan begint het nieuwe seizoen met ronde 0). 0 als hij open is. */
  marktOpent(nu, div){
    if (this.marktOpen(div)) return 0;
    /* met de hand dicht tot een moment: daarna gelden de gewone regels weer (0 = dan is hij misschien nog dicht) */
    { const h = this.hand(div); if (h) return h.tot && (this.gewoonOpen(div) || C.extraVenster(h.tot)) ? h.tot : 0; }
    const ex = C.volgendExtra(nu), gw = this.gewoonOpent(nu);
    return ex && ex < gw ? ex : gw;
  }
  /* het moment van de speelronde halverwege het seizoen (of de laatste, als het midden al geweest is) */
  halverweg(nu){
    const lg = this.lg, n = this.rondes(), doel = lg.midden ? n : Math.max(R.transferTot + 1, Math.floor(n / 2));
    let x = C.volgendeWedstrijd(nu);
    for (let i = lg.ronde + 1; i < doel; i++) x = C.volgendeWedstrijd(x + 60000);
    return x;
  }
  gewoonOpent(nu){
    const lg = this.lg; let x = this.halverweg(nu);
    /* (v780) valt het venster halverwege in een periode waarin een extra transferperiode het vervangt, dan pas na het seizoen */
    if (!lg.midden && C.middenWeg(x)){ const n = this.rondes(); for (let i = Math.max(R.transferTot + 1, Math.floor(n / 2)); i < n; i++) x = C.volgendeWedstrijd(x + 60000); }
    return x;
  }
  /* het moment waarop de markt dichtgaat: de speelronde waarna lg.ronde de grens haalt (0 als hij al dicht is) */
  divTotDag(div){ const lg = this.lg, h = this.hand(div); if (h) return h.open ? h.tot : 0; return this.inDiv(div) && !(lg.ronde < R.transferTot) && !this.inMidden() ? divDicht(div) : 0; }
  marktDicht(nu, div){
    if (!this.marktOpen(div)) return 0;
    { const h = this.hand(div); if (h) return h.tot; }
    if (!this.gewoonOpen(div)) return C.extraVenster(nu)[1];
    const lg = this.lg, tot = this.openTot(div);
    let x = C.volgendeWedstrijd(nu);
    /* alleen open door het eigen venster van de divisie, met een eindmoment: dan sluit hij op dat moment */
    const dd = this.divTotDag(div); if (dd) return dd;
    for (let i = lg.ronde + 1; i < tot; i++) x = C.volgendeWedstrijd(x + 60000);
    return x;
  }
  async gemKw(div){
    const d = this.lg.divs[div], kws = [];
    for (const id of (d ? d.clubs : [])){ const s = await this.snapLees(id); if (s) kws.push(s.kw); }
    return kws.length ? kws.reduce((a, x) => a + x, 0) / kws.length : 56;
  }
  /* hetzelfde voor de hele club: de beste elf en de training */
  async gemKracht(div){
    const d = this.lg.divs[div], l = [];
    for (const id of (d ? d.clubs : [])){ const s = await this.snapLees(id); if (s) l.push(krachtVan(s)); }
    return l.length ? l.reduce((a, x) => a + x, 0) / l.length : 0;
  }
  /* het startpakket voor een nieuwe club (R.startPakket): het gemiddelde van de laagste divisie met minstens drie clubs. Een keer per seizoen
     berekend, bij de eerste nieuwe club: anders zou elke nieuwe club het gemiddelde voor de volgende omlaag trekken */
  async startPakket(){
    const lg = this.lg, P = R.startPakket; if ((lg.seizoen || 1) < P.vanaf) return null;
    if (lg.startPak && lg.startPak.sz === lg.seizoen) return lg.startPak;
    for (const k of Object.keys(lg.divs).map(Number).sort((a, b) => b - a)){
      const l = []; for (const id of lg.divs[k].clubs){ const s = await this.snapLees(id); if (s && s.kw) l.push(s); }
      if (l.length < 3) continue;
      const g = f => l.reduce((a, s) => a + f(s), 0) / l.length;
      return lg.startPak = { sz: lg.seizoen, kw: Math.min(P.kwMax, Math.round(g(s => s.kw) - P.onder)), tr: Math.max(1, Math.min(P.trMax, Math.floor(g(s => s.trGem || trGemVan(s.tr) || 1)))) };
    }
    return null;
  }
  /* toppers, eenmalig per divisie (top:<div>): de eerste keer dat de markt open is, komt er van elke positie
     (keeper, linksachter, ... spits) een speler van R.marktTop of beter bij, als die er nog niet staat */
  async toppersEenmalig(div, m, dag){
    if (await this.ctx.storage.get("top:" + div)) return;
    if (!m.v3) this.vulToppers(div, m, dag);   /* m.v3: deze markt kreeg ze al in v528 */
    await this.ctx.storage.put("top:" + div, dag);
    await this.toppersWeg(div, m);
  }
  /* eenmalig (topweg:<div>): twee willekeurige spelers van R.marktTop of beter gaan weer van de markt */
  async toppersWeg(div, m){
    if (await this.ctx.storage.get("topweg:" + div)) return false;
    const r = C.rng(C.hash("topweg:" + div + ":" + this.lg.seizoen));
    for (let i = 0; i < 2; i++){
      const top = m.spelers.filter(s => s.kw >= R.marktTop);
      if (!top.length) break;
      const weg = top[Math.floor(r() * top.length)];
      m.spelers = m.spelers.filter(s => s !== weg);
      if (this.eig[weg.naam] === "markt:" + div) await this.naamVrij(weg.naam, "markt:" + div);
    }
    await this.ctx.storage.put("topweg:" + div, C.dagVan(Date.now()));
    return true;
  }
  vulToppers(div, m, dag){
    if (div > 1) return;   /* toppers van 75 of beter alleen in de hoogste divisie: daaronder volgt de markt het gemiddelde */
    const r = C.rng(C.hash("top:" + div + ":" + this.lg.seizoen + ":" + dag));
    for (const rol of C.ROLVOLG){
      if (m.spelers.some(s => s.rol === rol && s.kw >= R.marktTop)) continue;
      m.spelers.push(this.nieuweMarktSpeler(div, rol, 0, r, "top:" + div + ":" + dag + ":" + rol, dag, R.marktTop + Math.floor(r() * (86 - R.marktTop))));
    }
  }
  nieuweMarktSpeler(div, rol, gem, r, zaad, dag, vastKw){
    const kwMax = Math.min(KW_PLAFOND, (R.marktMaxKw || {})[dag || C.dagVan(Date.now())] || 99);   /* (v780) nooit zo goed als een docent of legende */
    /* een vaste kwaliteit per divisie (R.marktVast), anders van R.marktOnder onder tot R.marktBoven boven het gemiddelde van de divisie */
    const vast = (R.marktVast || {})[div];
    const kw = Math.min(kwMax, vastKw || (vast ? vast[0] + Math.floor(r() * (vast[1] - vast[0] + 1)) : klem(Math.round(gem - R.marktOnder + r() * (R.marktOnder + R.marktBoven)), 45, KW_PLAFOND))), k = this.geefNaam(rol, kw, "markt:" + div, zaad);
    const sp = { id: "m" + willekeur(7), naam: k.naam, rol: k.rol, pos: C.ROLLEN[k.rol][1], kw, prijs: C.waarde(kw), club: r() < 0.3 ? "" : C.BOTCLUBS[Math.floor(r() * C.BOTCLUBS.length)] };
    if (dag) sp.dag = dag;
    return sp;
  }
  /* online: groen als de club de laatste 3 minuten Clubbaas open had, oranje binnen een uur, rood langer */
  async zieGezien(id){
    if (!id) return;
    if (!this.gz) this.gz = (await this.ctx.storage.get("gz")) || {};
    const nu = Date.now(); this.gz[id] = nu;
    if (nu - (this.gzBewaard || 0) > 60000){ this.gzBewaard = nu; await this.ctx.storage.put("gz", this.gz); }
  }
  statusVan(id){
    const t = (this.gz || {})[id], nu = Date.now();
    if (this.lijnOnline(id)) return "online";
    if (!t) return "weg";
    /* zonder directe lijn: wie de afgelopen drie minuten nog iets vroeg, tenzij zijn lijn daarna dichtging of zijn tabblad wegklapte */
    const weg = (this.wegT || {})[id] || 0;
    return nu - t < 3 * 60000 && weg < t ? "online" : nu - t < 3600000 ? "recent" : "weg";
  }
  /* Online, direct (v676): een club is online zolang er een directe lijn openstaat van een tabblad dat in beeld is, en die
     lijn de laatste twee minuten nog iets van zich liet horen (de pagina stuurt elke 45 seconden een tikje). Gaat een club
     online of weg, dan horen de andere clubs van zijn divisie dat meteen: "o" + { n: clubnaam, s: status }. */
  lijnOnline(id){
    const nu = Date.now();
    let l = []; try { l = this.ctx.getWebSockets(id); } catch (e){ return false; }
    return l.some(ws => { try {
      const a = ws.deserializeAttachment() || {}; if (a.weg) return false;
      const tik = this.ctx.getWebSocketAutoResponseTimestamp(ws);
      return nu - Math.max(a.t || 0, tik ? tik.getTime() : 0) < 120000;
    } catch (e){ return false; } });
  }
  /* De uitslagen van een speeldag (res:<dag>, alle clubs samen) veranderen na het spelen niet meer. Ze bleven bij elk
     laden van een club opnieuw uit de opslag komen, een keer per gespeelde ronde: dat was het traagste stuk van het laden
     en het groeide met het seizoen. Nu onthoudt de liga ze in het geheugen. Wie ze leest, past ze niet aan. */
  async resVan(dag){
    const m = this.resMem = this.resMem || {};
    if (!(dag in m)) m[dag] = (await this.ctx.storage.get("res:" + dag)) || null;
    return m[dag];
  }
  /* (snel 4) hetzelfde voor een bekerdag (bres:<dag>), de slotdag (slot:<div>) en de momentopname van een club (snap:<id>). Alleen lezen, nooit
     aanpassen. De teller gaat bij elke schrijfactie omhoog: werd er geschreven terwijl het lezen nog bezig was, dan wordt de kopie niet bewaard.
     Schrijf een momentopname of bekerdag alleen met snapZet, snapWis en bresZet (test-clubbaas-geheugen.mjs let daarop) */
  async uitMem(mem, sleutel, versie){
    const lees = () => this.ctx.storage.get(sleutel);
    if (!GEHEUGEN.aan) return lees();
    if (mem.has(sleutel)){ const x = mem.get(sleutel); GEHEUGEN.raak++; if (GEHEUGEN.controle){ const v0 = versie(), e = await lees(); if (versie() === v0) zelfde(sleutel, x, e); } return x; }
    const v = versie(), x = vries(await lees()); if (versie() === v) mem.set(sleutel, x); return x;
  }
  bresVan(dag){ return this.uitMem(this.bresMem = this.bresMem || new Map(), "bres:" + dag, () => this.bresV || 0); }
  async bresZet(dag, res){ const op = "bres:" + dag, weg = () => { this.bresV = (this.bresV || 0) + 1; if (this.bresMem) this.bresMem.delete(op); }; weg(); if (res) await this.ctx.storage.put(op, res); else await this.ctx.storage.delete(op); weg(); }
  slotLees(k){ return this.uitMem(this.slotMem = this.slotMem || new Map(), "slot:" + k, () => this.slotMem); }
  snapLees(id){ return this.uitMem(this.snapMem = this.snapMem || new Map(), "snap:" + id, () => this.snapV || 0); }
  snapWeg(id){ this.snapV = (this.snapV || 0) + 1; if (this.snapMem) this.snapMem.delete("snap:" + id); }
  async snapZet(id, o){ this.snapWeg(id); await this.ctx.storage.put("snap:" + id, o); this.snapWeg(id); }
  async snapWis(id){ this.snapWeg(id); await this.ctx.storage.delete("snap:" + id); this.snapWeg(id); }
  /* de deelnemers van een divisie voor een scherm. Ze veranderen als een club, de verdeling van de spelersnamen, de divisie of het seizoen
     verandert, en als een huurperiode afloopt (tot) */
  async deelLees(div){
    if (!GEHEUGEN.aan) return this.deelnemers(div);
    const d = this.lg.divs[div], m = this.deelMem = this.deelMem || {}, nu = Date.now(), sl = () => [this.snapV || 0, this.eigV || 0, this.lg.seizoen, this.grootte(d), d.clubs.join()].join("|"), o = m[div];
    if (o && o.sl === sl() && nu < o.tot){ GEHEUGEN.raak++; if (GEHEUGEN.controle){ const e = await this.deelnemers(div); if (o.sl === sl()) zelfde("deelnemers " + div, [o.uit, o.uit.vrij], [e, e.vrij]); } return o.uit; }
    const s0 = sl(), uit = vries(await this.deelnemers(div)); let tot = nu + 36e5;
    uit.forEach(c => (c.elf || []).concat(c.bank || []).forEach(x => { if (x && x.ht > nu) tot = Math.min(tot, x.ht); }));
    if (s0 === sl()) m[div] = { sl: s0, tot, uit };
    return uit;
  }
  /* (2.2) de laatste competitiewedstrijd van dit seizoen tussen twee clubs, gezien vanuit A; alleen als hij nog terug te kijken is */
  async vorigeKeer(A, B){
    const lg = this.lg, dagen = lg.ronde ? lg.dagen.slice(-lg.ronde) : [], mem = this.wedIds = this.wedIds || {};
    for (let i = dagen.length - 1; i >= 0; i--){
      const x = samenGespeeld(await this.resVan(dagen[i]), A, B); if (!x) continue;
      const sl = "wed:" + dagen[i] + ":" + x.div + ":" + x.m;
      if (!(sl in mem)){ const w = await this.ctx.storage.get(sl); mem[sl] = w ? w.ids || [A.id, B.id] : null; }
      if (!mem[sl]) return null;
      if (mem[sl].indexOf(A.id) < 0 || mem[sl].indexOf(B.id) < 0) continue;
      return { dag: dagen[i], div: x.div, m: x.m, t: x.t, thuis: !!x.thuis, voor: x.voor, tegen: x.tegenGoals, u: x.u };
    }
    return null;
  }
  /* de laatste wedstrijd van een tegenstander op die speeldag, om terug te kijken. Op id en niet op naam: twee clubs kunnen dezelfde naam hebben.
     Een computerclub heeft geen uitslagen: daarvoor telt wie er in de bewaarde wedstrijd staat, of (oude wedstrijden) de naam als die maar een keer past.
     ov: het overzicht van je eigen divisie */
  async laatsteVan(dag, div, wie, ov){
    if (!dag || !wie) return null;
    if (!wie.bot){
      const r = ((await this.resVan(dag)) || {})[wie.id]; if (!r || r.vrij || r.beker || typeof r.m !== "number") return null;
      return { dag, div: r.div, m: r.m, t: r.thuis ? wie.naam : r.tegen, u: r.thuis ? r.tegen : wie.naam, s: r.thuis ? [r.voor, r.tegenGoals] : [r.tegenGoals, r.voor] };
    }
    const kan = ((ov && ov.wedstrijden) || []).filter(x => x.t === wie.naam || x.u === wie.naam), mem = this.wedIds = this.wedIds || {};
    for (const x of kan){
      const sl = "wed:" + dag + ":" + div + ":" + x.m;
      if (!mem[sl]){ const w = await this.ctx.storage.get(sl); if (w && w.ids) mem[sl] = w.ids; }
      if (mem[sl] ? mem[sl].indexOf(wie.id) >= 0 : kan.length === 1) return { dag, div, m: x.m, t: x.t, u: x.u, s: x.s };
    }
    return null;
  }
  divVan(id){ const d = this.lg.divs; for (const k of Object.keys(d)) if (d[k].clubs.indexOf(id) >= 0) return +k; return 0; }
  async statusSein(id){
    try {
      if (!id) return;
      await this.laadLiga();
      if (!this.gz) this.gz = (await this.ctx.storage.get("gz")) || {};
      const st = this.statusVan(id);
      this.stLaatst = this.stLaatst || {};
      if (this.stLaatst[id] === st) return;
      this.stLaatst[id] = st;
      const div = this.divVan(id); if (!div) return;
      const snap = await this.ctx.storage.get("snap:" + id); if (!snap || !snap.naam) return;
      const leden = this.lg.divs[div].clubs, tekst = "o" + JSON.stringify({ n: snap.naam, s: st });
      for (const ws of this.ctx.getWebSockets()){
        try { const a = ws.deserializeAttachment() || {}; if (a.id !== id && leden.indexOf(a.id) >= 0) ws.send(tekst); } catch (e){}
      }
    } catch (e){ console.warn("clubbaas: status niet gemeld", e && e.message); }
  }
  clubsIn(div){ const d = this.lg.divs[div]; return d ? d.clubs.length : 8; }
  /* ---------- veilingen: per divisie, veil:<div> = { dag, lijst: [{ id, naam, rol, pos, kw, start, bod, door, doorNaam, eind, klaar }] }.
     Een bod gaat meteen van je munten af; wie overboden wordt of verliest, krijgt het terug via vmeld:<club>. */
  eindVanDag(nu, div){
    const d = C.dagVan(nu), x = Date.parse(d + "T" + String(R.veilEindUur).padStart(2, "0") + ":00:00Z");
    let eind = x - C.verschil(x);
    if (eind - nu < 3 * 3600000) eind += 864e5;
    /* nooit na het sluiten van de transfermarkt: daarna kan niemand de speler meer kopen */
    const dicht = this.marktDicht(nu, div);
    if (dicht && eind > dicht) eind = dicht;
    return eind;
  }
  async laadVeil(div){
    const v = (await this.ctx.storage.get("veil:" + div)) || { dag: "", lijst: [] };
    /* v516: veilingen eindigen om 16.00 in plaats van 21.00; een lopende veiling van 21.00 schuift mee, zolang 16.00 nog niet voorbij is */
    (v.lijst || []).forEach(x => { if (!x.klaar && x.eind && new Date(x.eind + C.verschil(x.eind)).getUTCHours() === 21 && x.eind - 5 * 3600000 > Date.now()) x.eind -= 5 * 3600000; });
    /* een lopende veiling eindigt nooit na het sluiten van de transfermarkt */
    const dicht = this.marktDicht(Date.now(), div);
    let ingekort = false;
    if (dicht) (v.lijst || []).forEach(x => { if (!x.klaar && !x.verlengd && !x.inhaal && !x.vrij && x.eind > dicht){ x.eind = dicht; ingekort = true; } });
    /* bewaren: na de speelronde is de markt dicht en zou de oude eindtijd anders terugkomen */
    if (ingekort) await this.ctx.storage.put("veil:" + div, v);
    return v;
  }
  /* de veilingen voor inhalers (INHAALVEIL): een keer per regel gemaakt, zodra het moment er is */
  async zorgInhaalVeil(div){
    for (const g of inhaalVeilNu(Date.now())){
      if (g.div !== div || await this.ctx.storage.get("inhaalveil:" + g.id)) continue;
      const v = await this.laadVeil(div), gem = await this.gemKw(div), r = C.rng(C.hash("inhaalveil:" + g.id));
      await this.laadEig();
      for (let i = 0; i < g.n; i++){
        const rol = MARKT[Math.floor(r() * MARKT.length)], kw = klem(Math.round(gem + 2 + r() * 4), 55, 88), k = this.geefNaam(rol, kw, "veil:" + div, "inhaalveil:" + g.id + ":" + i);
        v.lijst.push({ id: "v" + willekeur(7), naam: k.naam, rol: k.rol, pos: C.ROLLEN[k.rol][1], kw, start: Math.max(50, Math.round(C.waarde(kw) * R.veilStart / 10) * 10), bod: 0, door: "", doorNaam: "", eind: g.tot, klaar: false, waarde: C.waarde(kw), inhaal: 1 });
      }
      await this.ctx.storage.put("veil:" + div, v); await this.ctx.storage.put("inhaalveil:" + g.id, 1); await this.bewaarEig();
    }
    for (const g of DOCENTVEIL){
      const nu = Date.now();
      if (g.div !== div || nu < g.van || nu >= g.tot || await this.ctx.storage.get("docentveil:" + g.id)) continue;
      const v = await this.laadVeil(div); await this.laadEig();
      const d = this.docentVeil(div, Math.random, g.naam);
      if (d) v.lijst.push(Object.assign(d, { eind: g.tot, vrij: 1 }));
      await this.ctx.storage.put("veil:" + div, v); await this.ctx.storage.put("docentveil:" + g.id, 1); await this.bewaarEig();
    }
  }
  async nieuweVeilingen(div, gem, vandaag){
    const v = await this.laadVeil(div);
    if (v.dag === vandaag) return;
    await this.laadEig();
    const r = C.rng(C.hash("veil:" + div + ":" + vandaag)), nu = Date.now(), eind = this.eindVanDag(nu, div);
    const ex = (R.veilExtra || {})[vandaag], plan = await this.ctx.storage.get("plan:" + div + ":" + vandaag);
    /* een vooraf gemaakt plan (beheer-markt): precies die spelers onder de hamer */
    const stop = VEILSTOP[div] && vandaag >= VEILSTOP[div][0] && vandaag <= VEILSTOP[div][1];
    if (stop){ /* geen nieuwe veilingen */ }
    else if (plan && plan.seizoen === this.lg.seizoen) plan.veilingen.forEach(x => { v.lijst.push(Object.assign({}, x, { eind })); this.eig[x.naam] = "veil:" + div; });
    else {
      for (let i = 0, n = ex ? ex.n : R.veilPerDag; i < n; i++) v.lijst.push(Object.assign(this.nieuweVeilSpeler(div, gem, r, ex, "veil:" + div + ":" + vandaag + ":" + i), { eind }));
      /* easteregg: op dinsdag en donderdag af en toe een docent erbij (niet in een vakantie), als die nog nergens in het spel zit.
         Alleen in de hoogste divisie: een docent is 87 of 88. */
      const tm = Date.parse(vandaag + "T12:00:00Z"), wd = new Date(tm).getUTCDay();
      if (div === 1 && (wd === 2 || wd === 4) && !C.vakantieVan(tm) && r() < (vandaag in DOCENTDAG ? DOCENTDAG[vandaag] : (R.docentKans || 0))){ const d = this.docentVeil(div, r); if (d) v.lijst.push(Object.assign(d, { eind })); }
    }
    v.dag = vandaag;
    v.lijst = v.lijst.filter(x => !x.klaar || nu - x.eind < 2 * 864e5).slice(-20);
    await this.ctx.storage.put("veil:" + div, v); await this.bewaarEig();
  }
  docentVeil(div, r, wie){
    /* wie: een vaste docent (DOCENTVEIL). Zit die al bij een club, dan een andere vrije docent, zodat de veiling niet vervalt */
    let vrij = C.DOCENTEN.filter(d => !this.eig[d[0]] && (!wie || d[0] === wie));
    if (!vrij.length && wie) vrij = C.DOCENTEN.filter(d => !this.eig[d[0]]);
    if (!vrij.length) return null;
    const [naam, rol, kw] = vrij[Math.floor(r() * vrij.length)], start = Math.max(50, Math.round(C.waarde(kw) * R.veilStart / 10) * 10);
    this.eig[naam] = "veil:" + div;
    return { id: "v" + willekeur(7), naam, rol, pos: C.ROLLEN[rol][1], kw, start, bod: 0, door: "", doorNaam: "", eind: 0, klaar: false, waarde: C.waarde(kw), docent: 1 };
  }
  nieuweVeilSpeler(div, gem, r, ex, zaad, vastRol){
    const rol = MARKT[Math.floor(r() * MARKT.length)], kw = Math.min(KW_PLAFOND, ex && ex.min && div === 1 ? ex.min + Math.floor(r() * (ex.max - ex.min + 1)) : klem(Math.round(gem - R.veilOnder + r() * (R.veilOnder + R.veilBoven)), 50, div > 1 ? R.veilKwLaag : KW_PLAFOND));
    const k = this.geefNaam(vastRol || rol, kw, "veil:" + div, zaad), start = Math.max(50, Math.round(C.waarde(kw) * R.veilStart / 10) * 10);
    return { id: "v" + willekeur(7), naam: k.naam, rol: k.rol, pos: C.ROLLEN[k.rol][1], kw, start, bod: 0, door: "", doorNaam: "", eind: 0, klaar: false, waarde: C.waarde(kw) };
  }
  /* Een plan voor een komende markt-dag (plan:<div>:<dag>): de nieuwe spelers en de veilingen, nu al gemaakt
     (de namen zijn meteen bezet), zodat de beheerder ze vooraf kan bekijken en vervangen. Op die dag
     gebruiken laadMarkt en nieuweVeilingen het plan in plaats van nieuwe spelers te bedenken. */
  async maakPlan(div, dag){
    const k = "plan:" + div + ":" + dag, lg = this.lg;
    let plan = await this.ctx.storage.get(k);
    if (plan && plan.seizoen === lg.seizoen) return await this.planKeepers(div, dag, plan);
    const m = await this.ctx.storage.get("markt:" + div);
    if (!m || m.seizoen !== lg.seizoen) return null;
    const n = this.clubsIn(div), kwMax = (R.marktMaxKw || {})[dag] || 99, blijft = m.spelers.filter(s => s.kw <= kwMax).length;
    const gem = await this.gemKw(div), r = C.rng(C.hash("markt:" + div + ":" + lg.seizoen + ":" + dag)), spelers = [];
    const aantal = Math.max(R.marktPerDag(n), R.marktStart(n) - blijft);
    for (let i = 0; i < aantal; i++) spelers.push(this.nieuweMarktSpeler(div, MARKT[Math.floor(r() * MARKT.length)], gem, r, "markt:" + div + ":" + dag + ":" + i, dag));
    const rv = C.rng(C.hash("veil:" + div + ":" + dag)), ex = (R.veilExtra || {})[dag], veilingen = [];
    for (let i = 0, nv = ex ? ex.n : R.veilPerDag; i < nv; i++) veilingen.push(this.nieuweVeilSpeler(div, gem, rv, ex, "veil:" + div + ":" + dag + ":" + i));
    plan = { seizoen: lg.seizoen, dag, gem, spelers, veilingen, n: 0, weg: m.spelers.length - blijft, blijft };
    await this.ctx.storage.put(k, plan);
    return await this.planKeepers(div, dag, plan);
  }
  /* bij de nieuwe spelers van zo'n dag altijd minstens twee keepers (de veiling telt niet mee) */
  async planKeepers(div, dag, plan){
    let n = plan.spelers.filter(s => s.rol === "K").length;
    if (n >= 2) return plan;
    const r = C.rng(C.hash("keeper:" + div + ":" + dag));
    for (let i = 0; n < 2; i++, n++) plan.spelers.push(this.nieuweMarktSpeler(div, "K", plan.gem, r, "markt:" + div + ":" + dag + ":k" + i, dag));
    await this.ctx.storage.put("plan:" + div + ":" + dag, plan);
    return plan;
  }
  /* een speler uit het plan vervangen door een andere op dezelfde plek; de oude naam komt weer vrij */
  async vervangInPlan(div, dag, plan, id){
    const i = plan.spelers.findIndex(x => x.id === id), j = plan.veilingen.findIndex(x => x.id === id);
    if (i < 0 && j < 0) return plan;
    plan.n = (plan.n || 0) + 1;
    const zaad = "vervang:" + div + ":" + dag + ":" + plan.n, r = C.rng(C.hash(zaad)), oud = i >= 0 ? plan.spelers[i] : plan.veilingen[j], van = (i >= 0 ? "markt:" : "veil:") + div;
    if (i >= 0) plan.spelers[i] = this.nieuweMarktSpeler(div, oud.rol, plan.gem, r, zaad, dag);
    else plan.veilingen[j] = this.nieuweVeilSpeler(div, plan.gem, r, (R.veilExtra || {})[dag], zaad, oud.rol);
    if (this.eig[oud.naam] === van) await this.naamVrij(oud.naam, van);
    await this.ctx.storage.put("plan:" + div + ":" + dag, plan);
    return plan;
  }
  /* voorstellen die verlopen (een dag zonder antwoord, drie dagen voor een afgesproken koop) of die bij het sluiten
     van de markt nog open staan: de bieder krijgt zijn munten terug. Huur die voorbij is: de speler gaat terug. */
  async vsOpruimen(){
    const lg = this.lg, nu = Date.now();
    lg.vs = lg.vs || []; lg.huur = lg.huur || [];
    let veranderd = false;
    for (const x of lg.vs.slice()){
      const weg = x.tot <= nu;
      if (!weg) continue;
      await this.meld(x.van, { s: "vsTerug", vs: x.id, bedrag: x.status === "akkoord" ? x.tegen : x.bedrag, naam: x.speler.naam, club: x.naarNaam, reden: "verlopen" });
      lg.vs = lg.vs.filter(y => y !== x); veranderd = true;
    }
    for (const h of lg.huur.slice()){
      if (h.tot > nu) continue;
      await this.meld(h.van, { s: "huurTerug", speler: h.speler, club: h.naarNaam });
      /* nog even onthouden van wie hij was: de lener meldt de groei van een talent pas als hij weer inlogt */
      lg.huurOud = (lg.huurOud || []).concat([{ naam: h.speler.naam, van: h.van, pot: h.speler.pot || 0, t: nu, car: carSchoon(h.speler.car) }]).slice(-40);
      lg.huur = lg.huur.filter(y => y !== h); veranderd = true;
    }
    if (veranderd) await this.bewaarLiga();
  }
  /* een afgesproken koop of huur doorvoeren: de verkoper heeft de speler al uit zijn selectie gehaald */
  /* kopen tussen klasgenoten (v627): lg.vsKoop onthoudt twee weken lang wie wie van wie kocht, op de naam van de speler
     (een speler krijgt bij de nieuwe club een nieuw id, maar een naam bestaat maar een keer).
     Een gekochte speler kan R.vsVastDagen dagen niet opnieuw verkocht worden, en een club doet hoogstens R.vsWeekMax
     van zulke transfers per week (kopen en verkopen samen, week van maandag tot zondag). Huren telt nergens mee. */
  vsKopen(){ const lg = this.lg, nu = Date.now(); lg.vsKoop = (lg.vsKoop || []).filter(k => nu - k.t < 14 * 864e5); return lg.vsKoop; }
  /* hoeveel transfers met klasgenoten een club deze week mag doen: de gewone grens, plus wat de beheerder er eenmalig bij gaf (VSEXTRA) */
  async vsMaxVan(id){
    const vandaag = C.dagVan(Date.now()), w = weekVan(vandaag), ex = VSEXTRA.filter(e => e.week === w && (!e.dag || e.dag === vandaag));
    if (!ex.length) return R.vsWeekMax;
    const sn = await this.ctx.storage.get("snap:" + id), h = sn ? C.hash(String(sn.naam || "").toLowerCase()) : 0;
    return R.vsWeekMax + ex.filter(e => e.hash === h).reduce((a, e) => a + e.n, 0);
  }
  /* (v728) wat de beheerder een club voor alleen vandaag extra gaf (VSEXTRA met dag): dat geldt ook voor transfers tussen divisies */
  async vsDagExtra(id){
    const vandaag = C.dagVan(Date.now()), ex = VSEXTRA.filter(e => e.dag === vandaag);
    if (!ex.length) return 0;
    const sn = await this.ctx.storage.get("snap:" + id), h = sn ? C.hash(String(sn.naam || "").toLowerCase()) : 0;
    return ex.filter(e => e.hash === h).reduce((a, e) => a + e.n, 0);
  }
  vsWeek(id){ const w = weekVan(C.dagVan(Date.now())); return this.vsKopen().filter(k => (k.van === id || k.naar === id) && weekVan(C.dagVan(k.t)) === w).length; }
  vsVastVrij(sn){ const v = C.dagVan(Date.now()); return !!sn && VASTUIT.some(e => e.dag === v && e.hash === C.hash(String(sn.naam || "").toLowerCase())); }
  vsVast(naam){ const nu = Date.now(); let tot = 0; this.vsKopen().forEach(k => { const e = k.t + R.vsVastDagen * 864e5; if (k.sp === naam && e > nu && e > tot) tot = e; }); return tot; }
  /* Transfers tussen twee divisies (x.divNaar: de divisie van de verkoper, als die anders is). Zodat niemand er misbruik van maakt:
     - de prijs moet bij de waarde liggen (R.vsKruisKoop, R.vsKruisHuur): geen cadeaus en geen munten doorschuiven
     - naar een lagere divisie alleen wie daar past: hoogstens R.marktBoven boven het gemiddelde, net als op de markt
     - een club haalt er hoogstens R.vsKruisMax per week (kopen of huren) en laat er hoogstens R.vsKruisMax per week gaan
       (verkopen of verhuren); dezelfde speler wisselt niet twee keer binnen R.vsVastDagen dagen (lg.vsKruis: van is wie hem haalt)
     - niet in de laatste R.vsKruisSlot speelrondes en niet tijdens de play-offs: dan gaat het om promotie en degradatie */
  vsKruisen(){ const lg = this.lg, nu = Date.now(); lg.vsKruis = (lg.vsKruis || []).filter(k => nu - k.t < 14 * 864e5); return lg.vsKruis; }
  vsKruisWeek(id, kant){ const w = weekVan(C.dagVan(Date.now())); return this.vsKruisen().filter(k => k[kant] === id && weekVan(C.dagVan(k.t)) === w).length; }
  vsKruisDicht(){
    const lg = this.lg;
    if (lg.playoff && !lg.playoff.klaar) return "tijdens de play-offs kan er niet tussen divisies gehandeld worden";
    if (lg.ronde > 0 && this.rondes() - lg.ronde <= R.vsKruisSlot) return "in de laatste " + R.vsKruisSlot + " speelrondes kan er niet tussen divisies gehandeld worden";
    return "";
  }
  vsKruisPrijs(x){
    const w = C.waarde(x.speler.kw), b = x.soort === "huur" ? Math.max(R.vsMin, Math.round(w * 0.15 * (x.dagen || 28) / 7 / 10) * 10) : w, i = this.prijsIdx(), g = (x.soort === "huur" ? R.vsKruisHuur : R.vsKruisKoop).map(v => v * i);
    return [Math.max(R.vsMin, Math.ceil(b * g[0] / 10) * 10), Math.max(R.vsMin, Math.floor(b * g[1] / 10) * 10)];
  }
  async vsKruisGrens(div, divNaar){ return div > divNaar ? Math.round(await this.gemKw(div)) + R.marktBoven : 0; }
  async vsKruisMag(x, ik, bedrag){
    if (!x.divNaar || x.divNaar === x.div) return "";
    const dicht = this.vsKruisDicht();
    if (dicht) return dicht;
    const grens = await this.vsKruisGrens(x.div, x.divNaar);
    if (grens && x.speler.kw > grens) return x.speler.naam + " (kwaliteit " + x.speler.kw + ") is te sterk voor " + C.divNaam(x.div) + ": uit een hogere divisie kan een speler van hoogstens " + grens + " komen";
    const pr = this.vsKruisPrijs(x);
    if (!(bedrag >= pr[0] && bedrag <= pr[1])) return "tussen divisies moet de prijs eerlijk zijn: tussen " + pr[0] + " en " + pr[1] + " munten voor " + x.speler.naam;
    const nu = Date.now();
    const vrij = this.vsVastVrij(await this.ctx.storage.get("snap:" + x.naar)) || this.vsVastVrij(await this.ctx.storage.get("snap:" + x.van));
    if (!vrij && this.vsKruisen().some(k => k.sp === x.speler.naam && nu - k.t < R.vsVastDagen * 864e5)) return x.speler.naam + " is net van divisie gewisseld en kan nog niet opnieuw naar een andere divisie";
    if (this.vsKruisWeek(x.van, "van") >= R.vsKruisMax + await this.vsDagExtra(x.van)) return x.van === ik ? "je hebt deze week al een speler uit een andere divisie gehaald" : x.vanNaam + " heeft deze week al een speler uit een andere divisie gehaald";
    if (this.vsKruisWeek(x.naar, "naar") >= R.vsKruisMax + await this.vsDagExtra(x.naar)) return x.naar === ik ? "je hebt deze week al een speler naar een andere divisie laten gaan" : x.naarNaam + " heeft deze week al een speler naar een andere divisie laten gaan";
    return "";
  }
  /* Tijdens de Kerstbeker (de kerstvakantie, tot de beker klaar is) haalt niemand een speler bij een andere club:
     niet kopen en niet huren, ook niet in de eigen divisie. Iedereen speelt de beker met de selectie die hij had */
  vsKerstDicht(){
    const v = C.vakantieVan(Date.now()), k = this.lg.kerst;
    if (handelDicht(this.lg, Date.now())) return "tijdens de Lentebeker kun je geen spelers van andere clubs kopen of huren";
    return v && v[2] === "kerst" && !(k && k.klaar) ? "tijdens de Kerstbeker kun je geen spelers van andere clubs kopen of huren" : "";
  }
  /* mag deze koop? "" of de reden waarom niet, in de woorden voor wie het vraagt (ik: de koper of de verkoper) */
  async vsMag(x, ik){
    const kerst = this.vsKerstDicht();
    if (kerst) return kerst;
    if (x.soort === "huur") return "";
    let vast = this.vsVast(x.speler.naam);
    if (vast) for (const wie of [x.van, x.naar]){
      const sn = await this.ctx.storage.get("snap:" + wie);
      if (this.vsVastVrij(sn) && (sn.selectie || (sn.elf || []).concat(sn.bank || [])).some(y => y && y.naam === x.speler.naam)) vast = 0;
    }
    if (vast){ const d = new Date(vast + C.verschil(vast)); return x.speler.naam + " is net van club gewisseld en kan tot " + ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"][d.getUTCDay()] + " " + d.getUTCDate() + " " + ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"][d.getUTCMonth()] + " niet opnieuw verkocht worden. Huren kan wel"; }
    for (const wie of [x.van, x.naar]){ const mx = await this.vsMaxVan(wie); if (this.vsWeek(wie) >= mx) return wie === ik ? "je hebt deze week al " + mx + " transfers met klasgenoten gedaan. Huren kan wel" : (wie === x.van ? x.vanNaam : x.naarNaam) + " heeft deze week al " + mx + " transfers met klasgenoten gedaan"; }
    return "";
  }
  async vsDoen(x, sp){
    const lg = this.lg, nu = Date.now(), tot = x.soort !== "huur" ? 0 : x.dagen ? nu + x.dagen * 864e5 : this.seizoenEindT(nu), bedrag = x.status === "akkoord" ? x.tegen : x.bedrag;
    await this.laadEig();
    if (x.soort === "huur") lg.huur.push({ id: x.id, speler: sp, van: x.naar, naar: x.van, naarNaam: x.vanNaam, vanNaam: x.naarNaam, tot, seizoen: x.dagen ? 0 : lg.seizoen });
    else { await this.naamNaar(sp.naam, x.van, x.naar); await this.bewaarEig(); this.vsKopen().push({ t: nu, van: x.van, naar: x.naar, sp: sp.naam }); }
    const kruis = x.divNaar && x.divNaar !== x.div;
    if (kruis) this.vsKruisen().push({ t: nu, van: x.van, naar: x.naar, sp: sp.naam });
    await this.meld(x.van, { s: "vsJa", vs: x.id, soort: x.soort, speler: sp, club: x.naarNaam, bedrag, tot });
    for (const dv of (kruis ? [x.div, x.divNaar] : [x.div])) await this.nieuws(dv, "transfer", x.soort === "huur" ? x.vanNaam + " huurt " + sp.naam + " van " + x.naarNaam + (x.dagen ? " voor " + x.dagen + " dagen (" : " voor de rest van het seizoen (") + bedrag + " munten)." : x.vanNaam + " koopt " + sp.naam + " van " + x.naarNaam + " voor " + bedrag + " munten.");
    lg.vs = lg.vs.filter(y => y !== x);
    await this.bewaarLiga();
    await this.trfErbij(x.div, x.van, { naam: sp.naam, kw: sp.kw, bod: bedrag, club: x.vanNaam, van: x.naarNaam, soort: x.soort === "huur" ? "huur" : "koop", dagen: x.dagen || 0, vanDiv: x.divNaar && +x.divNaar !== +x.div ? +x.divNaar : 0 });
    await this.transferKrant(x.div);
    return tot;
  }
  /* het einde van dit seizoen: een paar uur na de laatste speelronde (geschat met de speeldagen); minstens een week */
  seizoenEindT(nu){
    const over = this.rondes() - this.lg.ronde;
    let t = nu;
    for (let i = 0; i < over && i < 60; i++) t = C.volgendeWedstrijd(t + 60000);
    return Math.max(nu + 7 * 864e5, t + 3 * 3600000);
  }
  /* wat er voor deze club klaarligt. vmeldk: al meegegeven, maar de club zei nog niet dat het bewaard is. Zonder gehad (een oudere versie) gaat het weg zoals eerst */
  async meldGeef(id, gehad){
    const st = this.ctx.storage, k = "vmeld:" + id, o = "vmeldk:" + id, m = await st.get([k, o]), oud = m.get(o) || [], nieuw = m.get(k) || [];
    if (!Array.isArray(gehad)){ if (nieuw.length) await st.delete(k); return nieuw; }
    const h = new Set(gehad), uit = oud.filter(x => !h.has(x.mi)).concat(nieuw.map(x => Object.assign({}, x, { mi: Date.now() + "." + (this.meldNr = (this.meldNr || 0) + 1) }))).slice(-80);
    if (nieuw.length || uit.length !== oud.length) await Promise.all([uit.length ? st.put(o, uit) : st.delete(o), nieuw.length ? st.delete(k) : null]);
    return uit;
  }
  /* alle meldingen die de club misschien nog niet heeft */
  async meldOpen(id){ const m = await this.ctx.storage.get(["vmeld:" + id, "vmeldk:" + id]); return [].concat(...m.values()); }
  async meld(id, x){ const k = "vmeld:" + id, l = (await this.ctx.storage.get(k)) || []; l.push(x); await this.ctx.storage.put(k, l.slice(-30)); (this.meldTel = this.meldTel || {})[id] = (this.meldTel[id] || 0) + 1; }
  /* afgelopen veilingen afhandelen: de winnaar krijgt de speler, zonder bod gaat hij naar de gewone markt */
  async sluitVeilingen(div){
    const v = await this.laadVeil(div), nu = Date.now();
    let veranderd = false, gewonnen = 0;
    for (const x of v.lijst){
      if (x.klaar || x.eind > nu) continue;
      x.klaar = true; veranderd = true;
      await this.laadEig();
      if (x.door){
        await this.naamNaar(x.naam, x.door, "veil:" + div);
        await this.meld(x.door, { s: "gewonnen", veiling: x.id, bedrag: x.bod, speler: { id: "s" + willekeur(7), naam: x.naam, rol: x.rol, pos: x.pos, kw: x.kw } });
        await this.nieuws(div, "transfer", x.doorNaam + " wint de veiling om " + x.naam + " (kwaliteit " + x.kw + ") voor " + x.bod + " munten.");
        /* voor het transfernieuws in de krant: meteen na het sluiten van de veilingen */
        await this.trfErbij(div, x.door, { naam: x.naam, kw: x.kw, bod: x.bod, club: x.doorNaam, soort: "veiling" });
        this.prijsIdxBij(x.bod / C.waarde(x.kw));
        gewonnen++;
      } else {
        /* geen bod: hij komt op de gewone markt (de markt zelf niet via laadMarkt, die maakt nieuwe veilingen). Alleen als zijn naam nog
           van deze veiling is: hoort die intussen bij een club, dan blijft hij daar en verdwijnt deze speler */
        const m = await this.ctx.storage.get("markt:" + div), van = this.eig[x.naam];
        if (van && van !== "veil:" + div){ /* de naam is van een ander */ }
        else if (m && m.seizoen === this.lg.seizoen){
          m.spelers.push({ id: "m" + willekeur(7), naam: x.naam, rol: x.rol, pos: x.pos, kw: x.kw, prijs: x.waarde || C.waarde(x.kw), club: "", dag: C.dagVan(nu) });
          this.eig[x.naam] = "markt:" + div;
          await this.ctx.storage.put("markt:" + div, m);
        } else await this.naamVrij(x.naam, "veil:" + div);
      }
      await this.bewaarEig();
    }
    if (veranderd) await this.ctx.storage.put("veil:" + div, v);
    if (gewonnen) await this.transferKrant(div);
    return v;
  }
  /* de records van het seizoen in een divisie (krec:<div>): grootste zege, meeste goals in een wedstrijd en de langste reeks zeges.
     De eerste keer opgebouwd uit de bewaarde uitslagen, zonder er iets over te melden. Geeft terug wat er deze ronde sneuvelde. */
  async recordRonde(div, verslagen, ronde, vorm){
    const lg = this.lg, sl = "krec:" + div; let k = await this.ctx.storage.get(sl);
    const beter = (w, n, extra) => { if (n > ((k[w] || {}).n || 0)){ const oud = k[w] && k[w].n ? k[w].tekst : ""; k[w] = Object.assign({ n }, extra); return oud; } return null; };
    const uitslag = (t, u, s) => t + " - " + u + " " + s[0] + "-" + s[1];
    if (!k || k.seizoen !== lg.seizoen){
      k = { seizoen: lg.seizoen, reeks: {} };
      for (const dg of lg.dagen || []){
        const u = await this.ctx.storage.get("uit:" + dg + ":" + div); if (!u || !u.wedstrijden) continue;
        u.wedstrijden.forEach(w => {
          const s = w.s || [0, 0]; beter("vs", Math.abs(s[0] - s[1]), { tekst: uitslag(w.t, w.u, s) }); beter("gl", s[0] + s[1], { tekst: uitslag(w.t, w.u, s) });
        });
      }
      /* de reeksen per club-id (namen kunnen dubbel voorkomen): de zeges op rij tot voor deze ronde, uit de vorm */
      verslagen.forEach(v => [v.A, v.B].forEach(c => {
        const eerder = String((vorm || {})[c.id] || "").slice(0, -1); let n = 0; for (let i = eerder.length - 1; i >= 0 && eerder[i] === "w"; i--) n++;
        k.reeks[c.id] = n; beter("rk", n, { tekst: c.naam + " met " + n + " zeges op rij" });
      }));
    }
    const nieuw = [];
    verslagen.forEach(v => {
      const s = v.sim.score, d = Math.abs(s[0] - s[1]), W = s[0] > s[1] ? v.A : v.B, L = s[0] > s[1] ? v.B : v.A;
      let oud = d >= 3 ? beter("vs", d, { tekst: uitslag(v.A.naam, v.B.naam, s) }) : null;
      if (oud !== null) nieuw.push({ wat: "vs", n: d, tekst: W.naam + " wint met " + Math.max(s[0], s[1]) + "-" + Math.min(s[0], s[1]) + " van " + L.naam, oud });
      oud = s[0] + s[1] >= 5 ? beter("gl", s[0] + s[1], { tekst: uitslag(v.A.naam, v.B.naam, s) }) : null;
      if (oud !== null) nieuw.push({ wat: "gl", n: s[0] + s[1], tekst: uitslag(v.A.naam, v.B.naam, s), oud });
      [[v.A, s[0] > s[1]], [v.B, s[1] > s[0]]].forEach(x => {
        const n = k.reeks[x[0].id] = x[1] ? (k.reeks[x[0].id] || 0) + 1 : 0;
        const o2 = n >= 4 ? beter("rk", n, { tekst: x[0].naam + " met " + n + " zeges op rij" }) : null;
        if (o2 !== null) nieuw.push({ wat: "rk", n, naam: x[0].naam, oud: o2 });
      });
    });
    await this.ctx.storage.put(sl, k);
    /* in de eerste rondes is elke uitslag een record: dan nog geen artikel. Een record per soort, het grootste */
    if (ronde < 4) return [];
    const per = {}; nieuw.forEach(x => { if (!per[x.wat] || x.n > per[x.wat].n) per[x.wat] = x; });
    return ["vs", "gl", "rk"].map(w => per[w]).filter(Boolean);
  }
  /* een transfer onthouden voor het transfernieuws (trf:<div>); het record geldt per seizoen */
  async trfErbij(div, clubId, item){
    try {
      const ts = await this.ctx.storage.get("snap:" + clubId), tr = (await this.ctx.storage.get("trf:" + div)) || { seizoen: this.lg.seizoen, record: 0, basis: 0, lijst: [] };
      if (tr.seizoen !== this.lg.seizoen){ tr.seizoen = this.lg.seizoen; tr.record = 0; tr.basis = 0; }
      tr.lijst = tr.lijst.concat([Object.assign({ k1: ts && ts.k1, k2: ts && ts.k2 }, item)]).slice(-30);
      if (item.soort !== "huur") tr.record = Math.max(tr.record || 0, item.bod || 0);
      await this.ctx.storage.put("trf:" + div, tr);
    } catch (e){}
  }
  /* eenmalig per divisie (v590): de veilingen van de extra transferdag van 7 december sloten voor v588,
     dus hun transfernieuws wachtte nog op de krant van de volgende ronde. Nu meteen een artikel. */
  async trfInhalen(div){
    const d = this.lg.divs[div];
    if (!d || d.trfInhalen >= 1) return;
    d.trfInhalen = 1; this.vies = true;
    await this.transferKrant(div);
  }
  /* het transfernieuws nu in de krant: alles sinds het vorige transferartikel */
  async transferKrant(div){
    try {
      const trf = await this.ctx.storage.get("trf:" + div);
      if (!trf || !trf.lijst || !trf.lijst.length) return;
      const art = schrijfTransfer(trf.lijst, trf.basis || 0, C.hash(Date.now() + ":trf:" + div));
      trf.lijst = []; trf.basis = trf.record || 0;
      await this.ctx.storage.put("trf:" + div, trf);
      await this.krant(div, [art]);
    } catch (e){ console.warn("clubbaas: transfernieuws mislukt", e && e.message); }
  }
  /* de transfermarkt van een divisie: voor iedereen in de divisie dezelfde, een nieuwe per seizoen.
     Zolang de markt open is komen er elke dag een paar nieuwe spelers bij; de oudste gaan eraf als hij te vol wordt. */
  /* eenmalig (marktwissel:1): wie op de markt van divisie 2 kwaliteit 75 of hoger heeft, verhuist naar de markt van divisie 1;
     voor elke speler die zo binnenkomt gaat de zwakste van de markt van divisie 1 naar die van divisie 2 */
  async marktWissel(){
    if (await this.ctx.storage.get("marktwissel:1")) return null;
    const lg = this.lg, a = await this.ctx.storage.get("markt:1"), b = await this.ctx.storage.get("markt:2");
    if (!a || !b || a.seizoen !== lg.seizoen || b.seizoen !== lg.seizoen) return null;
    const op = b.spelers.filter(s => s.kw >= 75), neer = a.spelers.filter(s => s.kw < 75).sort((x, y) => x.kw - y.kw).slice(0, op.length);
    if (op.length){
      await this.laadEig();
      b.spelers = b.spelers.filter(s => op.indexOf(s) < 0).concat(neer); a.spelers = a.spelers.filter(s => neer.indexOf(s) < 0).concat(op);
      op.forEach(s => { if (this.eig[s.naam] === "markt:2") this.eig[s.naam] = "markt:1"; });
      neer.forEach(s => { if (this.eig[s.naam] === "markt:1") this.eig[s.naam] = "markt:2"; });
      await this.ctx.storage.put("markt:1", a); await this.ctx.storage.put("markt:2", b); await this.bewaarEig();
    }
    await this.ctx.storage.put("marktwissel:1", C.dagVan(Date.now()));
    return { op: op.map(s => s.naam + " " + s.kw), neer: neer.map(s => s.naam + " " + s.kw) };
  }
  /* verse spelers op de markt (MARKTVERS): de zwaksten gaan eraf, er komen er evenveel bij. Ook als de markt dicht is. */
  async marktVers(div){
    const vandaag = C.dagVan(Date.now());
    for (const g of MARKTVERS){
      if (g.dag !== vandaag || g.divs.indexOf(div) < 0 || await this.ctx.storage.get("marktvers:" + g.id + ":" + div)) continue;
      const m = await this.ctx.storage.get("markt:" + div);
      if (!m || m.seizoen !== this.lg.seizoen) continue;
      await this.laadEig();
      const gem = await this.gemKw(div), r = C.rng(C.hash("marktvers:" + g.id + ":" + div)), weg = m.spelers.slice().sort((x, y) => x.kw - y.kw).slice(0, g.n);
      for (const x of weg) if (this.eig[x.naam] === "markt:" + div) await this.naamVrij(x.naam, "markt:" + div);
      m.spelers = m.spelers.filter(x => weg.indexOf(x) < 0);
      for (let i = 0; i < g.n; i++) m.spelers.push(this.nieuweMarktSpeler(div, MARKT[Math.floor(r() * MARKT.length)], gem, r, "marktvers:" + g.id + ":" + div + ":" + i, vandaag));
      await this.ctx.storage.put("markt:" + div, m); await this.ctx.storage.put("marktvers:" + g.id + ":" + div, 1); await this.bewaarEig();
    }
  }
  async laadMarkt(div){
    if (div <= 2) await this.marktWissel();
    await this.marktVers(div);
    const lg = this.lg, vandaag = C.dagVan(Date.now()); let m = await this.ctx.storage.get("markt:" + div);
    if (m && m.seizoen === lg.seizoen && (m.v3 || await this.ctx.storage.get("top:" + div)) && !(await this.ctx.storage.get("topweg:" + div))){
      await this.laadEig();
      if (await this.toppersWeg(div, m)){ await this.ctx.storage.put("markt:" + div, m); await this.bewaarEig(); }
    }
    if (m && m.seizoen === lg.seizoen && div > 1 && !(await this.ctx.storage.get("marktlaag:" + div))){
      /* eenmalig (marktlaag:<div>): onder de hoogste divisie gaat van de markt wie meer dan R.marktBoven boven het gemiddelde zit */
      const grens = Math.max(Math.round(await this.gemKw(div)) + R.marktBoven, ((R.marktVast || {})[div] || [0, 0])[1]);
      await this.laadEig();
      for (const s of m.spelers) if (s.kw > grens && this.eig[s.naam] === "markt:" + div) await this.naamVrij(s.naam, "markt:" + div);
      m.spelers = m.spelers.filter(s => s.kw <= grens);
      await this.ctx.storage.put("markt:" + div, m); await this.ctx.storage.put("marktlaag:" + div, C.dagVan(Date.now())); await this.bewaarEig();
    }
    if (m && m.seizoen === lg.seizoen){
      const middenNieuw = !!lg.midden && lg.ronde === lg.midden && m.midden !== lg.midden;
      if ((m.dag === vandaag && m.v3 && !middenNieuw) || !this.marktOpen(div)) return m;
      await this.laadEig();
      const gem = await this.gemKw(div), r = C.rng(C.hash("markt:" + div + ":" + lg.seizoen + ":" + vandaag)), n = this.clubsIn(div);
      const kwMax = (R.marktMaxKw || {})[vandaag];
      if (kwMax && m.dag !== vandaag){
        /* op zo'n dag gaan de spelers boven de grens van de markt */
        for (const s of m.spelers) if (s.kw > kwMax && this.eig[s.naam] === "markt:" + div) await this.naamVrij(s.naam, "markt:" + div);
        m.spelers = m.spelers.filter(s => s.kw <= kwMax);
      }
      const plan = m.dag !== vandaag ? await this.ctx.storage.get("plan:" + div + ":" + vandaag) : null, metPlan = !!plan && plan.seizoen === lg.seizoen;
      const aantal = metPlan || (m.dag === vandaag && !middenNieuw) ? 0 : Math.max(middenNieuw ? R.marktMidden(n) : R.marktPerDag(n), R.marktStart(n) - m.spelers.length);
      for (let i = 0; i < aantal; i++) m.spelers.push(this.nieuweMarktSpeler(div, MARKT[Math.floor(r() * MARKT.length)], gem, r, "markt:" + div + ":" + vandaag + ":" + i, vandaag));
      if (metPlan) plan.spelers.forEach(x => { m.spelers.push(x); this.eig[x.naam] = "markt:" + div; });
      while (m.spelers.length > R.marktMax(n)){ const weg = m.spelers.shift(); if (this.eig[weg.naam] === "markt:" + div) await this.naamVrij(weg.naam, "markt:" + div); }
      await this.toppersEenmalig(div, m, vandaag);
      await this.nieuweVeilingen(div, gem, vandaag);
      m.dag = vandaag; m.v2 = 1; m.v3 = 1; if (lg.midden && lg.ronde === lg.midden) m.midden = lg.midden;
      await this.ctx.storage.put("markt:" + div, m); await this.bewaarEig();
      if (plan) await this.ctx.storage.delete("plan:" + div + ":" + vandaag);
      return m;
    }
    await this.laadEig(); await this.laatLos("markt:" + div);
    const gem = await this.gemKw(div), r = C.rng(C.hash("markt:" + div + ":" + lg.seizoen)), spelers = [], n = this.clubsIn(div);
    for (let i = 0; i < R.marktStart(n); i++) spelers.push(this.nieuweMarktSpeler(div, MARKT[i % MARKT.length], gem, r, "markt:" + div + ":" + lg.seizoen + ":" + i));
    if (this.marktOpen(div)) await this.nieuweVeilingen(div, gem, vandaag);
    m = { seizoen: lg.seizoen, spelers, dag: vandaag, v2: 1 };
    if (this.marktOpen(div)) await this.toppersEenmalig(div, m, vandaag);
    m.v3 = 1;
    await this.ctx.storage.put("markt:" + div, m); await this.bewaarEig();
    return m;
  }
  /* Hoeveel clubs een divisie dit seizoen speelt (p): minstens 8, of zoveel echte clubs als er zijn. */
  grootte(d){ return Math.max(d.p || R.perDivisie, d.clubs.length); }
  /* Het programma van een divisie is de lijst wedstrijden die nog gespeeld moeten worden (rest: [thuis, uit],
     met de id van de club). Elke club speelt in een seizoen precies twee keer tegen elke andere club, een
     keer thuis en een keer uit. Alleen een kleine divisie die veel eerder klaar zou zijn, speelt extra (vulAan). De lijst wordt een keer gemaakt uit het rondeschema; wie
     later instapt, krijgt er zijn eigen wedstrijden bij. */
  /* hoeveel wedstrijden krijgt een club (of een nieuwe divisie) die nu instapt? In de eerste zes speelrondes gewoon het hele programma: de liga
     plant dan zo nodig speeldagen bij. Daarna speelt hij mee in de rondes die er nog zijn. Met een heel programma duurde het seizoen voor
     iedereen weken langer: wie op 1 februari instapte, schoof het begin van seizoen 2 weg */
  pastNog(){ const lg = this.lg; return lg.ronde > 6 ? Math.max(1, (lg.rondes || lg.ronde) - lg.ronde) : Infinity; }
  async zorgRest(div){
    const d = this.lg.divs[div];
    if (!d || Array.isArray(d.rest)) return d;
    const deel = await this.deelnemers(div), P = this.grootte(d), sch = C.schema(P + P % 2), van = Math.max(0, this.lg.ronde - (d.start || 0));
    d.rest = [];
    const eind = Math.min(sch.length, van + this.pastNog());
    for (let r = van; r < eind; r++) sch[r].forEach(([a, b]) => { if (a < P && b < P && deel[a] && deel[b]) d.rest.push([deel[a].id, deel[b].id]); });
    this.vies = true;
    return d;
  }
  /* de speelrondes die nog komen. Per ronde gaan eerst de wedstrijden van de clubs die nog het meest moeten
     spelen (zo raakt een club die later instapt niet achter), verder in de volgorde van de lijst; een club
     speelt hoogstens een keer per ronde. Wie in een ronde geen wedstrijd heeft, is vrij en speelt
     vriendschappelijk. Bij een vers seizoen geeft dit precies het rondeschema. */
  plan(rest){
    if (!rest || !GEHEUGEN.aan) return this.planEcht(rest);
    const m = this.planMem = this.planMem || new WeakMap(); let p = m.get(rest);
    if (!p) m.set(rest, p = this.planEcht(rest)); else if (GEHEUGEN.controle) zelfde("plan", p, this.planEcht(rest));
    GEHEUGEN.raak++; return p.map(r => r.slice());
  }
  /* (snel 4) wie een lijst in rest aanpast in plaats van vervangt, roept dit aan */
  planWeg(rest){ if (rest && this.planMem) this.planMem.delete(rest); }
  planEcht(rest){
    let over = (rest || []).slice(); const rondes = [];
    while (over.length){
      const last = {};
      over.forEach(w => { last[w[0]] = (last[w[0]] || 0) + 1; last[w[1]] = (last[w[1]] || 0) + 1; });
      const volg = over.map((w, i) => ({ w, i, s: last[w[0]] + last[w[1]] })).sort((x, y) => y.s - x.s || x.i - y.i);
      const bezig = {}, ronde = [];
      volg.forEach(x => { const w = x.w; if (!bezig[w[0]] && !bezig[w[1]]){ bezig[w[0]] = bezig[w[1]] = 1; ronde.push(w); } });
      const gekozen = new Set(ronde);
      over = over.filter(w => !gekozen.has(w));
      rondes.push(ronde.sort((x, y) => over.indexOf(x) - over.indexOf(y)));
    }
    return rondes;
  }
  /* Het schema van een divisie, ronde voor ronde vanaf de eerstvolgende speeldag (v682). Extra speeldagen (een dag die
     geen dinsdag, donderdag of zaterdag is) zijn er voor de divisie met de meeste wedstrijden. Een divisie die zonder die
     dagen ook op tijd klaar is, slaat ze over: op die plek staat een lege ronde. vanaf: het moment waarvan de eerstvolgende
     speeldag telt (in spelen een uur voor nu, zodat de dag van nu meetelt). */
  komend(d, vanaf){
    const lg = this.lg, p = this.plan(d.rest);
    let over = (lg.rondes || 0) - lg.ronde - p.length;
    if (over <= 0 || !p.length) return p;
    const uit = []; let t = C.volgendeWedstrijd(vanaf || Date.now()), i = 0;
    for (let n = 0; n < 200 && i < p.length; n++){
      const wd = (new Date(C.dagVan(t) + "T12:00:00Z").getUTCDay() + 6) % 7;
      if (over > 0 && wd !== 1 && wd !== 3 && wd !== 5){ uit.push([]); over--; }
      else uit.push(p[i++]);
      t = C.volgendeWedstrijd(t + 60000);
    }
    return uit;
  }
  /* (v807) een kleine divisie is veel eerder klaar dan de grootste: met vier clubs en vier computerclubs na 14 van de 30 rondes. Zolang er nog een hele
     ronde langs alle tegenstanders bij past (elk paar een keer), komt die erbij; de ene keer thuis, de volgende keer uit. d.ex telt ze dit seizoen, en zo'n
     wedstrijd heeft een derde waarde: groeit de divisie, dan vervallen er alleen zoveel als nodig is om op tijd klaar te zijn.
     De nieuwe wedstrijden staan achteraan, dus de eerstvolgende ronde blijft zoals hij was. n: zoveel rondes heeft de grootste divisie nog */
  async vulAan(k, n){
    const d = this.lg.divs[k], P = this.grootte(d), half = P + P % 2 - 1; let bij = 0;
    if (P < 4 || !Array.isArray(d.rest) || n - this.plan(d.rest).length < half) return 0;
    const deel = await this.deelnemers(+k), sch = C.schema(P + P % 2);
    while (n - this.plan(d.rest).length >= half && bij < 6){
      const van = (d.ex || 0) % 2 ? half : 0, extra = [];
      for (let i = van; i < van + half; i++) sch[i].forEach(([a, b]) => { if (a < P && b < P && deel[a] && deel[b]) extra.push([deel[a].id, deel[b].id, 1]); });
      if (!extra.length) break;
      d.rest = d.rest.concat(extra); d.ex = (d.ex || 0) + 1; bij++;
    }
    if (bij) this.vies = true;
    if (bij && this.lg.ronde > 0) await this.nieuws(+k, "programma", "De " + C.divNaam(+k) + " speelt extra rondes, tot de andere divisies bijna klaar zijn. Je speelt nog " + (bij === 1 ? "een keer" : telwoord(bij) + " keer") + " tegen elke club.");
    return bij;
  }
  /* het seizoen duurt tot de divisie met de meeste wedstrijden klaar is */
  async werkRondes(){
    let n = 0; const ks = Object.keys(this.lg.divs).filter(k => this.lg.divs[k].clubs.length);
    for (const k of ks){
      const d = await this.zorgRest(+k);
      n = Math.max(n, this.plan(d.rest).length);
    }
    for (const k of ks) if (await this.vulAan(k, n)) n = Math.max(n, this.plan(this.lg.divs[k].rest).length);
    this.lg.rondes = this.lg.ronde + n;
    await this.planExtra(n);
  }
  /* Past de rest van het seizoen niet meer voor de dag waarop het klaar moet zijn (C.SEIZOENKLAAR), dan komen er speeldagen bij:
     zoveel als er tekortkomen voor de speelrondes en de dag van de play-offs. Een dag die eenmaal gepland is, blijft staan */
  async planExtra(over){
    const lg = this.lg, tot = C.SEIZOENKLAAR[lg.seizoen], nu = Date.now();
    C.zetExtra(lg.extra);
    if (!tot || !over || C.dagVan(nu) >= tot) return;
    /* staat er nog een speelronde open die net had moeten beginnen, dan eerst die spelen: anders telt hij als tekort */
    if (C.netGeweest(nu) && lg.dagen.indexOf(C.dagVan(nu - 3600000)) < 0) return;
    const nodig = over + (Object.keys(lg.divs).filter(k => lg.divs[k].clubs.length).length > 1 && !this.krimp() ? 1 : 0);
    const erbij = C.extraErbij(nu, nodig, tot);
    if (!erbij.length) return;
    lg.extra = (lg.extra || []).concat(erbij).sort(); C.zetExtra(lg.extra);
    await this.ctx.storage.setAlarm(this.volgendAlarm(nu)); await this.bewaarLiga();
  }
  rondes(){ return this.lg.rondes || R.rondes; }
  /* een kort kenmerk van alles waarvoor een open pagina opnieuw moet ophalen: een gespeelde speelronde,
     bekerronde of Kerstbekerronde, de loting, en uitnodigingen en oefenwedstrijden van deze club */
  stempel(id){
    const lg = this.lg, b = lg.beker, k = lg.kerst, d = C.dagVan(Date.now()), vz = (lg.verzoek || {})[id], oe = (lg.oefen || {})[id];
    return [lg.seizoen, lg.ronde, (lg.bekerDagen || []).length, b ? b.nr + ":" + b.rondes.length + (b.klaar ? "k" : "") : "",
      k ? k.v + ":" + Object.keys(k.gespeeld || {}).length + ":" + (k.ko || []).length + (k.klaar ? "k" : "") : "",
      ((lg.uitn || {})[id] || []).filter(x => x.d === d).map(x => x.code).join(","),
      vz ? vz.d + ":" + vz.naar + ":" + vz.status : "", oe ? oe.d + ":" + (oe.n || 1) + ":" + (oe.sleutel || "") : "",
      /* v676: ook een bod of antwoord op een voorstel, een huur die begint of eindigt, een melding van de liga (overboden,
         speler terug, voorspelling) en wat de beheerder instelt. De pagina haalt dan binnen een halve minuut alles opnieuw op. */
      (lg.vs || []).filter(x => x.van === id || x.naar === id).map(x => x.id + x.status + (x.tegen || 0)).join(","),
      (lg.huur || []).filter(h => h.van === id || h.naar === id).length, (this.meldTel && this.meldTel[id]) || 0,
      C.hash(JSON.stringify(lg.inst || 0))].concat(lg.lente ? ["le" + lg.lente.t + ":" + lg.lente.stappen.filter(x => x.klaar).length] : [], elfMerk(lg, Date.now())).join("|");
  }
  /* een oefenwedstrijd spelen: A thuis. Bewaart de wedstrijd en voor beide (echte) clubs wat er vandaag
     gespeeld is; geeft [voor A, voor B] terug, of alleen die voor A tegen een computerclub. */
  async speelOefen(A, B, nu, bij){
    const lg = this.lg, vandaag = C.dagVan(nu), sleutel = willekeur(10);
    [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = c.bot ? 95 : C.fitNu(s, nu); }));
    /* bij gelijkspel (bij): "verlenging" (en daarna strafschoppen), "strafschoppen", of gewoon gelijk */
    const sim = speel(A, B, C.hash("oefen:" + A.id + ":" + nu), R.thuisVoordeel(A.stadion || 1), { verlenging: bij === "verlenging" });
    if (bij && sim.score[0] === sim.score[1]) sim.pens = strafschoppen(A, B, C.hash("oefenpens:" + A.id + ":" + nu));
    delete sim.gespeeld;
    await this.ctx.storage.put("owed:" + sleutel, { oefen: true, dag: "oefen-" + vandaag, div: 0, ronde: 0, gespeeld: nu, thuis: kopVan(A), uit: kopVan(B), sim });
    /* oefenwedstrijden van eerdere dagen en hun herhalingen opruimen */
    for (const id of Object.keys(lg.oefen)) if (lg.oefen[id].d !== vandaag){ for (const k of [lg.oefen[id].sleutel].concat(lg.oefen[id].eerder || [])) await this.ctx.storage.delete("owed:" + k); delete lg.oefen[id]; }
    Object.keys(lg.verzoek).forEach(k => { if (lg.verzoek[k].d !== vandaag || k === A.id || k === B.id) delete lg.verzoek[k]; });
    Object.keys(lg.uitn).forEach(k => { lg.uitn[k] = lg.uitn[k].filter(x => x.d === vandaag && x.van !== A.id && x.van !== B.id); if (!lg.uitn[k].length || k === A.id || k === B.id) delete lg.uitn[k]; });
    /* n: de hoeveelste oefenwedstrijd vandaag; eerder: de sleutels van de eerdere, om morgen op te ruimen */
    const vorig = id => lg.oefen[id] && lg.oefen[id].d === vandaag ? lg.oefen[id] : null;
    /* (v609) de eerdere oefenwedstrijd van vandaag gaat mee, zodat een club ze allebei kan terugkijken */
    const kaal = v => { const k = Object.assign({}, v); delete k.vorige; delete k.eerder; return k; };
    const s = sim.score, ps = sim.pens ? sim.pens.stand : null, uit = (z) => { const v = vorig((z ? B : A).id); return { d: vandaag, t: nu, sleutel, tegen: (z ? A : B).naam, voor: s[z], tegenGoals: s[1 - z], u: s[z] > s[1 - z] ? "w" : s[z] < s[1 - z] ? "v" : ps ? (ps[z] > ps[1 - z] ? "w" : "v") : "g", pens: ps ? [ps[z], ps[1 - z]] : null, verl: !!sim.verlengd, thuis: !z, n: v ? (v.n || 1) + 1 : 1, eerder: v ? (v.eerder || []).concat(v.sleutel) : [], vorige: v ? kaal(v) : null }; };
    lg.oefen[A.id] = uit(0);
    if (!B.bot) lg.oefen[B.id] = uit(1);
    await this.bewaarLiga();
    return B.bot ? lg.oefen[A.id] : [lg.oefen[A.id], lg.oefen[B.id]];
  }
  /* De legende van vandaag: elke dag een andere, in een vaste volgorde per seizoen, en nooit een die al bij een club
     speelt. Wie hem koopt, heeft hem; daarna staat er "verkocht" tot morgen. */
  async legendeNu(){
    const lg = this.lg, vandaag = C.dagVan(Date.now());
    if (lg.legende && lg.legende.dag === vandaag) return lg.legende;
    await this.laadEig();
    const lijst = C.LEGENDES.filter(l => !this.eig[l[0]]);
    if (!lijst.length){ lg.legende = { dag: vandaag, geen: true }; return lg.legende; }
    /* een vaste legende op een dag (v692): de eerste uit het rijtje die nog bij geen club speelt; anders het gewone rooster */
    const vastL = (LEGENDEDAG[vandaag] || []).map(n => lijst.find(x => x[0] === n)).filter(Boolean)[0];
    const l = vastL || lijst[C.hash("legende:" + vandaag) % lijst.length];
    lg.legende = { dag: vandaag, id: "L" + willekeur(7), naam: l[0], rol: l[1], pos: C.ROLLEN[l[1]][1], kw: l[2], prijs: l[3] || C.legendePrijs(l[2]) };
    this.vies = true;
    return lg.legende;
  }
  /* (v719) Pupil van de week. Maandag tot vrijdag 12.00 (Nederlandse tijd) een groot talent onder de hamer voor divisie 1 t/m 3.
     Elke club biedt een keer en ziet de andere biedingen niet; het hoogste bod wint, bij gelijk het eerste.
     lg.pupil = { week (maandag), id, naam, rol, pos, kw, pot, start, eind, bod: { clubId: { b, n, d, t } }, klaar, winnaar } */
  pupilWeek(nu){ const d = C.dagVan(nu), wd = new Date(d + "T12:00:00Z").getUTCDay(); return new Date(Date.parse(d + "T12:00:00Z") - ((wd + 6) % 7) * 864e5).toISOString().slice(0, 10); }
  async pupilNu(nu){
    const lg = this.lg, week = this.pupilWeek(nu);
    if (lg.pupil && lg.pupil.week === week) return lg.pupil;
    const vr = new Date(Date.parse(week + "T12:00:00Z") + 4 * 864e5).toISOString().slice(0, 10), x = Date.parse(vr + "T12:00:00Z"), eind = x - C.verschil(x);
    /* geen nieuwe pupil in een vakantie of als de week bijna om is; de vorige blijft dan zichtbaar met de uitslag */
    if (week < pupilVanaf() || C.vakantieVan(nu) || C.vakantieVan(eind) || eind - nu < 2 * 3600000) return lg.pupil || null;
    await this.laadEig();
    const r = C.rng(C.hash("pupil:" + week)), rol = MARKT[Math.floor(r() * MARKT.length)];
    const kw = PUPIL.kwVan + Math.floor(r() * (PUPIL.kwTot - PUPIL.kwVan + 1)), pot = PUPIL.potVan + Math.floor(r() * (PUPIL.potTot - PUPIL.potVan + 1));
    const k = this.geefNaam(rol, kw, "pupil", "pupil:" + week);
    lg.pupil = { week, id: "P" + willekeur(7), naam: k.naam, rol: k.rol, pos: C.ROLLEN[k.rol][1], kw, pot, start: PUPIL.min, eind, bod: {}, klaar: false, winnaar: null };
    await this.bewaarEig(); await this.bewaarLiga();
    return lg.pupil;
  }
  /* wat een club van de pupil ziet: niet de biedingen van anderen, alleen hoeveel clubs boden */
  pupilVoor(p, id){
    if (!p) return null;
    const mijn = p.bod[id];
    return { id: p.id, week: p.week, naam: p.naam, rol: p.rol, pos: p.pos, kw: p.kw, pot: p.pot, start: p.start, eind: p.eind, n: Object.keys(p.bod).length, mijn: mijn ? mijn.b : 0, klaar: !!p.klaar, divMax: PUPIL.divMax,
      winnaar: p.klaar && p.winnaar ? { club: p.winnaar.n, div: p.winnaar.d, bedrag: p.winnaar.b, jij: p.winnaar.id === id } : null };
  }
  async sluitPupil(){
    const p = this.lg.pupil, nu = Date.now();
    if (!p || p.klaar || nu < p.eind) return;
    p.klaar = true;
    const rij = Object.keys(p.bod).map(id => Object.assign({ id }, p.bod[id])).sort((a, b) => b.b - a.b || a.t - b.t);
    await this.laadEig();
    if (rij.length){
      const w = rij[0];
      p.winnaar = { id: w.id, n: w.n, d: w.d, b: w.b };
      await this.naamNaar(p.naam, w.id, "pupil");
      await this.meld(w.id, { s: "gewonnen", veiling: "P" + p.week, bedrag: w.b, pupil: 1, speler: { id: "s" + willekeur(7), naam: p.naam, rol: p.rol, pos: p.pos, kw: p.kw, jeugd: true, pot: p.pot } });
      for (const x of rij.slice(1)) await this.meld(x.id, { s: "overboden", veiling: "P" + p.week, bedrag: x.b, naam: p.naam, door: w.n, pupil: 1 });
      await this.nieuwsOveral("transfer", w.n + " wint de Pupil van de week: " + p.naam + " (kwaliteit " + p.kw + ", kan " + p.pot + " worden) voor " + w.b + " munten. Er boden " + rij.length + (rij.length === 1 ? " club" : " clubs") + ".");
      if (C.updateAan("2.2")) try { await this.krantOveral(Object.assign({ ronde: this.lg.ronde, dag: C.dagVan(nu) }, schrijfVeiling({ wat: "Pupil van de week", club: w.n, naam: p.naam, kw: p.kw, pot: p.pot, prijs: w.b, bieders: rij.length, tweede: rij[1] && rij[1].b }))); } catch (e){}
      await this.trfErbij(w.d, w.id, { naam: p.naam, kw: p.kw, bod: w.b, club: w.n, soort: "veiling" });
    } else if (this.eig[p.naam] === "pupil") await this.naamVrij(p.naam, "pupil");
    await this.bewaarEig(); await this.bewaarLiga();
  }
  /* (v722) De prijsindex: wat clubs op veilingen echt betalen, gedeeld door de waarde (voortschrijdend, nooit onder 1).
     De prijsband voor transfers tussen divisies beweegt hiermee mee: is iedereen rijk, dan is een koopje geen koopje meer. */
  prijsIdx(){ return Math.max(1, Math.min(2.5, this.lg.prijsIdx || 1)); }
  prijsIdxBij(r){ if (r > 0){ this.lg.prijsIdx = Math.round(Math.max(0.6, Math.min(2.5, 0.85 * (this.lg.prijsIdx || 1) + 0.15 * r)) * 100) / 100; this.vies = true; } }
  /* (v722) Topper van de week: per divisie een topspeler met geheim bod, maandag tot vrijdag 15.00 (Nederlandse tijd).
     Elke club biedt een keer; het hoogste bod wint, bij gelijk het eerste. lg.topper[div] = zoals lg.pupil. */
  async topperNu(div, nu){
    const lg = this.lg, week = this.pupilWeek(nu); lg.topper = lg.topper || {};
    const oud = lg.topper[div] || null, d = lg.divs[div];
    if ((oud && oud.week === week) || !d) return oud;
    const vr = new Date(Date.parse(week + "T12:00:00Z") + 4 * 864e5).toISOString().slice(0, 10), x = Date.parse(vr + "T" + TOPPER.eindUur + ":00:00Z"), eind = x - C.verschil(x);
    if (week < TOPPER.vanaf || C.vakantieVan(nu) || C.vakantieVan(eind) || eind - nu < 2 * 3600000) return oud;
    await this.laadEig();
    const r = C.rng(C.hash("topper:" + div + ":" + week)), rol = MARKT[Math.floor(r() * MARKT.length)], vast = TOPPER.kw[div];
    const kw = vast ? vast[0] + Math.floor(r() * (vast[1] - vast[0] + 1)) : Math.min(TOPPER.max, Math.round(await this.gemKw(div)) + TOPPER.boven[0] + Math.floor(r() * (TOPPER.boven[1] - TOPPER.boven[0] + 1)));
    const k = this.geefNaam(rol, kw, "topper:" + div, "topper:" + div + ":" + week);
    lg.topper[div] = { week, div, id: "T" + willekeur(7), naam: k.naam, rol: k.rol, pos: C.ROLLEN[k.rol][1], kw, start: Math.max(50, Math.round(C.waarde(kw) * TOPPER.start / 10) * 10), eind, bod: {}, klaar: false, winnaar: null };
    await this.bewaarEig(); await this.bewaarLiga();
    return lg.topper[div];
  }
  topperVoor(p, id){
    if (!p) return null;
    const mijn = p.bod[id];
    return { id: p.id, week: p.week, naam: p.naam, rol: p.rol, pos: p.pos, kw: p.kw, waarde: C.waarde(p.kw), start: p.start, eind: p.eind, n: Object.keys(p.bod).length, mijn: mijn ? mijn.b : 0, klaar: !!p.klaar,
      winnaar: p.klaar && p.winnaar ? { club: p.winnaar.n, bedrag: p.winnaar.b, jij: p.winnaar.id === id } : null };
  }
  async sluitTopper(div){
    const p = this.lg.topper && this.lg.topper[div], nu = Date.now();
    if (!p || p.klaar || nu < p.eind) return;
    p.klaar = true;
    const rij = Object.keys(p.bod).map(id => Object.assign({ id }, p.bod[id])).sort((a, b) => b.b - a.b || a.t - b.t), sleutel = "T" + div + ":" + p.week;
    await this.laadEig();
    if (rij.length){
      const w = rij[0];
      p.winnaar = { id: w.id, n: w.n, b: w.b };
      await this.naamNaar(p.naam, w.id, "topper:" + div);
      await this.meld(w.id, { s: "gewonnen", veiling: sleutel, bedrag: w.b, topper: 1, speler: { id: "s" + willekeur(7), naam: p.naam, rol: p.rol, pos: p.pos, kw: p.kw } });
      for (const x of rij.slice(1)) await this.meld(x.id, { s: "overboden", veiling: sleutel, bedrag: x.b, naam: p.naam, door: w.n, topper: 1 });
      await this.nieuws(div, "transfer", w.n + " wint de Topper van de week: " + p.naam + " (kwaliteit " + p.kw + ") voor " + w.b + " munten. Er boden " + rij.length + (rij.length === 1 ? " club" : " clubs") + ".");
      if (C.updateAan("2.2")) try { await this.krant(div, [Object.assign({ ronde: this.lg.ronde, dag: C.dagVan(Date.now()) }, schrijfVeiling({ wat: "Topper van de week", club: w.n, naam: p.naam, kw: p.kw, prijs: w.b, bieders: rij.length, tweede: rij[1] && rij[1].b }))]); } catch (e){}
      await this.trfErbij(div, w.id, { naam: p.naam, kw: p.kw, bod: w.b, club: w.n, soort: "veiling" });
      this.prijsIdxBij(w.b / C.waarde(p.kw));
    } else if (this.eig[p.naam] === "topper:" + div) await this.naamVrij(p.naam, "topper:" + div);
    await this.bewaarEig(); await this.bewaarLiga();
  }
  /* (v722) het economie-overzicht voor de docent: per divisie wat clubs hebben, verdienen en uitgeven. Alleen clubs die sinds
     v722 iets bewaard hebben tellen mee. Een keer per dag komt er een regel bij in het logboek (ecolog, 90 dagen). */
  async ecoOverzicht(){
    const lg = this.lg, wk = this.pupilWeek(Date.now()), divs = [], alle = [];
    const med = (a, q) => a.length ? a[Math.min(a.length - 1, Math.floor(q * a.length))] : 0;
    for (const k of Object.keys(lg.divs).map(Number).sort((a, b) => a - b)){
      const ids = lg.divs[k].clubs || [], es = [];
      for (let i = 0; i < ids.length; i += 100){ const m = await this.ctx.storage.get(ids.slice(i, i + 100).map(id => "eco:" + id)); m.forEach(e => { if (e) es.push(e); }); }
      if (!es.length) continue;
      const ms = es.map(e => e.m).sort((a, b) => a - b), som = (f) => es.reduce((a, e) => a + (f(e) || 0), 0);
      divs.push({ div: k, naam: C.divNaam(k), n: es.length, clubs: ids.length, med: med(ms, 0.5), p90: med(ms, 0.9), max: ms[ms.length - 1], gem: Math.round(som(e => e.m) / es.length), som: som(e => e.m),
        in: som(e => e.w === wk ? e.in : 0), uit: som(e => e.w === wk ? e.uit : 0), vin: som(e => e.w === wk ? e.vin : e.in), vuit: som(e => e.w === wk ? e.vuit : e.uit), sal: som(e => e.sal), sw: som(e => e.sw),
        st: Math.round(10 * som(e => e.st) / es.length) / 10, cx: Math.round(10 * som(e => e.cx) / es.length) / 10 });
      es.forEach(e => alle.push(e.m));
    }
    alle.sort((a, b) => a - b);
    const tot = { n: alle.length, med: med(alle, 0.5), p90: med(alle, 0.9), max: alle.length ? alle[alle.length - 1] : 0, som: alle.reduce((a, x) => a + x, 0) };
    const dag = C.dagVan(Date.now()), log = (await this.ctx.storage.get("ecolog")) || [];
    if (tot.n && (!log.length || log[log.length - 1].d !== dag)){ log.push({ d: dag, n: tot.n, med: tot.med, p90: tot.p90, som: tot.som }); await this.ctx.storage.put("ecolog", log.slice(-90)); }
    return { week: wk, idx: this.prijsIdx(), salaris: R.salaris, salarisVanaf: R.salarisVanaf, tot, divs, log: log.slice(-90) };
  }
  /* Divisienieuws: korte berichten die de server zelf schrijft uit wat er gebeurt (nooit vrije tekst van
     leerlingen; club- en spelersnamen zijn al door het naamfilter). Per divisie de laatste 40. */
  /* eenmalig: een krant van de laatst gespeelde ronde, voor een divisie die nog geen krant heeft
     (de krant kwam er pas na die ronde bij). Schrijft uit de bewaarde wedstrijden. */
  async krantTerug(div){
    const lg = this.lg, d = lg.divs[div];
    if (!d || !lg.dagen.length || (d.krantTerug && d.krantTerug >= 2)) return;
    const eerder = d.krantTerug === 1;
    d.krantTerug = 2; this.vies = true;
    const bestaand = (await this.ctx.storage.get("krant:" + div)) || [];
    /* alleen opnieuw als er nog maar een editie (een speeldag) in staat */
    if (bestaand.length && !(eerder && bestaand.every(a => a.dag && a.dag === bestaand[0].dag))) return;
    /* de laatste speeldag waarop deze divisie echt speelde */
    let dag = "", ov = null;
    for (let i = lg.dagen.length - 1; i >= 0 && !ov; i--){ const x = await this.ctx.storage.get("uit:" + lg.dagen[i] + ":" + div); if (x && x.wedstrijden && x.wedstrijden.length){ dag = lg.dagen[i]; ov = x; } }
    if (!ov || !ov.wedstrijden || !ov.wedstrijden.length) return;
    const verslagen = [];
    for (const w of ov.wedstrijden){
      const wd = await this.ctx.storage.get("wed:" + dag + ":" + div + ":" + w.m);
      if (wd && wd.sim) verslagen.push({ A: Object.assign({ id: wd.ids[0] }, wd.thuis), B: Object.assign({ id: wd.ids[1] }, wd.uit), sim: wd.sim, mi: w.m });
    }
    if (!verslagen.length) return;
    const deel = await this.deelnemers(div), punt = c => ((c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0()).p;
    const stand = deel.slice().sort(this.standSort(d)).map(c => ({ naam: c.naam, p: punt(c) }));
    const plek = {}; deel.slice().sort(this.standSort(d)).forEach((c, i) => { plek[c.id] = i + 1; });
    const echt = verslagen.filter(v => !v.A.bot || !v.B.bot), kandidaat = (echt.length ? echt : verslagen).slice().sort((x, y) => ((plek[x.A.id] || 9) + (plek[x.B.id] || 9)) - ((plek[y.A.id] || 9) + (plek[y.B.id] || 9)));
    const art = [];
    { const v = kandidaat[0]; art.push(Object.assign(schrijfVerslag(v.A, v.B, v.sim, { plek }, C.hash(dag + ":krant:" + div)), { wed: { dag, div, m: v.mi } })); }
    const druk = verslagen.filter(v => v !== kandidaat[0] && (!v.A.bot || !v.B.bot)).sort((x, y) => (y.sim.score[0] + y.sim.score[1]) - (x.sim.score[0] + x.sim.score[1]))[0];
    if (druk && druk.sim.score[0] + druk.sim.score[1] >= 5) art.push(Object.assign(schrijfVerslag(druk.A, druk.B, druk.sim, { plek }, C.hash(dag + ":krant2:" + div)), { wed: { dag, div, m: druk.mi } }));
    const sc = await this.ctx.storage.get("sc:" + div), top = sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst).sort((x, y) => y.g - x.g)[0] : null;
    art.push(schrijfOverzicht(div, ov.ronde, ov.wedstrijden, stand, top, C.hash(dag + ":overzicht:" + div)));
    if (bestaand.length) await this.ctx.storage.delete("krant:" + div);
    await this.krant(div, art.map(a => Object.assign({ ronde: ov.ronde, dag, terug: true }, a)));
  }
  /* eenmalig per divisie (v544): de bestaande krant in de nieuwe stijl. De verslagen opnieuw geschreven uit de
     bewaarde wedstrijden, met de stand en de vorm van toen; cijfers en een vooruitblik bij de laatste ronde;
     de vorm per club en de posities voor het elftal van de week bijgevuld. */
  async krantNieuw(div){
    const lg = this.lg, d = lg.divs[div];
    if (!d || d.krantNieuw >= 2) return;
    d.krantNieuw = 2; this.vies = true;
    try {
      const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || [];
      /* de geschiedenis van dit seizoen uit de bewaarde uitslagen, per naam */
      const st = {}, vorm = {}, snap = {}, rondeDag = {};
      const sorteer = () => Object.keys(st).sort((a, b) => st[b].p - st[a].p || (st[b].dv - st[b].dt) - (st[a].dv - st[a].dt) || st[b].dv - st[a].dv);
      const plekNu = () => { const p = {}; sorteer().forEach((n, i) => { p[n] = i + 1; }); return p; };
      let vorige = 0, laatsteDag = "";
      for (const dag of lg.dagen){
        const x = await this.ctx.storage.get("uit:" + dag + ":" + div);
        if (!x || !x.wedstrijden || !x.wedstrijden.length) continue;
        if (x.ronde <= vorige){ for (const k of Object.keys(st)) delete st[k]; for (const k of Object.keys(vorm)) delete vorm[k]; for (const k of Object.keys(snap)) delete snap[k]; }
        vorige = x.ronde;
        const voor = plekNu();
        x.wedstrijden.forEach(w => [[w.t, w.s[0], w.s[1]], [w.u, w.s[1], w.s[0]]].forEach(([n, v, t]) => {
          const s = st[n] = st[n] || { p: 0, dv: 0, dt: 0, g: 0 }, u = v > t ? "w" : v === t ? "g" : "v";
          s.p += u === "w" ? 3 : u === "g" ? 1 : 0; s.dv += v; s.dt += t; s.g++;
          vorm[n] = ((vorm[n] || "") + u).slice(-6);
        }));
        snap[dag] = { voor, na: plekNu(), vorm: Object.assign({}, vorm), st: JSON.parse(JSON.stringify(st)), x };
        rondeDag[x.ronde] = dag; laatsteDag = dag;
      }
      const opId = (A, B, m) => { const o = {}; if (m[A.naam]) o[A.id] = m[A.naam]; if (m[B.naam]) o[B.id] = m[B.naam]; return o; };
      /* 1. de verslagen opnieuw schrijven */
      for (const a of l){
        if (a.soort !== "verslag" || !a.wed || a.wed.div !== div || !snap[a.dag]) continue;
        const wd = await this.ctx.storage.get("wed:" + a.wed.dag + ":" + a.wed.div + ":" + a.wed.m);
        if (!wd || !wd.sim || !wd.ids || wd.beker) continue;
        const A = Object.assign({ id: wd.ids[0] }, wd.thuis), B = Object.assign({ id: wd.ids[1] }, wd.uit), s = snap[a.dag];
        const n = schrijfVerslag(A, B, wd.sim, { plek: opId(A, B, s.voor), plekNa: opId(A, B, s.na), vorm: opId(A, B, s.vorm) }, C.hash(a.dag + ":krant:" + div + ":" + a.wed.m));
        if (a.derby) n.kop = "Derby: " + n.kop;
        ["kop", "intro", "tekst", "clubs", "score", "film", "foto"].forEach(k => { if (n[k] !== undefined) a[k] = n[k]; else delete a[k]; });
      }
      /* 2. cijfers en een vooruitblik bij de laatste ronde (alleen als die er nog niet zijn) */
      const ov = l.findIndex(a => a.soort === "overzicht");
      const s = snap[laatsteDag];
      if (ov >= 0 && s && l[ov].dag === laatsteDag && !l.some(a => a.soort === "cijfers" || a.soort === "voorbeschouwing")){
        const extra = [], verslagen = [];
        for (const w of s.x.wedstrijden){ const wd = await this.ctx.storage.get("wed:" + laatsteDag + ":" + div + ":" + w.m); if (wd && wd.sim) verslagen.push({ A: { naam: wd.thuis.naam }, B: { naam: wd.uit.naam }, sim: wd.sim }); }
        /* de echte stand van nu (na de laatste ronde); de plek ervoor uit de geschiedenis */
        const deel = await this.deelnemers(div), perId = {}; deel.forEach(c => { perId[c.id] = c; });
        const stc = c => (c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0();
        const naSort = deel.slice().sort(this.standSort(d)), plekNa = {}, plekVoor = {};
        naSort.forEach((c, i) => { plekNa[c.id] = i + 1; if (s.voor[c.naam]) plekVoor[c.id] = s.voor[c.naam]; });
        extra.push(cijfersVan(verslagen, naSort.map(c => { const x = stc(c); return { id: c.id, naam: c.naam, dv: x.dv, dt: x.dt, g: x.w + x.g + x.v }; }), plekVoor, plekNa, s.x.ronde));
        if (s.x.ronde === lg.ronde && lg.ronde < this.rondes() && d.rest){
          const volgend = (this.komend(d)[0] || []).map(w => [perId[w[0]], perId[w[1]]]).filter(x => x[0] && x[1]);
          if (volgend.length){
            const pl = c => plekNa[c.id] || 99;
            const isDv = x => (x[0].rivaal && x[0].rivaal === x[1].id) || (x[1].rivaal && x[1].rivaal === x[0].id) ? 1 : 0;
            const echtV = volgend.filter(x => !x[0].bot || !x[1].bot), vt = (echtV.length ? echtV : volgend).slice().sort((x, y) => isDv(y) - isDv(x) || (pl(x[0]) + pl(x[1])) - (pl(y[0]) + pl(y[1])))[0];
            const om = C.volgendeWedstrijd(Date.now()), dg = new Date(C.dagVan(om) + "T12:00:00Z");
            const sc = await this.ctx.storage.get("sc:" + div), scorers = {};
            (sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst) : []).forEach(x => { if (x.g && (!scorers[x.club] || x.g > scorers[x.club].g)) scorers[x.club] = x; });
            const wanneer = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"][dg.getUTCDay()] + " " + dg.getUTCDate() + " " + ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"][dg.getUTCMonth()] + " om 12.00";
            const A = vt[0], B = vt[1], vm = c => (d.vorm || {})[c.id] || s.vorm[c.naam] || "";
            extra.push(schrijfVoorbeschouwing(A, B, { plek: { [A.id]: pl(A), [B.id]: pl(B) }, vorm: { [A.id]: vm(A), [B.id]: vm(B) }, punten: { [A.id]: stc(A).p, [B.id]: stc(B).p }, scorers, derby: !!isDv(vt), wanneer, om }, C.hash(laatsteDag + ":vooruit:" + div)));
          }
          /* de vorm per club voor de volgende verslagen */
          d.vorm = d.vorm || {};
          deel.forEach(c => { if (!d.vorm[c.id] && s.vorm[c.naam]) d.vorm[c.id] = s.vorm[c.naam]; });
        }
        const t0 = l[ov].t || Date.now();
        l.splice(ov + 1, 0, ...extra.map((a, i) => Object.assign({ t: t0 - 1 - i, id: willekeur(8), ronde: s.x.ronde, dag: laatsteDag }, a)));
      }
      await this.ctx.storage.put(sl, l.slice(0, 40));
      /* 3. elftal van de week: posities en kleuren bijvullen voor de spelers van deze week */
      const svwSl = "svw:" + div, svw = await this.ctx.storage.get(svwSl);
      if (svw && svw.spelers){
        const zonder = new Set(Object.keys(svw.spelers).filter(k => !svw.spelers[k].pos));
        for (const dag of Object.keys(snap)){
          if (weekVan(dag.slice(0, 10)) !== svw.week) continue;
          for (const w of snap[dag].x.wedstrijden){
            const wd = await this.ctx.storage.get("wed:" + dag + ":" + div + ":" + w.m);
            if (!wd || !wd.sim || !wd.sim.elf) continue;
            [wd.thuis, wd.uit].forEach((c, k) => (wd.sim.elf[k] || []).forEach(sp => {
              const key = sp.naam + "|" + c.naam, r = svw.spelers[key]; if (!r || !zonder.has(key)) return;
              r.pos = r.pos || sp.pos; r.k1 = c.k1; r.k2 = c.k2;
              if (wd.sim.score[1 - k] === 0 && (sp.pos === "KEE" || sp.pos === "VER")) r.cs = (r.cs || 0) + 1;
            }));
          }
        }
        await this.ctx.storage.put(svwSl, svw);
      }
    } catch (e){}
  }
  /* eenmalig per divisie: artikelen van voor het beeld krijgen alsnog een filmpje, foto of scorebord */
  async krantBeeld(div){
    const d = this.lg.divs[div];
    if (!d || d.krantBeeld) return;
    d.krantBeeld = 1; this.vies = true;
    const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || [];
    let anders = false;
    for (const a of l){
      try {
        if (a.soort === "verslag" && a.wed && !a.film && !a.foto){
          const wd = await this.ctx.storage.get("wed:" + a.wed.dag + ":" + a.wed.div + ":" + a.wed.m);
          if (wd && wd.sim){ Object.assign(a, verslagBeeld(wd.sim)); anders = true; }
        } else if (a.soort === "overzicht" && !a.bord && a.dag){
          const ov = await this.ctx.storage.get("uit:" + a.dag + ":" + div);
          if (ov && ov.wedstrijden){ a.bord = ov.wedstrijden.slice(0, 8).map(w => ({ t: w.t, u: w.u, s: w.s })); anders = true; }
        }
      } catch (e){}
    }
    if (anders) await this.ctx.storage.put(sl, l);
  }
  /* de krant na een bekerronde, per divisie: een verslag van de mooiste wedstrijd met een club uit die divisie
     (bij de finale voor iedereen de finale) en het overzicht met wie er uit die divisie doorgaat en tegen wie */
  async bekerKrant(dag, beker, rondeNaam, weds, uitslagen, winnaar, volgende, volgendeNaam, zaad, alleen){
    const lg = this.lg, divVan = {};
    Object.keys(lg.divs).forEach(k => lg.divs[k].clubs.forEach(id => { divVan[id] = +k; }));
    const naamVan = {};
    for (const w of weds){ naamVan[w.A.id] = w.A.naam; naamVan[w.B.id] = w.B.naam; }
    for (const p of volgende || []) for (const id of [p.a, p.b]) if (id && !naamVan[id]){ const sn = await this.ctx.storage.get("snap:" + id); naamVan[id] = sn ? sn.naam : ""; }
    const finale = weds.length === 1 && /^finale/.test(weds[0].rondeNaam || rondeNaam);
    /* de stand in de competitie van elke club die meedeed, voor de verhalen in het verslag */
    const comp = {};
    try {
      for (const k of Object.keys(lg.divs)){
        const d = lg.divs[k], ids = new Set();
        weds.forEach(w => [w.A.id, w.B.id].forEach(id => { if (divVan[id] === +k) ids.add(id); }));
        if (!ids.size) continue;
        const srt = (await this.deelnemers(+k)).slice().sort(this.standSort(d));
        srt.forEach((c, i) => { if (!ids.has(c.id)) return; const st = (c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0(); comp[c.id] = { plek: i + 1, n: srt.length, p: st.p, g: st.w + st.g + st.v, vorm: (d.vorm || {})[c.id] || "", div: +k }; });
      }
    } catch (e){}
    const rub = alleen ? [] : bekerRub(weds, beker, dag, await this.ctx.storage.get("krant:" + Object.keys(lg.divs)[0]));
    for (const k of Object.keys(lg.divs)){
      const div = +k, hier = lg.divs[k].clubs;
      if (!hier.length || (alleen && div !== alleen)) continue;
      const art = [];
      if (winnaar) art.push(Object.assign({ dag }, schrijfBeker(beker, rondeNaam, uitslagen, winnaar, zaad)));
      /* de mooiste wedstrijd: met clubs uit deze divisie, liefst echte klassen, strafschoppen, spanning of een stunt */
      const punt = w => { const ids = [w.A.id, w.B.id], s = w.sim.score; return ids.filter(id => hier.indexOf(id) >= 0).length * 5 + [w.A, w.B].filter(c => !c.bot).length * 3 + (w.sim.pens ? 3 : 0) + (Math.abs(s[0] - s[1]) <= 1 ? 1 : 0) + (divVan[w.A.id] !== divVan[w.B.id] ? 1 : 0) + (C.hash(dag + ":" + div + ":" + w.m) % 100) / 1000; };
      const kand = finale ? weds : weds.filter(w => hier.indexOf(w.A.id) >= 0 || hier.indexOf(w.B.id) >= 0);
      const best = kand.slice().sort((a, b) => punt(b) - punt(a))[0];
      if (best) try {
        const v = schrijfBekerVerslag(best.A, best.B, best.sim, { div: divVan, comp, beker, rondeNaam: best.rondeNaam || rondeNaam, ko: best.ko !== false, volgendeNaam }, C.hash(dag + ":bv:" + div + ":" + best.m));
        if (C.updateAan("2.2")) try { bekerKop(v, { sim: best.sim, A: best.A, B: best.B }, { ed: C.hash(dag) % 7, oud: (await this.ctx.storage.get("krant:" + div)) || [] }, C); } catch (e){}
        art.push(Object.assign({ dag, wed: { dag, div: 0, m: best.m } }, v));
      } catch (e){}
      if (!winnaar){
        const o = schrijfBeker(beker, rondeNaam, uitslagen, null, zaad + div);
        const eigen = weds.filter(w => hier.indexOf(w.A.id) >= 0 || hier.indexOf(w.B.id) >= 0);
        const door = [], eruit = [];
        eigen.forEach(w => { if (w.ko === false) return; const wk = w.sim.pens ? (w.sim.pens.stand[0] > w.sim.pens.stand[1] ? 0 : 1) : w.sim.score[0] > w.sim.score[1] ? 0 : 1; [w.A, w.B].forEach((c, z) => { if (hier.indexOf(c.id) >= 0) (z === wk ? door : eruit).push(c.naam); }); });
        const lijstje = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0];
        const extra = [];
        if (door.length) extra.push("Uit de " + C.divNaam(div) + " " + (door.length === 1 ? "gaat " : "gaan ") + lijstje(door) + " door.");
        if (eruit.length) extra.push((eruit.length === 1 ? "Uitgeschakeld is " : "Uitgeschakeld zijn ") + lijstje(eruit) + ".");
        const loting = (volgende || []).filter(p => p.a && p.b && (hier.indexOf(p.a) >= 0 || hier.indexOf(p.b) >= 0)).map(p => naamVan[p.a] + " tegen " + naamVan[p.b]);
        if (loting.length && volgendeNaam) extra.push("In de " + volgendeNaam + " speelt " + lijstje(loting) + ".");
        /* de kop en de uitslagen vanuit deze divisie: eerst de eigen clubs, dan de rest */
        const tel = n => ["", "Eén", "Twee", "Drie", "Vier", "Vijf", "Zes", "Zeven", "Acht", "Negen", "Tien", "Elf", "Twaalf", "Dertien", "Veertien", "Vijftien", "Zestien"][n] || String(n);
        if (door.length && volgendeNaam) o.kop = door.length <= 2 ? lijstje(door) + " naar de " + volgendeNaam : tel(door.length) + " clubs uit de " + C.divNaam(div) + " naar de " + volgendeNaam;
        else if (eruit.length && !door.length) o.kop = eruit.length === 1 ? "Einde bekeravontuur voor " + eruit[0] : "Geen club uit de " + C.divNaam(div) + " meer in de " + beker;
        const uitTekst = w => w.A.naam + " - " + w.B.naam + " " + w.sim.score[0] + "-" + w.sim.score[1] + (w.sim.pens ? " (" + w.sim.pens.stand[0] + "-" + w.sim.pens.stand[1] + " ns)" : "");
        const rest = weds.filter(w => eigen.indexOf(w) < 0);
        o.tekst = o.tekst.filter(z => !/^De uitslagen: /.test(z));
        if (eigen.length) extra.push((eigen.length === 1 ? "De uitslag met een club uit de " + C.divNaam(div) + ": " : "De uitslagen met clubs uit de " + C.divNaam(div) + ": ") + eigen.map(uitTekst).join(", ") + ".");
        if (rest.length) extra.push((eigen.length ? "De andere uitslagen: " : "De uitslagen: ") + rest.map(uitTekst).join(", ") + ".");
        if (extra.length) o.tekst = extra.concat(o.tekst);
        o.bord = eigen.concat(weds.filter(w => eigen.indexOf(w) < 0)).slice(0, 8).map(w => ({ t: w.A.naam, u: w.B.naam, s: w.sim.score, p: w.sim.pens ? w.sim.pens.stand : null }));
        art.push(Object.assign({ dag }, o));
      }
      if (alleen) return art;
      await this.krant(div, art.concat(rub.map(a => Object.assign({}, a))));
    }
    return null;
  }
  /* eenmalig per divisie (v553): de oude bekerartikelen van de Klassenbeker in de nieuwe vorm,
     met een verslag van de mooiste wedstrijd en het overzicht vanuit de divisie */
  async bekerKrantOud(div){
    const lg = this.lg, d = lg.divs[div], b = lg.beker;
    if (!d || d.bekerKrant) return;
    d.bekerKrant = 1; this.vies = true;
    if (!b || !b.rondes) return;
    try {
      const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || [];
      let veranderd = false;
      for (let i = l.length - 1; i >= 0; i--){
        const a = l[i];
        if (a.soort !== "beker" || a.beker !== "Klassenbeker" || !a.dag) continue;
        if (l.some(x => x.soort === "verslag" && x.beker && x.dag === a.dag)) continue;
        const ri = b.rondes.findIndex(r => r.some(w => w.dag === a.dag));
        if (ri < 0) continue;
        const ronde = b.rondes[ri], naam = C.bekerRonde(ronde.length * 2, ri), weds = [], uitslagen = [];
        for (const w of ronde){
          if (w.dag !== a.dag || !w.s || !w.a || !w.b || w.walk) continue;
          const wd = await this.ctx.storage.get("wed:" + a.dag + ":0:" + w.m);
          if (!wd || !wd.sim || !wd.ids) continue;
          const A = Object.assign({ id: wd.ids[0] }, wd.thuis), B = Object.assign({ id: wd.ids[1] }, wd.uit);
          weds.push({ A, B, sim: wd.sim, m: w.m, rondeNaam: naam });
          uitslagen.push({ t: A.naam, u: B.naam, s: wd.sim.score, p: wd.sim.pens ? wd.sim.pens.stand : null });
        }
        if (!weds.length) continue;
        const volg = b.rondes[ri + 1] || null;
        const art = await this.bekerKrant(a.dag, "Klassenbeker", naam, weds, uitslagen, a.winnaar || null, volg, volg ? C.bekerRonde(volg.length * 2, ri + 1) : "", C.hash(a.dag + ":bk"), div);
        if (!art || !art.length) continue;
        const t0 = a.t || Date.now();
        l.splice(i, 1, ...art.map((x, j) => Object.assign({ t: t0 - j, id: j ? willekeur(8) : a.id }, x)));
        veranderd = true;
      }
      if (veranderd) await this.ctx.storage.put(sl, l.slice(0, 40));
    } catch (e){}
  }
  /* eenmalig per divisie (v614): de ranglijst van de sterkste elftallen in de krant. Sterkte = het gemiddelde van de basiself. */
  /* (v615) op de achtergrond, en de vlag pas als het artikel er staat: het laden van de krant wacht er niet op, en een
     afgebroken verzoek laat geen vlag zonder artikel achter. Hooguit drie pogingen per keer dat de liga wakker is. */
  async krantSterkte(div){
    const d = this.lg.divs[div], bezig = this.sterkteBezig || (this.sterkteBezig = {}), poging = this.sterktePoging || (this.sterktePoging = {});
    if (!d || d.krantSterkte >= STERKTE_NR || bezig[div] || (poging[div] || 0) >= 3) return;
    bezig[div] = 1; poging[div] = (poging[div] || 0) + 1;
    this.ctx.waitUntil(this.schrijfSterkte(div).catch(e => { console.warn("clubbaas: ranglijst elftallen mislukt", e && e.message); }).then(() => { delete bezig[div]; }));
  }
  async schrijfSterkte(div){
    const lg = this.lg, d = lg.divs[div];
    {
      /* vers van de club zelf: de bewaarde stand loopt achter als er sinds de laatste melding gekocht of getraind is.
         Alle clubs tegelijk, elk hooguit vijf seconden; wie niet antwoordt, telt met zijn bewaarde stand. */
      const vraag = async id => {
        let s = null;
        try {
          const r = await Promise.race([this.env.CLUBBAAS.get(this.env.CLUBBAAS.idFromName("c:" + id)).fetch("https://club/snapnu", { method: "POST", body: "{}" }), new Promise(ok => setTimeout(() => ok(null), 5000))]);
          const v = r ? await r.json() : null;
          if (v && v.id === id && (v.elf || []).length){ s = v; await this.snapZet(id, v); }
        } catch (e){}
        if (!s) s = await this.ctx.storage.get("snap:" + id);
        return s && elfKw(s) > 0 ? { naam: s.naam, k1: s.k1 || "#204ECF", a: Math.round(elfKw(s) * 10) / 10, b: 0 } : null;
      };
      let rijen = (await Promise.all(d.clubs.map(vraag))).filter(Boolean);
      const klaar = async () => { d.krantSterkte = STERKTE_NR; await this.bewaarLiga(); };
      if (rijen.length < 4) return klaar();
      { const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || [], zonder = l.filter(x => !(x.grafiek && x.grafiek.type === "sterkte")); if (zonder.length !== l.length) await this.ctx.storage.put(sl, zonder); }
      rijen.sort((x, y) => y.a - x.a || (x.naam < y.naam ? -1 : 1));
      const n = rijen.length, gem = Math.round(rijen.reduce((t, x) => t + x.a, 0) / n * 10) / 10, kom = x => String(x).replace(".", ","), top = rijen[0], r = C.rng(C.hash("sterkte:" + div + ":" + lg.seizoen));
      const fout = rijen.slice(1).map(x => x.naam); for (let i = fout.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), h = fout[i]; fout[i] = fout[j]; fout[j] = h; }
      const o = [top.naam].concat(fout.slice(0, 3)); for (let i = o.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), h = o[i]; o[i] = o[j]; o[j] = h; }
      rijen = rijen.slice(0, 16);
      await this.krant(div, [{ soort: "grafiek", ronde: lg.ronde, dag: C.dagVan(Date.now()), kop: "Ranglijst: de sterkste elftallen van de " + C.divNaam(div),
        intro: top.naam + " heeft op dit moment het sterkste elftal, met gemiddeld " + kom(top.a) + ".",
        tekst: ["De balk laat zien hoe sterk de elf spelers in de basis gemiddeld zijn. Het gemiddelde van alle clubs in de " + C.divNaam(div) + " is " + kom(gem) + "." + (rijen[2] ? " Achter " + top.naam + " volgen " + rijen[1].naam + " (" + kom(rijen[1].a) + ") en " + rijen[2].naam + " (" + kom(rijen[2].a) + ")." : ""),
          "Een sterk elftal wint niet vanzelf: vorm, opstelling en tactiek tellen ook mee. Sta je lager op deze lijst, dan kun je stijgen door te trainen en slim te kopen op de transfermarkt."],
        grafiek: { type: "sterkte", gem, rijen }, lv: { v: "Welke club heeft het sterkste elftal van de " + C.divNaam(div) + "?", o, g: o.indexOf(top.naam) } }]);
      await klaar();
    }
  }
  /* (v780) eenmalig per divisie per seizoen: welk seizoensdoel koos elke club, en ligt ze op koers? Pas als niemand in de divisie
     zijn doel nog mag kiezen. Net als de ranglijst op de achtergrond, met de vlag pas als het artikel er staat. */
  async krantDoelen(div){
    const lg = this.lg, d = lg.divs[div], bezig = this.doelBezig || (this.doelBezig = {}), poging = this.doelPoging || (this.doelPoging = {});
    const kd = d && d.krantDoel, nu = Date.now(), pk = div + ":" + (kd && kd.s === lg.seizoen && kd.open || "");
    /* staat het artikel er al, dan alleen opnieuw als het nog een doelvenster na een vakantie noemde en dat venster nu voorbij is */
    const gedaan = !!kd && kd.s === lg.seizoen && kd.nr >= DOELKRANT_NR && !(kd.open && C.dagVan(nu) >= kd.open && !C.welkomNa(nu));
    if (!d || !d.clubs.length || gedaan || bezig[div] || (poging[pk] || 0) >= 3) return;
    if (R.doelKan(this.doelGespeeld(d), nu)) return;
    bezig[div] = 1; poging[pk] = (poging[pk] || 0) + 1;
    this.ctx.waitUntil(this.schrijfDoelen(div, poging[pk] >= 3).catch(e => { console.warn("clubbaas: artikel seizoensdoelen mislukt", e && e.message); }).then(() => { delete bezig[div]; }));
  }
  /* het grootste aantal gespeelde competitiewedstrijden van een club in deze divisie */
  doelGespeeld(d){ return Math.max(0, ...d.clubs.map(id => { const s = d.st[id] || this.stand0(); return (s.w || 0) + (s.g || 0) + (s.v || 0); })); }
  /* laatste: de laatste poging; clubs die niet antwoorden, laat het artikel dan weg in plaats van nog eens te wachten */
  async schrijfDoelen(div, laatste){
    const lg = this.lg, d = lg.divs[div], nu = Date.now();
    /* komt er dit seizoen nog een venster na een vakantie (of is het nu open)? Daarin kan elke club nog een keer een doel kiezen */
    const vandaag = C.dagVan(nu), eindDag = C.dagVan(this.seizoenEindT(nu)), wk = C.welkomNa(nu);
    const komt = wk ? null : C.VAKANTIES.filter(v => v[1] > vandaag && v[1] <= eindDag).sort((a, b) => a[1] < b[1] ? -1 : 1)[0] || null;
    const open = wk ? wk.tot : komt ? komt[1] : "", vakNaam = C.vakNaam(wk ? wk.naam : komt ? komt[2] : "");
    const klaar = async () => { d.krantDoel = Object.assign({ s: lg.seizoen, nr: DOELKRANT_NR }, open ? { open } : {}); await this.bewaarLiga(); };
    /* het doel vers van de club zelf (de bewaarde snap kent het niet); wie niet antwoordt, is onbekend en telt niet mee */
    const vraag = async id => {
      let v = null;
      try {
        const r = await Promise.race([this.env.CLUBBAAS.get(this.env.CLUBBAAS.idFromName("c:" + id)).fetch("https://club/snapnu", { method: "POST", body: "{}" }), new Promise(ok => setTimeout(() => ok(null), 5000))]);
        const x = r ? await r.json() : null;
        if (x && x.id === id) v = x;
      } catch (e){}
      if (v) return v.naam ? { id, naam: v.naam, k: C.doel(v.doel) ? v.doel : "" } : null;
      v = await this.ctx.storage.get("snap:" + id);
      return v && v.naam ? { id, naam: v.naam, k: "", onb: 1 } : null;
    };
    const alleR = (await Promise.all(d.clubs.map(vraag))).filter(Boolean);
    /* antwoordde een club niet, dan later opnieuw (zonder vlag), behalve bij de laatste poging */
    if (!laatste && alleR.some(x => x.onb)) return;
    const rijen = alleR.filter(x => !x.onb), met = rijen.filter(x => x.k);
    if (rijen.length < 3 || met.length < 2) return klaar();
    /* de stand zoals aan het eind van het seizoen: met de computerclubs meegeteld voor de plek */
    const alle = d.clubs.map(id => [id, d.st[id] || this.stand0()]).concat(Object.keys(d.botSt || {}).map(id => [id, d.botSt[id]]));
    alle.sort((a, b) => b[1].p - a[1].p || (b[1].dv - b[1].dt) - (a[1].dv - a[1].dt) || b[1].dv - a[1].dv);
    const plekVan = {}; alle.forEach((x, i) => { plekVan[x[0]] = i + 1; });
    const van = Math.max(alle.length, d.clubs.length), gespeeld = this.doelGespeeld(d), koers = gespeeld > 0;
    rijen.forEach(x => { x.plek = plekVan[x.id] || van; if (koers && x.k) x.ok = C.doelGehaald(x.k, x.plek, van); });
    rijen.sort((a, b) => a.plek - b.plek || (a.naam < b.naam ? -1 : 1));
    { const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || [], rest = l.filter(x => x.soort !== "doelen"); if (rest.length !== l.length) await this.ctx.storage.put(sl, rest); }
    const dn = C.divNaam(div), lijstje = a => a.length < 2 ? (a[0] || "") : a.slice(0, -1).join(", ") + " en " + a[a.length - 1];
    const per = {}; C.DOELEN.forEach(x => { per[x[0]] = rijen.filter(y => y.k === x[0]).map(y => y.naam); });
    const zin = { kampioen: "kampioen worden", promotie: "bij de bovenste twee eindigen", boven: "in de bovenste helft eindigen", handhaven: "zich handhaven: niet bij de onderste twee eindigen" };
    const doelKort = { kampioen: "kampioen te worden", promotie: "bij de bovenste twee te eindigen", boven: "in de bovenste helft te eindigen", handhaven: "zich te handhaven" };
    /* het doel dat de meeste clubs kozen, als er precies een is */
    const tel = C.DOELEN.map(x => per[x[0]].length), hoogst = Math.max(...tel), meest = tel.filter(n => n === hoogst).length === 1 && hoogst >= 2 ? C.DOELEN[tel.indexOf(hoogst)] : null;
    const tekst = [];
    tekst.push((meest ? "De meeste clubs kozen het doel " + meest[1] + ". " : "") + C.DOELEN.filter(x => per[x[0]].length).map(x => { const n = per[x[0]]; return lijstje(n) + " " + (n.length === 1 ? "wil" : "willen") + " " + zin[x[0]] + "."; }).join(" "));
    const zonder = rijen.filter(x => !x.k).map(x => x.naam), nogOpen = R.doelKan(gespeeld, nu);
    if (zonder.length) tekst.push((zonder.length > 6 ? "Maar liefst " + zonder.length + " clubs kozen geen doel, waaronder " + lijstje(zonder.slice(0, 3)) + "." : lijstje(zonder) + " " + (zonder.length === 1 ? "koos" : "kozen") + " geen doel.") + " " + (nogOpen ? (zonder.length === 1 ? "Die club kan" : "Zij kunnen") + " nog kiezen." : open ? "Na de " + vakNaam + " " + (zonder.length === 1 ? "kan die club" : "kunnen zij") + (wk ? " nu" : "") + " nog een doel kiezen." : (zonder.length === 1 ? "Die club loopt" : "Zij lopen") + " de beloning aan het eind van het seizoen dus mis."));
    if (koers){
      const ok = met.filter(x => x.ok), uit = [];
      uit.push("Na " + gespeeld + " " + (gespeeld === 1 ? "wedstrijd" : "wedstrijden") + " " + (ok.length ? (ok.length === 1 ? "ligt" : "liggen") + " " + ok.length + " van de " + met.length + " clubs met een doel op koers." : "ligt nog geen enkele club met een doel op koers."));
      const kamp = rijen.filter(x => x.k === "kampioen"), gebruikt = {};
      if (kamp.length){ const k = kamp[0]; gebruikt[k.id] = 1; uit.push(k.plek === 1 ? k.naam + " wil kampioen worden en staat nu ook echt bovenaan." : k.naam + " wil kampioen worden, maar staat nu " + k.plek + "e."); }
      const ach = met.filter(x => !x.ok && !gebruikt[x.id]).sort((a, b) => (b.plek - C.doelGrens(b.k, van)) - (a.plek - C.doelGrens(a.k, van)) || b.plek - a.plek)[0];
      if (ach) uit.push(ach.naam + " staat " + ach.plek + "e en moet nog flink stijgen om " + doelKort[ach.k] + ".");
      else if (ok.length === met.length) uit.push("Alle clubs met een doel doen het tot nu toe goed.");
      tekst.push(uit.join(" "));
    } else tekst.push("Er is in de " + dn + " nog niet gespeeld. Na de eerste speelronde zie je in de stand wie op koers ligt.");
    tekst.push("Haal je je doel, dan verdient je club aan het eind van het seizoen munten: " + lijstje(C.DOELEN.map(x => x[1].toLowerCase() + " " + x[3])) + ". Hoe hoger je mikt, hoe meer munten. " + (C.updateAan("2.4") ? "Een deel verdien je onderweg al, met drie tussenstappen. Mis je je doel, dan houd je die munten." : "Maar mis je je doel, dan krijg je niets."));
    const kampN = per.kampioen.length;
    const intro = "In de " + dn + " " + (met.length === 1 ? "koos " : "kozen ") + met.length + " van de " + rijen.length + " clubs een seizoensdoel. " + (kampN === 1 ? "Alleen " + per.kampioen[0] + " durft te mikken op de titel." : kampN ? kampN + " clubs mikken op de titel." : "Geen enkele club durft te mikken op de titel.");
    /* de leesvraag: het doel dat de meeste clubs kozen, of anders het doel van de club die het hoogst staat */
    const o = C.DOELEN.map(x => x[1]);
    let lv;
    if (meest) lv = { v: "Welk seizoensdoel kozen de meeste clubs in de " + dn + "?", o, g: o.indexOf(meest[1]) };
    else { const c = rijen.filter(x => x.k)[0]; lv = { v: "Welk seizoensdoel koos " + c.naam + "?", o, g: o.indexOf(C.doel(c.k)[1]) }; }
    await this.krant(div, [{ soort: "doelen", ronde: lg.ronde, dag: C.dagVan(nu), kop: "Seizoensdoelen: zo hoog mikken de clubs in de " + dn, intro, tekst,
      grafiek: { type: "doelen", koers, rijen: rijen.slice(0, 16).map(x => Object.assign({ naam: x.naam, k: x.k, plek: x.plek }, koers && x.k ? { ok: x.ok ? 1 : 0 } : {})) }, lv }]);
    await klaar();
  }
  /* de aanloop naar seizoen 2: elk artikel een keer per divisie, zodra zijn dag er is en iemand de stand opvraagt. d.hype onthoudt wanneer
     het artikel verscheen. Was dat voor de dag waarop het onderdeel opengaat (eerder uitgeprobeerd in beheer), dan gaat het oude artikel weg en komt er
     op de echte dag een nieuw */
  async krantHype(div){
    const lg = this.lg, d = lg.divs[div], nu = Date.now(), al = (d && d.hype) || {}; if (!d || !d.clubs.length) return;
    const inst = ((lg.inst || {}).updates || {}).hype || {}, vroeg = Object.keys(al).filter(id => { const t = C.hypeT(id), a = (inst[id] || {}).aan; return a > 1 ? al[id] < a - 14 * 864e5 : t < Infinity && al[id] < t; });
    if (vroeg.length){
      const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || []; await this.ctx.storage.put(sl, l.filter(a => vroeg.indexOf(a.hype) < 0));
      vroeg.forEach(id => { delete al[id]; }); d.hype = al; this.vies = true;
    }
    const zelf = id => !!(inst[id] || {}).aan, moet = (id, ok) => !al[id] && C.hypeAan(id, nu) && (ok || zelf(id)), art = [];
    if (moet("trailer", lg.seizoen === 1)){ art.push(schrijfTrailer()); al.trailer = nu; }
    if (moet("jeugd", lg.seizoen === 1)){ art.push(schrijfJeugd()); al.jeugd = nu; }
    if (moet("opening", lg.seizoen === 2 && lg.ronde < 3)){
      const deel = await this.deelnemers(div), per = {}, ind = await this.ctx.storage.get("indeling"), eind = (lg.einden || []).filter(e => e.seizoen === lg.seizoen - 1)[0]; deel.forEach(c => { per[c.id] = c; });
      const naam = id => per[id] && per[id].naam, komt = ((ind && ind.sz === lg.seizoen && ind.divs[div]) || []).filter(x => x[2] !== "blijft").map(x => naam(x[0])).filter(Boolean), kp = eind && d.clubs.filter(id => eind.per[id] && eind.per[id].plek === 1 && eind.per[id].div === div)[0];
      await this.zorgRest(div);
      art.push(schrijfOpening({ div, komt, clubs: deel.length, kampVan: kp ? naam(kp) : "", paren: lg.ronde ? [] : (this.komend(d)[0] || []).map(w => [naam(w[0]), naam(w[1])]).filter(p => p[0] && p[1]), zaad: C.hash("opening:" + div) })); al.opening = nu;
    }
    /* het Elftal van het jaar: een stuk als het stemmen begint, en een als iedereen de onthulling zelf kan bekijken */
    { const ej = d.elfKr && d.elfKr.jaar === C.ELFJAAR.jaar ? d.elfKr : { jaar: C.ELFJAAR.jaar }, f = elfFase(lg, nu);
      if (f === "stemmen" && !ej.open){ art.push(schrijfElfjaar("open")); ej.open = 1; d.elfKr = ej; }
      if (f === "uitslag" && nu >= C.elfT("thuis") && !ej.uit){ art.push(schrijfElfjaar("uit")); ej.uit = 1; d.elfKr = ej; } }
    if (!art.length) return;
    d.hype = al; this.vies = true;
    await this.krant(div, art.map(a => Object.assign({ ronde: lg.ronde, dag: C.dagVan(nu) }, a)));
  }
  /* de speeldagen van een seizoen, ook van het seizoen dat nog loopt */
  async hypeDagen(sz){ const lg = this.lg; return sz === lg.seizoen ? (lg.ronde ? lg.dagen.slice(-lg.ronde) : []) : await this.seizoenDagen(sz); }
  /* de trailer: de clubs van de divisie met hun stadion, en een voorraad mooie goals. Hoogstens een keer per dag opnieuw uitgerekend.
     Van het lopende seizoen doen de laatste twee rondes niet mee: die heeft nog niet iedereen gekeken. Na de seizoenswissel spelen er andere clubs in
     de divisie: dan komen de goals uit de divisies waar deze clubs vorig seizoen speelden, en alleen van deze clubs */
  async trailerVan(div){
    const lg = this.lg, sz = lg.seizoen === 1 || (lg.seizoen > 2 && lg.ronde > 3) ? lg.seizoen : lg.seizoen - 1, sl = "trailer:" + div, dag = C.dagVan(Date.now()), oud = await this.ctx.storage.get(sl);
    const clubs = []; for (const id of (lg.divs[div] || { clubs: [] }).clubs){ const s = await this.ctx.storage.get("snap:" + id); if (s) clubs.push(Object.assign(hypeKop(s), { id, stadion: s.stadion || 1, stadionNaam: s.stadionNaam || "", stoelen: s.stoelen || undefined })); }
    let goals = oud && oud.v === TRAILER_V && oud.sz === sz && oud.nu === lg.seizoen && oud.dag === dag ? oud.goals : null;
    if (!goals){
      const dagen = await this.hypeDagen(sz), lijst = [], eind = sz < lg.seizoen ? (lg.einden || []).filter(e => e.seizoen === sz)[0] : null, van = eind ? [...new Set(clubs.map(c => eind.per[c.id] && eind.per[c.id].div).filter(Boolean))] : [], hier = van.length ? new Set(clubs.map(c => c.naam)) : null;
      for (const dg of sz === lg.seizoen ? dagen.slice(0, -2) : dagen) for (const dv of hier ? van : [div]){ const x = await this.ctx.storage.get("uit:" + dg + ":" + dv); if (x) (x.wedstrijden || []).forEach(w => { if (!hier || hier.has(w.t) || hier.has(w.u)) lijst.push({ dag: dg, div: dv, m: w.m, n: (!hier || hier.has(w.t) ? w.s[0] : 0) + (!hier || hier.has(w.u) ? w.s[1] : 0), t: w.t, u: w.u }); }); }
      /* niet elke wedstrijd openen: van elke club de twee met de meeste goals (in een kleine divisie vier) */
      const teller = {}, vaak = clubs.length < 6 ? 4 : 2, keus = lijst.sort((a, b) => b.n - a.n).filter(x => { if (!x.n) return false; const a = hier && !hier.has(x.t) ? 9 : teller[x.t] || 0, b = hier && !hier.has(x.u) ? 9 : teller[x.u] || 0; if (a >= vaak && b >= vaak) return false; teller[x.t] = a + 1; teller[x.u] = b + 1; return true; }).slice(0, 18), weds = [];
      for (const x of keus) weds.push({ dag: x.dag, m: x.m, w: await this.ctx.storage.get("wed:" + x.dag + ":" + x.div + ":" + x.m) });
      goals = trailerGoals(weds, 12, hier && (n => hier.has(n)));
      await this.ctx.storage.put(sl, { v: TRAILER_V, sz, nu: lg.seizoen, dag, goals });
    }
    return { sz, goals, clubs };
  }
  /* de bewaarde slotdag per divisie, alleen van het laatste seizoen dat klaar is: { nummer: slot } */
  async slotdagen(){
    const uit = {}; for (const k of Object.keys(this.lg.divs)){ const s = await this.slotLees(k); if (s) uit[k] = s; }
    const sz = Math.max(0, ...Object.values(uit).map(s => s.sz)); Object.keys(uit).forEach(k => { if (uit[k].sz !== sz) delete uit[k]; }); return uit;
  }
  /* staat de slotdag klaar voor deze club, en in welke divisie speelde hij toen */
  slotLaatst(l){ return Math.max(0, ...Object.values(l).map(s => s.t)); }   /* een kleine divisie is soms weken eerder klaar: de show blijft tot 21 dagen na de laatste ronde van alle divisies */
  async slotdagVan(id){
    if (!id || !C.hypeAan("slotdag")) return undefined;
    const l = await this.slotdagen(), k = Object.keys(l).filter(x => l[x].clubs.some(c => c.id === id))[0]; return k && Date.now() - this.slotLaatst(l) < 21 * 864e5 ? { sz: l[k].sz, t: l[k].t, div: +k } : undefined;
  }
  /* wie wordt er kampioen? Een keer invullen, tot halverwege seizoen 2. h: een kenmerk in plaats van het id van de club */
  async kampVsp(div, id){
    const lg = this.lg, zelf = !!((((lg.inst || {}).updates || {}).hype || {}).opening || {}).aan; if (!id || (lg.seizoen !== 2 && !zelf)) return undefined;
    const v = (await this.ctx.storage.get("kvsp:" + div)) || {}, k = v.sz === lg.seizoen ? v.k || {} : {}, mijn = k[id] || "", open = C.hypeAan("opening") && lg.ronde < Math.floor(this.rondes() / 2);
    if (!open && !mijn) return undefined;
    const uit = { open, munten: R.kampVsp, n: Object.keys(k).length };
    if (mijn){ const s = await this.snapLees(mijn); uit.k = s ? hypeKop(s) : { naam: "een gestopte club" }; uit.zelfde = Object.values(k).filter(x => x === mijn).length - 1; }
    else { uit.clubs = []; for (const c of lg.divs[div].clubs){ const s = await this.snapLees(c); if (s) uit.clubs.push(Object.assign(hypeKop(s), { h: C.hash("kv:" + c), jij: c === id || undefined })); } uit.clubs.sort((a, b) => a.naam < b.naam ? -1 : 1); }
    return uit;
  }
  async krantOveral(artikel){ for (const k of Object.keys(this.lg.divs)) if (this.lg.divs[k].clubs.length) await this.krant(+k, [artikel]); }
  /* de gouden rand van de kampioenen van seizoen 1, ook bij een club die na de wissel nog niet langskwam. kid is het id van de club; dat gaat nooit naar de pagina */
  metRand(d, clubs){
    const e = d && this.lg.seizoen === 2 ? (this.lg.einden || []).filter(x => x.seizoen === 1)[0] : null;
    (clubs || []).forEach(c => { if (e && c.kid && e.per[c.kid] && e.per[c.kid].plek === 1) c.ster = Object.assign({ st: "boog", kl: "goud", l: [] }, c.ster, { g: 2 }); delete c.kid; });
  }
  async krant(div, artikelen){
    /* (2.2) geen lelijke zinnen meer over wie verloor; voor de leesvraag gemaakt wordt */
    if (C.updateAan("2.2")){
      let namen = []; if (artikelen.some(a => !a.clubs)) try { namen = (await this.deelLees(div)).map(c => c.naam); } catch (e){}
      artikelen.forEach(a => { try { zachteTekst(a, namen); } catch (e){} });
    }
    for (const a of artikelen) await this.verrijk(a);
    const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || [], t = Date.now();
    artikelen.slice().reverse().forEach((a, i) => l.unshift(Object.assign({ t: t + i, id: willekeur(8) }, a)));
    /* de artikelen van de aanloop naar seizoen 2 blijven drie weken staan, hoe druk de krant ook is */
    await this.ctx.storage.put(sl, l.slice(0, KRANTMAX()).concat(l.slice(KRANTMAX()).filter(a => a.hype && t - a.t < 21 * 864e5)));
  }
  /* een verslag met een bewaarde wedstrijd: de man van de wedstrijd en een leesvraag erbij */
  async verrijk(a){
    if (!a || a.soort !== "verslag" || !a.wed || (a.lv && a.mvdw)) return false;
    try {
      const wd = await this.ctx.storage.get("wed:" + a.wed.dag + ":" + a.wed.div + ":" + a.wed.m);
      if (!wd || !wd.sim || !wd.ids) return false;
      const A = Object.assign({ id: wd.ids[0] }, wd.thuis), B = Object.assign({ id: wd.ids[1] }, wd.uit);
      if (!a.mvdw){ const mv = manVanDeWedstrijd(wd.sim, A, B); if (mv) a.mvdw = mv; }
      const dv = this.lg.divs[a.wed.div]; if (!a.lv){ const lv = (C.updateAan("2.2") ? leesVraagTekst : leesVraag)(a, wd.sim, A, B, C.hash("lees:" + a.wed.dag + ":" + a.wed.div + ":" + a.wed.m), dv ? this.grootte(dv) : 0); if (lv) a.lv = lv; }
      if (!a.id) a.id = willekeur(8);
      return true;
    } catch (e){ return false; }
  }
  /* de geschiedenis van dit seizoen per speeldag uit de bewaarde uitslagen: stand en vorm per clubnaam */
  async seizoenTot(div){
    const lg = this.lg, st = {}, vorm = {}, snap = [];
    let vorige = 0;
    for (const dag of lg.dagen){
      const x = await this.ctx.storage.get("uit:" + dag + ":" + div);
      if (!x || !x.wedstrijden || !x.wedstrijden.length) continue;
      if (x.ronde <= vorige){ for (const k of Object.keys(st)) delete st[k]; for (const k of Object.keys(vorm)) delete vorm[k]; snap.length = 0; }
      vorige = x.ronde;
      x.wedstrijden.forEach(w => [[w.t, w.s[0], w.s[1]], [w.u, w.s[1], w.s[0]]].forEach(([n, v, t]) => {
        const s = st[n] = st[n] || { p: 0, dv: 0, dt: 0, g: 0 }, u = v > t ? "w" : v === t ? "g" : "v";
        s.p += u === "w" ? 3 : u === "g" ? 1 : 0; s.dv += v; s.dt += t; s.g++; vorm[n] = ((vorm[n] || "") + u).slice(-6);
      }));
      snap.push({ dag, ronde: x.ronde, rijen: Object.keys(st).map(n => Object.assign({ naam: n, vorm: vorm[n] }, st[n])), x });
    }
    return snap;
  }
  /* de weekartikelen van een divisie: de column van Toon Kraak en de foto van de week */
  async weekArtikelen(div, week, rijen, dag){
    const art = [], lijst = [];
    for (const dg of this.lg.dagen){
      if (weekVan(dg.slice(0, 10)) !== week) continue;
      const x = await this.ctx.storage.get("uit:" + dg + ":" + div); if (!x || !x.wedstrijden) continue;
      for (const w of x.wedstrijden){ const wd = await this.ctx.storage.get("wed:" + dg + ":" + div + ":" + w.m); if (wd && wd.sim && wd.ids) lijst.push({ sim: wd.sim, A: Object.assign({ id: wd.ids[0] }, wd.thuis), B: Object.assign({ id: wd.ids[1] }, wd.uit), dag: dg, m: w.m }); }
    }
    /* (2.2) de column, de brieven en het gerucht komen uit clubbaas-rubrieken.js. Het weeknummer telt door over de jaren, zodat elk verhaaltje aan de beurt komt */
    const col = C.updateAan("2.2") ? schrijfKolom(C, div, rijen, Math.floor((Date.parse(dag.slice(0, 10) + "T12:00:00Z") + 2592e5) / 6048e5)) : schrijfColumn(div, rijen, C.hash("column:" + week + ":" + div));
    if (col) art.push(Object.assign({ dag, week }, col));
    const best = besteMoment(lijst);
    if (best) art.push(Object.assign({ dag, week }, schrijfFotoWeek(best, div, C.hash("foto:" + week + ":" + div))));
    return art;
  }
  /* de lezersvraag: elke ronde een nieuwe vraag; de uitslag van de vorige staat in de volgende krant */
  async pollRonde(div, rijen, top4, art, ronde){
    const sl = "poll:" + div, oud = await this.ctx.storage.get(sl), r = C.rng(C.hash("poll:" + div + ":" + ronde + ":" + this.lg.seizoen));
    if (oud && oud.opties){
      const tel = oud.opties.map(() => 0); Object.values(oud.stem || {}).forEach(i => { if (tel[i] != null) tel[i]++; });
      const n = tel.reduce((a, b) => a + b, 0);
      if (n >= 1){
        const hoog = tel.indexOf(Math.max.apply(null, tel)), pct = Math.round(100 * tel[hoog] / n);
        art.push({ soort: "poll", kop: "Lezersvraag: " + oud.vraag, intro: (n === 1 ? "Een club stemde." : n + " clubs stemden.") + " De meeste stemmen gingen naar " + oud.opties[hoog] + (n > 1 ? " (" + pct + " procent)." : "."), tekst: [], vraag: oud.vraag, opties: oud.opties, tel });
      }
    }
    const st = rijen.slice().sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt));
    const soorten = [];
    if (st.length >= 4) soorten.push({ vraag: "Wie wordt kampioen van de " + C.divNaam(div) + "?", opties: st.slice(0, 4).map(x => x.naam) });
    if (top4 && top4.length >= 3) soorten.push({ vraag: "Wie wordt topscorer van de " + C.divNaam(div) + "?", opties: top4.slice(0, 4).map(x => x.naam + " (" + x.club + ")") });
    if (st.length >= 8) soorten.push({ vraag: "Welke club gaat dit seizoen nog verrassen?", opties: st.slice(Math.floor(st.length / 2), Math.floor(st.length / 2) + 4).map(x => x.naam) });
    if (st.length >= 4){ const l = st.slice(); for (let i = l.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), h = l[i]; l[i] = l[j]; l[j] = h; } soorten.push({ vraag: "Welke club heeft het mooiste tenue?", opties: l.slice(0, 4).map(x => x.naam) }); }
    if (!soorten.length){ await this.ctx.storage.delete(sl); return; }
    const nr = ((oud && oud.nr) || 0) + 1, keuze = soorten[nr % soorten.length];
    await this.ctx.storage.put(sl, { nr, ronde, vraag: keuze.vraag, opties: keuze.opties, stem: {}, t: Date.now() });
  }
  /* eenmalig per divisie (v560): oude verslagen met een man van de wedstrijd en een leesvraag, de column en de foto
     van de week voor de weken die al voorbij zijn, en een eerste lezersvraag */
  /* De voorbeschouwing van de volgende speelronde: een keer per ronde, vanaf een dag voor de aftrap, zodra iemand van de
     divisie de stand opvraagt. Niet in een vakantie (dan is de volgende ronde meer dan een dag weg) en niet als het seizoen klaar is. */
  async krantVoorDag(div, dwing){
    const lg = this.lg, d = lg.divs[div], nu = Date.now();
    if (!d || !d.clubs.length || (!dwing && d.voorDag === lg.seizoen + ":" + (lg.ronde + 1))) return;
    const om = C.volgendeWedstrijd(nu);
    if (!dwing && om - nu > 864e5) return;
    const paren = this.komend(d)[0] || [];
    if (!paren.length) return;
    d.voorDag = lg.seizoen + ":" + (lg.ronde + 1); this.vies = true;
    try {
      const deel = await this.deelnemers(div), perId = {}, st = c => (c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0();
      deel.forEach(c => { perId[c.id] = c; });
      const sort = deel.slice().sort((a, b) => st(b).p - st(a).p || (st(b).dv - st(b).dt) - (st(a).dv - st(a).dt) || st(b).dv - st(a).dv), plek = {}, punten = {};
      sort.forEach((c, i) => { plek[c.id] = i + 1; punten[c.id] = st(c).p; });
      const isDv = x => (x.A.rivaal && x.A.rivaal === x.B.id) || (x.B.rivaal && x.B.rivaal === x.A.id) ? 1 : 0;
      /* alleen wedstrijden met een echte club erin; de derby en de hoogst geplaatste clubs eerst */
      const duels = paren.map(w => ({ A: perId[w[0]], B: perId[w[1]] })).filter(x => x.A && x.B && (!x.A.bot || !x.B.bot))
        .map(x => Object.assign(x, { derby: !!isDv(x) })).sort((x, y) => (y.derby ? 1 : 0) - (x.derby ? 1 : 0) || (plek[x.A.id] + plek[x.B.id]) - (plek[y.A.id] + plek[y.B.id])).slice(0, 10);
      if (!duels.length) return;
      const sc = await this.ctx.storage.get("sc:" + div), scorers = {};
      (sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst) : []).forEach(x => { if (x.g && (!scorers[x.club] || x.g > scorers[x.club].g)) scorers[x.club] = x; });
      /* de vorige ontmoeting van dit seizoen, uit de uitslagen van de thuisclub */
      const eerder = {}, dagen = lg.ronde ? lg.dagen.slice(-lg.ronde) : [];
      for (const w of dagen){
        const res = await this.resVan(w); if (!res) continue;
        duels.forEach(x => { const u = samenGespeeld(res, x.A, x.B); if (u) eerder[x.A.id + "|" + x.B.id] = { voor: u.voor, tegen: u.tegenGoals }; });
      }
      const dagwoord = () => { const n = Math.round((new Date(C.dagVan(om) + "T12:00:00Z") - new Date(C.dagVan(nu) + "T12:00:00Z")) / 864e5); return n <= 0 ? "Vandaag" : n === 1 ? "Morgen" : ["Zondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag"][new Date(C.dagVan(om) + "T12:00:00Z").getUTCDay()]; };
      const a = schrijfVoorRonde(duels, { plek, punten, vorm: d.vorm || {}, scorers, eerder, ronde: lg.ronde, divNaam: C.divNaam(div), dagwoord: dagwoord(), om }, C.hash("voorronde:" + lg.seizoen + ":" + lg.ronde + ":" + div));
      if (a) await this.krant(div, [Object.assign({ ronde: lg.ronde, dag: C.dagVan(nu) }, a)]);
    } catch (e){ console.warn("clubbaas: voorbeschouwing van de ronde mislukt", e && e.message); }
  }
  /* de leesrubrieken (v689): per speelronde een nieuw artikel, om de beurt de regel, de brieven en het gerucht.
     De eerste keer komen ze alle drie. Geschreven bij het openen van de stand, zoals de voorbeschouwing. */
  async krantLees(div){
    const lg = this.lg, d = lg.divs[div];
    if (!d || !d.clubs.length || !lg.ronde) return;
    const sleutel = lg.seizoen + ":" + lg.ronde;
    if (d.krantLees === sleutel) return;
    const eerste = !d.krantLees, nr = d.leesNr || 0;
    d.krantLees = sleutel; d.leesNr = nr + (eerste ? 3 : 1); this.vies = true;
    try {
      const deel = await this.deelnemers(div), st = c => (c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0();
      const sort = deel.slice().sort((a, b) => st(b).p - st(a).p || (st(b).dv - st(b).dt) - (st(a).dv - st(a).dt) || st(b).dv - st(a).dv);
      const sc = await this.ctx.storage.get("sc:" + div), top = (sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst) : []).filter(x => x.g > 0).sort((a, b) => b.g - a.g);
      /* het gerucht gaat elke keer over een andere speler uit de topvijf */
      const info = { div, koploper: sort[0] && sort[0].naam, ronde: lg.ronde, speler: top.length ? top[Math.floor(nr / 3) % Math.min(5, top.length)] : null };
      const art = [];
      (eerste ? [0, 1, 2] : [nr % 3]).forEach(soort => {
        const i = Math.floor(nr / 3), zaad = C.hash("lees:" + sleutel + ":" + div + ":" + soort);
        const a = soort === 0 ? schrijfRegel(i, zaad) : soort === 1 ? (C.updateAan("2.2") ? schrijfPost(C, i, Object.assign({ rondes: this.rondes() }, info), zaad) : schrijfBrieven(i, info, zaad)) : C.updateAan("2.2") ? schrijfFluister(C, i, info, zaad) : schrijfGerucht(i, info, zaad);
        if (a) art.push(Object.assign({ ronde: lg.ronde, dag: C.dagVan(Date.now()) }, a));
      });
      if (art.length) await this.krant(div, art);
    } catch (e){ console.warn("clubbaas: leesrubriek mislukt", e && e.message); }
  }
  /* de voorbeschouwing van een bekerronde (v691): een dag voor de Klassenbeker of de Kerstbeker, per divisie de
     wedstrijden waarin een club van die divisie speelt. Dezelfde lijst als bij de competitie (a.duels). */
  async krantVoorBeker(div, dwing){
    const lg = this.lg, d = lg.divs[div], nu = Date.now();
    if (!d || !d.clubs.length) return;
    let soort = "", sleutel = "", om = 0, paren = [], rondeNaam = "", k = null, poule = false, stap = -1;
    const b = lg.beker;
    if (b && !b.klaar && b.rondes && b.rondes.length){
      const t = C.volgendeBeker(nu), ronde = b.rondes[b.rondes.length - 1].filter(w => !w.door && w.a && w.b);
      if (ronde.length && (dwing || t - nu <= 864e5)){ soort = "Klassenbeker"; om = t; paren = ronde.map(w => ({ a: w.a, b: w.b })); rondeNaam = C.bekerRonde(b.rondes[b.rondes.length - 1].length * 2, b.rondes.length - 1); sleutel = "b:" + b.nr + ":" + b.rondes.length; }
    }
    if (!soort && lg.kerst && !lg.kerst.klaar){
      k = lg.kerst; this.kerstQ(k);
      const ko = Math.log2(k.q);
      for (let s = 0; s < 3 + ko; s++) if (!k.gespeeld[s]){ stap = s; break; }
      if (stap >= 0){
        poule = stap < 3;
        const t = k.dagen[poule ? stap : k.dagen.length - ko + (stap - 3)] || 0;
        if (t > nu && (dwing || t - nu <= 864e5)){
          if (poule) k.groepen.forEach(g => (g.rondes[stap] || []).forEach(w => paren.push({ a: w[0], b: w[1], groep: g.naam })));
          else paren = (k.ko.length ? k.ko[k.ko.length - 1] : []).filter(w => !w.door && w.a && w.b).map(w => ({ a: w.a, b: w.b }));
          if (paren.length){ soort = "Kerstbeker"; om = t; rondeNaam = poule ? "poulefase, ronde " + (stap + 1) : C.bekerRonde(paren.length * 2); sleutel = "k:" + k.nr + ":" + stap; }
        }
      }
    }
    if (!soort || (!dwing && d.voorBeker === sleutel)) return;
    d.voorBeker = sleutel; this.vies = true;
    try {
      const mijn = paren.filter(w => d.clubs.indexOf(w.a) >= 0 || d.clubs.indexOf(w.b) >= 0).slice(0, 10);
      if (!mijn.length) return;
      /* per club: de divisie, de plek daarin en de vorm in de competitie */
      const divVan = {}, plekIn = {};
      Object.keys(lg.divs).forEach(dv => { const x = lg.divs[dv], st = id => x.st[id] || this.stand0();
        x.clubs.slice().sort((p, q) => st(q).p - st(p).p || (st(q).dv - st(q).dt) - (st(p).dv - st(p).dt) || st(q).dv - st(p).dv).forEach((id, i) => { divVan[id] = +dv; plekIn[id] = i + 1; }); });
      const pouleVan = {};
      if (k && poule) k.groepen.forEach(g => this.kerstStand(k, g).forEach((id, i) => { pouleVan[id] = { naam: g.naam, plek: i + 1, p: (k.st[id] || {}).p || 0 }; }));
      else if (k) k.groepen.forEach(g => this.kerstStand(k, g).forEach((id, i) => { pouleVan[id] = { naam: g.naam, plek: i + 1, p: (k.st[id] || {}).p || 0 }; }));
      const duels = [];
      for (const w of mijn){
        const A = await this.ctx.storage.get("snap:" + w.a), B = await this.ctx.storage.get("snap:" + w.b);
        if (!A || !B) continue;
        const vorm = id => String(((lg.divs[divVan[id]] || {}).vorm || {})[id] || "").slice(-5);
        duels.push({ A, B, groep: w.groep || "", div: [divVan[w.a] || 0, divVan[w.b] || 0], plek: [plekIn[w.a] || 0, plekIn[w.b] || 0], vorm: [vorm(w.a), vorm(w.b)], poule: [pouleVan[w.a] || null, pouleVan[w.b] || null] });
      }
      if (!duels.length) return;
      const dagen = Math.round((new Date(C.dagVan(om) + "T12:00:00Z") - new Date(C.dagVan(nu) + "T12:00:00Z")) / 864e5);
      const dagwoord = dagen <= 0 ? "Vandaag" : dagen === 1 ? "Morgen" : ["Zondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag"][new Date(C.dagVan(om) + "T12:00:00Z").getUTCDay()];
      const a = schrijfVoorBeker(duels, { soort, rondeNaam, poule, stap, om, dagwoord }, C.hash("voorbeker:" + sleutel + ":" + div));
      if (a) await this.krant(div, [Object.assign({ ronde: lg.ronde, dag: C.dagVan(nu) }, a)]);
    } catch (e){ console.warn("clubbaas: voorbeschouwing van de beker mislukt", e && e.message); }
  }
  async krantExtra(div){
    const lg = this.lg, d = lg.divs[div];
    if (!d || d.krantExtra >= 1) return;
    d.krantExtra = 1; this.vies = true;
    try {
      const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || [];
      for (const a of l) await this.verrijk(a);
      const snap = await this.seizoenTot(div), weekNu = weekVan(C.dagVan(Date.now())), perWeek = {};
      snap.forEach(s => { const w = weekVan(s.dag.slice(0, 10)); perWeek[w] = s; });
      for (const w of Object.keys(perWeek)){
        if (w === weekNu || l.some(a => a.week === w && (a.soort === "column" || a.soort === "fotoweek"))) continue;
        const s = perWeek[w], bij = l.filter(a => a.dag && weekVan(String(a.dag).slice(0, 10)) === w);
        if (!bij.length) continue;
        const t = Math.max.apply(null, bij.map(a => a.t || 0)) + 1;
        const nieuw = await this.weekArtikelen(div, w, s.rijen, s.dag);
        nieuw.forEach((a, i) => { l.push(Object.assign({ t: t + nieuw.length - i, id: willekeur(8), ronde: s.ronde, terug: true }, a)); });
      }
      l.sort((a, b) => (b.t || 0) - (a.t || 0));
      await this.ctx.storage.put(sl, l.slice(0, 40));
      if (!(await this.ctx.storage.get("poll:" + div)) && snap.length){
        const sc = await this.ctx.storage.get("sc:" + div), top4 = sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst).sort((x, y) => y.g - x.g).slice(0, 4) : [];
        await this.pollRonde(div, snap[snap.length - 1].rijen, top4, [], lg.ronde);
      }
    } catch (e){ console.warn("clubbaas: krant aanvullen mislukt", e && e.message); }
  }
  /* eenmalig per divisie (v584): de bestaande kranten krijgen alsnog de cartoon en de grafiek van de week,
     voor elke speelronde die nog in de krant staat. Plek en stand van toen uit de bewaarde uitslagen, per clubnaam. */
  async krantPlaatjes(div){
    const lg = this.lg, d = lg.divs[div];
    if (!d || d.krantPlaatjes >= 1) return;
    d.krantPlaatjes = 1; this.vies = true;
    try {
      const sl = "krant:" + div, l = (await this.ctx.storage.get(sl)) || [];
      if (!l.length) return;
      const snap = await this.seizoenTot(div), sorteer = rijen => rijen.slice().sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv || (a.naam < b.naam ? -1 : 1));
      const dagen = [...new Set(l.filter(a => a.dag && (a.soort === "overzicht" || a.soort === "verslag") && !a.beker).map(a => a.dag))];
      let erbij = 0;
      for (const dag of dagen){
        if (l.some(a => a.dag === dag && (a.soort === "cartoon" || a.soort === "grafiek"))) continue;
        /* een ronde van een vorig seizoen: alleen de cartoon, de stand van toen is er niet meer */
        const i = snap.findIndex(s => s.dag === dag), s = i >= 0 ? snap[i] : { x: await this.ctx.storage.get("uit:" + dag + ":" + div) };
        if (!s.x || !s.x.wedstrijden || !s.x.wedstrijden.length) continue;
        if (i < 0) s.ronde = s.x.ronde;
        const verslagen = [], kleur = {};
        for (const w of s.x.wedstrijden){
          const wd = await this.ctx.storage.get("wed:" + dag + ":" + div + ":" + w.m);
          if (!wd || !wd.sim || wd.beker) continue;
          const A = Object.assign({ id: (wd.ids || [])[0] }, wd.thuis), B = Object.assign({ id: (wd.ids || [])[1] }, wd.uit);
          verslagen.push({ A, B, sim: wd.sim }); kleur[A.naam] = A.k1; kleur[B.naam] = B.k1;
        }
        if (!verslagen.length) continue;
        const nieuw = [];
        const ct = schrijfCartoon(verslagen, s.ronde, C.hash(dag + ":cartoon:" + div)); if (ct) nieuw.push(ct);
        if (i >= 0){
          const plekVoor = {}, plekNa = {};
          if (i > 0) sorteer(snap[i - 1].rijen).forEach((c, j) => { plekVoor[c.naam] = j + 1; });
          const na = sorteer(s.rijen); na.forEach((c, j) => { plekNa[c.naam] = j + 1; });
          const stand = na.map(c => ({ id: c.naam, naam: c.naam, k1: kleur[c.naam], dv: c.dv, dt: c.dt, g: c.g }));
          const gf = schrijfGrafiek(verslagen, stand, plekVoor, plekNa, s.ronde, C.hash(dag + ":grafiek:" + div)); if (gf) nieuw.push(gf);
        }
        if (!nieuw.length) continue;
        const bij = l.filter(a => a.dag === dag), t0 = Math.min.apply(null, bij.map(a => a.t || Date.now()));
        nieuw.forEach((a, k) => { l.push(Object.assign({ t: t0 - 1 - k, id: willekeur(8), ronde: s.ronde, dag, terug: true }, a)); });
        erbij += nieuw.length;
      }
      if (!erbij) return;
      l.sort((a, b) => (b.t || 0) - (a.t || 0));
      await this.ctx.storage.put(sl, l.slice(0, 40));
    } catch (e){ console.warn("clubbaas: cartoon en grafiek aanvullen mislukt", e && e.message); }
  }
  /* (snel 8) welke twee clubs speelden er in elke korte uitslag (uit:<dag>:<div>)? wie:<dag>:<div> is een lijst met [thuis, uit] in dezelfde volgorde.
     Dit staat los van de korte uitslag, want die gaat naar de pagina en een club-id mag daar nooit in staan. Speeldagen van voor deze regel worden
     een keer uit de bewaarde wedstrijden gehaald (een paar MB per ronde) en dan bewaard */
  async wieVan(dag, div, weds){
    const sl = "wie:" + dag + ":" + div, al = await this.ctx.storage.get(sl); if (Array.isArray(al) && al.length === weds.length) return al;
    const sleutels = weds.map(w => "wed:" + dag + ":" + div + ":" + w.m), wd = new Map();
    for (let a = 0; a < sleutels.length; a += 64){ const m = await this.ctx.storage.get(sleutels.slice(a, a + 64)); m.forEach((v, k) => wd.set(k, v)); }
    const l = sleutels.map(k => { const r = wd.get(k); return r && r.ids ? r.ids : [null, null]; });
    if (l.length && l.every(x => x[0] && x[1])) await this.ctx.storage.put(sl, l);
    return l;
  }
  /* het verloop van het seizoen: de plek van elke club na elke speelronde, bewaard per laatst gespeelde dag */
  async verloop(div){
    const laatst = this.lg.dagen[this.lg.dagen.length - 1] || "", sl = "verloop:" + div;
    const oud = await this.ctx.storage.get(sl);
    const lg = this.lg, deel = await this.deelLees(div), naamVan = {};
    deel.forEach(x => { naamVan[x.id] = x.naam; });
    /* bewaard per club-id; de namen van nu komen er pas bij het uitgeven bij (een naamwijziging wist de opslag niet) */
    const geef = d => { const namen = {}, punten = {}; Object.keys(d.plek).forEach(id => { if (naamVan[id]){ namen[naamVan[id]] = d.plek[id]; punten[naamVan[id]] = d.punten[id]; } }); return { rondes: d.rondes, namen, punten }; };
    if (oud && oud.dag === laatst && oud.v === 4) return geef(oud.data);
    /* v4: per club-id in plaats van per naam. Een club die zijn naam veranderde (of een computerclub die een andere
       naam kreeg) houdt zo zijn punten; de namen zijn die van nu. Het id staat in de bewaarde wedstrijd (wed:...). */
    const st = {}, plek = {}, punten = {}, rondes = [], nmId = {};
    Object.keys(naamVan).forEach(id => { nmId[naamVan[id]] = id; });
    let vorige = 0;
    for (const dag of lg.dagen){
      const x = await this.ctx.storage.get("uit:" + dag + ":" + div);
      if (!x || !x.wedstrijden || !x.wedstrijden.length) continue;
      if (x.ronde <= vorige){ for (const k of Object.keys(st)) delete st[k]; rondes.length = 0; for (const k of Object.keys(plek)) delete plek[k]; for (const k of Object.keys(punten)) delete punten[k]; }
      vorige = x.ronde;
      const wie = await this.wieVan(dag, div, x.wedstrijden);
      x.wedstrijden.forEach((w, q) => {
        const ids = wie[q];
        [[ids[0], w.t, w.s[0], w.s[1]], [ids[1], w.u, w.s[1], w.s[0]]].forEach(([id, nm, v, t]) => {
          const k = id || nmId[nm] || ("n:" + nm);
          const s = st[k] = st[k] || { p: 0, dv: 0, dt: 0 };
          s.p += v > t ? 3 : v === t ? 1 : 0; s.dv += v; s.dt += t;
        });
      });
      const i = rondes.length; rondes.push(x.ronde);
      Object.keys(st).sort((a, b) => st[b].p - st[a].p || (st[b].dv - st[b].dt) - (st[a].dv - st[a].dt) || st[b].dv - st[a].dv)
        .forEach((k, q) => { (plek[k] = plek[k] || [])[i] = q + 1; (punten[k] = punten[k] || [])[i] = st[k].p; });
    }
    const data = { rondes, plek, punten, ids: Object.keys(plek) };
    await this.ctx.storage.put(sl, { dag: laatst, v: 4, data });
    return geef(data);
  }
  async pollUit(div, id){
    const p = await this.ctx.storage.get("poll:" + div);
    if (!p || !p.opties) return null;
    const mijn = p.stem && p.stem[id] != null ? p.stem[id] : null, tel = p.opties.map(() => 0);
    Object.values(p.stem || {}).forEach(i => { if (tel[i] != null) tel[i]++; });
    return { nr: p.nr, vraag: p.vraag, opties: p.opties, mijn, tel: mijn != null ? tel : null, deed: tel.reduce((a, b) => a + b, 0) };
  }
  async nieuws(div, soort, tekst){
    const sl = "nws:" + div, l = (await this.ctx.storage.get(sl)) || [];
    l.unshift({ t: Date.now(), s: soort, tekst: String(tekst).slice(0, 220) });
    await this.ctx.storage.put(sl, l.slice(0, 40));
  }
  async nieuwsOveral(soort, tekst){ for (const k of Object.keys(this.lg.divs)) if (this.lg.divs[k].clubs.length) await this.nieuws(+k, soort, tekst); }
  /* topscorers per divisie en seizoen: { naam|club: { naam, club, g, a } }.
     Een verhuurde speler houdt een regel, bij zijn eigen club: wat hij bij de lener maakt telt daar bij op (huur = waar hij nu
     speelt). Dat geldt alleen als zijn eigen club in dezelfde divisie speelt; anders staat hij in twee lijsten. */
  async scHuur(div, sc){
    const lg = this.lg, inDiv = id => ((lg.divs[div] || {}).clubs || []).indexOf(id) >= 0;
    let anders = false;
    const voeg = (naam, vanClub, naarClub) => {
      const kv = naam + "|" + vanClub, kn = naam + "|" + naarClub, v = sc.lijst[kv];
      if (!v || kv === kn) return;
      const n = sc.lijst[kn] = sc.lijst[kn] || { naam, club: naarClub, g: 0, a: 0 };
      n.g += v.g; n.a += v.a; delete sc.lijst[kv]; anders = true;
    };
    /* lopende huur: de regel bij de lener hoort bij de regel van de eigen club */
    const huur = (lg.huur || []).filter(h => h.speler && h.vanNaam && inDiv(h.van));
    huur.forEach(h => { if (h.naarNaam) voeg(h.speler.naam, h.naarNaam, h.vanNaam); });
    /* eenmalig, met terugwerkende kracht: huur die al voorbij is (lg.huurOud kent alleen de eigen club) */
    if (!sc.huurV){
      for (const h of lg.huurOud || []){
        if (!inDiv(h.van)) continue;
        const sn = await this.ctx.storage.get("snap:" + h.van); if (!sn || !sn.naam) continue;
        Object.keys(sc.lijst).forEach(k => { const r = sc.lijst[k]; if (r.naam === h.naam && r.club !== sn.naam) voeg(h.naam, r.club, sn.naam); });
      }
      sc.huurV = 1; anders = true;
    }
    Object.keys(sc.lijst).forEach(k => { const r = sc.lijst[k], h = huur.find(y => y.speler.naam === r.naam && y.vanNaam === r.club), nu = h && h.naarNaam ? h.naarNaam : undefined;
      if (r.huur !== nu){ if (nu) r.huur = nu; else delete r.huur; anders = true; } });
    return { huur, anders };
  }
  /* de lijst lezen voor het scherm: voegt meteen samen wat nog gesplitst staat, ook als er nog geen nieuwe ronde is gespeeld */
  async scLees(div){
    const sc = await this.ctx.storage.get("sc:" + div);
    if (!sc || sc.seizoen !== this.lg.seizoen) return [];
    if ((await this.scHuur(div, sc)).anders) await this.ctx.storage.put("sc:" + div, sc);
    return Object.values(sc.lijst).sort((x, y) => y.g - x.g || y.a - x.a).slice(0, 10);
  }
  async scoorders(div, sim, A, B){
    const sl = "sc:" + div, lg = this.lg;
    let sc = await this.ctx.storage.get(sl);
    if (!sc || sc.seizoen !== lg.seizoen) sc = { seizoen: lg.seizoen, lijst: {}, huurV: 1 };
    const huur = (await this.scHuur(div, sc)).huur;
    const club = [A.naam, B.naam], ids = [A.id, B.id], per = {};
    const rij = (naam, z) => {
      const h = huur.find(y => y.naar === ids[z] && y.speler.naam === naam), cl = h ? h.vanNaam : club[z], k = naam + "|" + cl;
      const r = sc.lijst[k] = sc.lijst[k] || { naam, club: cl, g: 0, a: 0 };
      if (h) r.huur = club[z];
      return r;
    };
    sim.momenten.forEach(x => {
      if (x.s !== "goal" || !x.naam) return;
      const k = x.naam + "|" + club[x.k];
      rij(x.naam, x.k).g++; per[k] = (per[k] || 0) + 1;
      if (x.asNaam) rij(x.asNaam, x.k).a++;
    });
    /* niet eindeloos groeien: alleen wie iets deed blijft, hoogstens 300 */
    const sleutels = Object.keys(sc.lijst);
    if (sleutels.length > 300) sleutels.sort((x, y) => (sc.lijst[x].g * 2 + sc.lijst[x].a) - (sc.lijst[y].g * 2 + sc.lijst[y].a)).slice(0, sleutels.length - 300).forEach(x => { delete sc.lijst[x]; });
    await this.ctx.storage.put(sl, sc);
    return per;
  }
  /* Speelt een club eerst nog een bekerwedstrijd (Kerstbeker of Klassenbeker) voor de volgende competitieronde, dan is dat
     zijn volgende wedstrijd: { t (de tegenstander zoals bij een bekerronde: zijn snap), thuis, soort, ronde, tijd }.
     Anders null: ook als de tegenstander nog niet bekend is (de volgende ronde van de knock-out is nog niet geloot). */
  async bekerTegen(id, nu){
    const lg = this.lg, tLiga = C.volgendeWedstrijd(nu), kand = [];
    const k = lg.kerst, tK = k && !k.klaar && k.groepen ? C.volgendeKerst(nu) || 0 : 0;
    if (tK && tK < tLiga){
      const stap = this.kerstStap(k, tK), ko = k.ko && k.ko.length ? k.ko[k.ko.length - 1] : null;
      if (stap >= 0 && stap < 3) k.groepen.forEach(g => (g.rondes[stap] || []).forEach(w => { if (!w[2] && (w[0] === id || w[1] === id)) kand.push({ a: w[0], b: w[1], soort: "Kerstbeker", ronde: "poule " + g.naam + ", ronde " + (stap + 1), tijd: tK }); }));
      else if (stap >= 3 && ko){
        const w = ko.filter(x => !x.door && x.a && x.b && (x.a === id || x.b === id))[0], tr = k.troost;
        if (w) kand.push({ a: w.a, b: w.b, soort: "Kerstbeker", ronde: C.bekerRonde(ko.length * 2), tijd: tK });
        else if (tr && !tr.door && tr.a && tr.b && (tr.a === id || tr.b === id)) kand.push({ a: tr.a, b: tr.b, soort: "Kerstbeker", ronde: "troostfinale", tijd: tK });
      }
    }
    const b = lg.beker, tB = b && !b.klaar && b.rondes && b.rondes.length ? C.volgendeBeker(nu) || 0 : 0;
    if (tB && tB < tLiga){
      const laatste = b.rondes[b.rondes.length - 1], w = laatste.filter(x => !x.door && x.a && x.b && (x.a === id || x.b === id))[0], tr = b.troost;
      if (w) kand.push({ a: w.a, b: w.b, soort: "Klassenbeker", ronde: C.bekerRonde(laatste.length * 2, b.rondes.length - 1), tijd: tB });
      else if (tr && !tr.door && tr.a && tr.b && (tr.a === id || tr.b === id)) kand.push({ a: tr.a, b: tr.b, soort: "Klassenbeker", ronde: "troostfinale", tijd: tB });
    }
    { const le = lenteDuel(lg, id); if (le && le.tijd < tLiga) kand.push(le); }
    kand.sort((x, y) => x.tijd - y.tijd);
    const w = kand[0]; if (!w) return null;
    const t = await this.ctx.storage.get("snap:" + (w.a === id ? w.b : w.a));
    return t && t.naam ? { t, thuis: w.a === id, soort: w.soort, ronde: w.ronde, tijd: w.tijd } : null;
  }
  /* de volgende tegenstander van een club (voor de scout), met de tactiek die hij dan speelt */
  async volgendeTegen(div, id){
    /* eerst een bekerwedstrijd? Dan gaat de scout daarheen */
    const bk = await this.bekerTegen(id, Date.now());
    if (bk) return { t: bk.t, tactiek: C.tactiek(bk.thuis ? (bk.t.tactiekUit || bk.t.tactiek) : bk.t.tactiek), tijd: bk.tijd };
    const d = this.lg.divs[div]; if (!d) return null;
    await this.zorgRest(div);
    const deel = await this.deelnemers(div), perId = {};
    deel.forEach(x => { perId[x.id] = x; });
    const ronde = this.komend(d)[0] || [], w = ronde.filter(x => x[0] === id || x[1] === id)[0];
    if (!w) return null;
    const t = perId[w[0] === id ? w[1] : w[0]], thuis = w[0] === id;
    return t ? { t, tactiek: C.tactiek(thuis ? (t.tactiekUit || t.tactiek) : t.tactiek) } : null;
  }
  /* ---------------- de Klassenbeker ----------------
     Alle echte clubs uit alle divisies, een knock-out. Om de week op vrijdag om 12.00 een ronde; na een gelijkspel
     strafschoppen. Is het aantal clubs geen macht van twee, dan gaan er in de eerste ronde een paar door
     zonder te spelen. Een beker per seizoen: is hij klaar, dan komt er een nieuwe in het volgende seizoen.
     Wie later instapt, doet mee met de volgende beker. */
  async zorgBeker(){
    const lg = this.lg, b = lg.beker;
    if (b && !(b.klaar && b.seizoen < lg.seizoen)){
      /* tussen de loting en de eerste ronde zitten na een seizoenswissel twee weken. Wie dan instapt, krijgt een vrije plek in de eerste ronde */
      if (!b.klaar && b.rondes.length === 1 && !b.rondes[0].some(w => w.door || w.s)){
        const in_ = new Set(); b.rondes[0].forEach(w => { in_.add(w.a); in_.add(w.b); });
        for (const k of Object.keys(lg.divs)) for (const id of lg.divs[k].clubs) if (!in_.has(id)){ const w = b.rondes[0].filter(x => x.a && !x.b)[0]; if (!w) break; w.b = id; in_.add(id); this.vies = true; }
      }
      return b;
    }
    const ids = [];
    Object.keys(lg.divs).forEach(k => lg.divs[k].clubs.forEach(id => ids.push(id)));
    if (ids.length < 2) return b || null;
    const r = C.rng(C.hash("beker:" + lg.seizoen + ":" + ids.join(",")));
    for (let i = ids.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), x = ids[i]; ids[i] = ids[j]; ids[j] = x; }
    let grootte = 1; while (grootte < ids.length) grootte *= 2;
    const vrij = grootte - ids.length, eerste = [];
    for (let i = 0; i < vrij; i++) eerste.push({ a: ids[i], b: null });
    for (let i = vrij; i < ids.length; i += 2) eerste.push({ a: ids[i], b: ids[i + 1] });
    lg.beker = { nr: ((b && b.nr) || 0) + 1, seizoen: lg.seizoen, rondes: [eerste], klaar: false, winnaar: null };
    this.vies = true;
    return lg.beker;
  }
  /* ---------- de Kerstbeker: in de kerstvakantie poules van vier, daarna knock-out ----------
     lg.kerst = { v, nr, dagen, groepen: [{ naam, ids, rondes: [[[a, b], ...], ...] }], st: { id: stand },
     q (zoveel gaan door), ko: [[{ a, b, door, s, p, dag, m }]], gespeeld: { stapnr: true }, klaar, winnaar } */
  async zorgKerst(nu, test){
    const lg = this.lg, v = C.VAKANTIES.filter(x => x[2] === "kerst" && (test || (nu >= C.kerstLoting(x) && C.dagVan(nu - 10 * 864e5) < x[1])))[0];
    if (!v) return null;
    if (lg.kerst && lg.kerst.v === v[0]) return lg.kerst;
    /* de loting: alle echte clubs, in potten naar kwaliteit, als een slang over de poules */
    const ids = [];
    for (const k of Object.keys(lg.divs)) for (const id of lg.divs[k].clubs){ const s = await this.ctx.storage.get("snap:" + id); if (s) ids.push({ id, kw: s.kw || 50 }); }
    if (ids.length < 4) return null;
    ids.sort((a, b) => b.kw - a.kw);
    const G = Math.max(1, Math.ceil(ids.length / 4)), groepen = [];
    for (let g = 0; g < G; g++) groepen.push({ naam: pouleNaam(g), ids: [] });
    const r = C.rng(C.hash("kerst:" + v[0] + ":" + ids.map(x => x.id).join(",")));
    for (let p = 0; p * G < ids.length; p++){
      const pot = ids.slice(p * G, p * G + G);
      for (let i = pot.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), x = pot[i]; pot[i] = pot[j]; pot[j] = x; }
      pot.forEach((x, i) => groepen[p % 2 ? G - 1 - i : i].ids.push(x.id));
    }
    const st = {};
    groepen.forEach(g => {
      const n = g.ids.length, sch = C.schema(n + n % 2);
      g.rondes = sch.slice(0, 3).map(ronde => ronde.filter(w => w[0] < n && w[1] < n).map(w => [g.ids[w[0]], g.ids[w[1]]]));
      g.ids.forEach(id => { st[id] = { g: 0, w: 0, gl: 0, v: 0, dv: 0, dt: 0, p: 0 }; });
    });
    const dagen = C.kerstDagen(v);
    lg.kerst = { test: !!test, v: v[0], eind: v[1], nr: ((lg.kerst && lg.kerst.nr) || 0) + 1, dagen, groepen, st, q: 2, ko: [], gespeeld: {}, klaar: false, winnaar: null };
    this.kerstQ(lg.kerst);
    this.vies = true;
    try { await this.kerstLotingKrant(lg.kerst); } catch (e){}
    return lg.kerst;
  }
  /* de loting van de Kerstbeker in de krant: per divisie de poules van de eigen clubs, en alle poules als plaatje */
  async kerstLotingKrant(k){
    const lg = this.lg, kop = {}, divVan = {};
    Object.keys(lg.divs).forEach(d => lg.divs[d].clubs.forEach(id => { divVan[id] = +d; }));
    for (const g of k.groepen) for (const id of g.ids){ const s = await this.ctx.storage.get("snap:" + id); kop[id] = s ? { naam: s.naam, k1: s.k1, k2: s.k2, logo: s.logo, vorm: s.vorm, letters: s.letters, emb: s.emb } : { naam: "gestopte club" }; }
    const lijstje = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0] || "";
    const DAG = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"], MND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
    const wanneer = t => { const d = new Date(C.dagVan(t) + "T12:00:00Z"); return DAG[d.getUTCDay()] + " " + d.getUTCDate() + " " + MND[d.getUTCMonth()]; };
    const aantal = k.groepen.reduce((a, g) => a + g.ids.length, 0), dagen = k.dagen || [];
    const pNaam = g => g.naam || String(k.groepen.indexOf(g) + 1);
    const dag = C.dagVan(Date.now());
    for (const d of Object.keys(lg.divs)){
      const div = +d, hier = lg.divs[d].clubs;
      if (!hier.length) continue;
      const mijn = k.groepen.filter(g => g.ids.some(id => hier.indexOf(id) >= 0));
      const tekst = mijn.map(g => {
        const eigen = g.ids.filter(id => hier.indexOf(id) >= 0).map(id => kop[id].naam), anders = g.ids.filter(id => hier.indexOf(id) < 0).map(id => kop[id].naam + (divVan[id] ? " (" + C.divNaam(divVan[id]) + ")" : ""));
        return lijstje(eigen) + (eigen.length === 1 ? " zit" : " zitten") + " in poule " + pNaam(g) + (anders.length ? " met " + lijstje(anders) : "") + ".";
      });
      if (dagen.length >= 3) tekst.push("De poulewedstrijden zijn op " + wanneer(dagen[0]) + ", " + wanneer(dagen[1]) + " en " + wanneer(dagen[2]) + ", telkens om 12.00. Elke club speelt drie keer.");
      tekst.push((k.q >= 2 * k.groepen.length ? "De nummers 1 en 2 van elke poule gaan door" + (k.q > 2 * k.groepen.length ? ", samen met de beste " + (k.q - 2 * k.groepen.length === 1 ? "nummer 3" : (k.q - 2 * k.groepen.length) + " nummers 3") : "") : "De beste " + k.q + " clubs gaan door") + " naar de " + C.bekerRonde(k.q) + ". Daarna is het winnen of eruit, tot de finale in de laatste week van de vakantie.");
      const eenClub = mijn.length === 1 && mijn[0].ids.filter(id => hier.indexOf(id) >= 0).length === 1 ? kop[mijn[0].ids.filter(id => hier.indexOf(id) >= 0)[0]].naam : "";
      await this.krant(div, [{ soort: "beker", beker: "Kerstbeker", rondeNaam: "loting", dag,
        kop: eenClub ? eenClub + " kent de tegenstanders in de Kerstbeker" : "Loting Kerstbeker: dit zijn de poules",
        intro: "De loting voor de Kerstbeker is verricht. " + aantal + " clubs uit alle divisies zijn naar sterkte verdeeld over " + k.groepen.length + " poules" + (k.groepen.length === 1 ? "." : k.groepen.every(g => g.ids.length === 4) ? " van vier." : " van drie of vier."),
        tekst, div, poules: mijn.map(g => ({ naam: pNaam(g), clubs: g.ids.map(id => kop[id]) })) }]);
    }
  }
  /* (v719) de voorbeschouwing van alle poules in de krant van elke divisie, een keer per Kerstbeker, voor de eerste poulewedstrijd.
     Sterkte = de gemiddelde kwaliteit van het elftal (snap.kw) op het moment van schrijven. */
  async kerstVoorKrant(){
    const lg = this.lg, k = lg.kerst, nu = Date.now();
    if (!k || k.test || (k.vb && k.vbv === 2) || k.klaar || Object.keys(k.gespeeld || {}).length || !(k.dagen || []).length || nu >= k.dagen[0]) return;
    /* (v720) de eerste versie las snap.kw, dat bestaat niet: iedereen stond op 50. Die artikelen gaan weg en worden opnieuw geschreven. */
    const oud = !!k.vb;
    k.vb = nu; k.vbv = 2; this.vies = false; await this.bewaarLiga();
    if (oud) for (const d of Object.keys(lg.divs)){
      const sl = "krant:" + d, l = await this.ctx.storage.get(sl);
      if (l && l.some(a => a.soort === "voorbeschouwing" && a.alle && a.beker === "Kerstbeker" && a.poules)) await this.ctx.storage.put(sl, l.filter(a => !(a.soort === "voorbeschouwing" && a.alle && a.beker === "Kerstbeker" && a.poules)));
    }
    const kop = {}, divVan = {};
    Object.keys(lg.divs).forEach(d => lg.divs[d].clubs.forEach(id => { divVan[id] = +d; }));
    /* de elftalscore: het gemiddelde van de basis (zoals in de opstelling), en per linie */
    const linie = (s, l) => { const x = (s.elf || []).filter(p => p && p.pos === l); return x.length ? Math.round(x.reduce((a, p) => a + (p.kw || 0), 0) / x.length) : 0; };
    for (const g of k.groepen) for (const id of g.ids){ const s = await this.ctx.storage.get("snap:" + id); kop[id] = s ? { naam: s.naam, k1: s.k1, k2: s.k2, logo: s.logo, vorm: s.vorm, letters: s.letters, emb: s.emb, kw: Math.round(elfKw(s)) || 50, ver: linie(s, "VER"), mid: linie(s, "MID"), aan: linie(s, "AAN"), kee: linie(s, "KEE") } : { naam: "gestopte club", kw: 50 }; }
    const pNaam = g => g.naam || String(k.groepen.indexOf(g) + 1);
    const info = k.groepen.map(g => {
      const l = g.ids.map(id => Object.assign({ id }, kop[id])).sort((a, b) => b.kw - a.kw);
      const gem = l.reduce((a, c) => a + c.kw, 0) / Math.max(1, l.length);
      return { g, naam: pNaam(g), l, gem, spreid: l.length ? l[0].kw - l[l.length - 1].kw : 0, voorsprong: l.length > 1 ? l[0].kw - l[1].kw : 0 };
    });
    if (!info.length) return;
    const opGem = info.slice().sort((a, b) => b.gem - a.gem), zwaar = opGem[0], licht = opGem[opGem.length - 1];
    const spannend = info.slice().sort((a, b) => a.spreid - b.spreid || b.gem - a.gem)[0], fav = info.slice().sort((a, b) => b.voorsprong - a.voorsprong)[0];
    const r1 = x => String(Math.round(x * 10) / 10).replace(".", ",");
    const DAG = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"], MND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
    const d0 = new Date(C.dagVan(k.dagen[0]) + "T12:00:00Z"), start = DAG[d0.getUTCDay()] + " " + d0.getUTCDate() + " " + MND[d0.getUTCMonth()];
    const ROL = ["de favoriet", "een kanshebber voor de tweede plek", "op papier de nummer drie: hij moet stunten", "de outsider van de poule"];
    const label = x => x === zwaar ? "zwaarste" : x === licht ? "lichtste" : x === spannend ? "spannendste" : "";
    const poules = info.map(x => ({ naam: x.naam, gem: Math.round(x.gem * 10) / 10, label: label(x), clubs: x.g.ids.map(id => kop[id]) }));
    const o = opGem.slice(0, Math.min(4, opGem.length)).map(x => "Poule " + x.naam), r = C.rng(C.hash("kerstvb:" + k.v));
    for (let i = o.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), t = o[i]; o[i] = o[j]; o[j] = t; }
    for (const d of Object.keys(lg.divs)){
      const div = +d, hier = lg.divs[d].clubs;
      if (!hier.length) continue;
      const tekst = [];
      if (info.length > 1){
        tekst.push("Poule " + zwaar.naam + " is gemiddeld het zwaarst: daar hebben de elftallen samen een gemiddelde kwaliteit van " + r1(zwaar.gem) + ". Poule " + licht.naam + " is het lichtst, met " + r1(licht.gem) + ".");
        if (spannend !== zwaar || info.length > 2) tekst.push("De spannendste poule is " + spannend.naam + ": daar ligt de sterkste club maar " + spannend.spreid + (spannend.spreid === 1 ? " punt" : " punten") + " voor op de zwakste. Daar kan iedereen doorgaan.");
        if (fav.voorsprong >= 3) tekst.push("De grootste favoriet is " + fav.l[0].naam + " in poule " + fav.naam + ": " + fav.voorsprong + " punten sterker dan de nummer twee van die poule, " + fav.l[1].naam + ".");
      }
      for (const x of info){
        const eigen = x.l.filter(c => hier.indexOf(c.id) >= 0);
        for (const c of eigen){
          const i = x.l.indexOf(c), n = x.l.length, rol = n <= 2 ? (i ? "de uitdager" : "de favoriet") : i >= n - 1 ? ROL[3] : ROL[Math.min(i, 2)];
          const lin = c.ver ? " Verdediging " + c.ver + ", middenveld " + c.mid + ", aanval " + c.aan + ", keeper " + c.kee + "." : "";
          tekst.push(c.naam + " (elftal " + c.kw + ") is in poule " + x.naam + " " + rol + "." + lin + (i ? " Sterkste tegenstander is " + x.l[0].naam + " (" + x.l[0].kw + (divVan[x.l[0].id] && divVan[x.l[0].id] !== div ? ", " + C.divNaam(divVan[x.l[0].id]) : "") + ")." : n > 1 ? " De dichtste achtervolger is " + x.l[1].naam + " (" + x.l[1].kw + ")." : ""));
        }
      }
      tekst.push("Een gemiddelde zegt niet alles. Fitheid, tactiek en de opstelling op de dag zelf tellen ook mee, en in een bekerwedstrijd kan alles.");
      await this.krant(div, [{ soort: "voorbeschouwing", alle: true, beker: "Kerstbeker", dag: C.dagVan(nu),
        kop: info.length > 1 ? "Poule " + zwaar.naam + " is de zwaarste poule van de Kerstbeker" : "Zo sterk zijn de clubs in de Kerstbeker",
        intro: "Op " + start + " begint de Kerstbeker. De krant bekeek de sterkte van alle elftallen in de " + info.length + (info.length === 1 ? " poule" : " poules") + ": wie is favoriet, en waar wordt het spannend?",
        tekst, div, poules: poules.filter((g, i) => g.label || info[i].g.ids.some(id => hier.indexOf(id) >= 0)), lv: info.length > 1 ? { v: "Welke poule is volgens de krant gemiddeld het zwaarst?", o, g: o.indexOf("Poule " + zwaar.naam) } : undefined }]);
    }
  }
  /* (v607) hoeveel clubs er doorgaan: de nummers 1 en 2 van elke poule, aangevuld met de beste nummers 3 tot een macht
     van twee. Minder als er te weinig clubs of speeldagen zijn. Een Kerstbeker van voor deze regel wordt een keer
     bijgewerkt, zolang de knock-out nog niet is ingedeeld. */
  kerstQ(k){
    if (!k || k.qv === 2 || (k.ko && k.ko.length)) return;
    const G = k.groepen.length, n = k.groepen.reduce((a, g) => a + g.ids.length, 0);
    let q = 2;
    while (q < 2 * G) q *= 2;
    while (q > 2 && q > n) q /= 2;
    while (q > 2 && k.dagen.length < 3 + Math.log2(q)) q /= 2;
    k.q = q; k.qv = 2; this.vies = true;
  }
  /* welke stap hoort bij een speeldag: 0..2 de poules, daarna de knock-outrondes op de laatste dagen */
  kerstStap(k, x){
    const i = k.dagen.findIndex(d => Math.abs(d - x) < 3 * 3600000), ko = Math.log2(k.q);
    if (i < 0) return -1;
    if (i < 3) return i;
    const j = i - (k.dagen.length - ko);
    return j >= 0 ? 3 + j : -1;
  }
  /* (v736) poules voorspellen kan tot de eerste poulewedstrijd */
  kerstVspOpen(k, nu){ return !!k && !k.klaar && !(k.gespeeld || {})[0] && (k.test || nu < k.dagen[0]); }
  /* na de laatste pouleronde: per goede poule (nummer 1 en 2 in de goede volgorde) munten voor de voorspeller */
  async kerstVspAfrekenen(k){
    if (k.vspKlaar || !k.vsp) return;
    k.vspKlaar = true;
    const top = {}; k.groepen.forEach(g => { top[g.naam] = this.kerstStand(k, g).slice(0, 2); });
    for (const id of Object.keys(k.vsp)){
      const mijn = k.vsp[id], van = Object.keys(mijn).filter(n => top[n]).length;
      if (!van) continue;
      const goed = Object.keys(mijn).filter(n => top[n] && mijn[n][0] === top[n][0] && mijn[n][1] === top[n][1]).length;
      await this.meld(id, { s: "kerstvoorspeld", goed, van, munten: goed * R.kerstPoule });
    }
  }
  /* (v777) de vergelijking tussen poules: zijn de poules ongelijk (3 en 4 clubs), dan tellen in een poule van 4 de uitslagen tegen de nummer 4 niet mee, zoals bij een EK of WK; zo heeft elke club evenveel wedstrijden */
  kerstVgl(k){
    const uit = {}, min = Math.min(...k.groepen.map(g => g.ids.length)), leeg = () => ({ p: 0, dv: 0, dt: 0 });
    k.groepen.forEach(g => {
      const stand = this.kerstStand(k, g), laatste = g.ids.length > min ? stand.slice(min) : [];
      g.ids.forEach(id => { uit[id] = laatste.length && laatste.indexOf(id) < 0 ? leeg() : Object.assign(leeg(), k.st[id] || {}); });
      if (!laatste.length) return;
      (g.rondes || []).forEach(r => r.forEach(w => {
        if (!w[2] || !w[2].s || laatste.indexOf(w[0]) >= 0 || laatste.indexOf(w[1]) >= 0) return;
        [[w[0], 0], [w[1], 1]].forEach(([id, z]) => { const v = w[2].s[z], t = w[2].s[1 - z], x = uit[id]; if (!x) return; x.dv += v; x.dt += t; x.p += v > t ? 3 : v === t ? 1 : 0; });
      }));
    });
    return uit;
  }
  kerstStand(k, g){
    return g.ids.slice().sort((a, b) => { const x = k.st[a], y = k.st[b]; return y.p - x.p || (y.dv - y.dt) - (x.dv - x.dt) || y.dv - x.dv || (a < b ? -1 : 1); });
  }
  /* (v796) de eerste knock-outronde: indeling naar plek in de poule. Meteen na de laatste poulewedstrijd, zodat iedereen
     zijn tegenstander ziet en kan scouten. De uitkomst is dezelfde als bij indelen op het moment van spelen. */
  async kerstKoZet(k){
    if (!k || k.klaar || !k.gespeeld || !k.gespeeld[2] || (k.ko && k.ko.length)) return false;
    this.kerstQ(k);
    const plekken = [], vgl = this.kerstVgl(k);
    k.groepen.forEach(g => this.kerstStand(k, g).forEach((id, i) => plekken.push({ id, plek: i, s: vgl[id] })));
    plekken.sort((a, b) => a.plek - b.plek || b.s.p - a.s.p || (b.s.dv - b.s.dt) - (a.s.dv - a.s.dt) || b.s.dv - a.s.dv);
    const door = plekken.slice(0, k.q).map(x => x.id), eerste = [];
    for (let i = 0; i < door.length / 2; i++) eerste.push({ a: door[i], b: door[door.length - 1 - i] });
    k.ko = [eerste];
    await this.nieuwsOveral("beker", "De poules van de Kerstbeker zijn klaar. Nog " + door.length + " clubs doen mee.");
    return true;
  }
  async kerstSpelen(nu, test){
    if (MOTOR_PROEF) try { await this.motorGeheugenLaden(); } catch (e){}
    const lg = this.lg, k = await this.zorgKerst(nu, test);
    if (!k || k.klaar) return;
    this.kerstQ(k);
    let stap = -1;
    if (test){ for (let s = 0; s < 3 + Math.log2(k.q); s++) if (!k.gespeeld[s]){ stap = s; break; } }
    else stap = this.kerstStap(k, C.speeldagenRond(nu).filter(x => x <= nu + 60000 && x > nu - 3 * 3600000)[0] || 0);
    if (stap < 0 || k.gespeeld[stap]) return;
    if (stap >= 3 && !k.gespeeld[2]) return;
    const dag = C.dagVan(nu - 3600000) + "-k" + (test ? stap + "." + (Date.now() % 1000000) : ""), res = {}, poule = stap < 3;
    lg.bekerDagen = lg.bekerDagen || [];
    if (lg.bekerDagen.indexOf(dag) >= 0) return;
    let paren = [];
    if (poule) k.groepen.forEach(g => (g.rondes[stap] || []).forEach(w => paren.push({ a: w[0], b: w[1], groep: g.naam })));
    else {
      /* de knock-out: normaal al ingedeeld na de laatste poulewedstrijd, daarna de winnaars */
      await this.kerstKoZet(k);
      paren = k.ko[k.ko.length - 1];
    }
    const naamKo = C.bekerRonde(paren.length * 2), kerstUit = [], kerstWeds = [];
    for (let m = 0; m < paren.length; m++){
      const w = paren[m];
      if (w.door) continue;
      const A = await this.snapVan(w.a), B = await this.snapVan(w.b);
      if (!A || !B){ if (!poule){ w.door = A ? w.a : w.b; w.walk = true; } continue; }
      [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = C.fitNu(s, nu); }));
      const sim = speel(A, B, C.hash(dag + ":kerst:" + m), R.thuisVoordeel(A.stadion || 1));
      let winst = sim.score[0] > sim.score[1] ? 0 : sim.score[0] < sim.score[1] ? 1 : -1;
      if (!poule && winst < 0){ sim.pens = strafschoppen(A, B, C.hash(dag + ":kpens:" + m)); winst = sim.pens.stand[0] > sim.pens.stand[1] ? 0 : 1; }
      kerstUit.push({ t: A.naam, u: B.naam, s: sim.score, p: sim.pens ? sim.pens.stand : null });
      const rondeNaam = poule ? "poule " + w.groep + ", ronde " + (stap + 1) : naamKo;
      kerstWeds.push({ A, B, sim, m, rondeNaam, ko: !poule });
      await this.ctx.storage.put("wed:" + dag + ":0:" + m, { dag, div: 0, beker: true, kerst: true, rondeNaam, ronde: stap + 1, gespeeld: nu, thuis: kopVan(A), uit: kopVan(B), ids: [A.id, B.id], sim });
      this.bordBeker(dag, m, A, B, "Kerstbeker", rondeNaam, nu);
      if (poule){
        [[w.a, 0], [w.b, 1]].forEach(([id, z]) => { const s = k.st[id], v2 = sim.score[z], t2 = sim.score[1 - z]; s.g++; s.dv += v2; s.dt += t2; if (v2 > t2){ s.w++; s.p += 3; } else if (v2 === t2){ s.gl++; s.p++; } else s.v++; });
        w.s = sim.score; w.dag = dag; w.m = m;
        k.groepen.filter(g => g.naam === w.groep)[0].rondes[stap].filter(x => x[0] === w.a && x[1] === w.b).forEach(x => { x[2] = { s: sim.score, dag, m }; });
      } else { w.s = sim.score; if (sim.pens) w.p = sim.pens.stand; w.door = winst ? w.b : w.a; w.dag = dag; w.m = m; }
      [A, B].forEach((c, z) => {
        const kost = sim.moeKost ? sim.moeKost[z] : R.moe[C.tactiek(c.tactiek).druk], moe = {}, t2 = z ? A : B, voor = sim.score[z], tegen = sim.score[1 - z];
        Object.keys(sim.gespeeld[z]).forEach(id => { moe[id] = Math.round(kost * sim.gespeeld[z][id]); });
        const u = poule ? (voor > tegen ? "w" : voor === tegen ? "g" : "v") : (winst === z ? "w" : "v");
        res[c.id] = { beker: true, kerst: true, nr: k.nr, rondeNaam, ronde: stap + 1, poule, m, div: 0, thuis: z === 0, tegen: t2.naam, voor, tegenGoals: tegen,
          pens: sim.pens ? [sim.pens.stand[z], sim.pens.stand[1 - z]] : null, u, door: poule ? undefined : winst === z,
          munten: poule ? R.kerstMunten(u, voor) : R.bekerMunten(winst === z, stap - 1, voor), t: nu, moe, sp: spelerCijfers(sim, A, B)[z],
          tk: { k1: t2.k1, k2: t2.k2, logo: t2.logo, vorm: t2.vorm, letters: t2.letters, emb: t2.emb } };
      });
    }
    if (!poule && paren.length === 1 && k.troost) Object.assign(res, await this.speelTroost(k.troost, dag, nu, 1, { beker: true, kerst: true, nr: k.nr, rondeNaam: "troostfinale", ronde: stap + 1, poule: false }, stap - 2, "ktroost"));
    k.gespeeld[stap] = true;
    if (stap === 2) try { await this.kerstVspAfrekenen(k); } catch (e){ console.warn("clubbaas: poulevoorspellingen afrekenen mislukt", e && e.message); }
    if (kerstUit.length) try {
      const wn = !poule && paren.map(w => w.door).filter(Boolean).length <= 1 && paren.length === 1 ? await this.ctx.storage.get("snap:" + paren[0].door) : null;
      await this.bekerKrant(dag, "Kerstbeker", poule ? "poulefase (ronde " + (stap + 1) + ")" : naamKo, kerstWeds, kerstUit, wn ? wn.naam : null, null, "", C.hash(dag + ":kb"));
    } catch (e){}
    if (stap === 2) try { await this.kerstKoZet(k); } catch (e){ console.warn("clubbaas: knock-out indelen mislukt", e && e.message); }
    if (!poule){
      const verder = paren.map(w => w.door).filter(Boolean);
      if (verder.length <= 1){
        k.klaar = true; k.winnaar = verder[0] || null;
        if (k.winnaar){
          const ws = await this.ctx.storage.get("snap:" + k.winnaar);
          if (ws) await this.nieuwsOveral("beker", ws.naam + " wint de Kerstbeker!");
          if (!res[k.winnaar]) res[k.winnaar] = { beker: true, kerst: true, nr: k.nr, rondeNaam: naamKo, ronde: stap + 1, walk: true, door: true, u: "w", munten: 0, t: nu, moe: {} };
          res[k.winnaar].winnaar = true; res[k.winnaar].munten += R.kerstWinst;
        }
        const fin = paren[0];
        k.tweede = fin && fin.a && fin.b && k.winnaar ? (k.winnaar === fin.a ? fin.b : fin.a) : null;
        k.derde = k.troost ? k.troost.door || null : null;
        if (k.tweede && res[k.tweede]){ res[k.tweede].plek = 2; res[k.tweede].munten += R.kerstZilver; }
        if (k.derde && res[k.derde]){ res[k.derde].plek = 3; res[k.derde].munten += R.kerstBrons; }
      } else {
        const volgende = [];
        for (let i = 0; i < verder.length; i += 2) volgende.push({ a: verder[i], b: verder[i + 1] || null });
        k.ko.push(volgende);
        if (volgende.length === 1) k.troost = troostVan(paren);
      }
    }
    await this.bresZet(dag, res);
    lg.bekerDagen.push(dag);
    if (lg.bekerDagen.length > 40){ const oud = lg.bekerDagen.shift(); await this.bresZet(oud, null); }
    this.vies = false;
    await this.bewaarLiga();
  }
  async kerstOverzicht(mijnId){
    const k = this.lg.kerst && this.lg.kerst.test ? this.lg.kerst : await this.zorgKerst(Date.now(), false);
    if (!k) return null;
    this.kerstQ(k);
    const kopjes = {}, standen = {};
    /* de plek en de punten van een club in zijn divisie (computerclubs tellen mee, zoals in de stand) */
    const inStand = (dv, id) => {
      const d = this.lg.divs[dv]; if (!d) return null;
      if (!standen[dv]){
        const st = x => d.st[x] || (d.botSt || {})[x] || this.stand0();
        standen[dv] = d.clubs.concat(Object.keys(d.botSt || {})).filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => st(b).p - st(a).p || (st(b).dv - st(b).dt) - (st(a).dv - st(a).dt) || st(b).dv - st(a).dv);
      }
      const i = standen[dv].indexOf(id); return i < 0 ? null : { plek: i + 1, p: (d.st[id] || {}).p || 0 };
    };
    const kop = async id => {
      if (!id) return null;
      if (!kopjes[id]){ const s = await this.snapLees(id); let dv = 0; for (const d of Object.keys(this.lg.divs)) if (this.lg.divs[d].clubs.indexOf(id) >= 0) dv = +d; kopjes[id] = s ? Object.assign({ ster: s.ster || null, titels: s.titels || 0, naam: s.naam, k1: s.k1, k2: s.k2, logo: s.logo, vorm: s.vorm, letters: s.letters, emb: s.emb, div: dv }, inStand(dv, id) || {}) : { naam: "gestopte club", weg: true }; }
      return Object.assign({ jij: id === mijnId }, kopjes[id]);
    };
    /* (v607) wie er nu voor staat om door te gaan: dezelfde volgorde als bij de knock-out (plek in de poule, dan punten, saldo, goals) */
    const doorNu = new Set(); let pouleKlaar = true, pouleBegonnen = false;
    { const plekken = [];
      const vgl = this.kerstVgl(k); k.groepen.forEach(g => { this.kerstStand(k, g).forEach((id, i) => plekken.push({ id, plek: i, s: vgl[id] || { p: 0, dv: 0, dt: 0 } })); g.rondes.forEach(r => r.forEach(w => { if (w[2]) pouleBegonnen = true; else pouleKlaar = false; })); });
      plekken.sort((a, b) => a.plek - b.plek || b.s.p - a.s.p || (b.s.dv - b.s.dt) - (a.s.dv - a.s.dt) || b.s.dv - a.s.dv);
      if (pouleBegonnen) plekken.slice(0, k.q).forEach(x => doorNu.add(x.id)); }
    const groepen = [];
    for (const g of k.groepen){
      const tabel = [];
      for (const id of this.kerstStand(k, g)) tabel.push(Object.assign({ club: await kop(id), door: doorNu.has(id), nr: g.ids.indexOf(id) }, k.st[id]));
      const wedstrijden = [];
      for (let r = 0; r < g.rondes.length; r++) for (const w of g.rondes[r]) wedstrijden.push({ ronde: r + 1, a: await kop(w[0]), b: await kop(w[1]), s: w[2] ? w[2].s : null, dag: w[2] ? w[2].dag : "", m: w[2] ? w[2].m : 0, t: k.dagen[r] });
      const mv = mijnId && k.vsp && k.vsp[mijnId] && k.vsp[mijnId][g.naam];
      groepen.push({ naam: g.naam, tabel, wedstrijden, mijn: g.ids.indexOf(mijnId) >= 0, vsp: mv ? [g.ids.indexOf(mv[0]), g.ids.indexOf(mv[1])] : null });
    }
    const ko = [];
    for (const ronde of k.ko){
      const rij = [];
      for (const w of ronde) rij.push({ a: await kop(w.a), b: await kop(w.b), s: w.s || null, p: w.p || null, door: w.door ? (w.door === w.a ? "a" : "b") : null, walk: !!w.walk, dag: w.dag || "", m: w.m });
      ko.push({ naam: C.bekerRonde(ronde.length * 2), wedstrijden: rij });
    }
    /* de loting zoals hij ging: pot voor pot, in de volgorde waarin de clubs uit de pot kwamen */
    const loting = [], G = k.groepen.length;
    for (let p = 0; ; p++){
      const inPot = [];
      for (let i = 0; i < G; i++){ const g = k.groepen[p % 2 ? G - 1 - i : i]; if (g.ids[p]) inPot.push({ pot: p + 1, groep: g.naam, club: await kop(g.ids[p]) }); }
      if (!inPot.length) break;
      loting.push.apply(loting, inPot);
    }
    const koStappen = Math.log2(k.q), nog = [];
    for (let i = ko.length; i < koStappen; i++) nog.push({ naam: C.bekerRonde(k.q / Math.pow(2, i)), t: k.dagen[k.dagen.length - koStappen + i] });
    const volgende = k.klaar ? null : C.volgendeKerst(Date.now());
    const tr = k.troost ? { a: await kop(k.troost.a), b: await kop(k.troost.b), s: k.troost.s || null, p: k.troost.p || null, door: k.troost.door ? (k.troost.door === k.troost.a ? "a" : "b") : null, walk: !!k.troost.walk, dag: k.troost.dag || "", m: k.troost.m } : null;
    return { nr: k.nr, v: k.v, eind: k.eind, dagen: k.dagen, q: k.q, vspOpen: this.kerstVspOpen(k, Date.now()), vspTot: k.dagen[0], pouleKlaar: pouleBegonnen && pouleKlaar, groepen, ko, nog, loting, klaar: k.klaar, troost: tr, tweede: await kop(k.tweede), derde: await kop(k.derde), winnaar: k.winnaar ? await kop(k.winnaar) : null, volgende, koStart: k.dagen[k.dagen.length - koStappen] };
  }
  /* ---------- de Supercup: aan het begin van een seizoen de kampioen tegen de bekerwinnaar ---------- */
  /* het digibord: de bekerwedstrijden van de laatste bekerdag, zodat de klas er een kan kijken */
  bordBeker(dag, m, A, B, beker, rondeNaam, nu){
    /* de Supercup valt op dezelfde vrijdag als de eerste bekerronde: dan blijven de bekerduels staan. Elke wedstrijd onthoudt zijn eigen dag */
    const lg = this.lg, zelfde = d => String(d).replace(/-s\d*$/, "");
    if (!lg.bordBeker || zelfde(lg.bordBeker.dag) !== zelfde(dag)) lg.bordBeker = { dag, t: nu, lijst: [] };
    lg.bordBeker.t = nu;
    lg.bordBeker.lijst = lg.bordBeker.lijst.filter(x => x.m !== m || (x.dag || lg.bordBeker.dag) !== dag).concat([{ dag, m, ids: [A.id, B.id], bot: [!!A.bot, !!B.bot], namen: [A.naam, B.naam], beker, rondeNaam: rondeNaam || "", t: nu }]).slice(-64);
    this.vies = true;
  }
  async superSpelen(nu, test){
    const lg = this.lg, sc = lg.supercup;
    if (!sc || sc.klaar || (!test && nu < sc.t - 60000)) return;
    const A = await this.snapVan(sc.a), B = await this.snapVan(sc.b);
    sc.klaar = true;
    if (!A || !B){ sc.winnaar = A ? sc.a : B ? sc.b : null; await this.bewaarLiga(); return; }
    const dag = C.dagVan(nu - 3600000) + "-s" + (test ? lg.seizoen : ""), res = {};
    [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = C.fitNu(s, nu); }));
    const sim = speel(A, B, C.hash(dag + ":super"), R.thuisVoordeel(A.stadion || 1));
    if (sim.score[0] === sim.score[1]) sim.pens = strafschoppen(A, B, C.hash(dag + ":spens"));
    const winst = sim.pens ? (sim.pens.stand[0] > sim.pens.stand[1] ? 0 : 1) : (sim.score[0] > sim.score[1] ? 0 : 1);
    sc.s = sim.score; if (sim.pens) sc.p = sim.pens.stand; sc.winnaar = winst ? sc.b : sc.a; sc.dag = dag;
    await this.ctx.storage.put("wed:" + dag + ":0:0", { dag, div: 0, beker: true, supercup: true, rondeNaam: "Supercup", ronde: 1, gespeeld: nu, thuis: kopVan(A), uit: kopVan(B), ids: [A.id, B.id], sim });
    this.bordBeker(dag, 0, A, B, "Supercup", "", nu);
    [A, B].forEach((c, z) => {
      const t2 = z ? A : B, door = winst === z;
      res[c.id] = { beker: true, supercup: true, nr: sc.seizoen, rondeNaam: "Supercup", ronde: 1, m: 0, div: 0, thuis: z === 0, tegen: t2.naam, voor: sim.score[z], tegenGoals: sim.score[1 - z],
        pens: sim.pens ? [sim.pens.stand[z], sim.pens.stand[1 - z]] : null, u: door ? "w" : "v", door, winnaar: door, munten: door ? R.superWinst : R.superVerlies, t: nu, moe: {}, sp: spelerCijfers(sim, A, B)[z],
        tk: { k1: t2.k1, k2: t2.k2, logo: t2.logo, vorm: t2.vorm, letters: t2.letters, emb: t2.emb } };
    });
    await this.nieuwsOveral("beker", (winst ? B : A).naam + " wint de Supercup tegen " + (winst ? A : B).naam + ".");
    /* (v825) de Supercup krijgt een eigen verslag */
    if (C.updateAan("2.2")) try {
      const dv = {}; Object.keys(lg.divs).forEach(k => lg.divs[k].clubs.forEach(id => { dv[id] = +k; }));
      const v = schrijfBekerVerslag(A, B, sim, { div: dv, beker: "Supercup", rondeNaam: "finale", ko: true }, C.hash(dag + ":sv"));
      try { bekerKop(v, { sim, A, B }, { ed: C.hash(dag) % 7, oud: (await this.ctx.storage.get("krant:1")) || [] }, C); } catch (e){}
      await this.krantOveral(Object.assign({ ronde: lg.ronde, dag, wed: { dag, div: 0, m: 0 } }, v));
    } catch (e){ console.warn("clubbaas: verslag van de Supercup mislukt", e && e.message); }
    lg.bekerDagen = lg.bekerDagen || [];
    await this.bresZet(dag, res);
    lg.bekerDagen.push(dag);
    if (lg.bekerDagen.length > 40){ const oud = lg.bekerDagen.shift(); await this.bresZet(oud, null); }
    await this.bewaarLiga();
  }
  async superOverzicht(mijnId){
    const sc = this.lg.supercup;
    if (!sc || (sc.klaar && Date.now() - sc.t > 10 * 864e5)) return null;
    const kop = async id => { const s = id ? await this.snapLees(id) : null; return s ? { naam: s.naam, k1: s.k1, k2: s.k2, logo: s.logo, vorm: s.vorm, letters: s.letters, emb: s.emb, jij: id === mijnId } : { naam: "gestopte club", weg: true }; };
    return { seizoen: sc.seizoen, t: sc.t, a: await kop(sc.a), b: await kop(sc.b), s: sc.s || null, p: sc.p || null, klaar: !!sc.klaar, winnaar: sc.winnaar ? (sc.winnaar === sc.a ? "a" : "b") : null, dag: sc.dag || "", reden: sc.reden };
  }
  /* de troostfinale: de twee verliezers van de halve finale spelen op de dag van de finale om de derde plek */
  async speelTroost(t, dag, nu, m, basis, muntRonde, zaad){
    const res = {};
    if (!t || t.door) return res;
    const A = t.a ? await this.snapVan(t.a) : null, B = t.b ? await this.snapVan(t.b) : null;
    if (!A || !B){
      t.door = A ? t.a : B ? t.b : null; t.walk = true;
      if (t.door) res[t.door] = Object.assign({}, basis, { troost: true, walk: true, door: true, u: "w", munten: 0, t: nu, moe: {} });
      return res;
    }
    [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = C.fitNu(s, nu); }));
    const sim = speel(A, B, C.hash(dag + ":" + zaad), R.thuisVoordeel(A.stadion || 1));
    if (sim.score[0] === sim.score[1]) sim.pens = strafschoppen(A, B, C.hash(dag + ":" + zaad + ":pens"));
    const winst = sim.pens ? (sim.pens.stand[0] > sim.pens.stand[1] ? 0 : 1) : (sim.score[0] > sim.score[1] ? 0 : 1);
    t.s = sim.score; if (sim.pens) t.p = sim.pens.stand; t.door = winst ? t.b : t.a; t.dag = dag; t.m = m;
    await this.ctx.storage.put("wed:" + dag + ":0:" + m, { dag, div: 0, beker: true, kerst: !!basis.kerst, rondeNaam: basis.rondeNaam, ronde: basis.ronde, gespeeld: nu, thuis: kopVan(A), uit: kopVan(B), ids: [A.id, B.id], sim });
    this.bordBeker(dag, m, A, B, basis.kerst ? "Kerstbeker" : "Klassenbeker", basis.rondeNaam, nu);
    [A, B].forEach((c, z) => {
      const door = winst === z, kost = sim.moeKost ? sim.moeKost[z] : R.moe[C.tactiek(c.tactiek).druk], moe = {}, t2 = z ? A : B;
      Object.keys(sim.gespeeld[z]).forEach(id => { moe[id] = Math.round(kost * sim.gespeeld[z][id]); });
      res[c.id] = Object.assign({}, basis, { troost: true, m, div: 0, thuis: z === 0, tegen: t2.naam, voor: sim.score[z], tegenGoals: sim.score[1 - z],
        pens: sim.pens ? [sim.pens.stand[z], sim.pens.stand[1 - z]] : null, u: door ? "w" : "v", door, munten: R.bekerMunten(door, Math.max(0, muntRonde), sim.score[z]), t: nu, moe, sp: spelerCijfers(sim, A, B)[z],
        scorers: sim.momenten.filter(m2 => m2.s === "goal" && m2.k === z).map(m2 => m2.naam), tk: { k1: t2.k1, k2: t2.k2, logo: t2.logo, vorm: t2.vorm, letters: t2.letters, emb: t2.emb } });
    });
    return res;
  }
  /* (v732) Het vriendentoernooi: alle wedstrijden in een keer uitrekenen en bewaren als gewone herhalingen (wed:<dag>:0:<m>).
     Er gaat niets naar de clubs terug en niets naar lg: het bestaat alleen voor het digibord. Iedereen speelt topfit. */
  async vriendSpelen(basis, hashes, nu, nr){
    /* (v735) een nieuwe loting krijgt een eigen sleutel: andere tegenstanders, andere uitslagen en eigen herhalingen */
    const dag = nr ? basis + "-" + nr : basis;
    const plek = [];
    for (const d of Object.keys(this.lg.divs)) for (const id of this.lg.divs[d].clubs){
      const s = await this.ctx.storage.get("snap:" + id);
      if (!s || !s.naam) continue;
      const i = hashes.indexOf(C.hash(vriendNorm(s.naam)));
      if (i >= 0 && !plek[i]) plek[i] = s;
    }
    const mist = hashes.length - plek.filter(Boolean).length;
    /* de eigen basis van de club speelt, alsof iedereen fit en vrij is: ook wie geblesseerd of geschorst is. De gewone
       elf in de momentopname heeft afwezigen al vervangen, dus vraagt de liga de club om een verse opname met de gekozen
       basis erin (eigen). Lukt dat niet, dan speelt de elf uit de bewaarde opname. */
    for (let i = 0; i < plek.length; i++){
      let c = plek[i];
      if (!c) continue;
      try {
        const r = await Promise.race([this.env.CLUBBAAS.get(this.env.CLUBBAAS.idFromName("c:" + c.id)).fetch("https://club/snapnu", { method: "POST", body: "{}" }), new Promise(ok => setTimeout(() => ok(null), 5000))]);
        const v = r ? await r.json() : null;
        if (v && v.id === c.id && (v.elf || []).length) c = plek[i] = v;
      } catch (e){}
      const fit = s => { const x = Object.assign({}, s, { fit: 100, fitT: nu, fitW: 100 }); delete x.bl; return x; };
      const sel = (c.selectie || []).map(fit), per = {}; sel.forEach(s => { per[s.id] = s; });
      const elf = (c.eigen || []).map(id => per[id]).filter(Boolean);
      if (elf.length === 11 && new Set(c.eigen).size === 11){ c.elf = elf; c.bank = sel.filter(s => c.eigen.indexOf(s.id) < 0).sort((x, y) => y.kw - x.kw).slice(0, 6); }
      else { c.elf = (c.elf || []).map(fit); c.bank = (c.bank || []).map(fit); }
    }
    /* de loting: een vaste schud op de dag, zodat opnieuw openen hetzelfde schema geeft */
    const r = C.rng(C.hash(dag + ":loting")), sl = plek.filter(Boolean);
    for (let i = sl.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), x = sl[i]; sl[i] = sl[j]; sl[j] = x; }
    /* (v736) geen macht van twee (tien clubs): eerst een voorronde met net genoeg wedstrijden, de rest stroomt in.
       Bij tien clubs: twee wedstrijden in de voorronde, daarna acht clubs in de kwartfinales. De winnaars van de
       voorronde komen in verschillende kwartfinales (eerst de even plekken). */
    let maat = 1; while (maat < sl.length) maat *= 2;
    let ronde = sl, m = 0, voorronde = maat !== sl.length; const wedstrijden = [];
    if (voorronde){ const over = sl.length - maat / 2, half = maat / 2, volg = []; for (let i = 0; i < half; i += 2) volg.push(i); for (let i = 1; i < half; i += 2) volg.push(i); const met = volg.slice(0, over); ronde = []; let k = half; for (let i = 0; i < half; i++){ ronde.push(sl[i]); ronde.push(met.indexOf(i) >= 0 ? sl[k++] : null); } }
    while (ronde.length > 1){
      const door = [], naam = voorronde ? "voorronde" : C.bekerRonde(ronde.length); voorronde = false;
      for (let i = 0; i < ronde.length; i += 2){
        const A = ronde[i], B = ronde[i + 1];
        if (!A || !B){ door.push(A || B || null); continue; }
        m++;
        [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = 100; }));
        const sim = speel(A, B, C.hash(dag + ":" + m), 0);
        if (sim.score[0] === sim.score[1]) sim.pens = strafschoppen(A, B, C.hash(dag + ":" + m + ":pens"));
        const winst = sim.pens ? (sim.pens.stand[0] > sim.pens.stand[1] ? 0 : 1) : (sim.score[0] > sim.score[1] ? 0 : 1);
        await this.ctx.storage.put("wed:" + dag + ":0:" + m, { dag, div: 0, beker: true, vriend: true, rondeNaam: naam, ronde: 1, gespeeld: nu, thuis: kopVan(A), uit: kopVan(B), ids: [A.id, B.id], sim });
        wedstrijden.push({ m, ronde: naam, t: A.naam, u: B.naam, s: sim.score, p: sim.pens ? sim.pens.stand : null, clubs: [A, B].map(c => ({ naam: c.naam, k1: c.k1, k2: c.k2, logo: c.logo, vorm: c.vorm, letters: c.letters, emb: c.emb })) });
        door.push(winst ? B : A);
      }
      ronde = door;
    }
    const vt = { dag, nr: nr || 0, naam: VRIEND.naam, mist, gevonden: plek.filter(Boolean).map(c => c.naam), winnaar: ronde[0] ? ronde[0].naam : "", wedstrijden };
    /* zonder wedstrijden niets bewaren: dan zoekt een volgende poging opnieuw */
    if (wedstrijden.length) await this.ctx.storage.put("vriend:" + basis, vt);
    return vt;
  }
  /* De troostfinale van de Klassenbeker speelt tien minuten voor de finale (v695), zodat het digibord beide wedstrijden
     kan laten zien. troostOm geeft dat moment, of 0 als er geen troostfinale meer te spelen is. */
  troostOm(nu){
    const b = this.lg.beker;
    if (!b || b.klaar || !b.rondes || !b.rondes.length) return 0;
    const fin = b.rondes[b.rondes.length - 1], t = b.troost;
    if (fin.length !== 1 || fin[0].door || !t || t.door || !t.a || !t.b) return 0;
    return C.volgendeBeker(nu) - TROOST_VOOR;
  }
  /* de uitslag wacht in b.troost.res tot de finale: bekerSpelen deelt hem dan uit, met het brons erbij */
  async troostSpelen(nu, finale, test){
    const b = this.lg.beker, nr = b.rondes.length;
    const dag = test ? C.dagVan(nu - 3600000) + "-b" + ((this.lg.bekerTestNr || (this.lg.bekerDagen || []).length) + 1) : C.dagVan(finale - 3600000);
    b.troost.res = await this.speelTroost(b.troost, dag, nu, 1, { beker: true, nr: b.nr, rondeNaam: "troostfinale", ronde: nr }, nr - 1, "btroost");
    this.vies = false; await this.bewaarLiga();
  }
  async bekerSpelen(nu, test){
    if (MOTOR_PROEF) try { await this.motorGeheugenLaden(); } catch (e){}
    const lg = this.lg; lg.bekerDagen = lg.bekerDagen || [];
    /* de lokale test telt zelf door: bekerDagen houdt er maar veertig vast */
    if (test) lg.bekerTestNr = (lg.bekerTestNr || lg.bekerDagen.length) + 1;
    const dag = C.dagVan(nu - 3600000) + (test ? "-b" + lg.bekerTestNr : "");
    if (lg.bekerDagen.indexOf(dag) >= 0) return;
    const b = await this.zorgBeker();
    if (!b || b.klaar){ if (this.vies){ this.vies = false; await this.bewaarLiga(); } return; }
    const ronde = b.rondes[b.rondes.length - 1], nr = b.rondes.length, naam = C.bekerRonde(ronde.length * 2, nr - 1), res = {}, bekerUit = [], bekerWeds = [];
    for (let m = 0; m < ronde.length; m++){
      const w = ronde[m];
      if (w.door) continue;
      const A = w.a ? await this.snapVan(w.a) : null, B = w.b ? await this.snapVan(w.b) : null;
      /* vrij in de eerste ronde, of de tegenstander is gestopt: door zonder te spelen */
      if (!A || !B){ w.door = A ? w.a : B ? w.b : w.a; w.walk = !!(w.a && w.b); continue; }
      [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = C.fitNu(s, nu); }));
      const bk = "beker:" + b.nr + ":" + nr + ":" + w.a + ":" + w.b, bv = null;
      /* (v740) de finale van de Klassenbeker speelt de voetbalmotor: de herhaling laat dan de hele wedstrijd zien zoals hij gespeeld is.
         Gaat daar iets mis, dan speelt de gewone berekening de finale. */
      let sim = null;
      if (ronde.length === 1 && MOTOR_FINALE) try { sim = speelMotor(A, B, C.hash(dag + ":beker:" + m), R.thuisVoordeel(A.stadion || 1)); } catch (e){ sim = null; console.error("clubbaas: finale met de motor mislukt", e && e.stack || e); }
      if (!sim) sim = zoekUitslag(p => speel(A, B, C.hash(dag + ":beker:" + m + (p ? ":" + p : "")), R.thuisVoordeel(A.stadion || 1)), x => x.score, bv ? bv.score : null);
      if (sim.score[0] === sim.score[1]) sim.pens = zoekUitslag(p => strafschoppen(A, B, C.hash(dag + ":pens:" + m + (p ? ":" + p : ""))), x => x.stand, bv && bv.pens ? bv.pens : null);
      if (lg.vast) delete lg.vast;
      bekerUit.push({ t: A.naam, u: B.naam, s: sim.score, p: sim.pens ? sim.pens.stand : null });
      bekerWeds.push({ A, B, sim, m, rondeNaam: naam });
      const winst = sim.pens ? (sim.pens.stand[0] > sim.pens.stand[1] ? 0 : 1) : (sim.score[0] > sim.score[1] ? 0 : 1);
      w.s = sim.score; if (sim.pens) w.p = sim.pens.stand; w.door = winst ? w.b : w.a; w.dag = dag; w.m = m;
      await this.ctx.storage.put("wed:" + dag + ":0:" + m, { dag, div: 0, beker: true, rondeNaam: naam, ronde: nr, gespeeld: nu, thuis: kopVan(A), uit: kopVan(B), ids: [A.id, B.id], sim });
      this.bordBeker(dag, m, A, B, "Klassenbeker", naam, nu);
      [A, B].forEach((c, z) => {
        const door = winst === z, kost = sim.moeKost ? sim.moeKost[z] : R.moe[C.tactiek(c.tactiek).druk], moe = {}, t2 = z ? A : B;
        Object.keys(sim.gespeeld[z]).forEach(id => { moe[id] = Math.round(kost * sim.gespeeld[z][id]); });
        res[c.id] = { beker: true, nr: b.nr, rondeNaam: naam, ronde: nr, m, div: 0, thuis: z === 0, tegen: t2.naam, voor: sim.score[z], tegenGoals: sim.score[1 - z],
          pens: sim.pens ? [sim.pens.stand[z], sim.pens.stand[1 - z]] : null, u: door ? "w" : "v", door, munten: R.bekerMunten(door, nr, sim.score[z]), t: nu, moe, sp: spelerCijfers(sim, A, B)[z], scorers: sim.momenten.filter(m2 => m2.s === "goal" && m2.k === z).map(m2 => m2.naam),
          tk: { k1: t2.k1, k2: t2.k2, logo: t2.logo, vorm: t2.vorm, letters: t2.letters, emb: t2.emb } };
      });
    }
    if (ronde.length === 1 && b.troost){
      if (b.troost.res){ Object.assign(res, b.troost.res); delete b.troost.res; }
      else Object.assign(res, await this.speelTroost(b.troost, dag, nu, 1, { beker: true, nr: b.nr, rondeNaam: "troostfinale", ronde: nr }, nr - 1, "btroost"));
    }
    const verder = ronde.map(w => w.door).filter(Boolean);
    if (verder.length <= 1){
      b.klaar = true; b.winnaar = verder[0] || null;
      if (b.winnaar){ const ws = await this.ctx.storage.get("snap:" + b.winnaar); if (ws){ await this.nieuwsOveral("beker", ws.naam + " wint Klassenbeker " + b.nr + "!"); try { await this.bekerKrant(dag, "Klassenbeker", naam, bekerWeds, bekerUit, ws.naam, null, "", C.hash(dag + ":bk")); } catch (e){} } }
      if (b.winnaar){
        if (!res[b.winnaar]) res[b.winnaar] = { beker: true, nr: b.nr, rondeNaam: naam, ronde: nr, walk: true, door: true, u: "w", munten: 0, t: nu, moe: {} };
        res[b.winnaar].winnaar = true; res[b.winnaar].munten += R.bekerWinst;
      }
      const fin = ronde[0];
      b.tweede = fin && fin.a && fin.b && b.winnaar ? (b.winnaar === fin.a ? fin.b : fin.a) : null;
      b.derde = b.troost ? b.troost.door || null : null;
      if (b.tweede && res[b.tweede]){ res[b.tweede].plek = 2; res[b.tweede].munten += R.bekerZilver; }
      if (b.derde && res[b.derde]){ res[b.derde].plek = 3; res[b.derde].munten += R.bekerBrons; }
    } else {
      const volgende = [];
      for (let i = 0; i < verder.length; i += 2) volgende.push({ a: verder[i], b: verder[i + 1] || null });
      b.rondes.push(volgende);
      if (volgende.length === 1) b.troost = troostVan(ronde);
      if (bekerUit.length) try { await this.bekerKrant(dag, "Klassenbeker", naam, bekerWeds, bekerUit, null, volgende, C.bekerRonde(volgende.length * 2, nr), C.hash(dag + ":bk")); } catch (e){}
    }
    await this.bresZet(dag, res);
    lg.bekerDagen.push(dag);
    if (lg.bekerDagen.length > 40){ const oud = lg.bekerDagen.shift(); await this.bresZet(oud, null); }
    this.vies = false;
    await this.bewaarLiga();
  }
  /* de beker voor de pagina: alle rondes met de clubs, de uitslagen en hoe jouw club ervoor staat */
  async bekerOverzicht(mijnId){
    const b = await this.zorgBeker();
    if (!b) return null;
    const kopjes = {};
    const kop = async id => {
      if (!id) return null;
      if (!kopjes[id]){ const s = await this.snapLees(id); let dv = 0; for (const d of Object.keys(this.lg.divs)) if (this.lg.divs[d].clubs.indexOf(id) >= 0) dv = +d; kopjes[id] = s ? { ster: s.ster || null, naam: s.naam, k1: s.k1, k2: s.k2, logo: s.logo, vorm: s.vorm, letters: s.letters, emb: s.emb, div: dv } : { naam: "gestopte club", weg: true }; }
      return Object.assign({ jij: id === mijnId }, kopjes[id]);
    };
    const rondes = [];
    for (let r = 0; r < b.rondes.length; r++){
      const rij = [];
      for (const w of b.rondes[r]) rij.push({ a: await kop(w.a), b: await kop(w.b), s: w.s || null, p: w.p || null, door: w.door ? (w.door === w.a ? "a" : "b") : null, walk: !!w.walk, dag: w.dag || "", m: w.m });
      rondes.push({ naam: C.bekerRonde(b.rondes[r].length * 2, r), wedstrijden: rij });
    }
    /* hoeveel rondes er nog komen, voor een leeg schema achter de huidige ronde */
    let over = b.rondes[b.rondes.length - 1].length, nog = [];
    while (!b.klaar && over > 1){ over = Math.ceil(over / 2); nog.push(C.bekerRonde(over * 2, b.rondes.length + nog.length)); }
    const ik = { mee: false, door: false, tegen: null };
    const laatste = b.rondes[b.rondes.length - 1];
    b.rondes.forEach((ronde, r) => ronde.forEach(w => { if (w.a === mijnId || w.b === mijnId){ ik.mee = true; ik.ronde = C.bekerRonde(ronde.length * 2, r); ik.uit = !!w.door && w.door !== mijnId; } }));
    const nu = laatste.filter(w => !w.door && (w.a === mijnId || w.b === mijnId))[0];
    if (nu){ ik.tegen = nu.b ? await kop(nu.a === mijnId ? nu.b : nu.a) : null; ik.thuis = nu.a === mijnId; ik.vrij = !nu.b; }
    const t = b.troost;
    if (t && (t.a === mijnId || t.b === mijnId)){
      ik.ronde = "troostfinale"; ik.uit = false; ik.troost = true;
      if (!t.door && t.a && t.b){ ik.tegen = await kop(t.a === mijnId ? t.b : t.a); ik.thuis = t.a === mijnId; }
    }
    const troost = t ? { a: await kop(t.a), b: await kop(t.b), s: t.s || null, p: t.p || null, door: t.door ? (t.door === t.a ? "a" : "b") : null, walk: !!t.walk, dag: t.dag || "", m: t.m } : null;
    return { nr: b.nr, seizoen: b.seizoen, klaar: b.klaar, winnaar: b.winnaar ? await kop(b.winnaar) : null, tweede: await kop(b.tweede), derde: await kop(b.derde), troost, rondes, nog, volgende: C.volgendeBeker(Date.now()), ik };
  }
  /* de clubs van een divisie, op hun plek in het schema: eerst de echte clubs, dan computerclubs tot de
     grootte van de divisie. uit.vrij is nog een computerclub, voor de vriendschappelijke wedstrijd van wie vrij is. */
  async deelnemers(div){
    const d = this.lg.divs[div], mensen = [], spelersBezet = Object.assign({}, await this.laadEig());
    for (const id of d.clubs){ const s = await this.ctx.storage.get("snap:" + id); if (s){ huurVoorbij(s); mensen.push(s); (s.elf || []).concat(s.bank || []).forEach(x => { spelersBezet[x.naam] = 1; }); } }
    const gem = mensen.length ? mensen.reduce((a, s) => a + s.kw, 0) / mensen.length : 56;
    const trGem = mensen.length ? mensen.reduce((a, s) => a + (s.trGem || 1), 0) / mensen.length : 1;
    const bezet = mensen.map(s => String(s.naam).toLowerCase()), namen = C.BOTCLUBS.filter(n => bezet.indexOf(n.toLowerCase()) < 0);
    const kleuren = C.KLEUREN.map(k => k[0]).filter(k => k !== "#14224C" && k !== "#1A1C24"), logos = Object.keys(C.LOGOS), forms = Object.keys(C.FORMATIES);
    const uit = mensen.slice();
    const P = this.grootte(d);
    for (let i = mensen.length; i <= P; i++){
      const id = "bot:" + div + ":" + i, zaad = id + ":" + this.lg.seizoen, rr = C.rng(C.hash(zaad));
      const spelers = C.startSelectie(zaad, gem - 2 + (rr() - 0.5) * 8, spelersBezet).map(s => Object.assign(s, { fit: 95, fitT: 0 }));
      const formatie = forms[Math.floor(rr() * forms.length)], basis = C.besteElf(spelers, formatie, 0), per = {};
      spelers.forEach(s => { per[s.id] = s; });
      const lv = Math.max(1, Math.min(10, Math.round(trGem + (rr() - 0.5) * 2)));
      const k1 = kleuren[(div * 5 + i * 3) % kleuren.length];
      /* opeenvolgende namen uit de lijst, zodat geen twee computerclubs hetzelfde heten */
      uit.push({ id, bot: true, naam: namen[(div * 7 + this.lg.seizoen * 5 + i) % namen.length], k1, k2: k1 === "#FBF6F1" ? "#204ECF" : "#FBF6F1", patroon: C.PATRONEN[i % 4][0], logo: logos[(div + i) % logos.length], vorm: C.LOGOVORMEN[(div + i * 2) % C.LOGOVORMEN.length][0],
        stadion: 1 + Math.floor(rr() * 3), tr: { snelheid: lv, schieten: lv, passen: lv, verdedigen: lv, keepen: lv }, formatie,
        tactiek: { stijl: ["verdedigend", "gebalanceerd", "aanvallend"][Math.floor(rr() * 3)], druk: "midden", via: ["midden", "vleugels", "lang"][Math.floor(rr() * 3)] },
        elf: basis.map(x => per[x]), bank: spelers.filter(s => basis.indexOf(s.id) < 0) });
    }
    uit.vrij = uit.pop();
    return uit;
  }
  stand0(){ return { p: 0, w: 0, g: 0, v: 0, dv: 0, dt: 0 }; }
  standSort(d){
    const st = c => (c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0();
    return (x, y) => { const a = st(x), b = st(y); return b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv; };
  }
  async ligaFetch(p, o, url){
    const lg = await this.laadLiga();
    try { await this.klokNakijken(); } catch (e){ console.error("clubbaas: klok nakijken mislukt", e && e.stack || e); }
    /* een club zet meldingen aan of uit: de liga houdt bij wie hij een seintje moet sturen, en zet de klok erop */
    if (p === "/testklok"){ /* alleen bereikbaar via /test/klok, en die werkt alleen lokaal */
      const nu = +o.nu || Date.now(), dagen = lg.dagen;
      if (o.dagen) lg.dagen = o.dagen;
      const open = this.openMomenten(nu), volg = this.volgendAlarm(nu), tel = C.speeldagenTot(nu, "2026-12-31");
      lg.dagen = dagen;
      if (o.zet){ await this.ctx.storage.setAlarm(+o.zet); }
      return json({ open: open.map(x => new Date(x).toISOString()), volgend: new Date(volg).toISOString(), wekker: (await this.ctx.storage.getAlarm()) ? new Date(await this.ctx.storage.getAlarm()).toISOString() : null, telt: tel.slice(0, 3) });
    }
    if (p === "/pushclub"){
      const id = String(o.id || ""); lg.push = lg.push || {};
      if (id && !!lg.push[id] !== !!o.aan){
        if (o.aan) lg.push[id] = 1; else delete lg.push[id];
        await this.bewaarLiga();
        await this.ctx.storage.setAlarm(this.volgendAlarm(Date.now()));
      }
      return json({ ok: true });
    }
    /* alleen lokaal (via /test/pushnu): een ronde meldingen nu versturen */
    if (p === "/pushnu") return json(await this.pushRonde(Date.now(), ["wed", "beker", "kerst"].indexOf(o.soort) >= 0 ? o.soort : "vragen"));
    /* beheer: de winkansen van de volgende speelronde in een divisie. Elke wedstrijd 200 keer gespeeld in het
       geheugen, met de echte selecties, tactieken, training en de fitheid op het moment van de wedstrijd.
       Er wordt niets bewaard en niets aan de competitie veranderd. */
    if (p === "/beheer-kans" && o.kerst){
      /* de volgende ronde van de Kerstbeker: in de poules telt gelijk, in de knock-out volgen strafschoppen */
      const k = lg.kerst || await this.zorgKerst(Date.now()), N = 200, wed = [], mo = kansVraag(o); let ix = -1;
      if (!k || k.klaar) return json({ kerst: true, wed, klaar: !!(k && k.klaar), geen: !k });
      this.kerstQ(k);
      const ko = Math.log2(k.q); let stap = -1;
      for (let st = 0; st < 3 + ko; st++) if (!k.gespeeld[st]){ stap = st; break; }
      if (stap < 0) return json({ kerst: true, wed, klaar: true });
      const poule = stap < 3, t = k.dagen[poule ? stap : k.dagen.length - ko + (stap - 3)] || 0;
      let paren = [];
      if (poule) k.groepen.forEach(g => (g.rondes[stap] || []).forEach(w => paren.push({ a: w[0], b: w[1], groep: g.naam })));
      else paren = k.ko.length ? k.ko[k.ko.length - 1].filter(w => !w.door) : [];
      for (const w of paren){
        const A = await this.ctx.storage.get("snap:" + w.a), B = await this.ctx.storage.get("snap:" + w.b); if (!A || !B) continue;
        [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(sp => { sp.fitW = C.fitNu(sp, t || Date.now()); }));
        ix++; if (mo){ if (ix !== mo.i) continue; return json(Object.assign({ i: ix }, kansMotor(A, B, "kkans:" + k.nr + ":" + stap + ":" + w.a + ":" + w.b, R.thuisVoordeel(A.stadion || 1), null, !poule, mo.van, mo.n))); }
        const tel = [0, 0, 0], door = [0, 0], uit = {}, goals = [0, 0];
        for (let i = 0; i < N; i++){
          const zaad = "kkans:" + k.nr + ":" + stap + ":" + w.a + ":" + w.b + ":" + i, x = speelWedstrijd(A, B, C.hash(zaad), R.thuisVoordeel(A.stadion || 1)).score;
          let wn = x[0] > x[1] ? 0 : x[0] < x[1] ? 1 : -1, sleutel = x[0] + "-" + x[1];
          if (!poule && wn < 0){ const ps = strafschoppen(A, B, C.hash(zaad + ":pens")).stand; wn = ps[0] > ps[1] ? 0 : 1; sleutel += " (" + ps[0] + "-" + ps[1] + " ns)"; }
          tel[x[0] > x[1] ? 0 : x[0] === x[1] ? 1 : 2]++; if (wn >= 0) door[wn]++; uit[sleutel] = (uit[sleutel] || 0) + 1; goals[0] += x[0]; goals[1] += x[1];
        }
        wed.push({ a: w.a, b: w.b, groep: w.groep || "", thuis: A.naam, uit: B.naam, n: N,
          kans: tel.map(v => Math.round(v / N * 1000) / 10), door: door.map(v => Math.round(v / N * 1000) / 10), goals: goals.map(g => Math.round(g / N * 10) / 10),
          uitslagen: Object.keys(uit).sort((x, y) => uit[y] - uit[x]).slice(0, 3).map(u => ({ u, p: Math.round(uit[u] / N * 1000) / 10 })) });
      }
      if (mo) return json({ motor: true, geen: true });
      return json({ kerst: true, nr: k.nr, poule, stap, rondeNaam: poule ? "poulefase, ronde " + (stap + 1) : (paren.length ? C.bekerRonde(paren.length * 2) : "knock-out"), t, wed, wacht: !poule && !paren.length });
    }
    if (p === "/beheer-kans" && o.beker){
      /* de volgende ronde van de Klassenbeker: na 90 minuten gelijk, dan strafschoppen */
      const b = await this.zorgBeker(), t = C.volgendeBeker(Date.now()), N = 200, wed = [], mo = kansVraag(o); let ix = -1;
      if (!b || b.klaar){ if (this.vies){ this.vies = false; await this.bewaarLiga(); } return json({ beker: true, t, wed, klaar: !!(b && b.klaar) }); }
      const ronde = b.rondes[b.rondes.length - 1], nr = b.rondes.length;
      for (const w of ronde){
        if (w.door || !w.a || !w.b) continue;
        const A = await this.ctx.storage.get("snap:" + w.a), B = await this.ctx.storage.get("snap:" + w.b); if (!A || !B) continue;
        [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = C.fitNu(s, t); }));
        ix++; if (mo){ if (ix !== mo.i) continue; if (this.vies){ this.vies = false; await this.bewaarLiga(); } return json(Object.assign({ i: ix }, kansMotor(A, B, "bkans:" + b.nr + ":" + nr + ":" + w.a + ":" + w.b, R.thuisVoordeel(A.stadion || 1), null, true, mo.van, mo.n))); }
        const tel = [0, 0, 0], door = [0, 0], uit = {}, goals = [0, 0];
        for (let i = 0; i < N; i++){
          const zaad = "bkans:" + b.nr + ":" + nr + ":" + w.a + ":" + w.b + ":" + i, x = speelWedstrijd(A, B, C.hash(zaad), R.thuisVoordeel(A.stadion || 1)).score;
          let k = x[0] > x[1] ? 0 : x[0] < x[1] ? 1 : -1, sleutel = x[0] + "-" + x[1];
          if (k < 0){ const ps = strafschoppen(A, B, C.hash(zaad + ":pens")).stand; k = ps[0] > ps[1] ? 0 : 1; sleutel += " (" + ps[0] + "-" + ps[1] + " ns)"; }
          tel[x[0] > x[1] ? 0 : x[0] === x[1] ? 1 : 2]++; door[k]++; uit[sleutel] = (uit[sleutel] || 0) + 1; goals[0] += x[0]; goals[1] += x[1];
        }
        wed.push({ a: w.a, b: w.b, thuis: A.naam, uit: B.naam, bot: [false, false], n: N,
          kans: tel.map(v => Math.round(v / N * 1000) / 10), door: door.map(v => Math.round(v / N * 1000) / 10), goals: goals.map(g => Math.round(g / N * 10) / 10),
          uitslagen: Object.keys(uit).sort((x, y) => uit[y] - uit[x]).slice(0, 3).map(k => ({ u: k, p: Math.round(uit[k] / N * 1000) / 10 })) });
      }
      if (this.vies){ this.vies = false; await this.bewaarLiga(); }
      if (mo) return json({ motor: true, geen: true });
      return json({ beker: true, nr: b.nr, rondeNaam: C.bekerRonde(ronde.length * 2, b.rondes.length - 1), t, wed });
    }
    if (p === "/beheer-kans"){
      const div = +o.div || 1, d = lg.divs[div];
      if (!d || !d.clubs.length) return json({ fout: "deze divisie bestaat niet" }, 404);
      await this.zorgRest(div);
      const deel = await this.deelnemers(div), perId = {}, t = C.volgendeWedstrijd(Date.now()), N = 200, wed = [], mo = kansVraag(o); let ix = -1;
      deel.forEach(c => { perId[c.id] = c; (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = c.bot ? 95 : C.fitNu(s, t); }); });
      for (const [a, b] of (this.komend(d)[0] || [])){
        const A = perId[a], B = perId[b]; if (!A || !B) continue;
        ix++; if (mo){ if (ix !== mo.i) continue; if (this.vies){ this.vies = false; await this.bewaarLiga(); } return json(Object.assign({ i: ix }, kansMotor(A, B, "kans:" + div + ":" + a + ":" + b, R.thuisVoordeel(A.stadion || 1), { vorm: [(d.vorm || {})[a] || "", (d.vorm || {})[b] || ""] }, false, mo.van, mo.n))); }
        const tel = [0, 0, 0], uit = {}, goals = [0, 0], ja = JSON.stringify(A), jb = JSON.stringify(B);
        for (let i = 0; i < N; i++){
          const x = speelWedstrijd(JSON.parse(ja), JSON.parse(jb), C.hash("kans:" + div + ":" + a + ":" + b + ":" + i), R.thuisVoordeel(A.stadion || 1), { vorm: [(d.vorm || {})[a] || "", (d.vorm || {})[b] || ""] }).score;
          tel[x[0] > x[1] ? 0 : x[0] === x[1] ? 1 : 2]++; uit[x[0] + "-" + x[1]] = (uit[x[0] + "-" + x[1]] || 0) + 1; goals[0] += x[0]; goals[1] += x[1];
        }
        wed.push({ a, b, thuis: A.naam, uit: B.naam, bot: [!!A.bot, !!B.bot], n: N, kans: tel.map(v => Math.round(v / N * 1000) / 10), goals: goals.map(g => Math.round(g / N * 10) / 10),
          uitslagen: Object.keys(uit).sort((x, y) => uit[y] - uit[x]).slice(0, 3).map(k => ({ u: k, p: Math.round(uit[k] / N * 1000) / 10 })) });
      }
      if (this.vies){ this.vies = false; await this.bewaarLiga(); }
      if (mo) return json({ motor: true, geen: true });
      return json({ div, ronde: lg.ronde + 1, t, wed });
    }
    /* een uitslag vastzetten via beheer bestaat sinds v688 niet meer; een oude lg.vast wordt bij het spelen weggegooid */
    if (p === "/docentveil"){ await this.laadEig(); const v = await this.laadVeil(+o.div || 1), d = this.docentVeil(+o.div || 1, Math.random); if (d){ v.lijst.push(Object.assign(d, { eind: this.eindVanDag(Date.now(), +o.div || 1) })); await this.ctx.storage.put("veil:" + (+o.div || 1), v); await this.bewaarEig(); } return json({ ok: !!d, naam: d && d.naam }); }
    if (p === "/huurklaar"){ (lg.huur || []).forEach(h => { h.tot = 0; }); await this.bewaarLiga(); return json({ ok: true }); }
    /* Voorstellen tussen leerlingenclubs (lg.vs) en huur (lg.huur); zie /vs-nieuw in de club */
    if (p === "/vs-lijst" || p === "/vs-nieuw" || p === "/vs-antwoord" || p === "/vs-uitvoer"){
      await this.vsOpruimen();
      const id = String(o.id || ""), nu = Date.now(), lijst = async () => {
        const div = +o.div || 1, toon = lg.divs[+o.kijk] && lg.divs[+o.kijk].clubs.length ? +o.kijk : div, d = lg.divs[toon], clubs = [];
        for (const cid of (d ? d.clubs : [])){
          if (cid === id) continue;
          const sn = await this.ctx.storage.get("snap:" + cid);
          if (!sn) continue;
          clubs.push({ id: vsSleutel(cid), naam: sn.naam, k1: sn.k1, k2: sn.k2, logo: sn.logo, vorm: sn.vorm, letters: sn.letters, emb: sn.emb, spelers: (sn.selectie || sn.elf.concat(sn.bank)).map(x => ({ id: x.id, naam: x.naam, pos: x.pos, rol: x.rol, kw: x.kw, huur: !!x.huur, vast: this.vsVastVrij(sn) ? 0 : this.vsVast(x.naam), ...(x.jg ? { jeugd: true } : {}), ...(x.pt ? { pot: x.pt } : {}), ...(x.cw || x.cg ? { car: { w: x.cw || 0, g: x.cg || 0 } } : {}) })) });
        }
        const kort = x => ({ id: x.id, vanNaam: x.vanNaam, naarNaam: x.naarNaam, speler: x.speler, soort: x.soort, dagen: x.dagen, bedrag: x.bedrag, tegen: x.tegen, status: x.status, tot: x.tot, zin: x.zin || undefined, zin2: x.zin2 || undefined });
        /* een andere divisie bekijken: de regels die daar gelden, zodat het scherm ze kan laten zien */
        const kruis = toon === div ? null : { grens: await this.vsKruisGrens(div, toon), koop: R.vsKruisKoop.map(v => v * this.prijsIdx()), huur: R.vsKruisHuur.map(v => v * this.prijsIdx()), idx: this.prijsIdx(), n: this.vsKruisWeek(id, "van"), uit: this.vsKruisWeek(id, "naar"), max: R.vsKruisMax + await this.vsDagExtra(id), dagen: R.vsVastDagen, slot: R.vsKruisSlot, dicht: this.vsKruisDicht() };
        return { open: true, dicht: this.vsKerstDicht(), clubs, div, toon, divs: Object.keys(lg.divs).filter(k => lg.divs[k].clubs.some(c => c !== id)).map(Number).sort((a, b) => a - b), kruis, koop: { n: this.vsWeek(id), max: await this.vsMaxVan(id), dagen: R.vsVastDagen }, in: lg.vs.filter(x => x.naar === id).map(kort), uit: lg.vs.filter(x => x.van === id).map(kort),
          huur: lg.huur.filter(h => h.van === id || h.naar === id).map(h => ({ naam: h.speler.naam, tot: h.tot, uit: h.van === id, club: h.van === id ? h.naarNaam : h.vanNaam })) };
      };
      if (p === "/vs-lijst") return json(await lijst());
      if (p === "/vs-nieuw"){
        const div = +o.div || 1, d = lg.divs[div], wens = String(o.naar || ""), naar = Object.values(lg.divs).flatMap(x => x.clubs).find(c => vsSleutel(c) === wens || c === wens) || "";   /* een pagina die nog open stond, stuurt het oude id */
        const divNaar = +(Object.keys(lg.divs).filter(k => lg.divs[k].clubs.indexOf(naar) >= 0)[0] || 0);
        if (!d || d.clubs.indexOf(id) < 0 || !divNaar || naar === id) return json({ fout: "je kunt alleen bieden bij de club van een andere leerling" });
        const sn = await this.ctx.storage.get("snap:" + naar), sp = sn && (sn.selectie || sn.elf.concat(sn.bank)).filter(x => x.id === String(o.speler || ""))[0];
        if (!sp) return json({ fout: "deze speler speelt niet meer bij die club" });
        if (sp.huur) return json({ fout: sp.naam + " is gehuurd en kan niet weg" });
        if (lg.vs.some(x => x.van === id && x.naar === naar && x.speler.id === sp.id)) return json({ fout: "je hebt al een voorstel voor " + sp.naam });
        if (lg.vs.filter(x => x.van === id).length >= R.vsMax) return json({ fout: "je hebt al " + R.vsMax + " voorstellen open staan" });
        const x = { id: "vs" + willekeur(8), div, van: id, vanNaam: String(o.naam || "een club").slice(0, 24), naar, naarNaam: sn.naam, speler: { id: sp.id, naam: sp.naam, rol: sp.rol, pos: sp.pos, kw: sp.kw },
          soort: o.soort === "huur" ? "huur" : "koop", dagen: o.soort === "huur" ? ([3, 7, 14, 0].indexOf(+o.dagen) >= 0 ? +o.dagen : 7) : 0, bedrag: Math.floor(+o.bedrag || 0), tegen: 0, status: "open", t: nu, tot: nu + R.vsUren * 3600000 };
        if (o.zin) x.zin = String(o.zin).slice(0, C.VS_ZINMAX);
        if (divNaar !== div) x.divNaar = divNaar;
        { const nee = await this.vsMag(x, id) || await this.vsKruisMag(x, id, x.bedrag); if (nee) return json({ fout: nee }); }
        lg.vs.push(x); await this.bewaarLiga();
        await this.pushBod(naar, x.vanNaam + " wil " + sp.naam + (x.soort === "huur" ? " huren" : " kopen"), "Bekijk het voorstel bij Transfers. Het verloopt na " + R.vsUren + " uur.");
        return json({ ok: true, vs: x.id, lijst: await lijst() });
      }
      const x = lg.vs.filter(y => y.id === String(o.vs || ""))[0];
      if (!x) return json({ fout: "dit voorstel is er niet meer" });
      if (p === "/vs-uitvoer"){
        /* de verkoper verwerkt een afgesproken koop (na een tegenbod); lukt het niet, dan krijgt de bieder zijn munten terug */
        if (x.naar !== id || x.status !== "akkoord") return json({ fout: "dit voorstel is er niet meer" });
        if (!o.speler){ await this.meld(x.van, { s: "vsTerug", vs: x.id, bedrag: x.tegen, naam: x.speler.naam, club: x.naarNaam, reden: "weg" }); lg.vs = lg.vs.filter(y => y !== x); await this.bewaarLiga(); return json({ ok: false }); }
        return json({ ok: true, tot: await this.vsDoen(x, o.speler) });
      }
      const keuze = String(o.keuze || "");
      if (x.naar === id){
        if (x.status !== "open") return json({ fout: "nu is de andere club aan de beurt" });
        if (keuze === "ja"){ if (!o.speler) return json({ fout: "geen speler" }); const nee = await this.vsMag(x, id) || await this.vsKruisMag(x, id, x.bedrag); if (nee) return json({ fout: nee }); return json({ ok: true, tot: await this.vsDoen(x, o.speler) }); }
        if (keuze === "tegen"){ const nee = await this.vsKruisMag(x, id, Math.floor(+o.bedrag || 0)); if (nee) return json({ fout: nee }); x.status = "tegen"; x.tegen = Math.floor(+o.bedrag || 0); if (o.zin) x.zin2 = String(o.zin).slice(0, C.VS_ZINMAX); else delete x.zin2; x.tot = nu + R.vsUren * 3600000; await this.bewaarLiga(); return json({ ok: true }); }
        await this.meld(x.van, { s: "vsTerug", vs: x.id, bedrag: x.bedrag, naam: x.speler.naam, club: x.naarNaam, reden: "nee", zin: o.zin ? String(o.zin).slice(0, C.VS_ZINMAX) : undefined });
        lg.vs = lg.vs.filter(y => y !== x); await this.bewaarLiga();
        return json({ ok: true });
      }
      if (x.van === id){
        if (keuze === "ja"){
          if (x.status !== "tegen") return json({ fout: "er is nog geen tegenbod" });
          { const nee = await this.vsMag(x, id) || await this.vsKruisMag(x, id, x.tegen); if (nee) return json({ fout: nee }); }
          x.status = "akkoord"; x.tot = nu + 3 * 864e5;
          await this.meld(x.naar, { s: "vsAkkoord", vs: x.id, spelerId: x.speler.id, soort: x.soort, bedrag: x.tegen, club: x.vanNaam });
          await this.bewaarLiga();
          return json({ ok: true });
        }
        if (x.status === "akkoord") return json({ fout: "de koop is al afgesproken" });
        lg.vs = lg.vs.filter(y => y !== x); await this.bewaarLiga();
        return json({ ok: true });
      }
      return json({ fout: "dit voorstel is niet van jou" });
    }
    /* beheer: de markt en de veilingen van de eerstvolgende extra transferdag vooraf maken, bekijken en
       losse spelers vervangen (o.vervang: het id, o.div). Lokaal kan een test een andere dag kiezen (o.testDag). */
    if (p === "/beheer-markt"){
      const ex = C.volgendExtra(Date.now()), dag = o.testDag || (ex ? C.dagVan(ex) : "");
      if (!dag) return json({ fout: "er staat geen extra transferdag op het programma" });
      await this.laadEig();
      const divs = [];
      for (const div of Object.keys(lg.divs).map(Number).sort((a, b) => a - b)){
        let plan = await this.maakPlan(div, dag);
        if (!plan) continue;
        if (o.vervang && +o.div === div) plan = await this.vervangInPlan(div, dag, plan, String(o.vervang));
        if (o.testDag && o.reset){ const m = await this.ctx.storage.get("markt:" + div), v = await this.ctx.storage.get("veil:" + div); if (m){ m.dag = ""; await this.ctx.storage.put("markt:" + div, m); } if (v){ v.dag = ""; await this.ctx.storage.put("veil:" + div, v); } }
        /* wie er nu op de markt staat en blijft (zoals laadMarkt het op die dag doet): onder de grens, en bij een volle markt gaan de oudste eraf */
        const m = await this.ctx.storage.get("markt:" + div), kwMax = (R.marktMaxKw || {})[dag] || 99;
        const nu = m && m.dag !== dag ? m.spelers.filter(s => s.kw <= kwMax) : [], teVeel = Math.max(0, nu.length + plan.spelers.length - R.marktMax(this.clubsIn(div)));
        const blijvers = nu.slice(teVeel).map(s => ({ id: s.id, naam: s.naam, rol: s.rol, pos: s.pos, kw: s.kw, prijs: s.prijs, club: s.club }));
        divs.push({ div, naam: C.divNaam(div), spelers: plan.spelers, veilingen: plan.veilingen, blijvers, weg: (m ? m.spelers.length - nu.length : 0) + teVeel, blijft: blijvers.length });
      }
      await this.bewaarEig();
      const kv = ex ? C.koopVanaf(ex) : null;
      return json({ dag, opent: ex, kopen: kv ? kv.uur : "", tot: ex ? C.extraVenster(ex)[1] : 0, kwMax: (R.marktMaxKw || {})[dag] || 0, divs });
    }
    if (p === "/wisseltest"){
      /* alleen lokaal bereikbaar (/test/marktwissel): twee spelers op de markt van divisie 2 worden 80 en 76, daarna de wissel */
      const b = (await this.ctx.storage.get("markt:2")) || { seizoen: lg.seizoen, dag: "", v3: true, spelers: [{ id: "wt1", naam: "Wissel Een", rol: "CM", pos: "MID", kw: 60, prijs: 300 }, { id: "wt2", naam: "Wissel Twee", rol: "SP", pos: "AAN", kw: 60, prijs: 300 }, { id: "wt3", naam: "Wissel Drie", rol: "CV", pos: "VER", kw: 66, prijs: 200 }] };
      b.spelers[0].kw = 80; b.spelers[1].kw = 76; await this.ctx.storage.put("markt:2", b); await this.ctx.storage.delete("marktwissel:1");
      const r = await this.marktWissel(), a1 = await this.ctx.storage.get("markt:1"), b1 = await this.ctx.storage.get("markt:2");
      return json({ r, top2: Math.max.apply(null, b1.spelers.map(s => s.kw)), n1: a1.spelers.length, n2: b1.spelers.length, weer: await this.marktWissel() });
    }
    /* beheer: de markt van een divisie met de hand open of dicht zetten, en een bekerronde op een andere tijd.
       { markt: { div, open, tot } | { div, weg: 1 } } en { beker: { dag, uur, min } | { dag, weg: 1 } } */
    if (p === "/beheer-inst"){
      const nu = Date.now(); lg.inst = lg.inst || {};
      if (o.markt){
        const div = +o.markt.div || 0, tot = Math.round(+o.markt.tot || 0);
        if (!lg.divs[div]) return json({ fout: "die divisie is er niet" }, 400);
        lg.inst.markt = lg.inst.markt || {};
        if (o.markt.weg) delete lg.inst.markt[div];
        else {
          const open = !!o.markt.open;
          if (open && !tot) return json({ fout: "kies tot wanneer de markt open is" }, 400);
          if (tot && (tot < nu + 60000 || tot > nu + 90 * 864e5)) return json({ fout: "kies een moment in de komende drie maanden" }, 400);
          lg.inst.markt[div] = { open, tot, sinds: nu };
        }
      }
      if (o.beker){
        const dag = String(o.beker.dag || ""), uur = Math.round(+o.beker.uur), min = Math.round(+o.beker.min || 0);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dag) || isNaN(Date.parse(dag + "T12:00:00Z"))) return json({ fout: "kies een datum" }, 400);
        lg.inst.beker = lg.inst.beker || {};
        if (o.beker.weg) delete lg.inst.beker[dag];
        else {
          if (new Date(dag + "T12:00:00Z").getUTCDay() !== 5) return json({ fout: "de beker speelt op vrijdag: kies een vrijdag" }, 400);
          if (!(uur >= 7 && uur <= 20) || !(min >= 0 && min <= 59)) return json({ fout: "kies een tijd tussen 7.00 en 20.59 uur" }, 400);
          const x = Date.parse(dag + "T" + String(uur).padStart(2, "0") + ":" + String(min).padStart(2, "0") + ":00Z"), t = x - C.verschil(x);
          if (t < nu + 5 * 60000) return json({ fout: "dat moment is al voorbij of te dichtbij" }, 400);
          if (C.vakantieVan(t)) return json({ fout: "op die dag is het vakantie: dan is er geen bekerronde" }, 400);
          if (t < C.seizoenVanaf(lg.seizoen)) return json({ fout: "het nieuwe seizoen begint pas op " + C.dagVan(C.seizoenVanaf(lg.seizoen)).split("-").reverse().join("-") + ": kies een latere vrijdag" }, 400);
          lg.inst.beker[dag] = [uur, min];
        }
        /* oude dagen opruimen, de tijden doorzetten en de klok opnieuw zetten */
        const gisteren = C.dagVan(nu - 864e5);
        Object.keys(lg.inst.beker).forEach(d => { if (d < gisteren) delete lg.inst.beker[d]; });
        zetBekerTijden(lg.inst.beker);
        await this.ctx.storage.setAlarm(this.volgendAlarm(nu));
      }
      /* (2.0) een update uit het schema (C.UPDATES) eerder aan, uit, of op een ander moment */
      if (o.update){
        const id = String(o.update.id || ""), t = Math.round(+o.update.t || 0);
        /* (2.1) of een los onderdeel (C.LOSDELEN) aan of uit, wat er ook met de datum is */
        const deel = String(o.update.deel || "");
        /* of de aanloop naar seizoen 2: alles tegelijk aan of uit (hype: "alles"), of een onderdeel eerder, later of uit */
        const hype = String(o.update.hype || "");
        if (hype){
          if (hype !== "alles" && !C.HYPE.some(x => x.id === hype)) return json({ fout: "dat onderdeel is er niet" }, 400);
          const u = lg.inst.updates = lg.inst.updates || {}, h = u.hype = u.hype || {};
          if (hype === "alles"){ if (!o.update.aan === !o.update.uit) return json({ fout: "kies aan of uit" }, 400); if (o.update.uit) h.uit = 1; else delete h.uit; }
          else if (o.update.weg) delete h[hype];
          else if (o.update.aan) h[hype] = { aan: nu }; /* sinds wanneer: krantHype schrijft dan zo nodig een nieuw artikel */
          else if (o.update.uit) h[hype] = { uit: 1 };
          else if (t > nu - 60000 && t < nu + 200 * 864e5) h[hype] = { t };
          else return json({ fout: "kies een moment in de komende maanden" }, 400);
          if (!Object.keys(h).length) delete u.hype;
        }
        /* 2.2.2 is alleen de regel op de roadmap: die volgt het toernooi zelf */
        else if (!deel && id === "2.2.2") return json({ fout: "de Lentebeker regel je onder het kopje Lentebeker" }, 400);
        else if (deel ? !C.LOSDELEN.some(x => x[0] === deel) : !C.UPDATES.some(u => u.id === id)) return json({ fout: deel ? "dat onderdeel is er niet" : "die update is er niet" }, 400);
        if (deel && !o.update.aan === !o.update.uit) return json({ fout: "kies aan of uit" }, 400);
        lg.inst.updates = lg.inst.updates || {};
        const elfV = id === "2.4" && !deel && !hype ? elfVoor(lg, nu) : null;   /* het Elftal van het jaar hoort bij 2.4 */
        if (hype){ /* staat hierboven al goed */ }
        else if (deel){
          const d = lg.inst.updates.delen = lg.inst.updates.delen || {};
          if (o.update.uit) d[deel] = 0; else delete d[deel];
          if (!Object.keys(d).length) delete lg.inst.updates.delen;
        }
        else if (o.update.weg) delete lg.inst.updates[id];
        else if (o.update.aan) lg.inst.updates[id] = { aan: 1 };
        else if (o.update.uit) lg.inst.updates[id] = { uit: 1 };
        else if (t > nu - 60000 && t < nu + 200 * 864e5) lg.inst.updates[id] = { t };
        else return json({ fout: "kies een moment in de komende maanden" }, 400);
        zetSchema(lg.inst.updates);
        if (elfV){ const r = await elfNa(this, elfV, nu); await this.klokZet(nu); if (r.fout || r.verzet) await this.pushBeheer(r.fout ? "Het Elftal van het jaar blijft uit: " + r.fout + "." : "Het Elftal van het jaar is doorgeschoven, zodat er genoeg tijd is. Kijk in Beheer naar de nieuwe tijden."); }
      }
      /* de Lentebeker: uit, aan, de loting of de finale op een ander moment, of terug naar het schema */
      if (o.lente){
        const u = lg.inst.updates = lg.inst.updates || {}, fout = lenteZet(this, u, o.lente, nu); if (fout) return json({ fout }, 400);
        zetSchema(u); await this.ctx.storage.setAlarm(this.volgendAlarm(nu));
      }
      /* (2.4) de tip van de docent: een vak, eventueel een onderdeel, en een korte reden. { delen: vak } geeft alleen de onderdelen om uit te kiezen */
      if (o.tip){
        const vak = String(o.tip.delen || o.tip.vak || ""), u = lg.inst.updates = lg.inst.updates || {};
        if (o.tip.weg) delete u.tip;
        else {
          if (vak !== "topo" && VRAAGVAKKEN.indexOf(vak) < 0) return json({ fout: "kies een vak" }, 400);
          let delen; if (vak === "topo") delen = TOPO.map(x => [x[0], x[1]]); else { const l = await laadVragen(this.env, String(o.origin || ""), vak), d = (vak === "aard" && aardApart() ? aardZonderTopo(l) : l).delen || {}; delen = Object.keys(d).map(x => [x, d[x]]); }
          if (o.tip.delen) return json({ ok: true, delen });
          const tp = String(o.tip.tp || ""), deel = delen.find(x => x[0] === tp); if (tp && !deel) return json({ fout: "dat onderdeel is er niet" }, 400);
          const reden = String(o.tip.reden || "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
          /* het filter is gemaakt voor namen en is streng: het houdt ook gewone schoolwoorden tegen. Zeg dan welk woord het is */
          if (vies(reden) && !o.tip.toch){ const w = reden.split(/[\s,.!?;:]+/).find(x => x && vies(x)); return json({ fout: (w ? "Het naamfilter houdt het woord \"" + w + "\" tegen." : "Het naamfilter leest in deze zin een scheldwoord, ook als dat over twee woorden heen loopt.") + " Soms is dat een gewoon woord. Is dit goed voor leerlingen? Klik dan op Toch klaarzetten." , toch: 1 }, 400); }
          /* tot en met zondag. Zet je hem op zondag, dan is hij voor de week erna */
          const d = C.dagVan(nu), wd = new Date(d + "T12:00:00Z").getUTCDay(), ma = Date.parse(d + "T00:00:00Z") + (wd ? 8 - wd : 8) * 864e5;
          u.tip = { vak, tp: tp || undefined, deel: deel ? String(deel[1]).slice(0, 60) : undefined, reden: reden || undefined, van: nu, tot: ma - C.verschil(ma) };
        }
        zetSchema(u);
      }
      await this.bewaarLiga();
      const vensters = {};
      Object.keys(lg.divs).forEach(k => { const vn = this.venster(+k); vensters[k] = { open: vn.open, dicht: vn.dicht || 0, opent: vn.opent || 0 }; });
      return json({ ok: true, inst: this.instUit(), vensters });
    }
    /* (2.0) een apparaat van de docent dat een melding krijgt als een ronde misgaat; proef stuurt er meteen een */
    if (p === "/beheer-wacht"){
      if (!pushOpenbaar(this.env)) return json({ fout: "meldingen staan nog niet aan op de server" });
      let subs = (await this.ctx.storage.get("beheerpush")) || [];
      if (o.sub){ const x = pushGeldig(o.sub); if (!x) return json({ fout: "dit apparaat kan geen meldingen krijgen" }); subs = subs.filter(y => y.e !== x.e).concat(x).slice(-3); }
      if (typeof o.uit === "string") subs = subs.filter(y => y.e !== o.uit);
      await this.ctx.storage.put("beheerpush", subs);
      return json({ ok: true, n: subs.length, gestuurd: o.sub ? await this.pushBeheer("Zo ziet een melding eruit. Er is nu niets aan de hand.") : 0 });
    }
    /* (2.0) dagtotalen: hoeveel clubs een onderdeel gebruikten. Geen namen en geen kenmerken van clubs. */
    if (p === "/gebruik"){
      const sl = "gebruik:" + C.dagVan(Date.now()), g = (await this.ctx.storage.get(sl)) || {};
      (Array.isArray(o.f) ? o.f : []).forEach(f => { if (g[f] || Object.keys(g).length < 80) g[f] = (g[f] || 0) + 1; });
      await this.ctx.storage.put(sl, g);
      return json({ ok: true });
    }
    if (p === "/eregalerij"){
      if (!C.updateAan("2.2")) return json({ fout: "de eregalerij is nog niet open" });
      const id = String(o.id || ""), uit = (lg.huur || []).filter(h => h.van === id && h.speler).map(h => h.speler.naam);
      return json(await erelijstLees(this.ctx.storage, id, Array.isArray(o.namen) ? o.namen.slice(0, 80).map(String) : [], uit));
    }
    /* (2.1) alle clubs die een plaats kozen. Zonder id: een club-id is het account van een leerling */
    if (p === "/landkaart"){
      if (!C.landkaartAan()) return json({ fout: "de kaart is nu niet open" }, 409);
      const uit = [], nr = {}, ik = String(o.id || "");
      /* wie er in de spelersbus van een club zit: de hele selectie op alfabet, zodat je de opstelling er niet aan ziet */
      if (typeof o.bus === "string"){
        for (const div of Object.keys(lg.divs)) for (const id of lg.divs[div].clubs){
          const s = await this.ctx.storage.get("snap:" + id); if (!s || s.bot || s.naam !== o.bus || (o.d && +o.d !== +div) || (o.pl && s.plaats !== o.pl) || !globalThis.CBPLAATSEN.plek(s.plaats)) continue;
          const l = (s.selectie || (s.elf || []).concat(s.bank || [])).filter(x => x && x.naam).map(x => x.naam).sort();
          return json({ spelers: l });
        }
        return json({ fout: "deze club staat niet op de kaart" }, 404);
      }
      for (const div of Object.keys(lg.divs).map(Number).sort((a, b) => a - b)) for (const id of lg.divs[div].clubs){
        const s = await this.ctx.storage.get("snap:" + id); if (!s || s.bot || !globalThis.CBPLAATSEN.plek(s.plaats)) continue;
        nr[id] = uit.length;
        uit.push({ naam: s.naam, k1: s.k1, k2: s.k2, logo: s.logo, vorm: s.vorm, letters: s.letters, emb: s.emb, div, plaats: s.plaats, stadion: s.stadion || 1, stadionNaam: s.stadionNaam || "", stoelen: s.stoelen || undefined, bus: s.bus, jij: id === String(o.id || "") ? 1 : undefined });
      }
      /* de spelersbussen (v824): de wedstrijden van de volgende speelronde als [nummer thuisclub, nummer uitclub] in de lijst hierboven. Alleen
         als beide clubs op de kaart staan. zonder: zoveel wedstrijden van echte clubs missen nog een plaats. mijn: waarom jouw bus niet rijdt */
      const ritten = []; let zonder = 0, mijn = "";
      for (const div of Object.keys(lg.divs)){
        const d = lg.divs[div], echt = id => d.clubs.indexOf(id) >= 0;
        for (const w of (d.rest && this.komend(d)[0]) || []){
          if (nr[w[0]] != null && nr[w[1]] != null){ ritten.push([nr[w[0]], nr[w[1]]]); continue; }
          const bot = !echt(w[0]) || !echt(w[1]); if (!bot) zonder++;
          if (w[0] === ik || w[1] === ik) mijn = bot ? "computer" : nr[ik] == null ? "jij" : "ander";
        }
      }
      return json({ clubs: uit, ritten, zonder, mijn, om: C.volgendeWedstrijd(Date.now()) });
    }
    /* (2.4) een seizoen voor het clubboek: de spelers en de mooiste wedstrijd, een keer uitgerekend en daarna bewaard */
    if (p === "/boekseizoen"){
      const id = String(o.id || ""), sz = Math.floor(+o.seizoen) || 0, sl = "boek:" + id + ":" + sz;
      if (!id || sz < 1 || sz >= lg.seizoen) return json({ fout: "dat seizoen is nog niet klaar" }, 409);
      const oud = await this.ctx.storage.get(sl); if (oud && oud.v === BOEK_V) return json({ boek: oud });
      const boek = boekSeizoen(await this.seizoenWeds(id, sz), id, carVanWed);
      if (boek.n) await this.ctx.storage.put(sl, boek);
      return json({ boek });
    }
    /* Jouw seizoen: een keer uitgerekend uit de bewaarde wedstrijden, daarna bewaard */
    if (p === "/seizoenfilm"){
      const id = String(o.id || ""), sz = Math.floor(+o.seizoen) || 0, sl = "film:" + id + ":" + sz;
      if (!id || sz < 1 || sz >= lg.seizoen) return json({ fout: "dat seizoen is nog niet klaar" }, 409);
      const oud = await this.ctx.storage.get(sl); if (oud && oud.v === FILM_V) return json({ film: oud });
      const film = filmVan(await this.seizoenWeds(id, sz), id, carVanWed);
      if (film.n) await this.ctx.storage.put(sl, film);
      return json({ film });
    }
    /* (2.3) de eerste wedstrijd en de eerste goal van een talent bij deze club, uit de uitslagen die er nog zijn */
    if (p === "/talentbegin"){
      const id = String(o.id || ""), s = { id: String(o.sp || ""), naam: String(o.naam || ""), pos: String(o.pos || "") }, per = { [s.id]: { tel: { w: 0, g: 0 } } }, l = [];
      for (const dag of lg.dagen){ const res = await this.resVan(dag); if (res && res[id]) l.push(res[id]); }
      for (const dag of lg.bekerDagen || []){ const res = await this.bresVan(dag); if (res && res[id]) l.push(res[id]); }
      l.sort((a, b) => (a.t || 0) - (b.t || 0)).forEach(x => talentStap(per, [s], x));
      return json({ ok: true, m1: per[s.id].m1, g1: per[s.id].g1, n1: per[s.id].n1, tel: per[s.id].tel });
    }
    if (p === "/talentgoal"){
      const wie = String(o.id || "") + "|" + String(o.sp || ""), al = lg.talGoal = lg.talGoal || [];
      if (lg.divs[+o.div] && al.indexOf(wie) < 0){
        lg.talGoal = al.concat(wie).slice(-400);
        await this.nieuws(+o.div, "talent", (o.nul ? "Eerste keer de nul! Talent " : "Eerste goal! Talent ") + String(o.naam || "").slice(0, 40) + " van " + String(o.club || "").slice(0, 24) + (o.nul ? " hield voor het eerst zijn doel schoon, tegen " : " scoorde voor het eerst voor zijn club, tegen ") + String(o.tegen || "").slice(0, 30) + ".");
        await this.bewaarLiga();
      }
      return json({ ok: true });
    }
    if (p === "/jeugdnieuws"){
      const l = (Array.isArray(o.namen) ? o.namen : []).map(x => String(x).slice(0, 40)).slice(0, 2);
      if (lg.divs[+o.div] && l.length){ await this.nieuws(+o.div, "transfer", "Jeugddag: " + String(o.club || "").slice(0, 24) + " kiest voor " + l.join(" en ") + "."); await this.bewaarLiga(); }
      return json({ ok: true });
    }
    /* (2.0) voor de openbare roadmap: alleen wat beheer aan het schema veranderde */
    /* de tip van de docent (2.4) is voor de leerlingen, niet voor de openbare roadmap */
    if (p === "/traileraan") return json({ aan: (o.nr === 2 ? C.film2Aan : C.trailerAan)(+o.nu || Date.now()) });
    /* (2.4) het Elftal van het jaar: het stembiljet, een stem, de show en beheer */
    if (p === "/elfjaar") return json(await elfLees(this, String(o.id || ""), Date.now(), { kopVan }));
    if (p === "/elfstem"){ const r = await elfStem(this, String(o.id || ""), o, Date.now()); return json(r, r.fout ? 409 : 200); }
    if (p === "/elfshow"){ const r = await elfShow(this, String(o.sleutel || ""), Date.now(), { kopVan }, !!o.binnen); return json(r, r.fout ? (r.mis ? 403 : 409) : 200); }
    if (p === "/elfboek") return json({ elf: await elfBoek(this, String(o.id || ""), String(o.jaar || ""), Date.now(), { kopVan }) });
    if (p === "/beheer-elfjaar"){ const r = await elfBeheer(this, o, Date.now()); return json(r, r.fout ? 400 : 200); }
    /* alleen lokaal (/test/elfjaar): gegevens uit de test neerzetten, om de pagina mee te bouwen */
    if (p === "/elftest"){ const z = o.zet || {}; for (const k of Object.keys(z)) if (/^(ej|snap:)/.test(k)) await this.ctx.storage.put(k, z[k]); if (o.ej) lg.ej = o.ej; if (o.updates){ lg.inst = Object.assign(lg.inst || {}, { updates: o.updates }); zetSchema(o.updates); } this.ejMem = null; this.snapMem = null; await this.bewaarLiga(); await this.klokZet(Date.now()); return json({ ok: true, ej: lg.ej }); }
    if (p === "/updates") return json({ updates: Object.assign({}, (lg.inst && lg.inst.updates) || {}, { tip: undefined }) });
    /* (2.1) alleen voor een club, na /beheer-zet: deze teksten staan nog in kopieen van zijn embleem (zie EMBWEG) */
    if (p === "/embleemweg"){
      const l = this.embWeg || []; (Array.isArray(o.t) ? o.t : []).forEach(t => { if (o.i && t && !l.some(x => x.i === o.i && x.t === t)) l.push({ i: String(o.i), t: String(t) }); });
      this.embWeg = l.slice(-EMBWEG_MAX); voegEmbWeg(this.embWeg); await this.ctx.storage.put("embweg", this.embWeg);
      return json({ ok: true });
    }
    /* (2.4) alleen voor een club. Zonder naam: de clubnamen die de docent weghaalde. Met naam (na /beheer-zet): er een bij */
    if (p === "/naamweg"){
      const l = (await this.ctx.storage.get("naamweg")) || [];
      if (o.i && o.o && o.n && o.o !== o.n){ l.push({ i: String(o.i), o: String(o.o), n: String(o.n) }); await this.ctx.storage.put("naamweg", l.slice(-NAAMWEG_MAX)); }
      return json({ ok: true, lijst: l });
    }
    if (p === "/beheer-lijst"){
      await this.marktWissel();
      for (const k of Object.keys(lg.divs)){ await this.marktVers(+k); await this.zorgInhaalVeil(+k); }
      if (!this.gz) this.gz = (await this.ctx.storage.get("gz")) || {};
      const divs = [];
      for (const k of Object.keys(lg.divs).map(Number).sort((a, b) => a - b)){
        const d = lg.divs[k], clubs = [];
        for (const id of d.clubs){
          const s = await this.ctx.storage.get("snap:" + id); if (!s) continue;
          const st = d.st[id] || this.stand0();
          clubs.push({ id, naam: s.naam, k1: s.k1, k2: s.k2, stadionNaam: s.stadionNaam || "", sponsor: s.sponsor || "", letters: s.letters || "", rugnaam: (s.rug && s.rug.naam) || "", embleemTekst: KLEDING.eigenTeksten(s.emb).join(" / "), doek: DOEK.vol(s), doekEigen: !!(s.doek && s.doek.d && s.doek.d.tekst !== undefined), doekWeg: s.doekWeg, logo: s.logo, vorm: s.vorm, emb: s.emb, vast: !!s.naamVast, marktUit: verlengUit(s), p: st.p || 0, gezien: this.gz[id] || 0, leer: (await this.ctx.storage.get("leer:" + id)) || null,
            kw: Math.round(elfKw(s) * 10) / 10, kr: krachtVan(s), sel: (sl => sl.length ? Math.round(sl.reduce((a, x) => a + (x.kw || 0), 0) / sl.length * 10) / 10 : 0)(s.selectie || (s.elf || []).concat(s.bank || [])) });
        }
        clubs.sort((a, b) => b.p - a.p || a.naam.localeCompare(b.naam));
        /* het gemiddelde van de elf over de clubs van leerlingen, zoals de inhaalregeling het gebruikt */
        const gem = clubs.length ? Math.round(clubs.reduce((a, c) => a + c.kw, 0) / clubs.length * 10) / 10 : 0;
        const heel = hulpHeel(lg.seizoen), gemKr = clubs.reduce((a, c) => a + c.kr, 0) / Math.max(1, clubs.length);
        clubs.forEach(c => { c.verschil = Math.round((c.kw - gem) * 10) / 10; c.inhaal = (heel ? Math.round((gemKr - c.kr) * 10) / 10 : gem - c.kw) >= R.achterstand; delete c.kr; });
        /* de transfermarkt van dit moment, zoals hij bewaard is: hier wordt niets gemaakt of ververst */
        const mk = (await this.ctx.storage.get("markt:" + k)) || { spelers: [] }, vl = (await this.ctx.storage.get("veil:" + k)) || { lijst: [] }, vn = this.venster(k);
        const markt = { open: vn.open, extra: !!vn.extra, dicht: vn.dicht || 0, opent: vn.opent || 0, dag: mk.dag || "", hand: this.hand(k) ? { open: !!this.hand(k).open, tot: this.hand(k).tot || 0 } : null,
          spelers: (mk.spelers || []).map(x => ({ naam: x.naam, rol: x.rol, pos: x.pos, kw: x.kw, prijs: x.prijs, club: x.club || "" })).sort((x, y) => y.kw - x.kw),
          veilingen: (vl.lijst || []).filter(x => !x.klaar).map(x => ({ inhaal: !!x.inhaal, naam: x.naam, rol: x.rol, pos: x.pos, kw: x.kw, start: x.start, bod: x.bod || 0, doorNaam: x.doorNaam || "", eind: x.eind || 0 })).sort((x, y) => y.kw - x.kw) };
        divs.push({ div: k, clubs, gem, heel, markt });
      }
      const nuB = Date.now(), klok = { nu: nuB, open: this.openMomenten(nuB).filter(x => x < nuB - 120000), wekker: await this.ctx.storage.getAlarm(), log: (lg.klokLog || []).slice(-12) };
      const gebruik = {}; for (let i = 0; i < 28; i++){ const dg = C.dagVan(nuB - i * 864e5), g = await this.ctx.storage.get("gebruik:" + dg); if (g) gebruik[dg] = g; }
      const wacht = { sleutel: pushOpenbaar(this.env), n: ((await this.ctx.storage.get("beheerpush")) || []).length };
      /* voor het draaiboek: wanneer de laatste speelronde van een seizoen was, en de play-offs als die nog komen */
      const slot = await this.probeer("slot voor beheer", async () => this.slotLaatst(await this.slotdagen())) || 0, po = lg.playoff && !lg.playoff.klaar ? lg.playoff.t : 0;
      return json({ slot, playoff: po, seizoen: lg.seizoen, ronde: lg.ronde, rondes: this.rondes(), extra: lg.extra || [], week: weekVan(C.dagVan(Date.now())), divs, klok, gebruik, wacht, inst: this.instUit(), verleng: verlengNu(Date.now()).map(g => ({ tot: g.tot, clubs: g.namen.length })) });
    }
    if (p === "/inschrijven"){
      const id = String(o.id || "");
      for (const k of Object.keys(lg.divs)) if (lg.divs[k].clubs.indexOf(id) >= 0) return json({ div: +k, dag: lg.dagen[lg.dagen.length - 1] || "", seizoen: lg.seizoen });
      const nrs = Object.keys(lg.divs).map(Number).sort((a, b) => b - a), pakket = await this.startPakket();
      let div = nrs.filter(n => lg.divs[n].clubs.length < C.maxDivisie(lg.seizoen))[0];
      if (!div){ div = (nrs[0] || 0) + 1; lg.divs[div] = { clubs: [], st: {}, botSt: {}, p: R.perDivisie, start: lg.ronde, rest: null }; }
      const dv = lg.divs[div];
      if (dv.clubs.length) await this.zorgRest(div);
      const plek = dv.clubs.length, was = this.grootte(dv);
      dv.clubs.push(id); dv.st[id] = this.stand0();
      if (plek < was){
        /* er is nog een computerclub: je neemt zijn plek en zijn wedstrijden over, met nul punten */
        const bot = "bot:" + div + ":" + plek;
        delete (dv.botSt || {})[bot];
        if (dv.rest) dv.rest.forEach(w => { if (w[0] === bot) w[0] = id; if (w[1] === bot) w[1] = id; });
        this.planWeg(dv.rest);
      } else {
        /* geen computerclub meer: de divisie groeit en de nieuwe club speelt nog twee keer tegen iedereen,
           eerst een keer tegen elke club, daarna de returns */
        dv.p = dv.clubs.length;
        /* voor de eerste speelronde: gewoon een nieuw rondeschema voor iedereen */
        if (!lg.ronde){ dv.rest = null; delete dv.ex; }
        else if (dv.rest){
          const heen = [], terug = [];
          dv.clubs.forEach((c, i) => { if (c === id) return; heen.push(i % 2 ? [id, c] : [c, id]); terug.push(i % 2 ? [c, id] : [id, c]); });
          dv.rest = dv.rest.concat(heen.concat(terug).slice(0, this.pastNog()));
          /* (v807) duurt het zo langer dan het seizoen, dan vervallen er extra wedstrijden, eerst van de clubs die er nog de meeste hebben */
          const tot = this.rondes() - lg.ronde;
          while (dv.ex && this.plan(dv.rest).length > tot){
            const n = {}; dv.rest.forEach(w => { n[w[0]] = (n[w[0]] || 0) + 1; n[w[1]] = (n[w[1]] || 0) + 1; });
            /* helpt alleen als de drukste club er zelf een extra wedstrijd in heeft */
            const max = Math.max(...Object.values(n)), weg = dv.rest.map((w, i) => [i, w[2] && (n[w[0]] === max || n[w[1]] === max) ? n[w[0]] + n[w[1]] : -1]).reduce((a, b) => b[1] >= a[1] ? b : a);
            if (weg[1] < 0) break; dv.rest = dv.rest.filter((w, i) => i !== weg[0]);
          }
        }
      }
      await this.snapZet(id, o);
      await this.werkRondes(); this.vies = false;
      await this.bewaarLiga();
      /* gespeeld: zoveel speelrondes van dit seizoen heeft deze divisie al achter de rug (voor de instaphulp) */
      return json(Object.assign({ div, dag: lg.dagen[lg.dagen.length - 1] || "", seizoen: lg.seizoen, gespeeld: Math.max(0, lg.ronde - (dv.start || 0)) }, pakket ? { pakket: { kw: pakket.kw, tr: pakket.tr } } : {}));
    }
    if (p === "/uit"){
      const id = String(o.id || "");
      for (const k of Object.keys(lg.divs)){
        const d = lg.divs[k];
        if (d.clubs.indexOf(id) < 0) continue;
        await this.zorgRest(+k);
        d.clubs = d.clubs.filter(x => x !== id); delete (d.st || {})[id];
        /* zijn wedstrijden gaan naar de computerclub die zijn plek inneemt */
        const bot = "bot:" + k + ":" + d.clubs.length;
        delete (d.botSt || {})[bot];
        if (d.rest) d.rest.forEach(w => { if (w[0] === id) w[0] = bot; if (w[1] === id) w[1] = bot; });
        this.planWeg(d.rest);
      }
      /* wat er nog loopt: voorstellen, huur en biedingen. Een ander krijgt zijn munten of zijn speler meteen terug */
      for (const x of lg.vs || []) if (x.naar === id) await this.meld(x.van, { s: "vsTerug", vs: x.id, bedrag: x.status === "akkoord" ? x.tegen : x.bedrag, naam: x.speler.naam, club: x.naarNaam, reden: "weg" });
      lg.vs = (lg.vs || []).filter(x => x.van !== id && x.naar !== id);
      for (const h of lg.huur || []) if (h.naar === id) await this.meld(h.van, { s: "huurTerug", speler: h.speler, club: h.naarNaam, eerder: true });
      lg.huur = (lg.huur || []).filter(h => h.naar !== id);
      for (const pu of [lg.pupil].concat(Object.values(lg.topper || {}))) if (pu && !pu.klaar && pu.bod) delete pu.bod[id];
      for (const k of Object.keys(lg.divs)){
        const v = await this.ctx.storage.get("veil:" + k), l = ((v && v.lijst) || []).filter(x => !x.klaar && x.door === id);
        l.forEach(x => { x.bod = 0; x.door = x.doorNaam = ""; x.biedingen = []; delete x.bn; });
        if (l.length) await this.ctx.storage.put("veil:" + k, v);
      }
      await this.snapWis(id);
      await this.ctx.storage.delete(["leer:", "eco:", "vmeld:", "vmeldk:", "eens:"].map(v => v + id));
      await erelijstWeg(this.ctx.storage, id);
      await this.probeer("elftal van het jaar, club weg", () => elfWeg(this, id));
      for (const v of ["film:", "boek:"]){ const f = [...(await this.ctx.storage.list({ prefix: v + id + ":" })).keys()]; if (f.length) await this.ctx.storage.delete(f); }
      this.vies = false;
      await this.bewaarLiga();
      await this.laadEig(); await this.laatLos(id); await this.bewaarEig();
      return json({ ok: true });
    }
    /* namen voor (alle) spelers van een club: wat hij had, komt eerst vrij */
    if (p === "/namen"){
      const id = String(o.id || ""), uit = {};
      if (!id) return json({ fout: "geen club" }, 400);
      await this.laadEig();
      if (o.later){
        /* de club kreeg bij zijn start geen namen. Wat vrij is of al van hem is, houdt hij. Is een naam van een ander, dan krijgt de speler een
           nieuwe, behalve als de club al speelde (ook volgens de stand hier): dan houdt hij hem ook */
        const dv = Object.keys(lg.divs).find(k => lg.divs[k].clubs.indexOf(id) >= 0), st = dv && (lg.divs[dv].st || {})[id], gespeeld = !!o.vast || !!(st && st.w + st.g + st.v > 0) || !!(lg.oefen && lg.oefen[id]);
        /* kwam het antwoord bij de start niet aan, dan staan er namen op deze club die hij niet heeft: die komen vrij. Niet wie hij verhuurt of
           net kreeg en nog niet ophaalde */
        const heeft = new Set([].concat(Array.isArray(o.alle) ? o.alle : [], (lg.huur || []).filter(h => h.van === id && h.speler).map(h => h.speler.naam), (await this.meldOpen(id)).filter(x => x.speler).map(x => x.speler.naam)));
        Object.keys(this.eig).forEach(n => { if (this.eig[n] === id && !heeft.has(n)) delete this.eig[n]; });
        (Array.isArray(o.spelers) ? o.spelers : []).slice(0, 40).forEach(s => {
          const nm = String(s.naam || ""); if (!nm) return;
          if (!this.eig[nm]) this.eig[nm] = id;
          if (this.eig[nm] !== id && !gespeeld) uit[String(s.id)] = this.geefNaam(s.rol, +s.kw || 50, id, id + ":" + s.id);
        });
        await this.bewaarEig();
        return json({ namen: uit, gespeeld });
      }
      await this.laatLos(id);
      (o.spelers || []).slice(0, 30).forEach(s => { uit[String(s.id)] = this.geefNaam(s.rol, +s.kw || 50, id, id + ":" + s.id); });
      await this.bewaarEig();
      return json({ namen: uit });
    }
    if (p === "/markt"){
      const div = +o.div || 1, m = await this.laadMarkt(div); await this.zorgInhaalVeil(div); const v = await this.sluitVeilingen(div), nu = Date.now();
      const veilingen = v.lijst.filter(x => (!x.inhaal || o.inhaal) && (!x.klaar || nu - x.eind < 864e5)).map(x => ({ id: x.id, inhaal: !!x.inhaal, naam: x.naam, rol: x.rol, pos: x.pos, kw: x.kw, start: x.start, bod: x.bod, verlengd: !!x.verlengd, doorNaam: x.doorNaam, jij: !!o.id && x.door === String(o.id), eind: x.eind, klaar: x.klaar, waarde: x.waarde || C.waarde(x.kw), biedingen: (x.biedingen || []).slice(-4).reverse().map(b => ({ n: b.n, b: b.b, t: b.t })), bieders: new Set((x.biedingen || []).map(b => b.i)).size, jijBood: !!o.id && (x.biedingen || []).some(b => b.i === String(o.id)), minimum: x.bod ? x.bod + Math.max(R.veilStap, Math.round(x.bod * 0.05 / 10) * 10) : x.start }));
      return json({ spelers: m.spelers, veilingen, venster: this.venster(div) });
    }
    if (p === "/bied"){
      const div = +o.div || 1, id = String(o.id || ""), v = await this.sluitVeilingen(div), x = v.lijst.filter(y => y.id === String(o.veiling || ""))[0], bedrag = Math.floor(+o.bedrag || 0);
      if (!x || x.klaar || x.eind <= Date.now()) return json({ fout: "deze veiling is al afgelopen" });
      { const kv = C.koopVanaf(Date.now()); if (kv) return json({ fout: "bieden kan vandaag pas vanaf " + kv.uur + " uur" }); }
      if (x.inhaal && !o.inhaal) return json({ fout: "deze veiling is alleen voor clubs met de inhaalregeling" });
      if (x.door === id) return json(o.nog && o.bn && x.bn === o.bn ? { ok: true, bod: bedrag } : { fout: "je biedt al het hoogst" });
      const minimum = x.bod ? x.bod + Math.max(R.veilStap, Math.round(x.bod * 0.05 / 10) * 10) : x.start;
      if (bedrag < minimum) return json({ fout: "bied minstens " + minimum + " munten", minimum });
      if (x.door) await this.meld(x.door, { s: "overboden", veiling: x.id, bedrag: x.bod, naam: x.naam, door: String(o.club || "").slice(0, 24) });
      x.bod = bedrag; x.door = id; x.bn = o.bn; x.doorNaam = String(o.club || "een club").slice(0, 24);
      /* de laatste biedingen, voor de geschiedenis op de veilingkaart */
      x.biedingen = (x.biedingen || []).concat([{ i: id, n: x.doorNaam, b: bedrag, t: Date.now() }]).slice(-8);
      /* verlenging: wie overboden wordt, krijgt altijd nog R.veilVerleng minuten om terug te bieden (ook na het sluiten van de markt: de deal was er al) */
      const verleng = R.veilVerleng * 60000;
      if (x.eind - Date.now() < verleng){ x.eind = Date.now() + verleng; x.verlengd = true; }
      await this.ctx.storage.put("veil:" + div, v);
      return json({ ok: true, bod: bedrag });
    }
    if (p === "/rivaalid"){
      const div = +o.div || 1;
      if (!lg.divs[div]) return json({ fout: "je club zit nog niet in een divisie" });
      const deel = await this.deelnemers(div), B = opNaam(deel, o);
      if (B === false) return json({ fout: "de lijst met clubs is veranderd; kies de club opnieuw" });
      if (!B || B.bot || B.id === String(o.id || "")) return json({ fout: "kies een andere club uit je divisie" });
      return json({ id: B.id, naam: B.naam });
    }
    /* het krantarchief: alles wat er van een divisie bewaard is (de laatste 40 artikelen), zonder antwoorden */
    /* de krant van nu, voor een pagina die zonder de artikelen geladen is (licht) */
    /* (2.2) de uitslagen van dit seizoen, voor de Competitie (server/clubbaas-ronde.js) */
    if (p === "/ronde"){
      const div = +o.div || 1;
      if (!lg.divs[div]) return json({ fout: "deze divisie is er niet" }, 404);
      return json(await leesRondes(this.ctx.storage, lg, div, await this.deelnemers(div), +o.r || 0));
    }
    /* (2.2) voor de agenda: je biedingen en wat er eerder dit schooljaar gespeeld is (server/clubbaas-agenda.js) */
    if (p === "/agenda"){
      const id = String(o.id || ""), div = +(Object.keys(lg.divs).filter(k => lg.divs[k].clubs.indexOf(id) >= 0)[0] || 0);
      return json(Object.assign({ ok: true, bod: div ? mijnBod((await this.laadVeil(div)).lijst, id, Date.now()) : [] }, o.oud ? await leesAgenda(this.ctx.storage, lg, id, C.SEIZOENEN) : {}));
    }
    if (p === "/krantnu"){
      const div = +o.div || 1;
      if (!lg.divs[div]) return json({ fout: "deze divisie is er niet" }, 404);
      const kr = krantVoor((await this.ctx.storage.get("krant:" + div)) || []);
      return json({ div, t: (kr[0] && kr[0].t) || 0, krant: elfLogo(kr, await this.deelnemers(div)).map(zonderAntwoord) });
    }
    if (p === "/krantarchief"){
      const div = +o.div || 1;
      if (!lg.divs[div]) return json({ fout: "deze divisie is er niet" }, 404);
      return json({ div, krant: elfLogo((await this.ctx.storage.get("krant:" + div)) || [], await this.deelnemers(div)).map(zonderAntwoord) });
    }
    if (p === "/leescheck"){
      const l = (await this.ctx.storage.get("krant:" + (+o.div || 1))) || [], a = l.find(x => x.id === String(o.art || ""));
      if (!a || !a.lv) return json({ fout: "deze vraag is er niet meer" });
      return json({ ok: true, goed: (+o.keuze) === a.lv.g, juist: a.lv.o[a.lv.g], hint: hintAlinea(a) });
    }
    if (p === "/stem"){
      const div = +o.div || 1, sl = "poll:" + div, pl = await this.ctx.storage.get(sl), i = +o.keuze;
      if (!pl || !pl.opties || !(i >= 0 && i < pl.opties.length)) return json({ fout: "deze vraag is gesloten" });
      pl.stem = pl.stem || {}; pl.stem[String(o.id || "")] = i;
      await this.ctx.storage.put(sl, pl);
      return json({ ok: true, poll: await this.pollUit(div, String(o.id || "")) });
    }
    /* (v736) een club voorspelt de nummers 1 en 2 van een poule van de Kerstbeker; a en b zijn de plek van de club in
       de poule (g.ids). Wijzigen kan tot de eerste poulewedstrijd. lg.kerst.vsp = { clubId: { poule: [id1, id2] } } */
    if (p === "/kerstvoorspel"){
      const k = lg.kerst, id = String(o.id || "");
      if (!k || !id) return json({ fout: "er is geen Kerstbeker" });
      if (!this.kerstVspOpen(k, Date.now())) return json({ fout: "de poules zijn begonnen, voorspellen kan niet meer" });
      const g = k.groepen.filter(x => x.naam === o.g)[0];
      if (!g || !g.ids[o.a] || !g.ids[o.b] || o.a === o.b) return json({ fout: "kies twee verschillende clubs" });
      k.vsp = k.vsp || {}; k.vsp[id] = k.vsp[id] || {}; k.vsp[id][g.naam] = [g.ids[o.a], g.ids[o.b]];
      await this.bewaarLiga();
      return json({ ok: true });
    }
    /* een poule van de Lentebeker voorspellen (hooguit R.lenteVsp), tot de eerste poulewedstrijd */
    if (p === "/lentevoorspel"){ const fout = lenteVoorspel(lg, o, Date.now()); if (fout) return json({ fout }); await this.bewaarLiga(); return json({ ok: true }); }
    if (p === "/voorspel"){
      const div = +o.div || 1, d = lg.divs[div], id = String(o.id || "");
      if (!d || ["1", "X", "2"].indexOf(o.k) < 0) return json({ fout: "kies 1, X of 2" });
      await this.zorgRest(div);
      const w = (this.komend(d)[0] || [])[+o.i];
      if (!w) return json({ fout: "deze wedstrijd is er niet" });
      const sl = "vsp:" + div, v = (await this.ctx.storage.get(sl)) || {};
      if (v.ronde !== lg.ronde + 1){ v.ronde = lg.ronde + 1; v.k = {}; }
      v.k[id] = v.k[id] || {}; v.k[id][w[0] + "|" + w[1]] = o.k;
      await this.ctx.storage.put(sl, v);
      /* (v729) de andere clubs van de divisie zien de nieuwe telling meteen: "v" + { r: ronde, i: wedstrijd, n: [1, X, 2] } over de directe lijn */
      try {
        const sleutel = w[0] + "|" + w[1], n = [0, 0, 0];
        Object.keys(v.k).forEach(c => { const j = ["1", "X", "2"].indexOf((v.k[c] || {})[sleutel]); if (j >= 0) n[j]++; });
        const tekst = "v" + JSON.stringify({ r: v.ronde, i: +o.i, n });
        for (const ws of this.ctx.getWebSockets()){
          try { const a = ws.deserializeAttachment() || {}; if (a.id !== id && d.clubs.indexOf(a.id) >= 0) ws.send(tekst); } catch (e){}
        }
      } catch (e){}
      return json({ ok: true, mijn: v.k[id] ? Object.keys(v.k[id]).length : 0 });
    }
    if (p === "/pers"){
      const div = +o.div || 1, d = lg.divs[div], id = String(o.id || "");
      if (!d || !id) return json({ fout: "geen divisie" });
      if (+o.ronde !== lg.ronde) return json({ fout: "de persconferentie gaat alleen over de laatste speelronde" });
      const zin = C.persZin(String(o.u || ""), o.keuze, String(o.tegen || "").slice(0, 40));
      if (!zin) return json({ fout: "kies uit elk blok een zin" });
      const sl = "pers:" + div, ps = (await this.ctx.storage.get(sl)) || {};
      if (ps.ronde !== lg.ronde){ ps.ronde = lg.ronde; ps.lijst = {}; }
      ps.lijst[id] = { naam: String(o.naam || "").slice(0, 40), zin, t: (ps.lijst[id] && ps.lijst[id].t) || Date.now() };
      await this.ctx.storage.put(sl, ps);
      return json({ ok: true, zin });
    }
    if (p === "/veilmeld"){
      const id = String(o.id || ""), div = +o.div || 1;
      await this.sluitVeilingen(div); await this.sluitPupil(); await this.sluitTopper(div);
      return json({ lijst: await this.meldGeef(id, o.gehad) });
    }
    if (p === "/tegen-scout"){
      const x = await this.volgendeTegen(+o.div || 1, String(o.id || ""));
      if (this.vies){ this.vies = false; await this.bewaarLiga(); }
      if (!x) return json({ fout: "je bent de volgende ronde vrij: er valt niets te scouten" });
      const t = x.t;
      return json({ naam: t.naam, bot: !!t.bot, tijd: x.tijd || 0, formatie: t.formatie, tactiek: x.tactiek, geheim: !!t.geheim, elf: (t.elf || []).map(s => ({ naam: s.naam, pos: s.pos, kw: s.kw, fit: t.bot ? 95 : C.fitNu(s, Date.now()) })) });
    }
    if (p === "/pupil-bied"){
      const pu = await this.pupilNu(Date.now()), id = String(o.id || ""), div = +o.div || 0, b = Math.floor(+o.bedrag || 0);
      if (!pu || pu.klaar || Date.now() >= pu.eind) return json({ fout: "de veiling van de Pupil van de week is voorbij" });
      if (!(div >= 1 && div <= PUPIL.divMax)) return json({ fout: "alleen clubs uit divisie 1 tot en met " + PUPIL.divMax + " kunnen bieden" });
      if (pu.bod[id] && !(o.nog && o.bn && pu.bod[id].bn === o.bn)) return json({ fout: "je hebt al geboden op " + pu.naam });
      if (!(b >= pu.start)) return json({ fout: "bied minstens " + pu.start + " munten" });
      pu.bod[id] = { b, n: String(o.club || "").slice(0, 40), d: div, t: Date.now(), bn: o.bn };
      await this.bewaarLiga();
      return json({ ok: true, week: pu.week, pupil: this.pupilVoor(pu, id) });
    }
    if (p === "/topper-bied"){
      const div = +o.div || 1, pu = await this.topperNu(div, Date.now()), id = String(o.id || ""), b = Math.floor(+o.bedrag || 0);
      if (!pu || pu.klaar || Date.now() >= pu.eind) return json({ fout: "de veiling van de Topper van de week is voorbij" });
      if (!(lg.divs[div] && lg.divs[div].clubs.indexOf(id) >= 0)) return json({ fout: "je club speelt niet in deze divisie" });
      if (pu.bod[id] && !(o.nog && o.bn && pu.bod[id].bn === o.bn)) return json({ fout: "je hebt al geboden op " + pu.naam });
      if (!(b >= pu.start)) return json({ fout: "bied minstens " + pu.start + " munten" });
      pu.bod[id] = { b, n: String(o.club || "").slice(0, 40), t: Date.now(), bn: o.bn };
      await this.bewaarLiga();
      return json({ ok: true, sleutel: "T" + div + ":" + pu.week });
    }
    if (p === "/toppertest"){
      const div = +o.div || 1; lg.topper = lg.topper || {};
      if (o.wis){ const t = lg.topper[div]; if (t){ await this.laadEig(); if (this.eig[t.naam] === "topper:" + div) delete this.eig[t.naam]; await this.bewaarEig(); } delete lg.topper[div]; await this.bewaarLiga(); return json({ ok: true }); }
      if (o.maak && !lg.topper[div]){ const w = TOPPER.vanaf; TOPPER.vanaf = "2026-01-01"; try { await this.topperNu(div, Date.now()); } finally { TOPPER.vanaf = w; } }
      const pu = lg.topper[div];
      if (pu && o.sluit){ pu.eind = Date.now() - 1000; await this.sluitTopper(div); }
      return json({ ok: true, topper: pu || null, idx: lg.prijsIdx || 1 });
    }
    /* (v739) de beoordelingsgesprekken: een kopie per club, alleen voor de docent in beheer */
    if (p === "/gesprek"){
      const id = String(o.id || ""); if (!id) return json({ fout: "geen club" });
      await this.ctx.storage.put("gesprek:" + id, { naam: String(o.naam || "").slice(0, 40), div: o.div | 0, lijst: Array.isArray(o.lijst) ? o.lijst.slice(-12) : [] });
      return json({ ok: true });
    }
    /* de clubs voor de trailer: alleen hoe ze eruitzien (zie clubUit), en wie de docent uitvinkte */
    if (p === "/beheer-trailer"){ const r = await clubsUit(this, o, e => KLEDING.zonderWeg(e, EMBWEG)); return json(r, r.fout ? 409 : 200); }
    if (p === "/beheer-gesprek"){
      const m = await this.ctx.storage.list({ prefix: "gesprek:" }), clubs = [];
      for (const [k, v] of m) clubs.push({ id: k.slice(8), naam: v.naam, div: v.div, lijst: v.lijst || [] });
      clubs.sort((a, b) => (a.div || 99) - (b.div || 99) || String(a.naam).localeCompare(String(b.naam)));
      return json({ delen: C.GESPREK_DELEN, schaal: C.GESPREK_SCHAAL, gesprekken: C.GESPREKKEN, clubs });
    }
    if (p === "/beheer-eco") return json(await this.ecoOverzicht());
    if (p === "/beheer-namen") return json(await this.namenTelling());
    if (p === "/pupiltest"){
      if (o.wis){ if (this.lg.pupil){ await this.laadEig(); if (this.eig[this.lg.pupil.naam] === "pupil") delete this.eig[this.lg.pupil.naam]; await this.bewaarEig(); } delete this.lg.pupil; await this.bewaarLiga(); return json({ ok: true }); }
      const pu = await this.pupilNu(Date.now());
      if (pu && o.sluit){ pu.eind = Date.now() - 1000; await this.sluitPupil(); }
      return json({ ok: true, pupil: this.lg.pupil || null });
    }
    if (p === "/legende-koop"){
      const l = await this.legendeNu();
      if (l.geen || l.id !== String(o.speler || "")) return json({ fout: "deze legende is vandaag niet meer te koop" });
      if (l.verkocht) return json({ fout: l.naam + " is vandaag al gekocht door " + l.verkocht });
      if ((+o.munten || 0) < l.prijs) return json({ fout: "niet genoeg munten" });
      await this.laadEig();
      if (this.eig[l.naam]) return json({ fout: l.naam + " speelt al bij een andere club" });
      this.eig[l.naam] = String(o.id || ""); l.verkocht = String(o.club || "een andere club").slice(0, 24);
      await this.bewaarEig(); await this.bewaarLiga();
      await this.nieuwsOveral("legende", "Legende! " + l.verkocht + " strikt " + l.naam + " voor " + l.prijs + " munten.");
      if (C.updateAan("2.2")) try { await this.krantOveral(Object.assign({ ronde: lg.ronde, dag: C.dagVan(Date.now()) }, schrijfLegende({ club: l.verkocht, naam: l.naam, prijs: l.prijs, kw: l.kw }))); } catch (e){}
      return json({ speler: { id: l.id, naam: l.naam, rol: l.rol, pos: l.pos, kw: l.kw, prijs: l.prijs } });
    }
    if (p === "/koop"){
      if (!this.marktOpen(+o.div || 1) && !(o.verleng && verlengNu(Date.now()).length)) return json({ fout: "de transfermarkt is dicht" });
      { const kv = C.koopVanaf(Date.now()); if (kv) return json({ fout: "vandaag kun je pas vanaf " + kv.uur + " uur kopen; verkopen kan al wel" }); }
      const div = +o.div || 1, m = await this.laadMarkt(div), i = m.spelers.findIndex(x => x.id === String(o.speler || ""));
      if (i < 0) return json({ fout: "deze speler is net door een andere club gekocht" });
      const sp = m.spelers[i];
      const prijs = kortingPrijs(sp.prijs, sp.terug ? 0 : Math.max(0, Math.min(R.marktKorting, +o.korting || 0)));
      /* (2.2) de prijs waar de leerling ja op zei (gezien): is hij intussen hoger, bijvoorbeeld omdat de korting stopte, dan gaat de koop niet door */
      if (typeof o.gezien === "number" && o.gezien < prijs) return json({ fout: "de prijs is nu " + prijs + " munten. Er is niets gekocht", prijs });
      if ((+o.munten || 0) < prijs) return json({ fout: "niet genoeg munten" });
      m.spelers.splice(i, 1);
      await this.laadEig(); await this.naamNaar(sp.naam, String(o.id || ""), "markt:" + div);
      await this.ctx.storage.put("markt:" + div, m); await this.bewaarEig();
      if (o.club) await this.nieuws(div, "transfer", String(o.club).slice(0, 24) + " haalt " + sp.naam + " (kwaliteit " + sp.kw + ") voor " + prijs + " munten.");
      if (o.club) await this.trfErbij(div, String(o.id || ""), { naam: sp.naam, kw: sp.kw, bod: prijs, club: String(o.club).slice(0, 24), soort: "markt" });
      return json({ speler: sp });
    }
    /* een vrije speler voor een beheergift (SPELERGIFTEN): eerst de markt van de eigen divisie, dan de andere; zonder bericht */
    if (p === "/giftspeler"){
      const eigen = +o.div || 1, divs = [eigen].concat(Object.keys(lg.divs).map(Number).filter(d => d !== eigen)), min = +o.min || 0, max = +o.max || 99;
      for (const div of divs){
        const m = await this.laadMarkt(div), kand = m.spelers.filter(x => x.pos === o.pos && x.kw >= min && x.kw <= max && !C.isLegende(x.naam)).sort((a, b) => b.kw - a.kw);
        if (!kand.length) continue;
        const sp = kand[0];
        m.spelers = m.spelers.filter(x => x !== sp);
        await this.laadEig(); await this.naamNaar(sp.naam, String(o.id || ""), "markt:" + div);
        await this.ctx.storage.put("markt:" + div, m); await this.bewaarEig();
        return json({ speler: sp });
      }
      return json({ fout: "niemand vrij" });
    }
    if (p === "/huur-terug"){
      /* de lener stuurt een gehuurde speler eerder terug: de eigenaar krijgt hem meteen, een talent met zijn groei erbij */
      const lg = this.lg, naam = String(o.naam || ""), h = (lg.huur || []).find(y => y.naar === String(o.id || "") && y.speler && y.speler.naam === naam);
      if (h){
        const kw = klem(+o.kw || 0, 40, 90);
        if (o.jeugd && kw > h.speler.kw && (!h.speler.pot || kw <= h.speler.pot)){ h.speler.kw = kw; h.speler.groei = Math.max(0, +o.groei || 0); }
        if (o.car) h.speler.car = carSchoon(o.car);
        await this.meld(h.van, { s: "huurTerug", speler: h.speler, club: h.naarNaam, eerder: true });
        lg.huur = lg.huur.filter(y => y !== h); await this.bewaarLiga();
      }
      return json({ ok: true });
    }
    if (p === "/car-herbouw"){
      /* (v780) de herbouwde spelerskaarten op naam, voor een club */
      const h = this.lg.carH;
      if (!h || h.v !== CARH_V || !h.klaar) return json({ ok: false });
      const namen = (Array.isArray(o.namen) ? o.namen : []).slice(0, 80).map(x => String(x || "")).filter(Boolean);
      const sl = Array.from(new Set(namen.map(carBak))), m = sl.length ? await this.ctx.storage.get(sl) : new Map(), lijst = {};
      const wie = String(o.id || "");
      for (const nm of namen){
        const b = m.get(carBak(nm)), e = (b && b[nm]) || null; lijst[nm] = e;
        /* staat er een andere club bij, dan kan het een naamgenoot zijn. De bakken zijn een kopie: dub gaat alleen mee met dit antwoord */
        if (e && !e.dub && wie && Object.keys(e.pc).some(k => k !== wie) && await this.naamElders(nm, wie, Object.keys(e.pc))){
          const van = [wie].concat((this.lg.huur || []).filter(x => x.naar === wie && x.speler && x.speler.naam === nm).map(x => x.van)), oudT = c => (this.lg.huurOud || []).filter(x => x.van === c && x.naam === nm).map(x => x.t);
          lijst[nm] = Object.assign({}, e, { dub: 1, ook: van.concat(...van.map(c => carHuurclubs(e, c, oudT(c)))) });
        }
      }
      return json({ ok: true, T0: h.T0, lijst });
    }
    if (p === "/carherbouw"){ /* alleen lokaal (via /test/carherbouw): opnieuw beginnen en/of een aantal stappen doen */
      if (o.opnieuw) delete this.lg.carH;
      const max = Math.max(1, Math.min(5000, +o.stappen || 5000)), stuk = Math.max(1, Math.min(200, +o.stuk || CARH_STUK));
      let n = 0, klaar = false; const t0 = Date.now();
      while (n < max && !klaar && Date.now() - t0 < 15000){ klaar = await this.carHerbouwStap(stuk); n++; }
      return json({ ok: true, stappen: n, klaar, carH: this.lg.carH, cur: (await this.ctx.storage.get("carhc")) || null });
    }
    if (p === "/carlijst"){ /* alleen lokaal (via /test/carlijst): alles wat de herbouw vond */
      const m = await this.ctx.storage.get(Array.from({ length: CARH_BAKKEN }, (x, i) => "carhb:" + i)), lijst = {};
      m.forEach(b => Object.assign(lijst, b));
      return json({ carH: this.lg.carH || null, lijst });
    }
    if (p === "/carwed"){ /* alleen lokaal (via /test/carwed): de bewaarde wedstrijden, voor een eigen telling in de test */
      const opt = { prefix: "wed:", limit: 60 }; if (o.na) opt.startAfter = String(o.na);
      const r = await this.ctx.storage.list(opt), uit = [];
      r.forEach((wd, k) => { const s = (wd && wd.sim) || {}; uit.push({ k, ids: wd && wd.ids, thuis: wd && wd.thuis && { naam: wd.thuis.naam, bot: wd.thuis.bot }, uit: wd && wd.uit && { naam: wd.uit.naam, bot: wd.uit.bot }, vrij: wd && wd.vrij, vriend: wd && wd.vriend, oefen: wd && wd.oefen, gespeeld: wd && wd.gespeeld,
        sim: { score: s.score, elf: s.elf, bank: s.bank, gespeeld: s.gespeeld, kaarten: s.kaarten, momenten: (s.momenten || []).filter(x => ["goal", "geel", "rood", "wissel", "redding"].indexOf(x.s) >= 0).map(x => ({ s: x.s, k: x.k, sp: x.sp, naam: x.naam, asNaam: x.asNaam, in: x.in })) } }); });
      return json({ uit });
    }
    if (p === "/huur-car"){
      /* (v779) de spelerskaart van een gehuurde speler gaat mee terug naar zijn club */
      const naam = String(o.naam || ""), lg = this.lg, h = (lg.huur || []).find(y => y.naar === String(o.id || "") && y.speler && y.speler.naam === naam);
      if (h){ h.speler.car = carSchoon(o.car); await this.bewaarLiga(); }
      else { const oud = (lg.huurOud || []).filter(y => y.naam === naam).pop(); if (oud) await this.meld(oud.van, Object.assign({ s: "huurCar", naam, car: carSchoon(o.car), t: oud.t }, oud.car ? { basis: oud.car } : {})); }
      return json({ ok: true });
    }
    if (p === "/huur-kw"){
      /* een gehuurd talent groeide bij de lener: de uitlenende club krijgt hem zo terug */
      const naam = String(o.naam || ""), kw = klem(+o.kw || 0, 40, 90), groei = Math.max(0, +o.groei || 0), lg = this.lg;
      const h = (lg.huur || []).find(y => y.speler && y.speler.naam === naam);
      if (h){ if (kw > h.speler.kw && (!h.speler.pot || kw <= h.speler.pot)){ h.speler.kw = kw; h.speler.groei = groei; await this.bewaarLiga(); } }
      else { const oud = (lg.huurOud || []).find(y => y.naam === naam); if (oud && (!oud.pot || kw <= oud.pot)) await this.meld(oud.van, { s: "huurKw", naam, kw, groei }); }
      return json({ ok: true });
    }
    if (p === "/verkocht"){
      const id = String(o.id || ""), sp = o.speler || {}, div = +o.div || 1;
      await this.laadEig();
      if (sp.naam && (!this.eig[sp.naam] || this.eig[sp.naam] === id)){
        if (o.markt && (this.marktOpen(div) || (o.verleng && verlengNu(Date.now()).length)) && C.ROLLEN[sp.rol] && !C.isLegende(sp.naam)){
          const m = await this.laadMarkt(div);
          const kw = klem(+sp.kw || 50, 40, 90), pot = +sp.pot > kw ? klem(+sp.pot, kw, 90) : 0;
          /* terug: verkocht door een club. Daar geldt de inhaalkorting niet op, anders verkoop je voor 80 procent en koop je hem voor 75 procent terug */
          m.spelers.push({ id: String(sp.id), naam: sp.naam, rol: sp.rol, pos: C.ROLLEN[sp.rol][1], kw, prijs: C.waarde(kw), club: String(o.club || "").slice(0, 24), terug: 1, ...(pot ? { jeugd: true, pot, groei: Math.max(0, Math.floor(+sp.groei || 0)) } : {}), ...(sp.car ? { car: carSchoon(sp.car) } : {}) });
          this.eig[sp.naam] = "markt:" + div;
          await this.ctx.storage.put("markt:" + div, m);
        } else await this.naamVrij(sp.naam, id);
        await this.bewaarEig();
      }
      return json({ ok: true });
    }
    /* Oefenwedstrijden. lg.oefen[id]: de oefenwedstrijd van vandaag; lg.uitn[id]: uitnodigingen aan
       deze club (met een code, nooit het account); lg.verzoek[id]: de uitnodiging die deze club stuurde. */
    if (p === "/oefen" || p === "/oefen-ja" || p === "/oefen-nee" || p === "/oefen-wed"){
      const nu = Date.now(), vandaag = C.dagVan(nu);
      lg.oefen = lg.oefen || {}; lg.uitn = lg.uitn || {}; lg.verzoek = lg.verzoek || {};
      const al = id => lg.oefen[id] && lg.oefen[id].d === vandaag && (lg.oefen[id].n || 1) >= R.oefenPerDag;
      const intrekken = van => { Object.keys(lg.uitn).forEach(k => { lg.uitn[k] = lg.uitn[k].filter(x => x.van !== van && x.d === vandaag); if (!lg.uitn[k].length) delete lg.uitn[k]; }); };
      if (p === "/oefen-wed"){
        /* de laatste oefenwedstrijd van vandaag, of een eerdere (x.eerder) */
        const x = lg.oefen[String(o.id || "")], sl = String(o.sleutel || "");
        if (!x || !sl || (x.sleutel !== sl && (x.eerder || []).indexOf(sl) < 0)) return json({ fout: "deze oefenwedstrijd is er niet meer" });
        return json(await this.ctx.storage.get("owed:" + sl) || { fout: "deze oefenwedstrijd is er niet meer" });
      }
      const bij = ["verlenging", "strafschoppen"].indexOf(o.bij) >= 0 ? o.bij : "";
      if (p === "/oefen"){
        const A = o.snap, div = +o.div || 1;
        if (!A || !A.elf || !lg.divs[div]) return json({ fout: "je club zit nog niet in een divisie" });
        if (al(A.id)) return json({ fout: "je hebt vandaag al " + R.oefenPerDag + " oefenwedstrijden gespeeld; morgen kan het weer" });
        const deel = await this.deelnemers(div), B = opNaam(deel, o);
        if (B === false) return json({ fout: "de lijst met clubs is veranderd; kies de club opnieuw" });
        if (!B || B.id === A.id) return json({ fout: "kies een andere tegenstander" });
        if (B.bot) return json({ gespeeld: await this.speelOefen(A, B, nu, bij) });
        if (al(B.id)) return json({ fout: B.naam + " heeft vandaag al " + R.oefenPerDag + " oefenwedstrijden gespeeld" });
        /* een klasgenoot: een uitnodiging; een nieuwe vervangt je vorige */
        intrekken(A.id);
        (lg.uitn[B.id] = lg.uitn[B.id] || []).push({ code: willekeur(8), van: A.id, naam: A.naam, k1: A.k1, k2: A.k2, logo: A.logo, vorm: A.vorm, letters: A.letters, emb: A.emb, d: vandaag, bij });
        lg.verzoek[A.id] = { naar: B.id, naam: B.naam, d: vandaag, status: "wacht" };
        await this.bewaarLiga();
        return json({ verstuurd: B.naam });
      }
      const id = String(o.id || ""), u = (lg.uitn[id] || []).filter(x => x.code === String(o.code || "") && x.d === vandaag)[0];
      if (!u) return json({ fout: "deze uitnodiging is er niet meer" });
      lg.uitn[id] = lg.uitn[id].filter(x => x !== u); if (!lg.uitn[id].length) delete lg.uitn[id];
      if (p === "/oefen-nee"){
        if (lg.verzoek[u.van] && lg.verzoek[u.van].naar === id) lg.verzoek[u.van].status = "nee";
        await this.bewaarLiga();
        return json({ ok: true });
      }
      /* geaccepteerd: de uitnodiger speelt thuis */
      if (al(id)) return json({ fout: "je hebt vandaag al " + R.oefenPerDag + " oefenwedstrijden gespeeld" });
      if (al(u.van)){ await this.bewaarLiga(); return json({ fout: u.naam + " heeft vandaag al " + R.oefenPerDag + " oefenwedstrijden gespeeld" }); }
      const A = await this.ctx.storage.get("snap:" + u.van), B = o.snap;
      if (!A || !B || !B.elf){ await this.bewaarLiga(); return json({ fout: "deze club speelt niet meer mee" }); }
      return json({ gespeeld: (await this.speelOefen(A, B, nu, u.bij || ""))[1] });
    }
    if (p === "/zet"){
      if (!o || !o.id) return json({ ok: false }, 400);
      /* wat de club leerde gaat niet mee in de momentopname (die zien andere clubs): de liga bewaart het apart, voor de docent */
      if (o.leer){ await this.ctx.storage.put("leer:" + o.id, o.leer); }
      delete o.leer;
      /* (v722) de portemonnee apart, alleen voor het economie-overzicht van de docent; een keer per dag een regel in het logboek */
      if (o.eco){ await this.ctx.storage.put("eco:" + o.id, o.eco); }
      delete o.eco;
      if (lg.ecoDag !== C.dagVan(Date.now())){ lg.ecoDag = C.dagVan(Date.now()); try { await this.ecoOverzicht(); } catch (e){} await this.bewaarLiga(); }
      await this.snapZet(o.id, o);
      const div = Object.keys(lg.divs).find(k => lg.divs[k].clubs.indexOf(o.id) >= 0);
      return json(Object.assign({ ok: true, gem: div ? Math.round(await this.gemKw(+div) * 10) / 10 : 0 }, div && hulpHeel(lg.seizoen) ? { kr: Math.round(await this.gemKracht(+div) * 10) / 10 } : {}));
    }
    if (p === "/venster") return json(this.venster(+o.div || 1));
    if (p === "/hier"){
      const id = String(o.id || "");
      await this.zieGezien(id);
      await this.statusSein(id);
      /* de loting van de Kerstbeker valt op een vast moment: wie dan online is, laat hem gebeuren */
      if (!(lg.kerst && lg.kerst.test)){ const k0 = lg.kerst; await this.zorgKerst(Date.now(), false); if (lg.kerst !== k0){ this.vies = false; await this.bewaarLiga(); } }
      try { await this.kerstVoorKrant(); } catch (e){ console.warn("clubbaas: voorbeschouwing poules mislukt", e && e.message); }
      return json({ ok: true, s: this.stempel(id) });
    }
    /* meekijken bij een andere divisie: alleen wat een toeschouwer ziet (stand, uitslagen, krant, topscorers) */
    if (p === "/kijk"){
      const div = +o.div || 1, d = lg.divs[div];
      if (!d || !d.clubs.length) return json({ fout: "deze divisie is er niet" }, 404);
      const uit = { kijk: true, vanaf: C.seizoenVanaf(lg.seizoen), krimp: this.krimpVan(div), div, divisies: Object.keys(lg.divs).length, seizoen: lg.seizoen, ronde: lg.ronde, rondes: this.rondes(), volgende: C.volgendeWedstrijd(Date.now()), clubs: [], laatste: null };
      const deel = await this.deelLees(div);
      deel.forEach((x, i) => {
        const st = (x.bot ? (d.botSt || {})[x.id] : d.st[x.id]) || this.stand0();
        uit.clubs.push(Object.assign({ status: x.bot ? "" : this.statusVan(x.id), jij: false, kid: x.id, plek: i, naam: x.naam, k1: x.k1, k2: x.k2, logo: x.logo, vorm: x.vorm, letters: x.letters, emb: x.emb, bot: !!x.bot, titels: x.titels || 0, ster: x.ster || null }, st));
      });
      uit.clubs.sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv);
      if (C.updateAan("2.2")) await this.probeer("reeks", () => zetReeks(this.ctx.storage, lg, div, uit.clubs));
      this.metRand(d, uit.clubs);
      const laatst = lg.dagen[lg.dagen.length - 1];
      if (laatst) uit.laatste = await this.ctx.storage.get("uit:" + laatst + ":" + div) || null;
      uit.nieuws = ((await this.ctx.storage.get("nws:" + div)) || []).slice(0, 15);
      await this.krantTerug(div);
      await this.krantBeeld(div);
      await this.krantNieuw(div);
        await this.bekerKrantOud(div);
      await this.krantExtra(div);
      await this.krantPlaatjes(div); await this.krantSterkte(div); await this.probeer("krantHype", () => this.krantHype(div)); await this.krantDoelen(div); await this.trfInhalen(div);
      uit.krant = elfLogo(krantVoor((await this.ctx.storage.get("krant:" + div)) || []), uit.clubs).map(zonderAntwoord);
      { const ps = await this.ctx.storage.get("pers:" + div); uit.pers = ps && ps.ronde === lg.ronde ? { ronde: ps.ronde, lijst: Object.values(ps.lijst || {}).sort((a, b) => a.t - b.t).map(x => ({ naam: x.naam, zin: x.zin })) } : null; }
      uit.topscorers = await this.scLees(div);
      if (this.vies){ this.vies = false; await this.bewaarLiga(); }
      return json(uit);
    }
    if (p === "/bord"){
      const divs = Object.keys(lg.divs).filter(k => lg.divs[k].clubs.length).map(Number).sort((a, b) => a - b), div = divs.indexOf(+o.div) >= 0 ? +o.div : (divs[0] || 1);
      const krant = (await this.ctx.storage.get("krant:" + div)) || [], top = krant.filter(a => a.soort === "verslag" && a.wed)[0];
      let topper = top ? { wed: top.wed, kop: top.kop, ronde: top.ronde, clubs: top.clubs, t: top.t } : null;
      /* een bekerronde van voor v549 staat nog niet in lg.bordBeker: eenmalig opbouwen uit het bekerschema */
      const bd = (lg.bekerDagen || []).slice(-1)[0];
      if (bd && lg.beker && (!lg.bordBeker || lg.bordBeker.dag !== bd)){
        const nieuw = { dag: bd, t: 0, lijst: [] };
        for (const r of lg.beker.rondes || []) for (const w of r) {
          if (w.dag !== bd || !w.s || !w.a || !w.b || w.walk) continue;
          const wd = await this.ctx.storage.get("wed:" + bd + ":0:" + w.m);
          if (!wd || !wd.ids) continue;
          nieuw.t = Math.max(nieuw.t, wd.gespeeld || 0);
          nieuw.lijst.push({ m: w.m, ids: wd.ids, bot: [!!wd.thuis.bot, !!wd.uit.bot], namen: [wd.thuis.naam, wd.uit.naam], beker: "Klassenbeker", rondeNaam: wd.rondeNaam || "" });
        }
        /* nooit over een nieuwere wedstrijd heen (v695): de troostfinale, de Kerstbeker of de Supercup van daarna */
        if (nieuw.lijst.length && (!lg.bordBeker || nieuw.t > lg.bordBeker.t)){ lg.bordBeker = nieuw; this.vies = true; }
      }
      let kov = null;
      try { kov = await this.kerstOverzicht(""); } catch (e){ kov = null; }
      if (this.vies){ this.vies = false; await this.bewaarLiga(); }
      const bb = lg.bordBeker;
      if (bb && bb.lijst && bb.lijst.length && (!topper || bb.t > topper.t)){
        /* liefst een wedstrijd met clubs uit deze divisie, en met echte clubs in plaats van bots */
        const hier = (lg.divs[div] || { clubs: [] }).clubs, punt = x => x.ids.filter(id => hier.indexOf(id) >= 0).length * 2 + x.bot.filter(b => !b).length;
        const nieuwst = bb.lijst.filter(x => (x.t || bb.t) >= bb.t - 60000);
        const w = (nieuwst.length ? nieuwst : bb.lijst).slice().sort((a, b) => punt(b) - punt(a) || a.m - b.m)[0];
        topper = { wed: { dag: w.dag || bb.dag, div: 0, m: w.m }, kop: w.beker + (w.rondeNaam ? ", " + w.rondeNaam : "") + ": " + w.namen[0] + " - " + w.namen[1], beker: w.beker, t: bb.t };
      }
      /* de hele speelronde van de topper, voor Alle wedstrijden op het digibord */
      let alle = null;
      if (topper && topper.wed.div){
        const x = await this.ctx.storage.get("uit:" + topper.wed.dag + ":" + topper.wed.div);
        if (x && x.wedstrijden && x.wedstrijden.length) alle = { dag: topper.wed.dag, div: topper.wed.div, ronde: x.ronde, wedstrijden: x.wedstrijden.map(w => ({ m: w.m, t: w.t, u: w.u, s: w.s })) };
      }
      /* wat er straks gespeeld wordt, met de clublogo's: voor de aftelling op het digibord */
      /* wat er het eerst komt: de competitie, de Klassenbeker (eigen dag) of de Kerstbeker (in de vakantie) */
      const nuB = +o.nu || Date.now(), tBek = C.volgendeBeker(nuB), tKerst = kov && !kov.klaar ? C.volgendeKerst(nuB) || 0 : 0;
      let volgende = C.volgendeWedstrijd(nuB), soort = "";
      if (lg.beker && !lg.beker.klaar && lg.beker.rondes && lg.beker.rondes.length && tBek && tBek < volgende){ volgende = tBek; soort = "Klassenbeker"; }
      if (tKerst && tKerst < volgende){ volgende = tKerst; soort = "Kerstbeker"; }
      const lst = lenteStap(lg) ? await this.probeer("lente op het bord", () => lenteStraks(this)) : null, leS = lst && lst.t > nuB && lst.t < volgende ? lst : null;
      if (leS){ volgende = leS.t; soort = leS.soort; }
      const trB = soort === "Klassenbeker" ? this.troostOm(nuB) : 0, troostStraks = trB > nuB;
      if (troostStraks) volgende = trB;
      let straks = null;
      try {
        const dv = lg.divs[div];
        if (dv){
          await this.zorgRest(div);
          const deel = await this.deelnemers(div), per = {}, kort = x => ({ naam: x.naam, k1: x.k1, k2: x.k2, logo: x.logo, vorm: x.vorm, letters: x.letters, emb: x.emb, bot: !!x.bot });
          deel.forEach(x => { per[x.id] = x; });
          const mens = deel.filter(x => !x.bot).map(kort);
          if (soort === "Klassenbeker"){
            /* de open wedstrijden van de lopende bekerronde, die met clubs uit deze divisie eerst */
            const br = troostStraks ? [lg.beker.troost] : lg.beker.rondes[lg.beker.rondes.length - 1] || [], weds = [];
            for (const w of br){
              if (w.door || !w.a || !w.b) continue;
              const A = per[w.a] || await this.ctx.storage.get("snap:" + w.a), B = per[w.b] || await this.ctx.storage.get("snap:" + w.b);
              if (A && B) weds.push({ p: (per[w.a] ? 1 : 0) + (per[w.b] ? 1 : 0), w: [kort(A), kort(B)] });
            }
            straks = { beker: soort, rondeNaam: troostStraks ? "troostfinale" : C.bekerRonde(br.length * 2, lg.beker.rondes.length - 1), clubs: mens, wedstrijden: weds.sort((x, y) => y.p - x.p).slice(0, 8).map(x => x.w) };
          } else if (leS){
            const pt = w => w.filter(x => x.div === div).length;
            straks = { beker: soort, rondeNaam: leS.rondeNaam, clubs: mens, wedstrijden: leS.wedstrijden.slice().sort((x, y) => pt(y) - pt(x)).slice(0, 8) };
          } else if (soort){
            straks = { beker: soort, rondeNaam: "", clubs: mens, wedstrijden: [] };
          } else {
            const ronde = lg.ronde < this.rondes() ? (this.komend(dv)[0] || []) : [];
            straks = { ronde: lg.ronde + 1, clubs: mens,
              wedstrijden: ronde.filter(w => per[w[0]] && per[w[1]]).sort((x, y) => (per[x[0]].bot ? 1 : 0) + (per[x[1]].bot ? 1 : 0) - (per[y[0]].bot ? 1 : 0) - (per[y[1]].bot ? 1 : 0)).slice(0, 8).map(w => [kort(per[w[0]]), kort(per[w[1]])]) };
          }
          if (this.vies){ this.vies = false; await this.bewaarLiga(); }
        }
      } catch (e){ straks = null; }
      /* de Kerstbeker is van alle divisies: rond de loting en tijdens het toernooi krijgt het bord de logo's van alle clubs mee */
      try {
        const vandaagB = C.dagVan(nuB), straksB = C.dagVan(nuB + 14 * 864e5);
        const lotDichtbij = Object.keys(C.KERSTLOTING || {}).some(k => { const x = String(C.KERSTLOTING[k]).slice(0, 10); return x >= vandaagB && x <= straksB; });
        if (straks && (soort === "Kerstbeker" || lotDichtbij || (kov && !kov.klaar) || (C.lenteAan(nuB) && !(lg.lente && lg.lente.klaar)))){
          const ids = []; Object.keys(lg.divs).sort().forEach(k => (lg.divs[k].clubs || []).forEach(id => ids.push(id)));
          const alleClubs = [];
          for (let i = 0; i < ids.length; i += 100){
            const m = await this.ctx.storage.get(ids.slice(i, i + 100).map(id => "snap:" + id));
            ids.slice(i, i + 100).forEach(id => { const x = m.get("snap:" + id); if (x && x.naam) alleClubs.push({ naam: x.naam, k1: x.k1, k2: x.k2, logo: x.logo, vorm: x.vorm, letters: x.letters, emb: x.emb }); });
          }
          if (alleClubs.length) straks.alle = alleClubs;
        }
      } catch (e){}
      /* welke shows er voor deze divisie klaarstaan */
      const show = {}; await this.probeer("shows op het bord", async () => {
        const sl = C.hypeAan("slotdag") ? await this.slotdagen() : {}, s = sl[div], x = C.hypeAan("indeling") && await this.ctx.storage.get("indeling");
        if (s && nuB - this.slotLaatst(sl) < 21 * 864e5) show.slotdag = { sz: s.sz, t: s.t };
        if (x && x.sz === lg.seizoen && lg.ronde < 2 && x.divs[div]) show.indeling = x.sz;
        if (C.hypeAan("trailer") && (lg.seizoen < 2 || lg.seizoen === 2 && lg.ronde < 2 || lg.seizoen > 2)) show.trailer = 1;
      });
      /* de Lentebeker: van de loting tot een dag na de finale */
      const leU = lg.lente && !(lg.lente.klaar && nuB - lg.lente.klaar > 864e5) ? await this.probeer("lente op het bord", () => lenteOverzicht(this, "", nuB)) : null;
      return json({ show, seizoen: lg.seizoen, updates: (lg.inst && lg.inst.updates) || {}, div, divisies: divs, volgende, ronde: lg.ronde, topper, alle, straks, kerst: kov && kov.loting && kov.loting.length && !kov.klaar ? kov : null, lente: leU || undefined });
    }
    /* de aanloop naar seizoen 2: de gegevens voor de trailer, de slotdag en de indelingsshow */
    if (p === "/hype"){
      const id = String(o.id || ""), wat = String(o.wat || ""), nrs = Object.keys(lg.divs).filter(k => lg.divs[k].clubs.length).map(Number).sort((a, b) => a - b), eigen = nrs.filter(k => lg.divs[k].clubs.indexOf(id) >= 0)[0] || 0, div = nrs.indexOf(+o.div) >= 0 ? +o.div : eigen || nrs[0] || 1;
      if (["trailer", "slotdag", "indeling"].indexOf(wat) < 0) return json({ fout: "dat is er niet" }, 404);
      if (!C.hypeAan(wat)) return json({ fout: "dit is nog niet open" }, 409);
      const ik = l => l.map(c => { const u = Object.assign({}, c, { jij: c.id === id && id ? 1 : undefined }); delete u.id; return u; }), basis = { div, divisies: nrs, eigen };
      if (wat === "trailer"){ const t = await this.trailerVan(div); return json(Object.assign(basis, { sz: t.sz, goals: t.goals, clubs: ik(t.clubs) })); }
      if (wat === "slotdag"){
        /* na de seizoenswissel kan je club in een andere divisie spelen: de slotdag is die van je oude divisie */
        const l = await this.slotdagen(), ks = Object.keys(l).map(Number).sort((a, b) => a - b), mijn = ks.filter(k => id && l[k].clubs.some(c => c.id === id))[0] || 0, dv = l[+o.div] ? +o.div : mijn || ks[0], s = l[dv];
        if (!s) return json({ fout: "de laatste speelronde is nog niet gespeeld", div, divisies: nrs }, 409);
        return json(Object.assign(basis, s, { div: dv, divisies: ks, eigen: mijn, clubs: ik(s.clubs) }));
      }
      const ind = await this.ctx.storage.get("indeling"); if (!ind || !ind.divs[div]) return json({ fout: "er is nog geen nieuwe indeling" }, 409);
      const l = []; for (const [cid, oud, r, plek] of ind.divs[div]){ const s = await this.ctx.storage.get("snap:" + cid); if (s) l.push(Object.assign(hypeKop(s), { id: cid, oud, r, plek })); }
      return json(Object.assign(basis, { sz: ind.sz, munten: R.verhuisPremie, max: C.maxDivisie(ind.sz), divisies: Object.keys(ind.divs).map(Number).sort((a, b) => a - b), clubs: ik(l) }));
    }
    if (p === "/kampvsp"){
      const id = String(o.id || ""), div = Object.keys(lg.divs).filter(k => lg.divs[k].clubs.indexOf(id) >= 0)[0], nu2 = div && await this.kampVsp(+div, id);
      if (!nu2 || !nu2.open) return json({ fout: "je kunt nu niet voorspellen" });
      if (nu2.k) return json({ fout: "je hebt al voorspeld" });
      const wie = lg.divs[div].clubs.filter(c => C.hash("kv:" + c) === +o.h)[0]; if (!wie) return json({ fout: "kies een club uit je divisie" });
      const sl = "kvsp:" + div, v = (await this.ctx.storage.get(sl)) || {}; if (v.sz !== lg.seizoen){ v.sz = lg.seizoen; v.k = {}; }
      v.k[id] = wie; await this.ctx.storage.put(sl, v);
      return json({ ok: true, kampvsp: await this.kampVsp(+div, id) });
    }
    if (p === "/stand"){
      if (o.id) await this.zieGezien(String(o.id));
      const div = +o.div || 1, d = lg.divs[div], nu = Date.now();
      const uit = { updates: (lg.inst && lg.inst.updates) || {}, vanaf: C.seizoenVanaf(lg.seizoen), krimp: this.krimpVan(div), div, divisies: Object.keys(lg.divs).length, seizoen: lg.seizoen, ronde: lg.ronde, rondes: this.rondes(), volgende: C.volgendeWedstrijd(nu), open: this.marktOpen(div), venster: this.venster(div), clubs: [], tegen: null, laatste: null,
        vs: { in: (lg.vs || []).filter(x => x.naar === String(o.id || "") && x.status === "open").length, tegen: (lg.vs || []).filter(x => x.van === String(o.id || "") && x.status === "tegen").length } };
      if (url && url.searchParams.get("club") && this.embWeg && this.embWeg.length) uit.embWeg = this.embWeg;
      let wie = null;   /* de volgende tegenstander zelf, met id: de pagina krijgt die id niet */
      if (d){
        const deel = await this.deelLees(div), mijn = deel.findIndex(x => x.id === o.id); this.standDeel = deel;
        deel.forEach((x, i) => {
          const s = (x.bot ? (d.botSt || {})[x.id] : d.st[x.id]) || this.stand0();
          uit.clubs.push(Object.assign({ status: x.bot ? "" : this.statusVan(x.id), jij: i === mijn, kid: x.id, plek: i, naam: x.naam, k1: x.k1, k2: x.k2, logo: x.logo, vorm: x.vorm, letters: x.letters, emb: x.emb, bot: !!x.bot, titels: x.titels || 0, ster: x.ster || null }, s));
        });
        uit.clubs.sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv);
        /* de tegenstander in speelronde r (of vrij) */
        await this.werkRondes(); uit.rondes = this.rondes(); uit.volgende = C.volgendeWedstrijd(nu); uit.extra = lg.extra || [];
        const komend = this.komend(d), ik = mijn >= 0 ? deel[mijn].id : null, perId = {};
        deel.forEach(x => { perId[x.id] = x; });
        const tegen = r => {
          if (r >= this.rondes() || !ik) return null;
          const w = (komend[r - lg.ronde] || []).filter(x => x[0] === ik || x[1] === ik)[0], t = w && perId[w[0] === ik ? w[1] : w[0]];
          /* rust: de hele divisie speelt die dag niet (een extra speeldag die ze niet nodig heeft, of ze is al klaar) */
          if (!t) return Object.assign({ vrij: true, ronde: r + 1 }, (komend[r - lg.ronde] || []).length ? {} : { rust: true });
          const thuis = w[0] === ik;
          return { naam: t.naam, k1: t.k1, k2: t.k2, logo: t.logo, vorm: t.vorm, letters: t.letters, emb: t.emb, bot: !!t.bot, thuis, ronde: r + 1, formatie: t.formatie, reeks: (d.vorm || {})[t.id] || "" };
        };
        uit.grootte = this.grootte(d);
        uit.tegen = tegen(lg.ronde); uit.daarna = tegen(lg.ronde + 1);
        /* komt er eerst een bekerwedstrijd, dan is dat de volgende tegenstander: voor de opstelling, de tactiek en de scout */
        const bk = ik ? await this.bekerTegen(ik, nu) : null;
        if (bk){
          const t = bk.t, comp = uit.tegen;
          uit.tegenComp = comp || null;
          uit.tegen = { naam: t.naam, k1: t.k1, k2: t.k2, logo: t.logo, vorm: t.vorm, letters: t.letters, emb: t.emb, bot: !!t.bot, thuis: bk.thuis, ronde: (comp && comp.ronde) || lg.ronde + 1, formatie: t.formatie, beker: bk.soort, rondeNaam: bk.ronde, tijd: bk.tijd };
        }
        if (uit.tegen && !uit.tegen.vrij){ const w0 = (komend[0] || []).filter(x => x[0] === ik || x[1] === ik)[0]; wie = bk ? bk.t : (w0 && perId[w0[0] === ik ? w0[1] : w0[0]]) || null; }
        /* (2.2) de vorige keer dat jullie dit seizoen tegen elkaar speelden. Niet bij je rivaal: daar staat de onderlinge stand al */
        if (wie && C.updateAan("2.2") && perId[ik].rivaal !== wie.id) uit.tegen.vorige = await this.vorigeKeer(perId[ik], wie) || undefined;
        /* het programma van dit seizoen: gespeeld met de uitslag, daarna met de aftraptijd */
        uit.programma = [];
        if (mijn >= 0){
          /* gespeeld: uit de uitslagen van jouw club (die blijven ook kloppen als het schema later is veranderd) */
          const dagen = lg.ronde ? lg.dagen.slice(-lg.ronde) : [];
          for (let r = 0; r < lg.ronde; r++){
            const dag = dagen[r - (lg.ronde - dagen.length)], res = dag ? await this.resVan(dag) : null, x = res && res[o.id];
            if (!x){ uit.programma.push({ ronde: r + 1, niet: true }); continue; }
            const tk = x.tk || {};
            uit.programma.push({ ronde: r + 1, thuis: !!x.thuis, vrij: !!x.vrij, naam: x.tegen, k1: tk.k1, k2: tk.k2, logo: tk.logo, vorm: tk.vorm, letters: tk.letters, emb: tk.emb,
              uitslag: { voor: x.voor, tegen: x.tegenGoals, dag, m: x.m, div: x.div } });
          }
          /* nog te spelen: met dag en tijd */
          let tijd = C.volgendeWedstrijd(nu);
          for (let r = lg.ronde; r < this.rondes(); r++){
            const t = tegen(r);
            uit.programma.push(Object.assign(t.vrij ? { ronde: r + 1, vrij: true, rust: !!t.rust } : t, { t: tijd }));
            tijd = C.volgendeWedstrijd(tijd + 60000);
          }
        }
        const laatst = lg.dagen[lg.dagen.length - 1];
        if (laatst) uit.laatste = await this.ctx.storage.get("uit:" + laatst + ":" + div) || null;
      }
      uit.beker = await this.probeer("bekerOverzicht", () => this.bekerOverzicht(String(o.id || "")));
      uit.kerst = await this.probeer("kerstOverzicht", () => this.kerstOverzicht(String(o.id || "")));
      { const le = await this.probeer("lenteOverzicht", () => lenteOverzicht(this, String(o.id || ""), nu)); if (le) uit.lente = le; else { const lp = lentePlan(this, nu); if (lp) uit.lentePlan = lp; } }
      uit.supercup = await this.probeer("superOverzicht", () => this.superOverzicht(String(o.id || "")));
      uit.playoff = await this.playoffOverzicht(String(o.id || ""), div);
      uit.elfjaar = (await this.probeer("elftal van het jaar", () => elfKort(this, String(o.id || ""), nu))) || undefined;
      if (C.hypeAan("opening")) uit.kampvsp = (await this.probeer("kampVsp", () => this.kampVsp(div, String(o.id || "")))) || undefined;
      if (C.hypeAan("indeling") && !lg.ronde) uit.indeling = await this.probeer("indeling", async () => { const x = await this.ctx.storage.get("indeling"); return x && x.sz === lg.seizoen ? x.sz : undefined; });
      uit.slotdag = await this.probeer("slotdag", () => this.slotdagVan(String(o.id || "")));
      if (d && C.updateAan("2.2")) await this.probeer("reeks", () => zetReeks(this.ctx.storage, lg, div, uit.clubs));
      this.metRand(d, uit.clubs);
      { const vk = C.vakantieVan(nu); uit.vakantie = vk ? { soort: vk[2], tot: vk[1] } : null; }
      if (d){
        uit.nieuws = ((await this.ctx.storage.get("nws:" + div)) || []).slice(0, 15);
        /* (2.0) een fout in een stap van de krant mag de stand niet leeg maken */
        for (const st of ["krantTerug", "krantBeeld", "krantNieuw", "bekerKrantOud", "krantExtra", "krantPlaatjes", "krantSterkte", "krantHype", "krantDoelen", "krantVoorDag", "krantVoorBeker", "krantLees", "trfInhalen"]) await this.probeer(st, () => this[st](div));
        { const kr = krantVoor((await this.ctx.storage.get("krant:" + div)) || []);
          if (o.licht){ uit.krantT = (kr[0] && kr[0].t) || 0; /* welke artikelen een leesvraag hebben, voor Wat nu? */ uit.krantLv = kr.filter(x => x.lv && x.id).map(x => x.id); } else uit.krant = elfLogo(kr, uit.clubs).map(zonderAntwoord); }
        uit.poll = await this.probeer("pollUit", () => this.pollUit(div, String(o.id || "")));
        try { uit.verloop = await this.verloop(div); } catch (e){ uit.verloop = null; }
        { const ps = await this.ctx.storage.get("pers:" + div); uit.pers = ps && ps.ronde === lg.ronde ? { ronde: ps.ronde, lijst: Object.values(ps.lijst || {}).sort((a, b) => a.t - b.t).map(x => ({ naam: x.naam, zin: x.zin })) } : null; }
        /* voorspellingen: de wedstrijden van de volgende ronde en wat jij koos */
        {
          const deel2 = this.standDeel || await this.deelLees(div), per2 = {}; this.standDeel = null; deel2.forEach(x => { per2[x.id] = x; });
          const volgende = d.rest ? this.komend(d)[0] || [] : [], v = (await this.ctx.storage.get("vsp:" + div)) || {}, mijn = v.ronde === lg.ronde + 1 ? (v.k || {})[String(o.id || "")] || {} : {};
          const alleK = v.ronde === lg.ronde + 1 ? Object.values(v.k || {}) : [], tel = sl => { const n = [0, 0, 0]; alleK.forEach(x => { const i = ["1", "X", "2"].indexOf(x[sl]); if (i >= 0) n[i]++; }); return n; };
          if (lg.ronde < this.rondes()) uit.voorspel = { ronde: lg.ronde + 1, t: C.volgendeWedstrijd(nu), wedstrijden: volgende.map((w, i) => { const A = per2[w[0]], B = per2[w[1]]; return A && B ? { i, t: A.naam, u: B.naam, tk: { k1: A.k1, k2: A.k2, logo: A.logo, vorm: A.vorm, letters: A.letters, emb: A.emb }, uk: { k1: B.k1, k2: B.k2, logo: B.logo, vorm: B.vorm, letters: B.letters, emb: B.emb }, k: mijn[w[0] + "|" + w[1]] || "", n: tel(w[0] + "|" + w[1]) } : null; }).filter(Boolean) };
        }
        uit.topscorers = (await this.probeer("topscorers", () => this.scLees(div))) || [];
        /* de laatste wedstrijd van je volgende tegenstander, om terug te kijken */
        const laatst2 = lg.dagen[lg.dagen.length - 1], ov = laatst2 ? await this.ctx.storage.get("uit:" + laatst2 + ":" + div) : null;
        if (wie){ const lw = await this.probeer("laatsteVan", () => this.laatsteVan(laatst2, div, wie, ov)); if (lw) uit.tegen.laatste = lw; }
      }
      uit.legende = await this.probeer("legende", async () => Object.assign({ tot: C.dagVan(nu) }, await this.legendeNu()));
      uit.pupil = await this.probeer("pupil", async () => { await this.sluitPupil(); return this.pupilVoor(await this.pupilNu(nu), String(o.id || "")); });
      uit.topper = await this.probeer("topper", async () => { await this.sluitTopper(div); return this.topperVoor(await this.topperNu(div, nu), String(o.id || "")); });
      /* (agenda) wanneer de hamer valt: de lopende veilingen van de divisie, de docentveilingen en de regels van de pupil van de week.
         De naam van de docent pas als de veiling loopt. */
      { const vl = await this.laadVeil(div); uit.veilAgenda = { lopend: (vl.lijst || []).filter(x => !x.klaar && x.eind > nu).map(x => ({ eind: x.eind, docent: x.docent ? 1 : 0 })),
          docent: DOCENTVEIL.filter(g => g.div === div && g.tot > nu - 62 * 864e5).map(g => ({ van: g.van, tot: g.tot, naam: nu >= g.van ? g.naam : "" })), pupil: { vanaf: pupilVanaf(), divMax: PUPIL.divMax }, stop: VEILSTOP[div] || null }; }
      {
        const vandaag = C.dagVan(nu), mij = String(o.id || ""), x = (lg.oefen || {})[mij], v = (lg.verzoek || {})[mij];
        uit.oefen = { vandaag: x && x.d === vandaag ? x : null,
          uitnodigingen: ((lg.uitn || {})[mij] || []).filter(u => u.d === vandaag).map(u => ({ code: u.code, naam: u.naam, k1: u.k1, k2: u.k2, logo: u.logo, vorm: u.vorm, letters: u.letters, emb: u.emb, bij: u.bij || "" })),
          verzoek: v && v.d === vandaag ? { naam: v.naam, status: v.status } : null };
      }
      if (this.vies){ this.vies = false; await this.bewaarLiga(); }
      uit.s = this.stempel(String(o.id || ""));
      return json(uit);
    }
    /* de uitslagen van een club in de bewaarde speeldagen, op volgorde (voor de supporters) */
    /* alle bewaarde competitiewedstrijden van een club, op volgorde, met het seizoen erbij */
    if (p === "/rechist"){
      const id = String(o.id || ""), lijst = [];
      let sz = lg.seizoen, vorige = Infinity;
      const ruw = [];
      for (const w of lg.dagen){ const res = await this.resVan(w); ruw.push(res || {}); }
      /* van achter naar voren: zakt de ronde niet, dan begon daar een nieuw seizoen */
      const sznVan = [];
      for (let i = ruw.length - 1; i >= 0; i--){
        const r1 = Object.values(ruw[i]).find(x => x && !x.beker && x.ronde) || null;
        if (r1){ if (r1.ronde >= vorige) sz--; vorige = r1.ronde; }
        sznVan[i] = sz;
      }
      ruw.forEach((res, i) => { const x = res[id]; if (x && !x.beker && !x.vrij && x.u && typeof x.voor === "number") lijst.push({ seizoen: sznVan[i], ronde: x.ronde, voor: x.voor, tegen: x.tegenGoals, naam: x.tegen, u: x.u, scorers: x.scorers || [] }); });
      return json({ ok: true, lijst });
    }
    if (p === "/fanshist"){
      const id = String(o.id || ""), lijst = [];
      for (const w of lg.dagen){ const res = await this.resVan(w); const x = res && res[id]; if (x && !x.vrij && x.u) lijst.push({ u: x.u, derby: !!x.derby, derbyId: x.derbyId || "" }); }
      return json({ ok: true, lijst });
    }
    if (p === "/uitslag"){
      await this.vsOpruimen();
      const id = String(o.id || ""), lijst = [];
      let mijnDiv = 0;
      for (const k of Object.keys(lg.divs)) if (lg.divs[k].clubs.indexOf(id) >= 0) mijnDiv = +k;
      /* alles na de laatst opgehaalde speeldag, op volgorde in de lijst (niet als tekst vergelijken: t10 komt voor t9) */
      const vanaf = o.sinds ? lg.dagen.indexOf(o.sinds) + 1 : 0;
      /* sz: het seizoen van die dag. Wie na een vakantie terugkomt, haalt soms uitslagen van twee seizoenen tegelijk op */
      const ditSz = lg.dagen.length - (lg.ronde || 0), szVan = (w, i) => i >= ditSz ? lg.seizoen : ((lg.einden || []).find(e => (e.dagen || []).indexOf(w) >= 0) || C.SEIZOENEN.map(s => ({ seizoen: s.nr, van: s.van, tot: s.tot })).find(s => w >= s.van && w <= s.tot) || {}).seizoen;
      for (let i = vanaf; i < lg.dagen.length; i++){
        const w = lg.dagen[i], res = await this.resVan(w);
        if (res && res[id]) lijst.push(Object.assign({ dag: w, sz: szVan(w, i) }, res[id]));
      }
      const beker = [], bd = lg.bekerDagen || [], bv = o.bekerSinds ? bd.indexOf(o.bekerSinds) + 1 : 0;
      for (const w of bd.slice(bv)){ const res = await this.bresVan(w); if (res && res[id]) beker.push(Object.assign({ dag: w }, res[id])); }
      const fin = Array.isArray(o.zoek) && o.zoek.length ? await zoekFinales(o.zoek, id, bd, w => this.bresVan(w)) : undefined;
      if (mijnDiv) await this.sluitVeilingen(mijnDiv);
      const leP = lentePrijzen(lg, id);
      const meld = await this.meldGeef(id, o.gehad);
      return json({ updates: (lg.inst && lg.inst.updates) || {}, lijst, beker, fin, meld, lente: leP.length ? leP : undefined, elfjaar: (await this.probeer("elftal van het jaar, prijs", () => elfPrijs(this, id, Array.isArray(o.sp) ? o.sp.slice(0, 80) : [], Date.now()))) || undefined, div: mijnDiv, seizoen: lg.seizoen, carT0: lg.carH && lg.carH.v === CARH_V ? lg.carH.T0 : 0, carKlaar: !!(lg.carH && lg.carH.v === CARH_V && lg.carH.klaar), open: this.marktOpen(mijnDiv), einden: (lg.einden || []).map(e => ({ seizoen: e.seizoen, t: e.t, per: e.per[id] ? { [id]: e.per[id] } : {}, gala: e.per[id] && e.gala ? (e.gala[e.per[id].div] || []).map(a => Object.assign({}, a, { mijn: a.id === id, id: undefined })) : [] })) });
    }
    if (p === "/vriend"){
      const dag = o.dag || VRIEND.dag;
      const oud = await this.ctx.storage.get("vriend:" + dag), nr = o.opnieuw ? ((oud && oud.nr) || 0) + 1 : 0;
      let vt = o.opnieuw ? null : oud;
      /* alleen de lokale testroute stuurt test8: de eerste acht clubs die er zijn */
      if (!vt && o.test8){ o.clubs = []; for (const d of Object.keys(lg.divs)) for (const id of lg.divs[d].clubs){ const s = await this.ctx.storage.get("snap:" + id); if (s && s.naam && o.clubs.length < VRIEND.clubs.length) o.clubs.push(C.hash(vriendNorm(s.naam))); } }
      /* (v734) een fout of te weinig clubs komt als tekst terug, zodat het bord zegt wat er mis is */
      if (!vt){ try { vt = await this.vriendSpelen(dag, o.clubs || VRIEND.clubs, Date.now(), nr); } catch (e){ console.warn("clubbaas: vriendentoernooi mislukt", e && e.stack || e); return json({ fout: "Het toernooi kon niet gespeeld worden: " + String(e && e.message || e).slice(0, 160) }); } }
      return json(vt);
    }
    if (p === "/wedstrijd"){
      const dv = url.searchParams.get("div") === "0" ? 0 : (+url.searchParams.get("div") || 1);
      const w = await this.ctx.storage.get("wed:" + url.searchParams.get("dag") + ":" + dv + ":" + (+url.searchParams.get("m") || 0));
      if (!w) return json({ fout: "deze wedstrijd is er niet" }, 404);
      const uit = Object.assign({}, w, { eigen: w.ids.indexOf(url.searchParams.get("id") || "-") });
      delete uit.ids; uit.sim = Object.assign({}, w.sim); delete uit.sim.gespeeld;
      /* (2.3) het spandoek en de sjaal van de thuisclub hangen in de intro. Altijd zoals ze nu zijn: haalt de docent iets weg, dan is het ook bij
         een oude wedstrijd weg. In de beker speelt iedereen in het bekerstadion */
      if (!w.beker && C.doekAan()){ const s = await this.ctx.storage.get("snap:" + w.ids[0]), k = s && !s.bot && DOEK.vol(s); if (k && !(k.doek.weg && k.sjaal.weg)) uit.thuisDoek = k; }
      return json(uit);
    }
    /* PROEF, alleen lokaal: dezelfde paren met de oude berekening en met de motor, om winkans en slotfase te vergelijken */
    if (p === "/motorverg"){
      const nuV = Date.now(), uit = { paren: [], oud: { w: 0, g: 0, v: 0, goals: 0, laat: 0, na60: 0, kaarten: 0, n: 0 }, motor: { w: 0, g: 0, v: 0, goals: 0, laat: 0, na60: 0, kaarten: 0, n: 0 } };
      let over = +o.paren || 8; const zaden = +o.zaden || 10, vanaf = +o.vanaf || 0; let gezien = 0;
      for (const k of Object.keys(lg.divs)){
        const div = +k, d = lg.divs[div]; if (!d.clubs.length || over <= 0) continue;
        const deel = await this.deelnemers(div), perId = {}; deel.forEach(x => { perId[x.id] = x; });
        deel.forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = c.bot ? 95 : C.fitNu(s, nuV); }));
        const paren = (this.komend(d, nuV)[0] || []).map(w => [perId[w[0]], perId[w[1]]]).filter(x => x[0] && x[1]);
        for (const [A, B] of paren){
          if (gezien++ < vanaf) continue; if (over-- <= 0) break;
          const rij = { oud: [0, 0, 0], motor: [0, 0, 0] };
          for (let i = 0; i < zaden; i++) for (const soort of ["oud", "motor"]){
            const x = (soort === "oud" ? speelWedstrijd : speelMotor)(A, B, C.hash("verg:" + A.id + ":" + B.id + ":" + i), R.thuisVoordeel(A.stadion || 1)), t = uit[soort], sc = x.score;
            t.n++; t.goals += sc[0] + sc[1]; if (sc[0] > sc[1]){ t.w++; rij[soort][0]++; } else if (sc[0] === sc[1]){ t.g++; rij[soort][1]++; } else { t.v++; rij[soort][2]++; }
            x.momenten.forEach(y => { if (y.s === "goal"){ if (y.m >= 80) t.laat++; if (y.m > 60) t.na60++; } if (y.s === "geel" || y.s === "rood") t.kaarten++; });
          }
          uit.paren.push(rij);
        }
      }
      return json(uit);
    }
    if (p === "/vooraf"){ if (o.motor !== undefined) MOTOR_PROEF = !!o.motor; const uit = o.soort ? await this.motorVoorafBeker(String(o.soort), +o.nuK || Date.now(), !o.nuK, +o.max || MOTOR_PER_KEER) : await this.motorVooraf(Date.now(), true, +o.max || MOTOR_PER_KEER); return json(Object.assign({ ok: true, stat: MOTOR_STAT }, uit)); }
    if (p === "/speel"){ if (o.motor !== undefined) MOTOR_PROEF = !!o.motor; MOTOR_STAT.raak = 0; MOTOR_STAT.gerekend = 0; try { await this.spelen(/^\d{4}-\d\d-\d\d$/.test(o.op || "") ? Date.parse(o.op + "T11:00:30Z") : Date.now(), true); } finally { } return json({ ok: true, dagen: lg.dagen, ronde: lg.ronde, motor: MOTOR_PROEF, stat: MOTOR_STAT }); }
    /* alleen voor de lokale test: de finale en de troostfinale weer open zetten */
    if (p === "/beker" && o.terug && lg.beker){ const b = lg.beker, f = (b.rondes[b.rondes.length - 1] || [])[0]; if (f && b.rondes[b.rondes.length - 1].length === 1){ ["door", "s", "p", "walk"].forEach(k => { delete f[k]; if (b.troost) delete b.troost[k]; }); if (b.troost) delete b.troost.res; b.klaar = false; b.winnaar = null; delete b.tweede; delete b.derde; await this.bewaarLiga(); } return json({ ok: true, beker: lg.beker }); }
    if (p === "/beker" && o.troost){ const tr = this.troostOm(Date.now()); if (tr) await this.troostSpelen(Date.now(), tr + TROOST_VOOR, true); return json({ ok: true, troost: !!tr, beker: lg.beker }); }
    if (p === "/beker"){ MOTOR_STAT.raak = 0; MOTOR_STAT.gerekend = 0; await this.bekerSpelen(Date.now(), true); if (o.stat) return json({ ok: true, stat: MOTOR_STAT, rondes: lg.beker ? lg.beker.rondes.map(x => x.length) : [] }); return json({ ok: true, beker: lg.beker }); }
    /* alleen lokaal: de bekerverslagen van een gespeelde ronde van de Klassenbeker opnieuw schrijven, zonder ze te bewaren */
    /* alleen voor de lokale test: de voorbeschouwing van de volgende ronde nu schrijven */
    if (p === "/voorronde" && o.beker){ await this.krantVoorBeker(+o.div || 1, true); await this.bewaarLiga(); return json({ ok: true }); }
    if (p === "/voorronde"){ if (o.wis){ delete lg.divs[+o.div || 1].voorDag; await this.krantVoorDag(+o.div || 1, false); } else await this.krantVoorDag(+o.div || 1, true); await this.bewaarLiga(); return json({ ok: true }); }
    if (p === "/krantextra"){
      for (const k of Object.keys(lg.divs)) delete lg.divs[k].krantExtra; await this.bewaarLiga();
      const div = +o.div || 0, snap = div ? await this.seizoenTot(div) : [], sn = snap[snap.length - 1];
      const vb = sn ? await this.weekArtikelen(div, weekVan(sn.dag.slice(0, 10)), sn.rijen, sn.dag) : null;
      if (vb && o.zet) await this.krant(div, vb.map(x => Object.assign({ ronde: lg.ronde }, x)));
      return json({ ok: true, voorbeeld: vb });
    }
    if (p === "/seizoenklaar"){ for (const k of Object.keys(lg.divs)) lg.divs[k].rest = []; await this.seizoenKlaar(Date.now()); await this.werkRondes(); await this.bewaarLiga(); return json({ ok: true, playoff: lg.playoff || null }); }
    if (p === "/bekerkrant"){
      const b = lg.beker, ri = +o.ronde || 0, ronde = b && b.rondes && b.rondes[ri], uit = [];
      if (!ronde) return json({ fout: "geen ronde" });
      const naam = C.bekerRonde(ronde.length * 2, ri), weds = [], uitslagen = [];
      for (const w of ronde){
        if (!w.s || !w.a || !w.b || w.walk) continue;
        const wd = await this.ctx.storage.get("wed:" + w.dag + ":0:" + w.m);
        if (!wd || !wd.sim || !wd.ids) continue;
        const A = Object.assign({ id: wd.ids[0] }, wd.thuis), B2 = Object.assign({ id: wd.ids[1] }, wd.uit);
        weds.push({ A, B: B2, sim: wd.sim, m: w.m, rondeNaam: naam }); uitslagen.push({ t: A.naam, u: B2.naam, s: wd.sim.score, p: wd.sim.pens ? wd.sim.pens.stand : null });
      }
      for (const k of Object.keys(lg.divs)){ if (!lg.divs[k].clubs.length) continue; const a = await this.bekerKrant(ronde[0].dag, "Klassenbeker", naam, weds, uitslagen, null, null, "", C.hash("t" + ri), +k); if (a) uit.push(...a.filter(x => x.soort === "verslag").map(x => Object.assign({ div: +k }, x))); }
      return json({ ok: true, art: uit });
    }
    /* alleen lokaal: doen alsof er een nieuwe week begint, zodat de speler en het elftal van de week verschijnen */
    if (p === "/svwoud"){ for (const k of Object.keys(lg.divs)){ const x = await this.ctx.storage.get("svw:" + k); if (x){ x.week = "oud"; await this.ctx.storage.put("svw:" + k, x); } } return json({ ok: true }); }
    if (p === "/krantdoel"){ const dv = lg.divs[+o.div || 1]; if (!dv) return json({ fout: "deze divisie is er niet" }, 404); delete dv.krantDoel; await this.schrijfDoelen(+o.div || 1, true); const a = ((await this.ctx.storage.get("krant:" + (+o.div || 1))) || []).find(x => x.soort === "doelen"); return json({ ok: true, artikel: a || null }); }
    if (p === "/krantplaatjesweg"){ const dv = lg.divs[+o.div || 1]; if (dv) delete dv.krantPlaatjes; const sl = "krant:" + (+o.div || 1); await this.ctx.storage.put(sl, ((await this.ctx.storage.get(sl)) || []).filter(a => a.soort !== "cartoon" && a.soort !== "grafiek")); await this.bewaarLiga(); return json({ ok: true }); }
    if (p === "/krantweg"){ const dv = lg.divs[+o.div || 1]; if (dv){ delete dv.krantTerug; delete dv.krantNieuw; delete dv.krantPlaatjes; delete dv.bekerKrant; } await this.ctx.storage.delete("krant:" + (+o.div || 1)); await this.bewaarLiga(); return json({ ok: true }); }
    if (p === "/svwklaar"){ for (const k of Object.keys(lg.divs)){ const s = await this.ctx.storage.get("svw:" + k); if (s){ s.week = "oud"; await this.ctx.storage.put("svw:" + k, s); } } return json({ ok: true }); }
    if (p === "/veilbijna"){ const div = +o.div || 1, v = await this.laadVeil(div); v.lijst.forEach(x => { if (!x.klaar) x.eind = Date.now() + 60000; }); await this.ctx.storage.put("veil:" + div, v); return json({ ok: true }); }
    if (p === "/veilklaar"){ const div = +o.div || 1, v = await this.laadVeil(div); v.lijst.forEach(x => { if (!x.klaar) x.eind = Date.now() - 1000; }); await this.ctx.storage.put("veil:" + div, v); await this.sluitVeilingen(div); return json({ ok: true }); }
    if (p === "/kerst"){ if (o.loot){ delete lg.kerst; await this.zorgKerst(Date.now(), true); await this.bewaarLiga(); return json({ ok: true }); } if (o.weg){ delete lg.kerst; await this.bewaarLiga(); return json({ ok: true }); } if (o.opnieuw) delete lg.kerst; await this.kerstSpelen(Date.now(), true); return json({ ok: true, kerst: lg.kerst }); }
    /* alleen lokaal: de Lentebeker. { loot } loten, { weg } weghalen, zonder iets: de volgende stap nu spelen */
    if (p === "/lente"){
      if (o.weg || o.loot){ delete lg.lente; await this.bewaarLiga(); if (o.weg) return json({ ok: true }); }
      if (!lg.lente) await lenteLoten(this, Date.now(), LENTEHULP, true); else { await this.probeer("motorgeheugen", () => this.motorGeheugenLaden()); await lenteBeurt(this, Date.now(), LENTEHULP, true); }
      return json({ ok: true, lente: lg.lente });
    }
    if (p === "/super"){ if (o.maak){ this.maakSupercup(Date.now()); await this.bewaarLiga(); } else await this.superSpelen(Date.now(), true); return json({ ok: true, supercup: lg.supercup }); }
    return json({ fout: "onbekend" }, 404);
  }
  /* (2.0) de momentopname van een club zoals hij nu mag spelen: zonder huurspelers van wie de huur voorbij is */
  async snapVan(id){ const s = await this.ctx.storage.get("snap:" + id); return s ? huurVoorbij(s) : s; }
  /* (2.0) een onderdeel dat kan missen: gaat het mis, dan staat de naam in het logboek en gaat de rest gewoon door */
  async probeer(naam, f){ try { return await f(); } catch (e){ console.error("clubbaas: " + naam + " mislukt", e && e.stack || e); return null; } }
  async alarm(){
    MOTOR_TEL = 0; MOTOR_TERUG = 0;
    if (await this.ctx.storage.get("club")){ await this.weg(); return; }
    /* (v712) wat er ook misgaat: aan het eind staat de klok altijd weer goed. Zonder dit bleef er na een fout geen klok over */
    let motorTijd = Infinity, herbouwTijd = Infinity, erelijstTijd = Infinity, elfTijd = Infinity;
    try {
      /* PROEF (voetbalmotor): vanaf zes minuten voor de aftrap de wedstrijden alvast uitrekenen, een paar per wekker */
      /* (v742) vanaf tien minuten voor de aftrap de wedstrijden alvast uitrekenen, een paar per wekker: competitie, Klassenbeker en Kerstbeker */
      if (MOTOR_PROEF){ try {
        await this.laadLiga(); const nuM = Date.now(); let bezig = false, binnen = false;
        for (const [soort, aftrap] of [["liga", C.volgendeWedstrijd(nuM + 1000)], ["beker", C.volgendeBeker(nuM + 1000)], ["kerst", C.volgendeKerst(nuM + 1000)]]){
          if (!aftrap) continue;
          if (aftrap - nuM > MOTOR_VOORAF){ motorTijd = Math.min(motorTijd, aftrap - MOTOR_VOORAF); continue; }
          binnen = true;
          if (bezig) continue;
          const v = soort === "liga" ? await this.motorVooraf(aftrap, false, MOTOR_PER_KEER) : await this.motorVoorafBeker(soort, aftrap, false, MOTOR_PER_KEER);
          if (v.nog > 0 || v.gedaan >= MOTOR_PER_KEER) bezig = true;
        }
        { const st = lenteStap(this.lg);   /* de Lentebeker heeft zijn eigen momenten */
          if (st && st.t - nuM > MOTOR_VOORAF) motorTijd = Math.min(motorTijd, st.t - MOTOR_VOORAF);
          else if (st){ binnen = true; if (!bezig){ const v = await this.lenteVooraf(st, MOTOR_PER_KEER); this.lenteNog = v.nog; if (v.nog > 0 || v.gedaan >= MOTOR_PER_KEER) bezig = true; } } }
        if (bezig) motorTijd = Date.now() + 1000;
        this.motorBinnen = binnen;
      } catch (e){ console.error("clubbaas: vooraf rekenen mislukt", e && e.stack || e); } }
      await this.alarmWerk();
      /* niets meer op komst: het geheugen van vooraf uitgerekende wedstrijden mag leeg */
      if (MOTOR_PROEF && !this.motorBinnen) try { await this.motorGeheugenLeeg(); } catch (e){}
      /* (v780) de spelerskaarten met terugwerkende kracht: een klein stuk per wekker, nooit vlak voor of tijdens een speelmoment */
      try { herbouwTijd = await this.carHerbouwBeurt(); } catch (e){ console.error("clubbaas: herbouw spelerskaarten mislukt", e && e.stack || e); }
      try { erelijstTijd = await this.erelijstBeurt(); } catch (e){ console.error("clubbaas: eregalerij tellen mislukt", e && e.stack || e); }
      try { elfTijd = await this.elfBeurt(); } catch (e){ elfTijd = Date.now() + 60000; console.error("clubbaas: elftal van het jaar mislukt", e && e.stack || e); }
    }
    finally {
      try { await this.ctx.storage.setAlarm(this.lg ? Math.min(this.volgendAlarm(Date.now()), motorTijd, herbouwTijd, erelijstTijd, elfTijd) : Date.now() + 60000); } catch (e){ console.error("clubbaas: klok zetten mislukt", e && e.stack || e); }
    }
  }
  /* (v780) De spelerskaarten met terugwerkende kracht. De liga loopt in stukken van CARH_STUK over alle bewaarde wedstrijden (wed:,
     op volgorde van de sleutel, dus van dag tot dag) en telt per spelersnaam op, per club. Alleen wedstrijden tot en met T0 (het begin
     van de herbouw) tellen; wat daarna gespeeld wordt, telt de club zelf (carNa, in car.n zolang de kaart niet herbouwd is).
     Elk stuk schrijft de tellingen en de plek waar hij is (carhc) in een keer weg: een onderbroken stuk telt dus nooit half of dubbel,
     en het volgende stuk gaat verder na de laatste sleutel. De tellingen staan verdeeld over CARH_BAKKEN sleutels carhb:<n> (op naam). */
  async carHerbouwStap(stuk){
    if (this.carBezig) return false;
    this.carBezig = true;
    try {
      const lg = this.lg;
      if (!lg.carH || lg.carH.v !== CARH_V){
        await this.ctx.storage.delete(Array.from({ length: CARH_BAKKEN }, (x, i) => "carhb:" + i).concat(["carhc"]));
        lg.carH = { v: CARH_V, T0: Date.now(), start: Date.now() };
        await this.bewaarLiga();
      }
      const h = lg.carH;
      if (h.klaar) return true;
      const cur = (await this.ctx.storage.get("carhc")) || { na: "", k: 0, w: 0 };
      const opt = { prefix: "wed:", limit: stuk || CARH_STUK }; if (cur.na) opt.startAfter = cur.na;
      const rij = await this.ctx.storage.list(opt), per = [];
      let laatst = cur.na;
      rij.forEach((wd, k) => {
        laatst = k;
        if (!wd || (+wd.gespeeld || 0) > h.T0) return;
        let x = null; try { x = carVanWed(wd); } catch (e){ console.warn("clubbaas: wedstrijd " + k + " niet te lezen voor de spelerskaart", e && e.message); }
        if (!x) return;
        cur.w++;
        x.forEach(d => { if (d) Object.keys(d.rij).forEach(nm => per.push([nm, d])); });
      });
      if (rij.size){
        const sl = Array.from(new Set(per.map(q => carBak(q[0])))), oud = sl.length ? await this.ctx.storage.get(sl) : new Map(), bak = {};
        sl.forEach(k => { bak[k] = oud.get(k) || {}; });
        per.forEach(([nm, d]) => { const b = bak[carBak(nm)]; carHerbouwTel(b[nm] = b[nm] || { pc: {}, sg: [] }, d, nm); });
        cur.na = laatst; cur.k += rij.size;
        const zet = { carhc: cur }; sl.forEach(k => { zet[k] = bak[k]; });
        await this.ctx.storage.put(zet);
      }
      if (rij.size < (stuk || CARH_STUK)){ h.klaar = Date.now(); h.w = cur.w; h.k = cur.k; await this.bewaarLiga(); return true; }
      return false;
    } finally { this.carBezig = false; }
  }
  async carHerbouwBeurt(){
    const lg = this.lg; if (!lg || (lg.carH && lg.carH.v === CARH_V && lg.carH.klaar)) return Infinity;
    const nu = Date.now();
    if (this.motorBinnen || this.openMomenten(nu).length || this.volgendAlarm(nu) - nu < CARH_RUST) return Infinity;
    return (await this.carHerbouwStap(CARH_STUK)) ? Infinity : Date.now() + 1500;
  }
  /* (2.2) de eregalerij: per club tellen wie er speelde, uit alle bewaarde wedstrijden; een klein stuk per wekker en nooit vlak voor of
     tijdens een speelmoment. Loopt al voor de update opengaat, zodat de telling dan klaar is (server/clubbaas-erelijst.js). */
  async erelijstBeurt(){
    const nu = Date.now();
    if (!this.lg || this.motorBinnen || this.openMomenten(nu).length || this.volgendAlarm(nu) - nu < CARH_RUST) return Infinity;
    const nieuw = !!this.evNieuw; this.evNieuw = false;
    const r = await erelijstStap(this.ctx.storage, carVanWed, nu, C.dagVan(nu), { nieuw });
    return r.klaar ? Infinity : Date.now() + 1500;
  }
  /* (2.4) het Elftal van het jaar: tellen en kiezen in kleine stukken per wekker, nooit vlak voor of tijdens een speelmoment (server/clubbaas-elfjaar.js) */
  async elfBeurt(){
    const nu = Date.now(); if (!this.lg || !elfNu(this.lg, nu)) return Infinity;
    const w = await elfStap(this, nu, { vanWed: carVanWed, rust: !this.motorBinnen && !this.openMomenten(nu).length && this.volgendAlarm(nu) - nu >= CARH_RUST });
    return w ? Date.now() + w : Infinity;
  }
  /* de klok opnieuw zetten nadat beheer iets verzette. Is er voor het elftal nu al iets te doen, dan meteen */
  async klokZet(nu){ await this.ctx.storage.setAlarm(Math.min(this.volgendAlarm(nu), elfNu(this.lg, nu) ? nu + 1000 : Infinity)); }
  /* een speelmoment is alles of niets: gaat er halverwege iets mis, dan draait de opslag terug en leest de liga zichzelf opnieuw. Anders speelt
     een nieuwe poging een ronde verder. transaction houdt alle andere verzoeken tegen en mag hooguit 30 seconden duren: roep hierbinnen nooit
     een ander object aan. */
  async heel(f){
    try { return await this.ctx.storage.transaction(f); }
    catch (e){
      ["lg", "eig", "resMem", "wedIds", "standDeel", "deelMem", "planMem", "slotMem", "snapMem", "bresMem"].forEach(k => { this[k] = undefined; });
      this.snapV = (this.snapV || 0) + 1; this.bresV = (this.bresV || 0) + 1; this.eigV = (this.eigV || 0) + 1; this.vies = false;
      await this.laadLiga(); throw e;
    }
  }
  async alarmWerk(){
    await this.laadLiga();
    try { await this.klokNoteer(Date.now()); } catch (e){}
    /* eenmalig: clubs van voor de termijn krijgen alsnog hun klok */
    if (!this.lg.termijn){
      for (const k of Object.keys(this.lg.divs)) for (const id of this.lg.divs[k].clubs){
        try { await this.env.CLUBBAAS.get(this.env.CLUBBAAS.idFromName("c:" + id)).fetch("https://club/termijn", { method: "POST", body: "{}" }); } catch (e){}
      }
      this.lg.termijn = 1; await this.bewaarLiga();
    }
    const nu = Date.now();
    if (this.openMomenten(nu).length) this.evNieuw = true;
    { /* de Lentebeker. Voor de competitie: spelen() maakt het geheugen met vooraf uitgerekende wedstrijden leeg, ook op een speeldag zonder ronde. Staan er nog meer wedstrijden open dan een wekker kan uitrekenen, dan eerst verder rekenen (hooguit vijf minuten) */
      const st = lenteStap(this.lg), wacht = MOTOR_PROEF && st && (this.lenteNog || 0) > MOTOR_MAX - MOTOR_PER_KEER && nu - st.t < 5 * 60000;
      if (!wacht) try { if (st && st.t <= nu && MOTOR_PROEF) await this.motorGeheugenLaden(); await this.heel(() => lenteBeurt(this, nu, LENTEHULP)); } catch (e){ console.error("clubbaas: lentebeker mislukt", e && e.stack || e); this.klokFout(nu, "lentebeker", e); } }
    if (C.netGeweest(nu)) try { await this.heel(() => this.spelen(nu, false)); } catch (e){ console.error("clubbaas: speelronde mislukt", e && e.stack || e); this.klokFout(nu, "speelronde", e); }
    { const tr = this.troostOm(nu); if (tr && nu >= tr - 30000 && nu < tr + TROOST_VOOR - 60000) try { await this.heel(() => this.troostSpelen(nu, tr + TROOST_VOOR, false)); } catch (e){ console.error("clubbaas: troostfinale mislukt", e && e.stack || e); this.klokFout(nu, "troostfinale", e); } }
    if (C.bekerNetGeweest(nu)) try { await this.heel(() => this.bekerSpelen(nu, false)); } catch (e){ console.error("clubbaas: bekerronde mislukt", e && e.stack || e); this.klokFout(nu, "bekerronde", e); }
    this.seinen();
    if (C.kerstNetGeweest(nu)) try { await this.heel(() => this.kerstSpelen(nu, false)); } catch (e){ console.error("clubbaas: kerstbeker mislukt", e && e.stack || e); this.klokFout(nu, "kerstbeker", e); }
    if (this.lg.supercup && !this.lg.supercup.klaar && nu >= this.lg.supercup.t - 60000) try { await this.heel(() => this.superSpelen(nu, false)); } catch (e){ console.error("clubbaas: supercup mislukt", e && e.stack || e); this.klokFout(nu, "supercup", e); }
    try { await this.pushRonde(nu); } catch (e){ console.error("clubbaas: meldingen mislukt", e && e.stack || e); }
    try { await this.klokNoteer(Date.now(), true); } catch (e){}
  }
  /* (v712) Speelmomenten die nu aan de beurt zijn (vanaf drie uur geleden tot over een minuut) en nog niet gespeeld.
     Op dinsdag 15 december 2026 verdween de ronde van 12.00 uur: een leerling opende de pagina tussen 11.59 en 12.00,
     planExtra telde vanaf een minuut later (zonder de ronde van 12.00), zette er woensdag bij en zette de klok met
     volgendAlarm, dat ook vanaf een minuut later zocht. Zo sprong de klok over de ronde heen. Elke plek die de klok zet,
     gaat via volgendAlarm; met deze lijst kan die nooit meer over een ronde heen springen die nog gespeeld moet worden. */
  openMomenten(nu){
    const lg = this.lg, uit = [], binnen = x => x > nu - 3 * 3600000 && x <= nu + 61000;
    if (!(lg.playoff && !lg.playoff.klaar)) C.speeldagenRond(nu).forEach(x => {
      if (!binnen(x) || C.vakantieVan(x) || lg.dagen.indexOf(C.dagVan(x)) >= 0 || (lg.bekerDagen || []).indexOf(C.dagVan(x) + "-po") >= 0) return;
      if (x < C.seizoenVanaf(lg.seizoen)) return;
      uit.push(x);
    });
    if (lg.beker && !lg.beker.klaar) C.speeldagenRond(nu, C.BEKERDAG).forEach(x => {
      if (binnen(x) && C.bekerNetGeweest(x) && !C.vakantieVan(x) && (lg.bekerDagen || []).indexOf(C.dagVan(x)) < 0) uit.push(x);
    });
    const k = lg.kerst;
    if (k && !k.klaar && k.dagen) k.dagen.forEach(x => { if (!binnen(x)) return; const st = this.kerstStap(k, x); if (st >= 0 && !(k.gespeeld || {})[st]) uit.push(x); });
    const tr = this.troostOm(nu);
    if (tr && tr > nu - 5 * 60000 && tr <= nu + 61000) uit.push(tr);
    const po = lg.playoff, sc = lg.supercup;
    if (po && !po.klaar && binnen(po.t)) uit.push(po.t);
    if (sc && !sc.klaar && binnen(sc.t)) uit.push(sc.t);
    uit.push(...lenteOpen(lg, nu));
    return uit.sort((a, b) => a - b);
  }
  /* (v759) logboek van de klok voor beheer: een speelmoment dat meer dan twee minuten te laat aan de beurt komt, en een
     ronde die met een fout stopte. na: na het werk kijken wat er alsnog gespeeld is. Hooguit de laatste twintig. */
  async klokNoteer(nu, na){
    const lg = this.lg, open = this.openMomenten(nu); let anders = false; lg.klokLog = lg.klokLog || [];
    if (!na) open.filter(x => nu - x > 120000).forEach(x => { if (!lg.klokLog.some(y => y.t === x && !y.fout)){ lg.klokLog.push({ t: x, laat: nu - x }); anders = true; } });
    else lg.klokLog.forEach(y => { if (!y.fout && !y.klaar && open.indexOf(y.t) < 0 && nu - y.t < 3 * 3600000){ y.klaar = nu; anders = true; } });
    const zeg = [];
    if (!na && anders) zeg.push("Een speelmoment is te laat aan de beurt. De server probeert het nu.");
    if (this.klokFouten && this.klokFouten.length){ lg.klokLog = lg.klokLog.concat(this.klokFouten);
      /* de server probeert het elke minuut opnieuw: per soort en dag een melding, niet elke minuut */
      const sl = this.klokFouten[0].fout + " " + C.dagVan(nu); if (lg.foutGemeld !== sl){ lg.foutGemeld = sl; zeg.push("De " + this.klokFouten[0].fout + " stopte met een fout. De server probeert het elke minuut opnieuw."); } this.klokFouten = []; anders = true; }
    if (na){
      if (MOTOR_TERUG){ lg.klokLog.push({ t: nu, oud: MOTOR_TERUG }); zeg.push(MOTOR_TERUG + (MOTOR_TERUG === 1 ? " wedstrijd is" : " wedstrijden zijn") + " met de oude berekening gespeeld."); MOTOR_TERUG = 0; anders = true; }
      const mist = await this.probeer("ronde nakijken", () => this.rondeMist(nu));
      if (mist){ lg.klokLog.push({ t: nu, mist }); zeg.push("Bij " + mist + (mist === 1 ? " club" : " clubs") + " ontbreekt de uitslag van de speelronde."); anders = true; }
    }
    if (anders){ lg.klokLog = lg.klokLog.slice(-20); await this.bewaarLiga(); }
    if (zeg.length) await this.pushBeheer(zeg.join(" "));
  }
  /* (2.0) na een speelronde: hoeveel clubs hebben geen uitslag, terwijl hun divisie wel speelde? Een keer per speeldag. */
  async rondeMist(nu){
    const lg = this.lg, dag = lg.dagen[lg.dagen.length - 1];
    if (!dag || lg.rondeNagekeken === dag || dag !== C.dagVan(nu)) return 0;
    lg.rondeNagekeken = dag;
    const res = (await this.resVan(dag)) || {}; let mist = 0;
    for (const k of Object.keys(lg.divs)){ const ids = lg.divs[k].clubs, met = ids.filter(id => res[id]).length; if (met) mist += ids.length - met; }
    return mist;
  }
  /* (2.0) een melding naar de apparaten die in beheer zijn aangemeld; mag nooit een ronde ophouden */
  async pushBeheer(tekst){
    try {
      let subs = (await this.ctx.storage.get("beheerpush")) || []; if (!subs.length) return 0;
      const st = await Promise.race([Promise.all(subs.map(x => pushStuur(this.env, x, { titel: "Clubbaas: let op", tekst: String(tekst).slice(0, 200), tag: "cb-beheer", url: "/leermiddelen/beheer.html" }, 3 * 3600))), new Promise(k => setTimeout(() => k([]), 8000))]);
      const weg = subs.filter((x, i) => st[i] === 404 || st[i] === 410).map(x => x.e);
      if (weg.length) await this.ctx.storage.put("beheerpush", subs.filter(x => weg.indexOf(x.e) < 0));
      return st.filter(x => x >= 200 && x < 300).length;
    } catch (e){ console.warn("clubbaas: melding naar beheer mislukt", e && e.message); return 0; }
  }
  klokFout(nu, soort, e){ (this.klokFouten = this.klokFouten || []).push({ t: nu, fout: soort, wat: String(e && e.message || e).slice(0, 120) }); }
  /* (v712) de klok nakijken bij een bezoek: staat er een ronde open en loopt de klok later af, dan zo snel mogelijk spelen */
  async klokNakijken(){
    const nu = Date.now();
    if (nu - (this.klokGekeken || 0) < 20000) return;
    this.klokGekeken = nu;
    /* (v780) de herbouw van de spelerskaarten is nog niet klaar: de klok zo zetten dat hij doorgaat (nooit later dan het volgende speelmoment) */
    { const h = this.lg.carH;
      if (!(h && h.v === CARH_V && h.klaar) && this.volgendAlarm(nu) - nu > CARH_RUST){ const w = await this.ctx.storage.getAlarm(); if (w == null || w > nu + 60000) await this.ctx.storage.setAlarm(nu + 2000); } }
    await this.probeer("elftal van het jaar nakijken", () => elfNakijken(this, nu));
    const open = this.openMomenten(nu);
    if (!open.length) return;
    const wekker = await this.ctx.storage.getAlarm(), moet = this.volgendAlarm(nu);
    if (wekker == null || wekker > moet + 1000){
      console.warn("clubbaas: klok stond verkeerd", wekker, "wordt", moet);
      (this.lg.klokLog = this.lg.klokLog || []).push({ t: open[0], klok: nu }); this.lg.klokLog = this.lg.klokLog.slice(-20); await this.bewaarLiga();
      await this.ctx.storage.setAlarm(moet);
      this.ctx.waitUntil(this.pushBeheer("De klok van de speelronde stond verkeerd en is bij een bezoek goedgezet."));
    }
  }
  volgendAlarm(nu){
    const sc = this.lg.supercup, kerst = C.volgendeKerst(nu + 60000);
    /* zijn er clubs met meldingen, dan loopt de klok ook af een uur voor een speelronde of bekerronde en om half vijf 's middags */
    const meld = this.lg.push && Object.keys(this.lg.push).length ? Math.min(Math.min(C.volgendeWedstrijd(nu + PUSH_VOOR + 60000), C.volgendeBeker(nu + PUSH_VOOR + 60000), C.volgendeKerst(nu + PUSH_VOOR + 60000) || Infinity, ...meldTijden(this.lg).filter(t => t > nu + PUSH_VOOR + 60000)) - PUSH_VOOR, pushVragenMoment(nu)) : Infinity;
    const tr = this.troostOm(nu + 60000);
    /* nog open: precies op het moment zelf, of meteen als het al voorbij is (een keer per minuut opnieuw proberen) */
    const open = this.openMomenten(nu), eerst = open.length ? (open[0] > nu ? open[0] : nu + (open[0] > nu - 60000 ? 1000 : 60000)) : Infinity;
    return Math.min(eerst, tr > nu + 60000 ? tr : Infinity, C.volgendeWedstrijd(nu + 60000), C.volgendeBeker(nu + 60000), kerst || Infinity, sc && !sc.klaar && sc.t > nu ? sc.t : Infinity, meld, lenteWek(this.lg, nu), elfWek(this.lg, nu));
  }
  /* de meldingen van dit moment: een uur voor de aftrap (competitie, Klassenbeker, Kerstbeker) wie tegen wie speelt, en om half vijf wie zijn vragen nog niet deed.
     Elke soort gaat een keer per moment de deur uit (lg.pushGedaan, vooraf gezet: liever een keer niet dan twee keer).
     Komt de klok te laat (meer dan PUSH_MARGE), dan slaat hij over. dwing: alleen voor de lokale test. */
  /* een melding op de telefoon bij een bod of tegenbod; mag nooit een voorstel tegenhouden */
  async pushBod(id, titel, tekst){
    try {
      if (!this.lg.push || !this.lg.push[id]) return;
      await Promise.race([
        this.env.CLUBBAAS.get(this.env.CLUBBAAS.idFromName("c:" + id)).fetch("https://club/pushnu", { method: "POST", body: JSON.stringify({ soort: "bod", titel, tekst, ttl: 6 * 3600 }) }).then(x => x.text()),
        new Promise(klaar => setTimeout(klaar, 6000))
      ]);
    } catch (e){ console.warn("clubbaas: melding bij een bod mislukt", e && e.message); }
  }
  async pushRonde(nu, dwing){
    const lg = this.lg, uit = { wed: 0, vragen: 0 };
    lg.push = lg.push || {};
    if (!Object.keys(lg.push).length) return uit;
    lg.pushGedaan = lg.pushGedaan || {};
    const naar = (id, body) => Promise.race([
      this.env.CLUBBAAS.get(this.env.CLUBBAAS.idFromName("c:" + id)).fetch("https://club/pushnu", { method: "POST", body: JSON.stringify(body) }).then(r => r.json()).catch(() => null),
      new Promise(klaar => setTimeout(() => klaar(null), 12000))
    ]).then(r => { if (r && r.geen) delete lg.push[id]; return r; });
    /* een uur voor de aftrap: de competitie, de Klassenbeker en de Kerstbeker, elk met zijn eigen paren */
    const klok = t => { const x = new Date(t + C.verschil(t)); return x.getUTCHours() + "." + String(x.getUTCMinutes()).padStart(2, "0"); };
    const naamVan = async id => { const x = await this.ctx.storage.get("snap:" + id); return x ? x.naam : ""; };
    const soorten = {
      wed: { t: C.volgendeWedstrijd(nu), kop: "Aftrap", paren: async () => {
        if (lg.playoff && !lg.playoff.klaar) return [];
        const lijst = [];
        for (const k of Object.keys(lg.divs)){
          const div = +k, d = lg.divs[div];
          if (!d.clubs.some(id => lg.push[id])) continue;
          await this.zorgRest(div);
          (this.komend(d)[0] || []).forEach(x => lijst.push({ a: x[0], b: x[1], div }));
        }
        /* de namen van computerclubs staan niet in de opslag: die komen uit de deelnemers van de divisie */
        const namen = {};
        for (const div of new Set(lijst.map(x => x.div))) (await this.deelnemers(div)).forEach(x => { namen[x.id] = x.naam; });
        return lijst.map(x => ({ a: x.a, b: x.b, an: namen[x.a], bn: namen[x.b] }));
      } },
      beker: { t: C.volgendeBeker(nu), kop: "Klassenbeker", paren: async () => {
        const b = await this.zorgBeker();
        if (!b || b.klaar || !b.rondes || !b.rondes.length) return [];
        const ronde = b.rondes[b.rondes.length - 1], naam = C.bekerRonde(ronde.length * 2, b.rondes.length - 1);
        return ronde.filter(x => !x.door && x.a && x.b).map(x => ({ a: x.a, b: x.b, ronde: naam }));
      } },
      kerst: { t: C.volgendeKerst(nu) || 0, kop: "Kerstbeker", paren: async t => {
        const k = lg.kerst && lg.kerst.test ? lg.kerst : await this.zorgKerst(nu, false);
        if (!k || k.klaar) return [];
        this.kerstQ(k);
        const stap = this.kerstStap(k, t);
        if (stap < 0 || k.gespeeld[stap]) return [];
        if (stap < 3){ const lijst = []; k.groepen.forEach(g => (g.rondes[stap] || []).forEach(x => lijst.push({ a: x[0], b: x[1], ronde: "Poule " + g.naam }))); return lijst; }
        if (!k.gespeeld[2]) return [];
        let ronde = k.ko.length ? k.ko[k.ko.length - 1] : null;
        if (!ronde){
          /* de eerste knock-outronde wordt pas bij het spelen vastgelegd: hier dezelfde berekening, zonder iets te bewaren */
          const plekken = [];
          const vgl = this.kerstVgl(k); k.groepen.forEach(g => this.kerstStand(k, g).forEach((id, i) => plekken.push({ id, plek: i, s: vgl[id] })));
          plekken.sort((a, b) => a.plek - b.plek || b.s.p - a.s.p || (b.s.dv - b.s.dt) - (a.s.dv - a.s.dt) || b.s.dv - a.s.dv);
          const door = plekken.slice(0, k.q).map(x => x.id); ronde = [];
          for (let i = 0; i < door.length / 2; i++) ronde.push({ a: door[i], b: door[door.length - 1 - i] });
        }
        const naam = C.bekerRonde(ronde.length * 2);
        return ronde.filter(x => !x.door && x.a && x.b).map(x => ({ a: x.a, b: x.b, ronde: naam.charAt(0).toUpperCase() + naam.slice(1) }));
      } }
    };
    /* de Lentebeker: alleen de poules en de eerste knock-outronde (meldStap). De tekst zegt nooit of je in goud of zilver speelt */
    const leM = meldStap(lg, "lente");
    if (leM) soorten.lente = { t: leM.t, kop: "Lentebeker", paren: async () => lenteParen(lg.lente, leM).filter(x => x.a && x.b).map(x => ({ a: x.a, b: x.b, ronde: x.soort === "p" ? "Poule " + x.groep : "Eerste knock-outronde" })) };
    for (const wat of Object.keys(soorten)){
      const so = soorten[wat], over = so.t - nu;
      if (!(dwing === wat || (!dwing && so.t && over <= PUSH_VOOR + 60000 && over > PUSH_VOOR - PUSH_MARGE && lg.pushGedaan[wat] !== so.t))) continue;
      lg.pushGedaan[wat] = so.t; await this.bewaarLiga();
      const werk = [];
      for (const x of await so.paren(so.t)){
        for (const z of [0, 1]){
          const id = z ? x.b : x.a, ander = z ? x.a : x.b;
          if (!lg.push[id]) continue;
          const tegen = (z ? x.an : x.bn) || await naamVan(ander);
          if (!tegen) continue;
          werk.push(naar(id, { soort: "wed", titel: so.kop + " om " + klok(so.t) + " uur", tekst: (x.ronde ? x.ronde.charAt(0).toUpperCase() + x.ronde.slice(1) + ": " + (z ? "uit tegen " : "thuis tegen ") : (z ? "Uit tegen " : "Thuis tegen ")) + tegen + ". Staat je opstelling goed?", ttl: 3600 }));
        }
      }
      (await Promise.all(werk)).forEach(r => { uit.wed += (r && r.n) || 0; });
      await this.bewaarLiga();
    }
    /* de finale: voor iedereen dezelfde melding, ook voor wie erin staat */
    const leF = meldStap(lg, "lentef");
    if (leF && (dwing === "lentef" || (!dwing && leF.t - nu <= PUSH_VOOR + 60000 && leF.t - nu > PUSH_VOOR - PUSH_MARGE && lg.pushGedaan.lentef !== leF.t))){
      lg.pushGedaan.lentef = leF.t; await this.bewaarLiga();
      (await Promise.all(Object.keys(lg.push).map(id => naar(id, { soort: "wed", titel: "Lentebeker", tekst: "Vandaag om " + klok(leF.t) + " uur is de finale van de Lentebeker. Kijk je mee?", ttl: 3600 })))).forEach(r => { uit.wed += (r && r.n) || 0; });
      await this.bewaarLiga();
    }
    const kl = new Date(nu + C.verschil(nu)), min = kl.getUTCHours() * 60 + kl.getUTCMinutes(), dag = C.dagVan(nu);
    if (dwing === "vragen" || (!dwing && (C.vakantieVan(nu) || [])[2] !== "zomer" && min >= PUSH_VRAGEN_MIN && min < PUSH_VRAGEN_MIN + PUSH_MARGE / 60000 && lg.pushGedaan.vragen !== dag)){
      lg.pushGedaan.vragen = dag; await this.bewaarLiga();
      const r = await Promise.all(Object.keys(lg.push).map(id => naar(id, { soort: "vragen", titel: "Je vragen van vandaag", tekst: "Je hebt vandaag nog geen vragen beantwoord. Verdien munten voor je club.", ttl: 4 * 3600 })));
      r.forEach(x => { uit.vragen += (x && x.n) || 0; });
      await this.bewaarLiga();
    }
    return uit;
  }
  /* een speelronde in elke divisie; daarna de stand, de munten en na het seizoen promotie en degradatie */
  /* PROEF (voetbalmotor): reken de competitiewedstrijden van de ronde die om nuK begint alvast uit, hooguit MOTOR_PER_KEER per keer.
     Elke uitkomst gaat met de hele invoer als sleutel in de opslag. Verandert een club daarna nog iets aan zijn opstelling,
     dan past de sleutel niet meer en rekent spelen() die ene wedstrijd gewoon opnieuw. Geeft terug hoeveel er nog moeten. */
  async motorVooraf(nuK, test, max){
    await this.laadLiga();
    const lg = this.lg, dag = C.dagVan(nuK - 3600000) + (test ? "-t" + lg.seizoen + "." + (lg.ronde + 1) : "");
    if (lg.dagen.indexOf(dag) >= 0 || (lg.playoff && !lg.playoff.klaar)) return { nog: 0, gedaan: 0, totaal: 0 };
    const al = await this.ctx.storage.list({ prefix: "mc:" });
    al.forEach((v, k) => { if (!MOTOR_GEHEUGEN.has(k.slice(3))) MOTOR_GEHEUGEN.set(k.slice(3), v); });
    let gedaan = 0, nog = 0, totaal = 0;
    for (const k of Object.keys(lg.divs)){
      const div = +k, d = lg.divs[div];
      if (!d.clubs.length) continue;
      const deel = await this.deelnemers(div), perId = {};
      deel.forEach(x => { perId[x.id] = x; });
      const ronde = this.komend(d, nuK - 3600000)[0] || [];
      const paren = ronde.map(w => [perId[w[0]], perId[w[1]]]).filter(x => x[0] && x[1]);
      deel.forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = c.bot ? 95 : C.fitNu(s, nuK); }));
      for (let mi = 0; mi < paren.length; mi++){
        const [A, B] = paren[mi]; totaal++;
        if (gedaan >= max){ nog++; continue; }
        const voor = MOTOR_STAT.gerekend; MOTOR_BEWAAR = [];
        try { speelMotor(A, B, C.hash(dag + ":" + div + ":" + mi), R.thuisVoordeel(A.stadion || 1), { vorm: [(d.vorm || {})[A.id] || "", (d.vorm || {})[B.id] || ""] }); }
        finally { const nieuw = MOTOR_BEWAAR; MOTOR_BEWAAR = null; for (const [sl, tekst] of nieuw){ MOTOR_GEHEUGEN.set(sl, tekst); await this.ctx.storage.put("mc:" + sl, tekst); } }
        if (MOTOR_STAT.gerekend > voor) gedaan++;
      }
    }
    return { nog, gedaan, totaal };
  }
  /* (v742) hetzelfde voor een ronde van de Klassenbeker of de Kerstbeker die om nuK begint. De paren staan al vast; de opstellingen
     komen uit de momentopname van elke club. Verandert die daarna nog, dan past de sleutel niet en rekent de ronde die wedstrijd zelf. */
  async motorVoorafBeker(soort, nuK, test, max){
    await this.laadLiga();
    const lg = this.lg; let dag = "", paren = [], zaad = null;
    if (soort === "beker"){
      const b = lg.beker; if (!b || b.klaar || !b.rondes.length) return { nog: 0, gedaan: 0, totaal: 0 };
      dag = C.dagVan(nuK - 3600000) + (test ? "-b" + ((lg.bekerTestNr || (lg.bekerDagen || []).length) + 1) : "");
      paren = b.rondes[b.rondes.length - 1].map((w, m) => ({ a: w.a, b: w.b, m, klaar: !!w.door })); zaad = m => C.hash(dag + ":beker:" + m);
    } else {
      const k = lg.kerst; if (!k || k.klaar || test) return { nog: 0, gedaan: 0, totaal: 0 };
      this.kerstQ(k);
      const stap = this.kerstStap(k, nuK); if (stap < 0 || k.gespeeld[stap] || (stap >= 3 && !k.gespeeld[2])) return { nog: 0, gedaan: 0, totaal: 0 };
      dag = C.dagVan(nuK - 3600000) + "-k";
      if (stap < 3) k.groepen.forEach(g => (g.rondes[stap] || []).forEach(w => paren.push({ a: w[0], b: w[1] })));
      else if (k.ko.length) paren = k.ko[k.ko.length - 1].map(w => ({ a: w.a, b: w.b, klaar: !!w.door }));
      paren.forEach((w, m) => { w.m = m; }); zaad = m => C.hash(dag + ":kerst:" + m);
    }
    if ((lg.bekerDagen || []).indexOf(dag) >= 0) return { nog: 0, gedaan: 0, totaal: 0 };
    await this.motorGeheugenLaden();
    let gedaan = 0, nog = 0, totaal = 0;
    for (const w of paren){
      if (w.klaar || !w.a || !w.b) continue;
      totaal++;
      if (gedaan >= max){ nog++; continue; }
      const A = await this.snapVan(w.a), B = await this.snapVan(w.b);
      if (!A || !B) continue;
      [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = C.fitNu(s, nuK); }));
      const voor = MOTOR_STAT.gerekend; MOTOR_BEWAAR = [];
      try { speelMotor(A, B, zaad(w.m), R.thuisVoordeel(A.stadion || 1)); }
      catch (e){ console.error("clubbaas: vooraf rekenen van een bekerwedstrijd mislukt", e && e.stack || e); }
      finally { const nieuw = MOTOR_BEWAAR; MOTOR_BEWAAR = null; for (const [sl, tekst] of nieuw){ MOTOR_GEHEUGEN.set(sl, tekst); await this.ctx.storage.put("mc:" + sl, tekst); } }
      if (MOTOR_STAT.gerekend > voor) gedaan++;
    }
    return { nog, gedaan, totaal };
  }
  /* hetzelfde voor een stap van de Lentebeker: de paren staan vast in lg.lente, de opstellingen komen uit lenteClub */
  async lenteVooraf(st, max){
    const lg = this.lg, dag = lenteDag(lg, st), paren = lenteParen(lg.lente, st); let gedaan = 0, nog = 0;
    await this.motorGeheugenLaden();
    for (const w of paren){
      if (gedaan >= max){ nog++; continue; }
      const A = w.a && await lenteClub(this, w.a, st.t), B = w.b && await lenteClub(this, w.b, st.t); if (!A || !B) continue;
      const voor = MOTOR_STAT.gerekend; MOTOR_BEWAAR = [];
      try { speelMotor(A, B, lenteZaad(dag, w.m), lenteThuis(st, A)); }
      catch (e){ console.error("clubbaas: vooraf rekenen van een Lentebekerwedstrijd mislukt", e && e.stack || e); }
      finally { const nieuw = MOTOR_BEWAAR; MOTOR_BEWAAR = null; for (const [sl, tekst] of nieuw){ MOTOR_GEHEUGEN.set(sl, tekst); await this.ctx.storage.put("mc:" + sl, tekst); } }
      if (MOTOR_STAT.gerekend > voor) gedaan++;
    }
    return { nog, gedaan, totaal: paren.length };
  }
  async motorGeheugenLaden(){ const al = await this.ctx.storage.list({ prefix: "mc:" }); al.forEach((v, k) => { MOTOR_GEHEUGEN.set(k.slice(3), v); }); }
  async motorGeheugenLeeg(){ const al = await this.ctx.storage.list({ prefix: "mc:" }); if (al.size) await this.ctx.storage.delete([...al.keys()]); MOTOR_GEHEUGEN.clear(); }
  async spelen(nu, test){
    if (MOTOR_PROEF){ try { await this.motorGeheugenLaden(); return await this.spelenEcht(nu, test); } finally { try { await this.motorGeheugenLeeg(); } catch (e){} } }
    return this.spelenEcht(nu, test);
  }
  async spelenEcht(nu, test){
    if (this.lg.playoff && !this.lg.playoff.klaar){ await this.playoffSpelen(nu, test); return; }
    /* een nieuw seizoen begint niet voor C.seizoenVanaf (seizoen 2: na de voorjaarsvakantie) */
    if (!test && nu < C.seizoenVanaf(this.lg.seizoen)) return;
    const lg = this.lg, dag = C.dagVan(nu - 3600000) + (test ? "-t" + lg.seizoen + "." + (lg.ronde + 1) : "");
    if (lg.dagen.indexOf(dag) >= 0 || (lg.bekerDagen || []).indexOf(dag + "-po") >= 0) return;   /* op de dag van de play-offs begint het nieuwe seizoen nog niet */
    const res = {};
    for (const k of Object.keys(lg.divs)){
      const div = +k, d = lg.divs[div];
      if (!d.clubs.length) continue;
      await this.zorgRest(div);
      const deel = await this.deelnemers(div), overzicht = [], wieSpeelt = [], perId = {};
      deel.forEach(x => { perId[x.id] = x; });
      /* de wedstrijden van deze ronde gaan van de lijst; wie geen wedstrijd heeft, is vrij */
      const ronde = this.komend(d, nu - 3600000)[0] || [], nu2 = new Set(ronde);
      d.rest = d.rest.filter(w => !nu2.has(w));
      const paren = ronde.map(w => [perId[w[0]], perId[w[1]]]).filter(x => x[0] && x[1]), speelt = {};
      paren.forEach(x => { speelt[x[0].id] = speelt[x[1].id] = 1; });
      /* fitheid op het moment van de wedstrijd */
      deel.concat(deel.vrij ? [deel.vrij] : []).forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = c.bot ? 95 : C.fitNu(s, nu); }));
      /* vrij: een vriendschappelijke wedstrijd thuis tegen een computerclub; telt niet mee, niemand wordt moe */
      const vrij = deel.filter(c => !c.bot && !speelt[c.id]);
      for (let vi = 0; vi < vrij.length; vi++){
        {
          const A = vrij[vi], V = deel.vrij;
          if (!V) continue;
          const sim = speel(A, V, C.hash(dag + ":" + div + ":vrij:" + vi), R.thuisVoordeel(A.stadion || 1)), m = 100 + vi;
          await this.ctx.storage.put("wed:" + dag + ":" + div + ":" + m, { dag, div, ronde: lg.ronde + 1, vrij: true, gespeeld: nu, thuis: kopVan(A), uit: kopVan(V), ids: [A.id, V.id], sim });
          const voor = sim.score[0], tegen = sim.score[1], u = voor > tegen ? "w" : voor === tegen ? "g" : "v";
          res[A.id] = { div, m, ronde: lg.ronde + 1, thuis: true, vrij: true, tegen: V.naam, voor, tegenGoals: tegen, u,
            munten: R.wedstrijdMunten(u, voor, true, A.stadion || 1), t: nu, moe: {}, goals: sim.momenten.filter(x => x.s === "goal" && x.k === 0).map(x => x.m),
            tk: { k1: V.k1, k2: V.k2, logo: V.logo, vorm: V.vorm, letters: V.letters, emb: V.emb } };
        }
      }
      /* de stand voor deze ronde: wie staat waar (voor een stunt in het nieuws) */
      const plekVoor = {}, punt = c => ((c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0()).p;
      deel.slice().sort(this.standSort(d)).forEach((c, i) => { plekVoor[c.id] = i + 1; });
      const koploperVoor = deel.slice().sort(this.standSort(d))[0], verslagen = [], underdogNieuws = [];
      /* de speler van de week: een nieuwe week, dan eerst de winnaar van de vorige */
      const weekNu = weekVan(C.dagVan(nu)), svwSl = "svw:" + div;
      let svw = (await this.ctx.storage.get(svwSl)) || { week: weekNu, spelers: {} };
      if (svw.week !== weekNu){
        const top = Object.values(svw.spelers).sort((x, y) => y.p - x.p || y.g - x.g || y.a - x.a)[0];
        if (top && top.p > 0){
          await this.nieuws(div, "svw", "Speler van de week: " + top.naam + " (" + top.club + ") met " + top.g + (top.g === 1 ? " goal" : " goals") + " en " + top.a + (top.a === 1 ? " assist." : " assists."));
          try { await this.krant(div, [{ soort: "svw", ronde: lg.ronde, dag, kop: top.naam + " is de speler van de week", foto: { naam: top.naam, svw: true, bij: top.naam + ", de speler van de week." }, intro: top.naam + " van " + top.club + " was de afgelopen week de beste speler van de " + C.divNaam(div) + ".", tekst: [top.naam + " speelde " + top.n + (top.n === 1 ? " wedstrijd" : " wedstrijden") + ", scoorde " + top.g + " keer en gaf " + top.a + (top.a === 1 ? " assist." : " assists.") + (top.c ? " Als keeper speelde " + top.naam + " " + top.c + " keer zonder tegengoal." : ""), top.clubId ? "Voor " + top.club + " een mooie onderscheiding in de prijzenkast." : "Een computerclub, maar wel de beste van de week."] }]); } catch (e){}
          if (top.clubId) await this.meld(top.clubId, { s: "svw", naam: top.naam, week: svw.week, g: top.g, a: top.a });
        }
        {
          const elf = kiesElftal(svw.spelers); if (elf) elf.forEach(s => { const c = deel.filter(x => x.naam === s.club)[0]; if (c && c.emb) s.emb = c.emb; });
          if (elf) try { await this.krant(div, [Object.assign({ ronde: lg.ronde, dag }, schrijfElftal(div, elf, top && top.p > 0 ? top.naam : "", C.hash(dag + ":elftal:" + div)))]); } catch (e){}
        }
        /* de column van Toon Kraak en de foto van de week, over de week die net voorbij is */
        try {
          const rijen = deel.map(c => { const x = (c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0(); return { naam: c.naam, p: x.p, dv: x.dv, dt: x.dt, g: x.w + x.g + x.v, vorm: (d.vorm || {})[c.id] || "" }; });
          const wa = await this.weekArtikelen(div, svw.week, rijen, dag);
          if (wa.length) await this.krant(div, wa.map(a => Object.assign({ ronde: lg.ronde }, a)));
        } catch (e){ console.warn("clubbaas: weekartikelen mislukt", e && e.message); }
        svw = { week: weekNu, spelers: {} };
      }
      const svwTel = (sim, A, B) => {
        [A, B].forEach((c, k) => (sim.elf[k] || []).forEach((sp, i) => {
          const key = sp.naam + "|" + c.naam, r = svw.spelers[key] = svw.spelers[key] || { naam: sp.naam, club: c.naam, clubId: c.bot ? null : c.id, p: 0, g: 0, a: 0, n: 0, c: 0 };
          r.n++; r.pos = sp.pos; r.k1 = c.k1; r.k2 = c.k2; r.logo = c.logo; r.vorm = c.vorm; r.letters = c.letters;
          if (sim.score[k] > sim.score[1 - k]) r.p += 1;
          if (sim.score[1 - k] === 0 && (sp.pos === "KEE" || sp.pos === "VER")) r.cs = (r.cs || 0) + 1;
          if (sp.pos === "KEE" && sim.score[1 - k] === 0){ r.p += 3; r.c++; }
        }));
        sim.momenten.filter(x => x.s === "goal").forEach(x => {
          const c = [A, B][x.k], g = svw.spelers[x.naam + "|" + c.naam]; if (g){ g.g++; g.p += 3; }
          if (x.asNaam){ const a = svw.spelers[x.asNaam + "|" + c.naam]; if (a){ a.a++; a.p += 2; } }
        });
      };
      const vsp = (await this.ctx.storage.get("vsp:" + div)) || {}, voorspelUit = {};
      /* de laatste speelronde van de divisie: de stand van ervoor, voor de slotdag op het digibord */
      const slotVoor = paren.length && !d.rest.length ? deel.map(c => ({ c, st: Object.assign(this.stand0(), c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) })) : null;
      for (let mi = 0; mi < paren.length; mi++){
        const [A, B] = paren[mi];
        const vk = div + ":" + A.id + ":" + B.id, vast = null;
        /* de vorm (de laatste uitslagen in de competitie) telt een klein beetje mee */
        const vormNu = [(d.vorm || {})[A.id] || "", (d.vorm || {})[B.id] || ""];
        /* motorProef: alleen via de lokale testroute; dan speelt de voetbalmotor de competitiewedstrijd */
        const sim = zoekUitslag(p => speel(A, B, C.hash(dag + ":" + div + ":" + mi + (p ? ":" + p : "")), R.thuisVoordeel(A.stadion || 1), { vorm: vormNu }), x => x.score, vast ? leesVast(vast).score : null);
        if (lg.vast) delete lg.vast;
        verslagen.push({ A, B, sim, mi });
        svwTel(sim, A, B);
        voorspelUit[A.id + "|" + B.id] = sim.score[0] > sim.score[1] ? "1" : sim.score[0] < sim.score[1] ? "2" : "X";
        const derby = (A.rivaal && A.rivaal === B.id) || (B.rivaal && B.rivaal === A.id);
        if (derby){
          const s0 = sim.score[0], s1 = sim.score[1];
          await this.nieuws(div, "derby", s0 === s1 ? "Derby! " + A.naam + " en " + B.naam + " spelen " + s0 + "-" + s1 + " gelijk." : "Derby! " + (s0 > s1 ? A : B).naam + " wint met " + Math.max(s0, s1) + "-" + Math.min(s0, s1) + " van aartsrivaal " + (s0 > s1 ? B : A).naam + ".");
        }
        {
          const s0 = sim.score[0], s1 = sim.score[1], winst = s0 > s1 ? A : s1 > s0 ? B : null, verlies = winst === A ? B : winst === B ? A : null;
          const per = await this.scoorders(div, sim, A, B);
          if (winst && Math.abs(s0 - s1) >= 3) await this.nieuws(div, "uitslag", winst.naam + " wint met " + Math.max(s0, s1) + "-" + Math.min(s0, s1) + " van " + verlies.naam + ".");
          else if (winst && (!C.updateAan("2.2") || lg.ronde + 1 >= STUNT_VANAF) && plekVoor[winst.id] - plekVoor[verlies.id] >= 3 && plekVoor[verlies.id] <= 2) await this.nieuws(div, "stunt", "Stunt! " + winst.naam + " (nummer " + plekVoor[winst.id] + ") verslaat " + (plekVoor[verlies.id] === 1 ? "koploper " : "nummer twee ") + verlies.naam + " met " + Math.max(s0, s1) + "-" + Math.min(s0, s1) + ".");
          for (const k of Object.keys(per)) if (per[k] >= 3) await this.nieuws(div, "hattrick", "Hattrick! " + k.split("|")[0] + " scoort " + per[k] + " keer voor " + k.split("|")[1] + ".");
          for (const x of sim.momenten) if (x.s === "rood") await this.nieuws(div, "rood", "Rood voor " + x.naam + " (" + [A.naam, B.naam][x.k] + ")" + ([A, B][x.k].bot ? "." : ": hij mist de volgende competitiewedstrijd."));
        }
        const kop = c => ({ stoelen: c.stoelen || undefined, naam: c.naam, k1: c.k1, k2: c.k2, patroon: c.patroon, logo: c.logo, vorm: c.vorm, letters: c.letters, emb: c.emb, uitK1: c.uitK1, uitK2: c.uitK2, uitPat: c.uitPat, keeK1: c.keeK1, keeK2: c.keeK2, keePat: c.keePat, px: c.px, stadionNaam: c.stadionNaam || "", bot: !!c.bot, stadion: c.stadion || 1 });
        await this.ctx.storage.put("wed:" + dag + ":" + div + ":" + mi, { dag, div, ronde: lg.ronde + 1, gespeeld: nu, thuis: kop(A), uit: kop(B), ids: [A.id, B.id], sim });
        overzicht.push({ m: mi, t: A.naam, u: B.naam, tk: A.k1, uk: B.k1, s: sim.score }); wieSpeelt.push([A.id, B.id]);
        const mvdw = manVanDeWedstrijd(sim, A, B);
        [A, B].forEach((c, z) => {
          const voor = sim.score[z], tegen = sim.score[1 - z], u = voor > tegen ? "w" : voor === tegen ? "g" : "v";
          const st = c.bot ? ((d.botSt = d.botSt || {})[c.id] = (d.botSt || {})[c.id] || this.stand0()) : (d.st[c.id] = d.st[c.id] || this.stand0());
          st.p += u === "w" ? 3 : u === "g" ? 1 : 0; st[u]++; st.dv += voor; st.dt += tegen;
          (d.vorm = d.vorm || {})[c.id] = ((d.vorm[c.id] || "") + u).slice(-6);
          if (c.bot) return;
          const moe = {}, kost = sim.moeKost ? sim.moeKost[z] : R.moe[C.tactiek(c.tactiek).druk];
          Object.keys(sim.gespeeld[z]).forEach(id => { moe[id] = Math.round(kost * sim.gespeeld[z][id]); });
          const goals = sim.momenten.filter(x => x.s === "goal" && x.k === z).map(x => x.m);
          const t2 = z ? A : B;
          const isDerby = (A.rivaal && A.rivaal === B.id) || (B.rivaal && B.rivaal === A.id);
          /* underdog: tegen een duidelijk sterkere ploeg gewonnen of gelijkgespeeld */
          const vk = elfKw(t2) - elfKw(c), ud = vk >= R.underdogVanaf && u !== "v" ? Math.min(R.underdogMax, Math.round(vk * R.underdogPer * (u === "w" ? 1 : 0.5) / 5) * 5) : 0;
          if (ud && u === "w" && vk >= 6) underdogNieuws.push(c.naam + " (gemiddeld " + Math.round(elfKw(c)) + ") verslaat het veel sterkere " + t2.naam + " (gemiddeld " + Math.round(elfKw(t2)) + ").");
          res[c.id] = { div, m: mi, ronde: lg.ronde + 1, thuis: z === 0, tegen: t2.naam, voor, tegenGoals: tegen, u, underdog: ud || undefined,
            munten: R.wedstrijdMunten(u, voor, z === 0, c.stadion || 1) + ud + (isDerby ? (u === "w" ? R.derbyBonus : u === "g" ? R.derbyGelijk : 0) : 0), t: nu, moe, goals, kaarten: sim.kaarten[z], tk: { k1: t2.k1, k2: t2.k2, logo: t2.logo, vorm: t2.vorm, letters: t2.letters, emb: t2.emb },
            derby: !!isDerby, derbyId: isDerby ? t2.id : undefined, scorers: sim.momenten.filter(m2 => m2.s === "goal" && m2.k === z).map(m2 => m2.naam), mvdw: mvdw || undefined, sp: spelerCijfers(sim, A, B)[z] };
        });
      }
      if (slotVoor) await this.probeer("slotdag", async () => {
        const sc = await this.ctx.storage.get("sc:" + div), kr = this.krimpVan(div), nrs = Object.keys(lg.divs).filter(x => lg.divs[x].clubs.length).map(Number);
        const top = sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst).filter(x => x.g > 0).sort((a, b) => b.g - a.g || b.a - a.a) : [], sl = slotVan({ sz: lg.seizoen, ronde: lg.ronde + 1, div, dag, t: nu, voor: slotVoor, weds: verslagen, promotie: div > 1 ? R.promotie : 0, omlaag: kr ? kr.omlaag : div < Math.max(...nrs) ? R.promotie : 0 });
        if (sl.kamp){ const t = top.filter(x => x.club === sl.clubs[sl.kamp.i].naam)[0]; if (t) sl.kamp.top = { naam: t.naam, g: t.g }; }
        await this.ctx.storage.put("slot:" + div, sl); this.slotMem = null;
      });
      for (const z of underdogNieuws) await this.nieuws(div, "stunt", "Stunt! " + z);
      await this.ctx.storage.put("uit:" + dag + ":" + div, { dag, div, ronde: lg.ronde + 1, wedstrijden: overzicht });
      await this.ctx.storage.put("wie:" + dag + ":" + div, wieSpeelt);   /* (snel 8) */
      await this.ctx.storage.put(svwSl, svw);
      /* voorspellingen afrekenen */
      if (vsp.ronde === lg.ronde + 1 && vsp.k){
        for (const id of Object.keys(vsp.k)){
          const keuzes = vsp.k[id], van = Object.keys(keuzes).filter(k => voorspelUit[k]).length;
          if (!van) continue;
          const goed = Object.keys(keuzes).filter(k => voorspelUit[k] && voorspelUit[k] === keuzes[k]).length;
          const munten = goed * R.voorspelGoed + (goed === van && van >= 3 ? R.voorspelAlles : 0);
          await this.meld(id, { s: "voorspeld", goed, van, munten, ronde: lg.ronde + 1 });
        }
        await this.ctx.storage.delete("vsp:" + div);
      }
      /* een nieuwe koploper */
      const koploperNa = deel.slice().sort(this.standSort(d))[0];
      if (koploperNa && koploperVoor && koploperNa.id !== koploperVoor.id) await this.nieuws(div, "koploper", koploperNa.naam + " is de nieuwe koploper van de " + C.divNaam(div) + ".");
      /* de krant: het verslag van de topper (de wedstrijd tussen de hoogst geplaatste echte clubs) en het rondeoverzicht */
      try {
        const isD = v => (v.A.rivaal && v.A.rivaal === v.B.id) || (v.B.rivaal && v.B.rivaal === v.A.id) ? 1 : 0;
        const naSort = deel.slice().sort(this.standSort(d)), plekNa = {}; naSort.forEach((c, i) => { plekNa[c.id] = i + 1; });
        const info = { plek: plekVoor, plekNa, vorm: d.vorm || {}, ronde: lg.ronde + 1 };
        const echt = verslagen.filter(v => !v.A.bot || !v.B.bot), kandidaat = (echt.length ? echt : verslagen).slice().sort((x, y) => isD(y) - isD(x) || (plekVoor[x.A.id] + plekVoor[x.B.id]) - (plekVoor[y.A.id] + plekVoor[y.B.id]));
        const art = [];
        if (kandidaat[0]){ const v = kandidaat[0], a = schrijfVerslag(v.A, v.B, v.sim, info, C.hash(dag + ":krant:" + div)); if (isD(v)){ a.kop = "Derby: " + a.kop; a.derby = true; } art.push(Object.assign(a, { wed: { dag, div, m: v.mi }, ids: [v.A.id, v.B.id] })); }
        /* een tweede verslag als er ergens anders veel gebeurde */
        const druk = verslagen.filter(v => v !== kandidaat[0] && (!v.A.bot || !v.B.bot)).sort((x, y) => (y.sim.score[0] + y.sim.score[1]) - (x.sim.score[0] + x.sim.score[1]))[0];
        if (druk && druk.sim.score[0] + druk.sim.score[1] >= 5) art.push(Object.assign(schrijfVerslag(druk.A, druk.B, druk.sim, info, C.hash(dag + ":krant2:" + div)), { wed: { dag, div, m: druk.mi }, ids: [druk.A.id, druk.B.id] }));
        /* een stunt krijgt een eigen groot verslag, vooraan in de krant: een laagvlieger wint van de nummer een of twee,
           of een op papier veel zwakkere ploeg wint (hetzelfde als bij Stunt! in het korte nieuws) */
        {
          const stuntVan = v => {
            const s0 = v.sim.score[0], s1 = v.sim.score[1]; if (s0 === s1 || (v.A.bot && v.B.bot)) return null;
            const W = s0 > s1 ? v.A : v.B, L = s0 > s1 ? v.B : v.A, vk = elfKw(L) - elfKw(W);
            /* (2.2) in de eerste rondes zegt de ranglijst nog niets */
            if ((!C.updateAan("2.2") || lg.ronde + 1 >= STUNT_VANAF) && plekVoor[W.id] - plekVoor[L.id] >= 3 && plekVoor[L.id] <= 2) return { W, L, sterk: 100 + plekVoor[W.id] - plekVoor[L.id], zin: "Vooraf stond " + W.naam + " op plek " + plekVoor[W.id] + " en " + L.naam + " op plek " + plekVoor[L.id] + ". Toch gaan de punten naar " + W.naam + "." };
            if (!W.bot && vk >= 6) return { W, L, sterk: vk, zin: "Op papier was " + L.naam + " (gemiddeld " + Math.round(elfKw(L)) + ") veel sterker dan " + W.naam + " (gemiddeld " + Math.round(elfKw(W)) + "). Toch gaan de punten naar " + W.naam + "." };
            return null;
          };
          const st = verslagen.map(v => ({ v, x: stuntVan(v) })).filter(y => y.x).sort((y1, y2) => y2.x.sterk - y1.x.sterk)[0];
          if (st){
            /* de grootste stunt van het seizoen, voor het gala */
            if (!d.stunt || d.stunt.seizoen !== lg.seizoen || st.x.sterk > d.stunt.sterk){
              const s0 = st.v.sim.score[0], s1 = st.v.sim.score[1];
              d.stunt = { seizoen: lg.seizoen, sterk: st.x.sterk, w: st.x.W.naam, wid: st.x.W.bot ? "" : st.x.W.id, l: st.x.L.naam, s: [Math.max(s0, s1), Math.min(s0, s1)], ronde: lg.ronde + 1 };
            }
            let a = art.find(y => y.wed && y.wed.m === st.v.mi);
            if (a) art.splice(art.indexOf(a), 1);
            else a = Object.assign(schrijfVerslag(st.v.A, st.v.B, st.v.sim, info, C.hash(dag + ":krantstunt:" + div)), { wed: { dag, div, m: st.v.mi }, ids: [st.v.A.id, st.v.B.id] });
            if (!/^(Derby: )?Stunt/.test(a.kop)) a.kop = (a.kop.indexOf(":") >= 0 ? "Stunt! " : "Stunt: ") + a.kop;
            a.stunt = true; a.tekst = [st.x.zin].concat(a.tekst || []);
            art.unshift(a);
          }
        }
        const stand = deel.slice().sort(this.standSort(d)).map(c => ({ naam: c.naam, p: punt(c) }));
        if (stand[0] && koploperVoor && koploperNa && koploperNa.id !== koploperVoor.id) stand[0].nieuw = true;
        const sc = await this.ctx.storage.get("sc:" + div), top = sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst).sort((x, y) => y.g - x.g)[0] : null;
        art.push(schrijfOverzicht(div, lg.ronde + 1, overzicht, stand, top, C.hash(dag + ":overzicht:" + div)));
        /* het voorspelspel: wat de klas had ingevuld en hoe dat uitpakte */
        if (vsp.ronde === lg.ronde + 1 && vsp.k){
          const weds = verslagen.map(v => ({ A: v.A, B: v.B, s: v.sim.score, uit: voorspelUit[v.A.id + "|" + v.B.id] }));
          const va = schrijfVoorspel(lg.ronde + 1, weds, vsp.k, id => perId[id] && !perId[id].bot ? perId[id].naam : "", C.hash(dag + ":vsp:" + div));
          if (va) art.push(va);
        }
        /* cijfers van de ronde (in de kolom naast de krant) */
        const stc = c => (c.bot ? (d.botSt || {})[c.id] : d.st[c.id]) || this.stand0();
        art.push(cijfersVan(verslagen, naSort.map(c => { const x = stc(c); return { id: c.id, naam: c.naam, dv: x.dv, dt: x.dt, g: x.w + x.g + x.v }; }), plekVoor, plekNa, lg.ronde + 1));
        /* de cartoon en de grafiek van de week */
        try {
          const ct = schrijfCartoon(verslagen, lg.ronde + 1, C.hash(dag + ":cartoon:" + div)); if (ct) art.push(ct);
          const gf = schrijfGrafiek(verslagen, naSort.map(c => { const x = stc(c); return { id: c.id, naam: c.naam, k1: c.k1, dv: x.dv, dt: x.dt, g: x.w + x.g + x.v }; }), plekVoor, plekNa, lg.ronde + 1, C.hash(dag + ":grafiek:" + div)); if (gf) art.push(weet(gf, { verslagen, ronde: lg.ronde + 1 }));
        } catch (e){ console.warn("clubbaas: cartoon of grafiek mislukt", e && e.message); }
        /* rubrieken die alleen verschijnen als er iets te melden is: ziekenboeg, talent, vorm, titelstrijd en records */
        try {
          const dagN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
          const volgT = C.volgendeWedstrijd(nu + 3600000), wanneerV = dagN[new Date(volgT + C.verschil(volgT)).getUTCDay()];
          /* ziekenboeg: wie rood kreeg mist de volgende wedstrijd, en wie volgens de selectie dan nog geblesseerd is */
          const zb = [];
          verslagen.forEach(v => v.sim.momenten.forEach(x => { const c = [v.A, v.B][x.k]; if (x.s === "rood" && c && !c.bot) zb.push({ club: c.naam, naam: x.naam, reden: "rood" }); }));
          deel.forEach(c => { if (!c.bot) (c.selectie || []).forEach(s => { if ((s.bl || 0) > volgT && !zb.some(y => y.naam === s.naam && y.club === c.naam)) zb.push({ club: c.naam, naam: s.naam, reden: "blessure", tot: s.bl, kw: s.kw }); }); });
          const az = schrijfZiekenboeg(zb, wanneerV, C.hash(dag + ":zb:" + div)); if (az) art.push(az);
          /* talent van de week: een speler uit de eigen jeugdopleiding met een goal of een assist */
          const tal = [];
          verslagen.forEach(v => [v.A, v.B].forEach((c, k) => { if (c.bot) return; (c.elf || []).forEach(s => {
            if (!s.jg) return;
            const g = v.sim.momenten.filter(x => x.s === "goal" && x.k === k && x.naam === s.naam).length, a = v.sim.momenten.filter(x => x.s === "goal" && x.k === k && x.asNaam === s.naam).length;
            if (g + a) tal.push({ naam: s.naam, club: c.naam, tegen: [v.B, v.A][k].naam, k1: c.k1, k2: c.k2, kw: s.kw, g, a, winst: v.sim.score[k] > v.sim.score[1 - k], punt: g * 3 + a * 2 });
          }); }));
          tal.sort((x, y) => y.punt - x.punt || y.kw - x.kw);
          /* niet steeds dezelfde: wie de laatste drie keer het talent was, slaat een beurt over */
          { const eerder = (await this.ctx.storage.get("ktal:" + div)) || [], kan = tal.filter(x => x.punt >= 3 && eerder.indexOf(x.naam + "|" + x.club) < 0);
            if (kan[0]){ const at = schrijfTalent(kan.concat(tal.filter(x => kan.indexOf(x) < 0)), C.hash(dag + ":talent:" + div)); if (at){ art.push(at); await this.ctx.storage.put("ktal:" + div, eerder.concat([kan[0].naam + "|" + kan[0].club]).slice(-3)); } } }
          /* vorm: om de drie rondes */
          if ((lg.ronde + 1) % 3 === 0){ const av = schrijfVorm(naSort.map(c => ({ naam: c.naam, vorm: (d.vorm || {})[c.id] || "" })), C.hash(dag + ":vorm:" + div)); if (av) art.push(av); }
          /* titelstrijd en onderkant: vanaf de helft van het seizoen om de drie rondes, in de laatste vijf elke ronde */
          const overR = this.plan(d.rest).length, gespR = Math.max(0, ...naSort.map(c => { const x = stc(c); return x.w + x.g + x.v; }));
          /* in februari (C.HYPE titel) elke week een titelverhaal, na de eerste speelronde van de week, en nog een voor de laatste ronde */
          const hypeT = lg.seizoen === 1 && C.hypeAan("titel", nu), krT = hypeT ? this.krimpVan(div) : null;
          if (hypeT ? overR >= 1 && (d.titelWeek !== weekNu || overR === 1) : overR >= 1 && overR <= gespR && (overR <= 5 || (lg.ronde + 1) % 3 === 1)){
            if (hypeT) d.titelWeek = weekNu;
            const echtS = naSort.filter(c => !c.bot), nW = krT ? krT.omlaag : 0, vl = nW ? echtS[echtS.length - nW - 1] : null;
            const ati = schrijfTitel(naSort.map(c => ({ naam: c.naam, bot: c.bot ? 1 : undefined, p: stc(c).p, rest: hypeT ? d.rest.filter(w => w[0] === c.id || w[1] === c.id).length : undefined })), overR, { div, som: hypeT, door: nW ? { namen: echtS.slice(-nW).map(c => c.naam), veilig: vl ? { naam: vl.naam, p: stc(vl).p } : null, max: krT.max, munten: krT.munten } : null, hoger: div > 1, lager: !this.krimp() && !!(lg.divs[div + 1] && lg.divs[div + 1].clubs.length), promotie: R.promotie }, C.hash(dag + ":titel:" + div));
            if (ati) art.push(ati);
          }
          /* records van het seizoen: alleen als er een sneuvelt */
          const arc = schrijfRecord(await this.recordRonde(div, verslagen, lg.ronde + 1, d.vorm), div, C.hash(dag + ":record:" + div)); if (arc) art.push(arc);
        } catch (e){ console.warn("clubbaas: extra rubrieken mislukt", e && e.message); }
        /* transfernieuws: de veilingen sinds de vorige ronde */
        const trf = await this.ctx.storage.get("trf:" + div);
        if (trf && trf.lijst && trf.lijst.length){ art.push(schrijfTransfer(trf.lijst, trf.basis || 0, C.hash(dag + ":trf:" + div))); trf.lijst = []; trf.basis = trf.record || 0; await this.ctx.storage.put("trf:" + div, trf); }
        /* vooruitblik op de topper van de volgende ronde: stand, vorm en topscorers, geen winkans */
        const volgend = (this.komend(d)[0] || []).map(w => [perId[w[0]], perId[w[1]]]).filter(x => x[0] && x[1]);
        if (volgend.length){
          const isDv = x => (x[0].rivaal && x[0].rivaal === x[1].id) || (x[1].rivaal && x[1].rivaal === x[0].id) ? 1 : 0;
          const echtV = volgend.filter(x => !x[0].bot || !x[1].bot), vt = (echtV.length ? echtV : volgend).slice().sort((x, y) => isDv(y) - isDv(x) || (plekNa[x[0].id] + plekNa[x[1].id]) - (plekNa[y[0].id] + plekNa[y[1].id]))[0];
          const om = C.volgendeWedstrijd(nu + 3600000), dg = new Date(C.dagVan(om) + "T12:00:00Z"), punten = {}, scorers = {};
          naSort.forEach(c => { punten[c.id] = stc(c).p; });
          (sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst) : []).forEach(x => { if (x.g && (!scorers[x.club] || x.g > scorers[x.club].g)) scorers[x.club] = x; });
          const wanneer = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"][dg.getUTCDay()] + " " + dg.getUTCDate() + " " + ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"][dg.getUTCMonth()] + " om 12.00";
          art.push(schrijfVoorbeschouwing(vt[0], vt[1], { plek: plekNa, vorm: d.vorm || {}, punten, scorers, derby: !!isDv(vt), wanneer, om }, C.hash(dag + ":vooruit:" + div)));
        }
        /* de lezersvraag: de uitslag van de vorige en een nieuwe vraag */
        try {
          const rijen = naSort.map(c => { const x = stc(c); return { naam: c.naam, p: x.p, dv: x.dv, dt: x.dt, g: x.w + x.g + x.v }; });
          const top4 = sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst).sort((x, y) => y.g - x.g).slice(0, 4) : [];
          await this.pollRonde(div, rijen, top4, art, lg.ronde + 1);
        } catch (e){ console.warn("clubbaas: lezersvraag mislukt", e && e.message); }
        /* speelde de divisie deze dag niet (v682), dan geen verslag, overzicht of cijfers van een ronde zonder wedstrijden:
           alleen het transfernieuws, de vooruitblik en de lezersvraag */
        /* (2.2) betere koppen en eerste zinnen (clubbaas-koppen.js), voor de krant het artikel bewaart en de leesvraag maakt. Lukt het niet, dan blijft de oude kop */
        if (C.updateAan("2.2")) try {
          const oudeK = (await this.ctx.storage.get("krant:" + div)) || [], g3 = naSort.reduce((n, c) => n + (stc(c).dv || 0), 0), nw = beterKoppen(art, { C, ronde: lg.ronde + 1, recent: oudeK, namen: naSort.map(c => c.naam), gem: g3 / Math.max(1, ...naSort.map(c => { const x = stc(c); return x.w + x.g + x.v; })),
            stijg: naSort.map(c => ({ naam: c.naam, van: plekVoor[c.id] || 0, naar: plekNa[c.id] || 0 })).filter(c => c.van && c.naar), topper: (art.filter(a => a.soort === "voorbeschouwing")[0] || { clubs: [] }).clubs.map(c => c.naam) });
          art.splice(0, art.length, ...vormen(nw, { C, ronde: lg.ronde + 1, recent: oudeK }));
        } catch (e){ console.warn("clubbaas: betere koppen mislukt", e && e.message); }
        /* (v825) de nieuwe rubrieken: Dit viel op (in plaats van In vorm), Op rapport, Tactiekhoek en Club in beeld */
        if (C.updateAan("2.2") && verslagen.length) try {
          const x = { C, ronde: lg.ronde + 1, div, divNaam: C.divNaam(div), formTelt: C.motorNu(nu) >= 11, geweest: d.beeld || [], koppen: art.map(a => a.kop),
            recent: ((await this.ctx.storage.get("krant:" + div)) || []).filter(a => a.kv && a.ronde >= lg.ronde - 1).map(a => a.kv),
            weds: verslagen.map(v => rubWed(v.A, v.B, v.sim, { dag, div, m: v.mi })),
            stand: naSort.map(c => { const q = stc(c); return { id: c.id, naam: c.naam, bot: !!c.bot, p: q.p, dv: q.dv, dt: q.dt, w: q.w, g: q.w + q.g + q.v, vorm: (d.vorm || {})[c.id] || "", van: plekVoor[c.id] || 0, naar: plekNa[c.id] || 0 }; }),
            scorers: sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst) : [] };
          const nw = rubrieken(x), i = art.findIndex(a => a.soort === "vorm"); if (i >= 0 && nw.some(a => a.soort === "opvallend")) art.splice(i, 1);
          if (x.nuBeeld){ const e = x.stand.filter(c => !c.bot && c.g).map(c => c.id), al = (d.beeld || []).filter(id => e.indexOf(id) >= 0); d.beeld = (al.length >= e.length ? [] : al).concat([x.nuBeeld]); }
          art.push(...nw);
        } catch (e){ console.warn("clubbaas: nieuwe rubrieken mislukt", e && e.message); }
        const inKrant = paren.length ? art : art.filter(a => a.soort === "transfer" || a.soort === "voorbeschouwing" || /^poll/.test(a.soort || ""));
        if (inKrant.length) await this.krant(div, inKrant.map(a => Object.assign({ ronde: lg.ronde + 1, dag }, a)));
      } catch (e){ console.warn("clubbaas: krant schrijven mislukt", e && e.message); }
    }
    await this.ctx.storage.put("res:" + dag, res);
    (this.resMem = this.resMem || {})[dag] = res;
    lg.dagen.push(dag);
    if (lg.dagen.length > 40){ const oud = lg.dagen.shift(); await this.ctx.storage.delete("res:" + oud); delete this.resMem[oud]; }
    lg.ronde++;
    /* het seizoen is klaar als elke divisie al haar wedstrijden heeft gespeeld */
    if (!Object.keys(lg.divs).some(k => lg.divs[k].clubs.length && (lg.divs[k].rest || []).length)) await this.seizoenKlaar(nu);
    else if (!lg.midden && lg.ronde > R.transferTot && lg.ronde >= Math.floor(this.rondes() / 2)){
      lg.midden = lg.ronde;
      /* (v780) vervangen door een extra transferperiode: geen venster en geen bericht */
      if (C.middenWeg(nu)) lg.middenWeg = lg.ronde;
      else await this.nieuwsOveral("transfer", "De transfermarkt is weer open, voor " + (R.middenRondes || 1) + " speelrondes. Er staan nieuwe spelers op.");
    }
    await this.werkRondes(); this.vies = false;
    await this.bewaarLiga();
  }
  /* het gala na het seizoen: per divisie vijf prijzen (topscorer, assists, keeper, talent, stunt).
     De club van de winnaar krijgt per prijs R.galaMunten; in per[id].gala staat welke prijzen een club won. */
  async maakGala(nrs, per, nu){
    const lg = this.lg, gala = {}, dag = C.dagVan(nu || Date.now());
    for (const n of nrs){
      const d = lg.divs[n]; if (!d.clubs.length) continue;
      const snaps = [];
      for (const id of d.clubs){ const sn = await this.ctx.storage.get("snap:" + id); if (sn) snaps.push(sn); }
      const idVan = {}; snaps.forEach(sn => { idVan[sn.naam] = sn.id; });
      const sc = await this.ctx.storage.get("sc:" + n), rij = sc && sc.seizoen === lg.seizoen ? Object.values(sc.lijst) : [];
      const uit = [];
      const zet = (k, naam, club, extra) => uit.push(Object.assign({ k, naam, club, id: idVan[club] || "" }, extra));
      const top = rij.filter(x => x.g > 0).sort((a, b) => b.g - a.g || b.a - a.a)[0];
      if (top) zet("schoen", top.naam, top.club, { n: top.g });
      const as = rij.filter(x => x.a > 0).sort((a, b) => b.a - a.a || b.g - a.g)[0];
      if (as) zet("assist", as.naam, as.club, { n: as.a });
      const kp = snaps.map(sn => ({ sn, st: d.st[sn.id] })).filter(x => x.st && x.st.w + x.st.g + x.st.v > 0).sort((a, b) => a.st.dt - b.st.dt || b.st.p - a.st.p)[0];
      if (kp){ const k = (kp.sn.elf || []).find(x => x && x.rol === "K"); if (k) zet("handschoen", k.naam, kp.sn.naam, { n: kp.st.dt, w: kp.st.w + kp.st.g + kp.st.v }); }
      const jg = {}; snaps.forEach(sn => (sn.selectie || sn.elf || []).forEach(x => { if (x && x.jg) jg[x.naam + "|" + sn.naam] = 1; }));
      const tal = rij.filter(x => jg[x.naam + "|" + x.club] && x.g + x.a > 0).sort((a, b) => (b.g * 3 + b.a * 2) - (a.g * 3 + a.a * 2))[0];
      if (tal) zet("talent", tal.naam, tal.club, { n: tal.g, a: tal.a });
      if (d.stunt && d.stunt.seizoen === lg.seizoen) uit.push({ k: "stunt", naam: "", club: d.stunt.w, id: d.stunt.wid && d.clubs.indexOf(d.stunt.wid) >= 0 ? d.stunt.wid : "", tegen: d.stunt.l, s: d.stunt.s, ronde: d.stunt.ronde });
      if (!uit.length) continue;
      gala[n] = uit;
      uit.forEach(a => { if (a.id && per[a.id]) (per[a.id].gala = per[a.id].gala || []).push(a.k); });
      const zin = {
        schoen: a => "De Gouden Schoen is voor " + a.naam + " van " + a.club + ", met " + a.n + (a.n === 1 ? " goal." : " goals."),
        assist: a => "Assistkoning is " + a.naam + " van " + a.club + ": " + a.n + (a.n === 1 ? " assist." : " assists."),
        handschoen: a => "De Gouden Handschoen gaat naar keeper " + a.naam + " van " + a.club + ". Die club kreeg in " + a.w + " wedstrijden " + a.n + (a.n === 1 ? " goal" : " goals") + " tegen, het minste van de divisie.",
        talent: a => "Talent van het seizoen is " + a.naam + " uit de jeugd van " + a.club + ", met " + a.n + (a.n === 1 ? " goal" : " goals") + " en " + a.a + (a.a === 1 ? " assist." : " assists."),
        stunt: a => "De stunt van het seizoen: " + a.club + " won in speelronde " + a.ronde + " met " + a.s[0] + "-" + a.s[1] + " van " + a.tegen + "."
      };
      try {
        await this.krant(n, [{ soort: "gala", ronde: lg.ronde, dag, kop: "Gala van de " + C.divNaam(n) + ": dit zijn de winnaars", foto: top ? { naam: top.naam, svw: true, bij: top.naam + ", topscorer van het seizoen." } : undefined,
          intro: "Het seizoen is voorbij. Op het gala krijgen de beste spelers van de " + C.divNaam(n) + " een prijs.",
          tekst: uit.map(a => zin[a.k](a)).concat(["De club van elke winnaar krijgt " + R.galaMunten + " munten per prijs."]) }]);
      } catch (e){}
    }
    return gala;
  }
  /* de open antwoorden van een vak in het geheugen; een mislukte (lege) lading wordt niet onthouden */
  async zorgOpen(vak, url){
    if (this.open[vak] && (vak === "topo" || Object.keys(this.open[vak]).length)) return;
    this.open[vak] = vak === "topo" ? {} : await laadOpen(this.env, url.searchParams.get("o") || "", vak);
  }
  /* de competitiewedstrijden van een club in een seizoen dat klaar is, op volgorde (voor het filmpje en het clubboek) */
  async seizoenWeds(id, sz){
    const dagen = await this.seizoenDagen(sz), e = (this.lg.einden || []).find(x => x.seizoen === sz), div = e && e.per && e.per[id] && e.per[id].div, weds = [];
    for (const dag of dagen){
      const res = await this.resVan(dag), x = res && res[id];
      /* een vrije ronde telt niet mee, maar de club was er toen wel al */
      if (x && x.vrij){ weds.push({ vrij: true, ronde: x.ronde, ids: [id] }); continue; }
      if (x){ if (x.beker || typeof x.m !== "number") continue; const w = await this.ctx.storage.get("wed:" + dag + ":" + x.div + ":" + x.m); if (w) weds.push(w); }
      /* de uitslagen per dag gaan na veertig speeldagen weg, de wedstrijden zelf blijven */
      else if (!res && div){
        /* (snel 8) eerst via wie:, dan is het een wedstrijd lezen; een vrije ronde staat daar niet in, dan de lijst langs zoals eerst */
        const y = await this.ctx.storage.get("uit:" + dag + ":" + div), wie = y && y.wedstrijden && y.wedstrijden.length ? await this.wieVan(dag, div, y.wedstrijden) : [], q = wie.findIndex(p => p.indexOf(id) >= 0), w1 = q >= 0 ? await this.ctx.storage.get("wed:" + dag + ":" + div + ":" + y.wedstrijden[q].m) : null;
        if (w1) weds.push(w1);
        else for (const w of (await this.ctx.storage.list({ prefix: "wed:" + dag + ":" + div + ":" })).values()) if (w && w.ids && w.ids.indexOf(id) >= 0){ weds.push(w); break; }
      }
    }
    return weds;
  }
  /* de speeldagen van een seizoen dat klaar is. Van seizoenen van voor deze regel staan ze niet bij de eindstand: dan van achter naar
     voren door de bewaarde dagen, en waar de ronde niet zakt, begon een ander seizoen */
  async seizoenDagen(sz){
    const lg = this.lg, e = (lg.einden || []).find(x => x.seizoen === sz); if (e && e.dagen) return e.dagen;
    const uit = []; let nr = lg.seizoen, vorige = Infinity;
    for (let i = lg.dagen.length - 1; i >= 0; i--){
      const x = Object.values((await this.resVan(lg.dagen[i])) || {}).find(y => y && !y.beker && y.ronde); if (!x) continue;
      if (x.ronde >= vorige || (nr === lg.seizoen && !lg.ronde)) nr--;
      vorige = x.ronde; if (nr === sz) uit.unshift(lg.dagen[i]); else if (nr < sz) break;
    }
    return uit;
  }
  async seizoenKlaar(nu){
    const lg = this.lg, nrs = Object.keys(lg.divs).map(Number).sort((a, b) => a - b);
    const punten = (d, id) => { const s = d.st[id] || this.stand0(); return s.p * 1000 + (s.dv - s.dt) * 10 + s.dv; };
    /* de eindstand bewaren, met de computerclubs meegeteld voor de plek */
    {
      const per = {};
      nrs.forEach(n => {
        const d = lg.divs[n], alle = d.clubs.map(id => [id, d.st[id] || this.stand0()]).concat(Object.keys(d.botSt || {}).map(id => [id, d.botSt[id]]));
        alle.sort((a, b) => b[1].p - a[1].p || (b[1].dv - b[1].dt) - (a[1].dv - a[1].dt) || b[1].dv - a[1].dv);
        alle.forEach((x, i) => { if (d.clubs.indexOf(x[0]) >= 0) per[x[0]] = { div: n, plek: i + 1, van: alle.length, p: x[1].p, w: x[1].w, g: x[1].g, v: x[1].v, dv: x[1].dv, dt: x[1].dt }; });
      });
      await this.probeer("kampioen voorspeld", async () => {
        for (const n of nrs){
          const v = await this.ctx.storage.get("kvsp:" + n); if (!v) continue;
          const best = Object.keys(per).filter(id => per[id].div === n).sort((a, b) => per[a].plek - per[b].plek)[0], naam = async id => { const s = await this.ctx.storage.get("snap:" + id); return s ? s.naam : "een gestopte club"; };
          if (v.sz === lg.seizoen && best) for (const id of Object.keys(v.k)) if (per[id]){ const ok = v.k[id] === best; per[id].kv = { naam: await naam(v.k[id]), kamp: await naam(best), ok, m: ok ? R.kampVsp : 0 }; }
          await this.ctx.storage.delete("kvsp:" + n);
        }
      });
      let gala = {};
      try { gala = await this.maakGala(nrs, per, nu); } catch (e){ console.warn("clubbaas: gala mislukt", e && e.message); }
      /* dagen: de speeldagen van dit seizoen, voor het filmpje Jouw seizoen (lg.dagen loopt maar veertig dagen terug) */
      lg.einden = (lg.einden || []).concat([{ seizoen: lg.seizoen, t: nu, per, gala, dagen: lg.ronde ? lg.dagen.slice(-lg.ronde) : [] }]).slice(-4);
    }
    const top = nrs.length ? lg.divs[nrs[0]].clubs.slice().sort((a, b) => punten(lg.divs[nrs[0]], b) - punten(lg.divs[nrs[0]], a)) : [];
    lg.kampioen = { seizoen: lg.seizoen, id: top[0] || null, tweede: top[1] || null };
    /* promotie en degradatie: de beste twee echte clubs van onder gaan omhoog, de laatste twee van boven omlaag.
       De nummers 3 en 4 van onderen spelen play-offs tegen de nummers 3 en 4 van de divisie eronder:
       de betere van boven tegen de mindere van onder, thuis bij de club van boven. */
    const direct = [], weds = [], krimp = this.krimp();
    for (let i = 1; i < nrs.length; i++){
      const boven = lg.divs[nrs[i - 1]], onder = lg.divs[nrs[i]];
      const onderSort = onder.clubs.slice().sort((a, b) => punten(onder, b) - punten(onder, a)), bovenSort = boven.clubs.slice().sort((a, b) => punten(boven, a) - punten(boven, b));
      const op = onderSort.slice(0, R.promotie), neer = bovenSort.slice(0, Math.min(R.promotie, op.length));
      direct.push({ boven: nrs[i - 1], onder: nrs[i], op, neer });
      const poOnder = onderSort.slice(op.length, op.length + R.playoff), poBoven = bovenSort.slice(neer.length, neer.length + R.playoff);
      /* poBoven: eerst de nummer 3 van onderen, dan de nummer 4; poOnder: eerst de nummer 3, dan de nummer 4 */
      const n = Math.min(poOnder.length, poBoven.length);
      if (!krimp && neer.length === R.promotie && n === R.playoff) for (let j = 0; j < n; j++) weds.push({ boven: nrs[i - 1], onder: nrs[i], a: poBoven[n - 1 - j], b: poOnder[n - 1 - j], m: weds.length });
    }
    if (weds.length){
      /* de play-offs op de eerstvolgende speeldag; tot dan blijft de indeling zoals hij is */
      const plekVan = {};
      nrs.forEach(n => { const d = lg.divs[n], alle = d.clubs.slice().sort((a, b) => punten(d, b) - punten(d, a)); alle.forEach((id, i) => { plekVan[id] = { div: n, plek: i + 1, van: alle.length, p: (d.st[id] || this.stand0()).p }; }); });
      lg.playoff = { seizoen: lg.seizoen, t: C.volgendeWedstrijd((nu || Date.now()) + 60000), direct, weds, plek: plekVan, klaar: false };
      for (const w of weds){
        const sa = await this.ctx.storage.get("snap:" + w.a), sb = await this.ctx.storage.get("snap:" + w.b);
        const zin = (sa ? sa.naam : "Een club") + " speelt play-offs tegen " + (sb ? sb.naam : "een club") + ": wie wint, speelt volgend seizoen in de " + C.divNaam(w.boven) + ".";
        await this.nieuws(w.boven, "playoff", zin); await this.nieuws(w.onder, "playoff", zin);
      }
      this.vies = true;
      return;
    }
    await this.nieuwSeizoen(direct, []);
  }
  /* de nieuwe indeling (direct omhoog en omlaag, plus de winnaars van de play-offs) en een vers seizoen */
  /* (2.0) Vanaf seizoen 2 passen er hoogstens 14 clubs in een divisie, zodat er vier competities in een schooljaar gaan. Wat te veel is,
     schuift van boven naar beneden door, op volgorde van de eindstand; onderaan komt er een divisie bij. Wie net promoveerde, blijft staan.
     Wie doorschuift terwijl hij niet degradeerde, krijgt een verhuispremie en een berichtje: het is geen straf. */
  /* hoeveel clubs er per divisie omlaag gaan als het volgende seizoen kleinere divisies heeft; null als alles past. De stand laat dit het
     hele seizoen zien. Er zijn dan geen play-offs: wie die wint, zou anders alsnog kunnen doorschuiven. */
  krimp(){
    const lg = this.lg, max = C.maxDivisie(lg.seizoen + 1), nrs = Object.keys(lg.divs).map(Number).filter(n => lg.divs[n].clubs.length).sort((a, b) => a - b), n = nrs.map(k => lg.divs[k].clubs.length);
    if (!n.some(x => x > max)) return null;
    const uit = {}; let erbij = 0;
    n.forEach((x, i) => {
      const op = i ? Math.min(R.promotie, x) : 0, onder = i + 1 < n.length ? Math.min(R.promotie, n[i + 1]) : 0;
      erbij = Math.min(x - op, Math.max(onder, x - op + erbij + onder - max)); uit[nrs[i]] = erbij;
    });
    return uit;
  }
  krimpVan(div){ const k = this.krimp(); return k ? { omlaag: k[div] || 0, max: C.maxDivisie(this.lg.seizoen + 1), munten: R.verhuisPremie } : null; }
  async verdeel(direct, weds, stand){
    const lg = this.lg, max = C.maxDivisie(lg.seizoen), extra = {};
    const op = new Set([].concat(...direct.map(x => x.op), weds.filter(w => w.winnaar === w.b).map(w => w.b)));
    let boven = [];
    for (let n = 1; n < 60; n++){
      if (!lg.divs[n]){ if (!boven.length) break; lg.divs[n] = { clubs: [], st: {}, botSt: {}, p: R.perDivisie, start: 0, rest: null }; }
      const d = lg.divs[n], net = d.clubs.filter(id => op.has(id)), rest = d.clubs.filter(id => !op.has(id)).sort((a, b) => (stand[a] || [9e9])[0] - (stand[b] || [9e9])[0]);
      const rij = boven.concat(rest), weg = Math.max(0, rij.length + net.length - max);
      d.clubs = rij.slice(0, rij.length - weg).concat(net); boven = rij.slice(rij.length - weg);
      boven.forEach(id => { extra[id] = n + 1; });
    }
    const wie = Object.keys(extra), eind = (lg.einden || []).filter(e => e.seizoen === lg.seizoen - 1)[0];
    if (eind) wie.forEach(id => { if (eind.per[id]) eind.per[id].door = 1; });
    for (const id of wie) await this.meld(id, { s: "verdeeld", div: extra[id], munten: R.verhuisPremie });
    if (wie.length) await this.nieuwsOveral("divisie", "De divisies hebben nu hoogstens " + max + " clubs. Zo passen er vier competities in een schooljaar. " + wie.length + " clubs schuiven daarom een divisie door en krijgen " + R.verhuisPremie + " munten.");
    if (wie.length) try { await this.indelingKrant(stand, extra); } catch (e){ console.warn("clubbaas: krant indeling mislukt", e && e.message); }
  }
  /* zonder play-offs schrijft playoffKrant niets: dan komt het artikel over de nieuwe indeling hier vandaan */
  async indelingKrant(stand, extra){
    const lg = this.lg, dag = C.dagVan(Date.now()), oud = id => stand[id] ? Math.floor(stand[id][0] / 1000) : 0;
    const naam = async id => { const s = await this.ctx.storage.get("snap:" + id); return s ? s.naam : "een gestopte club"; };
    const rij = async (ids, r) => { const uit = []; for (const id of ids) uit.push({ n: await naam(id), r: r(id) }); return uit; };
    const som = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0] || "";
    const waar = {}; Object.keys(lg.divs).forEach(k => lg.divs[k].clubs.forEach(id => { waar[id] = +k; }));
    for (const div of Object.keys(lg.divs).map(Number)){
      if (!lg.divs[div].clubs.length) continue;
      const reden = id => waar[id] < oud(id) ? "promotie" : extra[id] ? "schuift door" : "degradatie";
      const komt = await rij(lg.divs[div].clubs.filter(id => oud(id) && oud(id) !== div), reden), gaat = await rij(Object.keys(stand).filter(id => oud(id) === div && waar[id] !== div), reden);
      if (!komt.length && !gaat.length) continue;
      const tekst = ["Een divisie heeft vanaf nu hoogstens " + C.maxDivisie(lg.seizoen) + " clubs. Zo passen er vier competities in een schooljaar."];
      if (gaat.length) tekst.push("Weg uit de " + C.divNaam(div) + ": " + som(gaat.map(x => x.n + " (" + x.r + ")")) + ".");
      if (komt.length) tekst.push("Nieuw in de " + C.divNaam(div) + ": " + som(komt.map(x => x.n + " (" + x.r + ")")) + ".");
      tekst.push("Doorschuiven is geen straf: die clubs krijgen " + R.verhuisPremie + " munten. Iedereen begint het nieuwe seizoen met nul punten.");
      await this.krant(div, [{ dag, soort: "beker", beker: "Competitie", rondeNaam: "nieuwe indeling", kop: "Zo ziet de " + C.divNaam(div) + " er volgend seizoen uit", intro: "Het seizoen is voorbij en de divisies zijn opnieuw ingedeeld.", tekst, komt, gaat, divNaam: C.divNaam(div) }]);
    }
  }
  async nieuwSeizoen(direct, weds){
    const lg = this.lg, nrs = Object.keys(lg.divs).map(Number).sort((a, b) => a - b), stand = {};
    /* de plek over alle divisies heen: eerst divisie 1 van boven naar beneden, dan divisie 2, enzovoort */
    nrs.forEach(n => lg.divs[n].clubs.map(id => [id, lg.divs[n].st[id] || this.stand0()]).sort((a, b) => b[1].p - a[1].p || (b[1].dv - b[1].dt) - (a[1].dv - a[1].dt) || b[1].dv - a[1].dv).forEach((x, i) => { stand[x[0]] = [n * 1000 + i]; }));
    for (const x of direct){
      const boven = lg.divs[x.boven], onder = lg.divs[x.onder];
      const op = x.op.slice(), neer = x.neer.slice();
      weds.filter(w => w.boven === x.boven && w.winnaar).forEach(w => { if (w.winnaar === w.b){ op.push(w.b); neer.push(w.a); } });
      const erNog = new Set(boven.clubs);   /* wie tussen de laatste ronde en de play-offs stopte, komt niet terug */
      boven.clubs = boven.clubs.filter(id => neer.indexOf(id) < 0).concat(op.filter(id => onder.clubs.indexOf(id) >= 0));
      onder.clubs = onder.clubs.filter(id => op.indexOf(id) < 0).concat(neer.filter(id => erNog.has(id) && boven.clubs.indexOf(id) < 0 && onder.clubs.indexOf(id) < 0));
    }
    lg.seizoen++; zetSeizoen(lg.seizoen); lg.ronde = 0; delete lg.midden;
    await this.verdeel(direct, weds, stand);
    /* wie waar vandaan komt, voor de indelingsshow */
    await this.probeer("indelingsshow", async () => {
      const eind = (lg.einden || []).filter(e => e.seizoen === lg.seizoen - 1)[0], divs = {};
      Object.keys(lg.divs).forEach(n => { if (lg.divs[n].clubs.length) divs[n] = lg.divs[n].clubs.map(id => { const x = stand[id] ? Math.floor(stand[id][0] / 1000) : 0, e = eind && eind.per[id]; return [id, x, indelingReden(x, +n, e && e.door), e ? e.plek : 0]; }); });
      await this.ctx.storage.put("indeling", { sz: lg.seizoen, t: Date.now(), divs });
    });
    /* een nieuw seizoen: elke divisie zo groot als haar echte clubs (minstens 8), een vers schema */
    Object.keys(lg.divs).map(Number).forEach(n => { const d = lg.divs[n]; d.st = {}; d.vorm = {}; d.clubs.forEach(id => { d.st[id] = this.stand0(); }); d.botSt = {}; d.p = Math.max(R.perDivisie, d.clubs.length); d.start = 0; d.rest = null; delete d.vanaf; delete d.ex; });
    /* huur voor de rest van het seizoen stopt nu: de spelers gaan terug naar hun club */
    for (const h of (lg.huur || [])) if (h.seizoen && h.seizoen < lg.seizoen && h.tot > Date.now()){ h.tot = 0; await this.meld(h.naar, { s: "huurEind", naam: h.speler.naam }); }
    this.maakSupercup(Date.now());
    this.vies = true;
  }
  /* de play-offs spelen: een wedstrijd, thuis bij de club van boven, bij gelijkspel strafschoppen.
     Daarna de krant, de nieuwe indeling en het nieuwe seizoen. */
  async playoffSpelen(nu, test){
    const lg = this.lg, po = lg.playoff;
    if (!po || po.klaar || (!test && nu < po.t - 60000)) return false;
    const dag = C.dagVan(nu - 3600000) + "-po" + (test ? lg.seizoen : ""), res = {}, verslagen = [];
    po.klaar = true; po.dag = dag;
    for (const w of po.weds){
      const A = await this.snapVan(w.a), B = await this.snapVan(w.b);
      if (!A || !B){ w.winnaar = A ? w.a : B ? w.b : null; w.walk = true; continue; }
      [A, B].forEach(c => (c.elf || []).concat(c.bank || []).forEach(s => { s.fitW = C.fitNu(s, nu); }));
      const sim = speel(A, B, C.hash(dag + ":po:" + w.m), R.thuisVoordeel(A.stadion || 1));
      if (sim.score[0] === sim.score[1]) sim.pens = strafschoppen(A, B, C.hash(dag + ":popens:" + w.m));
      const winst = sim.pens ? (sim.pens.stand[0] > sim.pens.stand[1] ? 0 : 1) : (sim.score[0] > sim.score[1] ? 0 : 1);
      w.s = sim.score; if (sim.pens) w.p = sim.pens.stand; w.winnaar = winst ? w.b : w.a;
      const rondeNaam = "om de " + C.divNaam(w.boven);
      await this.ctx.storage.put("wed:" + dag + ":0:" + w.m, { dag, div: 0, beker: true, playoff: true, rondeNaam: "Play-offs " + rondeNaam, ronde: 1, gespeeld: nu, thuis: kopVan(A), uit: kopVan(B), ids: [A.id, B.id], sim });
      this.bordBeker(dag, w.m, Object.assign({ id: w.a }, A), Object.assign({ id: w.b }, B), "Play-offs", rondeNaam, nu);
      [A, B].forEach((c, z) => {
        const t2 = z ? A : B, door = winst === z;
        res[c.id] = { beker: true, playoff: true, rondeNaam: "Play-offs " + rondeNaam, divNaar: door ? w.boven : w.onder, ronde: 1, m: w.m, div: 0, thuis: z === 0, tegen: t2.naam, voor: sim.score[z], tegenGoals: sim.score[1 - z],
          pens: sim.pens ? [sim.pens.stand[z], sim.pens.stand[1 - z]] : null, u: door ? "w" : "v", door, munten: door ? R.playoffWinst : R.playoffVerlies, t: nu, moe: {}, sp: spelerCijfers(sim, A, B)[z],
          tk: { k1: t2.k1, k2: t2.k2, logo: t2.logo, vorm: t2.vorm, letters: t2.letters, emb: t2.emb } };
      });
      verslagen.push({ w, A: Object.assign({ id: w.a }, A), B: Object.assign({ id: w.b }, B), sim });
    }
    lg.bekerDagen = lg.bekerDagen || [];
    await this.bresZet(dag, res);
    lg.bekerDagen.push(dag);
    if (lg.bekerDagen.length > 40){ const oud = lg.bekerDagen.shift(); await this.bresZet(oud, null); }
    /* de krant: per play-off een verslag in beide divisies, en per divisie wie er komt en wie er gaat */
    try { await this.playoffKrant(po, verslagen, dag); } catch (e){ console.warn("clubbaas: krant play-offs mislukt", e && e.message); }
    await this.nieuwSeizoen(po.direct, po.weds);
    await this.werkRondes();
    await this.bewaarLiga();
    return true;
  }
  async playoffKrant(po, verslagen, dag){
    const naamVan = {}, divVan = {};
    for (const x of po.direct) for (const id of x.op.concat(x.neer)){ const s = await this.ctx.storage.get("snap:" + id); naamVan[id] = s ? s.naam : "een gestopte club"; }
    for (const w of po.weds) for (const id of [w.a, w.b]) if (!naamVan[id]){ const s = await this.ctx.storage.get("snap:" + id); naamVan[id] = s ? s.naam : "een gestopte club"; }
    Object.keys(po.plek).forEach(id => { divVan[id] = po.plek[id].div; });
    const comp = {};
    Object.keys(po.plek).forEach(id => { const x = po.plek[id]; comp[id] = { plek: x.plek, n: x.van, p: x.p, g: 1, vorm: "", div: x.div }; });
    const lijstje = l => l.length > 1 ? l.slice(0, -1).join(", ") + " en " + l[l.length - 1] : l[0] || "";
    const per = {};
    const voeg = (div, a) => { (per[div] = per[div] || []).push(Object.assign({ dag }, a)); };
    for (const v of verslagen){
      const w = v.w, boven = C.divNaam(w.boven), onder = C.divNaam(w.onder);
      const na = (W, L, r, pens) => {
        const omhoog = W.id === w.b;
        return omhoog ? { zin: W.naam + " promoveert naar de " + boven + ", " + L.naam + " degradeert naar de " + onder + ".", kop: kies(r, [W.naam + " promoveert via de play-offs", W.naam + " grijpt de promotie" + (pens ? " na strafschoppen" : ""), L.naam + " degradeert na de play-offs"]) }
          : { zin: W.naam + " blijft in de " + boven + ", " + L.naam + " speelt ook volgend seizoen in de " + onder + ".", kop: kies(r, [W.naam + " blijft in de " + boven, W.naam + " handhaaft zich" + (pens ? " na strafschoppen" : ""), "Geen promotie voor " + L.naam]) };
      };
      const a = schrijfBekerVerslag(v.A, v.B, v.sim, { div: divVan, comp, beker: "Play-offs", rondeNaam: "om de " + boven, ko: false, na }, C.hash(dag + ":pov:" + w.m));
      a.wed = { dag, div: 0, m: w.m };
      voeg(w.boven, a); voeg(w.onder, a);
    }
    /* het overzicht per divisie: wie komt erbij en wie vertrekt, met de reden */
    const nrs = Object.keys(this.lg.divs).map(Number);
    for (const div of nrs){
      const komt = [], gaat = [];
      for (const x of po.direct){
        if (x.boven === div){ x.op.forEach(id => komt.push([naamVan[id], "promoveert uit de " + C.divNaam(x.onder)])); x.neer.forEach(id => gaat.push([naamVan[id], "degradeert naar de " + C.divNaam(x.onder)])); }
        if (x.onder === div){ x.neer.forEach(id => komt.push([naamVan[id], "degradeert uit de " + C.divNaam(x.boven)])); x.op.forEach(id => gaat.push([naamVan[id], "promoveert naar de " + C.divNaam(x.boven)])); }
      }
      for (const w of po.weds){
        if (!w.winnaar) continue;
        const omhoog = w.winnaar === w.b;
        if (!omhoog) continue;
        if (w.boven === div){ komt.push([naamVan[w.b], "won de play-offs"]); gaat.push([naamVan[w.a], "verloor de play-offs"]); }
        if (w.onder === div){ komt.push([naamVan[w.a], "verloor de play-offs"]); gaat.push([naamVan[w.b], "won de play-offs"]); }
      }
      if (!komt.length && !gaat.length) continue;
      const pw = po.weds.filter(w => w.boven === div || w.onder === div);
      const tekst = [];
      const metReden = l => l.map(x => x[0] + " (" + x[1] + ")");
      if (gaat.length) tekst.push("Weg uit de " + C.divNaam(div) + ": " + lijstje(metReden(gaat)) + ".");
      if (komt.length) tekst.push("Nieuw in de " + C.divNaam(div) + ": " + lijstje(metReden(komt)) + ".");
      if (pw.length) tekst.push("De play-offs: " + pw.map(w => naamVan[w.a] + " - " + naamVan[w.b] + " " + (w.s ? w.s[0] + "-" + w.s[1] + (w.p ? " (" + w.p[0] + "-" + w.p[1] + " ns)" : "") : "niet gespeeld")).join(", ") + ".");
      tekst.push("Het nieuwe seizoen begint op de volgende speeldag. Iedereen begint weer met nul punten.");
      voeg(div, { soort: "beker", beker: "Play-offs", rondeNaam: "nieuwe indeling", kop: "Promotie en degradatie: zo ziet de " + C.divNaam(div) + " er volgend seizoen uit", intro: "Het seizoen is voorbij. " + (komt.length === 1 ? "Er komt een club bij" : "Er komen " + komt.length + " clubs bij") + " en " + (gaat.length === 1 ? "er vertrekt er een." : "er vertrekken er " + gaat.length + "."), tekst, komt: komt.map(x => ({ n: x[0], r: x[1] })), gaat: gaat.map(x => ({ n: x[0], r: x[1] })), divNaam: C.divNaam(div) });
    }
    for (const div of Object.keys(per)) await this.krant(+div, per[div].reverse());
  }
  async playoffOverzicht(mijnId, div){
    const po = this.lg.playoff;
    if (!po || (po.klaar && Date.now() - po.t > 7 * 864e5)) return null;
    const kop = async id => { const s = id ? await this.snapLees(id) : null; return s ? { naam: s.naam, k1: s.k1, k2: s.k2, logo: s.logo, vorm: s.vorm, letters: s.letters, emb: s.emb, jij: id === mijnId, plek: (po.plek[id] || {}).plek || 0, div: (po.plek[id] || {}).div || 0 } : { naam: "gestopte club", weg: true }; };
    const weds = [];
    for (const w of po.weds) if (!div || w.boven === div || w.onder === div || w.a === mijnId || w.b === mijnId) weds.push({ m: w.m, boven: w.boven, onder: w.onder, a: await kop(w.a), b: await kop(w.b), s: w.s || null, p: w.p || null, winnaar: w.winnaar ? (w.winnaar === w.a ? "a" : "b") : null });
    if (!weds.length) return null;
    return { seizoen: po.seizoen, t: po.t, klaar: !!po.klaar, dag: po.dag || "", weds };
  }
  /* de Supercup: de kampioen van divisie 1 tegen de laatste winnaar van de Klassenbeker (of de nummer twee) */
  maakSupercup(nu){
    const lg = this.lg, kp = lg.kampioen;
    if (!kp || !kp.id) return;
    const bw = lg.beker && lg.beker.klaar ? lg.beker.winnaar : null, b = bw && bw !== kp.id ? bw : kp.tweede;
    if (!b) return;
    lg.supercup = { seizoen: lg.seizoen, a: kp.id, b, reden: b === bw ? "beker" : "tweede", t: C.volgendeVrijdag(Math.max(nu + 864e5, C.seizoenVanaf(lg.seizoen))), klaar: false };
  }
}

/* ============================================================================
   DE ROUTES. hulp: { id (het account of in een lokale test een testnaam), magDoor, lokaal }
   ============================================================================ */
/* Een bericht bij een transfervoorstel: eigen tekst, opgeschoond en ingekort. Geeft "" bij geen bericht en null als er
   een scheldwoord in staat (dan gaat het voorstel of het antwoord niet door en kiest de leerling andere woorden). */
function vsBericht(t){
  const s = String(t == null ? "" : t).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, C.VS_ZINMAX);
  if (!s) return "";
  return vies(s) ? null : s;
}
/* waarom een fout antwoord fout is: leermiddelen/stad-vragen/waarom-<vak>.json, gemaakt door maak-stadvragen.js uit de zinnen
   bij de vragen zelf en uit waarom/<vak>.json. De sleutel is de vraag samen met het goede antwoord, daarbinnen de tekst van
   het foute antwoord. Niet elke vraag heeft zulke zinnen. */
function waaromSleutel(t){ let h = 5381; t = String(t || ""); for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
/* clubs die in hetzelfde proces draaien, delen de vragenlijsten: ze worden alleen gelezen. Een mislukte lading telt niet. */
const GEDEELD = {};
async function samen(sl, laad, ok){ if (GEDEELD[sl]) return GEDEELD[sl]; const x = await laad(); if (ok(x)) GEDEELD[sl] = x; return x; }
async function laadWaarom(env, origin, vak){
  if (VRAAGVAKKEN.indexOf(vak) < 0 || vak === "reken") return {};
  const pad = "/leermiddelen/stad-vragen/waarom-" + vak + ".json", basis = origin || "https://meneergreidanus.nl";
  let x = null;
  try { if (env.ASSETS) x = await env.ASSETS.fetch(new Request(basis + pad)); } catch (e){ x = null; }
  if (!x || !x.ok){ try { x = await fetch(basis + pad); } catch (e){ x = null; } }
  if (!x || !x.ok) return {};
  try { const j = await x.json(); return j && typeof j === "object" ? j : {}; } catch (e){ return {}; }
}
/* de kerstcadeaus: in de week voor de kerstvakantie ligt er elke schooldag een cadeau voor elke club, voor iedereen
   hetzelfde. Uitpakken kan alleen op de dag zelf (/cadeau). De inhoud staat alleen hier: de pagina krijgt hem pas te
   horen na het uitpakken. soort: munten, fit (hele selectie fit), training (een speler naar keuze krijgt plus erbij)
   of groot (munten, en iedereen fit en hersteld). */
const KERSTCADEAUS = {
  "2026-12-14": { soort: "munten", munten: 100, titel: "Een zak munten", tekst: "100 munten voor je club." },
  "2026-12-15": { soort: "training", plus: 1, fit: true, titel: "Rust en een training", tekst: "Je hele selectie is weer helemaal fit, en je kiest zelf welke speler 1 punt beter wordt." },
  "2026-12-16": { soort: "munten", munten: 250, titel: "Een dikke envelop", tekst: "250 munten voor je club." },
  "2026-12-17": { soort: "training", plus: 2, titel: "Een extra training", tekst: "Kies zelf welke speler 2 punten beter wordt." },
  "2026-12-18": { soort: "groot", munten: 400, titel: "Het grote kerstcadeau", tekst: "400 munten, en je hele selectie is fit en hersteld van blessures." },
  /* het nieuwe jaar: de eerste schoolweek, zodat elke klas een les heeft om het uit te pakken. Een keer per club */
  "2027-01-04": { tot: "2027-01-08", nieuwjaar: 1, soort: "training", plus: 2, munten: 200, titel: "Een goed begin", tekst: "200 munten, en je kiest zelf welke speler 2 punten beter wordt.",
    hand: "gelukkig nieuwjaar", kop: "Er ligt een nieuwjaarscadeau voor je club", zin: "Wat erin zit, zie je als je het uitpakt. Het ligt klaar tot en met vrijdag 8 januari.", slot: "Veel succes in het nieuwe jaar!" }
};
/* de naam van een poule: A tot en met Z, daarna A2, B2 */
const LENTEHULP = { speel, strafschoppen, kopVan, spelerCijfers, pouleNaam, schrijfBeker, schrijfBekerVerslag, bekerKop, bekerRub };   /* voor server/clubbaas-lente.js */
function pouleNaam(g){ return "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[g % 26] + (g >= 26 ? Math.floor(g / 26) + 1 : ""); }
/* welk cadeau er nu ligt: dat van de echte dag, of lokaal van een testdag (/test/cadeau). Een cadeau met tot blijft tot en met die dag liggen */
function cadeauDag(tm, nu){ const d = tm.testCadeauDag || C.dagVan(nu); return Object.keys(KERSTCADEAUS).find(k => k <= d && d <= (KERSTCADEAUS[k].tot || k)) || d; }
export async function behandel(req, env, url, hulp){
  const p = url.pathname.replace(/^\/api\/clubbaas/, "") || "/";
  /* (2.0) het updateschema is openbaar, ook zonder inlog (clubbaas-updates.html) */
  if (p === "/updates" && req.method === "GET") return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/updates", { method: "POST", body: "{}" });
  if (p === "/test/updates" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    const u = await req.json().catch(() => ({}));
    return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/beheer-inst", { method: "POST", body: JSON.stringify({ update: u }) });
  }
  /* (2.4) de show van het Elftal van het jaar op het digibord: met de sleutel uit beheer, ook zonder inlog. Zonder sleutel alleen na de onthulling en ingelogd:
     de clubnamen zijn door leerlingen bedacht */
  if (p === "/elfshow" && req.method === "POST"){
    if (!await hulp.magDoor("cb-elfshow", 30, 60)) return json({ fout: "even wachten" }, 429);
    const w = await req.json().catch(() => ({})); return env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/elfshow", { method: "POST", body: JSON.stringify({ sleutel: String((w && w.sleutel) || "").slice(0, 20), binnen: !!hulp.id }) });
  }
  if (!hulp.id) return json({ fout: "log in om een club te hebben", uit: true }, 401);
  if (p === "/film" || p.startsWith("/film/")) return filmSpeel(req, env, url, hulp, p);
  const club = env.CLUBBAAS.get(env.CLUBBAAS.idFromName("c:" + hulp.id));
  const liga = env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga"));
  const post = (pad, body) => club.fetch("https://club" + pad, { method: "POST", body: JSON.stringify(body || {}) });
  let o = {};
  if (req.method === "POST"){ try { o = await req.json(); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); } }
  /* licht=1 (v679): zonder de artikelen van de krant; die haalt de pagina zelf op als je de krant opent (/krantnu) */
  if ((p === "/" || p === "") && req.method === "GET") return club.fetch("https://club/lees" + (url.searchParams.get("licht") ? "?licht=1" : ""));
  /* de directe lijn met de liga: alleen seintjes dat er iets veranderd is (zie ligaLijn) */
  if (p === "/live" && req.method === "GET"){
    if (req.headers.get("Upgrade") !== "websocket") return json({ fout: "hier hoort een WebSocket" }, 426);
    return liga.fetch(new Request("https://liga/liga/live?id=" + encodeURIComponent(hulp.id) + (url.searchParams.get("weg") === "1" ? "&weg=1" : ""), req));
  }
  if (p === "/start" && req.method === "POST" && (hulp.school === "nee" || hulp.school === "onbekend")){
    /* alleen wie nog geen club heeft, wordt geweigerd */
    const heeft = await (await club.fetch("https://club/lees")).json().catch(() => ({}));
    if (heeft && heeft.nieuw) return json(hulp.school === "nee"
      ? { fout: "Een nieuwe club starten kan alleen met een schoolaccount van Eduvier.", school: "nee" }
      : { fout: "Log uit en log opnieuw in met je schoolaccount van Eduvier. Daarna kun je een club starten.", school: "onbekend" }, 403);
  }
  if (p === "/start" && req.method === "POST") return post("/start", { naam: o.naam, k1: o.k1, k2: o.k2, logo: o.logo, vorm: o.vorm, id: hulp.id });
  if (p === "/upgrade" && req.method === "POST") return post("/upgrade", { wat: o.wat });
  if (p === "/academie" && req.method === "POST") return post("/academie", { id: o.id, terug: !!o.terug });
  if (p === "/vraag" && req.method === "GET"){
    if (!await hulp.magDoor("cb-vraag", 3000, 600)) return json({ fout: "even wachten" }, 429);
    return club.fetch("https://club/vraag?vak=" + encodeURIComponent(url.searchParams.get("vak") || "") + "&niv=" + encodeURIComponent(url.searchParams.get("niv") || "") + "&zwak=" + encodeURIComponent(String(url.searchParams.get("zwak") || "").slice(0, 40)) + "&deel=" + encodeURIComponent(String(url.searchParams.get("deel") || "").slice(0, 40)) + "&o=" + encodeURIComponent(url.origin));
  }
  if (p === "/eregalerij" && req.method === "GET") return club.fetch("https://club/eregalerij");
  if (p === "/boek" && req.method === "GET") return club.fetch("https://club/boek?jaar=" + encodeURIComponent(String(url.searchParams.get("jaar") || "").slice(0, 9)));
  if (p === "/jeugddag" && req.method === "POST") return post("/jeugddag", { ids: Array.isArray(o.ids) ? o.ids.slice(0, 4).map(x => String(x).slice(0, 12)) : [] });
  if (p === "/volgtalent" && req.method === "POST") return post("/volgtalent", { id: String(o.id || "").slice(0, 24) });
  if (p === "/seizoen" && req.method === "GET"){
    if (!await hulp.magDoor("cb-seizoen", 60, 60)) return json({ fout: "even wachten" }, 429);
    return club.fetch("https://club/seizoen?sz=" + (parseInt(url.searchParams.get("sz"), 10) || 0) + "&niv=" + (parseInt(url.searchParams.get("niv"), 10) || 2));
  }
  if (p === "/seizoen-antwoord" && req.method === "POST") return post("/seizoen-antwoord", { sz: +o.sz, i: +o.i, tekst: String(o.tekst == null ? "" : o.tekst).slice(0, 24) });
  if (p === "/weetniet" && req.method === "POST") return post("/weetniet", { token: o.token });
  if (p === "/gebruikt" && req.method === "POST"){
    if (!await hulp.magDoor("cb-gebruik", 600, 60)) return json({ ok: true });
    return post("/gebruikt", { f: Array.isArray(o.f) ? o.f.slice(0, 40).map(x => String(x).slice(0, 24)) : [] });
  }
  if (p === "/antwoord" && req.method === "POST") return post("/antwoord", { token: o.token, keuze: o.keuze, tekst: typeof o.tekst === "string" ? o.tekst.slice(0, 80) : undefined, job: o.job });
  if (p === "/opstelling" && req.method === "POST") return post("/opstelling", { formatie: o.formatie, basis: o.basis, tactiek: o.tactiek, tactiekUit: o.tactiekUit, specialisten: o.specialisten, focus: o.focus, geheim: o.geheim, nietWissel: o.nietWissel, eersteWissel: o.eersteWissel, wedplan: o.wedplan });
  if (p === "/clubnaam" && req.method === "POST") return post("/clubnaam", { naam: o.naam });
  if (p === "/opstsets" && req.method === "POST") return post("/opstsets", { actie: o.actie, naam: o.naam, nr: o.nr });
  if (p === "/push" && req.method === "POST"){
    if (!await hulp.magDoor("cb-push", 20, 600)) return json({ fout: "even wachten" }, 429);
    return post("/push", { sub: o.sub && typeof o.sub === "object" ? { endpoint: o.sub.endpoint, keys: o.sub.keys } : undefined, uit: typeof o.uit === "string" ? o.uit.slice(0, 600) : undefined, soort: o.soort && typeof o.soort === "object" ? { wed: o.soort.wed !== false, vragen: o.soort.vragen !== false } : undefined });
  }
  if (p === "/doel" && req.method === "POST") return post("/doel", { k: o.k });
  if (p === "/welkom" && req.method === "POST") return post("/welkom", {});
  if (p === "/weekdoel" && req.method === "POST") return post("/weekdoel", { vak: o.vak });
  if (p === "/goaltune" && req.method === "POST") return post("/goaltune", { id: o.id });
  if (p === "/startklaar" && req.method === "POST") return post("/startklaar");
  if (p === "/doek" && req.method === "POST"){
    if (!await hulp.magDoor("cb-doek", 60, 60)) return json({ fout: "even wachten" }, 429);
    return post("/doek", { doek: o.doek, sjaal: o.sjaal });
  }
  if (p === "/bus" && req.method === "POST"){
    if (!await hulp.magDoor("cb-bus", 60, 60)) return json({ fout: "even wachten" }, 429);
    return post("/bus", { type: o.type, patroon: o.patroon, tekst: o.tekst, emb: o.emb, dak: o.dak, k1: o.k1, k2: o.k2, kl: o.kl });
  }
  if (p === "/plaats" && req.method === "POST"){
    if (!await hulp.magDoor("cb-plaats", 30, 60)) return json({ fout: "even wachten" }, 429);
    return post("/plaats", { plaats: typeof o.plaats === "string" ? o.plaats.slice(0, 40) : undefined });
  }
  if (p === "/landkaart" && req.method === "GET"){
    if (!await hulp.magDoor("cb-landkaart", 60, 60)) return json({ fout: "even wachten" }, 429);
    return post("/landkaart", { bus: url.searchParams.has("bus") ? url.searchParams.get("bus").slice(0, 60) : undefined, d: +url.searchParams.get("d") || undefined, pl: (url.searchParams.get("pl") || "").slice(0, 40) || undefined });
  }
  if (p === "/ster" && req.method === "POST") return post("/ster", { st: o.st, kl: o.kl, nee: o.nee });
  if (p === "/ontwerpen" && (req.method === "POST" || req.method === "GET")){
    if (!await hulp.magDoor("cb-ontwerp", 120, 60)) return json({ fout: "even wachten" }, 429);
    return post("/ontwerpen", req.method === "GET" ? {} : { actie: typeof o.actie === "string" ? o.actie.slice(0, 8) : undefined, id: typeof o.id === "string" ? o.id.slice(0, 16) : "", plek: o.plek, ontwerp: o.ontwerp });
  }
  if (p === "/kleding" && req.method === "POST") return post("/kleding", { atelier: o.atelier ? 1 : undefined, embleem: o.embleem, ster: o.ster, gezien: typeof o.gezien === "number" ? o.gezien : undefined, tenues: o.tenues, logo: o.logo, vorm: o.vorm, letters: o.letters, emb: o.emb, stadionNaam: o.stadionNaam, sponsor: o.sponsor, rug: o.rug, stoelen: o.stoelen });
  if (p === "/markt" && req.method === "GET") return club.fetch("https://club/markt");
  if (p === "/voorstellen" && req.method === "GET") return club.fetch("https://club/vs-lijst?kijk=" + (parseInt(url.searchParams.get("div"), 10) || 0));
  if (p === "/voorstel" && req.method === "POST"){
    if (!await hulp.magDoor("cb-vs", 60, 60)) return json({ fout: "even wachten" }, 429);
    return post("/vs-nieuw", { naar: o.naar, speler: o.speler, soort: o.soort, dagen: o.dagen, bedrag: o.bedrag, zin: o.zin });
  }
  if (p === "/voorstel-antwoord" && req.method === "POST"){
    if (!await hulp.magDoor("cb-vs", 60, 60)) return json({ fout: "even wachten" }, 429);
    return post("/vs-antwoord", { vs: o.vs, keuze: o.keuze, bedrag: o.bedrag, zin: o.zin });
  }
  if (p === "/koop" && req.method === "POST") return post("/koop", { id: o.id, prijs: typeof o.prijs === "number" ? o.prijs : undefined });
  if (p === "/legende" && req.method === "POST") return post("/legende", { id: o.id });
  if (p === "/pupil-bied" && req.method === "POST") return post("/pupil-bied", { bedrag: o.bedrag });
  if (p === "/topper-bied" && req.method === "POST") return post("/topper-bied", { bedrag: o.bedrag });
  if (p === "/test/topper" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/toppertest", { method: "POST", body: JSON.stringify({ div: +o.div || 1, sluit: !!o.sluit, wis: !!o.wis, maak: !!o.maak }) });
  }
  if (p === "/test/eco" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/beheer-eco", { method: "POST", body: "{}" });
  }
  if (p === "/test/beheer-namen" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/beheer-namen", { method: "POST", body: "{}" });
  }
  if (p === "/test/pupil" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/pupiltest", { method: "POST", body: JSON.stringify({ sluit: !!o.sluit, wis: !!o.wis }) });
  }
  if (p === "/scout" && req.method === "POST") return post("/scout");
  if (p === "/scoutniveau" && req.method === "POST") return post("/scoutniveau");
  if (p === "/verkoop" && req.method === "POST") return post("/verkoop", { id: o.id });
  if (p === "/huur-terug" && req.method === "POST") return post("/huur-terug", { id: o.id });
  if (p === "/bod" && req.method === "POST") return post("/bod", { ja: !!o.ja, id: typeof o.id === "string" ? o.id : undefined, prijs: typeof o.prijs === "number" ? o.prijs : undefined });
  if (p === "/volg" && req.method === "POST") return post("/volg", { speler: o.speler, aan: !!o.aan });
  if (p === "/transferplan" && req.method === "POST"){
    if (!await hulp.magDoor("cb-plan", 120, 60)) return json({ fout: "even wachten" }, 429);
    return post("/transferplan", o.weg ? { weg: 1 } : { plek: o.plek, kw: o.kw });
  }
  if (p === "/gepresenteerd" && req.method === "POST") return post("/gepresenteerd", o.alles ? { alles: 1 } : { id: String(o.id || "").slice(0, 80) });
  if (p === "/gehuldigd" && req.method === "POST") return post("/gehuldigd", { id: String(o.id || "").slice(0, 40) });
  if (p === "/rivaal" && req.method === "POST") return post("/rivaal", { plek: o.plek, naam: o.naam });
  if (p === "/hier" && req.method === "POST"){
    if (!await hulp.magDoor("cb-hier", 400, 60)) return json({ ok: true });
    return post("/hier", { rest: o.rest === 1 });
  }
  if (p === "/leesvraag" && req.method === "POST") return post("/leesvraag", { art: String(o.art || "").slice(0, 20), keuze: +o.keuze });
  if (p === "/stem" && req.method === "POST") return post("/stem", { keuze: +o.keuze });
  if (p === "/gesprek" && req.method === "POST"){
    if (!await hulp.magDoor("cb-gesprek", 20, 60)) return json({ fout: "even wachten" }, 429);
    return post("/gesprek", { zelf: o.zelf, doel: o.doel, vorig: o.vorig, duur: o.duur });
  }
  if (p === "/kerstvoorspel" && req.method === "POST"){
    if (!await hulp.magDoor("cb-voorspel", 400, 60)) return json({ fout: "even wachten" }, 429);
    return post("/kerstvoorspel", { g: o.g, a: o.a, b: o.b });
  }
  if (p === "/lentevoorspel" && req.method === "POST"){
    if (!await hulp.magDoor("cb-voorspel", 400, 60)) return json({ fout: "even wachten" }, 429);
    return post("/lentevoorspel", { g: String(o.g || "").slice(0, 4), a: o.a, b: o.b });
  }
  /* (2.4) het Elftal van het jaar: het stembiljet of de uitslag, en een keuze { vraag, keuze: nummer of 0 } */
  if (p === "/elfjaar"){
    if (!await hulp.magDoor("cb-elfjaar", 900, 60)) return json({ fout: "even wachten" }, 429);
    if (req.method === "GET") return liga.fetch("https://liga/liga/elfjaar", { method: "POST", body: JSON.stringify({ id: hulp.id }) });
    if (req.method === "POST") return liga.fetch("https://liga/liga/elfstem", { method: "POST", body: JSON.stringify({ id: hulp.id, vraag: String(o.vraag || "").slice(0, 4), keuze: +o.keuze || 0 }) });
  }
  if (p === "/test/elfjaar" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/elftest", { method: "POST", body: JSON.stringify(o) });
  }
  if (p === "/kampvsp" && req.method === "POST"){
    if (!await hulp.magDoor("cb-voorspel", 400, 60)) return json({ fout: "even wachten" }, 429);
    return post("/kampvsp", { h: o.h });
  }
  if (p === "/hype" && req.method === "GET"){
    if (!await hulp.magDoor("cb-hype", 60, 60)) return json({ fout: "even wachten" }, 429);
    return liga.fetch("https://liga/liga/hype", { method: "POST", body: JSON.stringify({ id: hulp.id, wat: String(url.searchParams.get("wat") || "").slice(0, 12), div: parseInt(url.searchParams.get("div"), 10) || 0 }) });
  }
  if (p === "/voorspel" && req.method === "POST"){
    if (!await hulp.magDoor("cb-voorspel", 400, 60)) return json({ fout: "even wachten" }, 429);
    return post("/voorspel", { i: o.i, k: o.k });
  }
  if (p === "/pers" && req.method === "POST"){
    if (!await hulp.magDoor("cb-pers", 60, 60)) return json({ fout: "even wachten" }, 429);
    return post("/pers", { b: o.b, k: o.k, s: o.s });
  }
  if (p === "/bied" && req.method === "POST"){
    if (!await hulp.magDoor("cb-bied", 300, 60)) return json({ fout: "even wachten" }, 429);
    return post("/bied", { veiling: o.veiling, bedrag: o.bedrag });
  }
  if (p === "/oefen" && req.method === "POST"){
    if (!await hulp.magDoor("cb-oefen", 300, 60)) return json({ fout: "even wachten" }, 429);
    return post("/oefen", { plek: o.plek, naam: o.naam, bij: o.bij });
  }
  if (p === "/oefen" && req.method === "GET") return club.fetch("https://club/oefenwed?sl=" + encodeURIComponent(url.searchParams.get("sl") || ""));
  if ((p === "/oefen-ja" || p === "/oefen-nee") && req.method === "POST") return post(p, { code: o.code });
  if (p === "/kijk" && req.method === "GET"){
    if (!await hulp.magDoor("cb-kijk", 300, 60)) return json({ fout: "even wachten" }, 429);
    return liga.fetch("https://liga/liga/kijk", { method: "POST", body: JSON.stringify({ div: +url.searchParams.get("div") || 1 }) });
  }
  if (p === "/ronde" && req.method === "GET"){
    if (!await hulp.magDoor("cb-ronde", 120, 60)) return json({ fout: "even wachten" }, 429);
    return liga.fetch("https://liga/liga/ronde", { method: "POST", body: JSON.stringify({ div: +url.searchParams.get("div") || 1, r: +url.searchParams.get("r") || 0 }) });
  }
  if (p === "/agenda" && req.method === "GET"){
    if (!await hulp.magDoor("cb-agenda", 60, 60)) return json({ fout: "even wachten" }, 429);
    return liga.fetch("https://liga/liga/agenda", { method: "POST", body: JSON.stringify({ id: hulp.id, oud: url.searchParams.get("oud") === "1" }) });
  }
  if (p === "/krantnu" && req.method === "GET"){
    if (!await hulp.magDoor("cb-krantnu", 120, 60)) return json({ fout: "even wachten" }, 429);
    return liga.fetch("https://liga/liga/krantnu", { method: "POST", body: JSON.stringify({ div: +url.searchParams.get("div") || 1 }) });
  }
  if (p === "/krantarchief" && req.method === "GET"){
    if (!await hulp.magDoor("cb-archief", 120, 60)) return json({ fout: "even wachten" }, 429);
    return liga.fetch("https://liga/liga/krantarchief", { method: "POST", body: JSON.stringify({ div: +url.searchParams.get("div") || 1 }) });
  }
  if (p === "/vriend" && req.method === "GET") return liga.fetch("https://liga/liga/vriend", { method: "POST", body: "{}" });
  /* (v735) een nieuwe loting van het vriendentoernooi, vanaf het bord */
  if (p === "/vriend" && req.method === "POST"){
    if (!await hulp.magDoor("cb-vriend", 12, 60)) return json({ fout: "even wachten" }, 429);
    return liga.fetch("https://liga/liga/vriend", { method: "POST", body: JSON.stringify({ opnieuw: true, test8: !!hulp.lokaal }) });
  }
  if (p === "/test/vriend" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/vriend", { method: "POST", body: JSON.stringify({ clubs: o.clubs, test8: !o.clubs, opnieuw: true }) });
  }
  if (p === "/bord" && req.method === "GET") return liga.fetch("https://liga/liga/bord", { method: "POST", body: JSON.stringify({ div: +url.searchParams.get("div") || 0, nu: hulp.lokaal ? +url.searchParams.get("nu") || 0 : 0 }) });
  if (p === "/wedstrijd" && req.method === "GET"){
    return liga.fetch("https://liga/liga/wedstrijd?dag=" + encodeURIComponent(url.searchParams.get("dag") || "") + "&div=" + encodeURIComponent(url.searchParams.get("div") || "1") + "&m=" + encodeURIComponent(url.searchParams.get("m") || "0") + "&id=" + encodeURIComponent(hulp.id));
  }
  if (p === "/test/beheer-markt" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/beheer-markt", { method: "POST", body: JSON.stringify({ div: o.div, vervang: o.vervang, testDag: o.testDag, reset: o.reset }) });
  }
  if (p === "/test/marktwissel" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/wisseltest", { method: "POST", body: "{}" });
  }
  if (p === "/test/beheer-inst" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/beheer-inst", { method: "POST", body: JSON.stringify({ markt: o.markt, beker: o.beker, tip: o.tip, update: o.update, lente: o.lente, origin: url.origin }) });
  }
  if (p === "/test/beheer-kans" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/beheer-kans", { method: "POST", body: JSON.stringify({ div: +o.div || 1, beker: !!o.beker, kerst: !!o.kerst, motor: o.motor || null }) });
  }
  if (p === "/test/beheer-lijst" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/beheer-lijst", { method: "POST", body: "{}" });
  }
  /* (v712) alleen lokaal: wat de klok zou doen op moment nu, met dagen die als gespeeld of open gelden */
  if (p === "/test/klok" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/testklok", { method: "POST", body: JSON.stringify(o || {}) });
  }
  if (p === "/test/motorverg" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/motorverg", { method: "POST", body: JSON.stringify(o || {}) });
  }
  if (p === "/test/vooraf" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/vooraf", { method: "POST", body: JSON.stringify({ motor: true, max: (o && o.max) || 0, soort: (o && o.soort) || "", nuK: (o && o.nuK) || 0 }) });
  }
  if (p === "/test/speel" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/speel", { method: "POST", body: JSON.stringify(Object.assign({ op: (o && o.op) || "" }, o && o.motor !== undefined ? { motor: !!o.motor } : {})) });
  }
  if ((p === "/test/kerst" || p === "/test/lente" || p === "/test/super" || p === "/test/veilklaar" || p === "/test/veilbijna" || p === "/test/svwklaar" || p === "/test/krantweg" || p === "/test/krantplaatjesweg" || p === "/test/krantdoel" || p === "/test/pushnu") && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/" + p.slice(6), { method: "POST", body: JSON.stringify(o || {}) });
  }
  /* alleen lokaal: een docent onder de hamer in divisie o.div */
  if (p === "/test/docentveil" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/docentveil", { method: "POST", body: JSON.stringify({ div: (o && o.div) || 1 }) });
  }
  /* alleen lokaal: alle huur is nu voorbij (in de liga en bij deze club) */
  if (p === "/test/huurklaar" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    if (!(o && o.oud)) await liga.fetch("https://liga/liga/huurklaar", { method: "POST", body: "{}" });
    return post("/testhuurklaar", { oud: !!(o && o.oud) });
  }
  if (p === "/test/svwoud" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/svwoud", { method: "POST", body: "{}" });
  }
  if (p === "/test/voorronde" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/voorronde", { method: "POST", body: JSON.stringify({ div: +o.div || 1, wis: !!o.wis, beker: !!o.beker }) });
  }
  if (p === "/test/krantextra" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/krantextra", { method: "POST", body: JSON.stringify({ div: +o.div || 0, zet: !!o.zet }) });
  }
  if (p === "/test/seizoenklaar" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/seizoenklaar", { method: "POST", body: "{}" });
  }
  if (p === "/test/bekerkrant" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/bekerkrant", { method: "POST", body: JSON.stringify({ ronde: +o.ronde || 0 }) });
  }
  if (p === "/test/beker" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/beker", { method: "POST", body: JSON.stringify({ troost: !!o.troost, terug: !!o.terug, stat: !!o.stat }) });
  }
  if (p === "/test/ster" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testster", { n: o.n, bekers: o.bekers });
  }
  if (p === "/test/zwak" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testzwak");
  }
  if (p === "/test/juist" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testjuist");
  }
  /* alleen lokaal: de speler op de academie is klaar */
  if (p === "/test/academie" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testacademie");
  }
  if (p === "/test/beheer-zet" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/beheer-zet", { marktUit: o.marktUit === undefined ? undefined : !!o.marktUit, doekWeg: o.doekWeg, doekTerug: o.doekTerug, naam: o.naam });
  }
  if (p === "/cadeau" && req.method === "POST") return post("/cadeau", { speler: o.speler });
  if (p === "/test/welkom" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testwelkom", { dag: typeof o.dag === "string" ? o.dag.slice(0, 10) : "", wis: !!o.wis });
  }
  if (p === "/test/cadeau" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testcadeau", { dag: o.dag, wis: !!o.wis });
  }
  if (p === "/test/gesprek" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testgesprek", { id: typeof o.id === "string" ? o.id.slice(0, 40) : "", wis: !!o.wis });
  }
  if (p === "/test/beheer-gesprek" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/beheer-gesprek", { method: "POST", body: "{}" });
  }
  if (p === "/test/munten" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testmunten");
  }
  if ((p === "/test/carherbouw" || p === "/test/carlijst" || p === "/test/carwed") && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/" + p.slice(6), { method: "POST", body: JSON.stringify(o || {}) });
  }
  if (p === "/test/carterug" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/testcarterug", {});
  }
  if (p === "/test/weg" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/weg");
  }
  return json({ fout: "onbekend" }, 404);
}
