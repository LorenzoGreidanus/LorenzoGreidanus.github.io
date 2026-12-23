/* Seizoentest voor Clubbaas. Draaien voor een release die speeldagen, vakanties, de beker of het seizoen raakt:

     node server/test-clubbaas.mjs                              alleen de kalender (geen server nodig)
     node server/test-clubbaas.mjs http://127.0.0.1:8787 proef  ook een heel seizoen spelen op de lokale testworker

   Deel 1 loopt de kalender na met de echte regels uit leermiddelen/clubbaas-data.js: geen wedstrijd in een vakantie,
   elke aftrap op de afgesproken tijd (ook in de zomertijd), de extra woensdagen erin, de bekertijden uit BEKERANDERS,
   en genoeg speeldagen om seizoen 1 voor de voorjaarsvakantie af te maken.
   Deel 2 speelt op de testworker speelronde na speelronde (/test/speel) tot het seizoen om is en controleert na elke
   ronde de stand: niemand meer dan twee wedstrijden achter, punten kloppen met winst en gelijk, doelpunten voor en tegen in balans.
   Het tweede woord is de naam van de testclub (?test=...). De worker moet lokaal draaien: op de echte site bestaan
   de testroutes niet. Sluit af met code 1 als er iets niet klopt. */
import { createRequire } from "node:module";
globalThis.window = globalThis;
const C = createRequire(import.meta.url)("../leermiddelen/clubbaas-data.js");

const fouten = [];
const klopt = (ok, tekst) => { if (!ok) fouten.push(tekst); return ok; };
const nl = t => new Date(t + C.verschil(t));
const dag = t => C.dagVan(t), uur = t => nl(t).getUTCHours() + "." + String(nl(t).getUTCMinutes()).padStart(2, "0");
const weekdag = t => ["zo", "ma", "di", "wo", "do", "vr", "za"][nl(t).getUTCDay()];

/* ---------- deel 1: de kalender ---------- */
function kalender(){
  const van = Date.UTC(2026, 11, 9, 16), tot = Date.UTC(2027, 6, 1);
  /* competitie */
  const wed = []; for (let x = C.volgendeWedstrijd(van); x < tot; x = C.volgendeWedstrijd(x + 60000)) wed.push(x);
  wed.forEach(x => {
    klopt(!C.vakantieVan(x), "competitie in een vakantie: " + dag(x));
    klopt(uur(x) === "12.00", "competitie niet om 12.00 uur: " + dag(x) + " " + uur(x));
    const extra = C.EXTRADAGEN ? C.EXTRADAGEN.indexOf(dag(x)) >= 0 : false;
    klopt(["di", "do", "za"].indexOf(weekdag(x)) >= 0 || (extra && weekdag(x) === "wo"), "competitie op een vreemde dag: " + weekdag(x) + " " + dag(x));
  });
  klopt(new Set(wed).size === wed.length, "een speeldag staat dubbel in de kalender");
  ["2027-01-13", "2027-01-27", "2027-02-10"].forEach(d => klopt(wed.some(x => dag(x) === d), "extra speeldag ontbreekt: " + d));
  const voorVak = wed.filter(x => dag(x) < "2027-02-21"), naVak = wed.filter(x => dag(x) >= "2027-02-21");
  klopt(dag(voorVak[voorVak.length - 1]) === "2027-02-20", "laatste speeldag voor de voorjaarsvakantie is " + dag(voorVak[voorVak.length - 1]) + ", niet 20 februari");
  klopt(dag(naVak[0]) === "2027-03-02", "eerste speeldag na de voorjaarsvakantie is " + dag(naVak[0]) + ", niet 2 maart");
  /* seizoen 1: op 9 december waren 4 van de 31 speelrondes gespeeld; daarna nog een speeldag voor de play-offs */
  const nodig = 31 - 4 + 1;
  klopt(voorVak.length >= nodig, "te weinig speeldagen tot 20 februari: " + voorVak.length + ", nodig " + nodig);
  /* Klassenbeker */
  const bek = []; for (let x = C.volgendeBeker(van); x < tot; x = C.volgendeBeker(x + 60000)) bek.push(x);
  bek.forEach(x => {
    klopt(weekdag(x) === "vr", "bekerronde niet op vrijdag: " + dag(x));
    klopt(!C.vakantieVan(x), "bekerronde in een vakantie: " + dag(x));
    const a = C.BEKERANDERS[dag(x)], hoort = a ? a[0] + "." + String(a[1]).padStart(2, "0") : "12.00";
    klopt(uur(x) === hoort, "bekerronde " + dag(x) + " om " + uur(x) + ", hoort " + hoort);
    klopt(C.bekerNetGeweest(x + 30000), "de klok herkent de bekerronde van " + dag(x) + " niet");
  });
  Object.keys(C.BEKERANDERS).filter(d => d >= dag(van)).forEach(d => klopt(bek.some(x => dag(x) === d), "afwijkende bekertijd op " + d + " valt niet op een bekerronde"));
  /* de beker van een seizoen begint niet voor dat seizoen, en past met zeven rondes (tot 128 clubs) voor het einde */
  C.SEIZOENEN.filter(s => s.nr > 1).forEach(s => {
    const wissel = Date.parse(C.SEIZOENEN[s.nr - 2].tot + "T12:01:00Z") - 2 * 864e5, l = []; C.zetVanaf(C.seizoenVanaf(s.nr));
    for (let x = C.volgendeBeker(wissel), i = 0; i < 7; i++, x = C.volgendeBeker(x + 60000)) l.push(x);
    klopt(dag(l[0]) >= s.van, "de beker van seizoen " + s.nr + " begint te vroeg: " + dag(l[0]));
    klopt(dag(l[6]) <= s.tot, "de bekerfinale van seizoen " + s.nr + " is te laat: " + dag(l[6]));
    if (s.nr === 2){ klopt(dag(l[0]) === "2027-03-05" && dag(l[6]) === "2027-04-16", "beker seizoen 2: " + l.map(dag).join(" ")); klopt(!C.bekerNetGeweest(Date.UTC(2027, 1, 19, 11, 1)), "de klok speelt toch een beker op 19 februari"); }
    C.zetVanaf(0);
  });
  klopt(C.gesprekNu(Date.UTC(2027, 2, 1, 12)) === null && (C.gesprekNu(Date.UTC(2027, 2, 8, 12)) || {}).id === "g-2027-02-seizoen", "het gesprek na seizoen 1 hoort op 8 maart te beginnen");
  /* Kerstbeker: alleen in de kerstvakantie, op gewone speeldagen */
  const kerst = C.VAKANTIES.filter(v => v[2] === "kerst")[0], kd = kerst ? C.kerstDagen(kerst) : [];
  kd.forEach(x => klopt(dag(x) >= kerst[0] && dag(x) < kerst[1] && uur(x) === "12.00", "Kerstbeker buiten de vakantie of niet om 12.00 uur: " + dag(x)));
  klopt(!kerst || kd.length >= 5, "te weinig speeldagen voor de Kerstbeker: " + kd.length);
  /* het alarm van de liga herkent elke speeldag */
  wed.forEach(x => klopt(C.netGeweest(x + 30000), "de klok herkent de speeldag van " + dag(x) + " niet"));
  console.log("kalender: " + wed.length + " speeldagen tot 1 juli (" + voorVak.length + " tot en met 20 februari, nodig " + nodig + " met de play-offs), " + bek.length + " bekerrondes, " + kd.length + " dagen Kerstbeker");
  console.log("  eerste speeldagen: " + wed.slice(0, 6).map(x => weekdag(x) + " " + dag(x).slice(5)).join(", "));
  console.log("  bekerrondes: " + bek.slice(0, 5).map(x => dag(x).slice(5) + " " + uur(x)).join(", "));
}

/* ---------- deel 2: een seizoen spelen op de testworker ---------- */
async function seizoen(basis, club){
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(basis)){ fouten.push("de seizoentest draait alleen op een lokale worker, niet op " + basis); return; }
  const B = basis + "/api/clubbaas", h = { "content-type": "application/json", origin: basis };
  const get = p => fetch(B + p + "?test=" + club, { headers: h }).then(r => r.json().then(j => (j._s = r.status, j)));
  const post = (p, b) => fetch(B + p + "?test=" + club, { method: "POST", headers: h, body: JSON.stringify(b || {}) }).then(r => r.json().then(j => (j._s = r.status, j)));
  let j = await get("");
  if (j.nieuw){ j = await post("/start", { naam: "FC Test " + club, k1: "#204ECF", k2: "#FBF6F1", logo: "vogel" }); if (!j.club){ fouten.push("geen testclub: " + (j.fout || j._s)); return; } j = await get(""); }
  if (!j.liga){ fouten.push("de testclub zit nog niet in een divisie"); return; }
  const begin = j.liga.seizoen, rondes = j.liga.rondes;
  let vorige = j.liga.ronde, gespeeld = 0, klaar = false, grootsteGat = 0;
  for (let i = 0; i < rondes + 12 && !klaar; i++){
    const s = await post("/test/speel");
    if (!klopt(s._s === 200 && !s.fout, "speelronde mislukt na ronde " + vorige + ": " + (s.fout || s._s))) break;
    j = await get("");
    const l = j.liga, cl = l.clubs || [];
    if (l.seizoen !== begin){ klaar = true; klopt(l.seizoen === begin + 1, "seizoen sprong van " + begin + " naar " + l.seizoen); klopt(l.ronde === 0, "nieuw seizoen begint op ronde " + l.ronde); break; }
    /* tijdens de play-offs staat de ronde stil: dat is goed, zolang het seizoen daarna omgaat */
    if (l.ronde === vorige){ if (!(l.playoff || vorige >= rondes)) klopt(false, "de ronde bleef staan op " + vorige + " zonder play-offs"); continue; }
    klopt(l.ronde === vorige + 1, "ronde ging van " + vorige + " naar " + l.ronde); vorige = l.ronde; gespeeld++;
    const n = cl.map(c => c.w + c.g + c.v);
    /* wie later instapte of een ronde vrij was, loopt een of twee wedstrijden achter: meer verschil dan dat is een fout in het schema */
    const gat = Math.max(...n) - Math.min(...n); if (gat > grootsteGat) grootsteGat = gat;
    klopt(gat <= 2, "ronde " + l.ronde + ": te groot verschil in gespeelde wedstrijden (" + Math.min(...n) + " tot " + Math.max(...n) + ")");
    cl.forEach(c => klopt(c.p === 3 * c.w + c.g, "ronde " + l.ronde + ": punten van " + c.naam + " kloppen niet (" + c.p + " bij " + c.w + " winst en " + c.g + " gelijk)"));
    klopt(cl.reduce((a, c) => a + c.dv, 0) === cl.reduce((a, c) => a + c.dt, 0), "ronde " + l.ronde + ": doelpunten voor en tegen zijn niet in balans");
    klopt(cl.reduce((a, c) => a + c.w, 0) === cl.reduce((a, c) => a + c.v, 0), "ronde " + l.ronde + ": winst en verlies zijn niet in balans");
    klopt(!!(j.club && j.club.spelers && j.club.spelers.length >= 11), "ronde " + l.ronde + ": de testclub heeft geen elf spelers meer");
  }
  klopt(klaar, "na " + gespeeld + " speelrondes en de play-offs begon er geen nieuw seizoen");
  console.log("seizoen: " + gespeeld + " speelrondes gespeeld in seizoen " + begin + (klaar ? ", daarna begon seizoen " + (begin + 1) : "") + "; grootste verschil in gespeelde wedstrijden: " + grootsteGat);
}

kalender();
if (process.argv[2]) await seizoen(process.argv[2].replace(/\/$/, ""), process.argv[3] || "proef");
if (fouten.length){ console.log("\nNIET GOED (" + fouten.length + "):"); [...new Set(fouten)].slice(0, 40).forEach(f => console.log("  - " + f)); process.exit(1); }
console.log("\nalles klopt");
