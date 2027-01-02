/* CLUBBAAS: de gedeelde gegevens en spelregels van de voetbalmanager, in de browser (window.CLUBBAAS) en op de server (import).
   Wat hier staat rekent de server echt af, de pagina toont het. Spelers bestaan maar een keer: de liga houdt bij welke club ze heeft. */
(function(g){
  'use strict';
  var DAG = 86400000, UUR = 3600000;

  /* ---------- tijd: alles in Nederlandse tijd ---------- */
  /* Het verschil met Nederlandse tijd: zomertijd van de laatste zondag van maart tot de laatste zondag van oktober, steeds om 01.00 UTC.
     Zelf gerekend en niet met Intl: het aanmaken daarvan kostte bij elk openen een kwart van de langste taak. Binnen een uur is het
     altijd gelijk, dus we onthouden het per uur: deze functie loopt honderden keren per scherm en per verzoek aan de server. */
  function wisselDag(j, m){ var e = Date.UTC(j, m + 1, 0, 1); return e - new Date(e).getUTCDay() * DAG; }
  var VERSCHILMEM = {}, VERSCHILTEL = 0;
  function verschil(t){
    var k = Math.floor(t / UUR), m = VERSCHILMEM[k];
    if (m !== undefined) return m;
    var j = new Date(t).getUTCFullYear(); m = t >= wisselDag(j, 2) && t < wisselDag(j, 9) ? 2 * UUR : UUR;
    if (++VERSCHILTEL > 4000){ VERSCHILMEM = {}; VERSCHILTEL = 0; }
    VERSCHILMEM[k] = m;
    return m;
  }
  function dagVan(t){ return new Date(t + verschil(t)).toISOString().slice(0, 10); }
  /* de speeldagen: [dag van de week (ma = 0), uur, minuut] */
  var SPEELDAGEN = [[1, 12, 0], [3, 12, 0], [5, 12, 0]];
  /* de Klassenbeker: elke vrijdag om 12.00 een bekerronde, de eerste op vrijdag 4 december 2026 (zo is hij voor de kerstvakantie klaar) */
  var BEKERDAG = [[4, 12, 0]], BEKERSTART = Date.UTC(2026, 11, 4, 11, 0, 0);
  /* een bekerronde op een andere tijd: { 'jjjj-mm-dd': [uur, minuut] } in Nederlandse tijd */
  var BEKERANDERS = { '2026-12-04': [9, 55], '2026-12-11': [11, 55], '2026-12-18': [10, 0] };
  function bekerWeek(x){ var w = Math.round((x - BEKERSTART) / (7 * DAG)); return w >= 0; }
  /* extra speeldagen van de competitie, om 12.00 uur: drie woensdagen, zodat seizoen 1 (31 speelrondes en de play-offs)
     op zaterdag 20 februari 2027 klaar is, voor de voorjaarsvakantie */
  var EXTRADAGEN = ['2027-01-13', '2027-01-27', '2027-02-10'];
  /* Komen er clubs bij, dan krijgt een divisie meer speelrondes en past het seizoen niet meer. De liga plant dan zelf
     speeldagen bij (om 12.00 uur) en geeft ze door met zetExtra. SEIZOENKLAAR: de laatste dag waarop een seizoen nog speelt */
  /* ---------- (2.0) de speelkalender ----------
     Vier competities per schooljaar: hoogstens 14 clubs per divisie (vanaf seizoen 2), dus 26 speelrondes en een dag voor de play-offs, op
     di, do en za en waar nodig een maandag of woensdag. Dit schooljaar begon pas eind november: daarom drie. van: de eerste week waarin het
     seizoen kan beginnen, tot: de laatste dag waarop het nog speelt. jaar 2027-2028 is een planning; kijk de vakanties dan nog eens na. */
  var SEIZOENEN = [
    { nr: 1, jaar: '2026-2027', van: '2026-11-28', tot: '2027-02-20' }, { nr: 2, jaar: '2026-2027', van: '2027-03-01', tot: '2027-04-22' }, { nr: 3, jaar: '2026-2027', van: '2027-05-10', tot: '2027-07-03' },
    { nr: 4, jaar: '2027-2028', van: '2027-08-30', tot: '2027-11-06' }, { nr: 5, jaar: '2027-2028', van: '2027-11-08', tot: '2028-01-29' }, { nr: 6, jaar: '2027-2028', van: '2028-01-31', tot: '2028-04-15' }, { nr: 7, jaar: '2027-2028', van: '2028-04-17', tot: '2028-07-08' }
  ];
  /* zoveel echte clubs passen er hoogstens in een divisie */
  function maxDivisie(seizoen){ return (seizoen || 1) >= 2 ? 14 : 16; }
  var EXTRAMEER = [], SEIZOENKLAAR = {}; SEIZOENEN.forEach(function(s){ SEIZOENKLAAR[s.nr] = s.tot; });
  /* (v739) het beoordelingsgesprek van de manager (burgerschap). Na elk toernooi scoort de leerling zichzelf op zes
     onderdelen (1 tot 4), ziet wat het spel zelf zag en kiest een leerdoel. Een gesprek staat drie weken open. */
  var GESPREK_DELEN = [
    ['deal', 'Onderhandelen en afspraken', 'Ik onderhandel netjes en kom mijn afspraken met andere clubs na.'],
    ['eerlijk', 'Eerlijk spel', 'Ik houd me aan de regels en speel eerlijk, ook als niemand kijkt.'],
    ['geld', 'Omgaan met geld', 'Ik denk na voordat ik munten uitgeef en spaar voor wat ik echt wil.'],
    ['verlies', 'Winst en verlies', 'Ik blijf sportief, of ik nu win of verlies.'],
    ['online', 'Gedrag online', 'Ik ben online net zo vriendelijk als in het lokaal.'],
    ['samen', 'Samen spelen', 'Ik help anderen en speel met de klas, niet alleen voor mezelf.']
  ];
  var GESPREK_SCHAAL = ['', 'nog niet', 'soms', 'meestal', 'altijd'];
  var GESPREKKEN = [
    { id: 'g-2026-12-klassenbeker', titel: 'Na de Klassenbeker', vanaf: '2026-12-18T10:30:00+01:00' },
    { id: 'g-2027-01-kerstbeker', titel: 'Na de Kerstbeker', vanaf: '2027-01-04T08:00:00+01:00' },
    { id: 'g-2027-02-seizoen', titel: 'Na seizoen 1', vanaf: '2027-03-08T08:00:00+01:00' }, /* een week na de start: op 1 maart staat de jeugddag bovenaan */
    { id: 'g-2027-05-seizoen', titel: 'Na seizoen 2', vanaf: '2027-05-10T08:00:00+02:00' },
    { id: 'g-2027-07-seizoen', titel: 'Na seizoen 3', vanaf: '2027-08-30T08:00:00+02:00' }
  ];
  /* rem tegen doorklikken: is dit een echte zin van minstens min woorden? Leeg is goed. */
  function gesprekZin(tekst, min){
    var t = String(tekst || '').replace(/\s+/g, ' ').trim();
    var w = t.toLowerCase().split(' ').filter(function(x){ return /[a-zà-ÿ]{2,}/.test(x) && /[aeiouyà-ÿ]/.test(x); });
    var uniek = w.filter(function(x, i){ return w.indexOf(x) === i; });
    if (w.length < min) return 'Schrijf een hele zin van minstens ' + min + ' woorden.';
    if (/(.)\1{3,}/.test(t) || uniek.length < Math.min(min, 4)) return 'Schrijf een echte zin in je eigen woorden.';
    if (t.toLowerCase().replace(/[^a-z0-9]/g, '').indexOf('ikspaareerst500muntenvoordatikeenspelerkoop') >= 0) return 'Dat is het voorbeeld. Schrijf je eigen doel.';
    return '';
  }
  function gesprekNu(nu){
    var uit = null;
    GESPREKKEN.forEach(function(g){ var t = Date.parse(g.vanaf); if (nu >= t && nu < t + 21 * 864e5) uit = g; });
    return uit;
  }
  /* ---------- (2.0) het updateschema ----------
     Clubbaas 2.0 komt in vier updates. De code staat al klaar; een onderdeel gaat vanzelf aan op t. updateAan(id) zegt of het zover is,
     op de server en op de pagina. In beheer kan een update eerder aan, uit of naar een andere dag (lg.inst.updates, doorgegeven met zetUpdates).
     Iedereen ziet het schema op leermiddelen/clubbaas-updates.html. Teksten: gewoon Nederlands, voor leerlingen. */
  var UPDATES = [
    { id: '2.0', t: Date.UTC(2026, 11, 22, 15), naam: 'Sterker en sneller', kort: 'Betere vragen, een vloeiende herhaling en een nieuwe agenda.', punten: [
      ['\u2753', 'Vragen die blijven hangen', 'Had je een vraag fout, dan komt hij na twee dagen en na een week nog eens terug. Weet je het echt niet? Kies dan Ik weet het niet en lees de uitleg.'],
      ['\u2705', 'Klaar voor vandaag', 'Wat nu? laat zien wat je vandaag moet doen. Is alles af, dan ben je klaar. De rest is extra.'],
      ['\u26BD', 'Vloeiende herhaling', 'De wedstrijd loopt soepeler, ook op een oudere laptop, en het stadion is scherper.'],
      ['\uD83D\uDCC5', 'Een agenda voor het hele schooljaar', 'Je ziet je volgende wedstrijden, alle competities van dit schooljaar en de vakanties. Blader vooruit tot de zomer.'],
      ['\uD83C\uDFC6', 'Vier competities per schooljaar', 'Vanaf seizoen 2 heeft een divisie hoogstens 14 clubs en duurt een competitie korter. Dit schooljaar volgen er nog twee, volgend schooljaar zijn het er vier. In de stand zie je wat dat voor jouw plek betekent.'],
      ['\uD83C\uDFAF', 'Al je doelen bij elkaar', 'Bij de vragen staan je doelen in een kaart. Je kunt een vraag ook laten voorlezen.']] },
    { id: '2.0.1', t: Date.UTC(2027, 0, 3, 23), naam: 'Pupil van de week', kort: 'Elke week komt er een groot talent onder de hamer.', punten: [
      ['\u2B50', 'Elke week een nieuw talent', 'Van maandag tot vrijdag 12.00 uur kunnen clubs uit divisie 1, 2 en 3 bieden. De eerste pupil komt op maandag 4 januari.'],
      ['\uD83E\uDD2B', 'E\u00E9n geheim bod', 'Je biedt \u00E9\u00E9n keer, minstens 150 munten, en niemand ziet hoeveel. Het hoogste bod wint. Win je niet, dan krijg je je munten terug.'],
      ['\uD83D\uDCC8', 'Hij groeit als hij speelt', 'De pupil begint met kwaliteit 60 tot 65 en kan doorgroeien tot 78 of hoger. Dan moet je hem wel laten spelen.']] },
    { id: '2.1', t: Date.UTC(2027, 0, 8, 13), naam: 'Stadion en Clubatelier in 3D', kort: 'Draai je stadion rond, ontwerp je tenue in 3D en teken je eigen embleem.', punten: [
      ['\uD83C\uDFDF\uFE0F', 'Je stadion in 3D', 'Draai je stadion rond en bekijk alvast het volgende niveau. Kijk je een wedstrijd terug? Dan zie je ook het stadion van de thuisclub.'],
      ['\uD83D\uDC55', 'Je tenue op het podium', 'Draai je tenue rond en tik aan wat je wilt veranderen. Je vindt het Clubatelier bij Club.'],
      ['\uD83D\uDEE1\uFE0F', 'Maak je eigen embleem', 'Kies een vorm, symbolen en een lint, en schuif alles op zijn plek. Je oude logo blijft van jou.'],
      ['\uD83C\uDFA8', 'Nieuwe patronen en ontwerpen', 'Achttien nieuwe patronen, van Delfts blauw tot hoogtelijnen. Of kies een compleet ontwerp in je eigen kleuren. Zes ontwerpen bewaar je gratis.'],
      ['\uD83D\uDDFA\uFE0F', 'Je club op de kaart', 'Kies een plaats voor je club. Je ziet alle stadions op de kaart van Nederland. Ontwerp je eigen spelersbus in 3D en laat hem rijden.'],
      ['\uD83C\uDFA5', 'Goals van dichtbij', 'De herhaling van een goal zie je van achter het doel.'],
      ['\uD83D\uDCBA', 'Stoelen en verbouwing', 'Kies gratis een patroon voor je stoelen. En reken uit na hoeveel thuiswedstrijden je een groter stadion terugverdient.']] },
    { id: '2.2', t: Date.UTC(2027, 0, 12, 7), naam: 'Nieuwe transfermarkt, krant en agenda', kort: 'Een nieuwe transfermarkt, een echte krant, een duidelijke stand en een rustiger clubhuis.', punten: [
      ['\uD83D\uDED2', 'Een nieuwe transfermarkt', 'Zet een speler naast je eigen elftal en zie wat hij oplevert en kost. Is de markt dicht, dan maak je een plan om voor te sparen.'],
      ['\uD83D\uDC55', 'Welkom in het stadion', 'Een nieuwe speler komt door de tunnel het stadion in en krijgt zijn shirt. Elke speler heeft een vast rugnummer.'],
      ['\u2B50', 'Spelerskaarten om te sparen', 'Elke speler heeft een eigen kaart: brons, zilver, goud of ster. Wordt hij beter, dan wordt zijn kaart dat ook.'],
      ['\uD83D\uDCF0', 'Een echte krant', 'De Clubbaas Courant heeft vier pagina\u2019s die je omslaat. Soms vertelt de bal het verslag, soms Opa en Noor op de tribune. Met strip, puzzels en een mop.'],
      ['\uD83C\uDFC6', 'De competitie in \u00E9\u00E9n oogopslag', 'Je ziet je plek, de vorm van elke club en waar je nog voor speelt. Alle rondes staan in \u00E9\u00E9n balk.'],
      ['\uD83D\uDCC5', 'Een nieuwe agenda', 'Vandaag staat groot in beeld, met de hele week ernaast. Bovenaan zie je het hele schooljaar.'],
      ['\uD83D\uDCF8', 'De elftalfoto', 'Zet je basiself op de foto voor je eigen tribune. Bewaar hem of print hem. Je vindt hem bij Opstelling.'],
      ['\uD83D\uDCAA', 'Wat kan ik al?', 'Bij Vragen zie je per vak wat al goed gaat. Met Oefen dit ga je meteen verder met een onderdeel.'],
      ['\uD83D\uDD0D', 'Waarom deze uitslag?', 'Je ziet de belangrijkste oorzaken en wat je kunt doen. Speel de wedstrijd nog twintig keer en ontdek hoeveel geluk meespeelde.'],
      ['\uD83C\uDFE0', 'Een rustig clubhuis', 'Alleen wat je nu nodig hebt, met nieuwe iconen. Bouwen doe je op een eigen scherm bij Team.'],
      ['\uD83D\uDD20', 'Grotere letters', 'E\u00E9n schakelaar voor vragen, uitleg, de krant en vensters. Je vindt hem bij Zo werkt het.'],
      ['\uD83C\uDFC5', 'Eregalerij en vorige keer', 'Je beste elf aller tijden, ook met spelers die al weg zijn. En je ziet hoe het de vorige keer ging tegen deze club.']] },
    /* gaat open met de aankondiging (LENTE.aank); verzet of stopt de docent het toernooi in beheer, dan verschuift deze regel mee (updateT) */
    /* 2.2.1 was ooit het Clubatelier: dat nummer blijft leeg, anders pakt hij een oude instelling uit beheer */
    { id: '2.2.2', t: Date.UTC(2027, 1, 12, 11), naam: 'Lentebeker', kort: 'Een toernooi in de voorjaarsvakantie, voor alle clubs uit alle divisies.', punten: [
      ['\uD83C\uDFC6', 'Twee bekers', 'Word je eerste of tweede in je poule, dan speel je om de Lentebeker. Word je derde of vierde, dan speel je om de Zilveren Lentebeker.'],
      ['\uD83D\uDCC5', 'Loting met de hele klas', 'De loting zie je op het digibord. Daarna zijn er drie rondes in de poules, en dan is het winnen of eruit. Ook de finale kijk je samen.'],
      ['\uD83D\uDCAA', 'Iedereen is fit', 'Je hoeft in de vakantie niets te doen: je club speelt vanzelf. Moeheid, blessures en schorsingen tellen niet mee.']] },
    { id: '2.3', t: Date.UTC(2027, 1, 28, 23), naam: 'Seizoen 2', kort: 'Je hele club in 3D, een prijzenkast, een jeugddag en tactiek die er echt toe doet.', punten: [
      ['\uD83C\uDFDF\uFE0F', 'Je hele club in 3D', 'Draai je stadion, je velden en je gebouwen rond. Tik op een gebouw en je bent er. Alles groeit mee met je club.'],
      ['\uD83C\uDFC6', 'Je prijzenkast in 3D', 'Al je bekers en titels achter glas. Pak er een op, draai hem rond en kijk de finale terug.'],
      ['\uD83E\uDDF1', 'Bouwen op één scherm', 'Je ziet wat je nu hebt en wat je straks krijgt. Bouwen kan ook vanuit je club in 3D.'],
      ['\uD83C\uDFC5', 'Een nieuwe erelijst', 'Je prijzenkast staat bovenaan, en je ziet welke prestatie je bijna hebt gehaald.'],
      ['\uD83D\uDCE3', 'Een spandoek en een sjaal', 'Ontwerp ze gratis in het Clubatelier, met je eigen tekst. Je tegenstanders zien ze in de intro als jij thuis speelt.'],
      ['\uD83D\uDC51', 'De huldiging', 'Win je een beker of word je kampioen, dan staat je elftal op het podium in je eigen stadion. Ook op het digibord.'],
      ['\u2B50', 'Jeugddag', 'Vier talenten melden zich. Jij kiest er twee, en je keuze staat in de krant.'],
      ['\uD83C\uDF31', 'Volg een talent', 'Kies een talent. Hij groeit als eerste van je goede antwoorden, en je ziet zijn eerste wedstrijd en eerste goal terug.'],
      ['\uD83C\uDFAC', 'Jouw seizoen', 'Een kort filmpje over je seizoen, met daarna drie rekenvragen over je eigen cijfers. Het staat klaar zodra een seizoen voorbij is.'],
      ['\uD83D\uDCAA', 'Elke speler is anders', 'Elke speler krijgt zes eigen waardes, zoals snelheid, schieten en passen. Ze tellen echt mee in de wedstrijd. Kies spelers die bij je plan passen.'],
      ['\u2699\uFE0F', 'Gevaarlijker middenveld', 'Middenvelders komen vaker voor het doel en scoren meer.'],
      ['\u26A1', 'Snelheid en schieten tellen zwaarder', 'Met de training Snelheid komen je spelers vaker langs een tegenstander. Met Schieten heeft elk schot van je ploeg meer kans.'],
      ['\u26BD', 'Echtere aanvallen', 'Bij een hoekschop lopen de koppers mee naar voren. Er komen meer voorzetten en minder goals van ver, en bij een steekbal komt de keeper zijn doel uit.'],
      ['\u23F1\uFE0F', 'Wie achter staat, zet aan', 'In de laatste tien minuten krijgt een ploeg die achter staat iets betere kansen.'],
      ['\uD83D\uDCA4', 'Moeheid per minuut', 'Verander je in de rust of na een uur van tactiek, dan telt dat mee voor hoe moe je spelers worden.'],
      ['\uD83E\uDDE9', 'Elk plan heeft een zwakke plek', 'Vol gas is sterk tegen In balans en Balbezit. Counteren en Bus parkeren zijn sterk tegen Vol gas. En Balbezit is sterk tegen Counteren en Bus parkeren.'],
      ['\uD83D\uDCD6', 'Het tactiekboek', 'Alle plannen, keuzes en opstellingen uitgelegd. Zoek op welk plan helpt tegen je tegenstander.'],
      ['\uD83D\uDCCB', 'Je opstelling telt mee', 'Elke opstelling is ergens sterk en ergens zwak. Kijk wat je tegenstander speelt en kies slim.'],
      ['\uD83E\uDD1D', 'Eerlijkere hulp', 'Loopt je club achter? Dan telt je training nu ook mee. Je krijgt korting op de markt en je zwakste speler groeit door goede antwoorden.'],
      ['\uD83D\uDDFA\uFE0F', 'Aardrijkskunde zonder topografie', 'Landen en hoofdsteden oefen je alleen nog bij Topografie. Bij Aardrijkskunde krijg je vragen over rivieren, bergen, klimaat en bevolking.']] },
    { id: '2.4', t: Date.UTC(2027, 4, 9, 22), naam: 'Seizoen 3', kort: 'Het Elftal van het jaar, tussenstappen bij je seizoensdoel en een clubboek om te bewaren.', punten: [
      ['\uD83C\uDFC5', 'Elftal van het jaar', 'In juni stem je op de beste spelers van alle divisies. De elf winnaars zie je samen op het digibord.'],
      ['\uD83E\uDDED', 'Tussenstappen', 'Bij je seizoensdoel horen drie stappen met munten. Wat je haalt, raak je niet meer kwijt.'],
      ['\uD83D\uDCA1', 'Tip van je docent', 'Je docent kan een onderwerp klaarzetten, bijvoorbeeld voor een toets. Je vindt het bij Vragen en meedoen mag.'],
      ['\uD83D\uDCD6', 'Je clubboek', 'Na seizoen 3 krijg je een boek van je schooljaar, met je mooiste wedstrijd en je beste elf. Je kunt het printen.']] }
  ], UPDATEINST = {};
  function zetUpdates(x){ UPDATEINST = x && typeof x === 'object' ? x : {}; }
  /* wanneer een update opengaat: de dag uit het schema of die uit beheer; Infinity als hij uit staat */
  function updateT(id){
    var u = UPDATES.filter(function(x){ return x.id === id; })[0], i = UPDATEINST[id] || {}; if (!u) return Infinity;
    if (id === '2.2.2') return lenteT('aank');   /* de regel volgt het toernooi en heeft geen eigen schakelaar */
    return i.uit ? Infinity : i.aan ? 0 : i.t > 0 ? i.t : u.t;
  }
  function updateAan(id, t){ return (t == null ? Date.now() : t) >= updateT(id); }
  /* (v794) de trailer over de komende updates: vanzelf bij het openen vanaf maandag 4 januari 2027 om 08.00 uur, tot het stadion in 3D er is.
     Hij noemt de datums van deze updates en van de Lentebeker. Verschuift er een in beheer, dan klopt hij niet meer en blijft hij weg */
  var TRAILER = { van: Date.UTC(2027, 0, 4, 7), tot: Date.UTC(2027, 0, 8, 13), bij: ['2.0.1', '2.1', '2.2', '2.3', '2.4'] };
  function trailerAan(t){
    t = t == null ? Date.now() : t;
    return t >= TRAILER.van && t < TRAILER.tot && TRAILER.bij.every(function(id){ var u = UPDATES.filter(function(x){ return x.id === id; })[0], w = updateT(id); return !!u && (w <= t || w === u.t); })
      /* (v804) de loting van de Lentebeker staat er ook in: uit of verzet, dan klopt de film niet */
      && lenteT('loting') === lokaal(LENTE.loting);
  }
  /* (v819) de tweede besloten film: seizoen 2 met de echte clubs. Open vanaf maandag 22 februari 08.00 uur. Dan is het voorjaarsvakantie, dus hij
     blijft staan tot en met de eerste schoolweek erna (vrijdag 5 maart 17.00 uur). In de film staan 1 maart en de Lentebeker: verzet de docent
     seizoen 2 of stopt de Lentebeker, dan blijft hij weg. Er is geen gewone versie: zonder film in beheer is er niets te zien */
  var FILM2 = { van: Date.UTC(2027, 1, 22, 7), tot: Date.UTC(2027, 2, 5, 16) };
  function film2Aan(t){
    t = t == null ? Date.now() : t; var u = UPDATES.filter(function(x){ return x.id === '2.3'; })[0], w = updateT('2.3');
    return t >= FILM2.van && t < FILM2.tot && !!u && (w <= t || w === u.t) && lenteT('loting') < Infinity;
  }
  /* (2.1) vier onderdelen kunnen los uit, ook als de update open is: beheer bewaart dat in lg.inst.updates.delen ({ goals: 0 } is uit), zodat het
     overal meereist waar het schema meegaat. Weet de pagina het (nog) niet, dan staan ze aan. De intro hoort niet bij een datum */
  var LOSDELEN = [['stadion', 'Stadion in 3D'], ['goals', 'Goals in 3D'], ['intro', 'Nieuwe wedstrijdintro'], ['atelier', 'Clubatelier'], ['doek', 'Spandoek en sjaal'], ['kaart', 'Clubs op de kaart']];
  function deelAan(id){ var d = UPDATEINST.delen; return !(d && d[id] === 0); }
  /* het Clubatelier hoort bij 2.1, samen met het 3D-stadion (keuze van de docent, 23 december 2026). Het kan in beheer ook los uit */
  function atelierOpen(t){ return updateAan('2.1', t) && deelAan('atelier'); }
  /* (2.3) het spandoek en de sjaal: in het Clubatelier, in je stadion en in de intro van je thuiswedstrijden. Kan in beheer los uit */
  function doekAan(t){ return updateAan('2.3', t) && deelAan('doek'); }
  /* (2.1, keuze van de docent) een plaats voor je club op de kaart van Nederland. Kan in beheer los uit */
  function landkaartAan(t){ return updateAan('2.1', t) && deelAan('kaart'); }
  /* (2.4) de tip van je docent: { vak, tp, deel, reden, van, tot }. Beheer bewaart hem in lg.inst.updates.tip, dus hij reist met het schema mee naar
     elke club. Hij vervalt vanzelf op tot (zondag om middernacht). Zonder tip: null */
  function tipNu(t){ var x = UPDATEINST.tip, nu = t == null ? Date.now() : t; return x && x.vak && nu < x.tot && updateAan('2.4', nu) ? x : null; }
  /* ---------- de aanloop naar seizoen 2 ----------
     Losse onderdelen met een eigen datum. hypeAan(id) zegt of het zover is, op de server en op de pagina. Beheer bewaart wijzigingen in
     lg.inst.updates.hype, dus ze reizen mee met het updateschema: { uit: 1 } zet alles uit, { trailer: { t } }, { trailer: { aan: 1 } } of
     { trailer: { uit: 1 } } geldt voor een onderdeel. eind: vanaf dan niet meer. kort: de regel op de roadmap (leeg: staat daar niet).
     na: gaat pas open als dit er is; de datum is dan het vroegste moment. Seizoen 1 kan namelijk al voor 20 februari klaar zijn.
     los: een nieuw scherm en geen show: alles uit (h.uit) geldt hier niet voor */
  var HYPE = [
    { id: 'scherm', los: 1, t: Date.UTC(2027, 1, 12, 11), naam: 'Opstelling: het veld bovenaan', kort: '' },
    { id: 'bord', los: 1, t: Date.UTC(2027, 1, 12, 11), naam: 'Digibord: rustiger', kort: '' },
    { id: 'trailer', t: Date.UTC(2027, 1, 1, 7), naam: 'Trailer', kort: 'De trailer van seizoen 2, met goals van seizoen 1.' },
    { id: 'titel', t: Date.UTC(2027, 0, 31, 23), eind: Date.UTC(2027, 1, 21, 23), naam: 'Titelstrijd in de krant', kort: 'Elke week lees je in de krant wie nog kampioen kan worden.' },
    { id: 'jeugd', t: Date.UTC(2027, 1, 8, 7), naam: 'Eerste blik op de jeugddag', kort: 'Een eerste blik op je vier talenten. Je ziet alleen hun positie.' },
    { id: 'slotdag', t: Date.UTC(2027, 1, 14, 23), na: 'de laatste speelronde', naam: 'Slotdag', kort: 'De laatste speelronde: de stand loopt mee met elke goal. Daarna de huldiging. Ook op het digibord.' },
    { id: 'indeling', t: Date.UTC(2027, 1, 14, 23), na: 'de seizoenswissel', naam: 'Indelingsshow', kort: 'De nieuwe indeling als show. Bij wie speel jij in seizoen 2?' },
    { id: 'opening', t: Date.UTC(2027, 1, 28, 23), naam: 'Opening en voorspelling', kort: 'Een speciale krant, en je voorspelt wie kampioen wordt van je divisie.' },
    { id: 'sier', t: Date.UTC(2027, 1, 28, 23), naam: 'Embleem en gouden rand', kort: '' },
    { id: 'ronde1', t: Date.UTC(2027, 2, 1, 23), naam: 'Eigen titel bij ronde 1', kort: '' }
  ];
  function hypeT(id){
    var u = HYPE.filter(function(x){ return x.id === id; })[0], h = UPDATEINST.hype || {}, i = h[id] || {}; if (!u || h.uit && !u.los) return Infinity;
    return i.uit ? Infinity : i.aan ? 0 : i.t > 0 ? i.t : u.t;
  }
  /* wat er bij een nieuw seizoen met je club gebeurt, precies zoals nieuwSeizoen op de server: voor de indelingsshow, de openingskrant en Zo werkt het */
  var WISSEL = { houd: 'je munten, je eigen spelers en alles wat je hebt gebouwd en getraind', nieuw: 'de punten, de stand en je seizoensdoel', huur: 'Een speler die je tot het eind van het seizoen huurt, gaat terug naar zijn club.' };
  /* het begin van de n-de speelronde na t */
  function rondeDag(t, n){ for (var i = 0; i < n && i < 80; i++) t = volgendeWedstrijd(t + 60000); return t; }
  /* de dag waarop een onderdeel te zien is. De slotdag en de nieuwe indeling (na) wachten op de laatste speelronde van seizoen 1:
     o = { seizoen, ronde, rondes, slot (die ronde is al gespeeld: het moment), nu }. De roadmap en Beheer laten zo dezelfde dag zien */
  function hypeDag(id, o){
    var u = HYPE.filter(function(x){ return x.id === id; })[0], t = hypeT(id), nu = o.nu == null ? Date.now() : o.nu;
    if (!u || !u.na || t === Infinity) return t;
    var laatste = o.slot || (o.seizoen === 1 && o.rondes ? rondeDag(nu, Math.max(0, o.rondes - (o.ronde || 0))) : 0);
    return laatste ? Math.max(t, laatste) : t;
  }
  function hypeAan(id, t){
    var u = HYPE.filter(function(x){ return x.id === id; })[0], nu = t == null ? Date.now() : t, i = (UPDATEINST.hype || {})[id] || {};
    return nu >= hypeT(id) && !(u && u.eind && !i.aan && nu >= Math.max(u.eind, hypeT(id) + 864e5));
  }
  /* de kampioen van vorig seizoen speelt met een gouden rand om zijn logo. ster.g is het seizoen waarin die rand geldt; de server zet dat erbij */
  var SEIZOENNU = 0;
  function zetSeizoenNu(n){ SEIZOENNU = +n || 0; }
  function randNu(ster){ return !!(ster && ster.g && ster.g === SEIZOENNU && hypeAan('sier')); }
  /* (2.1) de stoelen in het stadion: gratis. Effen is de gewone tribune en wordt niet bewaard */
  var STOELEN = [['effen', 'Effen'], ['strepen', 'Strepen'], ['twee', 'Twee kleuren']];
  function stoelenOk(x){ return x === 'strepen' || x === 'twee' ? x : ''; }
  function zetExtra(l){ EXTRAMEER = (Array.isArray(l) ? l : []).filter(function(s){ return /^\d{4}-\d\d-\d\d$/.test(s) && EXTRADAGEN.indexOf(s) < 0; }); }
  /* de speeldagen van de competitie na t, tot en met de dag tot */
  function speeldagenTot(t, tot){ var uit = [], x = t; for (var i = 0; i < 200; i++){ x = volgendeWedstrijd(x + 60000); if (dagVan(x) > tot) break; uit.push(dagVan(x)); } return uit; }
  /* zijn er na t meer speeldagen nodig dan er tot en met tot zijn: de dagen die erbij moeten. Eerst maandagen en woensdagen,
     pas daarna vrijdagen (dan is ook de Klassenbeker), gelijk verdeeld over de tijd die er nog is */
  function extraErbij(t, nodig, tot){
    var al = speeldagenTot(t, tot), kort = nodig - al.length, kand = [[], []], uit = [];
    if (kort <= 0) return uit;
    for (var d = Date.parse(dagVan(t) + 'T12:00:00Z') + DAG; new Date(d).toISOString().slice(0, 10) <= tot; d += DAG){
      var s = new Date(d).toISOString().slice(0, 10), wd = (new Date(d).getUTCDay() + 6) % 7;
      if (al.indexOf(s) >= 0 || lokaal(s + 'T12:00') < VANAF || vakantieVan(lokaal(s + 'T12:00'))) continue;
      if (wd === 0 || wd === 2) kand[0].push(s); else if (wd === 4) kand[1].push(s);
    }
    kand.forEach(function(k){ var n = Math.min(kort - uit.length, k.length); for (var j = 0; j < n; j++) uit.push(k[Math.min(k.length - 1, Math.floor((j + 0.5) * k.length / n))]); });
    return uit.sort();
  }
  function speeldagenRond(t, lijst){
    var d = new Date(t + verschil(t)), dag = (d.getUTCDay() + 6) % 7, uit = [];
    for (var w = -1; w <= 1; w++) (lijst || SPEELDAGEN).forEach(function(s){
      var x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dag + s[0] + 7 * w, s[1], s[2], 0);
      var anders = lijst === BEKERDAG && BEKERANDERS[new Date(x).toISOString().slice(0, 10)];
      if (anders) x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dag + s[0] + 7 * w, anders[0], anders[1], 0);
      uit.push(x - verschil(x));
    });
    /* de extra speeldagen van de competitie (EXTRADAGEN) die in de buurt van t liggen */
    if (!lijst) EXTRADAGEN.concat(EXTRAMEER).forEach(function(s){ var x = lokaal(s + 'T12:00'); if (Math.abs(x - t) < 9 * 864e5) uit.push(x); });
    return uit.sort(function(a, b){ return a - b; });
  }
  /* schoolvakanties zonder competitie en Klassenbeker: [eerste dag, eerste dag erna] in Nederlandse tijd.
     In de kerstvakantie speelt iedereen op de gewone speeldagen de Kerstbeker. */
  /* [eerste dag, de dag erna (die telt niet meer mee), soort]. Voorjaarsvakantie 2027: zaterdag 20 februari wordt nog gespeeld,
     de eerste speeldag daarna is dinsdag 2 maart */
  /* regio Noord; de meivakantie duurt op deze school twee weken. De zomer begint hier na de laatste speeldag van seizoen 3. */
  var VAKANTIES = [['2026-12-19', '2027-01-04', 'kerst'], ['2027-02-21', '2027-03-01', 'voorjaar'], ['2027-04-24', '2027-05-10', 'mei'], ['2027-07-04', '2027-08-30', 'zomer'],
    ['2027-10-16', '2027-10-25', 'herfst'], ['2027-12-25', '2028-01-10', 'kerst'], ['2028-02-19', '2028-02-28', 'voorjaar'], ['2028-04-29', '2028-05-15', 'mei'], ['2028-07-09', '2028-08-28', 'zomer']];
  function vakNaam(soort){ return ({ kerst: 'kerstvakantie', voorjaar: 'voorjaarsvakantie', mei: 'meivakantie', zomer: 'zomervakantie', herfst: 'herfstvakantie' })[soort] || 'vakantie'; }
  /* extra transferperiodes buiten het gewone venster: [van, tot, kopen vanaf] in Nederlandse tijd.
     Voor kopen vanaf kun je alleen kijken en verkopen; kopen en bieden kan daarna. */
  var MARKTEXTRA = [['2026-12-07T08:00', '2026-12-07T16:00', '2026-12-07T09:00'],
    /* (v780) de transferweek van 12 tot en met 19 januari 2027: de eerste dag alleen voor clubs met de inhaalregeling (vierde veld),
       daarna voor iedereen, met elke dag nieuwe spelers. Hij vervangt het venster halverwege het seizoen (MIDDENWEG). */
    ['2027-01-13T08:00', '2027-01-19T16:00', '', '2027-01-12T08:00']];
  /* in deze periode (dagen, Nederlandse tijd) gaat de markt halverwege het seizoen niet open: een extra transferperiode vervangt hem */
  var MIDDENWEG = [['2027-01-12', '2027-02-01']];
  function middenWeg(t){ var d = dagVan(t); return MIDDENWEG.some(function(v){ return d >= v[0] && d < v[1]; }); }
  /* de extra transferperiodes als tijden: { van, tot, inhaal } (inhaal = vanaf wanneer clubs met de inhaalregeling er al in mogen, of 0) */
  function extraLijst(){ return MARKTEXTRA.map(function(e){ return { van: lokaal(e[0]), tot: lokaal(e[1]), inhaal: e[3] ? lokaal(e[3]) : 0 }; }); }
  function lokaal(s){ var x = Date.parse(s + ':00Z'); return x - verschil(x); }
  /* de loting van de Kerstbeker: een week voor de vakantie om 0.00, tenzij hier een ander moment staat (Nederlandse tijd) */
  var KERSTLOTING = { '2026-12-19': '2026-12-11T12:00' };
  function kerstLoting(v){ return lokaal(KERSTLOTING[v[0]] || new Date(Date.parse(v[0] + 'T00:00:00Z') - 7 * 864e5).toISOString().slice(0, 10) + 'T00:00'); }
  /* de Lentebeker in de voorjaarsvakantie (server/clubbaas-lente.js). Alle tijden in Nederlandse tijd; de poules beginnen op start, of later als
     seizoen 1 dan nog loopt. aank: vanaf dan kondigt het spel hem aan. Beheer bewaart wijzigingen in lg.inst.updates.lente: { uit: 1 }, { loting: ms }
     of { finale: ms }, dus ze reizen mee met het updateschema */
  var LENTE = { id: '2027', aank: '2027-02-12T12:00', loting: '2027-02-19T12:00', start: '2027-02-20', finale: '2027-03-01T12:00', min: 8 };
  function lenteT(wat){
    var i = UPDATEINST.lente || {}; if (i.uit) return Infinity;
    return wat === 'aank' ? Math.min(lokaal(LENTE.aank), (i.loting || lokaal(LENTE.loting)) - DAG) : i[wat] || lokaal(LENTE[wat]);
  }
  /* is er op moment t iets van de Lentebeker te zien? Van de aankondiging tot drie weken na de finale */
  function lenteAan(t){ t = t == null ? Date.now() : t; var a = lenteT('aank'); return t >= a && t < lenteT('finale') + 21 * DAG; }
  /* (2.4) het Elftal van het jaar (server/clubbaas-elfjaar.js), in Nederlandse tijd. peil: tot dan tellen de cijfers. open en dicht: de stembus. les: vanaf dan
     de onthulling op het digibord. thuis: dan ziet iedereen hem, vanzelf. tot: het einde van het schooljaar. Beheer bewaart wijzigingen in
     lg.inst.updates.elfjaar: { uit: sinds wanneer } of een eigen tijd per moment. Zonder update 2.4 is er geen verkiezing */
  var ELFJAAR = { id: '2027', jaar: '2026-2027', seizoenen: [1, 2, 3], peil: '2027-05-29T12:30', open: '2027-06-02T08:00', dicht: '2027-06-11T16:00', les: '2027-06-14T08:00', thuis: '2027-06-18T16:00', tot: '2027-07-04T00:00' };
  /* de tijden zoals ze gelden, of het nu aan of uit staat. Gaat update 2.4 pas open na de cijfers, dan tellen die tot dat moment, en schuiven stembus en onthulling
     zo nodig hele weken door (week): er is altijd een echte stemming. laat: de onthulling valt dan na het schooljaar, dus er is geen verkiezing */
  function elfPlan(eigen){
    var i = eigen || UPDATEINST.elfjaar || {}, u = updateT('2.4'), T = {}, n = 0; ['peil', 'open', 'dicht', 'les', 'thuis', 'tot'].forEach(function(w){ T[w] = i[w] || lokaal(ELFJAAR[w]); });
    if (u < Infinity && u > T.peil){ n = Math.max(0, Math.ceil((u + DAG / 2 - T.open) / (7 * DAG))); T.peil = u; ['open', 'dicht', 'les', 'thuis'].forEach(function(w){ T[w] += n * 7 * DAG; }); }
    return { t: T, week: n, laat: T.thuis >= T.tot };
  }
  /* Infinity: het staat uit, hier of met update 2.4 */
  function elfT(wat){ if ((UPDATEINST.elfjaar || {}).uit || updateT('2.4') === Infinity) return Infinity; var p = elfPlan(); return p.laat ? Infinity : p.t[wat]; }
  function extraVenster(t){ for (var i = 0; i < MARKTEXTRA.length; i++){ var a = lokaal(MARKTEXTRA[i][0]), b = lokaal(MARKTEXTRA[i][1]); if (t >= a && t < b) return [a, b]; } return null; }
  /* nog niet kopen: { t, uur } als t in een extra transferperiode voor het koopmoment valt, anders null */
  function koopVanaf(t){ for (var i = 0; i < MARKTEXTRA.length; i++){ var e = MARKTEXTRA[i]; if (!e[2]) continue; var a = lokaal(e[0]), k = lokaal(e[2]); if (t >= a && t < k) return { t: k, uur: String(+e[2].slice(11, 13)) + '.' + e[2].slice(14, 16) }; } return null; }
  function volgendExtra(t){ var x = 0; MARKTEXTRA.forEach(function(e){ var a = lokaal(e[0]); if (a > t && (!x || a < x)) x = a; }); return x; }
  function vakantieVan(t){ var d = dagVan(t); return VAKANTIES.filter(function(v){ return d >= v[0] && d < v[1]; })[0] || null; }
  /* (v717) de vakantie die net voorbij is: vanaf de eerste schooldag erna, REGELS.welkomDagen lang. Voor het welkom-terugvenster
     en het bijstellen van je seizoensdoel. */
  function welkomNa(t){
    var d = dagVan(t);
    var v = VAKANTIES.filter(function(x){ var tot = new Date(Date.parse(x[1] + 'T12:00:00Z') + (REGELS.welkomDagen || 10) * DAG).toISOString().slice(0, 10); return d >= x[1] && d < tot; })[0];
    return v ? { id: v[2] + ':' + v[1], naam: v[2], van: v[0], tot: v[1], eind: new Date(Date.parse(v[1] + 'T12:00:00Z') + ((REGELS.welkomDagen || 10) - 1) * DAG).toISOString().slice(0, 10) } : null;
  }
  function volgendeRuw(t){ return speeldagenRond(t).filter(function(x){ return x > t; })[0]; }
  /* de eerstvolgende wedstrijd na t (niet in een vakantie), en de wedstrijd daarna */
  /* (2.0) tussen twee seizoenen ligt de competitie stil: voor VANAF (het begin van het lopende seizoen) is er geen speeldag. De server zet hem
     per seizoen en geeft hem mee als liga.vanaf. Een seizoen dat nog niet in SEIZOENEN staat, begint pas na de zomer. */
  var VANAF = 0;
  function zetVanaf(t){ VANAF = t > 0 && isFinite(t) ? t : 0; }
  function seizoenVanaf(nr){
    var s = SEIZOENEN.filter(function(x){ return x.nr === nr; })[0], l = SEIZOENEN[SEIZOENEN.length - 1];
    if (s) return nr > 1 ? lokaal(s.van + 'T00:00') : 0;
    return nr > l.nr && Date.now() > lokaal(l.tot + 'T00:00') - 30 * DAG ? lokaal('2028-08-28T00:00') : 0;
  }
  function volgendeWedstrijd(t){ var x = Math.max(t, VANAF - 1); for (var i = 0; i < 40; i++){ x = volgendeRuw(x); if (!vakantieVan(x)) return x; } return x; }
  /* de speeldagen van de Kerstbeker: de gewone speeldagen in de vakantie */
  function kerstDagen(v){
    var uit = [], x = Date.parse(v[0] + 'T00:00:00Z') - 2 * DAG;
    for (var i = 0; i < 30; i++){ x = volgendeRuw(x); if (dagVan(x) >= v[1]) break; if (dagVan(x) >= v[0]) uit.push(x); }
    return uit;
  }
  function volgendeKerst(t){ var x = t; for (var i = 0; i < 80; i++){ x = volgendeRuw(x); var v = vakantieVan(x); if (v && v[2] === 'kerst') return x; } return null; }
  function kerstNetGeweest(t){ return speeldagenRond(t).some(function(x){ var v = vakantieVan(x); return x <= t + 60000 && x > t - 3 * UUR && v && v[2] === 'kerst'; }); }
  function daarna(t){ return volgendeWedstrijd(volgendeWedstrijd(t) + 60000); }
  /* net als de competitie wacht de beker op het begin van het seizoen (VANAF). Zonder die grens begon de beker van seizoen 2
     op vrijdag 19 februari, een dag na de seizoenswissel */
  function volgendeBeker(t){
    t = Math.max(t, VANAF - 1);
    var x = speeldagenRond(t, BEKERDAG).filter(function(y){ return y > t; })[0];
    for (var i = 0; i < 12 && (!bekerWeek(x) || vakantieVan(x)); i++) x = speeldagenRond(x + 60000, BEKERDAG).filter(function(y){ return y > x; })[0];
    return x;
  }
  /* is er rond t een bekerronde geweest (een vrijdag in een bekerweek)? */
  function bekerNetGeweest(t){ return speeldagenRond(t, BEKERDAG).some(function(x){ return x <= t + 60000 && x > t - 3 * UUR && x >= VANAF && bekerWeek(x) && !vakantieVan(x); }); }
  /* de Supercup: de eerste vrijdag om 12.00 (niet in een vakantie) na t */
  function volgendeVrijdag(t){ var x = t; for (var i = 0; i < 12; i++){ x = speeldagenRond(x, BEKERDAG).filter(function(y){ return y > x; })[0]; if (!vakantieVan(x)) return x; } return x; }
  /* is er rond t een speelmoment geweest (voor het alarm: hoogstens drie uur geleden)? */
  function netGeweest(t, lijst){ return speeldagenRond(t, lijst).some(function(x){ return x <= t + 60000 && x > t - 3 * UUR && (lijst || !vakantieVan(x)); }); }
  /* de naam van een bekerronde, naar het aantal clubs dat nog meedoet */
  /* nr: het rondenummer vanaf 0. Boven 32 clubs heten de rondes eerste, tweede, derde ronde (de rondes met meer clubs komen altijd eerst) */
  function bekerRonde(clubs, nr){ return clubs <= 2 ? 'finale' : clubs <= 4 ? 'halve finale' : clubs <= 8 ? 'kwartfinale' : clubs <= 16 ? 'achtste finale' : clubs <= 32 ? 'zestiende finale' : (['eerste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde'][nr | 0] || 'eerste') + ' ronde'; }

  /* ---------- de regels ---------- */
  var REGELS = {
    perDivisie: 8,                      /* zoveel clubs speelt een divisie minstens (computerclubs vullen aan) */
    maxDivisie: 16, verhuisPremie: 150, /* zoveel echte clubs passen er hoogstens in een divisie in seizoen 1 (daarna 14: C.maxDivisie); munten voor wie bij de nieuwe indeling doorschuift */
    rondes: 14,                         /* speelrondes per seizoen bij 8 clubs; de liga rekent het echte aantal uit */
    promotie: 2,                        /* zoveel gaan er omhoog en omlaag */
    doelOpenTot: '2026-12-12',          /* (v609) tot en met deze dag mag elke club zijn doel nog kiezen of wijzigen, ook na speelronde doelTot */
    doelKan: function(gespeeld, t){ return (gespeeld || 0) < REGELS.doelTot || (!!REGELS.doelOpenTot && dagVan(t) <= REGELS.doelOpenTot); },
    doelTot: 3,                         /* je seizoensdoel kiezen of wijzigen kan tot en met deze speelronde */
    dagMax: 300,                        /* munten per dag uit vragen */
    dagMinimum: 150,
    /* derby: een wedstrijd tegen je zelfgekozen aartsrivaal; de winnaar krijgt extra munten */
    derbyBonus: 100, derbyGelijk: 40, derbyBeker: 50, rivaalWachten: 7, oefenPerDag: 2,
    /* voorspellingen: munten per goede voorspelling, en extra als alles goed is */
    voorspelGoed: 10, voorspelAlles: 40, kerstPoule: 25, kampVsp: 100, /* de voorspelling wie kampioen wordt (seizoen 2) */ gesprekMunten: 100,
    /* jeugdopleiding: talenten per seizoen, en na zoveel gespeelde wedstrijden een punt kwaliteit erbij */
    jeugdPerSeizoen: 2, jeugdGroeiPer: 2,
    /* talenten groeien ook door goede antwoorden: na zoveel goede antwoorden een punt erbij voor het talent dat het verst van zijn plafond is */
    jeugdVraagPer: 6,
    /* supporters: zoveel bij de start; na een wedstrijd erbij of eraf (procent), nooit minder dan fansMin */
    fansStart: 800, fansMin: 300, fansMax: 60000, fansNa: { w: 6, g: 1, v: -4 }, fansDerby: 5,                    /* wie op een dag minder verdient (of niet speelt), wordt de dag erna aangevuld tot hier */
    inhaalDagen: 14,                    /* hoogstens zoveel dagen terug */
    perGoed: [0, 8, 10, 14, 18],        /* munten per goed antwoord, per niveau (1 bb .. 4 vwo): een hoger niveau loont */
    versnelPer: [0, 8, 10, 13, 16],     /* zoveel minuten haalt een goed antwoord van je training of bouw af, per niveau */
    openKans: [0, 0, 0.15, 0.4, 0.65],  /* kans op een open vraag (zelf typen), per niveau, net als TYPEN.kans */
    openFactor: 1.5,                    /* een goede open vraag levert zoveel keer de munten op */
    foutWacht: [3, 10, 20, 30],         /* seconden wachten na 1, 2, 3, 4 of meer fouten op rij: gokken wordt traag */
    gezienMax: 200,
    /* trainingskamp: zoveel goede antwoorden op rij geven de hele selectie een dag herstel extra (een keer per dag) */
    kampReeks: 8, kampFit: 11,
    /* zwakke plek: een onderwerp met minstens zoveel fouten en minder dan 2 op de 3 goed; een oefenset van zoveel vragen met dubbele munten */
    zwakMin: 3, zwakSet: 5, zwakFactor: 2,
    /* leren: een vraag die je fout had komt later terug (herKans, pas na herNa andere vragen) en levert goed beantwoord
       herFactor keer zoveel op; af en toe (zwakKans) komt een vraag vanzelf uit je zwakste onderwerp van dat vak.
       Het weekdoel: weekDoelN goede antwoorden in een vak dat je zelf kiest (niet het vak dat je vorige week het meest
       deed) levert een keer weekDoelMunten op, bovenop het dagmaximum. */
    zwakKans: 0.25, herKans: 0.4, herNa: 3, herFactor: 1.5, misMax: 30,
    /* (2.0) een vraag die fout ging, moet drie keer goed: vandaag, en dan zoveel dagen later opnieuw. 'Ik weet het niet' mag
       weetNietMax keer op rij en geeft weetNietWacht seconden wachttijd */
    herDagen: [2, 7], weetNietMax: 3, weetNietWacht: 3, weekDoelN: 15, weekDoelMunten: 120,
    /* (v717) persoonlijke records: een nieuw weekrecord (meer goede antwoorden dan in je beste week tot nu toe, als die
       minstens recordMin was) levert een keer recordMunten op, bovenop het dagmaximum. Na een vakantie: een welkomstcadeau
       van welkomMunten, en in de eerste welkomDagen mag je je seizoensdoel een keer bijstellen. */
    recordMin: 10, recordMunten: 40, welkomMunten: 100, welkomDagen: 10,
    /* de krant: munten voor een goed beantwoorde leesvraag */
    leesGoed: 30, leesTwee: 15, leesTwee: 15,
    versnel: 10 * 60000,                /* (oud: tien minuten voor iedereen) */
    weekVakken: 5, weekBonus: 100,      /* weekbonus: in vijf verschillende vakken een vraag goed (server/vakregels.js) */
    startMunten: 250, startBeloning: 100,
    /* munten na een wedstrijd: winst, gelijk of verlies, plus per goal, plus de kaartverkoop thuis */
    wedstrijdMunten: function(u, goals, thuis, stadion){ return ({ w: 120, g: 70, v: 40 })[u] + 10 * goals + (thuis ? REGELS.recette(stadion) : 0); },
    /* extra munten per thuiswedstrijd in de competitie, per stadionniveau. Elke stap verdient zich in een seizoen
       (15 thuiswedstrijden) terug: de stap kost 300 * (n - 1) en levert 20 * (n - 1) per thuiswedstrijd meer op. */
    recette: function(n){ return [0, 20, 40, 80, 140, 220, 300, 400][Math.max(1, Math.min(7, n || 1))]; },
    /* het trainingscomplex: tot welk niveau je kunt trainen en hoeveel trainingen tegelijk */
    trainingMax: 12,                    /* (v724) het hoogste trainingsniveau: 11 en 12 alleen met complex niveau 6 */
    maxTraining: function(complex){ return complex >= 6 ? 12 : Math.min(10, 1 + 2 * complex); },
    trainingen: function(complex){ return complex >= 6 ? 4 : complex >= 4 ? 3 : complex >= 2 ? 2 : 1; },
    /* hoeveel spelers je selectie mag hebben: groeit met het trainingscomplex (20 tot 28) */
    selectieMax: function(complex){ return 18 + 2 * Math.max(1, Math.min(5, complex || 1)); },
    /* (v722) dure einddoelen om voor te sparen: stadion niveau 6 en 7 (meer plaatsen en kaartverkoop, geen extra thuisvoordeel)
       en complex niveau 6 (een vierde trainingsveld; de selectie blijft 28) */
    complexMax: 6, stadionMax: 7,
    /* (v722) salarissen: elke maandag (niet in een vakantie) een deel van de waarde van je selectie, nooit meer dan je hebt.
       Talenten en gehuurde spelers tellen niet mee. Vanaf salarisVanaf. */
    salaris: 0, salarisVanaf: '2027-01-04',   /* (v723) salarissen staan uit: de gebruiker wil ze nog niet. Zet salaris op 0.03 om ze aan te zetten */
    /* (v723) een groter stadion trekt meer nieuwe supporters bij een zege: per stadionniveau boven 1 een procentpunt erbij */
    fansStadion: 1,
    /* medische staf: spelers herstellen sneller hun fitheid. Niveau 1 is geen staf; je huurt hem meteen in, zonder wachten */
    medischMax: 4, medischHerstel: [1, 1, 1.2, 1.4, 1.6],
    /* blessures: kans per competitiewedstrijd dat een van je spelers geblesseerd raakt, hoeveel dagen, en hoeveel korter met de medische staf */
    blessureKans: 0.15, blessureDagen: [2, 6], medischBlessure: [1, 1, 0.8, 0.65, 0.5],
    /* (v604) de academie: een speler gaat academieDagen dagen weg en komt academiePlus beter terug. Het niveau bepaalt
       tot welke kwaliteit je een speler mag sturen; er kan een speler tegelijk heen */
    academieMax: 4, academieTot: [0, 60, 70, 80, 90], academieDagen: 7, academiePlus: 2, academiePrijs: 150,
    /* (v609) vanaf niveau 3 kunnen er twee spelers tegelijk heen */
    academiePlekken: function(n){ return (n || 1) >= 3 ? 2 : 1; },
    academie: function(n){ return { munten: [0, 0, 500, 1100, 1900][Math.max(1, Math.min(4, n))], tijd: 0 }; },
    academieNaam: function(n){ return ['', 'een oefenveld', 'een academie met een trainer', 'een academie met een fitnesszaal', 'een topacademie'][Math.max(1, Math.min(4, n))]; },
    medisch: function(n){ return { munten: [0, 0, 350, 700, 1200][Math.max(1, Math.min(4, n))], tijd: 0 }; },
    medischNaam: function(n){ return ['', 'geen medische staf', 'een fysiotherapeut', 'een fysio en een clubarts', 'een medisch centrum'][Math.max(1, Math.min(4, n))]; },
    training: function(n){ return { munten: Math.round((70 * (n - 1) + 4 * (n - 1) * (n - 1)) / 10) * 10, tijd: (n - 1) * 30 * 60000 }; },
    complex: function(n){ return { munten: n >= 6 ? 5000 : 500 * (n - 1), tijd: (n - 1) * 6 * UUR }; },
    stadion: function(n){ return { munten: n >= 7 ? 7000 : n === 6 ? 4000 : 400 * (n - 1), tijd: (n - 1) * 4 * UUR }; },
    plaatsen: function(n){ return [0, 1200, 3000, 6000, 12000, 25000, 40000, 60000][Math.max(1, Math.min(7, n))]; },
    tribune: function(n){ return ['', 'een kleine tribune', 'een tweede tribune', 'tribunes rondom', 'een overdekt stadion', 'een groot stadion met dak', 'een arena met een tweede ring', 'een arena voor 60.000 supporters'][Math.max(1, Math.min(7, n))]; },
    thuisVoordeel: function(n){ return 0.03 + 0.01 * Math.min(5, n); },
    /* fitheid: herstel per uur, en wat een wedstrijd kost (naar het druk zetten) */
    herstel: 0.45,                      /* tussen twee speeldagen (48 of 72 uur) komt er 22 of 32 bij */
    moe: { laag: 18, midden: 28, hoog: 40 },   /* wie altijd hoog druk zet, moet spelers laten rusten */
    selectieMin: 14,
    /* de Klassenbeker: munten per bekerwedstrijd (doorgaan of eruit, naar hoe ver je kwam), en voor de winnaar */
    bekerMunten: function(door, ronde, goals){ return (door ? 60 + 40 * ronde : 40) + 10 * goals; },
    bekerWinst: 500,
    /* de nummers twee en drie: de verliezer van de finale, en de winnaar van de troostfinale (de verliezers van de halve finale) */
    bekerZilver: 250, bekerBrons: 125,
    /* de Kerstbeker: munten per poulewedstrijd, en voor de winnaar */
    kerstMunten: function(u, goals){ return (u === 'w' ? 60 : u === 'g' ? 35 : 20) + 10 * goals; },
    kerstWinst: 750, kerstZilver: 375, kerstBrons: 190,
    /* de Lentebeker: de poules zoals bij de Kerstbeker. Daarna per wedstrijd, naar hoeveel rondes het nog is tot de finale (0): een finale is zo altijd
       evenveel waard. g is goud, z is de Zilveren Lentebeker. lenteVsp: zoveel poules mag je voorspellen */
    lenteMunten: function(k, door, nog, goals){ return (door ? (k === 'z' ? Math.max(40, 130 - 20 * nog) : Math.max(60, 260 - 40 * nog)) : k === 'z' ? 30 : 40) + 10 * goals; },
    lentePrijs: { g: [750, 375, 190], z: [300, 150, 75] }, lenteVsp: 5,
    /* de Supercup: kampioen van divisie 1 tegen de bekerwinnaar */
    superWinst: 300, superVerlies: 100,
    /* de play-offs na het seizoen: de nummers 3 en 4 van onderen tegen de nummers 3 en 4 van de divisie eronder */
    playoff: 2, playoffWinst: 150, playoffVerlies: 50,
    galaMunten: 150,                    /* het gala na het seizoen: zoveel munten per prijs voor de club van de winnaar */
    /* kaarten: kans per minuut per ploeg op een overtreding met een kaart (naar het druk zetten), de kans dat
       die meteen rood is, en na hoeveel gele kaarten in de competitie je een wedstrijd geschorst bent */
    kaartKans: { laag: 0.014, midden: 0.02, hoog: 0.03 }, directRood: 0.02, geelSchorsing: 5,
    naamWachten: 30,
    /* de scout: een rapport over de volgende tegenstander, en wat een beter scoutniveau kost (index = niveau) */
    scoutPrijs: 50, scoutNiveau: [0, 0, 250, 500, 900, 1500],                    /* zoveel dagen na een nieuwe clubnaam mag het pas weer */
    transferTot: 2,                     /* de transfermarkt is open tot en met speelronde 2 van een seizoen, en halverwege middenRondes speelrondes */
    middenRondes: 3,
    /* clubs die achter staan: wie tegen een sterkere ploeg (gemiddelde kwaliteit van de elf) wint of gelijkspeelt, krijgt
       per punt verschil extra munten (bij gelijk de helft) en bij winst extra supporters (procent) */
    underdogVanaf: 4, underdogPer: 15, underdogMax: 200, underdogFans: 4,
    /* inhaalgroei en marktkorting voor een club waarvan de elf zoveel onder het gemiddelde van de klasgenoten in de divisie zit:
       elke inhaalPer goede antwoorden een punt erbij voor de zwakste basisspeler (tot dat gemiddelde), en korting op de markt */
    achterstand: 3, inhaalPer: 8, marktKorting: 0.25,
    /* vanaf seizoen 2 telt ook de training mee, en niet meer de elf die toevallig opgesteld staat maar de beste elf van de selectie: een
       trainingsniveau (gemiddeld over de vijf trainingen) is evenveel waard als trainTelt punten kwaliteit */
    trainTelt: 3,
    /* het startpakket: wie vanaf dit seizoen met een club begint, krijgt spelers en trainingen op het niveau van de laagste divisie, met de elf
       onder punten lager. Seizoen 4 is het begin van schooljaar 2027-2028. Nooit beter dan kwMax en trMax */
    startPakket: { vanaf: 4, onder: 2, kwMax: 70, trMax: 5 },
    /* instaphulp voor een club die begint als zijn divisie al instapVanaf rondes gespeeld heeft: munten per gemiste ronde
       (hoogstens instapMax) en instapDagen dagen lang inhaalgroei per instapPer goede antwoorden in plaats van inhaalPer */
    instapVanaf: 3, instapPerRonde: 30, instapMax: 600, instapDagen: 7, instapPer: 4,
    /* de grootte van de markt groeit mee met het aantal clubs in de divisie */
    marktStart: function(clubs){ return Math.max(16, 2 * clubs); },          /* aan het begin van het seizoen, en de markt vult elke dag aan tot hier */
    marktPerDag: function(clubs){ return Math.max(3, Math.ceil(clubs / 2)); }, /* zoveel nieuwe spelers per dag zolang de markt open is */
    marktMidden: function(clubs){ return Math.max(8, clubs); },              /* zoveel nieuwe spelers als de markt halverwege opengaat */
    marktMax: function(clubs){ return Math.max(30, 3 * clubs); },           /* daarboven gaan de oudste spelers van de markt */
    marktTop: 75,                       /* eenmalig per divisie: van elke positie een speler van 75 of beter op de markt */
    /* (v780) de gewone markt volgt de divisie: van 3 onder tot 6 boven het teamgemiddelde (basiself) van de clubs in die divisie */
    marktOnder: 3, marktBoven: 6,
    /* (v780) een nieuwe speler onder de hamer: van 3 onder tot 10 boven dat gemiddelde */
    veilOnder: 3, veilBoven: 10,
    /* vaste kwaliteit voor nieuwe spelers op de markt, per divisie: [van, tot en met]. Andere divisies volgen het gemiddelde. */
    marktVast: {},                      /* (v780) leeg: elke divisie volgt nu het gemiddelde */
    veilKwLaag: 79,                     /* onder de hoogste divisie is een speler onder de hamer hoogstens 79 */
    /* veilingen: elke dag dat de markt open is een paar sterke spelers onder de hamer, tot 16.00 uur */
    tunePrijs: 150,
    veilPerDag: 2, docentKans: 0.25, veilStart: 0.6, veilStap: 10, veilEindUur: 16,
    vsMin: 10, vsMax: 3, vsUren: 24, huurTerugDagen: 7, bekerStadion: 4,    /* voorstellen aan klasgenoten: minstens 10 munten, hoogstens 3 tegelijk, een dag om te antwoorden */
    /* transfers tussen divisies (v665): de prijs ligt bij de waarde (kopen 70 tot 150 procent, huren 50 tot 200 procent van het
       gewone huurbedrag), per week hoogstens 1 keer een speler halen (kopen of huren) en 1 keer een speler laten gaan (verkopen of verhuren), en nooit
       twee keer dezelfde speler binnen vsVastDagen dagen; niet in de laatste 3 speelrondes,
       en naar een lagere divisie alleen wie hoogstens marktBoven boven het gemiddelde van die divisie zit */
    vsKruisKoop: [0.7, 1.5], vsKruisHuur: [0.5, 2], vsKruisMax: 1, vsKruisSlot: 3,
    vsVastDagen: 7, vsWeekMax: 2,       /* kopen van een klasgenoot: de speler kan daarna 7 dagen niet opnieuw verkocht worden, en een club doet hoogstens 2 van zulke transfers per week (kopen en verkopen samen). Huren valt hier buiten. */
    veilExtra: { "2026-12-07": { n: 4, min: 79, max: 85 } },   /* op deze dagen meer spelers onder de hamer, met een vaste kwaliteit */
    marktMaxKw: { "2026-12-07": 78 },   /* op deze dagen staat er niemand boven deze kwaliteit op de gewone markt */
    veilVerleng: 5,                     /* een bod in de laatste 5 minuten zet de klok weer op 5 minuten: niemand wint met een bod op de laatste seconde */
    verkoop: 0.8,                       /* verkopen levert 80% van de waarde op */
    volgMax: 12                         /* zoveel spelers op je volglijst */
  };
  var TRAINING = [
    { id: 'snelheid', naam: 'Snelheid', uit: 'sneller bij de bal, sterk over de vleugels', uit11: 'sneller bij de bal, vaker langs je tegenstander' },
    { id: 'schieten', naam: 'Schieten', uit: 'meer kansen worden goals', uit11: 'elk schot heeft meer kans' },
    { id: 'passen', naam: 'Passen', uit: 'meer balbezit, sterk door het midden' },
    { id: 'verdedigen', naam: 'Verdedigen', uit: 'minder kansen voor de tegenstander' },
    { id: 'keepen', naam: 'Keepen', uit: 'je keeper houdt meer ballen' }
  ];

  /* ---------- posities, formaties en tactiek ---------- */
  var POS = { KEE: 'Keeper', VER: 'Verdediger', MID: 'Middenvelder', AAN: 'Aanvaller' };
  /* ringkleuren per linie; geen donkerblauw, want het veld is blauw */
  var POSKLEUR = { KEE: '#FCDED6', VER: '#83A5F2', MID: '#EA9836', AAN: '#F26749' };
  /* de echte posities: [naam, linie] */
  var ROLLEN = { K: ['keeper', 'KEE'], LA: ['linksachter', 'VER'], CV: ['centrale verdediger', 'VER'], RA: ['rechtsachter', 'VER'],
    VM: ['verdedigende middenvelder', 'MID'], CM: ['centrale middenvelder', 'MID'], AM: ['aanvallende middenvelder', 'MID'],
    LB: ['linksbuiten', 'AAN'], RB: ['rechtsbuiten', 'AAN'], SP: ['spits', 'AAN'] };
  /* de prijzen van het gala na het seizoen */
  var GALA = { schoen: 'Gouden Schoen', assist: 'Assistkoning', handschoen: 'Gouden Handschoen', talent: 'Talent van het seizoen', stunt: 'Stunt van het seizoen' };
  var ROLVOLG = ['K', 'LA', 'CV', 'RA', 'VM', 'CM', 'AM', 'LB', 'RB', 'SP'];
  /* de positie van een speler; spelers van voor de echte posities hebben alleen een linie */
  function rolVan(s){ return s && ROLLEN[s.rol] ? s.rol : ({ KEE: 'K', VER: 'CV', MID: 'CM', AAN: 'SP' })[s && s.pos] || 'CM'; }
  /* (2.3) zes eigen waardes en een stijl per speler, berekend uit naam en linie. Per linie: [waarde, verhouding tot de kwaliteit, gewicht]; met de
     gewichten is het gemiddelde de kwaliteit. f: hoeveel beter dan normaal op zijn plek (motorversie 11). NIET wijzigen na de eerste wedstrijd ermee */
  var EIGNAAM = { sn: 'Snelheid', sc: 'Schieten', pa: 'Passen', dr: 'Dribbelen', ve: 'Verdedigen', ko: 'Koppen', re: 'Reflexen', va: 'Vangen', een: 'E\u00E9n tegen \u00E9\u00E9n', ho: 'Hoge ballen', ui: 'Uittrappen' };
  var EIGLIJN = { AAN: [['sn', 1.04, .2], ['sc', 1.05, .27], ['pa', .92, .09], ['dr', 1.01, .2], ['ve', .5, .02], ['ko', .95, .22]], MID: [['sn', .97, .13], ['sc', .93, .12], ['pa', 1.06, .22], ['dr', 1.03, .2], ['ve', .97, .29], ['ko', .86, .04]],
    VER: [['sn', .96, .2], ['sc', .58, .02], ['pa', .92, .11], ['dr', .78, .03], ['ve', 1.05, .4], ['ko', 1.02, .24]], KEE: [['re', 1.03, .46], ['va', 1, .12], ['een', 1, .18], ['ho', .98, .12], ['ui', .95, .09], ['sn', .7, .03]] };
  var EIGSTIJL = { AAN: [['Sprinter', 'sn', 'dr', 'ko'], ['Afmaker', 'sc', 'ko', 'pa'], ['Kopper', 'ko', 'sc', 'sn'], ['Dribbelaar', 'dr', 'sn', 'sc'], ['Aangever', 'pa', 'dr', 'ko']],
    MID: [['Spelmaker', 'pa', 'dr', 've'], ['Dribbelaar', 'dr', 'sn', 've'], ['Schutter', 'sc', 'pa', 've'], ['Balafpakker', 've', 'ko', 'sc'], ['Loper', 'sn', 've', 'pa']],
    VER: [['Rots', 've', 'ko', 'sn'], ['Sprinter', 'sn', 'dr', 'ko'], ['Kopper', 'ko', 've', 'dr'], ['Opbouwer', 'pa', 'dr', 'ko']], KEE: [['Kat', 're', 'een', 'ui'], ['Vanger', 'va', 'ho', 'een'], ['Opbouwer', 'ui', 'sn', 'va'], ['Durfal', 'een', 'ho', 're']] };
  function eigen(naam, lijn, kw){
    var l = EIGLIJN[lijn] || EIGLIJN.MID, st = EIGSTIJL[lijn] || EIGSTIJL.MID, s = st[hash('stijl:' + naam) % st.length], som = 0, gw = 0, f = {};
    l.forEach(function(x){ var t = (hash(x[0] + ':' + naam) % 1001) / 1000, v = x[0] === s[1] ? .101 + t * .05 : t * .1 - .05 + (x[0] === s[2] ? .05 : x[0] === s[3] ? -.1 : 0); f[x[0]] = v; som += v * x[2]; gw += x[2]; });
    return { stijl: s[0], top: s[1], f: f, w: l.map(function(x){ f[x[0]] = Math.round((1 + f[x[0]] - som / gw) * 10000) / 10000; return [x[0], EIGNAAM[x[0]], Math.max(15, Math.min(99, Math.round((kw || 0) * x[1] * f[x[0]])))]; }) };
  }
  /* hoe goed een speler past op een plek: alleen de linie telt (keeper, verdediger, middenvelder,
     aanvaller). Zijn eigen linie 1, een andere linie 0,8, een keeper in het veld (of andersom) 0,3.
     De echte posities (ROLLEN) bepalen alleen welke namen bij een linie horen. */
  var NABIJ = {}; ['LA-CV', 'CV-RA', 'LA-RA', 'CV-VM', 'VM-CM', 'CM-AM', 'AM-SP', 'AM-LB', 'AM-RB', 'LB-RB', 'LB-SP', 'RB-SP', 'LA-LB', 'RA-RB'].forEach(function(p){ var a = p.split('-'); NABIJ[a[0] + a[1]] = NABIJ[a[1] + a[0]] = 1; });
  function pasBij(a, b, rij){
    /* (v718) in het spel koop je keepers, verdedigers, middenvelders en aanvallers: een speler past op elke plek van zijn
       eigen linie en nergens anders. De rij van de plek telt (in een 4-4-2 heet de buitenkant van het middenveld
       linksbuiten, maar het is een plek voor een middenvelder). Eerst paste een buitenspeler daar ook. */
    if (a === 'K' || b === 'K') return a === b ? 1 : 0.3;
    var la = ROLLEN[a] && ROLLEN[a][1], lb = rij || (ROLLEN[b] && ROLLEN[b][1]);
    return la && la === lb ? 1 : 0.8;
  }
  /* de formaties: per linie hoeveel spelers (voor de motor), en per rij de plek (x) en de posities van links naar rechts */
  var FORMATIES = { '4-3-3': [4, 3, 3], '4-4-2': [4, 4, 2], '4-2-3-1': [4, 5, 1], '3-5-2': [3, 5, 2], '3-4-3': [3, 4, 3], '5-3-2': [5, 3, 2], '4-1-4-1': [4, 5, 1], '4-3-2-1': [4, 5, 1], '5-4-1': [5, 4, 1], '4-4-2 ruit': [4, 4, 2], '4-2-2-2': [4, 4, 2], '4-3-1-2': [4, 4, 2], '3-4-2-1': [3, 6, 1] };
  var FORMRIJEN = {
    '4-3-3': [['VER', 24, ['LA', 'CV', 'CV', 'RA']], ['MID', 47, ['CM', 'VM', 'AM']], ['AAN', 70, ['LB', 'SP', 'RB']]],
    '4-4-2': [['VER', 24, ['LA', 'CV', 'CV', 'RA']], ['MID', 47, ['LB', 'CM', 'VM', 'RB']], ['AAN', 70, ['SP', 'SP']]],
    '4-2-3-1': [['VER', 24, ['LA', 'CV', 'CV', 'RA']], ['MID', 40, ['VM', 'VM']], ['MID', 57, ['AM', 'AM', 'AM']], ['AAN', 74, ['SP']]],
    '3-5-2': [['VER', 24, ['CV', 'CV', 'CV']], ['MID', 47, ['LA', 'CM', 'VM', 'AM', 'RA']], ['AAN', 70, ['SP', 'SP']]],
    '3-4-3': [['VER', 24, ['CV', 'CV', 'CV']], ['MID', 47, ['CM', 'VM', 'VM', 'CM']], ['AAN', 70, ['LB', 'SP', 'RB']]],
    '5-3-2': [['VER', 24, ['LA', 'CV', 'CV', 'CV', 'RA']], ['MID', 47, ['CM', 'VM', 'AM']], ['AAN', 70, ['SP', 'SP']]],
    '4-1-4-1': [['VER', 24, ['LA', 'CV', 'CV', 'RA']], ['MID', 38, ['VM']], ['MID', 55, ['CM', 'CM', 'CM', 'CM']], ['AAN', 74, ['SP']]],
    '4-3-2-1': [['VER', 24, ['LA', 'CV', 'CV', 'RA']], ['MID', 44, ['CM', 'VM', 'CM']], ['MID', 61, ['AM', 'AM']], ['AAN', 75, ['SP']]],
    '5-4-1': [['VER', 22, ['LA', 'CV', 'CV', 'CV', 'RA']], ['MID', 45, ['CM', 'VM', 'VM', 'CM']], ['AAN', 70, ['SP']]],
    /* varianten: dezelfde aantallen per linie, een andere vorm */
    '4-4-2 ruit': [['VER', 24, ['LA', 'CV', 'CV', 'RA']], ['MID', 37, ['VM']], ['MID', 48, ['CM', 'CM']], ['MID', 59, ['AM']], ['AAN', 72, ['SP', 'SP']]],
    '4-2-2-2': [['VER', 24, ['LA', 'CV', 'CV', 'RA']], ['MID', 40, ['VM', 'VM']], ['MID', 56, ['LB', 'RB']], ['AAN', 72, ['SP', 'SP']]],
    '4-3-1-2': [['VER', 24, ['LA', 'CV', 'CV', 'RA']], ['MID', 42, ['CM', 'VM', 'CM']], ['MID', 58, ['AM']], ['AAN', 72, ['SP', 'SP']]],
    '3-4-2-1': [['VER', 24, ['CV', 'CV', 'CV']], ['MID', 44, ['LA', 'CM', 'VM', 'RA']], ['MID', 60, ['AM', 'AM']], ['AAN', 74, ['SP']]]
  };
  /* wat een formatie doet, voor de pagina */
  /* (v817) opstellingen tellen mee, vanaf motorversie 11. Elke soort is sterk tegen een andere soort en zwak tegen een derde */
  var SOORTEN = {
    aanval: { forms: ['4-3-3', '3-4-3'], sterk: 'drie' },
    drie: { forms: ['3-5-2', '3-4-2-1'], sterk: 'spitsen' },
    spitsen: { forms: ['4-4-2', '4-4-2 ruit', '4-2-2-2', '4-3-1-2'], sterk: 'midden' },
    midden: { forms: ['4-2-3-1', '4-1-4-1', '4-3-2-1'], sterk: 'vijf' },
    vijf: { forms: ['5-3-2', '5-4-1'], sterk: 'aanval' }
  };
  function soortBij(f){ return Object.keys(SOORTEN).filter(f)[0] || ''; }
  function soortVan(f){ return soortBij(function(k){ return SOORTEN[k].forms.indexOf(f) >= 0; }); }
  function zwakVan(k){ return soortBij(function(x){ return SOORTEN[x].sterk === k; }); }
  /* de opstellingen van een soort als html. w: of, en */
  function vormLijst(k, w){ return SOORTEN[k].forms.map(function(f, i, l){ return (!i ? '' : i < l.length - 1 ? ', ' : ' ' + w + ' ') + '<span style="white-space:nowrap">' + f + '</span>'; }).join(''); }
  /* 1: opstelling a staat sterk tegen b, -1: zwak, 0: geen voordeel */
  function vormTegen(a, b){ var x = soortVan(a), y = soortVan(b); return !x || !y ? 0 : SOORTEN[x].sterk === y ? 1 : SOORTEN[y].sterk === x ? -1 : 0; }
  var FORMUITLEG = { '4-3-3': 'Aanvallend en breed: drie spitsen, een compact middenveld.', '4-4-2': 'Klassiek en in balans: twee spitsen, vier op het middenveld.',
    '4-2-3-1': 'De populairste: twee controleurs en een spelmaker achter de spits.', '3-5-2': 'Een vol middenveld met vleugelverdedigers.',
    '3-4-3': 'Veel aanvallers. Sterk tegen een zwakke ploeg, maar je staat achterin open.', '5-3-2': 'Vijf verdedigers: stevig, maar minder druk vooruit.',
    '4-1-4-1': 'Een vol middenveld: veel balbezit, minder kansen.', '4-3-2-1': 'De kerstboom: twee spelmakers achter een spits.',
    '5-4-1': 'De bus parkeren: handig om een voorsprong vast te houden of tegen een veel sterkere club.',
    '4-4-2 ruit': 'Een 4-4-2 met het middenveld als ruit: een controleur, twee middenvelders en een spelmaker. Sterk door het midden, weinig breedte.',
    '4-2-2-2': 'Het blok: twee controleurs, twee buitenspelers naar binnen en twee spitsen. Veel spelers rond de zestien.',
    '4-3-1-2': 'Drie middenvelders, een spelmaker en twee spitsen. Compact, maar de backs moeten de breedte maken.',
    '3-4-2-1': 'Drie verdedigers, vleugelverdedigers en twee spelmakers achter de spits.' };
  /* de plekken van een formatie, van de keeper naar voren; x van 0 (eigen doel) tot 100, y van 0 tot 100 */
  function plekken(formatie){
    var f = FORMRIJEN[formatie] ? formatie : '4-3-3', uit = [{ pos: 'KEE', rol: 'K', x: 6, y: 50 }];
    FORMRIJEN[f].forEach(function(rij){
      var n = rij[2].length;
      rij[2].forEach(function(rol, i){
        uit.push({ pos: rij[0], rol: rol, x: rij[1] + (n >= 5 && (i === 0 || i === n - 1) ? 4 : 0) + (n === 3 && rij[0] === 'MID' && rol === 'VM' ? -5 : n === 3 && rij[0] === 'MID' && rol === 'AM' ? 5 : 0), y: Math.round((i + 1) * 100 / (n + 1)) });
      });
    });
    return uit;
  }
  var TACTIEK = {
    stijl: { naam: 'Speelstijl', keuzes: [['verdedigend', 'Verdedigend', 'Minder kansen tegen, maar ook minder kansen voor jou. Sterk om te counteren tegen een ploeg die hoog druk zet.', 'Minder kansen tegen, maar ook minder kansen voor jou. Samen met lange ballen counter je een ploeg die hoog druk zet.'], ['gebalanceerd', 'Gebalanceerd', 'Even veel aandacht voor aanvallen en verdedigen.'], ['aanvallend', 'Aanvallend', 'Meer kansen voor jou, maar achterin staat het open.', 'Meer kansen voor jou, maar achterin staat het open. Kies er geen diepe linie bij: dan valt er een groot gat op het middenveld.']] },
    druk: { naam: 'Druk zetten', keuzes: [['laag', 'Laag', 'Spaart energie: je spelers worden minder moe, tijdens en na de wedstrijd.', 'Spaart energie: je spelers worden minder moe, tijdens en na de wedstrijd. Speel je ook verdedigend, dan krijgt de tegenstander wel meer tijd om een kans te maken.'], ['midden', 'Midden', 'Een gewone druk: je spelers zijn na de wedstrijd een beetje moe.'], ['hoog', 'Hoog', 'Vaker de bal terug en de tegenstander scoort minder, maar je spelers raken sneller moe (ook al tijdens de wedstrijd) en krijgen veel meer kaarten. Zwak tegen een verdedigende of rustige ploeg.', 'Vaker de bal terug, vooral tegen een ploeg die door het midden opbouwt. Maar je spelers raken sneller moe (ook al tijdens de wedstrijd) en krijgen veel meer kaarten. Zwak tegen een verdedigende ploeg die countert.']] },
    via: { naam: 'Aanvallen via', keuzes: [['midden', 'Midden', 'De kortste weg naar het doel. Sterk tegen een brede ploeg, zwak tegen een diepe linie.', 'De kortste weg naar het doel. Sterk tegen een brede ploeg, zwak tegen een diepe linie en tegen hoge druk.'], ['vleugels', 'Vleugels', 'Minder schoten, maar grotere kansen. Sterk tegen een smalle ploeg en achter een hoge linie.'], ['lang', 'Lange bal', 'Meer schoten en minder balbezit. Sterk achter een hoge linie.', 'Meer schoten, maar je bent de bal sneller kwijt en krijgt zelf ook meer kansen tegen. Sterk achter een hoge linie, zwak tegen een diepe linie.']] },
    linie: { naam: 'Verdedigingslinie', keuzes: [['diep', 'Diep', 'Minder grote kansen tegen: de tegenstander schiet vaker, maar van ver. Sterk tegen aanvallen door het midden.', 'Minder grote kansen tegen: de tegenstander schiet vaker, maar van ver. Sterk tegen aanvallen door het midden en tegen lange ballen. Past niet bij aanvallend spelen.'], ['midden', 'Midden', 'Tussen diep en hoog in: niet extra stevig, niet extra open.'], ['hoog', 'Hoog', 'De tegenstander komt minder vaak tot een schot, maar lange ballen en vleugelaanvallen gaan achter je langs.']] },
    tempo: { naam: 'Tempo', keuzes: [['rustig', 'Rustig', 'Meer balbezit, minder kansen voor allebei en je spelers worden minder moe. Sterk tegen een ploeg die hoog druk zet.', 'Meer balbezit, minder kansen voor allebei en je spelers worden minder moe. Sterk tegen een ploeg met een diepe linie, maar niet als je lange ballen speelt.'], ['normaal', 'Normaal', 'Een gewoon tempo: niet extra moe en niet extra balverlies.'], ['snel', 'Snel', 'Meer kansen voor allebei en minder balbezit. Je spelers worden veel moeier, ook voor de volgende wedstrijd.']] },
    breedte: { naam: 'Breedte', keuzes: [['smal', 'Smal', 'Compact: minder kansen voor allebei, maar de vleugels liggen open.'], ['normaal', 'Normaal', 'Een gewone breedte: de vleugels en het midden zijn allebei redelijk gedekt.'], ['breed', 'Breed', 'Je staat ruim: de tegenstander krijgt meer kansen, vooral door het midden.']] },
    planB: { naam: 'Plan B na een uur', keuzes: [['geen', 'Geen', 'Je speelt de hele wedstrijd zoals je hebt gekozen.'], ['aanvallen', 'Bij achterstand aanvallen', 'Sta je na een uur achter, dan gaat je ploeg vol in de aanval: meer kansen voor jou, maar ook meer ruimte voor de tegenstander en moeiere spelers.'], ['verdedigen', 'Bij voorsprong verdedigen', 'Sta je na een uur voor, dan trekt je ploeg zich terug: de tegenstander krijgt minder kansen, maar jij ook.'], ['beide', 'Allebei', 'Achter: aanvallen. Voor: verdedigen.']] },
    wissels: { naam: 'Wisselbeleid', keuzes: [['geen', 'Geen', 'Niemand wordt gewisseld.'], ['normaal', 'Normaal', 'Na een uur de twee moeiste spelers eruit, als ze moe zijn en er een goede invaller in hun linie op de bank zit.'], ['vroeg', 'Vroeg', 'Al na 55 minuten tot drie wissels.'], ['vijf', 'Vijf wissels', 'Na 60 en 75 minuten verse benen, tot vijf wissels. Een invaller is vers en speelt daardoor iets beter: sterk met een goede bank.']] },
    /* (v764, motorversie 9) */
    dekking: { naam: 'Dekking', keuzes: [['zone', 'Zone', 'Elke speler bewaakt zijn eigen stuk veld. Kost geen extra kracht.'], ['man', 'Mandekking', 'Elke speler volgt zijn eigen tegenstander: meer duels en minder kansen tegen, maar je spelers worden sneller moe.']] },
    tackelen: { naam: 'Tackelen', keuzes: [['voorzichtig', 'Voorzichtig', 'Weinig overtredingen en kaarten, maar je wint minder duels.'], ['normaal', 'Normaal', 'Gewoon duelleren.'], ['hard', 'Hard', 'Je wint meer duels, maar maakt meer overtredingen: meer vrije trappen tegen en meer kaarten.']] }
  };
  /* de uitleg bij een keuze. Vanaf motorversie 11 heeft een keuze soms een andere uitleg (het vierde stuk) */
  function keuzeTekst(q, v){ return (v || 0) >= 11 && q[3] || q[2]; }
  function tactiek(t){
    t = t || {};
    var uit = {}, standaard = { stijl: 'gebalanceerd', druk: 'midden', via: 'midden', linie: 'midden', tempo: 'normaal', breedte: 'normaal', planB: 'geen', wissels: 'normaal', dekking: 'zone', tackelen: 'normaal' };
    Object.keys(TACTIEK).forEach(function(s){ uit[s] = TACTIEK[s].keuzes.some(function(k){ return k[0] === t[s]; }) ? t[s] : standaard[s]; });
    return uit;
  }
  /* wat de tactiek doet in de wedstrijdberekening (server/clubbaas.js, herreken). Ook de uitleg op de pagina
     rekent hiermee, zodat de meters en de wedstrijd hetzelfde zeggen. */
  var TKF = {
    drukF: { laag: 0.92, midden: 1, hoog: 1.12 },
    stijlAan: { verdedigend: 0.8, gebalanceerd: 1, aanvallend: 1.22 },
    stijlVer: { verdedigend: 1.2, gebalanceerd: 1, aanvallend: 0.85 },
    linieC: { diep: 0.95, midden: 1, hoog: 1.06 }, linieV: { diep: 1.08, midden: 1, hoog: 0.95 },
    tempoC: { rustig: 1.05, normaal: 1, snel: 0.95 },
    aanvalKans: { rustig: 0.43, normaal: 0.5, snel: 0.58 },
    moeTempo: { rustig: 0.85, normaal: 1, snel: 1.15 }
  };
  /* tactiek tegen tactiek: als de aanval (a) en de verdediging (d) zo spelen, telt de aanval f keer zo zwaar.
     sterk en zwak zijn de woorden voor de pagina: waar de keuze van a of d tegen werkt. */
  var TEGEN = [
    { a: { via: ['lang', 'vleugels'] }, d: { linie: ['hoog'] }, f: 1.12, aSterk: 'een hoge linie', dZwak: 'lange ballen en aanvallen via de vleugels', na: 'achter de hoge linie' },
    { tot: 10, a: { via: ['midden'] }, d: { linie: ['diep'] }, f: 0.92, aZwak: 'een diepe linie', dSterk: 'aanvallen door het midden', na: 'door het midden tegen een diepe linie' },
    { a: { stijl: ['verdedigend'] }, d: { druk: ['hoog'] }, f: 1.1, aSterk: 'hoge druk (je countert)', dZwak: 'een verdedigende ploeg die countert', na: 'de counter op de hoge druk' },
    { a: { via: ['vleugels'] }, d: { breedte: ['smal'] }, f: 1.08, aSterk: 'een smalle ploeg', dZwak: 'aanvallen via de vleugels', na: 'via de open vleugels' },
    { a: { via: ['midden'] }, d: { breedte: ['breed'] }, f: 1.06, aSterk: 'een brede ploeg', dZwak: 'aanvallen door het midden', na: 'door het open midden' },
    { tot: 10, a: { tempo: ['rustig'] }, d: { druk: ['hoog'] }, f: 1.1, aSterk: 'hoge druk (je speelt er rustig onderuit)', dZwak: 'een ploeg die rustig rondspeelt', na: 'rustig onder de hoge druk uit' },
    /* v: deze regel telt pas vanaf die motorversie. Alleen wie een versie meegeeft, krijgt hem te zien. tot: de laatste motorversie waarin een regel telt */
    /* niet: wie dit ook speelt, krijgt de regel niet */
    { v: 11, a: { tempo: ['rustig'] }, niet: { via: ['lang'] }, d: { linie: ['diep'] }, f: 1.32, aSterk: 'een diepe linie (je speelt ze uit elkaar)', dZwak: 'een ploeg die rustig rondspeelt', na: 'geduldig om de diepe linie heen' },
    { v: 11, a: { druk: ['hoog'] }, d: { via: ['midden'] }, f: 1.08, aSterk: 'een ploeg die door het midden opbouwt', dZwak: 'hoge druk', na: 'na een balverovering met hoge druk' },
    { v: 11, a: { via: ['lang'] }, d: { linie: ['diep'] }, f: 0.88, aZwak: 'een diepe linie', dSterk: 'lange ballen', na: 'met lange ballen tegen een diepe linie' },
    { v: 11, a: { via: ['midden'] }, d: { linie: ['diep'] }, f: 0.95, aZwak: 'een diepe linie', dSterk: 'aanvallen door het midden', na: 'door het midden tegen een diepe linie' },
    { v: 11, a: { stijl: ['aanvallend'] }, d: { linie: ['midden'] }, f: 1.05, aSterk: 'een gewone linie', dZwak: 'een aanvallende ploeg', na: 'aanvallend tegen een gewone linie' }
  ];
  function geldt(x, v){ return !(x.v > (v || 0)) && !(x.tot < (v || 0)); }
  function past(eis, tk){ return Object.keys(eis).every(function(k){ return eis[k].indexOf(tk[k]) >= 0; }); }
  /* welke regels gelden als a aanvalt tegen d, en hoe zwaar dat samen telt */
  function tegenRegels(a, d, v){ return TEGEN.filter(function(x){ return geldt(x, v) && past(x.a, a) && past(x.d, d) && !(x.niet && past(x.niet, a)); }); }
  function tegenFactor(a, d, v){ return tegenRegels(a, d, v).reduce(function(f, x){ return f * x.f; }, 1); }
  /* waar een keuze sterk en zwak tegen is, voor bij de uitleg */
  function tegenOver(k, w, v){
    var sterk = [], zwak = [];
    TEGEN.forEach(function(x){
      if (!geldt(x, v)) return;
      if (x.a[k] && x.a[k].indexOf(w) >= 0){ if (x.aSterk) sterk.push(x.aSterk); if (x.aZwak) zwak.push(x.aZwak); }
      if (x.d[k] && x.d[k].indexOf(w) >= 0){ if (x.dSterk) sterk.push(x.dSterk); if (x.dZwak) zwak.push(x.dZwak); }
    });
    return { sterk: sterk, zwak: zwak };
  }
  /* de meters bij je tactiek: hoeveel meer of minder dan een gebalanceerde tactiek, met dezelfde spelers.
     goed: 1 als meer beter is, -1 als meer slechter is. */
  /* (v760) de meters komen uit metingen met de voetbalmotor (versie 8): elke keuze 500 wedstrijden tegen een ploeg in balans,
     met gelijke spelers. TKM is de verhouding tot die ploeg in balans; wat binnen de ruis viel, staat er niet in.
     moeTempo is gelijk aan MOETEMPO in de motor: een snel tempo kost sinds versie 8 meer kracht. */
  var TKM = {
    voor: { stijl: { verdedigend: 0.86, aanvallend: 1.08 }, druk: { hoog: 1.05 }, tempo: { rustig: 0.87, snel: 1.06 }, breedte: { smal: 0.95 } },
    tegen: { stijl: { verdedigend: 0.9, aanvallend: 1.09 }, druk: { hoog: 0.93 }, linie: { diep: 0.91, hoog: 0.95 }, tempo: { rustig: 0.86, snel: 1.05 }, breedte: { smal: 0.95, breed: 1.07 } },
    bezit: { druk: { laag: 0.98, hoog: 1.04 }, via: { vleugels: 1.04, lang: 0.96 }, linie: { diep: 1.04, hoog: 0.96 }, tempo: { rustig: 1.14, snel: 0.92 } },
    kaart: { druk: { laag: 0.65, hoog: 1.66 }, tempo: { snel: 1.15 } },
    moeTempo: { rustig: 0.85, normaal: 1, snel: 1.35 }
  };
  /* (v764) dekking en tackelen in de meters; gemeten met motorversie 9 */
  TKM.tegen.dekking = { man: 0.92 }; TKM.kaart.dekking = { man: 1.22 }; TKM.kaart.tackelen = { voorzichtig: 0.6, hard: 1.45 };
  /* wat een wedstrijd kost aan fitheid. stukken: [{ m, tk }], de tactiek die vanaf minuut m gespeeld werd; elke tactiek telt voor de minuten
     dat hij gespeeld is. Zonder stukken telt de tactiek van het begin voor de hele wedstrijd. De server en de pagina rekenen allebei hiermee */
  function wedMoe(t, stukken, eind, geheim){
    var kost = function(x){ var k = tactiek(x); return REGELS.moe[k.druk] * TKM.moeTempo[k.tempo] * (k.linie === 'hoog' ? 1.05 : 1) * (k.dekking === 'man' ? 1.15 : 1); };
    var nu = kost(t), som = 0, van = 0, tot = eind || 90;
    if (!stukken || !stukken.length) return Math.round(nu) + (geheim ? 2 : 0);
    stukken.slice().sort(function(a, b){ return a.m - b.m; }).forEach(function(x){ var m = Math.max(van, Math.min(tot, x.m - 1)); som += nu * (m - van); van = m; nu = kost(x.tk); });
    return Math.round((som + nu * (tot - van)) / tot) + (geheim ? 2 : 0);
  }
  /* (2.3) vanaf seizoen 2 telt moeheid per gespeelde minuut, en spelen de wedstrijden met motorversie 11. Alleen voor de pagina: de server weet
     zelf welk seizoen het is */
  function moePerMinuut(){ return SEIZOENNU >= 2; }
  function motorNu(){ return SEIZOENNU >= 2 && updateAan('2.3') ? 11 : 10; }
  function tactiekMeters(t){
    var tk = tactiek(t), R = REGELS;
    function m(wat){ var f = 1, tb = TKM[wat]; for (var k in tb){ var w = tb[k][tk[k]]; if (w) f *= w; } return f; }
    var bezit = m('bezit'), voor = m('voor'), tegen = m('tegen'), kaart = m('kaart');
    var moe = R.moe[tk.druk] * TKM.moeTempo[tk.tempo] * (tk.linie === 'hoog' ? 1.05 : 1) * (tk.dekking === 'man' ? 1.15 : 1) / R.moe.midden;
    return [['voor', 'Kansen voor jou', voor, 1], ['tegen', 'Kansen tegen jou', tegen, -1], ['bezit', 'Balbezit', bezit, 1], ['moe', 'Vermoeidheid', moe, -1], ['kaart', 'Kaarten', kaart, -1]].map(function(m){
      var v = m[2], w = Math.max(6, Math.min(94, Math.round(50 + 60 * Math.log(v))));
      var woord = w >= 65 ? 'veel meer' : w >= 53 ? 'meer' : w <= 35 ? 'veel minder' : w <= 47 ? 'minder' : 'normaal';
      return { k: m[0], naam: m[1], w: w, woord: woord, goed: woord === 'normaal' ? 0 : (v > 1 ? 1 : -1) * m[3] };
    });
  }
  /* kant-en-klare plannen: alles in een klik, daarna kun je nog zelf schuiven */
  var PLANNEN = [
    ['balans', 'In balans', 'Geen uitschieters. Een goed begin als je de tegenstander niet kent.', { stijl: 'gebalanceerd', druk: 'midden', via: 'midden', linie: 'midden', tempo: 'normaal', breedte: 'normaal' },
      'Geen uitschieters. Een goed begin als je de tegenstander niet kent. Zwak tegen Vol gas. Tegen de andere plannen scheelt het weinig.'],
    ['bus', 'Bus parkeren', 'Achterin dicht en weinig risico. Handig tegen een veel sterkere club of om een voorsprong vast te houden. Past goed bij 5-4-1.', { stijl: 'verdedigend', druk: 'laag', via: 'lang', linie: 'diep', tempo: 'rustig', breedte: 'smal' },
      'Achterin dicht en weinig risico. Handig tegen een veel sterkere club of om een voorsprong vast te houden. Past goed bij 5-4-1. Sterk tegen Vol gas. Zwak tegen Balbezit.'],
    ['counter', 'Counteren', 'Laat ze komen en sla snel toe met lange ballen. Sterk tegen een ploeg met een hoge linie of hoge druk, zoals Vol gas.', { stijl: 'verdedigend', druk: 'midden', via: 'lang', linie: 'diep', tempo: 'snel', breedte: 'normaal' },
      'Laat ze komen en sla snel toe met lange ballen. Sterk tegen een ploeg met een hoge linie of hoge druk, zoals Vol gas. Zwak tegen Balbezit: een ploeg die rustig rondspeelt, vindt wel gaten.'],
    ['bezit', 'Balbezit', 'Rustig rondspelen: weinig kansen over en weer en je spelers blijven fris. Zwak tegen Vol gas.', { stijl: 'gebalanceerd', druk: 'midden', via: 'midden', linie: 'midden', tempo: 'rustig', breedte: 'normaal' },
      'Rustig rondspelen: weinig kansen over en weer en je spelers blijven fris. Een goede keuze tegen een ploeg die diep staat, zoals Counteren of Bus parkeren. Zwak tegen Vol gas.'],
    ['volgas', 'Vol gas', 'Veel kansen, maar je staat open, je spelers worden moe en je krijgt meer kaarten. Sterk tegen een ploeg in balans, kwetsbaar voor de counter.', { stijl: 'aanvallend', druk: 'hoog', via: 'vleugels', linie: 'hoog', tempo: 'snel', breedte: 'breed' },
      'Veel kansen, maar je staat open, je spelers worden moe en je krijgt meer kaarten. Sterk tegen In balans en Balbezit. Zwak tegen Counteren en Bus parkeren.']
  ];
  /* de uitleg bij een plan. Vanaf motorversie 11 heeft een plan soms een andere uitleg (het vijfde stuk) */
  function planTekst(p, v){ return (v || 0) >= 11 && p[4] || p[2]; }
  /* (v780) een eigen tactiek voor na de rust: alleen geldige keuzes, de rest uit In balans */
  var RUSTDELEN = ['stijl', 'druk', 'via', 'linie', 'tempo', 'breedte'];
  function rustTk(t){ var uit = {}, b = PLANNEN[0][3]; t = t && typeof t === 'object' ? t : {}; RUSTDELEN.forEach(function(k){ var v = String(t[k] || ''); uit[k] = TACTIEK[k].keuzes.some(function(x){ return x[0] === v; }) ? v : b[k]; }); return uit; }
  function welkPlan(t){ var tk = tactiek(t); return (PLANNEN.filter(function(p){ return Object.keys(p[3]).every(function(k){ return tk[k] === p[3][k]; }); })[0] || [''])[0]; }

  /* ---------- spelers ---------- */
  /* Spelersnamen: ruim 1800 echte voetballers, elk op zijn eigen positie. Sterren komen alleen voor bij een
     hoge kwaliteit (vanaf 74), zodat je ze niet voor een paar munten koopt. De kwaliteit, de fitheid en wat
     ze in het spel doen zijn verzonnen; de gezichtjes komen uit avatar.js, er zijn geen foto's.
     Een speler bestaat maar een keer: de liga geeft namen uit en houdt bij wie wie heeft. */
  /* easteregg: docenten die af en toe onder de hamer komen, elk maar een keer in het hele spel */
  var DOCENTEN = [['Mevrouw Schipper', 'CM', 88], ['Meneer Greidanus', 'AM', 87], ['Meneer Landman', 'CV', 88], ['Mevrouw Kraaijenhof', 'K', 87], ['Meneer Baarda', 'SP', 88], ['Meneer Mol', 'SP', 87]];
  function isDocent(naam){ for (var i = 0; i < DOCENTEN.length; i++) if (DOCENTEN[i][0] === naam) return true; return false; }
  /* goaltunes zijn uit het spel gehaald (v657): TUNES is leeg. TUNES_OUD zijn de tunes die er waren;
     wie er een had gekocht, kreeg de munten terug (server/clubbaas.js, tm.tuneTerug). */
  /* het seizoensdoel: zelf kiezen aan het begin van het seizoen; gehaald levert munten op */
  var DOELEN = [
    ['kampioen', 'Kampioen', 'Word eerste van je divisie.', 600],
    ['promotie', 'Bovenste twee', 'Eindig bij de bovenste twee. In een lagere divisie betekent dat promotie.', 400],
    ['boven', 'Bovenste helft', 'Eindig in de bovenste helft van de stand.', 250],
    ['handhaven', 'Handhaven', 'Eindig niet bij de onderste twee.', 120]
  ];
  function doel(k){ return DOELEN.filter(function(x){ return x[0] === k; })[0] || null; }
  /* de laagste plek waarmee je je doel nog haalt, in een divisie van van clubs */
  function doelGrens(k, van){ return k === 'kampioen' ? 1 : k === 'promotie' ? REGELS.promotie : k === 'boven' ? Math.ceil(van / 2) : Math.max(1, van - REGELS.promotie); }
  /* (2.4) drie tussenstappen per doel: goede antwoorden, goals en punten in dit seizoen. m: munten per stap. Die gaan van de beloning van het doel af,
     dus samen is het nooit meer dan DOELEN zegt. De aantallen zijn voor een heel seizoen (26 rondes) en zo gekozen dat ook een club onderaan ze haalt:
     de laatste van een divisie maakt ruim twintig goals en haalt rond de zeventien punten */
  var DOELSTAP = { kampioen: [90, 70, 20, 16], promotie: [60, 60, 16, 12], boven: [40, 50, 12, 8], handhaven: [20, 40, 8, 5] };
  /* welk deel van het seizoen er nog is: wie later instapt, krijgt lagere stappen. In de eerste twee weken telt het hele seizoen */
  function seizoenDeel(nr, t){
    var s = SEIZOENEN.filter(function(x){ return x.nr === nr; })[0]; if (!s) return 1;
    var van = lokaal(s.van + 'T00:00'), tot = lokaal(s.tot + 'T00:00') + DAG;
    return t < van + 14 * DAG ? 1 : Math.max(0.1, Math.min(1, (tot - t) / (tot - van)));
  }
  function doelStappen(k, deel){
    var x = DOELSTAP[k]; if (!x) return [];
    return [['goed', x[1], 5], ['goals', x[2], 1], ['punten', x[3], 1]].map(function(s){ return { s: s[0], n: Math.max(s[2], Math.round(s[1] * (deel || 1))), m: x[0] }; });
  }
  /* na: de telling begon halverwege het seizoen. Dan staat er "erbij", want de club had al goals en punten */
  function doelStapTekst(s, n, na){ return na ? 'nog ' + n + (s === 'goed' ? (n === 1 ? ' goed antwoord' : ' goede antwoorden') : s === 'goals' ? (n === 1 ? ' goal' : ' goals') : n === 1 ? ' punt' : ' punten') + ' erbij' : s === 'goed' ? n + (n === 1 ? ' goed antwoord' : ' goede antwoorden') : s === 'goals' ? n + (n === 1 ? ' goal' : ' goals') + ' van je club' : n + (n === 1 ? ' punt' : ' punten') + ' in de stand'; }
  /* (2.4) het clubboek: per schooljaar een boek, zodra het laatste seizoen van dat jaar voor deze club voorbij is. Nieuwste eerst */
  function boekJaren(geschiedenis){
    var per = {}, uit = []; SEIZOENEN.forEach(function(s){ (per[s.jaar] = per[s.jaar] || []).push(s.nr); });
    Object.keys(per).forEach(function(j){ var l = per[j][per[j].length - 1]; if ((geschiedenis || []).some(function(g){ return g.seizoen === l && !g.test; })) uit.unshift({ jaar: j, seizoenen: per[j] }); });
    return uit;
  }
  function doelGehaald(k, plek, van){ return !!doel(k) && plek >= 1 && plek <= doelGrens(k, van); }
  var TUNES = [];
  /* een bericht bij een transfervoorstel: eigen tekst van hoogstens VS_ZINMAX tekens (de server filtert scheldwoorden).
     Dit zijn voorbeelden die het invulveld aanbiedt: 'bod' bij een voorstel, 'antwoord' bij een nee of een tegenbod. */
  var VS_ZINMAX = 100, VS_ZINNEN = {
    bod: ['Hij krijgt bij mij een basisplaats.', 'Ik ben al lang fan van deze speler.', 'Ik denk dat dit een eerlijke prijs is.', 'Meer munten heb ik op dit moment niet.', 'Succes met je volgende wedstrijd!'],
    antwoord: ['Ik heb hem zelf hard nodig.', 'Dat bod is mij te laag.', 'Vraag het na dit seizoen nog eens.', 'Voor dit bedrag worden we het eens.', 'Bedankt voor je bod!']
  };
  var TUNES_OUD = ['fanfare', 'toeter', 'klokken', 'orgel', 'trommel', 'synth', 'lichtstad', 'hoogspanning', 'stroomstoot', 'neonnacht'];
  var NAMEN = {"K":{"ster":["Thibaut Courtois","Alisson Becker","Ederson Moraes","Marc-André ter Stegen","Jan Oblak","Mike Maignan","Gianluigi Donnarumma","Manuel Neuer","Emiliano Martínez","Yassine Bounou","Diogo Costa","Bart Verbruggen","Gregor Kobel","David Raya","André Onana","Petr Čech","Samir Handanović","Joe Hart","Pepe Reina","Víctor Valdés","Claudio Bravo","Igor Akinfeev","Uğurcan Çakır","Wojciech Szczęsny","Unai Simón","Kepa Arrizabalaga","Jordan Pickford","Nick Pope","Guglielmo Vicario","Yann Sommer","Kevin Trapp","Péter Gulácsi","Dominik Livaković","Giorgi Mamardashvili","Lucas Chevalier","Mark Flekken","Justin Bijlow","Jasper Cillessen","Hugo Lloris","Keylor Navas","David de Gea","Oliver Kahn","Kasper Schmeichel","Robert Sánchez","Dean Henderson","Joan García","Maarten Stekelenburg","Tim Krul","Júlio César","Dida","Fabien Barthez","Jerzy Dudek","Álex Remiro"],"rest":["Remko Pasveer","Andries Noppert","Nick Olij","Kjell Scherpen","Robin Roefs","Joël Drommel","Etienne Vaessen","Walter Benítez","Hidde Jurjus","Jeroen Zoet","Sergio Padt","Koen Casteels","Aaron Ramsdale","Mile Svilar","Oliver Baumann","Alex Meret","Ivan Provedel","Bernd Leno","José Sá","Alphonse Areola","Brice Samba","Matz Sels","Anatoliy Trubin","Rui Patrício","Lukáš Hrádecký","Marco Carnesecchi","Michele Di Gregorio","Diant Ramaj","Rui Silva","Mattijs Branderhorst","Marvin Schwäbe","Alexander Nübel","Odisseas Vlachodimos","Simon Mignolet","Thomas Kaminski","Senne Lammens","Maduka Okoye","Edouard Mendy","Sam Johnstone","Lars Unnerstall","Przemysław Tytoń","Jeffrey de Lange","Thijmen Nijhuis","Michael Brouwer","Yanick van Osch","Rody de Boer","Jasper Schendelaar","Mark Spenkelink","Maxime Crépeau","Freddie Woodman","Jason Steele","Martin Dúbravka","Neto","Arnau Tenas","Paulo Gazzaniga","Stefan Ortega","Marcin Bułka","Yehvann Diouf","Benjamin Lecomte","Anthony Lopes","Philipp Köhn","Finn Dahmen","Noah Atubolu","Robin Zentner","Janis Blaswich","Elia Caprile","Wladimiro Falcone","Vanja Milinković-Savić","Filip Jørgensen","Caoimhín Kelleher","Altay Bayındır","Fraser Forster","Robin Olsen","Łukasz Fabiański","Mads Hermansen","Arijanet Muric","Andriy Lunin","Diego Conde","Ørjan Nyland","Antonio Sivera","Josep Martínez","Mattia Perin","Łukasz Skorupski","Sven Ulreich","Kamil Grabara","Jonas Omlin","Frederik Rønnow","Michael Zetterer","Matvey Safonov","Gerónimo Rulli","Radosław Majecki","Lucas Perri","Vladan Kovačević","Timon Wellenreuther","Rome Jayden Owusu-Oduro","Vasilis Barkas","Vítězslav Jaroš","Fernando Muslera","Guillermo Ochoa","Tim Howard","Brad Guzan","Diego Alves","Sergio Romero","Loris Karius","Asmir Begović","Ben Foster","Ron-Robert Zieler","Roman Bürki","Kenneth Vermeer","Michel Vorm","Marco Bizot","Vincent Enyeama","Tomasz Kuszczak","Ali Al-Habsi","Steve Mandanda","Salvatore Sirigu","Agustín Marchesín","Matt Turner","Weverton","Zack Steffen","Fabian Bredlow","Stole Dimitrievski","Jordi Masip","Bram Castro","Joe Lewis","Wayne Hennessey","Tom Heaton","Jack Butland","John Ruddy","Scott Carson","Robert Green","Angus Gunn","Emil Audero","Federico Marchetti","Pierluigi Gollini","Thomas Strakosha","Juan Musso","Franco Armani","Agustín Rossi","Nahuel Guzmán","Esteban Andrada","David Ospina","Camilo Vargas","Andriy Pyatov","Mert Günok","Lovre Kalinić","Marko Dmitrović","Predrag Rajković","Mathew Ryan","Danny Ward","Adrián San Miguel","Pau López","Sergio Rico","Sergio Asenjo","Roberto Jiménez","Benoît Costil","Alban Lafont","Stéphane Ruffier","Paul Bernardoni","Ralf Fährmann","Timo Horn","René Adler","Marwin Hitz","Arnaud Bodart","Maarten Vandevoordt","Warner Hahn","Erwin Mulder","Mickey van der Hart","Hobie Verhulst","Michael Verrips","Jay Gorter","Delano van Crooij","Seny Dieng","Alfred Gomis","Yahia Fofana","Ronwen Williams","Stanley Nwabali","Maarten Paes","Ethan Horvath","Gabriel Slonina","Bento Krepski","Hugo Souza","Cássio Ramos","Tomáš Vaclík","Jiří Pavlenka"]},"LA":{"ster":["Alphonso Davies","Theo Hernández","Andrew Robertson","Nuno Mendes","Alejandro Grimaldo","Federico Dimarco","Patrice Evra","Ashley Cole","Marcelo","Jordi Alba","Luke Shaw","Ferland Mendy","Marc Cucurella","Destiny Udogie","Raphaël Guerreiro","Lucas Digne","Ben Chilwell","Alex Sandro","Alejandro Balde","Milos Kerkez","Jorrel Hato","Quilindschy Hartman","Ian Maatsen","Tyrell Malacia","Daley Blind","Giovanni van Bronckhorst","Nicolás Tagliafico","Oleksandr Zinchenko","David Raum","Rayan Aït-Nouri","Myles Lewis-Skelly","Álvaro Carreras","Kieran Tierney","Leighton Baines","Filipe Luís","Éric Abidal","Aleksandar Kolarov"],"rest":["Owen Wijndal","Patrick van Aanholt","Mitchel Bakker","Lucas Hernández","Fran García","Miguel Gutiérrez","José Gayà","Marcos Alonso","Leonardo Spinazzola","Andrea Cambiaso","Vitaliy Mykolenko","Arthur Theate","Maxim De Cuyper","Riccardo Calafiori","Jetro Willems","Anass Salah-Eddine","Juan Bernat","Pervis Estupiñán","Sergio Reguilón","Marcos Acuña","Philipp Max","Kenneth Paal","Fabiano Parisi","Lewis Hall","Oscar Mingueza","Jordan Bos","Fredrik André Bjørkan","Alfons Sampsted","Lucas Rosa","Max Aarons","Alexander Bernabei","Tom Rothe","Jeanuël Belocian","Javi Galán","Diego Rico","Antonee Robinson","Ryan Sessegnon","Emerson Palmieri","Aaron Hickey","Kostas Tsimikas","Patrick Dorgu","Tyrick Mitchell","Neco Williams","Yuri Berchiche","Aihen Muñoz","Sergi Cardona","Reinildo","Carlos Augusto","Mathías Olivera","Matteo Ruggeri","Angeliño","Nuno Tavares","Robin Gosens","Charalampos Lykogiannis","Maximilian Mittelstädt","Ramy Bensebaini","Marco Friedl","Christian Günter","Caio Henrique","Francisco Moura","Maximiliano Araújo","Gijs Smal","Mauro Júnior","David Møller Wolfe","Alex Telles","Mats Rots","Sergio Gómez","Leif Davis","Aaron Cresswell","Mees de Wit","Benjamin Mendy","Erik Pieters","Gaël Clichy","Jonas Hector","Marcel Schmelzer","Ricardo Rodríguez","Wesley Hoedt","Fabio Coentrão","Manuel Pasqual","Domenico Criscito","Antonio Barreca","Danny Rose","Ryan Bertrand","Kieran Gibbs","José Enrique"]},"CV":{"ster":["Virgil van Dijk","Rúben Dias","William Saliba","Antonio Rüdiger","Joško Gvardiol","Alessandro Bastoni","Marquinhos","Matthijs de Ligt","Micky van de Ven","Éder Militão","Gabriel Magalhães","Kim Min-jae","Ronald Araújo","Pau Cubarsí","Dayot Upamecano","Thiago Silva","Sergio Ramos","Gerard Piqué","Giorgio Chiellini","Leonardo Bonucci","Vincent Kompany","Milan Škriniar","David Alaba","Nathan Aké","Stefan de Vrij","Ibrahima Konaté","Lisandro Martínez","Cristian Romero","John Stones","Manuel Akanji","Harry Maguire","Raphaël Varane","Mats Hummels","Jérôme Boateng","Kalidou Koulibaly","Aymeric Laporte","Dean Huijsen","Jonathan Tah","Nico Schlotterbeck","Leny Yoro","Levi Colwill","Wesley Fofana","Marc Guéhi","Sven Botman","Jan Vertonghen","Toby Alderweireld","Pepe","Diego Godín","David Luiz","John Terry","Rio Ferdinand","Nemanja Vidić","Alessandro Nesta","Jan Paul van Hecke","Íñigo Martínez","Willian Pacho","Ezri Konsa","Castello Lukeba","Benjamin Pavard"],"rest":["Ryan Flamingo","Olivier Boscagli","Armando Obispo","Josip Šutalo","Bruno Martins Indi","Zeno Debast","Nayef Aguerd","Romain Saïss","Merih Demiral","Pau Torres","Robin Le Normand","Fikayo Tomori","Victor Lindelöf","Joachim Andersen","Lewis Dunk","Waldemar Anton","Willi Orban","Mohamed Simakan","Francesco Acerbi","Federico Gatti","Gleison Bremer","Alessandro Buongiorno","Amir Rrahmani","Giorgio Scalvini","Ousmane Diomande","Gonçalo Inácio","António Silva","Nicolás Otamendi","Tomás Araújo","Clément Lenglet","Andreas Christensen","Eric García","Youri Baas","Ahmetcan Kaplan","Thomas Beelen","Gernot Trauner","Dávid Hancko","Rav van den Berg","Sam Beukema","Marcos Senesi","Sven van Beek","Justin Hoogma","Mees Hilgers","Pantelis Hatzidiakos","Wouter Goes","Jayden Oosterwolde","Dan-Axel Zagadou","Jarrad Branthwaite","James Tarkowski","Max Kilman","Jean-Clair Todibo","Evan Ndicka","Gianluca Mancini","Kevin Danso","Malick Thiaw","Strahinja Pavlović","Nikola Milenković","Mario Hermoso","Dani Vivian","Edmond Tapsoba","Odilon Kossounou","Abdou Diallo","Wout Faes","Koni De Winter","Nick Viergever","Mike van der Hoorn","Ramon Hendriks","Neraysho Kasanwirjo","Bram Nuytinck","Wessel Dammers","Jasper Dahlhaus","Leon Bergsma","Thijs van Leeuwen","Ahmed Touba","Murillo","Taylor Harwood-Bellis","Jan Bednarek","Konstantinos Mavropanos","Tosin Adarabioyo","Chris Richards","Trevoh Chalobah","Axel Disasi","Benoît Badiashile","Jakub Kiwior","Illia Zabarnyi","Nathan Collins","Ben Godfrey","Craig Dawson","Niklas Süle","Pierre Kalulu","Sead Kolašinac","Isak Hien","Berat Djimsiti","Nicolò Casale","Mario Gila","Juan Jesus","Yerry Mina","Raúl Albiol","Aitor Paredes","Yeray Álvarez","Zeki Çelik","Joe Gomez","Jarell Quansah","Abdukodir Khusanov","Vitor Reis","Radu Drăgușin","Fabian Schär","Dan Burn","Tyrone Mings","Adam Webster","Calvin Bassey","Toti Gomes","Maxence Lacroix","Jake O'Brien","Ethan Pinnock","Jannik Vestergaard","Raúl Asencio","José María Giménez","Igor Zubeldia","Marc Bartra","Diego Llorente","Loïc Badé","Cristhian Mosquera","Antonio Raíllo","Jorge Herrando","Djené","Yann Bisseck","Matteo Gabbia","Alessio Romagnoli","Luca Ranieri","Pietro Comuzzo","Jhon Lucumí","Guillermo Maripán","Jaka Bijol","Eric Dier","Hiroki Ito","Piero Hincapié","Anthony Rouault","Jeff Chabot","Robin Koch","Tuta","Matthias Ginter","Nico Elvedi","Lucas Beraldo","Derek Cornelius","Thilo Kehrer","Bafodé Diakité","Alexsandro","Moussa Niakhaté","Dante","Nehuén Pérez","Jorthy Mokio","Alexandre Penetra","Joel Ordóñez","Brandon Mechele","Jan-Carlo Simić","Matte Smets","Kevin Mac Allister","Davinson Sánchez","Abdülkerim Bardakcı","Çağlar Söyüncü","Alexander Djiku","Germán Pezzella","Marcos Rojo","Leonardo Balerdi","Jacob Greaves","Sepp van den Berg","Ladislav Krejčí","Willy Boly","Ron Vlaar","Joris Mathijsen","Karim Rekik","Perr Schuurs","Mehdi Benatia","José Giménez","Stefan Savić","Laurent Koscielny","Per Mertesacker","Gary Cahill","Joël Matip","Dejan Lovren","Chris Smalling","Mohammed Salisu","Tiago Djaló","Bart Schenkeveld","Ezequiel Garay","Martín Demichelis","Jamaal Lascelles","Phil Jagielka","Michael Dawson","Ryan Shawcross","Kurt Zouma","Eliaquim Mangala","Mamadou Sakho","Simon Kjær","Shkodran Mustafi","Benedikt Höwedes","Holger Badstuber","Facundo Medina","Stefano Denswil","Jordy de Wijs","Bruno Alves","Jordi Amat","Jeffrey Bruma"]},"RA":{"ster":["Achraf Hakimi","Trent Alexander-Arnold","Jeremie Frimpong","Kyle Walker","João Cancelo","Dani Carvajal","Reece James","Jules Koundé","Dani Alves","César Azpilicueta","Jurriën Timber","Denzel Dumfries","Lutsharel Geertruida","Pedro Porro","Kieran Trippier","Ben White","Diogo Dalot","Giovanni Di Lorenzo","Conor Bradley","Malo Gusto","Devyne Rensch","Sergiño Dest","Noussair Mazraoui","Aaron Wan-Bissaka","Tino Livramento","Daniel Muñoz","Vanderson","Nahuel Molina","Pablo Zabaleta","Gary Neville","Maicon","Lilian Thuram","Javier Zanetti","Bacary Sagna","Gregory van der Wiel","Rick Karsdorp","Josip Stanišić","Jesús Navas"],"rest":["Jordan Teze","Bart van Rooij","Anton Gaaei","Hans Hateboer","Kenny Tete","Joël Veltman","Thomas Meunier","Timothy Castagne","Jonathan Clauss","Héctor Bellerín","Alessandro Florenzi","Davide Calabria","Juan Foyth","Mats Deijl","Bart Nieuwkoop","Milan van Ewijk","Kristoffer Ajer","Ola Aina","Ricardo Pereira","Jeremiah St. Juste","Óscar de Marcos","Iñigo Lekue","Sacha Boey","Lequincio Zeefuik","Shurandy Sambo","James Tavernier","Takehiro Tomiyasu","Matty Cash","Djed Spence","Valentino Lazaro","Benjamin Henrichs","Lukas Klostermann","Julian Ryerson","Pablo Maffeo","Iván Fresneda","Hamari Traoré","Yan Couto","Emil Holm","Raoul Bellanova","Rico Lewis","Matheus Nunes","Adam Smith","Matt Doherty","Nélson Semedo","James Justin","Lucas Vázquez","Jon Aramburu","José Ángel Carmona","Matteo Darmian","Emerson Royal","Nicolò Savona","Davide Zappacosta","Adam Marušić","Dodô","Stefan Posch","Josha Vagnoman","Christopher Trimmel","Patrick Wimmer","Wilfried Singo","Amir Murillo","Ainsley Maitland-Niles","Alexander Bah","João Mário","Richard Ledezma","Yukinari Sugawara","Ivo Pinto","Kyriani Sabbe","Youcef Atal","Nordi Mukiele","Thomas Foket","Kyle Walker-Peters","Vladimír Coufal","Arnau Martínez","Denso Kasius","Serge Aurier","Juan Cuadrado","Daryl Janmaat","Danilo","Glen Johnson","Nathaniel Clyne","Seamus Coleman","Mattia De Sciglio","Léo Dubois","Ridle Baku","Ivan Strinić","Šime Vrsaljko","Kyle Naughton","Nathan Patterson","Juanfran"]},"VM":{"ster":["Rodri","Declan Rice","Joshua Kimmich","Aurélien Tchouaméni","Moisés Caicedo","Martín Zubimendi","Javier Mascherano","Bastian Schweinsteiger","Xabi Alonso","Casemiro","Sergio Busquets","N'Golo Kanté","Fabinho","Thomas Partey","João Palhinha","Granit Xhaka","Manuel Ugarte","Amadou Onana","Boubacar Kamara","Yves Bissouma","Romeo Lavia","Adam Wharton","Marten de Roon","Jerdy Schouten","Nigel de Jong","Mark van Bommel","Edgar Davids","Claude Makélélé","Patrick Vieira","Roy Keane","Gennaro Gattuso","Michael Carrick","Fernandinho","Wilfred Ndidi","Aleksandar Pavlović","Marcelo Brozović","Hakan Çalhanoğlu","Sami Khedira","Blaise Matuidi","Carlos Baleba"],"rest":["Mats Wieffer","Sofyan Amrabat","Axel Witsel","Edson Álvarez","Stanislav Lobotka","Nemanja Matić","Wataru Endo","Jordy Clasie","Wouter Burger","Tyler Adams","Sander Berge","Pierre-Emile Højbjerg","Oriol Romeu","Marc Roca","Jorginho","Nicolò Rovella","Youssouf Fofana","Silvano Vos","Florian Grillitsch","Morten Hjulmand","Hidemasa Morita","Kalvin Phillips","Ibrahim Sangaré","Lewis Cook","Leandro Paredes","Guido Rodríguez","Rúben Neves","William Carvalho","Mohamed Elneny","Idrissa Gueye","Cheick Doucouré","Lucas Torreira","Mario Lemina","Ellyes Skhiri","Arthur Vermeeren","Carlos Soler","Oliver Skipp","Archie Gray","Toby Collyer","Nico González","João Gomes","André","Jefferson Lerma","Christian Nørgaard","Boubakary Soumaré","Ryan Yates","Mikel Vesga","Pepelu","Johnny Cardoso","Lucien Agoumé","Mauro Arambarri","Danilo Cataldi","Remo Freuler","Samuele Ricci","Nicolas Seiwald","Atakan Karazor","Julian Weigl","Emre Can","Lamine Camara","Benjamin André","Florentino Luís","Alan Varela","Amara Condé","Raphael Onyedika","Ardon Jashari","Charles Vanhoutte","Marc Bernal","Morten Frendrup","Flynn Downes","Stefan Bajčetić","Kristjan Asllani","Davy Pröpper","Gareth Barry","Javi Martínez","Lassana Diarra","Tonny Vilhena","Morgan Schneiderlin","Mousa Dembélé","Victor Wanyama","Étienne Capoue","Thomas Delaney","Tiémoué Bakayoko","Steven Nzonzi"]},"CM":{"ster":["Pedri","Federico Valverde","Frenkie de Jong","Tijjani Reijnders","Luka Modrić","Toni Kroos","Nicolò Barella","Vitinha","Enzo Fernández","Alexis Mac Allister","Thiago Alcântara","Paul Pogba","Arturo Vidal","Yaya Touré","Cesc Fàbregas","Marco Verratti","Marcos Llorente","Bruno Guimarães","Ryan Gravenberch","Eduardo Camavinga","Angelo Stiller","Teun Koopmeiners","Georginio Wijnaldum","Davy Klaassen","Mateo Kovačić","İlkay Gündoğan","Leon Goretzka","Adrien Rabiot","Youri Tielemans","Sandro Tonali","Manuel Locatelli","Fabián Ruiz","João Neves","Warren Zaïre-Emery","Kobbie Mainoo","Curtis Jones","Mikel Merino","Gavi","Quinten Timber","Joey Veerman","Kenneth Taylor","Jordan Henderson","Aaron Ramsey","Ivan Rakitić","Michael Ballack","Elliot Anderson","Rafael van der Vaart","Piotr Zieliński"],"rest":["Kevin Strootman","Donny van de Beek","Kees Smit","Scott McTominay","Conor Gallagher","Douglas Luiz","Khéphren Thuram","Exequiel Palacios","Pape Matar Sarr","Rodrigo Bentancur","Weston McKennie","Davide Frattesi","Marcel Sabitzer","Felix Nmecha","Dani Ceballos","Marc Casadó","Pablo Barrios","Koke","Rodrigo De Paul","Orkun Kökçü","Peer Koopmeiners","Youri Regeer","Kian Fitz-Jim","Branco van den Boomen","Azzedine Ounahi","Arne Engels","Joelinton","Sean Longstaff","Andrey Santos","Frank Kessié","Ismaël Bennacer","Aster Vranckx","Jordy Bruijn","Bart Ramselaar","Sem Steijn","Antoni Milambo","Jorrit Hendrix","Luka Sučić","Nicolò Fagioli","Lewis Ferguson","Matteo Guendouzi","Lovro Majer","Mario Pašalić","Jacob Ramsey","Ilaix Moriba","Maximilian Arnold","Robert Andrich","Valentin Rongier","Jordan Veretout","Geoffrey Kondogbia","Pierre Lees-Melou","Denis Zakaria","Kiernan Dewsbury-Hall","Lewis Miley","Joe Willock","John McGinn","Jack Hinshelwood","Yasin Ayari","Tomáš Souček","James Ward-Prowse","Saša Lukić","James Garner","Abdoulaye Doucouré","Ryan Christie","Alex Scott","Vitaly Janelt","Mathias Jensen","Mateus Fernandes","Mikel Jauregizar","Iñigo Ruiz de Galarreta","Beñat Turrientes","Dani Parejo","Santi Comesaña","Saúl Ñíguez","Iván Martín","Sergi Darder","Jon Moncayola","Unai López","Jon Guridi","Kirian Rodríguez","Henrikh Mkhitaryan","Yunus Musah","Ruben Loftus-Cheek","André-Frank Zambo Anguissa","Billy Gilmour","Manu Koné","Bryan Cristante","Fisayo Dele-Bashiru","Rolando Mandragora","Yacine Adli","Edoardo Bove","Giovanni Fabbian","Ivan Ilić","Konrad Laimer","Pascal Groß","Hugo Larsson","Mattias Svanberg","Maximilian Eggestein","Umut Tohumcu","Jens Stage","Amadou Haidara","Kevin Kampl","Senny Mayulu","Corentin Tolisso","Johann Lepenant","Ayyoub Bouaddi","Angel Gomes","Ngal'ayel Mukau","Fredrik Aursnes","Leandro Barreiro","Stephen Eustáquio","Hwang In-beom","Zico Buurmeester","Jens Zechiël","Evert Linthorst","Levi Smans","Davy van den Berg","Isaac Babadi","Hugo Vetlesen","Bryan Heynen","Gabriel Sara","Kerem Demirbay","Fred","Gedson Fernandes","Seko Fofana","Riqui Puig","Gerson","Ao Tanaka","Nicolás Domínguez","Will Smallbone","Yangel Herrera","Matías Vecino","Toma Bašić","Florian Neuhaus","Grischa Prömel","Téji Savanier","Richard Ríos","Reo Hatate","Pape Gueye","Habib Diarra","Frank Onyeka","Jean Michaël Seri","Naby Keïta","Houssem Aouar","Stijn Schaars","Leroy Fer","Jonathan de Guzmán","Miralem Pjanić","James Milner","Adam Lallana","Dele Alli","Jack Wilshere","Santi Cazorla","Martin Baturina","Ander Herrera","Mikel Arteta","Samir Nasri","Yohan Cabaye","Moussa Sissoko","Mathieu Flamini","Tom Cleverley","Ross Barkley","Paulinho","Renato Augusto","Lucas Leiva","Ramires","Arthur Melo","Renato Sanches","Dennis Praet","Lassana Coulibaly"]},"AM":{"ster":["Kevin De Bruyne","Jude Bellingham","Martin Ødegaard","Bruno Fernandes","Jamal Musiala","Florian Wirtz","Xavi Simons","Cole Palmer","Phil Foden","Mesut Özil","David Silva","Eden Hazard","Bernardo Silva","Dominik Szoboszlai","Lucas Paquetá","Dani Olmo","Fermín López","James Maddison","Mason Mount","Julian Brandt","Paulo Dybala","Thomas Müller","Marco Reus","James Rodríguez","Christian Eriksen","Philippe Coutinho","Isco","Juan Mata","Dušan Tadić","Morgan Gibbs-White","Eberechi Eze","Arda Güler","Rayan Cherki","Nico Paz","Franco Mastantuono","Guus Til","Calvin Stengs","Lorenzo Pellegrini","Mario Götze","Brahim Díaz","Emile Smith Rowe","João Félix","Álex Baena","Steven Berghuis","Yeremy Pino"],"rest":["Ismael Saibari","Sven Mijnans","Bilal El Khannouss","Malik Tillman","Giovanni Reyna","Nicolás Paz","Christopher Nkunku","Mats Seuntjens","Jens Toornstra","Oussama Idrissi","Mohamed Ihattaren","Martin Terrier","Sergej Milinković-Savić","Hans Vanaken","Charles De Ketelaere","Harvey Elliott","Daichi Kamada","Florian Thauvin","Aleksandr Golovin","Thomas van den Belt","Kristian Hlynsson","Oussama Tannane","Jesper Lindstrøm","Aleix García","Javi Guerra","Pablo Fornals","Takumi Minamino","Amine Gouiri","Matías Soulé","Morgan Rogers","Bryan Gil","Jack Harrison","Wilfried Gnonto","Ethan Nwaneri","James McAtee","Marco Asensio","Georginio Rutter","Julio Enciso","Matt O'Riley","Andreas Pereira","Alex Iwobi","Jean-Ricner Bellegarde","Pablo Sarabia","Marcus Tavernier","David Brooks","Facundo Buonanotte","Fábio Carvalho","Sammie Szmodics","Joe Aribo","Oihan Sancet","Giovani Lo Celso","Alberto Moleiro","Aimar Oroz","Lazar Samardžić","Tommaso Baldanzi","Andrea Colpani","Lucas Beltrán","Albert Gudmundsson","Nikola Vlašić","Jonas Hofmann","Can Uzun","Christoph Baumgartner","Enzo Millot","Andrej Kramarić","Lee Jae-sung","Paul Nebel","Nadiem Amiri","Lee Kang-in","Hákon Arnar Haraldsson","Rémy Cabella","Ludovic Blas","Rodrigo Zalazar","Rodrigo Mora","Pedro Gonçalves","Michel Vlap","Oscar Gloukh","Victor Jensen","Oliver Edvardsen","Ryan Thomas","Luka Ivanušec","Yari Verschaeren","Mario Stroeykens","Dries Mertens","Sebastian Szymański","Rafa Silva","Ernest Muçi","Emil Forsberg","Thiago Almada","Giorgian de Arrascaeta","Raphael Veiga","Claudio Echeverri","Valentín Carboni","Amine Harit","Nabil Fekir","Iker Muniain","Óscar Trejo","Daniel Maldini","Julian Draxler","Fabio Vieira","Benjamin Bourigeaud","Otávio Monteiro","Jorge Carrascal","Sofiane Diop","Selim Amallah","Abdelhamid Sabiri","Kamory Doumbia","Siem de Jong","Lasse Schöne","Ibrahim Afellay","Oscar","Josip Iličić","Alejandro Gómez","Luis Alberto","Dimitri Payet","Hatem Ben Arfa","Jesse Lingard","Marek Hamšík","Franco Vázquez","Samu Castillejo","Ruslan Malinovskyi","Rodrigo Palacio","Shinji Kagawa","Keisuke Honda","Hidetoshi Nakata","Bryan Ruiz","Zakaria Labyad","Younes Belhanda","Adel Taarabt"]},"LB":{"ster":["Vinícius Júnior","Khvicha Kvaratskhelia","Rafael Leão","Raphinha","Son Heung-min","Nico Williams","Cody Gakpo","Neymar","Franck Ribéry","Luis Díaz","Marcus Rashford","Jack Grealish","Gabriel Martinelli","Kingsley Coman","Sadio Mané","Anthony Gordon","Kaoru Mitoma","Alejandro Garnacho","Bradley Barcola","Jérémy Doku","Leandro Trossard","Noa Lang","Steven Bergwijn","Ansu Fati","Federico Chiesa","Lorenzo Insigne","Ivan Perišić","Ryan Giggs","Mikel Oyarzabal","Kenan Yıldız","Ryan Babel","Crysencio Summerville","Jamie Gittens","Jadon Sancho","Leon Bailey","Karim Adeyemi","Ademola Lookman"],"rest":["Abde Ezzalzouli","Kerem Aktürkoğlu","Christian Pulisic","Ruben van Bommel","Igor Paixão","Mika Godts","Eliesse Ben Seghir","Yannick Carrasco","Arnaut Danjuma","Quincy Promes","Justin Kluivert","Nicolò Zaniolo","Osame Sahraoui","Jesper Karlsson","Anwar El Ghazi","Carlos Forbs","Million Manhoef","Filip Kostić","Nicolás González","Mattia Zaccagni","Dango Ouattara","Simon Adingra","Jaidon Anthony","Kamaldeen Sulemana","Ismaïla Sarr","Timo Werner","Wilson Odobert","Dwight McNeil","Jota Silva","Keane Lewis-Potter","Kevin Schade","Stephy Mavididi","Samuel Lino","Rodrigo Riquelme","Álex Berenguer","Ander Barrenetxea","Chidera Ejuke","Rubén Vargas","Diego López","Williot Swedberg","David Neres","Stephan El Shaarawy","Riccardo Sottil","Dan Ndoye","Noah Okafor","Chris Führich","Jean-Mattéo Bahoya","Vincenzo Grifo","Antonio Nusa","Malick Fofana","Luis Henrique","Andreas Schjelderup","Wenderson Galeno","Ricardo Horta","Bruma","Couhaib Driouech","Ibrahim Osman","Bertrand Traoré","Christian Rasmussen","Naci Ünüvar","Mayckel Lahdo","Yoann Cathline","Shunsuke Mito","Christos Tzolis","Anan Khalaili","Milot Rashica","Allan Saint-Maximin","Denis Bouanga","Douglas Costa","Moses Simon","Sofiane Boufal","Jack Clarke","Mykhailo Mudryk","Luis Sinisterra","Bryan Zaragoza","Arnaud Nordin","Alexis Vega","Keito Nakamura","Daizen Maeda","Salem Al-Dawsari","Akram Afif","Amine Adli","André Ayew","Oumar Diakité","Karl Toko Ekambi","Moussa Djenepo","Saïd Benrahma","Eljero Elia","Luciano Narsingh","Jeremain Lens","Thorgan Hazard","Anthony Martial","Harvey Barnes","Yannick Bolasie","Andros Townsend","Stewart Downing","Ashley Young","Ricardo Quaresma","Gelson Martins","Iago Falqué","Jonathan Viera","Adnan Januzaj","Gerard Deulofeu","Munir El Haddadi","Christian Atsu","Ahmed Musa","Victor Moses","Virgil Misidjan","Henry Onyekuru"]},"RB":{"ster":["Mohamed Salah","Lamine Yamal","Bukayo Saka","Ousmane Dembélé","Michael Olise","Estêvão","Gareth Bale","Désiré Doué","Mohammed Kudus","Leroy Sané","Raheem Sterling","Rodrygo","Ángel Di María","Riyad Mahrez","Hakim Ziyech","Jarrod Bowen","Bryan Mbeumo","Antony","Serge Gnabry","Pedro Neto","Noni Madueke","Savinho","Johan Bakayoko","Donyell Malen","Ferran Torres","Dejan Kulusevski","Brennan Johnson","Antoine Semenyo","Francisco Conceição","Takefusa Kubo","Theo Walcott","Nani","Willian","Domenico Berardi","Matteo Politano","Moussa Diaby","Amad Diallo","Anis Hadj Moussa"],"rest":["Riccardo Orsolini","Hirving Lozano","Yankuba Minteh","Dodi Lukebakio","Ilias Akhomach","Iliman Ndiaye","Mohamed Daramy","Oscar Bobb","Samuel Chukwueze","Gonçalo Guedes","Callum Hudson-Odoi","Wilfried Zaha","Ernest Poku","Daniel Podence","Adama Traoré","Maghnes Akliouche","Nicolas Pépé","Cengiz Ünder","Jeremie Boga","Lucas Moura","Tetê","Ben Doak","Jacob Murphy","Harry Wilson","Anthony Elanga","Omari Hutchinson","Iñaki Williams","Giuliano Simeone","Brais Méndez","Viktor Tsygankov","Isi Palazón","Jorge de Frutos","Timothy Weah","Cyril Ngonge","Alexis Saelemaekers","Gustav Isaksen","Pedro Rodríguez","Nathan Tella","Julien Duranville","Jamie Leweling","Ansgar Knauff","Ritsu Doan","Franck Honorat","Edon Zhegrova","Ernest Nuamah","Romain Del Castillo","Geovany Quenda","Francisco Trincão","Geny Catamo","Miliano Jonathans","Bryan Limbombe","Andreas Skov Olsen","Chemsdine Talbi","Barış Alper Yılmaz","Yunus Akgün","İrfan Can Kahveci","Malcom","Federico Bernardeschi","Xherdan Shaqiri","Lucas Ocampos","Jordan Ayew","Florian Sotoca","Jhon Arias","Facundo Pellistri","Junya Ito","Alireza Jahanbakhsh","Krépin Diatta","Zakaria Aboukhlal","Trézéguet","Aaron Lennon","Alex Oxlade-Chamberlain","Jens Odgaard","Antonio Valencia","Shaun Wright-Phillips","Javier Pastore","Erik Lamela","Gervinho","Salomon Kalou"]},"SP":{"ster":["Kylian Mbappé","Erling Haaland","Lionel Messi","Cristiano Ronaldo","Harry Kane","Robert Lewandowski","Lautaro Martínez","Julián Álvarez","Victor Osimhen","Viktor Gyökeres","Alexander Isak","Zlatan Ibrahimović","Sergio Agüero","Didier Drogba","Gonzalo Higuaín","Kai Havertz","Antoine Griezmann","Matheus Cunha","Memphis Depay","Alexis Sánchez","Karim Benzema","Luis Suárez","Romelu Lukaku","Olivier Giroud","Edinson Cavani","Pierre-Emerick Aubameyang","Álvaro Morata","Darwin Núñez","Dušan Vlahović","Marcus Thuram","Randal Kolo Muani","Ollie Watkins","Dominic Solanke","Rasmus Højlund","Benjamin Šeško","Jonathan David","Serhou Guirassy","Victor Boniface","Artem Dovbyk","Alexander Sørloth","Mateo Retegui","Wout Weghorst","Brian Brobbey","Luuk de Jong","Klaas-Jan Huntelaar","Bas Dost","Santiago Giménez","Gonçalo Ramos","João Pedro","Nicolas Jackson","Jamie Vardy","Ciro Immobile","Diego Costa","Fernando Torres","David Villa","Samuel Eto'o","Miroslav Klose","Hugo Ekitiké","Jean-Philippe Mateta","Jørgen Strand Larsen","Liam Delap","Ricardo Pepi","Evan Ferguson","Vangelis Pavlidis","Sébastien Haller","Vincent Janssen","Troy Parrott"],"rest":["Joshua Zirkzee","Myron Boadu","Loïs Openda","Niclas Füllkrug","Youssef En-Nesyri","Gabriel Jesus","Dominic Calvert-Lewin","Ivan Toney","Callum Wilson","Danny Welbeck","Chris Wood","Patrik Schick","Deniz Undav","Tim Kleindienst","Jonas Wind","Moise Kean","Duván Zapata","Gianluca Scamacca","Edin Džeko","Iago Aspas","Ayoze Pérez","Arkadiusz Milik","Thijs Dallinga","Ricky van Wolfswinkel","Michiel Kramer","Kasper Dolberg","Jonathan Burkardt","Folarin Balogun","Christian Benteke","Michy Batshuayi","Elye Wahi","Arnaud Kalimuendo","Mohamed Amoura","Jhon Durán","Taiwo Awoniyi","Ayase Ueda","Sydney van Hooijdonk","Ole Romeny","Sam Lammers","Richairo Živković","Lennart Thy","Koen Kostons","Charles-Andreas Brym","Ion Nicolăescu","Georges Mikautadze","Hwang Hee-chan","Odsonne Édouard","Breel Embolo","Wissam Ben Yedder","Alexandre Lacazette","Andrea Belotti","Gianluca Lapadula","Lorenzo Lucca","Santiago Castro","Roberto Firmino","Mehdi Taremi","Sardar Azmoun","Cedric Bakambu","Kelechi Iheanacho","Emmanuel Dennis","Armando Broja","Joshua King","Che Adams","Cyriel Dessers","Rafa Mir","Borja Iglesias","Enes Ünal","Umar Sadiq","Marc Guiu","Diogo Jota","Mathys Tel","Omar Marmoush","Michail Antonio","Raúl Jiménez","Rodrigo Muniz","Eddie Nketiah","Beto","Evanilson","Yoane Wissa","Adam Armstrong","Endrick","Joselu","Pau Víctor","Ángel Correa","Gorka Guruzeta","Orri Óskarsson","Thierno Barry","Vitor Roque","Chimy Ávila","Isaac Romero","Hugo Duro","Cristhian Stuani","Anastasios Douvikas","Vedat Muriqi","Ante Budimir","Borja Mayoral","Kike García","Sandro Ramírez","Javi Puado","Marko Arnautović","Joaquín Correa","Tammy Abraham","Giacomo Raspadori","Giovanni Simeone","Eldor Shomurodov","Taty Castellanos","Boulaye Dia","Patrick Cutrone","Andrea Pinamonti","Nikola Krstović","Roberto Piccoli","Sebastiano Esposito","Casper Tengstedt","Maximilian Beier","Yussuf Poulsen","Ermedin Demirović","Nick Woltemade","Lucas Höler","Michael Gregoritsch","Alassane Pléa","Ihlas Bebou","Marvin Ducksch","Phillip Tietz","Neal Maupay","Mika Biereth","Evann Guessand","Gaëtan Laborde","Emanuel Emegha","Ludovic Ajorque","Zeki Amdouni","Samu Aghehowa","Danny Namaso","Conrad Harder","Julián Carranza","Mexx Meerdink","Tobias Lauritsen","David Min","Victor Edvardsen","Tolu Arokodare","Promise David","Aleksandar Mitrović","Moussa Dembélé","Marcos Leonardo","Cucho Hernández","Gabriel Barbosa","Kyogo Furuhashi","Vincent Aboubakar","Richarlison","Igor Thiago","Abel Ruiz","Gerard Moreno","Tijjani Noslin","Kevin Behrens","Davie Selke","Maximiliano Gómez","Rafael Santos Borré","Cho Gue-sung","Almoez Ali","Bamba Dieng","Tarik Tissoudali","Mostafa Mohamed","Terem Moffi","Paul Onuachu","Christian Kouamé","Karim Konaté","Eric Maxim Choupo-Moting","El Bilal Touré","Mohamed Bayo","Baghdad Bounedjah","Lucas Boyé","Lucas Alario","Paco Alcácer","Dirk Kuyt","Mitchell te Vrede","Fernando Llorente","Roberto Soldado","Mario Mandžukić","Mauro Icardi","Mario Gómez","Danny Ings","Daniel Sturridge","Divock Origi","Samu Omorodion","Chuba Akpom","Graziano Pellè","Luca Toni","Antonio Di Natale","Fabio Quagliarella","Carlos Tevez","Ezequiel Lavezzi","Radamel Falcao","Jackson Martínez","Carlos Bacca","Luis Muriel","Emmanuel Adebayor","Asamoah Gyan","Obafemi Martins","Peter Odemwingie","Odion Ighalo","Javier Hernández","Andy Carroll","Peter Crouch","Rickie Lambert","Troy Deeney","Charlie Austin","Glenn Murray","Islam Slimani","Bafétimbi Gomis","Kevin Gameiro","André-Pierre Gignac","Loïc Rémy","Haris Seferović","Josip Drmić","Admir Mehmedi","Eran Zahavi","Luka Jović","Stevan Jovetić","Mirko Vučinić","Edin Višća","Vedad Ibišević","Ivica Olić","Nikola Kalinić","Ante Rebić","Ralf Seuntjens","Wilfried Bony"]}};
  /* legendes: [naam, positie, kwaliteit, eigen prijs (mag ontbreken)]. Ze staan niet in NAMEN, dus computerclubs en de gewone markt krijgen ze nooit;
     de liga zet er elke dag een te koop (server/clubbaas.js, legendeNu). */
  var LEGENDES = [["Johan Cruijff","SP",94],["Pelé","SP",95],["Diego Maradona","AM",95],["Marco van Basten","SP",93],["Ruud Gullit","CM",92],["Frank Rijkaard","VM",91],["Dennis Bergkamp","AM",92],["Zinedine Zidane","AM",94],["Ronaldinho","AM",93],["Ronaldo Nazário","SP",94],["Thierry Henry","SP",92],["Franz Beckenbauer","CV",94],["Paolo Maldini","LA",93],["Franco Baresi","CV",92],["Johan Neeskens","CM",90],["Edwin van der Sar","K",91],["Lev Yashin","K",93],["Gianluigi Buffon","K",92],["Andrea Pirlo","CM",91],["Xavi Hernández","CM",92],["Andrés Iniesta","CM",92],["Zico","AM",91],["Eusébio","SP",92],["Ferenc Puskás","SP",93],["Alfredo Di Stéfano","SP",93],["George Best","RB",91],["Bobby Charlton","CM",91],["Michel Platini","AM",92],["Roberto Baggio","AM",91],["Lothar Matthäus","CM",91],["Arjen Robben","RB",90],["Wesley Sneijder","AM",89],["Robin van Persie","SP",89],["Ruud van Nistelrooy","SP",89],["Clarence Seedorf","CM",89],["Patrick Kluivert","SP",88],["Marc Overmars","LB",88],["Jaap Stam","CV",89],["Ronald Koeman","CV",89],["Kaká","AM",91],["Andriy Shevchenko","SP",90],["Fabio Cannavaro","CV",90],["Cafu","RA",90],["Roberto Carlos","LA",90],["Philipp Lahm","RA",90],["Steven Gerrard","CM",90],["Frank Lampard","CM",89],["Paul Scholes","CM",89],["Wayne Rooney","SP",89],["David Beckham","RB",88],["Luís Figo","RB",90],["Rivaldo","AM",90],["Iker Casillas","K",90],["Peter Schmeichel","K",90],["Carles Puyol","CV",89],["Gerd Müller","SP",93],["Garrincha","RB",92],["Romário","SP",91],["Ruud Krol","LA",88],["Johnny Rep","RB",87],["Wim van Hanegem","CM",90,2400],["Phillip Cocu","CM",87],["Bobby Moore","CV",91],["Gaetano Scirea","CV",90],["Daniel Passarella","CV",89],["Marcel Desailly","CV",89],["Matthias Sammer","CV",89],["Laurent Blanc","CV",88],["Frank de Boer","CV",88],["Danny Blind","CV",87],["Giacinto Facchetti","LA",90],["Paul Breitner","LA",89],["Carlos Alberto","RA",90],["Wim Suurbier","RA",87],["Dino Zoff","K",91],["Gordon Banks","K",90],["Sepp Maier","K",89],["Hans van Breukelen","K",88],["Claudio Taffarel","K",87],["Didier Deschamps","VM",88],["Wim Jansen","VM",87],["Falcão","CM",90],["Arie Haan","CM",88],["Ronald de Boer","CM",87],["Sócrates","AM",91],["Michael Laudrup","AM",91],["Pavel Nedvěd","AM",90],["Francesco Totti","AM",90],["Gheorghe Hagi","AM",89],["Jari Litmanen","AM",89],["Juan Román Riquelme","AM",89],["Faas Wilkes","AM",88],["Hristo Stoichkov","LB",90],["Rob Rensenbrink","LB",89],["Piet Keizer","LB",89],["Karl-Heinz Rummenigge","SP",91],["Raúl","SP",90],["Gabriel Batistuta","SP",90],["George Weah","SP",90],["Alessandro Del Piero","SP",90],["Eric Cantona","SP",90],["Mario Kempes","SP",90],["Abe Lenstra","SP",89],["Alan Shearer","SP",89],["Gary Lineker","SP",89],["Kenny Dalglish","SP",89],["Paolo Rossi","SP",89],["Just Fontaine","SP",89],["Jürgen Klinsmann","SP",89],["Hugo Sánchez","SP",89],["Michael Owen","SP",88],["Roy Makaay","SP",87],["Pierre van Hooijdonk","SP",87]];
  function isLegende(n){ for (var i = 0; i < LEGENDES.length; i++) if (LEGENDES[i][0] === n) return true; return false; }
  /* (v753) een legende kost de marktwaarde van zijn kwaliteit plus vijftien procent, afgerond op 50 en nooit onder de 1.500.
     De oude vaste trap (250 per punt) liep achter sinds de topspelers in v722 duurder werden: een legende van 95 was 800 goedkoper dan een gewone speler van 95 */
  function legendePrijs(kw){ return Math.max(1500, Math.round(waarde(kw) * 1.15 / 50) * 50); }
  /* (v754) titelsterren. Een club kiest de stijl (boog of rij), de kleur en welke prijzen meetellen. De sterren schalen mee met het logo:
     de boog volgt een cirkel om het midden van het logo. Boven de vijf komt er een grote ster met het aantal. Elke ster weet welke prijs hij is */
  var STERKLEUR = { goud: '#E3B341', zilver: '#C9D1DC', wit: '#FBF6F1' };
  var STERPRIJS = { kamp: 'Kampioenschap', klassen: 'Klassenbeker', kerst: 'Kerstbeker', lente: 'Lentebeker', 'super': 'Supercup' };
  function sterOk(s){ s = s || {}; return { st: s.st === 'rij' ? 'rij' : 'boog', kl: (STERKLEUR[s.kl] || s.kl === 'club') ? s.kl : 'goud', nee: (Array.isArray(s.nee) ? s.nee : []).filter(function(c, i, a){ return STERPRIJS[c] && a.indexOf(c) === i; }) }; }
  function sterAlle(c){
    var uit = [];
    ((c && c.geschiedenis) || []).forEach(function(g){ if (g.plek === 1) uit.push({ c: 'kamp', t: 'Kampioen seizoen ' + g.seizoen + (g.div ? ', ' + divNaam(g.div) : '') }); });
    ((c && c.bekers) || []).forEach(function(x){ if (x.plek || /^lentez/.test(x.soort || '') || (g.CLUBBAAS.nogNiet && g.CLUBBAAS.nogNiet(x))) return; var srt = STERPRIJS[x.soort] && x.soort !== 'kamp' ? x.soort : 'klassen'; uit.push({ c: srt, t: (STERPRIJS[srt] + (srt === 'super' ? '' : ' ' + (x.nr || ''))).trim() + ' gewonnen' }); });
    return uit;
  }
  function sterVoor(c){ var k = sterOk(c && c.ster), kp = ((c && c.geschiedenis) || []).filter(function(g){ return g.seizoen === 1 && g.plek === 1 && !g.test; }).length; return { g: kp ? 2 : undefined, st: k.st, kl: k.kl, l: sterAlle(c).filter(function(x){ return k.nee.indexOf(x.c) < 0; }).map(function(x){ return x.t; }) }; }
  /* een club uit de stand of een wedstrijd: de sterren die de server meestuurt, of (oude gegevens) alleen het aantal */
  function sterVan(x){ if (!x) return null; if (x.ster && x.ster.l) return x.ster; var n = x.titels || 0, l = []; for (var i = 0; i < n; i++) l.push('Titel'); return n ? { st: 'boog', kl: 'goud', l: l } : null; }
  function metSterren(html, ster, maat, k2){
    if (randNu(ster)) html = '<span class="cb-goudrand" style="--gr:' + Math.max(1.5, maat * 0.055).toFixed(1) + 'px" title="Kampioen van seizoen ' + (ster.g - 1) + '">' + html + '</span>';
    var l = ster && ster.l, n = l ? l.length : 0; if (!n) return html;
    var kl = ster.kl === 'club' ? (k2 || STERKLEUR.goud) : STERKLEUR[ster.kl] || STERKLEUR.goud, e = function(t){ return String(t).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var W = maat * 1.3, cx = W / 2, rs = Math.max(3.2, maat * 0.13), pad, delen = '';
    var punt = function(x, y, r, titel){ var p = ''; for (var i = 0; i < 10; i++){ var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; p += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2); } return '<path d="' + p + 'Z" fill="' + kl + '" stroke="#14224C" stroke-width="' + Math.max(0.5, r * 0.17).toFixed(2) + '" stroke-linejoin="round"><title>' + e(titel) + '</title></path>'; };
    if (n > 5){ var rg = Math.max(5, maat * 0.19); pad = rg * 2 + 0.6 + Math.max(0.9, maat * 0.04); delen = punt(cx, rg + 0.6, rg, n + ' titels: ' + l.join(', ')) + '<text x="' + cx.toFixed(1) + '" y="' + (rg + 0.6 + rg * 0.3).toFixed(1) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="' + (rg * 0.78).toFixed(1) + '" fill="#14224C" pointer-events="none">' + n + '</text>'; }
    else if (ster.st === 'rij'){ pad = rs * 2 + maat * 0.03; for (var i2 = 0; i2 < n; i2++) delen += punt(cx + (i2 - (n - 1) / 2) * Math.max(rs * 2.3, maat * 0.2), rs + 0.6, rs, l[i2]); }
    else { var Rb = maat * 0.55 + rs + Math.max(0.9, maat * 0.04), stap = Math.max(0.36, rs * 2.35 / Rb); pad = Math.max(rs * 2, Rb + rs + 0.6 - maat * 0.55);
      for (var j = 0; j < n; j++){ var a2 = (j - (n - 1) / 2) * stap; delen += punt(cx + Math.sin(a2) * Rb, pad + maat * 0.55 - Math.cos(a2) * Rb, rs, l[j]); } }
    var Hs = pad + maat * 0.6;
    return '<span class="cb-metster" style="padding-top:' + pad.toFixed(1) + 'px" aria-label="' + n + (n === 1 ? ' titel' : ' titels') + '"><svg class="cb-sterren" viewBox="0 0 ' + W.toFixed(1) + ' ' + Hs.toFixed(1) + '" width="' + W.toFixed(1) + '" height="' + Hs.toFixed(1) + '" style="width:' + W.toFixed(1) + 'px;height:' + Hs.toFixed(1) + 'px">' + delen + '</svg>' + html + '</span>';
  }
  var STER = 74;
  var BOTCLUBS = ['De Kastanjes', 'Polderpijl', 'SV Bliksem', 'Duinvogels', 'FC Molenwiek', 'Noorderlicht', 'VV Dijkdraaiers', 'Oranjewind', 'De Grachtgangers', 'Tulpstad', 'Windkracht', 'FC Zonnestraal', 'SC Komeet', 'IJsvogels', 'Kanaalkoers', 'De Dukdalven', 'VV Waddenwind', 'Rode Rakkers'];
  function hash(s){ var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(zaad){ var a = zaad >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* een vrije naam voor een positie: eerst de eigen positie, dan de andere posities in dezelfde linie
     (dan krijgt de speler die positie), dan sterren of gewone spelers van de andere soort.
     Pas als dat op is de reservelijst (extra: server/clubbaas-namen.js), en dan pas een naam twee keer. Geeft { naam, rol }. */
  function kiesNaam(rol, kw, bezet, zaad){
    rol = ROLLEN[rol] ? rol : 'CM'; bezet = bezet || {};
    var hoofd = (kw || 0) >= STER ? 'ster' : 'rest', ander = hoofd === 'ster' ? 'rest' : 'ster';
    var buren = ROLVOLG.filter(function(r){ return r !== rol && ROLLEN[r][1] === ROLLEN[rol][1]; });
    var rondes = [[rol, hoofd]].concat(buren.map(function(r){ return [r, hoofd]; }), [[rol, ander]], buren.map(function(r){ return [r, ander]; }), [[rol, 'extra']], buren.map(function(r){ return [r, 'extra']; }));
    for (var i = 0; i < rondes.length; i++){
      var l = NAMEN[rondes[i][0]][rondes[i][1]] || [], s = hash(zaad + ':' + rondes[i].join(''));
      for (var k = 0; k < l.length; k++){ var n = l[(s + k) % l.length]; if (!bezet[n]) return { naam: n, rol: rondes[i][0] }; }
    }
    var h = NAMEN[rol][hoofd]; return { naam: h[hash(zaad) % h.length], rol: rol };
  }
  function naamVoor(zaad, rol, kw){ return kiesNaam(ROLLEN[rol] ? rol : rolVan({ pos: rol }), kw, {}, zaad).naam; }
  /* een speler: kwaliteit van 40 tot 90; zijn naam komt in bezet */
  function speler(zaad, rol, kw, bezet){
    var k = kiesNaam(rol, kw, bezet, zaad);
    if (bezet) bezet[k.naam] = 1;
    return { id: (hash(zaad) % 2176782336).toString(36), naam: k.naam, rol: k.rol, pos: ROLLEN[k.rol][1], kw: Math.max(40, Math.min(90, Math.round(kw))), fit: 100, fitT: 0 };
  }
  /* de selectie waarmee een club begint: 2 keepers, 5 verdedigers, 5 middenvelders en 4 aanvallers;
     de eerste elf (1) zijn iets beter dan de rest */
  var START = [['K', 1], ['K', 0], ['LA', 1], ['CV', 1], ['CV', 1], ['CV', 0], ['RA', 1], ['VM', 1], ['CM', 1], ['CM', 0], ['AM', 1], ['AM', 0], ['LB', 1], ['RB', 1], ['SP', 1], ['SP', 0]];
  function startSelectie(zaad, basis, bezet){
    var r = rng(hash(zaad)); bezet = bezet || {};
    return START.map(function(x, i){ return speler(zaad + ':' + x[0] + i, x[0], (basis || 56) + (x[1] ? 4 : -2) + Math.round((r() - 0.5) * 8), bezet); });
  }
  /* de gemiddelde kwaliteit van de beste elf die in deze selectie zit: in de formatie die het best past, zonder te kijken naar fitheid, blessures of
     wie er opgesteld staat. Wie buiten zijn linie moet spelen, telt voor 80 procent */
  function krachtElf(spelers){
    var per = { KEE: [], VER: [], MID: [], AAN: [] }, best = 0;
    (spelers || []).forEach(function(s){ (per[ROLLEN[rolVan(s)][1]] || per.MID).push(s.kw || 0); });
    Object.keys(per).forEach(function(k){ per[k].sort(function(a, b){ return b - a; }); });
    Object.keys(FORMATIES).forEach(function(f){
      var som = per.KEE[0] || 0, n = 1, rest = [];
      ['VER', 'MID', 'AAN'].forEach(function(k, i){ var hoeveel = FORMATIES[f][i]; per[k].forEach(function(kw, j){ if (j < hoeveel){ som += kw; n++; } else rest.push(kw); }); });
      rest.sort(function(a, b){ return b - a; }).slice(0, 11 - n).forEach(function(kw){ som += kw * 0.8; });
      best = Math.max(best, som / 11);
    });
    return best;
  }
  /* hoe sterk een hele club is, in punten kwaliteit: de beste elf en de training samen. trGem: het gemiddelde niveau van de vijf trainingen */
  function clubKracht(spelers, trGem){ return krachtElf(spelers) + REGELS.trainTelt * (Math.max(1, trGem || 1) - 1); }
  /* (v722) boven de 80 loopt de waarde steil op (85 is ruim 1.000, 90 bijna 2.500): een topspeler is iets om voor te sparen.
     Tot en met 80 is er niets veranderd. */
  function waarde(kw){ var top = Math.max(0, kw - 80); return Math.max(40, Math.round((Math.pow(Math.max(0, kw - 40), 1.6) * 1.2 + 40 + 18 * top * top) / 10) * 10); }
  /* de waarde van voor v722: wat een speler oplevert die je nog voor de oude prijs kreeg */
  function waardeOud(kw){ return Math.max(40, Math.round((Math.pow(Math.max(0, kw - 40), 1.6) * 1.2 + 40) / 10) * 10); }
  /* het weeksalaris van een selectie: talenten en gehuurde spelers tellen niet mee */
  function salarisVan(spelers){ return Math.round((spelers || []).reduce(function(a, s){ return a + (s.jeugd || s.huur ? 0 : waarde(s.kw)); }, 0) * (REGELS.salaris || 0) / 10) * 10; }
  /* fitheid nu: na een wedstrijd herstelt een speler elk uur een beetje */
  function fitNu(s, t){ return Math.max(0, Math.min(100, Math.round((s.fit == null ? 100 : s.fit) + Math.max(0, t - (s.fitT || 0)) / UUR * REGELS.herstel * (s.herst || 1)))); }
  /* de beste elf voor een formatie: elke plek de beste fitte speler voor die positie. Niet per plek om de beurt
     (dan pakt de eerste plek een sterke speler uit een andere linie weg), maar steeds het beste paar van plek en
     speler over alle plekken. Op zijn eigen positie telt een speler voor 100%, elders in zijn linie voor 93%,
     in een andere linie voor 60% en een keeper in het veld (of andersom) voor 10%. */
  function besteElf(spelers, formatie, t){
    /* wie geschorst of geblesseerd is, speelt niet */
    var vrij = spelers.filter(function(s){ return !s.geschorst && !((s.blessure || 0) > (t || 0)) && !((s.academie || 0) > (t || 0)); });
    var pl = plekken(formatie), uit = pl.map(function(){ return ''; }), paren = [];
    /* (v718) dezelfde maat als pasBij, met de rij van de plek erbij. Eerst keek dit alleen naar de linie van de rol:
       een spits kwam dan op de buitenkant van het middenveld van een 4-4-2 (rol linksbuiten), terwijl de opstelling
       die plek terecht fout rekent. Een speler die niet past, komt er alleen als er echt niemand anders is. */
    var voorkeur = function(a, b, rij){ if (a === 'K' || b === 'K') return a === b ? 1 : 0.1; var pf = pasBij(a, b, rij); return pf < 1 ? (pf >= 0.8 ? 0.55 : 0.1) : a === b ? 1 : 0.93; };
    pl.forEach(function(p, i){ vrij.forEach(function(s){ paren.push([s.kw * (0.7 + 0.3 * fitNu(s, t) / 100) * voorkeur(rolVan(s), p.rol, p.pos), i, s.id]); }); });
    paren.sort(function(a, b){ return b[0] - a[0] || a[1] - b[1]; });
    var bezet = {};
    paren.forEach(function(x){ if (!uit[x[1]] && !bezet[x[2]]){ uit[x[1]] = x[2]; bezet[x[2]] = 1; } });
    /* te weinig fitte spelers: de lege plekken gaan naar wie er nog is, zodat er altijd elf namen staan */
    uit.forEach(function(id, i){ if (id) return; var r = spelers.filter(function(s){ return !bezet[s.id]; }).sort(function(x, y){ return y.kw - x.kw; })[0]; if (r){ uit[i] = r.id; bezet[r.id] = 1; } });
    return uit;
  }

  /* ---------- het speelschema: iedereen een keer thuis en een keer uit ---------- */
  function schema(n){
    var ids = []; for (var i = 0; i < n; i++) ids.push(i);
    var rondes = [];
    for (var r = 0; r < n - 1; r++){
      var paren = [];
      for (var k = 0; k < n / 2; k++){ var a = ids[k], b = ids[n - 1 - k]; paren.push(r % 2 ? [b, a] : [a, b]); }
      rondes.push(paren);
      ids.splice(1, 0, ids.pop());
    }
    return rondes.concat(rondes.map(function(p){ return p.map(function(x){ return [x[1], x[0]]; }); }));
  }

  /* ---------- kleuren, shirt en logo ---------- */
  var KLEUREN = [['#F26749', 'koraal'], ['#204ECF', 'diepblauw'], ['#EA9836', 'oker'], ['#83A5F2', 'lichtblauw'], ['#FBF6F1', 'wit'], ['#14224C', 'nachtblauw'],
    ['#9B6BF2', 'paars'], ['#F27BB0', 'roze'], ['#F2D649', 'geel'], ['#3CC6E8', 'ijsblauw'], ['#A8683A', 'kastanje'], ['#1A1C24', 'zwart'],
    ['#8C2B3A', 'bordeaux'], ['#F28A2E', 'oranje'], ['#D4A93A', 'goud'], ['#C9CED8', 'zilver'], ['#C9B3F2', 'lila'], ['#F6A38E', 'zalm'], ['#6B7280', 'grijs'], ['#0E6BA8', 'zeeblauw']];
  /* elke kleur mag: zes hexcijfers na een hekje (KLEUREN zijn de snelle keuzes) */
  function kleurOk(k){ return typeof k === 'string' && /^#[0-9A-Fa-f]{6}$/.test(k); }
  /* patronen voor het shirt: [id, naam, prijs]; de eerste vier zijn gratis */
  var PATRONEN = [['effen', 'Effen', 0], ['strepen', 'Strepen', 0], ['baan', 'Baan', 0], ['helft', 'Helften', 0],
    ['smal', 'Smalle strepen', 100], ['middenbaan', 'Middenbaan', 100], ['ringen', 'Ringen', 100], ['schouders', 'Schouders', 100],
    ['sjerp', 'Sjerp', 150], ['blokken', 'Blokken', 150], ['pijl', 'Pijl', 150], ['zijbanen', 'Zijbanen', 150],
    ['krijt', 'Krijtstreep', 100], ['vband', 'V-band', 100], ['schuin', 'Schuin gedeeld', 100], ['diagonaal', 'Diagonaal', 150],
    ['golf', 'Golven', 150], ['kruis', 'Kruis', 150], ['ruit', 'Ruiten', 200], ['verloop', 'Verloop', 200], ['ster', 'Ster', 200],
    ['wimpels', 'Wimpels', 150], ['zigzag', 'Zigzag', 150], ['stippen', 'Stippen', 200], ['pixels', 'Pixels', 200], ['bliksem', 'Bliksem', 200], ['pompebled', 'Pompeblêden', 200], ['pompstrepen', 'Strepen met pompeblêden', 250]];
  /* de hals van het shirt: [id, naam, prijs] */
  var HALZEN = [['rond', 'Ronde hals', 0], ['v', 'V-hals', 0], ['polo', 'Polokraag', 80]];
  function halsOk(h){ return HALZEN.some(function(x){ return x[0] === h; }) ? h : 'rond'; }
  function halsPrijs(h){ var x = HALZEN.filter(function(y){ return y[0] === h; })[0]; return x ? x[2] : 0; }
  /* een sponsor op de borst: hoogstens 14 tekens, letters, cijfers en spaties (de server haalt hem door het naamfilter) */
  function sponsorOk(s){ return String(s || '').replace(/[^A-Za-z0-9À-ÿ &.\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  var SPONSORPRIJS = 150;
  /* de letters van rugnummer en rugnaam: [id, naam, prijs] */
  var NRSTIJLEN = [['blok', 'Blok', 0], ['rond', 'Rond', 60], ['college', 'College', 100]];
  function nrStijlOk(s){ return NRSTIJLEN.some(function(x){ return x[0] === s; }) ? s : 'blok'; }
  function nrStijlPrijs(s){ var x = NRSTIJLEN.filter(function(y){ return y[0] === s; })[0]; return x ? x[2] : 0; }
  var BANDPRIJS = 60;
  /* de rug: een naam (hoogstens 10 letters) en een nummer (1 tot 99) */
  function rugOk(r){ r = r || {}; var n = parseInt(r.nr, 10); return { naam: String(r.naam || '').toUpperCase().replace(/[^A-ZÀ-Ý .\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10), nr: n >= 1 && n <= 99 ? n : 10 }; }
  function patroonOk(p){ return PATRONEN.some(function(x){ return x[0] === p; }) ? p : 'effen'; }
  function patroonPrijs(p){ var x = PATRONEN.filter(function(y){ return y[0] === p; })[0]; return x ? x[2] : 0; }
  var LOGOS = {
    vogel: { naam: 'Vogel', d: 'M7.5 19.5C11.5 15.6 16.6 15.9 20 21.2 23.4 15.9 28.5 15.6 32.5 19.5 28 18.6 23.6 20.4 20.9 26.4H19.1C16.4 20.4 12 18.6 7.5 19.5z' },
    ster: { naam: 'Ster', d: 'M20 11.1L22.76 18.8L30.94 19.05L24.47 24.05L26.76 31.9L20 27.3L13.24 31.9L15.53 24.05L9.06 19.05L17.24 18.8z' },
    kroon: { naam: 'Kroon', d: 'M10 29L10.8 17L15.6 22.6L20 14.6L24.4 22.6L29.2 17L30 29zM10 30.4h20v2.8h-20zM9.1 15.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0zM18.1 13a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0zM27.5 15.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0z',
      rijk: [['T', 'M20.3 32.8H10.4L8.6 17.8 14.4 23.2 20.3 12.8z'], ['T', 'M6.9 16.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z'], ['T', 'M18.1 10.8a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z', 'heel'], ['D', 'M10.7 28.2H20.3', 'lijn'], ['D', 'M13.6 30.5a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0z'], ['D', 'M20.3 29.3 19.1 30.5 20.3 31.7z'], ['D', 'M20.3 18 18.6 21.6 20.3 24.6z']] },
    golf: { naam: 'Golf', d: 'M10.5 15.2q2.4-2.6 4.75 0t4.75 0 4.75 0 4.75 0v2.9q-2.4 2.6-4.75 0t-4.75 0-4.75 0-4.75 0zM10.5 20.8q2.4-2.6 4.75 0t4.75 0 4.75 0 4.75 0v2.9q-2.4 2.6-4.75 0t-4.75 0-4.75 0-4.75 0zM10.5 26.4q2.4-2.6 4.75 0t4.75 0 4.75 0 4.75 0v2.9q-2.4 2.6-4.75 0t-4.75 0-4.75 0-4.75 0z' },
    bliksem: { naam: 'Bliksem', d: 'M24 10L13 24.2L19.2 24.2L16.4 34.5L27.4 19.4L21.2 19.4z' },
    toren: { naam: 'Toren', d: 'M13.2 33V19.4H12V12.6h3.2v2.6h2.9v-2.6h3.8v2.6h2.9v-2.6H28v6.8h-1.2V33h-4.9v-3.8a1.9 1.9 0 0 0-3.8 0V33z' },
    bal: { naam: 'Bal', d: 'M9.5 22a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0 -21 0z', gat: 'M12.6 13.6Q19.4 22 12.6 30.4l1.1.9Q21.2 22 13.7 12.7zM27.4 13.6Q20.6 22 27.4 30.4l-1.1.9Q18.8 22 26.3 12.7z' },
    anker: { naam: 'Anker', d: 'M17.3 12.6a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM18.85 14.6h2.3v17.2h-2.3zM14.6 17.4h10.8v2.2h-10.8zM10.6 22.6a9.4 9.4 0 0 0 18.8 0h-2.3a7.1 7.1 0 0 1-14.2 0zM11.75 19.2L9 24.2L14.5 24.2zM28.25 19.2L25.5 24.2L31 24.2z', gat: 'M18.75 12.6a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0 -2.5 0z',
      rijk: [['T', 'M20.3 15.2H18.7V18.2H14.2V20.6H18.7V30.1C15.3 29.5 12.9 27 12.3 23.7L14.4 24 10.6 18.6 7.4 24.8 9.7 24.1C10.7 29.6 14.9 33.3 20.3 33.9z'], ['T', 'M16.5 12.2a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z', 'heel'], ['D', 'M18.5 12.2a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z', 'heel']] },
    molen: { naam: 'Molen', d: 'M14.8 33.4L16.8 22.4L20 18.6L23.2 22.4L25.2 33.4zM21.48 19.01L28.41 25.94L25.94 28.42L20.71 23.18zM19.79 20.28L12.86 27.21L10.38 24.74L15.62 19.51zM18.52 18.59L11.59 11.66L14.06 9.18L19.29 14.42zM20.21 17.32L27.14 10.39L29.62 12.86L24.38 18.09zM18.1 18.8a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0z' },
    vis: { naam: 'Vis', d: 'M7.6 22C11.4 15.6 20.4 14.6 25.6 21.2v1.6C20.4 29.4 11.4 28.4 7.6 22zM24.6 22L32.4 16.2L30.4 22L32.4 27.8zM14.6 17.3L18.6 13.4L21.4 17z', gat: 'M11.4 21a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0z' },
    boom: { naam: 'Boom', d: 'M20 9.6L25.6 16.4L14.4 16.4zM20 12.8L27.8 22.2L12.2 22.2zM20 17.2L30 28L10 28zM18.3 27.4h3.4v5.8h-3.4z' },
    vlam: { naam: 'Vlam', d: 'M20 9.4c.9 4.9 7.6 7.6 7.6 14.4a7.6 7.6 0 0 1-15.2 0c0-3.2 1.7-5.7 3.7-7.1.1 2.3 1 3.8 2.4 4.5-.8-4.4.2-8.6 1.5-11.8z' },
    zon: { naam: 'Zon', d: 'M14.6 22a5.4 5.4 0 1 0 10.8 0a5.4 5.4 0 1 0 -10.8 0zM27.06 20.57L31.6 22L27.06 23.43zM26.73 24.56L28.83 27.1L25.58 26.55zM24.77 27.4L25.8 32.05L22.29 28.83zM21.15 29.11L20 32.2L18.85 29.11zM17.71 28.83L14.2 32.05L15.23 27.4zM14.42 26.55L11.17 27.1L13.27 24.56zM12.94 23.43L8.4 22L12.94 20.57zM13.27 19.44L11.17 16.9L14.42 17.45zM15.23 16.6L14.2 11.95L17.71 15.17zM18.85 14.89L20 11.8L21.15 14.89zM22.29 15.17L25.8 11.95L24.77 16.6zM25.58 17.45L28.83 16.9L26.73 19.44z', prijs: 60 },
    maan: { naam: 'Maan', d: 'M9.2 22a10.8 10.8 0 1 0 21.6 0a10.8 10.8 0 1 0 -21.6 0z', gat: 'M16 18.6a9.2 9.2 0 1 0 18.4 0a9.2 9.2 0 1 0 -18.4 0z', prijs: 60 },
    pompebled: { naam: 'Pompeblêd', d: 'M21.48 21.17C23.12 18.83 25.47 17.81 27.66 19.14C30.16 20.62 30.78 24.22 28.83 27.03C26.25 30.7 22.5 32.34 19.22 32.19C15.94 32.03 13.28 30.78 11.56 27.89C9.53 24.38 9.38 19.53 12.03 15.47C13.75 12.81 17.5 11.88 20.0 13.75C22.5 15.7 21.88 18.52 20.23 20.31C19.84 20.86 20.23 21.48 20.86 21.44C21.12 21.42 21.34 21.34 21.48 21.17z', prijs: 60 },
    hart: { naam: 'Hart', d: 'M20 32.6C13 27.7 9 23.7 9 18.6 9 15.2 11.6 12.4 14.8 12.4c2.2 0 4.1 1.2 5.2 3 1.1-1.8 3-3 5.2-3 3.2 0 5.8 2.8 5.8 6.2 0 5.1-4 9.1-11 14z', prijs: 60 },
    kruis: { naam: 'Kruis', d: 'M17.5 10.5h5v8.9h8.6v5h-8.6v9.1h-5v-9.1H8.9v-5h8.6z', prijs: 60 },
    berg: { naam: 'Berg', d: 'M7.4 31.4L16 15.6L20.6 23.4L24.2 18L32.6 31.4z', prijs: 60 },
    diamant: { naam: 'Diamant', d: 'M14 12.8L26 12.8L31.2 19L20 32.6L8.8 19z', prijs: 60 },
    raket: { naam: 'Raket', d: 'M20 9c3.7 2.9 5.3 7.6 5.1 13.6v4.6H14.9v-4.6C14.7 16.6 16.3 11.9 20 9zM15.1 21L10.8 27.2L10.8 30.2L15.1 27.2zM24.9 21L29.2 27.2L29.2 30.2L24.9 27.2zM17.1 28.4h5.8l-1 3.3L20 34.6l-1.9-2.9z', gat: 'M17.9 17.2a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0 -4.2 0z', prijs: 60 },
    kompas: { naam: 'Kompas', d: 'M20 10L21.84 20.16L32 22L21.84 23.84L20 34L18.16 23.84L8 22L18.16 20.16zM25.37 16.63L22 22L25.37 27.37L20 24L14.63 27.37L18 22L14.63 16.63L20 20z', prijs: 60 },
    kroonster: { naam: 'Drie sterren', d: 'M12.2 18.6L13.49 22.22L17.34 22.33L14.29 24.68L15.37 28.37L12.2 26.2L9.03 28.37L10.11 24.68L7.06 22.33L10.91 22.22zM20 11L21.59 15.42L26.28 15.56L22.57 18.43L23.88 22.94L20 20.3L16.12 22.94L17.43 18.43L13.72 15.56L18.41 15.42zM27.8 18.6L29.09 22.22L32.94 22.33L29.89 24.68L30.97 28.37L27.8 26.2L24.63 28.37L25.71 24.68L22.66 22.33L26.51 22.22z', prijs: 80 },
    leeuw: { naam: 'Leeuwenkop', d: 'M10.8 22.4a9.2 9.2 0 1 0 18.4 0a9.2 9.2 0 1 0 -18.4 0zM17.3 13a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM21.38 13.93a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM24.65 16.54a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM26.46 20.31a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM26.46 24.49a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM24.65 28.26a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM21.38 30.87a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM17.3 31.8a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM13.22 30.87a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM9.95 28.26a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM8.14 24.49a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM8.14 20.31a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM9.95 16.54a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0zM13.22 13.93a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0z', gat: 'M20 15.6c3.8 0 6.4 2.8 6.4 6.6 0 4.2-2.8 7.6-6.4 7.6s-6.4-3.4-6.4-7.6c0-3.8 2.6-6.6 6.4-6.6z', terug: 'M16.4 21.4a1 1 0 1 0 2 0a1 1 0 1 0 -2 0zM21.6 21.4a1 1 0 1 0 2 0a1 1 0 1 0 -2 0zM18.1 24.2L21.9 24.2L20 26.4zM19.55 26h0.9v1.6h-0.9zM17.4 28.2q2.6 1.6 5.2 0l.4.7q-3 2-6 0z', prijs: 100 },
    adelaar: { naam: 'Adelaar', d: 'M18.2 19.6L16.27 17.97L14.36 16.4L12.45 14.9L10.56 13.47L8.67 12.1L6.8 10.8L9 14.2L6.4 14.8L9.2 17.6L6.8 18.6L10 21L8.4 22.4L12.4 23.6L11.6 25.2L17.6 25.6zM22.4 25.6L28.4 25.2L27.6 23.6L31.6 22.4L30 21L33.2 18.6L30.8 17.6L33.6 14.8L31 14.2L33.2 10.8L31.33 12.1L29.44 13.47L27.55 14.9L25.64 16.4L23.73 17.97L21.8 19.6zM20 16.4c2.4 0 3.8 2.6 3.8 6.6 0 3.8-1.6 6.4-3.8 6.4s-3.8-2.6-3.8-6.4c0-4 1.4-6.6 3.8-6.6zM17.6 13.6a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0zM18.5 14.8h3v2.6h-3zM21.3 12.3L24.6 13.2L24.3 15.1L23.4 14.4L21.4 15.1zM17.6 27.6L22.4 27.6L24.4 33L22 31.8L20 33.6L18 31.8L15.6 33z', prijs: 100 },
    schild2: { naam: 'Kasteel', d: 'M9.6 15.4h6.4v17.8h-6.4zM24 15.4h6.4v17.8h-6.4zM16 20.6h8v12.6h-8zM9.6 13.2h1.6v2.4h-1.6zM12 13.2h1.6v2.4h-1.6zM14.4 13.2h1.6v2.4h-1.6zM24 13.2h1.6v2.4h-1.6zM26.4 13.2h1.6v2.4h-1.6zM28.8 13.2h1.6v2.4h-1.6zM16.6 18.8h1.5v1.9h-1.5zM19.25 18.8h1.5v1.9h-1.5zM21.9 18.8h1.5v1.9h-1.5z', gat: 'M17.9 33.2v-4.6a2.1 2.1 0 0 1 4.2 0v4.6z', prijs: 80 },
    /* (v834) nooit twee schichten naast elkaar. Het id blijft, want een club kan het symbool al gekocht hebben */
    bliksem2: { naam: 'Bliksem met vonken', d: 'M22.5 11.5L12.5 24.5L18.6 24.5L16 34.5L27 20.6L20.8 20.6zM10.5 13l1.5 3 3 1.5-3 1.5-1.5 3-1.500-3-3-1.5 3-1.5zM29 26l1.4 2.6 2.600 1.400-2.600 1.400-1.400 2.600-1.400-2.600-2.600-1.400 2.600-1.400z', prijs: 80 },
    voetbal: { naam: 'Voetbal', d: 'M9 22a11 11 0 1 0 22 0a11 11 0 1 0 -22 0z', gat: 'M20 18.3L23.52 20.86L22.17 24.99L17.83 24.99L16.48 20.86zM20 15L16.77 12.65L18 8.85L22 8.85L23.23 12.65zM20.4 18.3L20.4 15L19.6 15L19.6 18.3zM26.66 19.84L27.89 16.04L31.89 16.04L33.12 19.84L29.89 22.19zM23.64 21.24L26.78 20.22L26.53 19.46L23.4 20.48zM24.11 27.66L28.11 27.66L29.35 31.46L26.11 33.81L22.88 31.46zM21.85 25.23L23.79 27.9L24.44 27.43L22.5 24.76zM15.89 27.66L17.12 31.46L13.89 33.81L10.65 31.46L11.89 27.66zM17.5 24.76L15.56 27.43L16.21 27.9L18.15 25.23zM13.34 19.84L10.11 22.19L6.88 19.84L8.11 16.04L12.11 16.04zM16.6 20.48L13.47 19.46L13.22 20.22L16.36 21.24z', prijs: 60 },
    haan: { naam: 'Haan', d: 'M14 21.6C14 17.6 19 16 22.6 18.6 25 20.2 27.4 21 28.4 23.6 29.6 27.4 26.4 30.6 21.6 30.6 17.4 30.6 14 27.4 14 23.8zM22.2 19.4C22 16.6 22.6 14.2 24.2 12.9 25.8 11.6 28 12.2 28.4 14L28.8 15.6C27.6 16 27 17.2 27.2 19 27.4 20.6 27.8 21.6 28.4 22.6zM23 11.9a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0zM24.35 11a1.45 1.45 0 1 0 2.9 0a1.45 1.45 0 1 0 -2.9 0zM26.05 11.6a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0 -2.5 0zM28.2 13.5L30.8 14.6L28.4 15.5zM27.2 16.7a1 1 0 1 0 2 0a1 1 0 1 0 -2 0zM15.2 22C11.2 20 9.8 15.4 11.6 11.4 11.8 15.4 13.8 18.4 16.8 19.6zM16 20.6C14.2 16.8 14.8 12.6 17.8 10.4 16.8 13.8 17.4 16.6 19 18.4zM14.6 23.6C10.8 24 8.4 21.6 8 18.2 10 20.8 12.4 21.6 14.8 21.4zM19.76 29.89L19.16 33.29L20.44 33.51L21.04 30.11zM22.75 30.08L23.15 33.48L24.45 33.32L24.05 29.92zM19.71 32.81L17.11 33.31L17.29 34.29L19.89 33.79zM23.71 33.79L26.31 34.29L26.49 33.31L23.89 32.81z', gat: 'M25.95 14.1a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0z', prijs: 80,
      rijk: [['T', 'M15.4 14.8C14.2 12.2 15.2 9.8 17.4 10 17.9 8.1 20.3 7.8 21.3 9.6 22.9 8.6 24.9 9.8 24.5 12L24.3 14.8z', 'heel'], ['T', 'M13.8 33.6C12.8 28.2 12.4 23.4 13.4 19.2 14.3 15.4 17.1 13.4 20.5 13.4 23.5 13.4 25.5 15.2 26.1 17.6L26 20.6C26.7 24.4 27 29 26.4 33.6L23.8 31.2 21.2 34 18.6 31.2 16.2 33.8z', 'heel'], ['T', 'M25.6 16.8 31.8 18.6 25.9 20.4z', 'heel'], ['T', 'M24.4 20.4C26.6 20.8 27.5 22.9 26.6 25 25.7 26.7 23.8 26.2 23.6 24.3z', 'heel'], ['D', 'M20.5 17.2a1.15 1.15 0 1 0 2.3 0 1.15 1.15 0 1 0-2.3 0z', 'heel'], ['D', 'M15.8 24.6 17.6 27.8M19.4 24 20.9 27.4', 'heel lijn']] },
    paard: { naam: 'Paard', d: 'M22.2 9.4L23.6 12.2 25 9.6 26 13.4C29.6 16 31 21.2 30 26.4L28.6 33.4H16.6C17.4 30 18.2 27.6 18.6 25.4 17 25.8 15.6 25.4 14.4 24.8 12.6 24.6 11 24 10.8 22.6 10.6 21.4 11.4 20.6 12.4 19.8L17.6 14.6C18.8 13.4 20.2 12.6 21.2 12.4zM24.4 11.4C28.6 11 32 13.8 32.4 17.6 31.6 17 30.8 16.8 30.2 17 32.4 18.6 33.2 21.4 32.6 24.4 31.8 23.6 31 23.2 30.2 23.2 30.8 25.4 30.4 27.4 29.6 28.6 28 23 27.4 17.6 24.4 11.4z', gat: 'M18.4 16.6L20.6 16L19.8 17.6zM12 22.2a0.6 0.6 0 1 0 1.2 0a0.6 0.6 0 1 0 -1.2 0z', prijs: 100 },
    wolf: { naam: 'Wolf', d: 'M11.6 10.4L16.4 16L23.6 16L28.4 10.4L29.2 19.4L31.4 22.2L26.6 26.2L23.2 32.6L20 34.2L16.8 32.6L13.4 26.2L8.6 22.2L10.8 19.4z', gat: 'M13.4 13.4L15.8 16.6L13.8 18.2zM26.2 18.2L24.2 16.6L26.6 13.4zM14.8 21.2L18.4 22.4L17.4 23.6zM25.2 21.2L21.6 22.4L22.6 23.6zM18.4 28.6L21.6 28.6L20 30.6z', prijs: 100 },
    schip: { naam: 'Schip', d: 'M8.6 25H31.4L28.2 31.8H11.8zM19.3 9.8h1.4v15.4h-1.4zM13 12.6Q20 11.2 27 12.6 28.2 17.2 27 22.6 20 21.2 13 22.6 11.8 17.2 13 12.6zM20.7 9.8L24.8 10.9L20.7 12z', prijs: 80 },
    sleutels: { naam: 'Sleutels', d: 'M11.53 14.88a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0zM15.86 17.84L17.32 16.78L26.84 29.88L25.38 30.94zM23.78 25.68L26.29 23.86L27.23 25.15L24.73 26.97zM25.55 28.1L28.06 26.28L29 27.58L26.49 29.4zM21.87 14.88a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0zM22.68 16.78L24.14 17.84L14.62 30.94L13.16 29.88zM17.67 26.74L20.18 28.56L19.24 29.85L16.73 28.03zM15.91 29.16L18.42 30.99L17.48 32.28L14.97 30.46z', gat: 'M13.23 14.88a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0zM23.57 14.88a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0z', prijs: 80 },
    klaver: { naam: 'Klaverblad', d: 'M20 21C18.82 19.43 14.71 16.69 14.71 13.55C14.71 11.59 16.28 10.42 17.65 10.42C18.82 10.42 19.61 11.2 20 12.18C20.39 11.2 21.18 10.42 22.35 10.42C23.72 10.42 25.29 11.59 25.29 13.55C25.29 16.69 21.18 19.43 20 21zM20 21C21.95 20.77 26.38 18.57 29.1 20.14C30.79 21.12 31.03 23.07 30.34 24.26C29.75 25.27 28.68 25.56 27.64 25.41C28.29 26.24 28.58 27.31 27.99 28.33C27.3 29.52 25.5 30.29 23.8 29.31C21.09 27.74 20.77 22.8 20 21zM20 21C19.23 22.8 18.91 27.74 16.2 29.31C14.5 30.29 12.7 29.52 12.01 28.33C11.42 27.31 11.71 26.24 12.36 25.41C11.32 25.56 10.25 25.27 9.66 24.26C8.97 23.07 9.21 21.12 10.9 20.14C13.62 18.57 18.05 20.77 20 21zM18.4 21a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0zM19.1 21.6Q19.6 28.2 15.6 33.6l1.6 1Q21.8 28.2 20.9 21.6z', prijs: 60 },
    kanon: { naam: 'Kanon', d: 'M10.8 27.4a5.6 5.6 0 1 0 11.2 0a5.6 5.6 0 1 0 -11.2 0zM12.08 21.07L27.59 17.87L28.48 20.95L13.62 26.46zM9.8 21.1L12.1 20.44L13.98 26.98L11.67 27.64zM26.8 17.27L29.1 16.61L30.43 21.22L28.12 21.88zM7.97 24.65a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0z', gat: 'M12.3 27.4a4.1 4.1 0 1 0 8.2 0a4.1 4.1 0 1 0 -8.2 0z', terug: 'M14.9 27.4a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0zM16.4 27.9L20.8 27.9L20.8 26.9L16.4 26.9zM15.97 27.65L18.17 31.46L19.03 30.96L16.83 27.15zM15.97 27.15L13.77 30.96L14.63 31.46L16.83 27.65zM16.4 26.9L12 26.9L12 27.9L16.4 27.9zM16.83 27.15L14.63 23.34L13.77 23.84L15.97 27.65zM16.83 27.65L19.03 23.84L18.17 23.34L15.97 27.15zM12.08 21.07L27.59 17.87L28.48 20.95L13.62 26.46zM9.8 21.1L12.1 20.44L13.98 26.98L11.67 27.64zM26.8 17.27L29.1 16.61L30.43 21.22L28.12 21.88zM7.97 24.65a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0z', prijs: 100 },
    drietand: { naam: 'Drietand', d: 'M19 19h2v14.4h-2zM17.4 19.4h5.2v1.8h-5.2zM19 11.4h2v9h-2zM20 7.4L22.6 11.4L21.1 10.9L21.1 12L18.9 12L18.9 10.9L17.4 11.4zM13.1 8.4L15.7 12.4L14.2 11.9L14.2 13L12 13L12 11.9L10.5 12.4zM26.9 8.4L29.5 12.4L28 11.9L28 13L25.8 13L25.8 11.9L24.3 12.4zM12 12.8h2.2v3.4q0 3 5.8 3t5.8-3v-3.4h2.2v3.6q0 5.4-8 5.4t-8-5.4zM18.5 34.4a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0z', prijs: 80 },
    blad: { naam: 'Blaadje', d: 'M11.6 9.8L24.4 9.8L29.4 14.8L29.4 34.4L11.6 34.4z', gat: 'M24 9.8L25.1 9.8L25.1 14.1L29.4 14.1L29.4 15.2L24 15.2zM14.6 18.2h11.8v1.7h-11.8zM14.6 22.6h11.8v1.7h-11.8zM14.6 27h11.8v1.7h-11.8zM14.6 31.4h7v1.7h-7z', prijs: 60 },
    /* grote symbolen in lagen, zoals op een clubwapen: [kleur, pad, opties]. T is de tekenkleur, D de kleur van het veld (uitgespaard).
       Zonder 'heel' is het pad de linkerhelft en wordt het gespiegeld; 'lijn' tekent een lijn in plaats van een vlak. */
    kopleeuw: { naam: 'Leeuwenkop', prijs: 100, rijk: [['T', 'M20.3 8.6 16.8 11.2 14 9 12.8 12.6 9.3 12 10 15.6 6.6 17.2 8.8 20.4 6.4 23.6 9.2 25.8 8 29.4 11.8 29.6 12.6 33.2 16 31.6 18 34.6 20.3 32.8z'],
      ['D', 'M20.3 13.8C16.4 13.8 13.4 16.4 13.4 20.6 13.4 23.4 14.6 24.6 15.4 26.6 16.2 28.8 18 30.6 20.3 31z'], ['T', 'M14.9 19.6 18 20.6 17.6 22 15 21.3z'], ['T', 'M20.3 24.4H17.9L20.3 27z'], ['T', 'M20.3 27v1.3q-1.5 1.5-3 .3', 'lijn']] },
    kopstier: { naam: 'Stierenkop', prijs: 100, rijk: [['T', 'M20.3 16.2 16.6 15.6C14.2 15 12.8 13.6 11.6 10.6 8.6 12.8 8.4 17.2 12 19.4L13.8 20 9.8 22 13.4 23.4C13.6 27.4 15 30.8 17.2 32.8L20.3 33.8z'],
      ['D', 'M14.4 22 17.4 22.9 16.9 24.2 14.4 23.5z'], ['D', 'M17.2 30.2a.9.9 0 1 0 1.8 0 .9.9 0 1 0-1.8 0z'], ['D', 'M15.4 28.2q2.4-1.2 4.9-1.2', 'lijn'], ['T', 'M17.9 34.4a2.1 2.1 0 1 0 4.2 0', 'heel lijn']] },
    kopwolf: { naam: 'Wolvenkop', prijs: 100, rijk: [['T', 'M20.3 15.8 17.4 14.6 12.8 8.4 11.6 16.2 9 20 10.8 21.2 8.4 24.8 11.6 25 11 27.8 14.2 27.4 17.4 32.8 20.3 34.2z'],
      ['D', 'M13.5 11.8 13 15.8 15.5 14.6z'], ['D', 'M13.8 19.6 17.6 21.2 16.6 22.3 14.1 21.5z'], ['D', 'M20.3 30.4H18.3L20.3 32.6z'], ['D', 'M12.6 24.4 16.4 27.4 17.8 30.4', 'lijn']] },
    arend: { naam: 'Arend', prijs: 100, rijk: [['T', 'M20.3 10.8C19 10.8 18.1 11.9 18.1 13.4L17.8 17.2 13 13.4 6.8 11.8 8.8 14.6 5.8 15 8.6 17.4 6.2 18.8 9.4 20.2 7.4 22 10.8 22.6 9.6 24.6 13.4 24.2 16 22.6 16.6 26 14 30.4 16.6 29.6 17.4 33 18.9 30.2 20.3 34z'],
      ['D', 'M20.3 14 18.9 14.6 20.3 18.2z'], ['D', 'M18.5 12.6 19.8 13.2 19.7 13.9 18.6 13.5z'], ['D', 'M12.4 16.6 15.6 19.6M10.6 19.4 14.6 21.4', 'lijn'], ['D', 'M20.3 21.4 18.6 23.2 20.3 25.4z']] },
    kopuil: { naam: 'Uil', prijs: 100, rijk: [['T', 'M20.3 12.8 16.8 12.2 13.4 9.4 13 13.6C11 16 10.4 19 10.6 22.4 10.9 27.8 14.2 32.4 20.3 33.6z'],
      ['D', 'M12.3 18.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z'], ['T', 'M14.6 18.6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z'], ['D', 'M20.3 19.6 18.8 21.2 20.3 23.8z'], ['D', 'M14.4 26.2 15.9 27.5 17.4 26.2M17.2 29.4 18.6 30.6 20 29.4', 'lijn']] },
    kophert: { naam: 'Hert', prijs: 100, rijk: [['T', 'M20.3 21.2 17.4 20.6 14.4 18.2 13.6 21 15.6 23.2C15.6 27.8 17 31.4 20.3 34.2z'],
      ['T', 'M17.8 19.8 16.6 15.4 16.2 10 14.8 13.8 12.6 14.2 10 10.2 10.4 14.8 7.4 12.6 9.4 17 13.2 17.6 15.4 20.2z'], ['D', 'M16.8 24.2a.75.75 0 1 0 1.5 0 .75.75 0 1 0-1.5 0z'], ['D', 'M20.3 31.2H18.7L20.3 33.2z']] },
    kopbeer: { naam: 'Berenkop', prijs: 100, rijk: [['T', 'M20.3 12.4C18.2 12.4 16.4 12.9 15 13.8 14.6 11.6 12.4 10.4 10.6 11.6 8.8 12.8 8.8 15.4 10.6 16.6 9.6 18.6 9.2 20.8 9.4 23 9.8 28.8 14 33.2 20.3 33.6z'],
      ['D', 'M10.5 13.8a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0z'], ['D', 'M14.4 20.4a1 1 0 1 0 2 0 1 1 0 1 0-2 0z'], ['D', 'M20.3 23.6C17.3 23.6 15.6 25.4 15.6 27.4 15.6 29.6 17.6 31 20.3 31z'],
      ['T', 'M20.3 25H18.2Q18.4 26.9 20.3 27.3z'], ['T', 'M20.3 27.3v1.4q-1 1-2.2.4', 'lijn']] },
    kopvos: { naam: 'Vossenkop', prijs: 100, rijk: [['T', 'M20.3 17.6 17 16.6 11.6 8.4 10 17.6 7.2 21.6 12.8 26.8 20.3 34.4z'],
      ['D', 'M12.3 12 11.7 16.8 15 15.8z'], ['D', 'M8.8 21.8 12.8 22.4 16.6 28.6 13 26.6z'], ['D', 'M14.2 20.4 17.4 21.6 16.6 22.6 14.4 22z'], ['D', 'M20.3 31.8H18.7L20.3 34z']] },
    burchttoren: { naam: 'Burchttoren', prijs: 100, rijk: [['T', 'M20.3 33.4H12V30.8H13.6L14.3 19.6H12V13.2H14.3V15.4H16.4V13.2H18.6V15.4H20.3z'],
      ['D', 'M20.3 33.4V27.6C18.4 27.6 17.6 28.9 17.6 30.4V33.4z'], ['D', 'M20.3 20.6H19.1V24.2H20.3z'], ['T', 'M19.7 13.4V8.2L24.8 9.7 20.9 11.2V13.4z', 'heel']] },
    zeilschip: { naam: 'Zeilschip', prijs: 100, rijk: [['T', 'M8.6 27.2H31.4L28.6 32.4H11.6z', 'heel'], ['T', 'M19.4 9.6H20.6V27.2H19.4z', 'heel'], ['T', 'M21.6 11.8C26.8 14.2 28.2 19.8 27.6 25.4H21.6z', 'heel'],
      ['T', 'M18.4 14C14.4 16.4 12.8 20.8 12.8 25.4H18.4z', 'heel'], ['T', 'M20.6 9.6 24.4 10.6 20.6 11.8z', 'heel'], ['T', 'M8.6 35.2q2.85-2 5.7 0t5.7 0 5.7 0 5.7 0', 'heel lijn'], ['D', 'M10.8 29.3H29.6', 'heel lijn']] }
  };
  /* een ster met n punten (buitenstraal r1, binnenstraal r2), als pad */
  function sterPad(cx, cy, r1, r2, n){
    var p = [];
    for (var i = 0; i < n * 2; i++){ var r = i % 2 ? r2 : r1, a = Math.PI * i / n - Math.PI / 2; p.push((cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2)); }
    return 'M' + p.join('L') + 'z';
  }
  function symboolPrijs(l){ return (LOGOS[l] && LOGOS[l].prijs) || 0; }
  function logoOk(l){ return Object.prototype.hasOwnProperty.call(LOGOS, l) ? l : 'vogel'; }
  /* de vorm van het logo: [id, naam, prijs, pad] */
  var LOGOVORMEN = [['schild', 'Schild', 0, 'M20 2 37 8v14c0 11-7 18-17 22C10 40 3 33 3 22V8z'], ['rond', 'Rond', 0, 'M20 3.5a19 19 0 1 0 .01 0z'],
    ['wapen', 'Wapen', 100, 'M3 4h34v16c0 12-8 19-17 23C11 39 3 32 3 20z'], ['ruit', 'Ruit', 100, 'M20 2 38 23 20 44 2 23z'], ['zeshoek', 'Zeshoek', 150, 'M20 2l17 10v21L20 43 3 33V12z'],
    ['banier', 'Banier', 150, 'M4 3h32v38l-16-7-16 7z'], ['ster', 'Ster', 200, sterPad(20, 24, 20, 12, 5)], ['ovaal', 'Ovaal', 100, 'M20 2c10 0 17 9.5 17 21s-7 21-17 21S3 34.5 3 23 10 2 20 2z'],
    /* vormen zoals je ze bij echte clublogo's ziet: een schild met kroonrand, een punt en een modern blok */
    ['kroon', 'Kroonschild', 150, 'M3 13V4l6 5 5.5-6L20 9l5.5-6L31 9l6-5v18c0 11-8 18-17 22C11 40 3 33 3 22z'], ['punt', 'Punt', 150, 'M3 4h34v9L20 44 3 13z'],
    ['blok', 'Blok', 150, 'M9 3h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6z'],
    ['rondkroon', 'Gekroonde badge', 200, 'M8 12 6 3l6 4 4-5 4 5 4-5 4 5 6-4-2 9a17 17 0 1 1-24 0z'], ['spits', 'Spits schild', 150, 'M20 2l17 6v14c0 11-8 18-17 22C11 40 3 33 3 22V8z'],
    ['burcht', 'Burcht', 150, 'M3 4h6v4h5V4h12v4h5V4h6v18c0 11-8 18-17 22C11 40 3 33 3 22z']];
  /* de vulling van het logo: [id, naam, prijs] */
  var LOGOVULLING = [['effen', 'Effen', 0], ['helft', 'Helften', 80], ['strepen', 'Strepen', 80], ['band', 'Band', 80], ['rand', 'Dubbele rand', 80],
    ['ring', 'Ring', 80], ['kwart', 'Vier vakken', 80], ['smal', 'Smalle strepen', 80], ['schuin', 'Schuine baan', 80], ['kruis', 'Kruis', 80], ['kop', 'Kop', 80],
    ['stralen', 'Zonnestralen', 100], ['chevron', 'Chevrons', 100], ['golven', 'Golven', 100], ['blokken', 'Geblokt', 100], ['sterren', 'Drie sterren', 100], ['lauwer', 'Lauwerkrans', 100]];
  /* de clubnaam in het logo: [id, naam]. De tekst zelf kiest de leerling niet: de server zet de clubnaam en het jaar erachter. */
  var LOGOEXTRA = [['', 'Zonder naam'], ['naamring', 'Naam in een ring'], ['lint', 'Naam op een lint']];
  function logoTekst(t){ return String(t || '').toUpperCase().replace(/[^A-Z0-9 .'\u00C0-\u017F-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24); }
  function vormDelen(v){
    var d = String(v || '').split(':'), vorm = LOGOVORMEN.some(function(x){ return x[0] === d[0]; }) ? d[0] : 'schild', vul = LOGOVULLING.some(function(x){ return x[0] === d[1]; }) ? d[1] : 'effen';
    var extra = d[2] && LOGOEXTRA.some(function(x){ return x[0] === d[2]; }) ? d[2] : '';
    return { vorm: vorm, vul: vul, extra: extra, tekst: extra ? logoTekst(d[3]) : '', jaar: extra && /^\d{4}$/.test(d[4] || '') ? d[4] : '' };
  }
  /* wat bewaard wordt: vorm, vulling en of de naam erin staat, zonder tekst */
  function vormOk(v){ var d = vormDelen(v); return d.extra ? d.vorm + ':' + d.vul + ':' + d.extra : d.vorm + (d.vul !== 'effen' ? ':' + d.vul : ''); }
  /* wat getekend wordt: met de clubnaam en het jaar van oprichting erachter */
  function vormVol(v, naam, jaar){ var b = vormOk(v); return vormDelen(b).extra ? b + ':' + logoTekst(naam) + ':' + (/^\d{4}$/.test(String(jaar || '')) ? jaar : '') : b; }
  function vormPrijs(v){ var x = LOGOVORMEN.filter(function(y){ return y[0] === vormDelen(v).vorm; })[0]; return x ? x[2] : 0; }
  function vulPrijs(v){ var x = LOGOVULLING.filter(function(y){ return y[0] === v; })[0]; return x ? x[2] : 0; }
  /* wat een onderdeel kost, aan de sleutel in club.bezit: p: patroon, h: hals, v: logovorm, l: vulling, s: symbool, b: sponsor */
  function uiterlijkPrijs(k){
    var s = String(k || ''), x = s.slice(2);
    return s[0] === 'p' ? patroonPrijs(x) : s[0] === 'h' ? halsPrijs(x) : s[0] === 'n' ? nrStijlPrijs(x) : s === 'a:band' ? BANDPRIJS : s[0] === 'v' ? vormPrijs(x) : s[0] === 'l' ? vulPrijs(x) : s[0] === 's' ? symboolPrijs(x) : s === 'b:sponsor' ? SPONSORPRIJS : 0;
  }
  function lettersOk(l){ l = String(l || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); return l; }
  function kleurAfstand(a, b){
    var x = parseInt(String(a).slice(1), 16), y = parseInt(String(b).slice(1), 16), dr = ((x >> 16) & 255) - ((y >> 16) & 255), dg = ((x >> 8) & 255) - ((y >> 8) & 255), db = (x & 255) - (y & 255);
    return Math.sqrt(0.299 * dr * dr + 0.587 * dg * dg + 0.114 * db * db) / 255;
  }
  function helderheid(k){ var x = parseInt(String(k).slice(1), 16); return (((x >> 16) & 255) * 0.299 + ((x >> 8) & 255) * 0.587 + (x & 255) * 0.114) / 255; }
  /* een tenue: shirt (twee kleuren en een patroon), mouwen, kraag, broek en sokken */
  function tenue(x, basis){
    x = x || {}; basis = basis || {};
    var k1 = kleurOk(x.k1) ? x.k1 : (basis.k1 || '#F26749'), k2 = kleurOk(x.k2) ? x.k2 : (basis.k2 || '#FBF6F1');
    var kraag = kleurOk(x.kraag) ? x.kraag : k2;
    return { k1: k1, k2: k2, patroon: patroonOk(x.patroon || basis.patroon), mouw: kleurOk(x.mouw) ? x.mouw : k1, kraag: kraag, boord: kleurOk(x.boord) ? x.boord : kraag,
      hals: halsOk(x.hals || basis.hals), broek: kleurOk(x.broek) ? x.broek : (basis.broek || '#FBF6F1'), sok: kleurOk(x.sok) ? x.sok : k1,
      sokband: kleurOk(x.sokband) ? x.sokband : k2, nrStijl: nrStijlOk(x.nrStijl), band: !!x.band, bandKleur: kleurOk(x.bandKleur) ? x.bandKleur : '#F2D649' };
  }
  /* alle tenues van een club, ook voor een club van voor de tenues (alleen k1, k2 en patroon) */
  function tenues(c){
    var tn = c.tenues || {};
    return {
      thuis: tenue(tn.thuis, { k1: c.k1, k2: c.k2, patroon: c.patroon, broek: c.k2 }),
      uit: tenue(tn.uit, { k1: c.k2 === '#FBF6F1' ? '#FBF6F1' : c.k2, k2: c.k1, patroon: 'effen', broek: c.k1 }),
      keeper: tenue(tn.keeper, { k1: '#F2D649', k2: '#14224C', patroon: 'effen', broek: '#14224C' })
    };
  }
  var teller = 0;
  /* de patronen, in het vlak van het shirt (120 x 130); het lijf loopt van x 22 tot 98 */
  /* het pompeblêd als eenheidsvorm (breedte 1, rond 0,0) voor de patronen */
  var POMP = 'M0.07 -0.08C0.16 -0.2 0.27 -0.25 0.38 -0.18C0.51 -0.11 0.54 0.07 0.44 0.21C0.31 0.39 0.12 0.48 -0.04 0.47C-0.2 0.46 -0.34 0.4 -0.42 0.25C-0.52 0.08 -0.53 -0.16 -0.4 -0.37C-0.31 -0.5 -0.12 -0.55 0.0 -0.45C0.12 -0.36 0.09 -0.21 0.01 -0.12C-0.01 -0.1 0.01 -0.07 0.04 -0.07C0.06 -0.07 0.07 -0.07 0.07 -0.08z';
  function patroonSvg(p, k2, id, k1){
    var s = '', i, x, y;
    if (p === 'strepen'){ for (i = 28; i <= 92; i += 16) s += '<path d="M' + i + ' 0v130" stroke="' + k2 + '" stroke-width="8"/>'; }
    else if (p === 'smal'){ for (i = 33; i <= 87; i += 9) s += '<path d="M' + i + ' 0v130" stroke="' + k2 + '" stroke-width="3.5"/>'; }
    else if (p === 'krijt'){ for (i = 27; i <= 93; i += 6) s += '<path d="M' + i + ' 0v130" stroke="' + k2 + '" stroke-width="1.2"/>'; }
    else if (p === 'baan') s = '<path d="M0 58h120v20H0z" fill="' + k2 + '"/>';
    else if (p === 'helft') s = '<path d="M60 0h60v130H60z" fill="' + k2 + '"/>';
    else if (p === 'schuin') s = '<path d="M0 130 120 10V130z" fill="' + k2 + '"/>';
    else if (p === 'middenbaan') s = '<path d="M50 0h20v130H50z" fill="' + k2 + '"/>';
    else if (p === 'ringen'){ for (i = 34; i < 130; i += 22) s += '<path d="M0 ' + i + 'h120v11H0z" fill="' + k2 + '"/>'; }
    else if (p === 'schouders') s = '<path d="M0 0h120v40H0z" fill="' + k2 + '"/>';
    else if (p === 'sjerp') s = '<path d="M26 8h20l66 122H92z" fill="' + k2 + '"/>';
    else if (p === 'diagonaal'){ for (i = -130; i < 120; i += 24) s += '<path d="M' + i + ' 130 ' + (i + 130) + ' 0" stroke="' + k2 + '" stroke-width="8"/>'; }
    else if (p === 'blokken'){ for (y = 0; y < 130; y += 15) for (x = (y / 15) % 2 ? 15 : 0; x < 120; x += 30) s += '<rect x="' + x + '" y="' + y + '" width="15" height="15" fill="' + k2 + '"/>'; }
    else if (p === 'ruit'){ for (y = 22, i = 0; y < 140; y += 24, i++) for (x = i % 2 ? 24 : 12; x < 120; x += 24) s += '<path d="M' + x + ' ' + (y - 12) + 'l12 12-12 12-12-12z" fill="' + k2 + '"/>'; }
    else if (p === 'golf'){ for (y = 40; y < 130; y += 22) s += '<path d="M0 ' + y + 'q15-8 30 0t30 0 30 0 30 0" fill="none" stroke="' + k2 + '" stroke-width="6"/>'; }
    else if (p === 'kruis') s = '<path d="M52 0h16v130H52zM0 54h120v16H0z" fill="' + k2 + '"/>';
    else if (p === 'pijl') s = '<path d="M30 40l30 22 30-22v14L60 76 30 54z" fill="' + k2 + '"/>';
    else if (p === 'vband') s = '<path d="M22 22l38 32 38-32v14L60 68 22 36z" fill="' + k2 + '"/>';
    else if (p === 'zijbanen') s = '<path d="M30 30h8v100h-8zM82 30h8v100h-8z" fill="' + k2 + '"/>';
    else if (p === 'verloop') s = '<defs><linearGradient id="' + id + 'v" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="' + k2 + '" stop-opacity="0"/><stop offset=".95" stop-color="' + k2 + '"/></linearGradient></defs><path d="M0 0h120v130H0z" fill="url(#' + id + 'v)"/>';
    else if (p === 'ster') s = '<path d="' + sterPad(60, 66, 24, 10, 5) + '" fill="' + k2 + '"/>';
    else if (p === 'wimpels'){ for (i = 0; i < 4; i++) s += '<path d="M22 ' + (36 + i * 22) + 'l38 20 38-20v8l-38 20-38-20z" fill="' + k2 + '"/>'; }
    else if (p === 'zigzag'){ for (y = 34; y < 130; y += 24){ var zz = 'M0 ' + y; for (x = 0; x < 120; x += 15) zz += 'l7.5 -9 7.5 9'; s += '<path d="' + zz + '" fill="none" stroke="' + k2 + '" stroke-width="5" stroke-linejoin="miter"/>'; } }
    else if (p === 'stippen'){ for (y = 58; y < 132; y += 7) for (x = (y / 7) % 2 ? 23.5 : 20; x < 100; x += 7) s += '<circle cx="' + x + '" cy="' + y + '" r="' + Math.min(3.6, (y - 52) / 20).toFixed(2) + '" fill="' + k2 + '"/>'; }
    else if (p === 'pixels'){ for (y = 46; y < 130; y += 6) for (x = 22; x < 98; x += 6){ var kans = (y - 40) / 90, h = ((x * 73 + y * 151) % 97) / 97; if (h < kans) s += '<rect x="' + x + '" y="' + y + '" width="6" height="6" fill="' + k2 + '"/>'; } }
    else if (p === 'pompstrepen'){ /* verticale strepen in de tweede kleur, met daaroverheen rode pompeblêden (wit als het shirt zelf rood is) */
      for (i = 28; i <= 92; i += 16) s += '<path d="M' + i + ' 0v130" stroke="' + k2 + '" stroke-width="8"/>';
      var rood = k1 && kleurAfstand(k1, '#C8102E') < 0.25 ? '#FBF6F1' : '#C8102E';
      for (y = 50, i = 0; y < 128; y += 27, i++) for (x = i % 2 ? 46 : 30; x < 100; x += 30) s += '<path transform="translate(' + x + ' ' + y + ') scale(19)" d="' + POMP + '" fill="' + rood + '"/>'; }
    else if (p === 'pompebled'){ /* pompeblêden zoals op de Friese vlag: rijen schuine bladeren, om en om verschoven */
      for (y = 50, i = 0; y < 128; y += 27, i++) for (x = i % 2 ? 46 : 30; x < 100; x += 30) s += '<path transform="translate(' + x + ' ' + y + ') scale(19)" d="' + POMP + '" fill="' + k2 + '"/>'; }
    else if (p === 'bliksem') s = '<path d="M72 14 44 70h17l-12 56 33-68H65l13-44z" fill="' + k2 + '"/>';
    return s;
  }
  /* een tenue als svg: alleen het shirt (viewBox 120 x 130) of het hele tenue met broek en sokken (120 x 215).
     De mouwen zijn eigen vlakken die schuin aansluiten op de schouder, zodat het patroon van het lijf er
     netjes tegenaan loopt. Schaduw aan de zijkanten, een paar zachte plooien en een glans geven het stof
     diepte. opties: heel, achter (de rug met naam en nummer), nr, label, sponsor, rug { naam, nr }. */
  var MOUW_L = 'M38 10 20 18 4 42 22 54 31 43 32 22z', MOUW_R = 'M82 10 100 18 116 42 98 54 89 43 88 22z';
  var NRFONT = { blok: 'Poppins,Arial Black,sans-serif', rond: 'Trebuchet MS,Verdana,sans-serif', college: 'Georgia,Times New Roman,serif' };
  function nummerSvg(tekst, x, y, grootte, tn, kleur, extra){
    var st = tn.nrStijl, rand = kleur === '#14224C' ? '#FBF6F1' : '#14224C';
    if (st === 'college') return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="' + NRFONT.college + '" font-weight="700" font-size="' + grootte + '" fill="' + kleur + '" stroke="' + tn.k2 + '" stroke-width="' + (grootte / 9).toFixed(1) + '" paint-order="stroke" stroke-linejoin="round"' + (extra || '') + '>' + tekst + '</text>';
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="' + NRFONT[st] + '" font-weight="' + (st === 'rond' ? 700 : 800) + '" font-size="' + grootte + '" fill="' + kleur + '" stroke="' + rand + '" stroke-width="' + (st === 'rond' ? 0.6 : grootte / 14).toFixed(1) + '" paint-order="stroke"' + (extra || '') + '>' + tekst + '</text>';
  }
  function tenueSvg(tn, maat, opties){
    opties = opties || {}; tn = tenue(tn);
    var id = 'cbs' + (++teller), heel = !!opties.heel, achter = !!opties.achter, hoog = heel ? 215 : 130;
    /* de halsuitsnede hoort bij de hals: rond, een V, of op de rug hoog en smal */
    var body = 'M38 10 20 18 4 42l18 12 8-10C31.5 72 33 96 31 121Q60 126 89 121C87 96 88.5 72 90 44l8 10 18-12-16-24-18-8' + (achter ? 'c-2 4-11 7-22 7S40 14 38 10z' : tn.hals === 'v' ? 'L60 33z' : 'c-2 9-11 14-22 14S40 19 38 10z');
    var licht = tn.patroon === 'helft' || tn.patroon === 'verloop' ? tn.k2 : tn.k1, nrKleur = helderheid(licht) > 0.55 ? '#14224C' : '#FBF6F1';
    var s = '<svg viewBox="0 0 120 ' + hoog + '" width="' + maat + '" height="' + Math.round(maat * hoog / 120) + '"' + (opties.label ? ' role="img" aria-label="' + opties.label + '"' : ' aria-hidden="true"') + '><defs><clipPath id="' + id + '"><path d="' + body + '"/></clipPath>' +
      '<linearGradient id="' + id + 's" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0B1029" stop-opacity=".28"/><stop offset=".3" stop-color="#0B1029" stop-opacity="0"/><stop offset=".72" stop-color="#0B1029" stop-opacity="0"/><stop offset="1" stop-color="#0B1029" stop-opacity=".32"/></linearGradient>' +
      '<radialGradient id="' + id + 'g" cx=".38" cy=".22" r=".55"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".34"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
      '<pattern id="' + id + 't" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".5" fill="#0B1029" opacity=".09"/></pattern>' +
      '<linearGradient id="' + id + 'b" x1="0" x2="1"><stop offset="0" stop-color="#0B1029" stop-opacity=".22"/><stop offset=".5" stop-color="#0B1029" stop-opacity="0"/><stop offset="1" stop-color="#0B1029" stop-opacity=".25"/></linearGradient></defs>';
    if (heel){
      /* sokken met twee banden, een broek met een bies aan de zijkant */
      var SOK = 'M36.5 166h17l-1 37h-15zM66.5 166h17l-1 37h-15z', BROEK = 'M30 125h60l6 37q-14 5-29 1l-7-17-7 17q-15 4-29-1z', bk = helderheid(tn.broek) > 0.55 ? '#14224C' : '#FBF6F1';
      s += '<path d="' + SOK + '" fill="' + tn.sok + '"/><path d="M36.6 170h17v4.5h-17zM66.6 170h17v4.5h-17zM36.7 177h16.8v2h-16.8zM66.7 177h16.8v2h-16.8z" fill="' + tn.sokband + '"/>' +
        '<path d="' + SOK + '" fill="url(#' + id + 'b)"/><path d="' + SOK + '" fill="none" stroke="#14224C" stroke-width="2.5" stroke-linejoin="round"/>' +
        /* schoenen, de neus naar buiten */
        '<path d="M37 201h16v5c0 3-2 6-6 6H31c-2.5 0-3.5-1.5-3.5-3 0-3 3-5 9.5-6zM67 201h16c6.5 1 9.5 3 9.5 6 0 1.5-1 3-3.5 3H73c-4 0-6-3-6-6z" fill="#14224C" stroke="#0B1029" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M31 208.5h18M71 208.5h18" stroke="' + tn.k2 + '" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>' +
        '<path d="' + BROEK + '" fill="' + tn.broek + '"/><path d="M31.5 128 25.5 161M88.5 128l6 33" stroke="' + tn.k2 + '" stroke-width="3" opacity=".9"/><path d="M30 125h60l.8 5H29.2z" fill="#0B1029" opacity=".14"/>' +
        (opties.nr && !achter ? '<text x="36" y="157" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="800" font-size="9" fill="' + bk + '" opacity=".9">' + opties.nr + '</text>' : '') +
        '<path d="' + BROEK + '" fill="url(#' + id + 'b)"/><path d="' + BROEK + '" fill="none" stroke="#14224C" stroke-width="3" stroke-linejoin="round"/>';
    }
    s += '<path d="' + body + '" fill="' + tn.k1 + '"/><g clip-path="url(#' + id + ')">' + patroonSvg(tn.patroon, tn.k2, id, tn.k1) +
      '<path d="' + MOUW_L + MOUW_R + '" fill="' + tn.mouw + '"/>' +
      '<path d="M4 42 22 54M116 42 98 54" stroke="' + tn.boord + '" stroke-width="7"/>' +
      '<path d="M31 119.5Q60 124.5 89 119.5" fill="none" stroke="' + tn.boord + '" stroke-width="3.5"/><path d="M0 0h120v130H0z" fill="url(#' + id + 't)"/>';
    /* de aanvoerdersband om de linkermouw (voor: rechts in beeld, achter: links) */
    if (tn.band) s += '<path d="' + (achter ? 'M13 33l13 8-3.5 5.5-13-8z' : 'M107 33l-13 8 3.5 5.5 13-8z') + '" fill="' + tn.bandKleur + '" stroke="#14224C" stroke-width="1"/><text x="' + (achter ? 17.5 : 102.5) + '" y="43" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="800" font-size="6" fill="#14224C" transform="rotate(' + (achter ? 32 : -32) + ' ' + (achter ? 17.5 : 102.5) + ' 41)">C</text>';
    /* naden, plooien, schaduw en glans */
    s += '<path d="M38 10 32 22 31 43M82 10 88 22 89 43" fill="none" stroke="#14224C" stroke-width="1.2" opacity=".35"/>' +
      '<path d="M31.5 116Q60 121 88.5 116M6.5 39.5 23 50.5M113.5 39.5 97 50.5" fill="none" stroke="#FBF6F1" stroke-width=".7" stroke-dasharray="1.6 1.6" opacity=".45"/>' +
      '<path d="M44 66c5 9 5 22 1 34M77 60c-5 10-4 24 2 36M58 104c1 5 1 10 0 16" fill="none" stroke="#0B1029" stroke-width="2.2" stroke-linecap="round" opacity=".13"/>' +
      '<path d="M46 66c5 9 5 21 1 33M79 61c-4 10-3 23 2 34" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity=".12"/>' +
      '<path d="M0 0h120v130H0z" fill="url(#' + id + 's)"/><path d="M0 0h120v130H0z" fill="url(#' + id + 'g)"/></g>';
    /* de hals: achter alleen een smalle boord */
    if (achter) s += '<path d="M38 10c2 4 11 7 22 7s20-3 22-7" fill="none" stroke="' + tn.kraag + '" stroke-width="5"/>';
    else if (tn.hals === 'v') s += '<path d="M38 10 60 33 82 10" fill="none" stroke="' + tn.kraag + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>';
    else if (tn.hals === 'polo') s += '<path d="M60 24v13" stroke="' + tn.kraag + '" stroke-width="4"/><circle cx="60" cy="28.5" r="1.3" fill="#14224C"/><circle cx="60" cy="33.5" r="1.3" fill="#14224C"/>' +
      '<path d="M38 10c2 9 11 14 22 14s20-5 22-14" fill="none" stroke="' + tn.kraag + '" stroke-width="5"/>' +
      '<path d="M37 8 31 23 53 25 42 15zM83 8 89 23 67 25 78 15z" fill="' + tn.kraag + '" stroke="#14224C" stroke-width="1.5" stroke-linejoin="round"/>';
    else s += '<path d="M38 10c2 9 11 14 22 14s20-5 22-14" fill="none" stroke="' + tn.kraag + '" stroke-width="6"/>';
    s += '<path d="' + body + '" fill="none" stroke="#14224C" stroke-width="3" stroke-linejoin="round"/>';
    var sterren = Math.min(5, opties.sterren || 0), lgo = !achter && opties.logo, lx = 72, ly = tn.hals === 'v' ? 34 : 30;
    if (lgo) s += logoOp(opties.logo, lx, ly, 16);
    if (sterren && !achter) for (var si = 0; si < sterren; si++){
      var sx = lgo ? lx + 8 + (si - (sterren - 1) / 2) * 5 : 60 + (si - (sterren - 1) / 2) * 9, sy = lgo ? ly - 4 : tn.hals === 'v' ? 41 : 33;
      s += '<path transform="translate(' + sx.toFixed(1) + ' ' + sy + ') scale(' + (lgo ? .38 : .62) + ')" d="M0 -6.5L1.53 -2.1L6.18 -2.01L2.47 .8L3.82 5.26L0 2.6L-3.82 5.26L-2.47 .8L-6.18 -2.01L-1.53 -2.1z" fill="#D4A93A" stroke="#14224C" stroke-width="1.4" stroke-linejoin="round"/>';
    }
    if (achter){
      var rug = opties.rug || {}, nr = opties.nr || rug.nr || 10, rn = String(rug.naam || '').replace(/&/g, '&amp;').replace(/</g, '');
      if (rn) s += nummerSvg(rn, 60, 42, rn.length > 7 ? 9 : 11, tn, nrKleur, rn.length > 5 ? ' textLength="' + Math.min(60, rn.length * 7.5) + '" lengthAdjust="spacingAndGlyphs"' : '');
      s += nummerSvg(nr, 60, rn ? 96 : 92, 44, tn, nrKleur);
    } else {
      var sp = sponsorOk(opties.sponsor);
      if (sp) s += '<text x="60" y="' + (opties.nr ? 62 : 72) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="800" font-size="10"' + (sp.length > 8 ? ' textLength="58" lengthAdjust="spacingAndGlyphs"' : '') + ' fill="' + nrKleur + '" stroke="' + (nrKleur === '#14224C' ? '#FBF6F1' : '#14224C') + '" stroke-width=".9" paint-order="stroke">' + sp.toUpperCase().replace(/&/g, '&amp;') + '</text>';
      if (opties.nr) s += nummerSvg(opties.nr, 60, sp ? 100 : 96, sp ? 24 : 28, tn, nrKleur);
    }
    return s + '</svg>';
  }
  /* het oude aanroepen: alleen het shirt */
  /* een gezichtje in het clubtenue: het hoofd zelf in de shirtkleur, met het patroon erop. kit: een tenue ({ k1, k2, patroon }) */
  var gztNr = 0;
  /* zacht: rond de ogen en de mond loopt het patroon over in de shirtkleur, voor kleine gezichtjes. 'groot': hetzelfde voor de grote schijven in 3D, met een ruimere vlek en ogen die bij de shirtkleur passen */
  function gezichtTenue(naam, maat, kit, zacht){
    var A = typeof window !== 'undefined' && window.AVATAR; if (!A || !A.svg) return '';
    if (!kit || !kleurOk(kit.k1)) return A.svg(naam, maat);
    var id = 'gzt' + (++gztNr), laag = patroonSvg(patroonOk(kit.patroon), kleurOk(kit.k2) ? kit.k2 : '#FBF6F1', id, kit.k1);
    if (zacht && laag) laag += '<radialGradient id="' + id + 'z"><stop offset=".55" stop-color="' + kit.k1 + '" stop-opacity=".88"/><stop offset="1" stop-color="' + kit.k1 + '" stop-opacity="0"/></radialGradient><ellipse cx="60" cy="64" rx="38" ry="34" fill="url(#' + id + 'z)"/>';
    if (zacht === 'groot') return A.svg(naam, maat, '', { kit: { k1: kit.k1, laag: laag && laag.replace('offset=".55"', 'offset=".7"').replace('stop-opacity=".88"', 'stop-opacity=".97"').replace('rx="38" ry="34"', 'rx="42" ry="35"'), effen: true } });
    return A.svg(naam, maat, '', { kit: { k1: kit.k1, laag: laag } });
  }
  /* het clublogo binnen een andere svg: lg = { logo, k1, k2, vorm, letters } */
  function logoOp(lg, x, y, maat){
    if (!lg) return '';
    return logoSvg(lg.logo, lg.k1, lg.k2, maat, '', lg.vorm, lg.letters).replace(/^<svg\b/, '<svg x="' + x + '" y="' + y + '"').replace(/ role="img"/, '').replace(/ aria-label="[^"]*"/, '');
  }
  /* (2.1) het logo van een club, waar je hem ook tekent. clubbaas-embleem.js maakt hier een versie van die ook de nieuwe emblemen kent */
  function clubLogo(c, maat, opties){ return logoSvg(c.logo, c.k1, c.k2, maat, (opties && opties.label) || '', c.vorm, c.letters); }
  function shirtSvg(k1, k2, patroon, maat, nr, label){ return tenueSvg({ k1: k1, k2: k2, patroon: patroon }, maat, { nr: nr, label: label }); }
  /* een symbool: vlakken (d), uitsparingen (gat) en vlakken binnen een uitsparing (terug), met een masker zodat de vulling erdoor blijft zien */
  /* elk deelvlak als eigen pad: zo vallen overlappende vlakken samen in plaats van elkaar op te heffen */
  function delen(d, rest){ return d.split(/(?=M)/).map(function(p){ return '<path d="' + p + '"' + rest + '/>'; }).join(''); }
  function symboolSvg(x, teken, lijn, id, veld){
    if (x.rijk) return x.rijk.map(function(l){
      var k = l[0] === 'T' ? teken : (veld || '#14224C'), o = l[2] || '';
      var a = o.indexOf('lijn') >= 0 ? ' fill="none" stroke="' + k + '" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"' : ' fill="' + k + '"';
      return '<path d="' + l[1] + '"' + a + '/>' + (o.indexOf('heel') >= 0 ? '' : '<path d="' + l[1] + '"' + a + ' transform="translate(40 0) scale(-1 1)"/>');
    }).join('');
    if (!x.gat) return (lijn ? '<g fill="none"' + lijn + '>' + delen(x.d, '') + '</g>' : '') + '<g fill="' + teken + '">' + delen(x.d, '') + '</g>';
    return '<mask id="' + id + 'm" maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="46"><g fill="#fff"' + (lijn ? ' stroke="#fff" stroke-width=".6"' : '') + '>' + delen(x.d, '') + '</g><path d="' + x.gat + '" fill="#000"/>' + (x.terug ? '<g fill="#fff">' + delen(x.terug, '') + '</g>' : '') + '</mask>' +
      (lijn ? '<g fill="none"' + lijn + ' mask="url(#' + id + 'm)">' + delen(x.d, '') + '</g>' : '') + '<rect width="40" height="46" fill="' + teken + '" mask="url(#' + id + 'm)"/>';
  }
  /* het logo (viewBox 40 x 46): een vorm met een vulling en een symbool of letters. vorm mag "schild:helft" zijn. */
  function logoSvg(logo, k1, k2, maat, label, vorm, letters){
    var dl = vormDelen(vorm), v = LOGOVORMEN.filter(function(x){ return x[0] === dl.vorm; })[0], rand = k2 || '#FBF6F1', id = 'cbl' + (++teller);
    var teken = helderheid(k1) > 0.6 ? (k2 && helderheid(k2) < 0.6 ? k2 : '#14224C') : '#FBF6F1';
    var vul = dl.vul === 'helft' ? '<path d="M20 0h20v46H20z" fill="' + rand + '"/>' : dl.vul === 'strepen' ? '<path d="M8 0h5v46H8zM18 0h5v46h-5zM28 0h5v46h-5z" fill="' + rand + '" opacity=".85"/>' :
      dl.vul === 'band' ? '<path d="M0 29h40v6H0z" fill="' + rand + '"/>' :
      dl.vul === 'ring' ? '<path d="M-2 -2h44v50h-44z" fill="' + rand + '"/><path d="' + v[3] + '" fill="' + k1 + '" transform="translate(20 23) scale(.68) translate(-20 -23)"/>' :
      dl.vul === 'kwart' ? '<path d="M20 0h20v23H20zM0 23h20v23H0z" fill="' + rand + '"/>' :
      dl.vul === 'smal' ? '<path d="M5 0h3v46H5zM12 0h3v46h-3zM19 0h3v46h-3zM26 0h3v46h-3zM33 0h3v46h-3z" fill="' + rand + '" opacity=".9"/>' :
      dl.vul === 'schuin' ? '<path d="M0 37 29 0h11L9 46H0z" fill="' + rand + '"/>' :
      dl.vul === 'kruis' ? '<path d="M17 0h6v46h-6zM0 19h40v6H0z" fill="' + rand + '"/>' :
      dl.vul === 'kop' ? '<path d="M0 0h40v15H0z" fill="' + rand + '"/>' :
      dl.vul === 'stralen' ? '<path d="M20 23L8.6 -19.5L31.4 -19.5zM20 23L51.1 -8.1L62.5 11.6zM20 23L62.5 34.4L51.1 54.1zM20 23L31.4 65.5L8.6 65.5zM20 23L-11.1 54.1L-22.5 34.4zM20 23L-22.5 11.6L-11.1 -8.1z" fill="' + rand + '" opacity=".9"/>' :
      dl.vul === 'chevron' ? '<path d="M0 10 20 22 40 10v7L20 29 0 17zM0 25 20 37 40 25v7L20 44 0 32z" fill="' + rand + '"/>' :
      dl.vul === 'golven' ? '<path d="M0 30q5-4 10 0t10 0 10 0 10 0v4q-5 4-10 0t-10 0-10 0-10 0zM0 39q5-4 10 0t10 0 10 0 10 0v8H0z" fill="' + rand + '"/>' :
      dl.vul === 'blokken' ? '<path d="M0 -1h8v8h-8zM16 -1h8v8h-8zM32 -1h8v8h-8zM8 7h8v8h-8zM24 7h8v8h-8zM0 15h8v8h-8zM16 15h8v8h-8zM32 15h8v8h-8zM8 23h8v8h-8zM24 23h8v8h-8zM0 31h8v8h-8zM16 31h8v8h-8zM32 31h8v8h-8zM8 39h8v8h-8zM24 39h8v8h-8z" fill="' + rand + '"/>' :
      dl.vul === 'sterren' ? '<path d="' + sterPad(10, 10, 3.6, 1.6, 5) + sterPad(20, 8, 3.6, 1.6, 5) + sterPad(30, 10, 3.6, 1.6, 5) + '" fill="' + rand + '"/>' :
      dl.vul === 'lauwer' ? '<g fill="' + rand + '"><ellipse cx="26.8" cy="36.8" rx="3.3" ry="1.5" transform="rotate(124 26.8 36.8)"/><ellipse cx="30.9" cy="33.5" rx="3.3" ry="1.5" transform="rotate(103 30.9 33.5)"/><ellipse cx="33.6" cy="29" rx="3.3" ry="1.5" transform="rotate(82 33.6 29)"/><ellipse cx="34.5" cy="23.7" rx="3.3" ry="1.5" transform="rotate(61 34.5 23.7)"/><ellipse cx="33.4" cy="18.6" rx="3.3" ry="1.5" transform="rotate(40 33.4 18.6)"/><ellipse cx="30.6" cy="14.1" rx="3.3" ry="1.5" transform="rotate(19 30.6 14.1)"/><ellipse cx="26.4" cy="11" rx="3.3" ry="1.5" transform="rotate(-2 26.4 11)"/><ellipse cx="13.2" cy="36.8" rx="3.3" ry="1.5" transform="rotate(236 13.2 36.8)"/><ellipse cx="9.1" cy="33.5" rx="3.3" ry="1.5" transform="rotate(257 9.1 33.5)"/><ellipse cx="6.4" cy="29" rx="3.3" ry="1.5" transform="rotate(278 6.4 29)"/><ellipse cx="5.5" cy="23.7" rx="3.3" ry="1.5" transform="rotate(299 5.5 23.7)"/><ellipse cx="6.6" cy="18.6" rx="3.3" ry="1.5" transform="rotate(320 6.6 18.6)"/><ellipse cx="9.4" cy="14.1" rx="3.3" ry="1.5" transform="rotate(341 9.4 14.1)"/><ellipse cx="13.6" cy="11" rx="3.3" ry="1.5" transform="rotate(362 13.6 11)"/></g>' : '';
    /* bij een drukke vulling staat het symbool op een medaillon in de hoofdkleur, zoals bij echte clublogo's: zo blijft het leesbaar */
    /* onder 40 pixels is de naam niet te lezen: dan tekenen we het logo zonder ring of lint, met het symbool groot */
    var ex = (maat || 0) < 40 ? '' : dl.extra, op = helderheid(rand) > 0.6 ? '#14224C' : '#FBF6F1', n = dl.tekst.length, boven = '';
    var druk = ex !== 'naamring' && ['helft', 'strepen', 'kwart', 'smal', 'schuin', 'kruis', 'stralen', 'chevron', 'blokken'].indexOf(dl.vul) >= 0;
    /* de naam in een ring: een band in de tweede kleur met de clubnaam erin, het jaar onderaan en het symbool in het midden */
    if (ex === 'naamring'){
      /* de band loopt van b0 tot b1; de naam staat er midden in, over hoogstens 215 graden, met het jaar onderaan en een stip aan elke kant */
      var rondV = dl.vorm === 'rond' || dl.vorm === 'rondkroon', cy = dl.vorm === 'rondkroon' ? 24.4 : 23;
      var b0 = dl.vorm === 'rond' ? 10.6 : dl.vorm === 'rondkroon' ? 9.2 : 8.7, b1 = dl.vorm === 'rond' ? 17.7 : dl.vorm === 'rondkroon' ? 15.7 : 14.7, mid = (b0 + b1) / 2, br = b1 - b0;
      var fs = Math.min(br * 0.56, mid * 3.75 / (Math.max(n, 1) * 0.69)), Rb = mid - 0.35 * fs, fj = Math.min(br * 0.44, fs + .4);
      var hk = 0.61, x0 = (20 - Math.cos(hk) * Rb).toFixed(2), x1 = (20 + Math.cos(hk) * Rb).toFixed(2), y0 = (cy + Math.sin(hk) * Rb).toFixed(2);
      var stip = dl.jaar ? '<circle cx="' + (20 - Math.cos(0.72) * mid).toFixed(2) + '" cy="' + (cy + Math.sin(0.72) * mid).toFixed(2) + '" r="' + (br * 0.085).toFixed(2) + '" fill="' + op + '"/><circle cx="' + (20 + Math.cos(0.72) * mid).toFixed(2) + '" cy="' + (cy + Math.sin(0.72) * mid).toFixed(2) + '" r="' + (br * 0.085).toFixed(2) + '" fill="' + op + '"/>' : '';
      vul = (rondV ? '<path d="M-2 -2h44v50h-44z" fill="' + rand + '"/>' : vul + '<circle cx="20" cy="' + cy + '" r="' + b1 + '" fill="' + rand + '" stroke="#14224C" stroke-width=".7"/>') +
        '<circle cx="20" cy="' + cy + '" r="' + b0 + '" fill="' + k1 + '" stroke="#14224C" stroke-width=".7"/>' +
        (n ? '<path id="' + id + 'b" d="M' + x0 + ' ' + y0 + 'A' + Rb.toFixed(2) + ' ' + Rb.toFixed(2) + ' 0 1 1 ' + x1 + ' ' + y0 + '" fill="none"/><text font-family="Poppins,sans-serif" font-weight="700" font-size="' + fs.toFixed(2) + '" letter-spacing="' + (fs * 0.03).toFixed(2) + '" fill="' + op + '"><textPath href="#' + id + 'b" startOffset="50%" text-anchor="middle">' + dl.tekst + '</textPath></text>' : '') +
        (dl.jaar ? '<text x="20" y="' + (cy + mid + 0.35 * fj).toFixed(2) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="' + fj.toFixed(2) + '" fill="' + op + '">' + dl.jaar + '</text>' + stip : '');
    }
    /* de naam op een lint: een band met omgevouwen uiteinden over de onderkant van het logo; de naam staat midden in de band */
    if (ex === 'lint'){
      var fl = Math.min(4.5, 34.5 / (Math.max(n, 1) * 0.69)), yl = (33.2 + 0.36 * fl).toFixed(2);
      boven = '<path d="M1.4 31.6H-2L-.5 35-2 38.6H1.4zM38.6 31.6H42L40.5 35 42 38.6H38.6z" fill="' + rand + '" stroke="#14224C" stroke-width=".7" stroke-linejoin="round"/><path d="M1.4 31.6H-2L-.5 35-2 38.6H1.4zM38.6 31.6H42L40.5 35 42 38.6H38.6z" fill="#0B1029" opacity=".28"/>' +
        '<path d="M.6 29.4q19.4 3.4 38.8 0v7.6q-19.4 3.4-38.8 0z" fill="' + rand + '" stroke="#14224C" stroke-width=".8" stroke-linejoin="round"/>' +
        (n ? '<path id="' + id + 'b" d="M2.4 ' + yl + 'q17.6 3.4 35.2 0" fill="none"/><text font-family="Poppins,sans-serif" font-weight="700" font-size="' + fl.toFixed(2) + '" letter-spacing="' + (fl * 0.03).toFixed(2) + '" fill="' + op + '"><textPath href="#' + id + 'b" startOffset="50%" text-anchor="middle">' + dl.tekst + '</textPath></text>' : '');
    }
    var krap = dl.vul === 'sterren' || dl.vul === 'lauwer';
    var zet = ex === 'naamring' ? 'translate(20 ' + (dl.vorm === 'rondkroon' ? 24.4 : 23) + ') scale(' + (dl.vorm === 'rond' ? .72 : dl.vorm === 'rondkroon' ? .62 : .59) + ') translate(-20 -23)' :
      ex === 'lint' ? 'translate(20 ' + (krap ? 22 : 20) + ') scale(' + (druk ? .9 : krap ? .6 : .84) + ') translate(-20 -23)' : krap ? 'translate(20 ' + (dl.vul === 'sterren' ? 25 : 23.5) + ') scale(.7) translate(-20 -23)' : dl.vul === 'ring' ? 'translate(20 23.6) scale(.66) translate(-20 -23)' : '';
    var schijf = druk ? '<circle cx="20" cy="23" r="11.6" fill="#14224C"/><circle cx="20" cy="23" r="10.9" fill="' + rand + '"/><circle cx="20" cy="23" r="9.4" fill="' + k1 + '"/>' : '';
    if (druk) vul += ex === 'lint' ? '<g transform="translate(20 20) scale(.9) translate(-20 -23)">' + schijf + '</g>' : schijf;
    var l = lettersOk(letters), binnen = l ? '<text x="20" y="' + (l.length > 2 ? (druk ? 26 : 26.5) : l.length > 1 ? (druk ? 27 : 28) : 28) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="' + (l.length > 2 ? (druk ? 8.5 : 11) : l.length > 1 ? (druk ? 11.5 : 14) : (druk ? 15 : 18)) + '" fill="' + teken + '"' + (vul && !druk ? ' stroke="#14224C" stroke-width=".6"' : '') + '>' + l + '</text>' :
      (druk ? '<g transform="translate(20 23) scale(.74) translate(-20 -23)">' : '') + symboolSvg(LOGOS[logoOk(logo)], teken, vul && !druk && ex !== 'naamring' ? ' stroke="#14224C" stroke-width=".6"' : '', id, k1) + (druk ? '</g>' : '');
    if (zet) binnen = '<g transform="' + zet + '">' + binnen + '</g>';
    return '<svg viewBox="-2.4 -1.8 44.8 52.3" width="' + maat + '" height="' + Math.round(maat * 49 / 42) + '"' + (label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"') + '>' +
      '<defs><clipPath id="' + id + '"><path d="' + v[3] + '"/></clipPath><linearGradient id="' + id + 'g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".12"/><stop offset=".45" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#0B1029" stop-opacity=".08"/></linearGradient></defs>' +
      '<path d="' + v[3] + '" fill="#0B1029" opacity=".18" transform="translate(0 .8)"/>' +
      '<path d="' + v[3] + '" fill="' + k1 + '"/>' + (vul ? '<g clip-path="url(#' + id + ')">' + vul + '</g>' : '') +
      '<path d="' + v[3] + '" fill="url(#' + id + 'g)"/>' +
      '<path d="' + v[3] + '" fill="none" stroke="#FFFFFF" stroke-opacity=".14" stroke-width=".8" transform="translate(20 23) scale(.88) translate(-20 -23)"/>' +
      (dl.vul === 'rand' ? '<path d="' + v[3] + '" fill="none" stroke="' + rand + '" stroke-width="1.6" transform="translate(20 23) scale(.8) translate(-20 -23)"/>' : '') +
      '<path d="' + v[3] + '" fill="none" stroke="#14224C" stroke-width="4.1" stroke-linejoin="round"/>' +
      '<path d="' + v[3] + '" fill="none" stroke="' + rand + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="' + v[3] + '" fill="none" stroke="#14224C" stroke-opacity=".55" stroke-width=".5" transform="translate(20 23) scale(.925) translate(-20 -23)"/>' + binnen + boven + '</svg>';
  }

  /* de persconferentie: de leerling bouwt een reactie uit drie vaste blokken (geen vrije tekst).
     {t} wordt de naam van de tegenstander. Per uitslag (w, g, v) andere blokken. */
  var PERS = {
    begin: {
      w: ['Wat een heerlijke middag!', 'Ik ben trots op deze groep.', 'Dit hadden we nodig.', 'Zo zien we het graag.'],
      g: ['Een punt is een punt.', 'Ik heb gemengde gevoelens.', 'Het was een spannende wedstrijd.', 'Hier kunnen we mee leven.'],
      v: ['Dit doet pijn.', 'Daar baal ik flink van.', 'Dit was niet onze dag.', 'We moeten eerlijk zijn.']
    },
    kern: {
      w: ['We waren gewoon de betere ploeg.', '{t} maakte het ons lastig, maar we hielden vol.', 'De spelers hebben alles gegeven.', 'Onze aanval was vandaag ijzersterk.'],
      g: ['We hadden er meer uit kunnen halen.', '{t} verdiende ook een punt.', 'Achterin stond het goed, voorin misten we iets.', 'Allebei kregen we kansen genoeg.'],
      v: ['{t} was vandaag sterker.', 'We hebben te veel kansen gemist.', 'Achterin gaven we te veel weg.', 'De inzet was goed, de uitslag niet.']
    },
    slot: ['Op naar de volgende wedstrijd.', 'Op de training gaan we hard werken.', 'Dank aan onze supporters.', 'Een compliment voor {t}.', 'We blijven in onszelf geloven.']
  };
  function persDelen(u){ u = PERS.begin[u] ? u : 'g'; return [PERS.begin[u], PERS.kern[u], PERS.slot]; }
  /* de zin uit de gekozen blokken, of '' als een keuze niet bestaat */
  function persZin(u, keuze, tegen){
    var d = persDelen(u), uit = [];
    for (var i = 0; i < 3; i++){ var n = Number((keuze || [])[i]); if (!(n >= 0 && n < d[i].length && Math.floor(n) === n)) return ''; uit.push(d[i][n]); }
    return uit.join(' ').replace(/\{t\}/g, String(tegen || 'de tegenstander'));
  }
  /* supporters na een wedstrijd */
  /* procent supporters erbij na een zege, naar het stadionniveau (niveau 1: 6, niveau 7: 12) */
  function fansWinst(stadion){ return REGELS.fansNa.w + (REGELS.fansStadion || 0) * (Math.max(1, Math.min(REGELS.stadionMax, stadion || 1)) - 1); }
  function fansNa(fans, u, derby, stadion){
    var R = REGELS, f = fans > 0 ? fans : R.fansStart, pct = (R.fansNa[u] || 0) + (derby && u === 'w' ? R.fansDerby : 0) + (u === 'w' ? fansWinst(stadion) - R.fansNa.w : 0);
    return Math.max(R.fansMin, Math.min(R.fansMax, Math.round(f * (1 + pct / 100) / 10) * 10));
  }
  /* hoeveel er thuis op de tribune zitten: zoveel als er fans zijn, tot het stadion vol is */
  function toeschouwers(fans, stadion){ return Math.min(fans > 0 ? fans : REGELS.fansStart, REGELS.plaatsen(stadion || 1)); }

  /* de namen van de divisies: verzonnen sponsors uit de schoolwereld, van hoog naar laag.
     Daarna gewoon "Divisie N". Gebruik in een zin "de " + divNaam(n). */
  var DIVNAMEN = ['Gouden Krijt Eredivisie', 'Kantine Kampioen Divisie', 'Tosti League', 'Brugklas Divisie', 'Fietsenstalling League', 'Pauzebel Divisie', 'Kluisjes League', 'Huiswerk Divisie', 'Gymzaal League', 'Aula Divisie',
    'Mentoruur League', 'Toetsweek Divisie', 'Lunchpauze League', 'Rekenmachine Divisie', 'Schoolplein League', 'Roosterwijziging Divisie', 'Studiewijzer League', 'Kopieerapparaat Divisie', 'Lerarenkamer League', 'Schoolreis Divisie'];
  function divNaam(n){ n = +n || 1; return DIVNAMEN[n - 1] || 'Divisie ' + n; }

  g.CLUBBAAS = { wedMoe: wedMoe, moePerMinuut: moePerMinuut, motorNu: motorNu, planTekst: planTekst, SOORTEN: SOORTEN, soortVan: soortVan, zwakVan: zwakVan, vormTegen: vormTegen, vormLijst: vormLijst, keuzeTekst: keuzeTekst, krachtElf: krachtElf, clubKracht: clubKracht, RUSTDELEN: RUSTDELEN, rustTk: rustTk, STERPRIJS: STERPRIJS, sterOk: sterOk, sterAlle: sterAlle, sterVoor: sterVoor, sterVan: sterVan, metSterren: metSterren, DIVNAMEN: DIVNAMEN, divNaam: divNaam, REGELS: REGELS, PERS: PERS, persDelen: persDelen, persZin: persZin, fansNa: fansNa, toeschouwers: toeschouwers, TRAINING: TRAINING, POS: POS, POSKLEUR: POSKLEUR, FORMATIES: FORMATIES, FORMRIJEN: FORMRIJEN, FORMUITLEG: FORMUITLEG, plekken: plekken, TACTIEK: TACTIEK, tactiek: tactiek, TKF: TKF, TEGEN: TEGEN, tegenRegels: tegenRegels, tegenFactor: tegenFactor, tegenOver: tegenOver, tactiekMeters: tactiekMeters, TKM: TKM, PLANNEN: PLANNEN, welkPlan: welkPlan,
    naamVoor: naamVoor, kiesNaam: kiesNaam, GALA: GALA, LEGENDES: LEGENDES, isLegende: isLegende, legendePrijs: legendePrijs, NAMEN_VERSIE: 4, NAMEN: NAMEN, STER: STER, ROLLEN: ROLLEN, ROLVOLG: ROLVOLG, EIGNAAM: EIGNAAM, eigen: eigen, rolVan: rolVan, pasBij: pasBij, START: START, speler: speler, startSelectie: startSelectie, fansWinst: fansWinst, waarde: waarde, waardeOud: waardeOud, salarisVan: salarisVan, fitNu: fitNu, besteElf: besteElf, schema: schema, BOTCLUBS: BOTCLUBS, BEKERDAG: BEKERDAG, BEKERANDERS: BEKERANDERS, volgendeBeker: volgendeBeker, bekerNetGeweest: bekerNetGeweest, netGeweest: netGeweest, bekerRonde: bekerRonde, SPEELDAGEN: SPEELDAGEN,
    KLEUREN: KLEUREN, patroonSvg: patroonSvg, symboolSvg: symboolSvg, kleurOk: kleurOk, PATRONEN: PATRONEN, patroonOk: patroonOk, patroonPrijs: patroonPrijs, LOGOS: LOGOS, logoOk: logoOk, LOGOVORMEN: LOGOVORMEN, vormOk: vormOk, vormVol: vormVol, vormDelen: vormDelen, LOGOEXTRA: LOGOEXTRA, vormPrijs: vormPrijs, lettersOk: lettersOk,
    nummerSvg: nummerSvg, NRSTIJLEN: NRSTIJLEN, nrStijlOk: nrStijlOk, nrStijlPrijs: nrStijlPrijs, BANDPRIJS: BANDPRIJS, rugOk: rugOk, HALZEN: HALZEN, halsOk: halsOk, halsPrijs: halsPrijs, sponsorOk: sponsorOk, SPONSORPRIJS: SPONSORPRIJS, symboolPrijs: symboolPrijs, LOGOVULLING: LOGOVULLING, vormDelen: vormDelen, vulPrijs: vulPrijs, uiterlijkPrijs: uiterlijkPrijs, sterPad: sterPad,
    kleurAfstand: kleurAfstand, tenue: tenue, tenues: tenues, tenueSvg: tenueSvg, shirtSvg: shirtSvg, gezichtTenue: gezichtTenue, logoOp: logoOp, logoSvg: logoSvg, clubLogo: clubLogo, helderheid: helderheid,
    VS_ZINNEN: VS_ZINNEN, VS_ZINMAX: VS_ZINMAX,
    SEIZOENEN: SEIZOENEN, zetVanaf: zetVanaf, seizoenVanaf: seizoenVanaf, maxDivisie: maxDivisie, vakNaam: vakNaam, UPDATES: UPDATES, zetUpdates: zetUpdates, updateT: updateT, updateAan: updateAan, TRAILER: TRAILER, trailerAan: trailerAan, FILM2: FILM2, film2Aan: film2Aan, tipNu: tipNu, HYPE: HYPE, WISSEL: WISSEL, hypeT: hypeT, rondeDag: rondeDag, hypeDag: hypeDag, hypeAan: hypeAan, zetSeizoenNu: zetSeizoenNu, LOSDELEN: LOSDELEN, deelAan: deelAan, atelierOpen: atelierOpen, doekAan: doekAan, landkaartAan: landkaartAan, STOELEN: STOELEN, stoelenOk: stoelenOk, zetExtra: zetExtra, speeldagenTot: speeldagenTot, extraErbij: extraErbij, SEIZOENKLAAR: SEIZOENKLAAR, GESPREK_DELEN: GESPREK_DELEN, GESPREK_SCHAAL: GESPREK_SCHAAL, GESPREKKEN: GESPREKKEN, gesprekNu: gesprekNu, gesprekZin: gesprekZin,
    hash: hash, rng: rng, dagVan: dagVan, welkomNa: welkomNa, lokaal: lokaal, LENTE: LENTE, lenteT: lenteT, lenteAan: lenteAan, ELFJAAR: ELFJAAR, elfT: elfT, elfPlan: elfPlan, KERSTLOTING: KERSTLOTING, kerstLoting: kerstLoting, MARKTEXTRA: MARKTEXTRA, extraVenster: extraVenster, extraLijst: extraLijst, middenWeg: middenWeg, volgendExtra: volgendExtra, koopVanaf: koopVanaf, DOCENTEN: DOCENTEN, isDocent: isDocent, TUNES: TUNES, TUNES_OUD: TUNES_OUD, DOELEN: DOELEN, doel: doel, doelGrens: doelGrens, doelGehaald: doelGehaald, DOELSTAP: DOELSTAP, seizoenDeel: seizoenDeel, doelStappen: doelStappen, doelStapTekst: doelStapTekst, boekJaren: boekJaren, VAKANTIES: VAKANTIES, EXTRADAGEN: EXTRADAGEN, vakantieVan: vakantieVan, kerstDagen: kerstDagen, volgendeKerst: volgendeKerst, kerstNetGeweest: kerstNetGeweest, volgendeVrijdag: volgendeVrijdag, verschil: verschil, speeldagenRond: speeldagenRond, volgendeWedstrijd: volgendeWedstrijd, daarna: daarna };
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.CLUBBAAS;
