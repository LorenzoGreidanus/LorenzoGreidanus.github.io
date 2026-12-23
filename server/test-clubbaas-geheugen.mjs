/* Test voor het geheugen van de liga (GEHEUGEN in clubbaas.js), zonder server en zonder internet:

     node server/test-clubbaas-geheugen.mjs

   1. Speelt een stuk seizoen twee keer na (test-clubbaas-seizoen.mjs), een keer met en een keer zonder geheugen, met instappers, een club
      die stopt, een nieuwe clubnaam, transfers, de bekers en de overgang naar seizoen 2. Elk antwoord en de opslag aan het eind moeten letterlijk gelijk zijn.
   2. Telt hoe vaak de liga in de opslag kijkt als een club de pagina opent.
   3. Kijkt in de code of niemand buiten snapZet, snapWis en bresZet om schrijft: dan zou een oude stand blijven hangen. */
import { spawn } from "node:child_process";
import { readFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const hier = fileURLToPath(new URL(".", import.meta.url)), fouten = [], klopt = (ok, t) => { if (!ok) fouten.push(t); };
const s = readFileSync(path.join(hier, "clubbaas.js"), "utf8"), n = r => (s.match(r) || []).length;
klopt(n(/storage\.put\("snap:/g) === 1 && n(/storage\.delete\("snap:/g) === 1, "een momentopname wordt buiten snapZet of snapWis om geschreven");
klopt(!n(/storage\.(put|delete)\("bres:/g), "een bekerdag wordt buiten bresZet om geschreven");
klopt(n(/storage\.put\("slot:/g) === 1 && n(/this\.slotMem = null/g) === 1, "de slotdag wordt geschreven zonder het geheugen te wissen");
klopt(n(/\.rest\.forEach\(w => \{ if \(w\[0\]/g) === n(/this\.planWeg\(d/g) && !n(/\.rest\.(splice|sort|reverse|unshift|pop|shift)\(/g), "het restprogramma wordt aangepast zonder planWeg");

const map = mkdtempSync(path.join(tmpdir(), "cbgeheugen-"));
const speel = g => new Promise(klaar => {
  const f = path.join(map, g + ".txt"), p = spawn(process.execPath, ["--no-warnings", path.join(hier, "test-clubbaas-seizoen.mjs"), "--clubs=27", "--vertrek=2027-01-12", "--tot=2027-03-03", "--zaad=3", "--geheugen=" + g, "--afdruk=" + f], { windowsHide: true }); let uit = "";
  p.stdout.on("data", d => { uit += d; }); p.stderr.on("data", d => { uit += d; }); p.on("close", code => { let l = []; try { l = readFileSync(f, "utf8").split("\n"); } catch (e){} klaar({ code, uit, l }); });
});
const [met, zonder] = await Promise.all([speel("vlug"), speel("uit")]);
rmSync(map, { recursive: true, force: true });
[["met", met], ["zonder", zonder]].forEach(([w, r]) => klopt(!r.code, "het seizoen " + w + " geheugen gaf fouten:\n" + r.uit.trim().split("\n").slice(-6).join("\n")));
klopt(met.l.length > 5000 && met.l.length === zonder.l.length, "een ander aantal antwoorden: " + met.l.length + " en " + zonder.l.length);
const ix = met.l.findIndex((x, i) => x !== zonder.l[i]); klopt(ix < 0, "met en zonder geheugen verschilt vanaf: " + met.l[ix] + "  en  " + zonder.l[ix]);
klopt(/heet nu/.test(met.uit) && /seizoen 1 klaar/.test(met.uit), "de proef raakte het vertrek of de seizoenswissel niet");
klopt(+(/geheugen van de liga: (\d+)/.exec(met.uit) || [])[1] > 1000 && /geheugen van de liga: 0 /.test(zonder.uit), "het geheugen werd niet gebruikt, of ook toen het uit stond");
const lees = u => +(/leesacties per keer openen: ([\d.]+)/.exec(u) || [])[1];
klopt(lees(met.uit) > 0 && lees(met.uit) <= 60, "de liga leest " + lees(met.uit) + " keer per keer openen, hoogstens 60");
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("Geheugen van de liga: " + met.l.length + " antwoorden en bewaarde waarden met en zonder geheugen gelijk; leesacties per keer openen " + lees(met.uit) + ", zonder geheugen " + lees(zonder.uit));
