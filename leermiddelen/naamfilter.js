/* Gemaakt door server/maak-filter.js uit server/naamfilter.js. Niet met de hand bewerken. */
window.NAAMFILTER = (function(){
/* Het naamfilter: houdt racistische en andere haatdragende termen, en
   scheldwoorden en ziektes als scheldwoord, uit bijnamen en uit tekst die
   de klas ziet (de gokken in Tekenslag), ook als ze verstopt zijn met
   cijfers, tekens, spaties, accenten of herhaalde letters.

   Werkwijze: de naam wordt eerst genormaliseerd (kleine letters, accenten
   weg, cijfers en tekens die op letters lijken vertaald, alles wat geen
   letter is weg, drie of meer dezelfde letters achter elkaar ingekort tot
   twee), en daarna vergeleken met een lijst. Lange termen tellen als ze
   ergens in de naam voorkomen, korte termen alleen als de hele naam ze is,
   anders wordt "spice" of "raccoon" ook tegengehouden.

   Dit bestand is de bron; server/maak-filter.js maakt er de browserversie
   leermiddelen/naamfilter.js van. Pas de lijst hier aan en draai dat script. */

/* tekens die als letter gebruikt worden om een filter te omzeilen */
const LEET = { "0": "o", "1": "i", "2": "z", "3": "e", "4": "a", "5": "s", "6": "g", "7": "t", "8": "b", "9": "g",
  "@": "a", "$": "s", "!": "i", "|": "l", "€": "e", "£": "l", "+": "t", "(": "c", "<": "c", "¢": "c", "ß": "ss" };

/* termen die overal in de naam mogen voorkomen (vijf letters of meer) */
const LANG = [
  "nigger", "nigga", "niggr", "neger", "nikker", "negerin", "zwartjoekel", "bosneger", "zandneger",
  "kaffer", "kaffir", "spleetoog", "spleetogen", "poepchinees", "chink", "chinky", "gook", "wetback", "beaner",
  "raghead", "towelhead", "darkie", "darky", "tarbaby", "junglebunny", "porchmonkey", "sandnigger", "roetmop",
  "kutmarokkaan", "kutturk", "kutneger", "kutjood", "kutmoslim", "kutbuitenlander",
  "kankermarokkaan", "kankerturk", "kankerneger", "kankerjood", "kankermoslim", "kankerbuitenlander",
  "vuilejood", "teringjood", "jodenhater", "jodenvreter", "untermensch", "whitepower", "heilhitler", "hitler",
  "nazi", "neonazi", "siegheil", "sigheil", "zieghail", "swastika", "hakenkruis", "nsb", "kutneger",
  "mongool", "mongooltje", "spast", "spastisch", "kanker", "kankerlijer", "teringlijer", "tyfuslijer",
  "hoer", "hoeren", "slet", "kutwijf", "nsbr",
  /* schelden met wie iemand is */
  "homo", "homos", "homofiel", "flikker", "flikkers", "mietje", "faggot", "dyke", "retard", "pedo", "pedofiel",
  /* ziektes als scheldwoord, en de afkortingen ervan */
  "kkr", "kankr", "tyfus", "tering", "kolere", "klerelijer", "pleuris", "pokke",
  /* engels */
  "fuck", "fucker", "bitch", "cunt", "kutkind", "kutjood",
  "shit", "whore", "slutty", "bastard", "asshole", "pussy", "boobs", "porno", "porn", "nudes",
  "dickhead", "cocksucker", "jackass", "dumbass", "wanker", "twat", "nazis", "killyourself", "kysnow",
  /* nederlands: schelden, seks en het lichaam */
  "klootzak", "kloothommel", "kutkop", "kuthoer", "kutje", "kutzooi", "kutlul", "teringhoer", "teringzooi",
  "kankerhoer", "kankerzooi", "kankerlul", "kenker", "kankah", "tyfushoer", "hoerenzoon", "hoerenkind", "hoerenjong",
  "neuk", "neuken", "geneukt", "pijpbeurt", "afzuigen", "aftrekken", "rukker", "rukken",
  "piemel", "penis", "vagina", "tieten", "tietjes", "lulletje", "lulhannes", "flapdrol", "debiel", "downie",
  "verkrachter", "verkrachten", "seksist", "zelfmoord", "doodgaan",
  /* haat en geweld */
  "zigeuner", "geitenneuker", "kameelneuker", "makaak", "vergassen", "gaskamer", "auschwitz", "holocaust",
  "kkkk", "alqaida", "alqaeda", "taliban", "jodenster", "rotjood", "rotturk", "rotmarokkaan", "rotneger",
  /* schelden uit het Turks, Marokkaans-Arabisch en Berbers dat op school gebruikt wordt */
  "kahba", "qahba", "kahbe", "sharmoota", "sharmuta", "charmoeta", "sjarmoeta", "zemmel", "nayek", "naiek",
  "orospu", "siktir", "yarrak", "aminakoyim", "aminakoyam", "ananisikim", "pezevenk"
];
/* korte of gevoelige termen: alleen als de hele naam eruit bestaat */
const HEEL = [ "spic", "paki", "coon", "coons", "kkk", "jood", "joden", "jew", "jews", "kike", "nsb", "wog", "gyp", "sieg", "heil", "kut", "hoer", "slet", "fag", "lul", "kk", "gvd", "tyf",
  /* kort, of ook een gewoon woord in een langer woord (analyse, Janus, Dickens, piknik, verzamelen) */
  "sex", "seks", "sexy", "slut", "dick", "cock", "tits", "boob", "anal", "anus", "pik", "tiet", "kont", "eikel",
  "kys", "amk", "yarak", "zamel", "pijpen", "tatta", "makak", "mongol", "autist", "isis", "ss", "fck", "fk", "wtf", "stfu" ];
/* De klankvorm vangt de truc waar de gewone vorm langs loopt: er een letter
   bij zetten die je toch niet hoort. "Niegggaaa" is geen "nigga" zolang je
   letter voor letter vergelijkt, maar wel zodra je klinkers die achter elkaar
   staan als een klank leest. Daarom gaat elke rij klinkers terug naar de
   eerste ervan, en wordt y een i. Alleen de termen hieronder worden zo
   vergeleken: bij korte woorden levert deze vorm te veel onschuldige treffers
   op ("gook" wordt dan "gok", en dan is een gokker ook fout). */
const HARD = [
  "nigger", "nigga", "niggr", "neger", "negerin", "nikkerin",
  "sandnigger", "zandneger", "bosneger", "kutneger", "kankerneger", "roetmop", "zwartjoekel",
  "spleetoog", "spleetogen", "poepchinees", "junglebunny", "porchmonkey", "towelhead",
  "raghead", "tarbaby", "kaffer", "kaffir",
  "homo", "tifus", "flikker", "kolere", "pleuris"
];
/* korte klankvormen die alleen als de hele naam tellen: "Nieger" is een truc,
   "Nigeria" is een land en blijft dus gewoon toegestaan. */
const HARDHEEL = [ "niger", "nigr", "niga", "nigga", "negr" ];

/* Woorden die door een van de regels hierboven vallen maar niets te maken
   hebben met wat dit filter tegenhoudt. Ze tellen alleen als de hele naam
   eruit bestaat, dus "kutknikker" komt er nog steeds niet door. */
const TOEGESTAAN = [
  "knikker", "knikkers", "knikkeren", "knikkerkoning", "knikkerkampioen",
  "gokker", "gokkers", "gokken", "gokkast", "goochelaar",
  "nigeria", "nigeriaan", "nigeriaans", "nigeriaanse",
  "catering", "katering", "watering", "mastering", "pokemon",
  "shiitake", "shitake", "scunthorpe", "peniscola"
];

/* codes met cijfers, gecontroleerd op de versie waarin cijfers cijfers blijven */
const CODES = [ "1488", "14 88", "88 14" ];

/* letters, met leet-tekens vertaald, zonder de inkorting van herhalingen */
function ruw(naam){
  let s = String(naam || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  s = s.replace(/./g, c => LEET[c] !== undefined ? LEET[c] : c);
  return s.replace(/[^a-z]/g, "");
}
function normaliseer(naam){
  return ruw(naam).replace(/(.)\1{2,}/g, "$1$1");
}
/* derde vorm: op klank. Rijen van dezelfde letter worden twee, y wordt i, en
   elke rij klinkers wordt de eerste klinker ervan. "Niegggaaa" en "nigga"
   komen zo allebei op "nigga" uit. */
function klank(naam){
  let s = ruw(naam).replace(/y/g, "i");
  s = s.replace(/(.)\1{2,}/g, "$1$1");
  return s.replace(/[aeiou]{2,}/g, m => m[0]);
}

/* tweede vorm: cijfers blijven staan, voor codes als 1488 */
function metCijfers(naam){
  return String(naam || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
}

function verboden(naam){
  const r = ruw(naam), n = normaliseer(naam), c = metCijfers(naam), k = klank(naam);
  if (!n && !c) return false;
  /* een gewoon woord dat toevallig op een regel hieronder past, mag */
  if (TOEGESTAAN.includes(n) || TOEGESTAAN.includes(k)) return false;
  /* op klank: hier zit de truc met een extra letter erin */
  for (const t of HARD){ if (k.includes(klank(t))) return true; }
  for (const t of HARDHEEL){ if (k === t) return true; }
  /* Herhaalde letters weghalen vangt "nigerr" en "negerrr", maar alleen als
     de naam zelf herhalingen heeft: "Nigeria" heeft ze niet en blijft gewoon
     een land. */
  const kaal = n.replace(/(.)\1+/g, "$1"), herhaalt = kaal !== n;
  /* de kale vorm alleen bij langere termen: "kkr" zou als "kr" in elke naam zitten */
  for (const t of LANG){ if (n.includes(t) || (herhaalt && t.length >= 5 && kaal.includes(t.replace(/(.)\1+/g, "$1")))) return true; }
  for (const t of HEEL){ if (n === t || r === t || kaal === t) return true; }
  for (const t of CODES){ if (c.includes(t.replace(/\s/g, ""))) return true; }
  return false;
}

/* Tekst die de klas te zien krijgt, zoals een gok in Tekenslag: fout als de
   hele tekst of een van de woorden erin niet door het filter komt. Per woord
   ook, omdat "jij kut" als geheel langs de termen loopt die alleen als hele
   naam tellen. */
function vies(tekst){
  const s = String(tekst || "");
  if (verboden(s)) return true;
  return s.split(/[^a-zA-Z0-9\u00c0-\u024f@$!|€£+(<¢ß]+/).some(w => w && verboden(w));
}

/* Namen die verwijzen naar een bekende misbruikzaak. Alleen voor clubteksten in Clubbaas: in andere spellen kan het een gewone achternaam zijn.
   Voluit, met cijfers als letters, met spaties ertussen en met omgedraaide klinkers. Losse woorden die ook iets gewoons zijn, tellen alleen als heel woord */
const ZAAK = /epst(ei|ie|ey|ye|ai|ij)n|dutrou|weinst(ei|ie)n|fritzl|kampusch|ghislaine|jimysavil|larynasar|litlesaintjames|lolita(expres|island|eiland)/;
const ZAAKWOORD = /(^| )(ep+st[eiyj]+n\w*|savile|cosby|lolita|r kelly|ali b|robert m|benno l|pdiddy|diddy(?! kong))( |$)/;
function zaak(tekst){
  const s = String(tekst || ""), k = s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  return ZAAK.test(ruw(s).replace(/(.)\1+/g, "$1")) || ZAAKWOORD.test(k);
}

/* Een spandoek in het stadion (Clubbaas, update 2.3): langer dan een naam, en de hele klas ziet het. Daarom strenger dan vies(): ook meervouden,
   leuzen en verwensingen, losse letters en korte stukjes die samen een scheldwoord vormen ("k u t", "ku t"), en geen adressen of accounts.
   Liever een nette tekst te veel geweigerd dan een lelijke te weinig: een leerling kan altijd iets anders kiezen.
   meer: de keuring van clubteksten (C.clubVies), als die er is. De pagina gebruikt dezelfde functie, maar de server beslist.
   naam: de naam van de club zelf. Die hangt al overal, dus een club die naar een website heet, mag zijn naam ook op het doek zetten. */
const LEUS = /\b(mongol\w*|mongool\w*|klote\w*|kloten|klojo\w*|eikels?|sukkels?|losers?|kneus|kneuzen|acab|1312|sterf|crepeer\w*|verrek|rot ?op|flikker ?op|(tief|tyf|tering|kanker|pleur|oprot|sodemieter|donder|lazer)\w* ?op|optief\w*|opteringen|dood aan|(ga|val|sla \w+) dood|bommen? op|joden\w*|hamas|free gaza|drugs?|wiet|cocaine|bier|vapen|vapes?)\b/;
/* woorden die nergens op een doek horen, ook niet in losse stukjes */
const WOORD = /^(gay\w*|geyy?|lesbo\w*|lesbi\w*|queers?|tranny|trannies|shemale|travo\w*|homoos?|hmo|(k|c)ancer\w*|kanser\w*|kan[ck]er\w*|k[a4]?nk[aeiou]?r\w*|k[ae]nk[ae]h?|t(y|i|ie|ij)f[aeiou]?s\w*|teringg?|klere|klerel\w*|pestlijer\w*|neg[aeu]r\w*|n[aei]?gg[aeu]?r?s?|nger|nig|n[aei]bb?as?|nikk?as?|\w+joekels?|roetkop\w*|kech\w*|kehba\w*|kahb\w*|[qg]ahb\w*|kelb|kalb|zebb?i|ibne|gavur|kurw\w*|kurv\w*|puta\w*|puto|pendejo|pute|salope|connard|merde|nique|schei(ss|s)e?|arsch\w*|fotze|schlampe|konjo|bhenchod|mongo\w*|autis\w*|autist\w*|gehandicap\w*|zwakzinnig\w*|achterlijk\w*|imbeciel\w*|idio\w*|debiel\w*|spast\w*|dombo\w*|domoor|domkop\w*|domme\w*|stom|stomme\w*|dikzak\w*|dikkerds?|vetzak\w*|vetklep\w*|papzak\w*|lelijk\w*|stinkerds?|stinkt?|stinken\w*|mislukkeling\w*|waardelo\w*|kansloo?s\w*|loser\w*|kut(?!(no|ina|ais\w*|ah\w*|ner)$)\w*|kt|kvt|cunt\w*|milfs?|cums?|cumming|sperma\w*|borsten|tepels?|zuigen|zuiger\w*|pijpen|bef|beffen\w*|geil\w*|horny|hitsig\w*|naakt\w*|masturb\w*|klaarkom\w*|orgasme\w*|dildo\w*|condoom\w*|penis\w*|anaal|kont(?!akt|ra|inent|ig)\w*|reet|scheet\w*|poep\w*|pis|pissen|gepist|pisser\w*|schijt\w*|stront\w*|zeik\w*|drol\w*|kak|kakker(?!lak)\w*|sucks?|sucker\w*|fuk\w*|f[uv]?ck\w*|f[uv]c|fuq\w*|phuck\w*|wtf|stfu|dumb\w*|stupid\w*|moron\w*|incel\w*|thots?|simps?|godver\w*|\w*verdom\w*|gvd|hufter\w*|teef|teven|trut\w*|tuthola\w*|sloerie\w*|snol\w*|smoel\w*|klootz\w*|haat|haten|hater\w*|vermoord\w*|moord\w*|doden|dooie\w*|doodslaan|doodsteken|afmaken|afslachten|verkracht\w*|zelfmoord\w*|jihad\w*|terror\w*|pistool|pistolen|kalash\w*|kapot(maken)?|pleeg|rip|eigenvolk\w*|remigrati\w*|auslander\w*|nazi\w*|fascis\w*|racis\w*|blowen|joints?|xtc|mdma|ketamine|lachgas|snus\w*|wodka|vodka|zuipen|dronken|sigaret\w*|rot(club|hond|hoofd|kop|zak|kind|school|docent|meneer|juf|vent|wijf|team|ploeg)\w*)$/;
/* leuzen: een groep mensen met een lelijk woord erbij (in elke volgorde), ziektes toewensen, bedreigen */
const GROEP = /\b(turk\w*|marok\w*|mocro\w*|moslim\w*|islam\w*|jood\w*|jode\w*|christen\w*|hindoe\w*|buitenland\w*|allocht\w*|asielzoek\w*|vluchteling\w*|migrant\w*|polen|polak\w*|syrier\w*|surinam\w*|antill\w*|afrika\w*|chine\w*|roeme\w*|bulgar\w*|somali\w*|arabier\w*|indo\w*|iran\w*|irak\w*|oekrain\w*|rus|russen|molukk\w*|koerd\w*|belg\w*|duits\w*|zwarten?|blanken?|homo\w*|trans|transgender\w*|zigeuner\w*|roma|moskee\w*)\b/;
const LELIJK = /\b(weg|vie[sz]\w*|vuil\w*|rot\w*|kut\w*|minder|alle|stom\w*|dom\w*|lui\w*|stink\w*|dood|terug|oprotten|opzouten|uit|eruit|stop\w*|geen|nee|tegen|anti|nooit|niet|zijn|bent|ben|raus|kanker\w*|crimin\w*|dief|dieven)\b/;
const DIER = /\b(aap|apen|aapjes|varkens?|zwijn\w*|ratten?|honden?|ezels?|koeien)\b/, DIERBIJ = /\b(vie[sz]\w*|vuil\w*|stom\w*|dom\w*|dik\w*|zwart\w*|(jij|je|hij|zij|jullie|hun) (bent|is|zijn))\b/;
const ZIN = /\b(eigen volk|vol is vol|land uit|white power|wit is|krijg (de|een|het|t)(?! (beker|bal|schaal|cup|kans|punten|winst|sterren)\b)|krijg nou|(jij|je|hij|zij|jullie|\w+) (bent|is|zijn) (zo |heel |erg |echt |te )?(dik|dom|slecht|niks|niets|mis)|hou (je|jullie|jouw) (bek|mond|kop|muil)|maak (ik )?(je|jou|jullie|hem|haar|ze) (af|dood|kapot)|(sla|schiet|steek|wurg) (ik )?(je|jou|jullie|ze|haar)\b(?! (slag|hand|handen|kans|punten)\b)|wet(en)? (je|jullie) te vinden|waar (je|jij|jullie) wo+n\w*|ga\w* eraan|pak (ik )?(je|jou|jullie|ze) (wel|nog|straks|na school)|kill (you|yourself|him|her|them|all)|go die|drop dead|zuig (me|mij|hem|mn|m)|pijp (me|mij|hem|mn|m)|ak ?47|420|69)\b|\b(hh|18|14) (hh )?88\b|\b88 (hh|14|18)\b|\bhh88\b/;
/* dood mag alleen in deze zinnen */
const DOODMAG = /\b(nooit|niet|niemand is|trouw tot de|tot de) dood\b|\bdood of de gladiolen\b/g;
const ADRES = /(^|[^a-z])www([^a-z]|$)|https?|\.(nl|be|com|net|org|gg|io|tv|me)([^a-z]|$)|@\w|\b(insta|instagram|tiktok|snapchat|discord|whatsapp|telegram|onlyfans|roblox)\b/;
const elk = (x, f) => x.split(" ").some(f), kort = x => x.replace(/(.)\1+/g, "$1");
function leus(x){
  if (LEUS.test(x) || ZIN.test(x) || (GROEP.test(x) && LELIJK.test(x)) || (DIER.test(x) && DIERBIJ.test(x))) return true;
  if (/\b(dood|dode|doodt)\b/.test(x.replace(DOODMAG, " "))) return true;
  return elk(x, w => WOORD.test(w) || (/(.)\1/.test(w) && w !== "stoom" && WOORD.test(kort(w))) || (/(.)\1\1/.test(w) && LEUS.test(kort(w))));
}
function doekVies(tekst, meer, naam){
  const t = String(tekst || ""), k = t.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\u00f8/g, "o");
  if (zaak(t)) return true;
  const nm = String(naam || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\u00f8/g, "o").trim(), ix = nm.length > 5 ? k.indexOf(nm) : -1;
  if (ADRES.test(ix < 0 ? k : k.slice(0, ix) + " " + k.slice(ix + nm.length))) return true;
  /* een sterretje op de plek van een letter: k*t */
  if (/[a-z][*#_%?][a-z]/.test(k) && ["a", "e", "i", "o", "u"].some(x => doekVies(k.replace(/([a-z])[*#_%?]+(?=[a-z])/g, "$1" + x), meer, naam))) return true;
  const plat = x => x.replace(/[^a-z0-9]+/g, " ").trim(), aaneen = x => x.replace(/\b(?:[a-z0-9] )+[a-z0-9]\b/g, m => m.replace(/ /g, ""));
  const w = plat(k), los = aaneen(w), teken = plat(k.replace(/[$!|\u20ac+(<]/g, c => LEET[c] || c));
  /* cijfers als letter, alleen in een woord dat ook letters heeft: een jaartal blijft een jaartal */
  const cijfer = x => x.split(" ").map(y => /[a-z]/.test(y) ? y.replace(/[0-9]/g, c => LEET[c]) : y).join(" ");
  /* "Hoera" begint met een woord dat overal in een naam verboden is, en gewone woorden vormen aan elkaar soms zo'n woord: hou moed, het water, ik kreeg, na zijn, mag ook, juni gaan */
  const net = x => x.replace(/\b(hoera|hou moed)\b/gi, "hup").replace(/t (?=wat)/gi, "t, een ").replace(/k (?=kr)/gi, "k en ").replace(/\bna (?=zi)/gi, "na de ").replace(/([a-z])pen (?=is\b)/gi, "$1pen en ").replace(/g (?=ook\b)/gi, "g en ").replace(/ni(g?) (?=g?aa)/gi, "n$1 en "), fout = x => vies(net(x)) || !!(meer && meer(net(x), vies));
  const vormen = new Set([w, los, teken, aaneen(teken), cijfer(w), cijfer(los)]);
  for (const x of [...vormen]) if (/q/.test(x)){ vormen.add(x.replace(/q/g, "g")); vormen.add(x.replace(/q/g, "k")); }
  for (const x of vormen) if (leus(x) || (x !== w && !/\d/.test(x) && fout(x))) return true;
  if (fout(t) || fout(w)) return true;
  /* stukjes van een woord los van elkaar: twee of drie op rij, waarvan er een hoogstens twee letters heeft */
  const l = net(w).split(" ");
  for (let i = 0; i < l.length; i++) for (let n = 2; n <= 3 && i + n <= l.length; n++){
    const s = l.slice(i, i + n), x = s.join(""); if (s.some(y => y.length <= 2) && x.length <= 14 && !/^(isis|anal|sex|kk)$/.test(x) && (verboden(x) || (x.length > 3 && x.length < 10 && !/^fc/.test(x) && WOORD.test(x)))) return true;
  }
  return false;
}

/* een nette naam: geschoond, en vervangen als hij niet door het filter komt */
function nette(naam, anders){
  /* Punthaken en aanhalingstekens gaan eruit. Een bijnaam heeft ze nergens
     voor nodig, en ze stonden bij de anderen in beeld op plekken waar de naam
     als opmaak werd geplakt in plaats van als tekst. De & blijft: die kan in
     zijn eentje geen element beginnen, en Tom & Jerry mag gewoon. */
  const s = String(naam || "").replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
  if (!s) return anders || "Leerling";
  return verboden(s) ? (anders || "Leerling") : s;
}

  return { normaliseer: normaliseer, verboden: verboden, vies: vies, doekVies: doekVies, zaak: zaak, nette: nette };
})();
