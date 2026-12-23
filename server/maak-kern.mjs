/* Maakt leermiddelen/clubbaas-kern.css: het kleine deel van clubbaas.css waarmee de kop, de tabs, het geraamte en het clubhuis er meteen
   goed uitzien. clubbaas.html laadt eerst dat bestand; de volledige clubbaas.css komt erachteraan (metCss in clubbaas.js).

     node server/maak-kern.mjs          schrijft het bestand
     node server/maak-kern.mjs --kijk   zegt alleen of het nog klopt (code 1 als het verouderd is); npm test kijkt dit ook

   Draai dit na elke wijziging in clubbaas.css, clubbaas.html of het clubhuis in clubbaas.js. Vergeet je het, dan gaat er niets stuk: de
   volledige css wint altijd, een leerling ziet hooguit een halve seconde de oude opmaak.

   Hoe het kiest: het script loopt vanaf tekenHuis en tekenBalk langs alle functies die het clubhuis tekenen en verzamelt elke klasse en elk id
   dat daar geschreven wordt. Zo doen ook toestanden mee die nu niemand heeft (een blessure, de play-offs, een nieuwe club, update 2.2). Een regel
   uit clubbaas.css gaat letterlijk mee als al zijn klassen in dat lijstje staan. */
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const pad = f => new URL("../leermiddelen/" + f, import.meta.url), lees = f => readFileSync(pad(f), "utf8").replace(/\r\n/g, "\n");
/* hier begint het tekenen van wat meteen in beeld staat */
const BEGIN = ["tekenHuis", "tekenBalk", "tabs", "skelet", "streep", "drukAan", "melding", "aftrapTeken", "zetLetters", "veegRand", "metCss"];
/* hier houdt het clubhuis op: andere schermen en vensters wachten op de volledige css */
const STOP = /^(naar|naarGroep|naarVraag|laad|later|laterKlaar|api|bijwerken|rondleiding|rondeNu|watIsNieuw|updateLijst|roadmap|EERDER|UPDATE_OUD|BIJ|bijHaal|met(Seizoen|Hype|Competitie|Boek|Intro|Uitleg|Speler|Krant|Css)|teken(?!Huis$|Balk$)[A-Z]\w*|hier|lijnOpen|versieKijk|szOverzicht|startLoting|kies|naAntwoord|kentBij|kentKaart|updateNu|updateBeeld|jeugddag|beste|vraag|C|R|\$|esc|ls|nu|kan|club|liga|scherm)$/;
/* klassen die op html, body of het scherm zelf komen te staan */
const STAND = ["cb-lees22", "cb-ruim", "cb-rustig", "cb-licht", "v22"];

/* een scriptbestand in stukken: elk stuk begint op twee spaties en loopt tot het volgende */
function stukken(bron){
  const uit = {}; let nu = null;
  for (const regel of bron.split("\n")){
    const m = /^  (?:function\s+([\w$]+)|var\s+([\w$]+))/.exec(regel);
    if (/^  [^\s}\])]/.test(regel)) nu = m ? { namen: m[1] ? [m[1]] : [m[2]].concat([...regel.matchAll(/, ([\w$]+) = /g)].map(x => x[1])), tekst: "" } : null;
    if (nu){ if (!nu.tekst) for (const n of nu.namen) if (!uit[n]) uit[n] = nu; nu.tekst += regel + "\n"; }
  }
  return uit;
}
const zonderOpm = t => t.replace(/\/\*[\s\S]*?\*\//g, " ");
export function woorden(){
  const st = stukken(lees("clubbaas.js")), gezien = new Set(), rij = BEGIN.slice(); let tekst = "";
  while (rij.length){
    const n = rij.pop(), s = Object.hasOwn(st, n) ? st[n] : null; if (!s || gezien.has(s)) continue; gezien.add(s);
    const t = zonderOpm(s.tekst); tekst += t;
    for (const m of t.matchAll(/[A-Za-z_$][\w$]*/g)) if (Object.hasOwn(st, m[0]) && !STOP.test(m[0])) rij.push(m[0]);
  }
  tekst += lees("clubbaas.html") + ["data", "tenue", "embleem", "iconen", "teken"].map(x => lees("clubbaas-" + x + ".js")).join(" ") + " " + STAND.join(" ");
  return new Set([...tekst.matchAll(/[A-Za-z][\w-]*/g)].map(m => m[0]));
}
/* css in regels: { kop, binnen (bij @media en zo), tekst }, zonder opmerkingen */
function ontleed(css){
  const uit = []; let i = 0;
  while (i < css.length){
    const b = css.indexOf("{", i); if (b < 0) break;
    let d = 1, j = b + 1; while (d && j < css.length){ const c = css[j++]; if (c === "{") d++; else if (c === "}") d--; }
    const kop = css.slice(i, b).trim();
    uit.push({ kop, tekst: css.slice(i, j).trim(), binnen: /^@(media|supports|container)/.test(kop) ? ontleed(css.slice(b + 1, j - 1)) : null });
    i = j;
  }
  return uit;
}
/* een kiezer telt mee als elke klasse en elk id erin bij het clubhuis hoort. Losse toestanden (.aan, .jij, .open) tellen niet mee: die staan
   er altijd bij een klasse die dat wel doet. Begint een kiezer met zo'n los woord, dan hoort het woord zelf in de lijst te staan. */
function splits(kop){ const uit = []; let d = 0, s = ""; for (const c of kop){ if (c === "(") d++; if (c === ")") d--; if (c === "," && !d){ uit.push(s.trim()); s = ""; } else s += c; } uit.push(s.trim()); return uit; }
function past(kiezer, w){
  /* :is(a, b) en :where(a, b): een van de keuzes is genoeg */
  const is = /:(?:is|where)\(/.exec(kiezer);
  if (is){
    let d = 1, j = is.index + is[0].length; while (d && j < kiezer.length){ if (kiezer[j] === "(") d++; else if (kiezer[j] === ")") d--; j++; }
    return splits(kiezer.slice(is.index + is[0].length, j - 1)).some(x => past(x, w)) && past(kiezer.slice(0, is.index) + kiezer.slice(j), w);
  }
  const k = kiezer.replace(/:not\([^()]*(\([^()]*\))?[^()]*\)/g, ""), namen = [...k.matchAll(/([.#])([A-Za-z][\w-]*)/g)].map(m => m[2]), eigen = namen.filter(n => /-|^cb/.test(n));
  return eigen.length ? eigen.every(n => w.has(n)) : namen.length ? w.has(namen[0]) : true;
}
export function maakKern(){
  const w = woorden(), css = ontleed(zonderOpm(lees("clubbaas.css"))), namen = new Set(), frames = css.filter(r => /^@keyframes/.test(r.kop));
  const kies = l => l.filter(r => !/^@keyframes/.test(r.kop)).map(r => {
    if (r.binnen){ const b = kies(r.binnen); return b ? r.kop + "{" + b + "}" : ""; }
    return r.kop[0] !== "@" && splits(r.kop).some(k => past(k, w)) ? r.tekst : "";
  }).filter(Boolean).join("\n");
  const regels = kies(css);
  for (const m of regels.matchAll(/animation(?:-name)?:([^;}]+)/g)) for (const n of m[1].matchAll(/[\w-]+/g)) namen.add(n[0]);
  return "/* Gemaakt door server/maak-kern.mjs uit clubbaas.css: niet met de hand wijzigen. Eerst dit bestand, dan de volledige clubbaas.css. */\n" + regels + "\n" + frames.filter(r => namen.has(r.kop.slice(10).trim())).map(r => r.tekst).join("\n") + "\n";
}
/* staat elke regel van de kern nog letterlijk in clubbaas.css? Geeft wat er niet meer klopt */
export function verouderd(){
  let staat = ""; try { staat = lees("clubbaas-kern.css"); } catch (e){ return ["clubbaas-kern.css bestaat niet"]; }
  const plat = (l, voor) => l.flatMap(r => r.binnen ? plat(r.binnen, voor + r.kop + " ") : [voor + r.tekst]), vol = new Set(plat(ontleed(zonderOpm(lees("clubbaas.css"))), ""));
  const uit = plat(ontleed(zonderOpm(staat)), "").filter(r => !vol.has(r)).map(r => "niet meer in clubbaas.css: " + r.slice(0, 90));
  if (!uit.length && staat !== maakKern()) uit.push("er horen andere regels in de kern");
  return uit;
}
if (/maak-kern\.mjs$/.test(process.argv[1] || "")){
  if (process.argv.includes("--kijk")){ const v = verouderd(); console.log(v.length ? "De kern is verouderd, draai node server/maak-kern.mjs:\n- " + v.slice(0, 8).join("\n- ") : "De kern klopt."); process.exit(v.length ? 1 : 0); }
  const k = maakKern(); writeFileSync(pad("clubbaas-kern.css"), k); console.log("clubbaas-kern.css: " + Math.round(k.length / 1000) + " kB, gezipt " + (gzipSync(k).length / 1000).toFixed(1) + " kB");
}
