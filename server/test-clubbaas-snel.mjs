/* Bewaakt dat Clubbaas licht en snel blijft, zonder server en zonder browser:

     node server/test-clubbaas-snel.mjs

   Wat er voor het clubhuis binnen moet zijn, of clubbaas-kern.css nog klopt, dat een stil scherm stil is, hoe vaak de pagina de server vraagt en
   wat de service worker ophaalt. Code 1 als er iets niet klopt. */
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import vm from "node:vm";
import { maakKern, verouderd } from "./maak-kern.mjs";

const wortel = new URL("../", import.meta.url), lees = f => readFileSync(new URL(f, wortel)), tekst = f => lees(f).toString("utf8").replace(/\r\n/g, "\n"), gz = f => gzipSync(lees(f)).length;
const fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
const js = tekst("leermiddelen/clubbaas.js"), css = tekst("leermiddelen/clubbaas.css"), html = tekst("leermiddelen/clubbaas.html"), sw = tekst("sw.js");
/* een losse functie uit clubbaas.js, met wat hij nodig heeft */
const functie = (namen, geef, voor) => vm.runInNewContext("(function(){" + (voor || "") + namen.map(x => (new RegExp("\\n  function " + x + "\\([\\s\\S]*?(?:\\}\\n(?=  \\S)|\\n  \\}\\n)").exec(js) || [""])[0]).join("\n") + "return " + geef + "})()");

/* ---------- stap 1: een stil scherm is stil ---------- */
klopt(!/repeatCount="indefinite"/.test(js), "in clubbaas.js staat een tekening die eindeloos beweegt (repeatCount indefinite)");
klopt(/html\.cb-rustig \.av-alles,html\.cb-rustig \.av-ogen[^{]*\{animation:none\}/.test(css), "de regel die gezichtjes op een trage computer stilzet (cb-rustig) ontbreekt in clubbaas.css");
klopt(/classList\.contains\('cb-rustig'\)\) return/.test(tekst("leermiddelen/avatar.js")), "avatar.js kijkt niet meer naar cb-rustig: op een trage computer volgen de ogen de muis");
{ const grens = (/var RUSTIG_REKEN = \{[^}]*\}, RUSTIG_BEELD = \d+/.exec(js) || [""])[0], traag = functie(["rustigMid", "rustigTraag"], "rustigTraag", grens + ";"), rij = (w, m) => Array.from({ length: m || 90 }, () => w);
  klopt(!traag("huis", rij(1), rij(16.7)) && !traag("opstelling", rij(4), rij(16.7)), "een snelle pc telt als traag");
  klopt(!traag("huis", rij(1.5), rij(33.3)) && !traag("opstelling", rij(4), rij(33.3)), "een vaste 30 beelden per seconde (spaarstand) telt als traag");
  klopt(!traag("huis", rij(1).concat(rij(200, 5)), rij(16.7).concat(rij(400, 5))), "een paar haperingen maken een snelle pc traag");
  klopt(traag("huis", rij(4.3), rij(16.7)) && traag("opstelling", rij(12), rij(16.7)), "een trage processor (4x vertraagd) wordt niet herkend");
  klopt(traag("huis", rij(1), rij(60)), "een computer zonder videokaart (17 beelden per seconde) wordt niet herkend"); }
/* ---------- de wedstrijd: geen filter in een doorlopende animatie over het stadiondoek ---------- */
for (const m of css.matchAll(/[^{}]*\.cb-doek[^{}]*\{[^}]*animation:([\w-]+)[^}]*infinite[^}]*\}/g)){ const k = css.indexOf("@keyframes " + m[1]); klopt(k < 0 || !/filter/.test(css.slice(k, css.indexOf("}}", k))), "er loopt een filter in een doorlopende animatie op .cb-doek (" + m[1] + ")"); }

/* ---------- stap 5 en 6: wat er voor het clubhuis binnen moet zijn ---------- */
{ const zonder = html.replace(/<!--[\s\S]*?-->/g, ""), eerst = [...zonder.matchAll(/<(?:script[^>]*\bsrc|link rel="stylesheet" href)="([^"?]+)/g)].map(m => new URL(m[1], "http://x/leermiddelen/clubbaas.html").pathname.slice(1));
  const som = gz("leermiddelen/clubbaas.html") + eerst.reduce((a, f) => a + gz(f), 0);
  klopt(som <= 350000, "voor het clubhuis moet er " + Math.round(som / 1000) + " kB (gezipt) binnen zijn, hoogstens 350");
  for (const f of ["avatar.js", "schema.js", "rekenmachine.js", "topo-vraag.js", "geluid.js", "clubbaas.css"]){ klopt(!eerst.includes("leermiddelen/" + f), f + " houdt het clubhuis weer tegen"); klopt(existsSync(new URL("leermiddelen/" + f, wortel)) && js.includes("'" + f + "'"), "clubbaas.js laadt " + f + " niet"); }
  klopt(eerst.includes("leermiddelen/clubbaas-kern.css"), "clubbaas.html laadt clubbaas-kern.css niet");
  console.log("voor het clubhuis: " + Math.round(som / 1000) + " kB gezipt"); }
{ const v = verouderd(), k = gzipSync(maakKern()).length;
  klopt(!v.length, "clubbaas-kern.css is verouderd, draai node server/maak-kern.mjs: " + v.slice(0, 3).join("; "));
  klopt(k <= 12000, "clubbaas-kern.css is " + k + " bytes gezipt, hoogstens 12000");
  const kern = maakKern(); for (const r of [".cb-balk{", ".cb-tabs", ".cb-sk i{", ".cb-watnu", ".cb-metster", ".cb-druk"]) klopt(kern.includes(r), "in de kern ontbreekt " + r); }
klopt(gz("leermiddelen/clubbaas-3d.js") <= 40000, "clubbaas-3d.js is " + gz("leermiddelen/clubbaas-3d.js") + " bytes gezipt, hoogstens 40000");

/* ---------- stap 10: hoe vaak /hier ---------- */
{ const nodig = functie(["hierNodig"], "hierNodig"), uur = (open, momenten) => { let t = 1e12, goed = t, x = 0; for (let i = 0; i < 120; i++){ t += 30000; if (nodig(t, open, goed, momenten)){ x++; goed = t; } } return x; };
  klopt(uur(true, [0, undefined, 1e12 + 9e7]) <= 15, "met een open lijn vraagt de pagina " + uur(true, []) + " keer per uur /hier, hoogstens 15");
  klopt(uur(false, []) === 120, "zonder lijn moet de pagina elke halve minuut /hier vragen, nu " + uur(false, []) + " keer per uur");
  const t0 = 1e12; klopt(nodig(t0 - 60000, true, t0 - 60000, [t0]) && nodig(t0 + 7 * 60000, true, t0 + 7 * 60000, [t0]) && !nodig(t0 + 9 * 60000, true, t0 + 9 * 60000, [t0]), "rond een aftrap of loting moet de pagina elke halve minuut vragen"); }
klopt(!/fetch\('\/sw\.js', \{ cache: 'no-store'/.test(js), "versieKijk haalt sw.js weer elke keer helemaal op");

klopt(/hierRest = true;\n    api\('\/antwoord'/.test(js) && /"rest":1/.test(js), "wie weggaat na een vraag, laat de laatste cijfers niet meer doorsturen");

/* ---------- stap 7: wat de service worker ophaalt ---------- */
{ const caches = {}, open = async naam => { const m = caches[naam] = caches[naam] || new Map(), s = x => typeof x === "string" ? x : new URL(x.url).pathname; return { put: async (u, r) => { m.set(s(u), r); }, match: async u => m.get(s(u)), keys: async () => [...m.keys()] }; };
  /* start een versie van de service worker terwijl deze pagina's open staan; geeft wat hij ophaalde */
  const zet = async (versie, open1, mis) => { const op = {}, gehaald = [], paginas = open1.map(p => ({ url: "https://x" + p }));
    const self = { addEventListener: (s, f) => { op[s] = f; }, skipWaiting: async () => {}, clients: { matchAll: async () => paginas, claim: async () => {} }, registration: {} };
    vm.runInNewContext(sw.replace(/VERSIE = "v\d+"/, 'VERSIE = "' + versie + '"'), { self, URL, Promise, Request: class { constructor(u){ this.url = u; } }, setTimeout, location: { origin: "https://x" },
      caches: { open, keys: async () => Object.keys(caches), delete: async k => delete caches[k] },
      fetch: async u => { gehaald.push(u); const r = { ok: !(mis || []).includes(u), versie, clone: () => r }; return r; } });
    for (const s of ["install", "activate"]){ let p; op[s]({ waitUntil: x => { p = x; } }); await p; }
    return gehaald; };
  const grootte = l => l.reduce((a, u) => a + (u.endsWith("/") ? gz(u.slice(1) + "index.html") : /\.png$/.test(u) ? lees(u.slice(1)).length : gz(u.slice(1))), 0), CLUB = "/leermiddelen/clubbaas.html";
  const club = await zet("v1", [CLUB]), kb = grootte(club);
  klopt(club.length <= 30 && kb <= 500000, "open via Clubbaas haalt de service worker " + club.length + " bestanden en " + Math.round(kb / 1000) + " kB op, hoogstens 30 en 500");
  klopt(!club.some(u => /mijnwerker|teambaas|poortrace|kaarttoren|index\.html|leermiddelen\/$/.test(u)), "open via Clubbaas haalt de service worker andere spellen op");
  delete caches["kern-v1"];
  const start = JSON.parse(/var STARTSET = (\[[\s\S]*?\]);/.exec(sw)[1]), alles = await zet("v2", ["/leermiddelen/index.html", CLUB]), v2 = caches["kern-v2"];
  klopt(start.every(u => v2.has(u)), "open via de voorpagina mist de service worker " + start.filter(u => !v2.has(u)).slice(0, 4)); klopt(!alles.includes("/leermiddelen/index.html") && alles.includes("/leermiddelen/"), "de voorpagina wordt dubbel opgehaald");
  await zet("v3", [CLUB]); const v3 = caches["kern-v3"];
  klopt(!caches["kern-v2"], "de oude kern blijft staan"); { const mist = start.filter(u => !v3.has(u) && !u.startsWith("/leermiddelen/clubbaas")); klopt(!mist.length, "na een nieuwe versie via Clubbaas zijn andere spellen weg uit de voorraad: " + mist.slice(0, 4)); }
  { const oud = [...v3].filter(([u, r]) => u.startsWith("/leermiddelen/clubbaas") && r.versie !== "v3").map(x => x[0]); klopt(!oud.length, "na een nieuwe versie via Clubbaas staan er nog oude bestanden van Clubbaas in de voorraad: " + oud.slice(0, 4)); }
  klopt(v3.get("/leermiddelen/clubbaas.js").versie === "v3" && v3.get("/leermiddelen/mijnwerker.html").versie === "v2", "na een nieuwe versie via Clubbaas staan de verkeerde versies in de voorraad");
  await zet("v4", [CLUB], ["/leermiddelen/avatar.js"]); klopt(caches["kern-v4"].has("/leermiddelen/avatar.js"), "een mislukt bestand haalt de vorige versie uit de voorraad");
  klopt(start.filter(u => !/index\.html$/.test(u)).every(u => existsSync(new URL(u.slice(1) + (u.endsWith("/") ? "index.html" : ""), wortel))), "in STARTSET staat een bestand dat niet bestaat");
  console.log("service worker via Clubbaas: " + club.length + " bestanden, " + Math.round(kb / 1000) + " kB gezipt; via de voorpagina " + alles.length); }

console.log(n + " controles, " + (fouten.length ? fouten.length + " fout" : "alles goed"));
if (fouten.length){ console.log("- " + fouten.join("\n- ")); process.exit(1); }
