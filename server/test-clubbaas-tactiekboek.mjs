/* Test voor het tactiekboek van seizoen 2, zonder server en zonder browser: staat alles erin, klopt het met de spelregels en is het tot die tijd dicht?

     node server/test-clubbaas-tactiekboek.mjs        Code 1 bij een fout. */
import { readFileSync } from "node:fs";
await import("../leermiddelen/clubbaas-data.js"); await import("../leermiddelen/clubbaas-tactiekboek.js");
const C = globalThis.CLUBBAAS, B = globalThis.CBTACTIEKBOEK, fouten = [], klopt = (ok, t) => { if (!ok) fouten.push(t); return ok; };
const esc = t => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"), bladen = Object.fromEntries(B.TABS.map(t => [t[0], B.blad(t[0], "")])), alles = Object.values(bladen).join("");
klopt(!/undefined|NaN|\[object/.test(alles), "er staat een lege waarde in het boek"); klopt(!/[\u2013\u2014]/.test(alles), "er staat een gedachtestreepje in het boek");
/* 1. alles staat erin, met de tekst van motorversie 11 */
for (const p of C.PLANNEN) klopt(bladen.plan.includes(esc(C.planTekst(p, 11))), "plan " + p[1] + " mist zijn uitleg");
for (const k in C.TACTIEK) for (const x of C.TACTIEK[k].keuzes) klopt(bladen.keuzes.includes(esc(C.keuzeTekst(x, 11))), "keuze " + k + " " + x[0] + " mist zijn uitleg");
for (const f in C.FORMATIES){ klopt(C.FORMUITLEG[f] && bladen.opstelling.includes(esc(C.FORMUITLEG[f])), "opstelling " + f + " mist zijn uitleg"); klopt(C.plekken(f).length === 11, f + " heeft geen elf plekken"); }
klopt((bladen.opstelling.match(/r="3.6"/g) || []).length === 11 * Object.keys(C.FORMATIES).length, "op een veldje staan geen elf spelers");
/* 2. wie sterk is tegen een ander, daar is die ander zwak tegen. En de zinnen bij de plannen zeggen hetzelfde */
const ids = C.PLANNEN.map(p => p[0]), naam = id => C.PLANNEN.find(p => p[0] === id)[1];
klopt(ids.every(i => B.PLANTEGEN[i]) && Object.keys(B.PLANTEGEN).length === ids.length, "PLANTEGEN past niet bij PLANNEN");
for (const a of ids){
  const t = B.PLANTEGEN[a], tekst = C.planTekst(C.PLANNEN.find(p => p[0] === a), 11);
  klopt(t.zwak.length > 0, naam(a) + " heeft geen zwakke plek"); klopt(!t.sterk.some(b => t.zwak.includes(b)) && !t.sterk.concat(t.zwak).includes(a), naam(a) + " is dubbel");
  for (const b of ids) klopt(t.sterk.includes(b) === B.PLANTEGEN[b].zwak.includes(a), naam(a) + " en " + naam(b) + " spreken elkaar tegen");
  for (const b of t.zwak) klopt(new RegExp("Zwak tegen[^.]*" + naam(b)).test(tekst), naam(a) + ": de uitleg noemt " + naam(b) + " niet als zwakke plek");
  const h = B.blad("plan", a), kies = /class="tb-kies"><b>(.*?)<\/b>/.exec(h); klopt(kies && t.zwak.every(b => kies[1].includes(naam(b))) && t.sterk.every(b => !kies[1].includes(naam(b))), "het advies tegen " + naam(a) + " klopt niet");
}
/* 3. opstellingen: elke opstelling hoort bij een soort, en elke soort heeft een sterke en een zwakke kant */
const S = C.SOORTEN, alleF = Object.values(S).flatMap(x => x.forms), FO = Object.keys(C.FORMATIES); klopt(alleF.length === FO.length && FO.every(f => alleF.includes(f)), "niet elke opstelling heeft precies een soort");
for (const k in S){ klopt(B.WAAROM[k] && B.NAAM[k], "soort " + k + " mist een naam of reden"); klopt(S[k].sterk !== k && C.zwakVan(k) && C.zwakVan(k) !== S[k].sterk, "soort " + k + " mist een sterke of zwakke kant"); klopt(Object.keys(S).filter(x => S[x].sterk === k).length === 1, "soort " + k + " heeft niet precies een soort die sterk tegen hem is"); }
for (const a of FO){ for (const b of FO) klopt(C.vormTegen(a, b) + C.vormTegen(b, a) === 0, a + " en " + b + " spreken elkaar tegen");
  const h = B.vormAntwoord(a), kies = /class="tb-kies"><b>(.*?)<\/b>/.exec(h)[1].replace(/<[^>]*>/g, "").replace(/^Kies |\.$/g, "").split(/, | of /); klopt(kies.length && kies.every(f => C.vormTegen(f, a) === 1), "het advies tegen " + a + " klopt niet: " + kies); }
/* de motor: alleen versie 11 kijkt naar de opstelling van de ander. Dezelfde wedstrijden, met en zonder de regel */
{ await import("../leermiddelen/clubbaas-motor.js"); const M = globalThis.CBMOTOR || globalThis.CLUBBAASMOTOR;
  const elf = f => C.plekken(f).map((p, i) => ({ naam: "S" + i, pos: p.pos, kw: 70, fit: 90, pf: 1 })), speel = (v, a, b, z, vormX) => M.wedstrijd({ C, v, vormX, formatie: [a, b], tk: [{}, {}], zaad: z, elf: [elf(a), elf(b)], bank: [[], []], clubs: ["a", "b"], ploeg: [{}, {}] }).MO;
  klopt(JSON.stringify(speel(10, "4-3-3", "3-5-2", 5).score) === JSON.stringify(speel(10, "4-3-3", "3-5-2", 5, 1).score), "motorversie 10 kijkt naar de opstelling");
  klopt(speel(11, "4-3-3", "3-5-2", 5).xg.join() !== speel(11, "4-3-3", "3-5-2", 5, 1).xg.join(), "motorversie 11 kijkt niet naar de opstelling");
  klopt(speel(11, "4-3-3", "4-4-2", 5).xg.join() === speel(11, "4-3-3", "4-4-2", 5, 1).xg.join(), "de regel telt ook zonder voordeel"); }
/* 4. dicht tot seizoen 2, en daarna te vinden */
const baas = readFileSync(new URL("../leermiddelen/clubbaas.js", import.meta.url), "utf8"); klopt(/C\.motorNu\(\) >= 11 \? '<button[^']*data-tactiekboek>/.test(baas), "de knop wacht niet op seizoen 2");
C.zetSeizoenNu(1); klopt(C.motorNu() < 11, "in seizoen 1 is het boek al open");
const u = C.UPDATES.find(x => x.id === "2.3").punten.find(x => x[1] === "Het tactiekboek"); klopt(u && u[2].length < 150, "het tactiekboek staat niet goed op de roadmap");
console.log(fouten.length ? "FOUT\n- " + fouten.join("\n- ") : "tactiekboek: goed"); process.exit(fouten.length ? 1 : 0);
