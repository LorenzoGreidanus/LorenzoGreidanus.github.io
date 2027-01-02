/* Alle tests van Clubbaas en Teambaas in een keer, zonder server en zonder internet:

     npm test

   Kijkt eerst of elk script te lezen is, of LATER_V bij clubbaas-later.js past en of sw.js een versie heeft. Draait daarna de tests
   naast elkaar (twee tot drie minuten). Sluit af met code 1 als er iets niet klopt: zet dan niets live. */
import { spawn } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const wortel = fileURLToPath(new URL("..", import.meta.url)), lees = f => readFileSync(path.join(wortel, f)), begin = Date.now();
const draai = arg => new Promise(klaar => {
  const p = spawn(process.execPath, ["--no-warnings", ...arg], { cwd: wortel, windowsHide: true }); let uit = "";
  p.stdout.on("data", d => { uit += d; }); p.stderr.on("data", d => { uit += d; }); p.on("error", e => klaar({ code: 1, uit: String(e) })); p.on("close", code => klaar({ code, uit }));
});
const fouten = [];
const lijst = readdirSync(path.join(wortel, "leermiddelen")).filter(f => /^(clubbaas|teambaas).*\.js$/.test(f)).map(f => "leermiddelen/" + f)
  .concat(["sw.js"], readdirSync(path.join(wortel, "server")).filter(f => /^(index|video|clubbaas|teambaas|vakregels|push).*\.js$/.test(f)).map(f => "server/" + f));
(await Promise.all(lijst.map(async f => [f, await draai(["--check", f])]))).forEach(([f, r]) => { if (r.code) fouten.push(f + " is niet te lezen: " + (r.uit.match(/\w*Error: .*/) || [""])[0]); });
/* de hash van clubbaas-later.js: op de site staan regeleinden zoals in git (LF), op Windows soms CRLF. Beide zijn goed. */
const later = lees("leermiddelen/clubbaas-later.js"), md5 = b => createHash("md5").update(b).digest("hex").slice(0, 8);
const staat = (/LATER_V = '(\w{8})'/.exec(lees("leermiddelen/clubbaas.js").toString()) || [])[1], mag = [md5(later), md5(Buffer.from(later.toString("utf8").replace(/\r\n/g, "\n")))];
if (mag.indexOf(staat) < 0) fouten.push("LATER_V in clubbaas.js is " + staat + ", maar clubbaas-later.js heeft " + mag[0]);
const versie = (/VERSIE = "(v\d+)"/.exec(lees("sw.js").toString()) || [])[1]; if (!versie) fouten.push("sw.js heeft geen VERSIE");

const tests = [["kalender", "server/test-clubbaas.mjs"], ["verbeteringen van januari", "server/test-clubbaas-januari.mjs"], ["uitslagen per ronde", "server/test-clubbaas-competitie.mjs"], ["agenda", "server/test-clubbaas-agenda.mjs"], ["iconen", "server/test-clubbaas-iconen.mjs"], ["spelerskaarten", "server/test-clubbaas-spelkaart.mjs"], ["landkaart", "server/test-clubbaas-landkaart.mjs"], ["spelersbus", "server/test-clubbaas-bus.mjs"], ["als het misgaat", "server/test-clubbaas-robuust.mjs"], ["trailer", "server/test-clubbaas-trailer.mjs"], ["trailer met de echte clubs", "server/test-clubbaas-film.mjs"], ["transfermarkt", "server/test-clubbaas-markt.mjs"], ["nieuwe transfermarkt", "server/test-clubbaas-transfers.mjs"], ["tactiekboek", "server/test-clubbaas-tactiekboek.mjs"], ["roadmap", "server/test-clubbaas-roadmap.mjs"], ["bouwen en erelijst", "server/test-clubbaas-bouwen.mjs"], ["hulp en startpakket", "server/test-clubbaas-hulp.mjs"], ["aardrijkskunde en topografie", "server/test-clubbaas-aard.mjs"], ["3D-onderdelen", "server/test-clubbaas-3d-onderdelen.mjs"], ["terrein en spandoek", "server/test-clubbaas-terrein.mjs"], ["prijzenkast en huldiging", "server/test-clubbaas-prijzen.mjs"], ["spelersnamen en spelerskaart", "server/test-clubbaas-namen.mjs"], ["seizoen met een late club", "server/test-clubbaas-seizoen.mjs", "--laat=2027-02-01", "--tot=2027-03-03", "--geheugen=vlug"], ["seizoen met een divisie van vier", "server/test-clubbaas-seizoen.mjs", "--clubs=34", "--tot=2027-03-01", "--geheugen=vlug"], ["Lentebeker", "server/test-clubbaas-lentebeker.mjs"], ["Elftal van het jaar", "server/test-clubbaas-elftal.mjs"], ["schermen van het Elftal van het jaar", "server/test-clubbaas-elfjaar-scherm.mjs"], ["snelheid van de herhaling", "server/test-clubbaas-speler.mjs"], ["geheugen van de liga", "server/test-clubbaas-geheugen.mjs"], ["vragen en bewaking", "server/test-clubbaas-vragen.mjs"], ["Teambaas", "server/test-teambaas.mjs"], ["motor", "server/test-clubbaas-motor.mjs"], ["seizoen", "server/test-clubbaas-seizoen.mjs"]]
  .concat(readdirSync(path.join(wortel, "server")).filter(f => f === "test-clubbaas-uitleg.mjs").map(f => ["uitleg en eregalerij", "server/" + f]), [["tip, tussenstappen en clubboek", "server/test-clubbaas-boek.mjs"], ["atelier", "server/test-clubbaas-atelier.mjs"], ["atelier met de server", "server/test-clubbaas-atelier-server.mjs"], ["krant 2.2", "server/test-clubbaas-krant.mjs"], ["rubrieken in de krant", "server/test-clubbaas-rubrieken.mjs"], ["pret en vormen op de krantpagina", "server/test-clubbaas-krantpret.mjs"], ["licht en snel", "server/test-clubbaas-snel.mjs"], ["reparaties van v808", "server/test-clubbaas-reparaties.mjs"], ["verbeteringen van februari", "server/test-clubbaas-februari.mjs"]]);
await Promise.all(tests.map(async ([naam, f, ...arg]) => {
  const t = Date.now(), r = await draai([f, ...arg]); console.log((r.code ? "FOUT  " : "goed  ") + naam + " (" + Math.round((Date.now() - t) / 1000) + " s)");
  if (r.code) fouten.push(naam + ":\n" + r.uit.trim().split("\n").slice(-12).map(x => "    " + x.slice(0, 240)).join("\n"));
}));
console.log("Grootte (gzip): " + lijst.filter(f => /clubbaas/.test(f) && /^leer/.test(f)).concat("leermiddelen/clubbaas-kern.css", "leermiddelen/clubbaas.css").map(f => path.basename(f) + " " + Math.round(gzipSync(lees(f)).length / 1000) + " kB").join(", "));
if (fouten.length){ console.log("\nNiet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("\nAlles klopt voor " + versie + " (" + Math.round((Date.now() - begin) / 1000) + " s)");
