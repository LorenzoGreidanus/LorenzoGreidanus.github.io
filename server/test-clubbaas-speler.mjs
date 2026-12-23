/* Test voor de snelheid van de herhaling (stap snel 2, 3 en 9), zonder browser:

     node server/test-clubbaas-speler.mjs */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";
const map = fileURLToPath(new URL("../leermiddelen/", import.meta.url)), lees = f => readFileSync(path.join(map, f), "utf8"), fouten = [], klopt = (ok, t) => { if (!ok) fouten.push(t); };
const css = lees("clubbaas.css"), intro = lees("clubbaas-intro.js"), speler = lees("clubbaas-speler.js");

/* (snel 9) hoe scherp een goal in 3D is */
const w = {}; vm.runInNewContext(speler, { window: w }); const trede = w.CB3DTREDE, reeks = f => Array.from({ length: 24 }, (_, i) => f(i));
const traag = reeks(i => 48 + (i * 7) % 22), spaar = reeks(i => 33.3 + (i % 3) * 0.2), diep = reeks(i => 50 + (i % 3) * 0.2);
klopt(trede(traag, 20, 1) === 0.7 && trede(traag, 20, 0.7) === 0.5 && trede(traag, 20, 0.5) === 0, "een traag apparaat gaat niet per trede omlaag");
klopt([1, 0.7, 0.5].every(n => trede(spaar, 5, n) === n && trede(spaar, 20, n) === n), "een vaste 30 beelden per seconde gaat omlaag");
klopt(trede(diep, 4, 1) === 1 && trede(diep, 20, 1) === 0.7, "een vaste 20 beelden per seconde: alleen omlaag als het tekenen zelf tijd kost");
klopt(trede(reeks(i => i === 9 ? 420 : 17 + i % 3), 5, 1) === 1 && trede(traag.slice(0, 12), 20, 1) === 1, "een enkele hapering of te weinig beelden doet al iets");
klopt((speler.match(/window\.CB3DTREDE\(/g) || []).length === 1 && /d\.sch \|\| 1/.test(lees("clubbaas-3d.js")), "de trede wordt niet gebruikt");

/* (snel 2) geen doorlopende animatie op het doek van het stadion, en geen filter in een animatie van de herhaling */
klopt(!/\.cb-doek\{[^}]*animation:(?!none)/.test(css), "het doek van het stadion heeft een animatie");
klopt(!/@keyframes cb-(juichdoek|knipt)\b/.test(css) && /\.cb-3dst #cbStadion|\.cb-3dst\s*#cbStadion|#cbStadion/.test(css), "de oude animatie van het juichen of knipperen staat er weer");
/* (snel 3) de intro geeft het veld altijd weer vrij: op tijd voor de landing en in einde(), ook bij overslaan of een fout */
klopt(/function einde\([^)]*\)\{[^}]*dek\(false\)/.test(intro) && /dek\(t < LAND_E - 0\.5\)/.test(intro) && /\.cb-lens\.cb-introkaan>\.cb-stadion\{visibility:hidden\}/.test(css), "het veld blijft verborgen na de intro");
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("Snelheid van de herhaling: alles klopt");
