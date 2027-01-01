/* Open vragen op de server: dezelfde regels als leermiddelen/typen.js (TYPEN.kan en
   TYPEN.keur), maar zonder pagina. Clubbaas kijkt een getypt antwoord hier na, zodat
   de leerling het goede antwoord niet in de pagina kan vinden.

     laadOpen(env, origin, vak)  de open versies van een vak (open/<vak>.json): per
                                 kenmerk van vraag + goed antwoord { a: [goede antwoorden], v? }
     kanOpen(q, vak, lijst)      kan deze vraag open?
     openVraag(q, lijst)         de vraag zoals hij open gesteld wordt
     keurOpen(q, invoer, vak, lijst) -> { i, goed, bijna, eenheid? }
     antwoordVorm(q, vak)        wat voor antwoord er gevraagd wordt (voor de aanwijzing)

   Houd dit gelijk met typen.js: verandert daar een regel, dan ook hier. Uitzondering (1 jan 2027): los() en de
   strengere regel voor "bijna goed gespeld" in keurOpen staan nog alleen hier. */
const STRENG = { ned: 1, eng: 1 }, NAMEN = { topografie: 1, vlaggen: 1 };
const MET_LIJST = ["aard", "bio", "burg", "eco", "eng", "ges", "ned", "wis"];

function kaal(t){ return String(t == null ? "" : t).replace(/<[^>]*>/g, "").trim(); }
export function kenmerk(t){ let h = 5381; t = String(t || ""); for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

export async function laadOpen(env, origin, vak){
  if (MET_LIJST.indexOf(vak) < 0) return {};
  const pad = "/leermiddelen/open/" + vak + ".json", basis = origin || "https://meneergreidanus.nl";
  let r = null;
  try { if (env.ASSETS) r = await env.ASSETS.fetch(new Request(basis + pad)); } catch (e){ r = null; }
  if (!r || !r.ok){ try { r = await fetch(basis + pad); } catch (e){ r = null; } }
  if (!r || !r.ok) return {};
  try { const j = await r.json(); return j && typeof j === "object" ? j : {}; } catch (e){ return {}; }
}

function versie(q, lijst){ return (lijst && lijst[kenmerk(q.v + "|" + q.o[q.g])]) || null; }
/* het goede antwoord om te laten zien: bij een vraag die voor de open versie herschreven is, hoort het antwoord van die versie */
export function openJuist(q, lijst){ const o = versie(q, lijst); return o && o.v && Array.isArray(o.a) && o.a[0] ? o.a[0] : q.o[q.g]; }
export function openVraag(q, lijst){ const o = versie(q, lijst); return o && o.v ? o.v : q.v; }

export function norm(t, vak){
  let s = kaal(t).toLowerCase().replace(/\s+/g, " ").replace(/[.!?;:]+$/, "").trim();
  s = s.replace(/^(\d+)\.(\d+)$/, "$1,$2");
  if (!STRENG[vak]){
    s = s.normalize("NFD").replace(/[̀-ͯ]/g, "");
    s = s.replace(/^(de|het|een|the|a|an) /, "").replace(/['’"]/g, "");
    s = maat(s);
  }
  return s;
}
/* een getal met een eenheid erachter schrijven we op een manier: 0,25kg, 0,25 kg en 0.25 kg zijn hetzelfde,
   net als 12 m² en 12 m2. Zonder dit telde 0,25kg als fout waar 0,25 kg goed was. */
const MAAT = /^(€ ?)?(-?\d+(?:[.,]\d+)?) ?(%|°c?|[a-zµ]+[23²³]?(?:\/[a-z]+)?)$/;
function maat(s){
  const m = MAAT.exec(s);
  return m ? (m[1] ? "€ " : "") + m[2].replace(".", ",") + " " + m[3].replace("²", "2").replace("³", "3") : s;
}
const KAALGETAL = /^-?\d+(?:,\d+)?$/;
/* het kale getal van een antwoord met een eenheid ("0,25 kg": 0,25), of "" */
function getalDeel(t, vak){ const m = MAAT.exec(norm(t, vak)); return m ? m[2].replace(".", ",") : ""; }
/* staat hetzelfde getal met een andere eenheid ook bij de foute antwoorden (2,5 kg en 2,5 g)? Dan zegt het
   kale getal niet genoeg en moet de eenheid erbij. */
export function eenheidMoet(q, vak){
  const g = getalDeel(q.o[q.g], vak);
  return !!g && q.o.some((o, k) => k !== q.g && getalDeel(o, vak) === g);
}
/* wat voor antwoord wordt er gevraagd? Voor de aanwijzing onder het invulveld:
   getal, eenheid (mag erbij), eenheid! (moet erbij), geld, procent, breuk, tijd, woord, zin (meer woorden; zin! bij een taalvak) of "" */
export function antwoordVorm(q, vak){
  const ruw = kaal(q.o[q.g]), g = norm(ruw, vak);
  if (/^€/.test(g)) return "geld";
  if (KAALGETAL.test(g)) return "getal";
  if (/^-?\d+ ?\/ ?\d+$/.test(g)) return "breuk";
  const m = MAAT.exec(g);
  if (m) return m[3] === "%" || m[3] === "procent" ? "procent" : eenheidMoet(q, vak) ? "eenheid!" : "eenheid";
  if (/^\d{1,2}:\d{2}$/.test(g)) return "tijd";
  if (!/\s/.test(g) && !/\d/.test(g)) return "woord";
  return /\s/.test(g) ? (STRENG[vak] ? "zin!" : "zin") : "";
}

export function kanOpen(q, vak, lijst){
  if (!q || !Array.isArray(q.o) || q.svg || q.vlag) return false;
  if (!magOpen(q, vak, lijst)) return false;
  /* geen enkel fout antwoord mag als goed tellen (hoofdlettervragen, "in which" en "which") */
  for (let k = 0; k < q.o.length; k++) if (k !== q.g && keurOpen(q, q.o[k], vak, lijst).goed) return false;
  /* en het goede antwoord moet je kunnen typen (een leesteken als antwoord valt weg in norm) */
  if (!keurOpen(q, q.o[q.g], vak, lijst).goed) return false;
  return true;
}
function magOpen(q, vak, lijst){
  if (versie(q, lijst)) return true;
  /* heeft het vak een lijst, dan alleen wat daarin staat */
  if (MET_LIJST.indexOf(vak) >= 0 && !NAMEN[q.t]) return false;
  const g = String(q.o[q.g] || "");
  if (!g || /[<>]/.test(g) || g.length > 24 || g.split(/\s+/).length > 3) return false;
  if (/welke van deze|van deze|onderstaande|welk antwoord|welke uitspraak|klopt|is waar|niet waar|welke zin|welk woord hoort niet|wat hoort er niet/i.test(q.v)) return false;
  if (/^welke? (\w+ ){0,3}(is|zijn) een\b|^welk signaalwoord|^noem een|hoe schrijf je (het|dit) goed\??$/i.test(q.v)) return false;
  if (/^(ja|nee|waar|niet waar|juist|onjuist)$/i.test(g)) return false;
  const n = q.o.map(x => norm(x, vak));
  if (n.filter(x => x === n[q.g]).length > 1) return false;
  return true;
}

function afstand(a, b){
  if (Math.abs(a.length - b.length) > 1) return 2;
  const v = [];
  for (let j = 0; j <= b.length; j++) v[j] = j;
  for (let i = 1; i <= a.length; i++){
    let vorig = v[0]; v[0] = i;
    for (let j = 1; j <= b.length; j++){ const t = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, vorig + (a[i - 1] === b[j - 1] ? 0 : 1)); vorig = t; }
  }
  return v[b.length];
}

function goedeVormen(t, vak){
  const heel = norm(t, vak), uit = [heel];
  heel.split(/\s*[,\/](?!\d)\s*|\s+of\s+/).forEach(d => { if (d && uit.indexOf(d) < 0) uit.push(d); });
  uit.slice().forEach(d => {
    const z = d.replace(/^(in|door|op|naar|met|bij|van|aan|uit|onder|boven) (de |het |een )?/, "");
    if (z && z !== d && uit.indexOf(z) < 0) uit.push(z);
    /* bij een getal met een eenheid telt ook het kale getal: welke eenheid het ook is (liter, mm, km/u) */
    const g = /^(?:€\s*)?(-?\d+(?:,\d+)?)\s*(%|°c?|[a-zµ]+[23]?(?:\/[a-z]+)?)?$/.exec(d);
    if (g && uit.indexOf(g[1]) < 0) uit.push(g[1]);
    /* een tijd: 13:30 mag ook als 13.30 (dat wordt 13,30), 13u30 en 13 uur 30 */
    const tj = /^(\d{1,2}):(\d{2})$/.exec(d);
    if (tj) [tj[1] + "," + tj[2], tj[1] + "u" + tj[2], tj[1] + " uur " + tj[2], tj[1] + "." + tj[2]].forEach(f => { if (uit.indexOf(f) < 0) uit.push(f); });
  });
  return uit;
}

/* dezelfde waarde anders getypt: 10.000 of 10 000, \u2212 11, \u20ac 27,00 of 27,-, 18:20 uur, 9:50, 3 / 4, cm^2, 1900 bij "ongeveer 1900", en \u2019 van de iPhone */
function los(t, vak){
  let s = kaal(t).replace(/[\u2018\u2019]/g, "'");
  if (!/\d/.test(s)) return STRENG[vak] ? norm(s, vak) : "";
  s = s.replace(/^(\d{1,2})[.,u:](\d{2}) ?uur$/i, "$1:$2");
  s = s.replace(/[\u2212\u2013]/g, "-").replace(/^= */, "").replace(/^- +(?=\d)/, "-").replace(/^(ongeveer|ruim|precies|ca\.?) /i, "").replace(/(\d)[. ](?=\d{3}(?!\d))/g, "$1").replace(/(\d)\.(\d)/g, "$1,$2").replace(/\^([23])/g, "$1");
  s = norm(s, vak).replace(/\u00d7/g, "x").replace(/\u00b2/g, "2").replace(/\u00b3/g, "3").replace(/^(0?)(\d{1,2}:\d{2})( uur)?$/, (m, n, u) => u.replace(/^0(?=\d)/, ""));
  s = s.replace(/^(-?\d+) ?\/ ?(\d+)$/, "$1/$2");
  if (!/^(€ ?)?-?\d+(,\d+)?(,-)?( ?(%|°c?|[a-zµ]+[23]?(\/[a-z]+)?))?$|^-?\d+\/\d+$|^\d{1,2}:\d{2}$/.test(s)) return "";
  s = s.replace(/,-$/, "").replace(/(,\d*?)0+(?!\d)/g, "$1").replace(/,(?!\d)/g, "").replace(/ /g, "");
  return s.replace(/^(-?\d+(?:,\d+)?)euro$/, "\u20ac$1");
}
function losGetal(t, vak){ const m = /^\u20ac?(-?\d+(?:,\d+)?)(%|[a-z\u00b5]+[23]?(?:\/[a-z]+)?)?$/.exec(los(t, vak)); return m ? m[1] : ""; }
/* d: het verschil met het echte gemiddelde, e: een stap in de laatste decimaal. Netjes afgerond of afgekapt is goed, verder omhoog niet */
const rondOk = (d, e) => d <= e / 2 + 1e-9 && d > -0.9 * e;
export function keurOpen(q, invoer, vak, lijst){
  const x = norm(invoer, vak), vormen = goedeVormen(q.o[q.g], vak), op = versie(q, lijst);
  if (op && Array.isArray(op.a)) op.a.forEach(a => goedeVormen(a, vak).forEach(f => { if (vormen.indexOf(f) < 0) vormen.push(f); }));
  if (!x){
    /* alleen een leesteken getypt: dat valt weg in norm, dus letterlijk vergelijken */
    const r = kaal(invoer);
    if (r && [q.o[q.g]].concat(op && Array.isArray(op.a) ? op.a : []).some(a => kaal(a) === r)) return { i: q.g, goed: true, bijna: false };
    return { i: -1, goed: false, bijna: false };
  }
  const xKaal = x.replace(/^€\s*/, "").replace(/\s*(%|procent|euro)$/, "");
  /* alleen het getal getypt terwijl hetzelfde getal met een andere eenheid een fout antwoord is: de eenheid moet erbij */
  if (KAALGETAL.test(x) && eenheidMoet(q, vak) && getalDeel(q.o[q.g], vak) === x) return { i: -1, goed: false, bijna: false, eenheid: true };
  if (vormen.indexOf(x) >= 0 || vormen.indexOf(xKaal) >= 0) return { i: q.g, goed: true, bijna: false };
  for (let k = 0; k < q.o.length; k++) if (k !== q.g && goedeVormen(q.o[k], vak).indexOf(x) >= 0) return { i: k, goed: false, bijna: false };
  const l = los(invoer, vak), goede = [q.o[q.g]].concat(op && Array.isArray(op.a) ? op.a : []), fout = q.o.filter((o, k) => k !== q.g);
  if (l && !fout.some(o => los(o, vak) === l) && goede.some(a => los(a, vak) === l || (KAALGETAL.test(l) && losGetal(a, vak) === l && !fout.some(o => losGetal(o, vak) === l)))) return { i: q.g, goed: true, bijna: false };
  if (/^gemiddelde van [\d, ]+$/i.test(q.v) && /^\d+,\d{2,}$/.test(l)){ const g = q.v.match(/\d+/g).map(Number), m = g.reduce((a, b) => a + b, 0) / g.length; if (rondOk(getalVan(l) - m, Math.pow(10, -l.split(",")[1].length))) return { i: q.g, goed: true, bijna: false }; }
  if (!STRENG[vak] && !/\d/.test(x) && vormen.some(v => v.length >= 6 && !/\d/.test(v) && v[0] === x[0] && (/\s\S$/.test(v) ? v.slice(-2) === x.slice(-2) : true) && afstand(x, v) <= 1)) return { i: q.g, goed: true, bijna: true };
  return { i: -1, goed: false, bijna: false };
}

/* Rekenhulp bij een open vraag. Een som die je uit je hoofd kunt (tafels, kleine getallen,
   ronde getallen) krijgt geen hulp. Een grotere kale som krijgt een stappenplan: onder elkaar
   uitrekenen in een invulschema (schema.js, soort onder). Een grote deling kan daar niet in en
   blijft meerkeuze. Een verhaalsom met getallen krijgt een rekenmachine: daar gaat het om de
   manier, niet om het cijferen.
     -> { open: false } of { open: true, hulp: "" | "schema" | "rekenmachine", bron } */
function getalVan(t){ return Number(String(t).replace(",", ".")); }
function rond(x){ return x > 0 && (x % 1000 === 0 || x % 100 === 0 || (x <= 1000 && x % 10 === 0)); }
/* 45 x 20: een rond getal met een cijfer (20, 300) keer een getal tot 50 is 45 x 2 met een nul erachter */
function kaalTiental(x, y){ if (!rond(x) || y > 50) return false; while (x % 10 === 0) x /= 10; return x <= 5; }
export function uitHoofd(a, op, b){
  /* kommagetallen met een cijfer achter de komma: reken als hele getallen (1,8 x 4 is 18 x 4) */
  const tiende = x => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9, macht = x => [10, 100, 1000].indexOf(x) >= 0;
  /* keer of gedeeld door 10, 100 of 1000 is een kwestie van de komma verschuiven */
  if ((op === "×" && (macht(a) || macht(b))) || (op === ":" && macht(b))) return true;
  if ((a % 1 || b % 1) && tiende(a) && tiende(b)){
    if (op === "+" || op === "-") return uitHoofd(Math.round(a * 10), op, Math.round(b * 10));
    if (op === "×") return a % 1 === 0 ? uitHoofd(a, op, Math.round(b * 10)) : b % 1 === 0 ? uitHoofd(Math.round(a * 10), op, b) : false;
    return false;
  }
  const heel = a % 1 === 0 && b % 1 === 0;
  if (!heel) return false;
  if (op === "+" || op === "-") return Math.max(a, b) <= 100 || (rond(a) && rond(b)) || (Math.min(a, b) <= 10 && Math.max(a, b) <= 1000);
  if (op === "×") return (a * b <= 144 && Math.min(a, b) <= 12) || [10, 100, 1000].indexOf(a) >= 0 || [10, 100, 1000].indexOf(b) >= 0 || (Math.min(a, b) <= 10 && a * b <= 300) || (Math.min(a, b) <= 10 && rond(Math.max(a, b)) && a * b <= 10000) || kaalTiental(a, b) || kaalTiental(b, a);
  if (op === ":") return (b > 0 && b <= 5 && a % b === 0 && a / b <= 100) || (b > 0 && b <= 25 && a % b === 0 && a / b <= 12) || (b > 0 && b <= 12 && a % b === 0 && a / b <= 25) || [10, 100, 1000].indexOf(b) >= 0 || (b > 0 && b <= 10 && a % b === 0 && rond(a) && a / b <= 1000);
  return false;
}
export function rekenHulp(q, vak){
  if (vak !== "reken" && vak !== "wis") return { open: true, hulp: "" };
  const kaal = String(q.v || "").replace(/<[^>]*>/g, "").replace(/^(reken uit|bereken|hoeveel is)\s*:?\s*/i, "").replace(/\s+onder elkaar\s*$/i, "").replace(/\s*=\s*\.*\s*$/, "").replace(/\s*\?\s*$/, "").trim();
  const m = /^(\d{1,6}(?:,\d{1,3})?)\s*([+\-−–×x*:÷])\s*(\d{1,6}(?:,\d{1,3})?)$/i.exec(kaal);
  if (m){
    const op = { "−": "-", "–": "-", "x": "×", "X": "×", "*": "×", "÷": ":" }[m[2]] || m[2], a = getalVan(m[1]), b = getalVan(m[3]);
    if (uitHoofd(a, op, b)) return { open: true, hulp: "" };
    if (op === ":") return { open: false };
    if (op === "×" && (a % 1 || b % 1)) return { open: false };
    if (op === "-" && b > a) return { open: false };
    return { open: true, hulp: "schema", bron: m[1] + " " + op + " " + m[3] };
  }
  /* schatten, afronden en korte vragen ("25% van 200", "3x = 21"): uit het hoofd */
  if (/ongeveer|schat|rond .* af|afronden|afgerond/i.test(kaal)) return { open: true, hulp: "" };
  const woorden = kaal.split(/\s+/).filter(Boolean).length;
  const getallen = (kaal.match(/\d+(?:[.,]\d+)?/g) || []).map(getalVan);
  if (woorden < 8 || !getallen.length) return { open: true, hulp: "" };
  /* een verhaalsom met getallen die je niet zomaar uit je hoofd doet */
  if (getallen.every(x => x <= 20 || rond(x))) return { open: true, hulp: "" };
  /* over de cijfers van een getal of over de klok: daar helpt een rekenmachine niet */
  if (/welk cijfer|cijfers|terug|wisselgeld|\d+:\d\d|hoe laat/i.test(kaal) || getallen.length < 2) return { open: true, hulp: "" };
  return { open: true, hulp: "rekenmachine" };
}
