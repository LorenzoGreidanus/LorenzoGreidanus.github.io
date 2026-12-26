/* Test voor de verbeteringen van februari 2027, zonder server en zonder browser:

     node server/test-clubbaas-februari.mjs
     node server/test-clubbaas-februari.mjs http://127.0.0.1:8851 9451     meet Opstelling ook in de browser (alleen op een lokale testworker)

   1 Opstelling in de Lentebeker: de assistent, het veld en de knoppen zeggen hetzelfde als de server (lenteElf in clubbaas-lente.js),
   2 vanaf 12 februari het veld direct onder de formatie en de vervangers in beeld, en voor die dag alles zoals het was,
   3 het rustige digibord: hoogstens drie knoppen en de rest onder Meer, en een wedstrijd overslaan,
   4 het draaiboek in Beheer: elke dag het goede lesmoment, ook met verzette datums,
   5 Dit houd je, dit begint opnieuw: klopt het met de seizoenswissel van de server? Code 1 bij een fout. */
import { readFileSync } from "node:fs";
import vm from "node:vm";
const lees = f => readFileSync(new URL("../leermiddelen/" + f, import.meta.url), "utf8").replace(/\r\n/g, "\n"), fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); return ok; };
await import("../leermiddelen/clubbaas-data.js"); await import("../leermiddelen/clubbaas-uitleg.js");
const C = globalThis.CLUBBAAS, { lenteElf } = await import("./clubbaas-lente.js"), baas = lees("clubbaas.js");
const knip = naam => { const m = new RegExp("^  function " + naam + "\\([^\\n]*\\}(?: *\\/\\*[^\\n]*\\*\\/)?$", "m").exec(baas) || new RegExp("^  function " + naam + "\\([\\s\\S]*?\\n  \\}", "m").exec(baas); if (!m) throw new Error("functie " + naam + " niet gevonden"); return m[0]; };
const ECHT = ["rol", "linie", "volg", "weg", "redenUit", "redenLang", "mistTot", "nogDagen", "wedN", "mistBeker", "wegTeken", "uitRegel", "fitAftrap", "lenteFit", "mistAftrap", "valtUit", "besteVan", "fitNu", "basisZorgen", "isTalentS", "talentKaart", "vergelijkKaart", "fitVooruit", "nieuweOpst", "tekenOpstelling", "beste", "assistentWissel"].map(knip).join("\n");

/* de echte code van Opstelling op een nagemaakte pagina. Wat niet met dit scherm te maken heeft, geeft een lege tekst */
function pagina(o){
  const vak = {}, club = Object.assign({ formatie: "4-3-3", tactiek: C.tactiek(), medisch: 0 }, o.club);
  const vast = { C, R: C.REGELS, club, liga: o.liga, opst: null, gekozen: o.gekozen || null, uitlegGevraagd: true, tkAnim: false, tkLaatst: "", opstMTab: "veld", bewaarTimer: 0, pwKeus: { m: 60, uit: "" }, scherm: "opstelling", LINIE: { KEE: "keeper", VER: "verdediger", MID: "middenvelder", AAN: "aanvaller" }, LINIEVOLG: { KEE: 0, VER: 1, MID: 2, AAN: 3 },
    window: { innerWidth: o.breed || 1366, CBUITLEG: globalThis.CBUITLEG }, CBUITLEG: globalThis.CBUITLEG, document: { querySelectorAll: () => [] }, nu: () => o.nu, kan: id => C.updateAan(id, o.nu), esc: String, speler: id => club.spelers.find(s => s.id === id) || null, $: id => vak[id] = vak[id] || {},
    dagKort: t => new Date(t).toISOString().slice(0, 10), vormData: () => [], veldStaand: () => true, tkPlek: p => p, ls: () => null, ic: (a, naam) => "[" + naam + "]" };
  const g = new Proxy(vast, { has: (t, k) => typeof k === "string" && !(k in globalThis && !(k in t)), get: (t, k) => k in t ? t[k] : k === Symbol.unscopables ? undefined : () => "" });
  const api = vm.runInThisContext("(function(g){ with (g){ " + ECHT + "\nreturn { teken: function(){ tekenOpstelling(); return $('cb-opstelling').innerHTML; }, besteElf: function(){ opst = opst || nieuweOpst(); beste(); return opst.basis; }, wissel: function(w){ opst = opst || nieuweOpst(); var m = assistentWissel(w); return { m: m, basis: opst.basis }; }, zorgen: basisZorgen, reden: redenLang }; } })")(g);
  return api;
}
const T = s => Date.parse(s), pl = C.plekken("4-3-3"), kaal = { KEE: "K", VER: "CV", MID: "CM", AAN: "SP" };
const NAMEN = "Aap Bij Cavia Das Eend Fret Gans Haas Ibis Jak Koe Lam Mol Nerts Otter Pad Rat Slak".split(" ");
const sp = (i, rol, kw, x) => Object.assign({ id: "s" + i, naam: "Jan " + NAMEN[i], rol, pos: C.ROLLEN[rol][1], kw, fit: 40, car: {} }, x);
const selectie = () => pl.map((p, i) => sp(i, C.ROLLEN[p.rol][1] === p.pos ? p.rol : kaal[p.pos], 60)).concat([sp(11, "CV", 50), sp(12, "CM", 58), sp(13, "SP", 70), sp(14, "K", 45), sp(15, "CV", 66), sp(16, "CM", 52)]);

/* ---------- 1. de Lentebeker ---------- */
const NU = T("2027-02-23T10:00:00+01:00"), AFTRAP = T("2027-02-24T12:00:00+01:00"), COMP = T("2027-03-02T12:00:00+01:00");
const lente = { volgende: COMP, tegen: { naam: "SV Rij", beker: "Zilveren Lentebeker", tijd: AFTRAP, thuis: true }, tegenComp: { naam: "SV Toets" } }, comp = { volgende: COMP, tegen: { naam: "SV Rij", thuis: true } };
/* wat de server van dezelfde club maakt: een momentopname van nu, gespeeld bij de aftrap */
const opServer = (spelers, basis) => lenteElf({ formatie: "4-3-3", eigen: basis, selectie: spelers.map(s => Object.assign({ id: s.id, naam: s.naam, pos: s.pos, rol: C.rolVan(s), kw: s.kw, fit: s.fit, fitT: NU }, s.blessure > NU ? { bl: s.blessure } : {}, s.academie > NU ? { ac: s.academie } : {})) }, () => false, AFTRAP);
const maak = (zet, liga, x) => { const spelers = selectie(); zet(spelers); return Object.assign({ spelers }, { basis: spelers.slice(0, 11).map(s => s.id) }, { p: null }, (() => { const c = { spelers, basis: spelers.slice(0, 11).map(s => s.id) }; return { p: pagina(Object.assign({ nu: NU, liga, club: c }, x)) }; })()); };
const ver = pl.findIndex(p => p.pos === "VER"), mid = pl.findIndex(p => p.pos === "MID"), aan = pl.findIndex(p => p.pos === "AAN");
const veldVan = h => h.slice(h.indexOf('id="cbVeld"'), h.indexOf("cb-tklegenda")), bankVan = h => h.slice(h.indexOf("cb-bankgrid"));

{ /* geblesseerd, geschorst en moe spelen gewoon mee */
  const zet = l => { l[ver].blessure = COMP; l[mid].geschorst = 2; l[13].blessure = COMP; l[15].geschorst = 1; };
  const a = maak(zet, lente), h = a.p.teken(), s = opServer(a.spelers, a.basis);
  klopt(s && s.elf.map(x => x.id).join() === a.basis.join(), "de server zet zelf iemand anders in de elf: is de regel veranderd?");
  klopt(!/geblesseerd|geschorst|class="[^"]*fout"|cb-plekweg|cb-plek[^"]* fout/.test(veldVan(h).replace(/<i class="fout">/g, "")), "het veld noemt een speler geblesseerd of geschorst, maar in de Lentebeker speelt hij");
  klopt(/In de Lentebeker is iedereen fit/.test(h) && !/Fitheid vooruit|zijn moe|is moe|Zonder /.test(h) && !/data-advies="(geschorst|moe)"/.test(h), "de assistent waarschuwt in de Lentebeker voor moeheid, een blessure of een schorsing");
  klopt(!/Kan niet spelen/.test(bankVan(h)) && !/cb-uit /.test(bankVan(h)), "de bank zegt dat iemand niet kan spelen");
  klopt(!/optgroup label="Kan niet spelen"/.test(h), "de aanvoerder of nemer staat bij Kan niet spelen");
  /* de geplande wissels: dezelfde bank als op de server */
  const inId = [...h.slice(h.indexOf('id="cbPwIn"')).split("</select>")[0].matchAll(/value="(s\d+)"/g)].map(m => m[1]).sort().join(); klopt(inId === s.bank.map(x => x.id).filter(i => a.spelers.find(q => q.id === i).pos !== "KEE" || inId.includes(i)).sort().join() && /s13/.test(inId) && /s15/.test(inId), "bij Wissel plannen staat een andere bank dan op de server: " + inId + " / " + s.bank.map(x => x.id));
  const b = a.p.besteElf(); klopt(b.includes("s13") && b.includes("s15"), "Beste elf kiezen slaat een geblesseerde of geschorste speler over: " + b); klopt(opServer(a.spelers, b).elf.map(x => x.id).join() === b.join(), "de beste elf is op de server een andere elf");
  klopt(a.p.zorgen().geschorst.length === 0 && a.p.zorgen().moe.length === 0, "het clubhuis maakt zich in de Lentebeker zorgen over de basis"); }

{ /* wie bij de aftrap op de academie zit, speelt niet: de assistent noemt de vervanger die de server kiest */
  for (const [naam, plek, extra] of [["verdediger", ver, {}], ["middenvelder", mid, { geschorst: 1 }], ["aanvaller", aan, {}], ["keeper", 0, {}]]){
    const a = maak(l => { Object.assign(l[plek], { academie: AFTRAP + 6e5 }, extra); l[13].blessure = COMP; }, lente), h = a.p.teken(), s = opServer(a.spelers, a.basis), wie = s.elf[plek].naam;
    klopt(h.includes(a.spelers[plek].naam + " is op de academie. Bij de aftrap speelt " + wie + " op zijn plek"), naam + ": de assistent noemt niet " + wie + ": " + (/<li><span>(.*?)<\/span>/.exec(h) || [])[1]);
    klopt((veldVan(h).match(/<small>op de academie<\/small>/g) || []).length === 1 && /cb-plekweg/.test(veldVan(h)), naam + ": het woord op het veld klopt niet");
    klopt(a.p.reden(a.spelers[plek]).startsWith("op de academie tot"), naam + ": het clubhuis noemt een andere reden");
    const w = a.p.wissel("geschorst"); klopt(w.m && !w.basis.includes(a.spelers[plek].id) && opServer(a.spelers, w.basis).elf.map(x => x.id).join() === w.basis.join(), naam + ": na Zet zelf een vervanger neer klopt de elf niet met de server"); }
  /* een sterke speler van een andere linie gaat op de server voor: buiten zijn plek telt hij voor 80 procent */
  const a = maak(l => { l[ver].academie = AFTRAP + 6e5; l[11].kw = 40; l[15].kw = 40; l[12].kw = 90; }, lente), s = opServer(a.spelers, a.basis); klopt(s.elf[ver].id === "s12" && a.p.teken().includes("Bij de aftrap speelt Jan Lam".replace("Lam", NAMEN[12]) + " op zijn plek"), "de sterkste invaller is niet die van de server: " + s.elf[ver].id);
  const t = maak(l => { l[ver].academie = AFTRAP - 6e5; }, lente); klopt(opServer(t.spelers, t.basis).elf[ver].id === t.basis[ver] && !/op de academie\. Bij de aftrap/.test(t.p.teken()), "wie voor de aftrap terug is van de academie, staat als uitvaller"); }

{ /* buiten de Lentebeker blijft alles zoals het was */
  const a = maak(l => { l[ver].blessure = COMP + 1e8; l[mid].geschorst = 1; l[aan].fit = 5; l[13].blessure = COMP + 1e8; }, comp), h = a.p.teken();
  klopt(/<small>geblesseerd<\/small>/.test(veldVan(h)) && /<small>geschorst<\/small>/.test(veldVan(h)) && /data-advies="geschorst"/.test(h) && /Kan niet spelen \(1\)/.test(h) && !/In de Lentebeker/.test(h), "in de competitie valt een blessure of schorsing weg");
  const b = a.p.besteElf(); klopt(!b.includes("s13") && !b.includes(a.spelers[ver].id) && !b.includes(a.spelers[mid].id), "de beste elf in de competitie heeft een uitvaller"); }

/* ---------- 2. het veld bovenaan ---------- */
const DAG1 = T("2027-02-12T12:00:00+01:00"), plaats = (h, w) => h.indexOf(w), veel = l => { l[mid].geschorst = 1; };
klopt(C.hypeT("scherm") === DAG1 && !C.HYPE.find(x => x.id === "scherm").kort, "de dag is niet 12 februari 12.00 uur, of het staat op de roadmap");
{ const na = maak(veel, comp, { nu: DAG1 }).p.teken(), voor = maak(veel, comp, { nu: DAG1 - 1000 }).p.teken();
  klopt(/cb-fris/.test(na) && plaats(na, 'id="cbVeld"') < plaats(na, "cb-opstchips") && plaats(na, "cb-opstchips") < plaats(na, "cb-assistwrap") && plaats(na, "cb-assistwrap") < plaats(na, 'class="cu-fit"') && plaats(na, 'class="cu-fit"') < plaats(na, "cb-bankvak"), "vanaf 12 februari staat het veld niet boven de tips en Fitheid vooruit");
  klopt(!/cb-fris/.test(voor) && plaats(voor, "cb-opstchips") < plaats(voor, "cb-assistwrap") && plaats(voor, "cb-assistwrap") < plaats(voor, 'id="cbVeld"'), "voor 12 februari is het scherm al anders");
  for (const [breed, waar] of [[1366, "rechts"], [1024, "rechts"], [390, "sectie"]]) for (const g of [{ veld: true, i: aan }, { veld: false, id: "s13" }]){
    const h = maak(veel, comp, { nu: DAG1, breed, gekozen: g }).p.teken(), v = plaats(h, 'class="cb-vergelijk"'); klopt(h.split('class="cb-vergelijk"').length === 2 && (v > plaats(h, "cb-kol cb-rechts")) === (waar === "rechts"), "op " + breed + " staan de vervangers niet " + (waar === "rechts" ? "naast het veld" : "in het scherm van het veld")); }
  const oud = maak(veel, comp, { nu: DAG1 - 1000, gekozen: { veld: true, i: aan } }).p.teken(); klopt(plaats(oud, 'class="cb-vergelijk"') > plaats(oud, 'id="cbVeld"') && plaats(oud, 'class="cb-vergelijk"') < plaats(oud, "cb-bankvak"), "voor 12 februari staan de vervangers ergens anders");
  const css = lees("clubbaas-uitleg.css"); klopt(/\.cb-fris > \.cb-rechts > \.cb-vergelijk\{position:sticky/.test(css) && /\.cb-fris \.cb-vergelijk\{position:fixed/.test(css) && /--sab/.test(css), "de opmaak van de vervangers ontbreekt in clubbaas-uitleg.css"); }

/* ---------- 3. het digibord ---------- */
klopt(C.hypeT("bord") === DAG1 && !C.HYPE.find(x => x.id === "bord").kort, "het rustige bord gaat niet open op 12 februari 12.00 uur, of het staat op de roadmap");
{ const kaal2 = () => ({ style: {}, classList: { add(){} } });
  globalThis.window = globalThis; globalThis.CBKERN = { C, $: () => null, nu: () => 0 }; globalThis.document = { addEventListener(){}, createElement: kaal2, documentElement: kaal2(), head: { appendChild(){} }, querySelector: () => null, querySelectorAll: () => [] };
  vm.runInThisContext(lees("clubbaas-bord.js")); const { vandaag, verdeel } = globalThis.CBBORD, nu3 = T("2027-02-19T09:00:00+01:00");
  const alle = ["cbBordConf", "data-bordonthul", "slotdag", "indeling", "trailer", "cbBordLees", "cbBordReken", "cbBordVol", "cbBordLente", "cbBordLotAf"], v = (bij, conf, l) => { const r = verdeel(l || alle, bij, conf); klopt(r.top.length <= 3 && r.top.concat(r.rest).sort().join() === (l || alle).slice().sort().join(), "er staan meer dan drie knoppen bovenin, of er is er een kwijt: " + r.top); return r.top.join(); };
  klopt(v([], null) === "cbBordConf,data-bordonthul,cbBordVol", "een gewone dag: " + v([], null)); klopt(v(["cbBordLente"], null) === "cbBordLente,cbBordConf,cbBordVol", "de loting staat niet vooraan"); klopt(v(["slotdag", "indeling"], null) === "slotdag,indeling,cbBordVol", "de slotdag en de indeling staan niet vooraan");
  klopt(v([], { i: 0 }, alle.concat("verder")) === "verder,cbBordConf,cbBordVol", "bij Alle wedstrijden ontbreekt Volgende wedstrijd"); klopt(v([], null, ["cbBordVol"]) === "cbBordVol", "zonder wedstrijden");
  const d = (g, t) => vandaag(Object.assign({ j: { show: {} } }, g), t || nu3).join();
  klopt(d({}) === "data-elfbord" && /cbBordLotAf/.test(d({ af: C.lenteT("loting") })) && !/cbBordLotAf/.test(d({ af: C.lenteT("loting") }, nu3 - 864e5)), "het aftellen naar de loting staat op de verkeerde dag vooraan");
  klopt(/cbBordLente/.test(d({ lente: { t: nu3 } })) && !/cbBordLente/.test(d({ lente: { t: nu3 } }, nu3 + 864e5)) && /cbBordLente/.test(d({ lente: { t: nu3 }, bal: 4 }, nu3 + 864e5)), "de loting van de Lentebeker: alleen op de dag zelf, of als hij half klaar is");
  klopt(/slotdag,indeling/.test(d({ j: { show: { slotdag: { t: nu3 } } } })) && !/slotdag/.test(d({ j: { show: { slotdag: { t: nu3 - 864e5 } } } })), "de slotdag staat op de verkeerde dag vooraan");
  klopt(/cbBordHulde/.test(d({ lente: { t: 1, finale: nu3, hulde: {} } })), "de huldiging staat op de dag van de finale niet vooraan");
  /* de openingskrant: Samen lezen staat een week vooraan, ook als de docent hem met Nu aan opende */
  const opT = C.hypeT("opening"), lz = (t, sz, u) => { C.zetUpdates(u || {}); const r = /cbBordLees/.test(d({ j: { seizoen: sz || 2, show: {}, updates: u || {} } }, t)); C.zetUpdates({}); return r; };
  klopt(lz(opT) && lz(opT + 6 * 864e5) && !lz(opT - 1000) && !lz(opT + 8 * 864e5) && !lz(opT, 3), "Samen lezen staat niet precies de eerste week van de openingskrant vooraan");
  klopt(lz(nu3 + 36e5, 1, { hype: { opening: { aan: nu3 } } }) && !lz(opT, 2, { hype: { uit: 1 } }) && !lz(opT, 2, { hype: { opening: { uit: 1 } } }), "Samen lezen volgt Nu aan of Uit in Beheer niet"); klopt(v(["cbBordLees"], null).startsWith("cbBordLees"), "Samen lezen staat er niet bovenin");
  /* alles uit bij Seizoen 2-hype: alleen de shows, niet de nieuwe schermen */
  C.zetUpdates({ hype: { uit: 1 } }); klopt(C.hypeT("bord") === DAG1 && C.hypeT("scherm") === DAG1 && C.HYPE.filter(x => !x.los).every(x => C.hypeT(x.id) === Infinity), "alles uit zet ook Opstelling of het digibord terug, of laat een show staan");
  C.zetUpdates({ hype: { bord: { uit: 1 }, scherm: { uit: 1 } } }); klopt(!C.hypeAan("bord", DAG1) && !C.hypeAan("scherm", DAG1), "Opstelling of het digibord is los niet uit te zetten"); C.zetUpdates({});
  delete globalThis.document; delete globalThis.CBKERN; delete globalThis.CBBORD;
  /* overslaan, en vlak na het eind van een wedstrijd: nooit twee wedstrijden tegelijk verder */
  const wek = [], s = { over: 0 }, conf = new Function("setTimeout", "s", "var bordConf = { lijst: [1, 2, 3], i: 0 }, uit = [];function bordKop(){}function bordUit(){ uit.push('uit'); }function vriendScherm(){ uit.push('vriend'); }function confSpeel(){ uit.push(bordConf.i); }" + knip("confKlaar") + "\n" + knip("confDoor") + "\nreturn { klaar: confKlaar, door: confDoor, uit: uit };")(f => wek.push(f), s);
  conf.klaar(); conf.door(); wek.shift()(); klopt(conf.uit.join() === "1", "overslaan in de stilte na een wedstrijd slaat er twee over: " + conf.uit); conf.klaar(); wek.shift()(); klopt(conf.uit.join() === "1,2", "na een wedstrijd komt de volgende niet"); conf.door(); klopt(conf.uit.join() === "1,2,uit", "na de laatste komen de uitslagen niet"); conf.door(); klopt(conf.uit.length === 3, "na het eind gaat het door"); }

/* Samen lezen: de openingskrant staat bij de eerste acht, hoe vol de krant ook is */
{ const krant = lees("clubbaas-krant.js"), keus = new Function((/  function bordKeus\([\s\S]*?\n  \}/.exec(krant) || ["function bordKeus(){ return []; }"])[0] + "\nreturn bordKeus;")(), vol = ["verslag", "verslag", "verslag", "verslag", "verslag", "voorbeschouwing", "voorbeschouwing", "brieven", "regel", "gerucht", "column", "opening", "titel", "gala"].map((soort, i) => ({ soort, t: 100 - i }));
  klopt(keus(vol)[0].soort === "opening" && keus(vol).length === 8 && keus(vol.filter(x => x.soort !== "opening")).map(x => x.soort).join() === "brieven,regel,gerucht,column,verslag,verslag,verslag,verslag" && keus(null).length === 0, "de openingskrant staat niet vooraan bij Samen lezen, of de andere stukken staan anders"); klopt(/var l = bordKeus\(B\.lijst\)/.test(krant) && /\^\(opening\|brieven\|regel\|gerucht\)\$\/\.test\(x\.soort\) \? e\(x\.kop\)/.test(krant), "de keuzelijst op het bord gebruikt bordKeus of de kop van de openingskrant niet"); }

/* ---------- 4. het draaiboek ---------- */
await import("../leermiddelen/clubbaas-draaiboek.js");
{ const D = globalThis.CBDRAAIBOEK, EIND = T("2027-02-18T12:00:00+01:00"), SLOT = EIND + 20000;
  const over = nu => { let x = nu, k = 0; for (;;){ x = C.volgendeWedstrijd(x + 60000); if (x > EIND) return k; k++; } };
  const dag = (iso, x) => { const nu = T(iso); C.zetUpdates((x && x.inst || {}).updates || {}); C.zetVanaf(0); const na = nu > EIND, dd = Object.assign({ seizoen: na ? 2 : 1, ronde: na ? 0 : 31 - over(nu), rondes: na ? 26 : 31, slot: na ? SLOT : 0, playoff: 0, divs: [{ clubs: Array(16) }, { clubs: Array(16) }, { clubs: Array(4) }], inst: { updates: {}, lente: {} } }, x), s = D.stap(C, dd, nu); return { id: s && s.id, s, h: D.html(s, String, nu).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ") , ruw: D.html(s, String, nu) }; };
  for (const [iso, id, wat, knop] of [["2027-01-20T09:00+01:00", "trailer", /Maandag 1 februari om 8\.00 uur/, 0], ["2027-02-01T09:00+01:00", "trailer", /Vandaag/, "show=trailer"], ["2027-02-05T09:00+01:00", "trailer", /Kan sinds maandag 1 februari/, "show=trailer"], ["2027-02-09T09:00+01:00", "slotdag", /Donderdag 18 februari om 12\.00 uur/, 0],
    ["2027-02-18T11:00+01:00", "slotdag", /Vandaag om 12\.00 uur/, 0], ["2027-02-18T12:05+01:00", "slotdag", /De slotdag van seizoen 1 .*is gespeeld/, "show=indeling"], ["2027-02-19T08:30+01:00", "loting", /Vandaag om 12\.00 uur Duurt ongeveer 6 minuten/, "loting=1"], ["2027-02-22T10:00+01:00", "finale", /Maandag 1 maart om 12\.00 uur/, 0],
    ["2027-03-01T09:00+01:00", "finale", /Die dag staat ook de openingskrant klaar/, "bord=1"], ["2027-03-02T09:00+01:00", "ronde1", /seizoen 2 Vandaag om 12\.00 uur/, "bord=1"]]){
    const r = dag(iso); klopt(r.id === id && wat.test(r.h), "draaiboek op " + iso + ": " + r.id + ", " + r.h.slice(0, 160)); klopt(knop ? r.ruw.includes(knop) : !/href=/.test(r.ruw), "draaiboek op " + iso + ": de knop klopt niet"); klopt(/Geen les\?/.test(r.h) && /Duurt /.test(r.h), "draaiboek op " + iso + ": de duur of Geen les ontbreekt"); }
  klopt(dag("2027-03-03T09:00+01:00", { ronde: 1 }).id === "opening", "na de eerste speelronde staat de openingskrant er niet");
  klopt(dag("2027-02-19T08:30+01:00", { inst: { lente: {}, updates: { lente: { loting: T("2027-02-20T13:00+01:00") } } } }).s.t === T("2027-02-20T13:00+01:00") || dag("2027-02-20T08:30+01:00", { inst: { lente: {}, updates: { lente: { loting: T("2027-02-20T13:00+01:00") } } } }).id === "loting", "een verzette loting verschuift niet mee");
  klopt(!["loting", "finale"].includes(dag("2027-02-19T08:30+01:00", { inst: { lente: { uit: 1 }, updates: { lente: { uit: 1 } } } }).id), "de Lentebeker staat uit en toch in het draaiboek");
  klopt(dag("2027-01-20T09:00+01:00", { inst: { lente: {}, updates: { hype: { trailer: { uit: 1 } } } } }).id === "slotdag", "een uitgezette trailer staat in het draaiboek"); klopt(!["trailer", "slotdag", "opening"].includes(dag("2027-01-20T09:00+01:00", { inst: { lente: {}, updates: { hype: { uit: 1 } } } }).id), "de aanloop staat uit en toch in het draaiboek");
  { const r = dag("2027-02-18T12:05+01:00", { seizoen: 1, ronde: 31, rondes: 31, playoff: T("2027-02-20T12:00+01:00") }); klopt(r.id === "slotdag" && !/indeling/.test(r.s.knop2), "met play-offs staat er al een knop naar de nieuwe indeling"); }
  { const r = dag("2027-02-10T09:00+01:00", { slot: T("2027-02-09T12:00+01:00") }); klopt(r.id === "slotdag" && r.s.t === EIND, "een kleine divisie die eerder klaar is, telt als het eind van het seizoen"); }
  klopt(/eerste schooldag daarna is maandag 1 maart/.test(dag("2027-02-19T13:00+01:00", { seizoen: 1, ronde: 30, rondes: 31, slot: 0, inst: { lente: { uit: 1 }, updates: { lente: { uit: 1 } } } }).h), "een laatste ronde op zaterdag: het draaiboek noemt de eerste schooldag niet");
  { /* Nu aan in Beheer: het lesmoment blijft staan, een week lang */
    const aan = (iso, id, wanneer, x) => dag(iso, Object.assign({ inst: { lente: {}, updates: { hype: { [id]: { aan: wanneer } } } } }, x)), t1 = T("2027-01-26T10:14+01:00"), t2 = T("2027-03-04T10:14+01:00");
    for (const [iso, id, w, x] of [["2027-01-26T10:15+01:00", "trailer", t1], ["2027-01-29T09:00+01:00", "trailer", t1], ["2027-01-26T10:15+01:00", "trailer", 1], ["2027-03-04T10:15+01:00", "opening", t2, { ronde: 1 }], ["2027-03-08T09:00+01:00", "opening", t2, { ronde: 2 }], ["2027-03-04T10:15+01:00", "opening", 1, { ronde: 1 }]]){ const r = aan(iso, id, w, x); klopt(r.id === id && /Kan nu Duurt/.test(r.h) && /href=/.test(r.ruw), "met Nu aan op " + iso + " klopt " + id + " niet: " + r.id + ", " + r.h.slice(0, 140)); }
    klopt(aan("2027-02-09T09:00+01:00", "trailer", t1).id === "slotdag" && aan("2027-03-01T12:05+01:00", "opening", 1).id === "finale", "een onderdeel dat met Nu aan open is, houdt het volgende lesmoment tegen"); }
  { /* hoe lang de shows op het bord blijven, staat in de server */
    const srv = readFileSync(new URL("./clubbaas.js", import.meta.url), "utf8"), r = dag("2027-02-18T12:05+01:00"), z = dag("2027-02-18T12:05+01:00", { seizoen: 1, ronde: 31, rondes: 31, playoff: T("2027-02-20T12:00+01:00") });
    klopt(/slotLaatst\(sl\) < 21 \* 864e5\) show\.slotdag/.test(srv) && /lg\.ronde < 2 && x\.divs\[div\]\) show\.indeling/.test(srv), "de server laat de shows anders lang staan: pas dan het draaiboek aan"); klopt(/slotdag blijft drie weken op het bord staan, de nieuwe indeling tot de tweede speelronde/.test(r.h) && !/nieuwe indeling tot/.test(z.h), "het draaiboek belooft de indeling te lang: " + r.h.slice(-200)); }
  klopt(/kijk dan onder Meer/.test(dag("2027-03-03T09:00+01:00", { ronde: 1 }).h), "het draaiboek zegt niet waar Samen lezen staat");
  for (const [iso, id] of [["2027-06-03T09:00+02:00", "stem"], ["2027-06-14T09:00+02:00", "elf"]]) klopt(dag(iso, { seizoen: 3, ronde: 14, rondes: 26, slot: 0 }).id === id, "in juni ontbreekt " + id + ": " + dag(iso, { seizoen: 3, ronde: 14, rondes: 26, slot: 0 }).id);
  klopt(!/\u2014|\u2013/.test(lees("clubbaas-draaiboek.js") + lees("clubbaas-bord.js")), "er staat een gedachtestreepje in"); C.zetUpdates({}); C.zetVanaf(0); }

/* ---------- 5. dit houd je, dit begint opnieuw: de echte seizoenswissel ---------- */
{ const { register } = await import("node:module"); register("data:text/javascript," + encodeURIComponent('export async function resolve(s, c, n){ if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true }; return n(s, c); }'), import.meta.url);
  const M = await import("./clubbaas.js"), echt = Date.now, stilte = console.warn, NU5 = T("2027-02-18T11:30:00+01:00"); Date.now = () => NU5; console.warn = () => {};
  const objs = {}, maak = () => { const m = new Map(); let alarm = null; return { get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)), put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); }, delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => alarm, setAlarm: async t => { alarm = t; }, list: async o => new Map([...m].filter(([k]) => !o || !o.prefix || k.startsWith(o.prefix)).map(([k, v]) => [k, structuredClone(v)])) }; };
  const env = { ASSETS: { fetch: async () => new Response("{}") }, CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => { await null; return obj(x).fetch(new Request(u, i)); } }) } }, obj = x => objs[x] = objs[x] || new M.Clubbaas({ storage: maak(), getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env);
  const post5 = (o, p, b) => o.fetch(new Request("https://club" + p, { method: "POST", body: JSON.stringify(b || {}) })).then(r => r.json()), lees5 = o => o.fetch(new Request("https://club/lees?licht=1")).then(r => r.json());
  for (const i of ["a", "b"]) await post5(obj("c:" + i), "/start", { naam: "Proefclub " + i, k1: "#204ECF", k2: "#EA9836", logo: "voetbal", id: i }); const a = obj("c:a"), tm = a.tm, liga = obj("liga");
  await lees5(a); Object.assign(tm, { munten: 777, stadion: 2, doel: { seizoen: 1, k: "bestaat-niet", t: 1 } }); const bouw = { id: "x", wat: "stadion", naar: 3, start: NU5 - 1000, eind: NU5 + 5 * 864e5, duur: 6 * 864e5 }; tm.jobs = [bouw]; const training = JSON.stringify(tm.training || tm.train || {});
  tm.spelers[1].geel = 1; tm.spelers[2].geschorst = 1; tm.spelers[3].blessure = NU5 + 3 * 864e5; tm.spelers[4].huur = { tot: NU5 + 90 * 864e5, van: "Proefclub b" }; const ids = tm.spelers.map(s => s.id), kw = tm.spelers.map(s => s.kw).join(), huurder = tm.spelers[4];
  const lg = liga.lg; (lg.huur = lg.huur || []).push({ id: "h1", speler: { naam: huurder.naam }, van: "b", naar: "a", tot: NU5 + 90 * 864e5, seizoen: 1 }); lg.divs[1].st.a = Object.assign(liga.stand0(), { p: 30, w: 10 }); lg.ronde = 31;
  const r = await post5(liga, "/liga/seizoenklaar"); klopt(r.ok && !r.playoff && lg.seizoen === 2, "de seizoenswissel lukt niet: " + JSON.stringify(r).slice(0, 100)); await lees5(a); const j = await lees5(a), t2 = a.tm;   /* de huurspeler gaat weg zodra het bericht van de liga verwerkt is: een keer extra lezen */
  /* houden */
  klopt(t2.seizoen === 2 && t2.munten >= 777, "de munten zijn weg: " + t2.munten); klopt(t2.stadion === 2 && t2.jobs.some(x => x.id === "x") && JSON.stringify(t2.training || t2.train || {}) === training, "gebouwd en getraind blijft niet, of lopende bouw stopt"); klopt(ids.filter(i => i !== huurder.id).every(i => t2.spelers.some(s => s.id === i)) && kw.startsWith(t2.spelers.slice(0, 4).map(s => s.kw).join()), "eigen spelers zijn weg of zwakker");
  klopt(t2.spelers.find(s => s.id === ids[2]).geschorst === 1 && t2.spelers.find(s => s.id === ids[3]).blessure > NU5, "een schorsing of blessure vervalt bij de wissel: pas dan Zo werkt het aan");
  /* opnieuw */
  klopt(lg.divs[1].st.a.p === 0 && lg.ronde === 0, "de punten en de stand beginnen niet opnieuw"); klopt(!t2.spelers.find(s => s.id === ids[1]).geel, "gele kaarten vervallen niet"); klopt(!t2.doel || t2.doel.seizoen !== t2.seizoen, "het seizoensdoel blijft staan"); klopt(!t2.spelers.some(s => s.id === huurder.id), "een speler die tot het eind van het seizoen is gehuurd, gaat niet terug");
  klopt(j && j.club, "de club laadt niet na de wissel"); Date.now = echt; console.warn = stilte;
  /* dezelfde regels in de krant, met een leesvraag die je met de tekst kunt beantwoorden */
  const { schrijfOpening } = await import("./clubbaas-hype.js"), art = schrijfOpening({ div: 1, komt: [], paren: [], clubs: 12, kampVan: "", zaad: 5 }), tekst = art.tekst.join(" "); klopt(tekst.includes(C.WISSEL.houd) && tekst.includes(C.WISSEL.nieuw) && tekst.includes(C.WISSEL.huur) && !/alles staat weer op nul/.test(art.kop), "de openingskrant noemt de regels niet");
  klopt(art.lv.o[art.lv.g] === "Je munten" && new Set(art.lv.o).size === 4 && art.lv.o.every(o => tekst.toLowerCase().includes(o.replace(/^Je /, "").toLowerCase())), "de leesvraag klopt niet met de tekst"); klopt(/C\.WISSEL\.houd/.test(lees("clubbaas-hype.js")) && /C\.WISSEL\.huur/.test(lees("clubbaas-hype.js")), "de indelingsshow noemt de regels niet");
  /* Zo werkt het: pas vanaf de aanloop */
  const zo = (t, sz) => new Function("C", "nu", "liga", "R", "club", "rondes", "kerstStraks", "esc", "dagKort", "uurTekst", "duur", "uitlegRijen", knip("seizoenUitleg") + "return seizoenUitleg();")(C, () => t, { seizoen: sz, ronde: 3, volgende: t + 864e5 }, C.REGELS, { div: 1 }, () => 31, () => null, String, String, String, String, l => l.map(x => x.join(" ")).join("\n"));
  klopt(!/Dit houd je|Lentebeker/.test(zo(T("2027-02-10T09:00+01:00"), 1)), "Zo werkt het verklapt voor 12 februari al iets"); klopt(/Dit houd je/.test(zo(T("2027-02-16T09:00+01:00"), 1)) && /\nLentebeker|Lentebeker In de voorjaarsvakantie/.test(zo(T("2027-02-16T09:00+01:00"), 1)), "Zo werkt het mist de regels of de Lentebeker"); }

/* ---------- in de browser (als er een adres is opgegeven) ---------- */
const [BASIS, CDP] = process.argv.slice(2);
if (BASIS){
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(BASIS)) throw new Error("alleen op een lokale testworker: deze test verandert de instellingen");
  const zetAan = async o => { const r = await (await fetch(BASIS + "/api/clubbaas/test/updates?test=q2", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) })).json(); if (!r.ok) throw new Error("instellen lukt niet: " + JSON.stringify(r)); };
  const wacht = ms => new Promise(k => setTimeout(k, ms)), v = await (await fetch("http://127.0.0.1:" + CDP + "/json/version")).json(), ws = new WebSocket(v.webSocketDebuggerUrl), open = new Map(); let nr = 0;
  await new Promise((k, f) => { ws.onopen = k; ws.onerror = f; }); ws.onmessage = e => { const b = JSON.parse(e.data); if (open.has(b.id)){ open.get(b.id)(b); open.delete(b.id); } };
  const zeg = (method, params, sessionId) => new Promise(k => { open.set(++nr, b => k(b.result || {})); ws.send(JSON.stringify({ id: nr, method, params: params || {}, sessionId })); });
  await zetAan({ id: "2.2", aan: 1 }); await zetAan({ hype: "scherm", aan: 1 });
  try { for (const [breed, hoog, veldTop] of [[1366, 768, 400], [1024, 768, 400], [390, 844, 500]]){
    const { browserContextId } = await zeg("Target.createBrowserContext"), { targetId } = await zeg("Target.createTarget", { url: "about:blank", browserContextId }), { sessionId } = await zeg("Target.attachToTarget", { targetId, flatten: true }), s = (m, p) => zeg(m, p, sessionId), waar = "op " + breed + "x" + hoog + ": ";
    try { await s("Page.enable"); await s("Emulation.setDeviceMetricsOverride", { width: breed, height: hoog, deviceScaleFactor: 1, mobile: breed < 700 }); await s("Page.addScriptToEvaluateOnNewDocument", { source: "try{localStorage.setItem('cb-rondleiding','klaar');localStorage.setItem('cb-update','v9999');localStorage.setItem('cb-szov','99')}catch(e){}" }); await s("Page.navigate", { url: BASIS + "/leermiddelen/clubbaas.html?test=q2" });
      const js = async e => { const r = await s("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(waar + (r.exceptionDetails.exception || {}).description); return r.result && r.result.value; }, tot = async e => { for (let i = 0; i < 100; i++){ if (await js("!!(" + e + ")")) return true; await wacht(150); } return false; };
      if (!klopt(await tot("document.querySelector('#cbTabs [data-g=team]')"), waar + "Clubbaas laadt niet")) continue;
      await js("document.querySelector('#cbTabs [data-g=team]').click()"); await wacht(700); await js("(function(){document.querySelectorAll('dialog[open]').forEach(function(x){x.close()});var x=document.querySelector('#cbSub [data-s=opstelling]');if(x)x.click()})()");
      klopt(await tot("document.querySelector('.cb-fris .cu-fit')&&[].some.call(document.styleSheets,function(x){return /clubbaas-uitleg/.test(x.href||'')})&&window.CBUITLEG"), waar + "Opstelling laadt niet"); await wacht(500);
      const top = await js("Math.round(document.getElementById('cbVeld').getBoundingClientRect().top+scrollY)"); klopt(top < veldTop, waar + "het veld begint op " + top);
      for (const i of [0, 3, 6, 9]){ const u = JSON.parse(await js("(function(){var w=document.querySelector('[data-vglweg]');if(w)w.click();var e=document.querySelector('[data-plek=\"" + i + "\"]');e.scrollIntoView({block:'center'});e.click();return new Promise(function(k){setTimeout(function(){var raak=function(b){var q=b.getBoundingClientRect(),t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return q.top>=0&&q.bottom<=innerHeight&&b.contains(t)};var l=[].slice.call(document.querySelectorAll('.cb-vergelijk [data-ruil]'));k(JSON.stringify([l.length,l.filter(raak).length,raak(document.querySelector('#cbVeld .kies')),document.documentElement.scrollWidth-innerWidth]))},500)})})()"));
        klopt(u[0] > 0 && u[1] === u[0] && u[2] && u[3] <= 0, waar + "bij plek " + i + " zijn niet alle vervangers en de speler in beeld: " + u); }
    } finally { await zeg("Target.disposeBrowserContext", { browserContextId }); } }
  /* het digibord: hoogstens drie knoppen en Meer, de startknop in beeld, en Alle wedstrijden met overslaan */
  await zetAan({ hype: "bord", aan: 1 });
  /* zonder een net gespeelde ronde is er geen Alle wedstrijden: dan eerst een ronde spelen */
  if (!((await (await fetch(BASIS + "/api/clubbaas/bord?test=q2")).json()).alle)) await fetch(BASIS + "/api/clubbaas/test/speel?test=q2", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  for (const [breed, hoog] of [[1366, 768], [1366, 640], [1920, 1080]]){
    const { browserContextId } = await zeg("Target.createBrowserContext"), { targetId } = await zeg("Target.createTarget", { url: "about:blank", browserContextId }), { sessionId } = await zeg("Target.attachToTarget", { targetId, flatten: true }), s = (m, p) => zeg(m, p, sessionId), waar = "bord op " + breed + "x" + hoog + ": ";
    const js = async e => { const r = await s("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(waar + (r.exceptionDetails.exception || {}).description); return r.result && r.result.value; }, tot = async e => { for (let i = 0; i < 130; i++){ if (await js("!!(" + e + ")")) return true; await wacht(150); } return false; };
    try { await s("Page.enable"); await s("Emulation.setDeviceMetricsOverride", { width: breed, height: hoog, deviceScaleFactor: 1, mobile: false }); await s("Page.navigate", { url: BASIS + "/leermiddelen/clubbaas.html?test=q2&bord=1" });
      if (!klopt(await tot("document.querySelector('.cb-bordmeer')&&document.getElementById('cbBordStartVol')"), waar + "laadt niet")) continue; await wacht(500);
      const u = JSON.parse(await js("(function(){var r=function(e){return e.getBoundingClientRect()},b=r(document.getElementById('cbBordStartVol')),n=r(document.getElementById('cbBordStartNiet')),k=r(document.getElementById('cbBordKop'));return JSON.stringify([document.querySelectorAll('.cb-bord-knoppen > button').length,b.top>k.bottom&&n.bottom<=innerHeight,Math.round(k.height),document.documentElement.scrollWidth-innerWidth,document.getElementById('cbBordStartVol').innerText])})()"));
      klopt(u[0] <= 3 && u[1] && u[2] < 90 && u[3] <= 0 && /ongeveer \d+ minuten/.test(u[4]), waar + "de knoppen of de startknop kloppen niet: " + JSON.stringify(u));
      if (!klopt(await js("!!document.getElementById('cbBordConf')"), waar + "de knop Alle wedstrijden ontbreekt")) continue; await js("document.getElementById('cbBordConf').click()"); let i = 0;
      /* stoppen: de teller en de knop gaan weg, de wedstrijd blijft staan. Daarna opnieuw beginnen */
      if (breed === 1366 && hoog === 768){ await tot("document.querySelector('.cb-confteller')"); await js("document.querySelectorAll('#cbBordConf')[0].click()"); await wacht(1500);
        klopt(await js("!document.querySelector('.cb-confteller,[data-bordverder],.cb-confbalk')&&!!document.querySelector('.cb-bediening')"), waar + "na Stop alle wedstrijden blijft de teller of de knop staan"); await js("document.getElementById('cbBordConf').click()"); }
      for (; i < 12; i++){ if (!klopt(await tot("(document.querySelector('.cb-confteller')||{getAttribute:function(){}}).getAttribute('data-i')==='" + i + "'"), waar + "wedstrijd " + (i + 1) + " komt niet")) break;
        const c = JSON.parse(await js("(function(){var t=document.querySelector('.cb-confteller'),b=document.querySelector('.cb-bediening [data-bordverder]'),q=b.getBoundingClientRect();return JSON.stringify([t.innerText,q.top>=0&&q.bottom<=innerHeight&&q.right<=innerWidth&&b.contains(document.elementFromPoint(q.left+5,q.top+q.height/2)),b.textContent])})()")); klopt(new RegExp("^" + (i + 1) + " van \\d+\\s+nog ").test(c[0]) && c[1], waar + "de balk klopt niet: " + c);
        await js("document.querySelector('.cb-bediening [data-bordverder]').click()"); if (/uitslagen/.test(c[2])) break; }
      klopt(i > 0 && await tot("!document.getElementById('cbBordUit').hidden") && await js("document.getElementById('cbPauze').textContent !== 'Pauze'"), waar + "na de laatste wedstrijd komen de uitslagen niet, of de wedstrijd speelt door");
    } finally { await zeg("Target.disposeBrowserContext", { browserContextId }); } }
  } finally { await zetAan({ hype: "bord", weg: 1 }); await zetAan({ hype: "scherm", weg: 1 }); await zetAan({ id: "2.2", weg: 1 }); ws.close(); }
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.slice(0, 30).join("\n- ")); process.exit(1); }
console.log("Verbeteringen van februari: alles klopt (" + n + " controles)");
