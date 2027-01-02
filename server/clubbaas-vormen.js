/* ============================================================================
   CLUBBAAS, DE KRANT: vijf manieren om een wedstrijd te vertellen (vanaf update 2.2).
   Elk verslag krijgt a.vorm. De tekst blijft altijd een lijst gewone zinnen:
     verhaal  gewone alinea's (clubbaas-verhaal.js)
     live     elk stuk begint met "Vooraf: ", "Minuut 12: ", "Rust: " of "Einde: "
     bal      de bal vertelt zelf wat hij meemaakte
     tribune  elk stuk begint met "Opa: " of "Noor: ". Ze zijn verzonnen: een opa en zijn kleindochter van 12
     vragen   elk stuk is een korte vraag met een ? en daarna het antwoord

   De regels: alles over de wedstrijd komt uit sim.momenten. Grapjes maken alleen de bal, de paal, Opa, Noor en supporters
   zonder naam. Spelers heten naar echte mensen en zeggen, denken of voelen hier dus niets. Over wie verliest staat er niets lelijks.
   De leesvraag zoekt vaste woorden: zie boven in clubbaas-verhaal.js. De laatste alinea van een verslag (de ranglijst en de
   schoten op doel) blijft daarom woord voor woord staan, met alleen een paar woorden ervoor.
   ============================================================================ */
import { verslagFeiten } from "./clubbaas-koppen.js";
import { bouwstenen, geschreven, goalZin, kiezer, reactie, roodZin, samen, hoofd, tw } from "./clubbaas-verhaal.js";

/* de wedstrijd bij een artikel. Staat niet in het artikel zelf en wordt dus nooit bewaard */
const BRON = new WeakMap();
export function bron(a, w){ BRON.set(a, w); return a; }

/* bij "kopt" hoeft er geen "met het hoofd" meer bij */
const zonderHoofd = h => h.replace(" met het hoofd", "");
/* het stuk van een paar goals bij elkaar, voor elke vorm hetzelfde idee */
const groepKort = l => { const x = samen(l); return { x, zin: x.n === 1 ? (x.al ? x.wie + " scoort nog een keer" : "Ook " + x.wie + " scoort") + ", voor " + x.club + ": " + x.stand + "." : x.een ? x.wie + " scoort " + tw(x.n) + " keer voor " + x.club + ": " + x.stand + "." : x.wie ? (x.al ? hoofd(x.wie) : "Ook " + x.wie) + " scoren" + (x.club ? " voor " + x.club : "") + ": " + x.stand + "." : "Er vallen " + tw(x.n) + " goals: " + x.stand + "." }; };
const pasZin = (x, kies) => x.pas ? " " + kies("pz", ["Na een pass van " + x.as + ".", "Met een mooie pass van " + x.as + ".", "Dat kwam door een pass van " + x.as + "."]) : "";
/* de afloop: de stand staat altijd zoals op het scorebord, de thuisclub eerst */
const afloop = d => d.W ? "Het is " + d.s + ". " + d.W + " wint." : "Het blijft " + d.s + ".";

/* ---------- live: korte regels met vaart, elke goal bij zijn eigen minuut ---------- */
function live(B, d, kies, slot){
  const G = B.G, rij = [], W = d.W, veel = G.length > 6;
  const goal = x => {
    const N = x.naam, h = B.hoe(x), zh = zonderHoofd(h), s = ": " + x.stand + ".", c = x.club, kop = x.g.kop;
    /* veel goals: dan alleen het nieuws */
    if (veel && x.soort !== "winnend" && x.i) return kies("l-k", ["GOAL voor " + c + "! " + N + s, "Weer een goal! " + N + " scoort voor " + c + s, "En nog een, voor " + c + "! " + N + s]);
    const t = kies("l-g", ["GOAL voor " + c + "! " + N + " scoort" + h + s, "Het net bolt! " + N + " scoort voor " + c + h + s, "Ja hoor, raak voor " + c + "! " + N + " scoort" + h + s, "Juichen bij " + c + "! " + N + " scoort" + h + s, !kop && x.as && "Pass, schot, GOAL voor " + c + "! " + N + " scoort" + h + s, !kop && N + " schiet en... GOAL voor " + c + "! Raak" + h + s, kop && "Hoge bal, hoofd, GOAL voor " + c + "! " + N + " kopt raak" + zh + s, kop && N + " kopt en... GOAL voor " + c + "! Raak" + zh + s]);
    const na = x.n > 2 ? kies("l-3", ["Nummer " + tw(x.n) + " voor hem!", "Alweer hij!"]) : x.n === 2 ? kies("l-2", ["Zijn tweede!", "Weer hij!"]) : x.inv >= 0 && x.inv <= 10 ? "Hij is er net in!" : x.v && x.v.k !== x.k && x.kort <= 3 ? "Wat een snel antwoord!" :
      x.soort === "gelijk" ? kies("l-gel", ["Alles weer gelijk!", "We beginnen opnieuw!", "Nu kan het alle kanten op."]) : x.soort === "winnend" ? (x.m >= 85 ? kies("l-laat", ["En de klok tikt door!", "Het is bijna tijd!", "Zo laat nog!"]) : kies("l-win", ["Is dit de beslissing?", "Nu voor!"])) : x.soort === "weer" ? "Ze staan weer voor!" : x.soort === "terug" ? (x.b - x.a === 1 ? kies("l-ter", ["Het wordt weer spannend!", "Nog maar één goal verschil!"]) : "Nog niet opgeven!") :
      x.soort === "klaar" ? "Dat was het toetje." : x.soort === "bij" ? kies("l-bij", ["En door!", "De man van het scorebord zweet.", "Het feest gaat door."]) : kies("l-open", ["De eerste is binnen!", "Het feest kan beginnen!", "Wakker worden, scorebord!"]);
    return t + pasZin(x, kies) + " " + na;
  };
  G.forEach(x => rij.push({ m: x.m, v: 0, z: () => goal(x) }));
  B.rood.forEach(x => rij.push({ m: x.m, v: .8, z: () => (x.tweede ? "Tweede gele kaart, dus rood. " : "Rode kaart! ") + x.naam + " (" + B.c[x.k] + ") moet van het veld." }));
  const erbij = [], vrij = () => 6 - rij.length - erbij.length;
  B.mooi(G.length ? 2 : 4, 1).forEach(x => { if (vrij() > 0 || x === B.moet) erbij.push({ m: x.m, v: 1, z: () => x.wat === "paal" || x.wat === "lat" ? kies("l-pl", ["BOEM! " + x.naam + " raakt de " + x.wat + ".", "Op de " + x.wat + "! " + x.naam + " was er heel dichtbij.", "Tik! De bal van " + x.naam + " komt op de " + x.wat + "."]) :
    x.wat === "naast" ? kies("l-na", ["Grote kans voor " + x.naam + "! De bal gaat " + (x.over ? "over" : "naast") + ".", "Oei! De bal van " + x.naam + " gaat " + (x.over ? "over" : "net naast") + ".", "Bijna een goal voor " + x.club + "! " + x.naam + " mikt " + (x.over ? "te hoog" : "net verkeerd") + "."]) : kies("l-rd", [(x.kop ? "Kopbal" : "Schot") + " van " + x.naam + "! Maar " + x.keeper + " redt.", "Kans voor " + x.club + "! " + hoofd(x.keeper) + " stopt de bal van " + x.naam + ".", x.naam + " " + (x.kop ? "kopt" : "schiet") + "... " + hoofd(x.keeper) + " heeft hem.", "Wat een redding! " + hoofd(x.keeper) + " houdt " + x.naam + " tegen."]) }); });
  if (B.slot && vrij() > 0) erbij.push({ m: B.slot.m, v: .5, z: () => B.c[B.slot.k] + kies("l-sl", [" gooit alles naar voren!", " gaat vol in de aanval. Nu of nooit!"]) });
  /* nog weinig te melden: een wissel of een gele kaart */
  B.mom.filter(x => x.s === "wissel" && x.in && x.uit).slice(0, 1).concat(B.mom.filter(x => x.s === "geel" && x.naam).slice(0, 1)).forEach(x => { if (rij.length + erbij.length < 4 && !rij.concat(erbij).some(y => y.m === x.m)) erbij.push({ m: x.m, v: 2, z: () => x.s === "geel" ? "Gele kaart voor " + x.naam + ". Rustig aan dus." : "Wissel bij " + B.c[x.k] + ". " + x.in + " erin, " + x.uit + " eruit." }); });
  const al = rij.concat(erbij).sort((a, b) => a.m - b.m || a.v - b.v), R = B.rust.join("-"), n = B.rust[0] + B.rust[1];
  const voor = kies("l-vf", ["De bal ligt op de stip. " + B.c[0] + " tegen " + B.c[1] + ". Daar gaan we!", "Iedereen zit. Nou ja, bijna iedereen. We beginnen!", B.c[0] + " speelt thuis tegen " + B.c[1] + ". Patat in de hand? Mooi.", "Nog één keer naar de wc en dan begint het.", "De netten hangen, de lijnen zijn wit. Kom maar op!", "Telefoon opgeladen? Goed. " + B.c[0] + " tegen " + B.c[1] + " begint nu.", "De bal is rond, het gras is groen. Alles klopt. Start!", "Er zoekt nog iemand zijn stoel. Te laat, we beginnen!", B.c[1] + " is op bezoek bij " + B.c[0] + ". Koffie is er al, goals nog niet.", "De toeters zijn er. De oordoppen ook. Daar gaan we!"]);
  const rust = n ? kies("l-r1", ["Het staat " + R + ". Even ademhalen.", R + ". De rij bij de patat is lang.", "Het staat " + R + ". Wie moet er naar de wc?", "Pauze bij " + R + ". Tijd voor een broodje.", R + ". Alleen het scorebord werkt nu door."]) : kies("l-r0", ["Nog 0-0. De netten zijn nog droog.", "0-0. Wel trek, geen goals.", "Het staat 0-0. Blijf zitten, het kan nog."]);
  const eind = W ? kies("l-e1", ["Klaar! Het is " + d.s + ". " + W + " wint.", "Het laatste fluitje: " + d.s + ". De winst is voor " + W + ".", "Voorbij! " + d.s + ", en dus wint " + W + "."]) : kies("l-e0", ["Klaar! Het blijft " + d.s + ".", "Het laatste fluitje. Niemand wint: " + d.s + ".", "Voorbij! " + d.s + ", en dus geen winnaar."]);
  const regel = x => "Minuut " + x.m + ": " + x.z();
  return ["Vooraf: " + voor].concat(al.filter(x => x.m <= 45).map(regel), "Rust: " + rust, al.filter(x => x.m > 45).map(regel), "Einde: " + eind + " " + slot);
}

/* ---------- de bal vertelt ----------
   Elk moment is een eigen alinea van een paar zinnen, met het grapje als laatste (de pagina zet dat los) */
function bal(B, d, kies, slot){
  const G = B.G, rij = [], zag = {}, kern = B.kern(3), druk = kern.length + B.rood.length > 3;
  const begin = kies("b-in", ["Ik ben de bal. Iedereen kijkt naar mij. Niemand vraagt hoe het gaat.", "Hallo, met de bal. Ik doe het meeste werk, dus ik vertel het verhaal.", "Ik ben de bal. Ik was overal bij, want zonder mij begint er niets.", "Ze noemen mij gewoon de bal. Vandaag mag ik ook eens iets zeggen.", "Wie werd er vandaag het vaakst geschopt? Ik, de bal. Luister maar.", "Ik ben de bal. Mijn dag begon heel rustig, op de middenstip.", "Dag, ik ben de bal. Mijn werk? Rollen, stuiteren en in netten liggen.", "Ik ben de bal. Ik heb geen benen, maar ik liep vandaag het meest.", "Ik ben de bal. Ze pompten mij op en toen moest ik werken.", "Ja, ik ben het, de bal. Rond, maar met een goed verhaal.", "Ik ben de bal. Iedereen wil mij hebben, en dan schoppen ze me weg.", "Ik ben de bal. Vanochtend lag ik nog lekker in een donkere tas."]);
  const goal = (x, eerst) => {
    const N = x.naam, h = B.hoe(x), zh = zonderHoofd(h), s = ": " + x.stand + ".", m = "in minuut " + x.m, t = B.wanneer(x), c = x.club, doet = x.g.kop ? "kopt" : "schiet";
    const z = zag[N + x.k] ? kies("b-weer", ["Daar is " + N + " weer. Nu lig ik er " + m + " wel in, voor " + c + s, t + " probeert " + N + " het nog een keer. Goal voor " + c + h + s]) :
      kies("b-g", [t + " " + doet + " " + N + " mij in het net. Goal voor " + c + zh + s, N + " raakt mij " + m + " precies goed. Goal voor " + c + h + s, t + " lig ik in het net. " + N + " scoort voor " + c + h + s, !eerst && "Daar ga ik weer. " + N + " scoort " + m + " voor " + c + h + s, "Hup, het net in! " + N + " scoort " + m + " voor " + c + h + s, t + " vlieg ik langs de keeper. " + N + " scoort voor " + c + h + s]);
    const grap = x.soort === "gelijk" ? kies("b-gel", ["Nu mag ik terug naar het midden. Alweer.", "Alles gelijk. Ik kan opnieuw beginnen.", "De man van het scorebord zucht."]) : x.soort === "winnend" ? kies("b-win", ["Daar praten ze morgen nog over.", "Die vertel ik later aan de andere ballen.", "Ik had het zelf niet mooier kunnen doen."]) : x.n > 1 ? kies("b-n", ["Wij kennen elkaar al.", "Ja, hij weer.", "We moeten eens samen op de foto."]) :
      kies("b-gr", ["Het net kietelt een beetje.", "Iedereen juicht. Niemand bedankt mij.", "Ze juichen met elkaar. Ik lig daar maar.", "Zo'n net is best zacht.", "Ik word er een beetje duizelig van.", "De tribune gilt. Ik schrik ervan.", "Hier wil ik wel een kussen bij.", "Net lag ik lekker. Moet ik er weer uit.", !eerst && "Ik ken de weg nu."]);
    /* veel te vertellen: dan krijgt niet elke goal een grapje */
    return z + pasZin(x, kies) + (druk && !/^(gelijk|winnend)$/.test(x.soort || "") && x.n < 2 && x.i % 2 ? "" : " " + grap);
  };
  let eerst = true;
  kern.forEach(q => { const x = q.een; rij.push({ m: q.m, v: 0, z: () => { const e = eerst; eerst = false; return x ? goal(x, e) : groepKort(q.groep).zin + " " + kies("b-s1", ["Ik raak de tel bijna kwijt.", "Ik zag dat net van heel dichtbij.", "Het was er druk, daar in dat net."]); } }); });
  B.mooi(druk ? 0 : G.length > 1 ? 1 : 2, G.length > 2 ? 7 : 1).forEach(x => rij.push({ m: x.m, v: 1, z: () => {
    const m = "in minuut " + x.m, M = "In minuut " + x.m, doet = x.kop ? "kopt" : "schiet"; zag[x.naam + x.k] = 1;
    if (x.wat === "paal" || x.wat === "lat") return kies("b-pl", [M + " " + doet + " " + x.naam + " mij op de " + x.wat + ". Au.", "Boem! " + x.naam + " " + doet + " mij " + m + " tegen de " + x.wat + ". De " + x.wat + " zegt geen sorry.", M + " bots ik tegen de " + x.wat + ", na een poging van " + x.naam + ". We zijn geen vrienden."]);
    if (x.wat === "naast") return kies("b-na", [x.naam + " " + doet + " mij " + m + " " + (x.over ? "over" : "naast") + ". Achter het doel is het rustig.", M + " ga ik " + (x.over ? "over" : "naast") + " het doel, na een poging van " + x.naam + ". Een bal heeft geen stuur.", "Wegwezen! " + M + " ga ik " + (x.over ? "over" : "naast") + ", na een poging van " + x.naam + ". Ik zag zo nog eens een andere kant."]);
    return kies("b-rd", [x.naam + " " + doet + " mij " + m + " op doel. " + hoofd(x.keeper) + " houdt mij tegen. Stevige handschoenen!", M + " wil ik het net in, na een poging van " + x.naam + ". Maar " + x.keeper + " staat in de weg. Jammer, ik had er al zin in.", hoofd(x.keeper) + " stopt mij " + m + ". De poging was van " + x.naam + ". Het net moet wachten.", M + " beland ik in de handen van " + x.keeper + ". Dat was een poging van " + x.naam + ". Lekker warm daar."]);
  } }));
  B.rood.forEach(x => rij.push({ m: x.m, v: .8, z: () => roodZin(B, x) + kies("b-rk", [" Ik lig stil en zeg niets.", " Daar had ik niets mee te maken."]) }));
  rij.sort((a, b) => a.m - b.m || a.v - b.v);
  const R = B.rust.join("-"), een = rij.filter(x => x.m <= 45).map(x => x.z());
  const rust = kies("b-ru", ["Rust. Het staat " + R + ". Eindelijk lig ik even stil.", "Bij rust staat het " + R + ". Iedereen krijgt thee. Ik niet.", "Dan is het rust: " + R + ". Ik lig in het gras en tel de wolken.", "In de rust staat het " + R + ". Niemand vraagt of ik moe ben.", "Het is " + R + " bij rust. Er zit gras in mijn naden.", "Rust, bij " + R + ". Een hond kijkt naar mij. Ik kijk niet terug."]);
  const twee = rij.filter(x => x.m > 45).map(x => x.z());
  const eind = (G.length ? kies("b-e", ["Dan klinkt het laatste fluitje.", "Klaar. Ik mag terug in de tas.", "En dan is het stil.", "Het zit erop. Ik ruik naar gras.", "Het is klaar. Morgen ben ik vast een beetje beurs.", "Nu is het klaar. Eindelijk schopt er niemand meer."]) : kies("b-e0", ["Dan is het klaar. Het net heb ik vandaag niet gezien.", "Het laatste fluitje. Ik heb geen net van binnen gezien.", "Klaar. Vandaag sliep ik niet in een net."])) + " " + afloop(d);
  return [begin].concat(een, rust, twee, eind + " " + kies("b-sl", ["Een bal onthoudt alles.", "Ik heb goed meegeteld.", "Nog even de cijfers, want ik was erbij.", "Schrijven kan ik niet. Tellen wel.", "Ik heb geen vingers, maar tellen lukt best.", "Dit weet ik ook nog.", "Vraag het mij maar, ik was overal.", "Voor wie van cijfers houdt:", "Tot de volgende keer. O ja, nog iets."]) + " " + slot).filter(Boolean);
}

/* ---------- op de tribune: Opa en Noor ----------
   Elk stukje is een paar: [wie begint, zin, antwoord van de ander] */
function tribune(B, d, kies, slot){
  const G = B.G, uit = [], W = d.W, was = {}; let vorig = "";
  /* wie het laatst praatte, begint niet meteen weer: dan blijft het een gesprek */
  const zeg = (wie, t) => { const n = wie === "O" ? "Opa" : "Noor"; if (vorig === wie) uit[uit.length - 1] += " " + t; else uit.push(n + ": " + t); vorig = wie; };
  /* nooit twee keer dezelfde grap in een gesprek. Dat gaat voor een grap uit een oude krant, en die weer voor wie er begint */
  const paar = (soort, l) => { const punt = (y, i) => (was[soort + i] || 0) * 100 + (kies.al(y[1]) || kies.al(y[2]) ? 10 : 0) + (y[0] === vorig ? 1 : 0), min = Math.min(...l.map(punt)), i = kies(soort, l.map((y, j) => punt(y, j) === min ? () => j : null)), x = l[i]; was[soort + i] = (was[soort + i] || 0) + 1; zeg(x[0], x[1]); zeg(x[0] === "O" ? "N" : "O", x[2]); };
  paar("t-in", [["O", "Schuif eens op, Noor. Ik zit half op de trap.", "Opa, dat komt door jouw dikke jas."], ["N", "Opa, voor wie zijn wij eigenlijk?", "Voor wie er wint. Dan gaan we altijd blij naar huis."], ["O", "Ik heb mijn boekje mee. Ik schrijf alles op.", "Heb je ook een pen, opa? Nee hè?"], ["N", "Opa, je hebt je sjaal binnenstebuiten om.", "Dat brengt geluk, Noor. Kijk nou maar."], ["O", "Wil je een pepermuntje, Noor?", "Heb je ook patat?"], ["N", "Opa, we zitten op de verkeerde stoelen.", "Stil, Noor. Hier zie je veel beter."], ["O", "Vroeger was de bal van leer. Die woog wel tien kilo.", "Vorige keer was het nog vijf kilo, opa."],
    ["N", "Opa, waarom heb jij twee petten bij je?", "Een voor de zon en een voor de regen."], ["O", "Zit je goed, Noor? We blijven tot het einde.", "Dat zei je vorige keer ook. Toen viel je in slaap."], ["N", "Opa, je zwaait naar de verkeerde club.", "Ik ben gewoon beleefd, Noor."], ["O", "Ik kom hier al veertig jaar. Altijd op deze stoel.", "Dat verklaart het kraken, opa."], ["N", "Mag ik straks patat, opa?", "Eerst voetbal. Dan patat. Zo hoort het."], ["O", "Fluister even, Noor. De scheidsrechter moet nadenken.", "Hij staat daar helemaal, opa. Hij hoort ons niet."], ["N", "Ik heb een toeter meegenomen, opa.", "Dan doe ik mijn oordoppen vast in."], ["N", "Opa, je telefoon gaat.", "Dat is oma. Zeg maar dat we verdwaald zijn."], ["O", "Ik had vroeger een hard schot, Noor.", "Dat weet ik. Oma heeft het raam nog laten zien."]]);
  /* veel te vertellen: dan krijgen de gewone momenten maar een zin, anders wordt het gesprek te lang */
  const kern = B.kern(3), kansen = B.mooi(G.length ? (kern.length + B.rood.length > 2 ? 0 : 1) : 2, 1), krap = kern.length + kansen.length + B.rood.length > 3;
  const goal = x => {
    const N = x.naam, h = B.hoe(x), s = ": " + x.stand, m = "minuut " + x.m, M = "Minuut " + x.m, c = x.club, p = pasZin(x, kies), k = x.soort, z = N + " scoort" + h + s + "." + p;
    if (krap && x.i && x.soort !== "winnend" && x.n < 3){ const wie = vorig === "O" ? "N" : "O"; return zeg(wie, kies("t-k", ["Weer een goal! " + N + " scoort voor " + c + h + s + "." + p, "Kijk nou, " + c + "! " + z, M + ", goal voor " + c + "! " + z])); }
    const basis = [["N", "Ja! Goal voor " + c + "! " + z, M + ". Ik zocht net mijn pepermuntjes."], ["O", "Kijk, een goal voor " + c + ". " + z, "Opa, ik zit naast je. Ik zag het ook."], ["N", "Goal voor " + c + "! " + N + " maakt hem" + h + s + "." + p, M + ". Dat gaat in mijn boekje."], ["O", M + ", en het is raak voor " + c + "! " + z, "Je gooit thee over mijn schoen, opa."], ["N", "Wat gebeurt er? Ik keek net naar mijn patat.", "Goal voor " + c + ", in " + m + ". " + z], ["O", "Hop! Goal voor " + c + ". " + z, M + ", opa. Spring niet op mijn tenen."], ["N", "Die zit! Goal voor " + c + ". " + z, "Waar is mijn bril? O, op mijn neus."], ["N", "Opa, wakker worden! Goal voor " + c + ". " + z, "Ik sliep niet. Ik dacht na."], ["O", "Opstaan, Noor! " + c + " scoort. Dat was " + N + h + s + "." + p, "Ik sta al, opa. Jij zit op mijn jas."]];
    const V = {
      gelijk: [["N", "Gelijk! Goal voor " + c + ". " + z, M + ". Nu begint het weer van voren af aan."], ["O", c + " komt terug. " + z, "Zie je wel? Niet te vroeg opruimen, opa."]],
      winnend: [["N", "Dit is hem! Goal voor " + c + ". " + z, M + ". Mijn hart kan dit niet aan, Noor."], ["O", "Noor, kijk! Goal voor " + c + ". " + z, "Au, opa. Je knijpt in mijn arm."]],
      enige: x.m >= 30 && [["N", "Eindelijk! Goal voor " + c + ". " + z, M + ". Mijn boekje was nog helemaal leeg."], ["O", "Kijk nou, een goal voor " + c + ". " + z, "Dat duurde lang, opa. " + M + " al."]],
      weer: [["N", c + " staat weer voor! " + z, M + ". Ik word er draaierig van."], ["O", "Daar is " + c + " weer. " + z, "Schrijf op, opa. " + M + "."]],
      terug: [["O", c + " doet iets terug. " + z, "Nu wil ik echt niet meer naar de wc."], ["N", "Goal voor " + c + "! " + z, M + ". Het is nog niet klaar, Noor."]],
      bij: [["O", "Nog een voor " + c + "! " + z, "Je boekje raakt vol, opa."], ["N", "Alweer " + c + "! " + z, M + ". Mijn pen is bijna leeg."]],
      klaar: [["O", "En nog een toetje voor " + c + ". " + z, "Toetje? Opa, ik heb nog steeds geen patat."], ["N", "Weer goal voor " + c + "! " + z, M + ". Dat was het wel, denk ik."]]
    };
    if (x.n > 1) paar("t-n", [["N", "Weer " + N + ", voor " + c + "! Het is " + x.stand + "." + p, "Dat is nummer " + tw(x.n) + ". Die naam kan ik nu wel spellen."], ["O", N + " scoort weer voor " + c + h + s + "." + p, "Nummer " + tw(x.n) + " al! Tel je mee, opa?"], ["N", "Hij weer! " + N + " scoort voor " + c + h + s + "." + p, M + ". Ik zet gewoon een streepje achter zijn naam."], ["O", "Daar is " + N + " van " + c + " nog een keer" + s + "!" + p, M + ", opa. Dat is nummer " + tw(x.n) + "."]]);
    else if (V[k] && (k === "enige" || kies("t-kz", [() => 1, () => 0]))) paar("t-" + k, V[k]);
    else paar("t-g", basis);
  };
  const rij = [];
  kern.forEach(q => rij.push({ m: q.m, v: 0, z: () => { if (q.een) return goal(q.een); const g = groepKort(q.groep), N = vorig === "O"; zeg(N ? "N" : "O", N ? kies("t-sn", ["Opa, opletten! " + g.zin, g.zin + " Schrijf je mee, opa?", "Kijk nou! " + g.zin]) : kies("t-so", [g.zin + " Mijn pen kan het niet bijhouden.", "En ik snoot net mijn neus. " + g.zin, g.zin + " Dat past niet meer op deze bladzijde."])); } }));
  kansen.forEach(x => rij.push({ m: x.m, v: 1, z: () => {
    const M = "Minuut " + x.m, mis = x.over ? "over" : "naast", K = hoofd(x.keeper), bal = x.kop ? "kopbal" : "schot";
    if (x.wat === "paal" || x.wat === "lat") return paar("t-pl", [["N", "Hoorde je dat? " + x.naam + " raakt de " + x.wat + "!", M + ". Die " + x.wat + " trilt nu nog."], ["O", "Oei, de " + x.wat + "! Dat was " + x.naam + ", in minuut " + x.m + ".", "Is zo'n " + x.wat + " eigenlijk van hout, opa?"], ["N", "Boem! " + x.naam + " raakt de " + x.wat + ".", "Ik dacht dat het mijn maag was."]]);
    if (x.wat === "naast") return paar("t-na", [["N", "Bijna! De bal van " + x.naam + " gaat " + mis + ".", "Ik zat al met mijn armen in de lucht."], ["O", "Ho, ho! " + x.naam + " krijgt een kans. Maar de bal gaat " + mis + ".", "Opa, je stond al te juichen."], ["N", "De bal van " + x.naam + " gaat " + mis + "! Hij ligt nu bij de fietsen.", "Dan brengt hij mijn fiets vast mee."], ["O", "Ai, " + mis + ". Dat was " + x.naam + ".", "Je hoeft niet mee te schoppen, opa. Dat is mijn stoel."], ["N", "Zag je dat? " + x.naam + " was er heel dichtbij, maar het is " + mis + ".", "Ik keek net naar een mooie wolk."], ["O", x.naam + " krijgt een kans! Oei, die gaat " + mis + ".", "Opa, je hield mijn hand vast. Mijn vingers zijn plat."]]);
    paar("t-rd", [["O", "Mooi" + (x.kop ? "e kopbal" : " schot") + " van " + x.naam + ". Maar " + x.keeper + " redt!", "Die handschoenen wil ik ook, voor in de winter."], ["N", "Zag je dat? " + K + " houdt " + x.naam + " tegen!", M + ". Ik had hem ook gehad. Vroeger."], ["O", x.naam + (x.kop ? " kopt" : " schiet") + ", in minuut " + x.m + "... " + K + " heeft hem!", "Opa, adem even door."], ["N", K + " stopt een bal van " + x.naam + ".", "Knap. Ik laat thuis al een appel vallen."], ["O", "Kijk, een " + bal + " van " + x.naam + ". " + K + " pakt hem!", "Zo'n keeper zou ik willen als ik mijn telefoon laat vallen."], ["N", "Opa, kijk! " + K + " redt op een " + bal + " van " + x.naam + ".", "Ik durfde niet te kijken. Vertel het nog eens."], ["O", K + " houdt een bal van " + x.naam + " tegen. Klap dan, Noor!", "Dat kan niet. Ik heb in elke hand een frietje."], ["N", "Kans voor " + x.naam + "! Maar " + x.keeper + " zit ertussen.", "En mijn hoed zit ertussen. Wie zit daar op?"]]);
  } }));
  B.rood.forEach((x, i) => rij.push({ m: x.m, v: .8, z: () => i || krap ? zeg("O", (i ? "Weer rood. " : "Een rode kaart. ") + "Ik schrijf op: " + roodZin(B, x)) : paar("t-rk", [["O", "Ik schrijf op: " + roodZin(B, x), "Nu is er meer plek op het veld."], ["N", "Opa, een rode kaart!", "Ja. Ik schrijf op: " + roodZin(B, x)]]) }));
  rij.sort((a, b) => a.m - b.m || a.v - b.v);
  const R = B.rust.join("-"); let gerust = false;
  const rust = () => { gerust = true; if (krap) return zeg(vorig === "O" ? "N" : "O", kies("t-rk2", ["Rust! Het is " + R + ".", "Het is rust: " + R + ". Even bijkomen.", "Pauze, bij " + R + "."])); paar("t-ru", [["N", "Rust! Het is " + R + ". Nu patat?", "Eerst kijken of ik mijn portemonnee heb."], ["O", "Rust. Het staat " + R + ". Tijd voor thee.", "Opa, je hebt er al drie op."], ["N", "Het is " + R + " bij rust. Mag ik je sjaal?", "Nee. Zonder sjaal kan ik niet kijken."], ["O", "Pauze, " + R + ". Even mijn benen strekken.", "Dat is mijn been, opa."], ["N", "Rust, opa. Het is " + R + ". Wat staat er in je boekje?", "Dat de thee te heet is."], ["O", "Het is rust: " + R + ". Wil je mijn laatste pepermuntje?", "Nee dank je. Dat zat in je zakdoek."],
    ["N", "Rust! Het staat " + R + ". Opa, je telefoon gaat.", "Dat is oma. Zeg maar dat ik aan het sporten ben."], ["O", "Het is rust, " + R + ". Weet jij nog waar de fiets staat?", "Wij zijn met de bus, opa."], ["N", "Het staat " + R + ". Waarom gaan ze nu naar binnen?", "Om te rusten. Dat doe ik ook, maar dan buiten."], ["O", "Rust: " + R + ". Let jij even op mijn stoel?", "Waar zou die heen gaan, opa?"], ["N", "Rust. Het is " + R + ". Zullen we van plek ruilen?", "Mij best. Dan zit jij achter die lange meneer."], ["O", "Het is " + R + " bij rust. Ik maak even een foto van ons.", "Opa, je filmt je eigen neus."]]); };
  rij.forEach(x => { if (!gerust && x.m > 45) rust(); x.z(); }); if (!gerust) rust();
  paar("t-e", W ? [["N", "Klaar! Het is " + d.s + ". " + W + " wint.", "Zie je? Mijn sjaal helpt altijd."], ["N", "Afgelopen, opa. Het is " + d.s + ". " + W + " wint.", "Nu al? Ik zat net lekker."], ["O", "Dat was het, Noor. Het is " + d.s + ". " + W + " wint.", "Mooi. En nu patat."], ["O", "Het laatste fluitje: " + d.s + ". De winst is voor " + W + ".", "Opa, je klapt met je wanten aan. Ik hoor niks."], ["N", "Het is klaar: " + d.s + ". " + W + " heeft gewonnen.", "Help me even omhoog, Noor. Ik zit vast."], ["O", "Voorbij. Het is " + d.s + ". " + W + " wint.", "Je mag nu weer normaal praten, opa."]] : [["N", "Afgelopen, opa. Het blijft " + d.s + ".", "Dan eten we allebei een halve patat."], ["O", "Dat was het, Noor. Het is " + d.s + ".", "Dus niemand trakteert?"], ["N", "Klaar! Niemand wint: " + d.s + ".", "Dan hoeft er ook niemand te mopperen."]]);
  zeg("O", kies("t-sl", ["Ik lees mijn boekje nog even voor.", "Wacht, dit staat nog in mijn boekje.", "Luister, dit heb ik opgeschreven.", "En nu mijn boekje. Even mijn bril zoeken.", "Blijf zitten. Ik heb nog cijfers."]) + " " + slot);
  return uit;
}

/* ---------- vijf vragen ---------- */
function vragen(B, d, kies, slot){
  const G = B.G, W = d.W, rij = [], zet = (p, m, v, a) => rij.push({ p, m, t: v + " " + a });
  const per = {}; G.forEach(x => { const q = x.naam + "|" + x.k; (per[q] = per[q] || []).push(x); });
  if (G.length){
    zet(9, 1, kies("v-1", ["Hoe begon het?", "Wie maakte de eerste goal?", "Wanneer konden de eerste mensen juichen?"]), goalZin(G[0], B, kies) + pasZin(G[0], kies));
    const s = G.slice(1).sort((a, b) => (b.g === d.beslis) - (a.g === d.beslis) || b.punt - a.punt || a.i - b.i)[0];
    if (s){
      /* vielen er goals tussen? Dan eerst zeggen hoe het stond: anders springt de stand */
      const na = s.i === 1, tus = G.slice(1, s.i), brug = na ? "" : tus.length === 1 ? "Eerst scoorde " + tus[0].naam + " voor " + tus[0].club + ": " + tus[0].stand + ". " : "Eerst vielen er nog " + tw(tus.length) + " goals. Het stond " + tus[tus.length - 1].stand + ". ";
      const ja = s.soort === "gelijk" || s.soort === "winnend" ? "" : na && s.soort !== "terug" ? "Nee. " : "Ja. ";
      zet(10, 50, s.soort === "gelijk" ? kies("v-g", ["Werd het nog spannend?", na ? "Kon " + s.club + " nog terugkomen?" : "Hoe werd het weer gelijk?"]) : s.soort === "winnend" ? kies("v-w", ["Wanneer werd het beslist?", "Welke goal mocht je echt niet missen?", "Wie maakte het verschil?"]) : ja === "Nee. " ? kies("v-b", ["Was het toen al klaar?", "Bleef het bij die ene?"]) : kies("v-t", ["Vielen er nog meer goals?", "Gebeurde er daarna nog iets?"]),
        ja + brug + goalZin(s, B, kies) + pasZin(s, kies));
    }
    /* veel goals: wie ze maakte */
    const wie = Object.keys(per).map(q => ({ n: per[q].length, naam: per[q][0].naam }));
    if (G.length >= 3 && wie.length === G.length && wie.length <= 6){ const l = wie.map(x => x.naam); zet(7, 60, kies("v-wie", ["Wie staan er op de lijst met goals?", "Wie mochten er allemaal juichen?"]), l.slice(0, -1).join(", ") + " en " + l[l.length - 1] + "."); }
    const top = Object.values(per).sort((a, b) => b.length - a.length)[0];
    if (top.length >= 2) zet(8 + top.length, 61, kies("v-top", ["Welke naam moet je onthouden?", wie.filter(x => x.n > 1).length === 1 && "Wie scoorde er meer dan één keer?", "Wie kreeg er geen genoeg van?"]), top[0].naam + " van " + top[0].club + ". Hij maakte " + tw(top.length) + " goals, in minuut " + top.slice(0, -1).map(x => x.m).join(", ") + " en " + top[top.length - 1].m + ".");
    /* het grootste gat zonder goals. Een keer per krant is genoeg voor deze grap */
    let gat = [0, 0], open = false; [0].concat(G.map(x => x.m), B.sim.verlengd ? 120 : 90).forEach((m, i, l) => { if (i && m - l[i - 1] > gat[1] - gat[0]){ gat = [l[i - 1], m]; open = i === l.length - 1; } });
    const pauze = ["Wanneer kon je rustig patat halen?", "Wanneer kon je even naar de wc?", "Wanneer kon je je veters strikken?", "Wanneer kon je even knipperen?"].filter(z => !kies.al(z));
    if (gat[1] - gat[0] >= 20 && pauze.length && !kies.st.gat) rij.push({ p: 6, m: 70, gat: 1, t: kies("v-gat", pauze) + " " + (!gat[0] ? "Tot minuut " + gat[1] + ". Daarvoor viel er geen goal." : open ? "Na minuut " + gat[0] + ". Daarna viel er geen goal meer." : "Tussen minuut " + gat[0] + " en minuut " + gat[1] + ". Toen viel er geen goal.") });
    if (G[0].m > 45) zet(5, 30, "Wat zag je voor rust op het scorebord?", "Nog steeds 0-0. Het wachten was op de tweede helft."); else zet(3, 30, "Hoe stond het bij rust?", "Het was " + B.rust.join("-") + ". " + kies("v-ru", ["Nog niemand ging naar huis.", "De thee was warm, de stoelen koud.", "Genoeg om over te praten in de rij."]));
  } else {
    zet(10, 1, kies("v-0", ["Hoeveel goals vielen er?", "Hoe vaak ging de bal erin?"]), kies("v-0a", ["Nul. Het bleef 0-0.", "Nul keer. Ook niet per ongeluk. Het bleef 0-0."]));
    zet(5, 30, "Hoe stond het bij rust?", "0-0. Net als aan het begin, en net als aan het eind.");
    zet(6, 70, "Was het dan saai?", "Nee hoor. Er werd vaak genoeg geschoten. Alleen het scorebord kon slapen.");
  }
  if (d.sch[0] + d.sch[1] > 3) zet(2, 72, "Was de bal na afloop moe?", "Vast wel. Hij ging heel wat keren naar het doel.");
  const mooi = B.mooi(3, 1);
  const paal = mooi.find(x => x.wat === "paal" || x.wat === "lat"), red = mooi.find(x => x.wat === "redding" || x.wat === "dubbel"), naast = mooi.find(x => x.wat === "naast");
  if (paal) zet(paal === B.moet ? 20 : 9, 62, kies("v-pl", ["Zat er ook pech bij?", "Hoorde je ergens een harde tik?"]), "Ja. In minuut " + paal.m + " raakte " + paal.naam + " de " + paal.wat + "." + kies("v-pa", ["", " De " + paal.wat + " staat er nog."].map(z => () => z)));
  if (red){ const hield = " hield in minuut " + red.m + " een " + (red.groot ? "grote kans" : "bal") + " van " + red.naam + " tegen."; rij.push({ p: G.length ? 5 : 9, m: 63, t: kies("v-rd", ["Hadden de keepers iets te doen? Ja! " + hoofd(red.keeper) + hield, "Wie stond er in de weg? " + hoofd(red.keeper) + ". Die" + hield]) }); }
  if (naast && !paal) zet(G.length ? 4 : 8, 64, "Had het anders kunnen lopen?", "Ja. In minuut " + naast.m + " kreeg " + naast.naam + " een grote kans. De bal ging " + (naast.over ? "over" : "naast") + ".");
  if (B.slot && W && Math.abs(B.sim.score[0] - B.sim.score[1]) <= 1) zet(6, 80, "Gaf " + d.L + " zomaar op?", "Nee. Vanaf minuut " + B.slot.m + " ging " + d.L + " vol in de aanval.");
  if (B.rood.length) zet(11, 65, "Bleven ze met elf tegen elf?", "Nee. " + B.rood.map(x => roodZin(B, x)).join(" "));
  const rc = reactie(d, {}, kies); if (rc) zet(5, 90, kies("v-re", ["Wat zeiden ze op de tribune?", "Hoe was de sfeer?"]), rc);
  /* de vier sterkste, in de volgorde van de wedstrijd, en dan de cijfers */
  const vier = rij.map((x, i) => ({ x, i })).sort((a, b) => b.x.p - a.x.p || a.i - b.i).slice(0, 4).map(q => q.x).sort((a, b) => a.m - b.m);
  if (vier.some(x => x.gat)) kies.st.gat = 1;
  const eind = W ? "Het werd " + d.s + ". " + W + " won." : "Niemand won. Het werd " + d.s + ".";
  return vier.map(x => x.t).concat(kies("v-sl", ["Hoe liep het af?", "En wat zeggen de cijfers?", "Wat moet je morgen in de pauze weten?"]) + " " + eind + " " + slot);
}

const MAAK = { live, bal, tribune, vragen };
export const VORMEN = ["verhaal", "live", "bal", "tribune", "vragen"];

/* hoe goed een vorm bij deze wedstrijd past */
function past(w, d){
  const n = d.goals.length, b = d.beslis, laat = (d.wk >= 0 && b && b.m >= 85) || !!d.gelijkLaat, om = Math.max(d.ach[0] ? d.ach[0].d : 0, d.ach[1] ? d.ach[1].d : 0), terug = d.wk >= 0 ? (d.ach[d.wk] ? d.ach[d.wk].d : 0) : om >= 2 ? 2 : 0;
  const paal = (w.sim.momenten || []).some(x => x.extra === "paal" || x.extra === "lat");
  return { verhaal: 1 + (terug >= 2 ? 4 : terug ? 1.5 : 0) + (d.stunt ? 4 : 0) + (d.drie ? 1 : 0), live: .5 + (n >= 5 ? 3 : 0) + (laat ? 3 : 0) - (n ? 0 : 3), bal: 1 + (paal ? 3 : 0) + (n ? 0 : 3), tribune: 1.5 + (n ? 0 : 3), vragen: 1.5 + (n >= 2 && n <= 4 ? .8 : 0) };
}

/* ---------- alles bij elkaar ----------
   art: de artikelen van een krant, na beter() of beker(). x: { C, ronde, recent: [oude artikelen], wil: altijd deze vorm (voor de test) }. Geeft elk verslag een vorm,
   zoveel mogelijk steeds een andere, en schrijft de tekst in die vorm. Staat er meer in het stuk (een stunt, strafschoppen of
   de stand bij een bekerduel), dan blijft het een verhaal. Gaat er iets mis, dan ook. Geeft dezelfde lijst terug */
export function vormen(art, x){
  const al = {}, st = {}, vers = x.vers || (x.recent || []).filter(a => a.vorm && (a.ronde || 0) < (x.ronde || 0) && (a.ronde || 0) >= (x.ronde || 0) - 1).map(a => a.vorm), lijst = [];
  art.forEach(a => {
    const w = a.soort === "verslag" && BRON.get(a); if (!w) return;
    const g = geschreven(w.sim), eigen = g && a.tekst[0] === g.goals[0] && a.tekst.length === g.goals.length + (g.rood ? 1 : 0) + (g.reactie ? 1 : 0) + 1 && / keer op doel, /.test(a.tekst[a.tekst.length - 1]);
    a.vorm = "verhaal"; if (eigen && !a.stunt) lijst.push({ a, w }); else al.verhaal = (al.verhaal || 0) + 1;
  });
  /* een grap die nog in een bewaarde krant staat, komt niet zo snel terug */
  const oud = (x.recent || []).filter(a => a.vorm && a.tekst).map(a => a.tekst.join(" ")).join(" "), alGehad = z => typeof z === "string" && z.length > 14 && oud.indexOf(z) >= 0;
  lijst.forEach(({ a, w }) => {
    try {
      const d = verslagFeiten(w.sim, w.A, w.B, w.info), r = x.C.rng(x.C.hash("vorm:" + (x.ronde || 0) + ":" + w.A.naam + "|" + w.B.naam + w.sim.score.join("-") + d.goals.map(g => g.m).join())), p = past(w, d);
      const vorm = x.wil || VORMEN.map(v => ({ v, n: p[v] + r() * 2.5 - (al[v] || 0) * 9 - (vers.indexOf(v) >= 0 ? 2 : 0) })).sort((q, z) => z.n - q.n)[0].v;
      if (MAAK[vorm]){ const kz = kiezer(r, st), kies = (soort, l) => { const n = l.map(z => alGehad(z) ? null : z); return kz(soort, n.some(Boolean) ? n : l); };
        /* gaat de kop over de paal of de lat, dan moet dat moment in het stuk staan. film: de goal waar het filmpje over gaat */
        kies.al = alGehad; kies.st = st; d.moet = /^v16/.test(a.kv || "") ? d.hout[0] : null; d.film = a.film;
        a.tekst = MAAK[vorm](bouwstenen(w, d, r, kies), d, kies, a.tekst[a.tekst.length - 1]); a.vorm = vorm; }
      al[vorm] = (al[vorm] || 0) + 1;
    } catch (e){ console.warn("clubbaas: een andere vorm mislukt", e && e.message); }
  });
  return art;
}
