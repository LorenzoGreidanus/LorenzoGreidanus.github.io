/* Update 2.3: het scherm Bouwen (clubbaas-bouwen.js), bouwen vanuit 3D en de nieuwe erelijst. node server/test-clubbaas-bouwen.mjs */
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const lees = f => readFileSync(new URL("../leermiddelen/" + f, import.meta.url), "utf8"), fouten = [], klopt = (a, t) => { if (!a) fouten.push(t); };
await import("../leermiddelen/clubbaas-data.js"); const C = globalThis.CLUBBAAS, R = C.REGELS;
const el = () => ({ appendChild(){}, setAttribute(){}, style: {} }), K = { C, R, club: { stadion: 1, complex: 1, jobs: [], munten: 500 }, munt: n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."), esc: String };
globalThis.CBKERN = K; globalThis.document = { createElement: el, head: el(), addEventListener(){} }; globalThis.window = globalThis;
new Function(lees("clubbaas-bouwen.js"))(); const B = globalThis.CBBOUWEN;
/* 1. elk niveau van elk gebouw heeft een uitleg zonder gaten, en elk volgend niveau zegt iets anders */
for (const [id, max] of [["stadion", R.stadionMax], ["training", R.complexMax], ["medisch", R.medischMax], ["academie", R.academieMax]]){
  for (let n = 1; n <= max; n++){ const l = B.doet(id, n); klopt(l.length >= 3 && l.every(x => x && !/undefined|NaN|null/.test(x)), id + " niveau " + n + ": " + l.join(" / ")); klopt(l.every(x => x === x.charAt(0).toUpperCase() + x.slice(1)), id + " niveau " + n + " begint niet met een hoofdletter");
    if (n > 1) klopt(l.join() !== B.doet(id, n - 1).join(), id + " niveau " + n + " is gelijk aan het vorige"); }
}
/* 2. op het hoogste niveau, of als er al aan gebouwd wordt, is er in 3D geen bouwknop */
K.club.stadion = R.stadionMax; klopt(B.knop("stadion") === null, "bouwknop op het hoogste niveau"); K.club.stadion = 1; K.club.jobs = [{ wat: "stadion" }]; klopt(B.knop("stadion") === null, "bouwknop terwijl er al gebouwd wordt"); klopt(B.knop("clubhuis") === null, "bouwknop bij het clubhuis");
/* 3. alles wacht op 2.3, laadt pas als het nodig is, en valt terug op het oude scherm */
const baas = lees("clubbaas.js"), later = lees("clubbaas-later.js"), sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
klopt(/if \(kan\('2\.3'\) && oud !== 'oud'\)\{[^\n]*metLos\('CBBOUWEN', 'bouwen'[^\n]*tekenTraining\('oud'\)/.test(baas), "Bouwen wacht niet op 2.3, of valt niet terug");
klopt(!/clubbaas-bouwen/.test(sw + lees("clubbaas.html")), "Bouwen laadt al mee met het eerste scherm"); klopt(/updateAan\('2\.3', K\.nu\(\)\)\)\{\s*K\.\$\('cb-erelijst'\)/.test(later), "de nieuwe erelijst wacht niet op 2.3");
/* 4. een uitslag die je nog niet zag, verraadt niets bij Bijna gehaald */
{ const src = later.slice(later.indexOf("  function bijna(){"), later.indexOf("  function bijnaKaart(){")), maak = (club, sp) => new Function("K", src + "return bijna();")({ club, spoiler: s => sp.includes(s) });
  const c = { prestaties: {}, reeks: { nul: 2, ong: 4 }, goedTotaal: 100, stadion: 2, rec: { meeste: { voor: 4 } } }, ids = x => x.map(y => y.id).join();
  klopt(ids(maak(c, [])) === "reeks,festijn,muur", "volgorde: " + ids(maak(c, []))); klopt(ids(maak(c, ["competitie"])) === "vragen,stadion", "competitie verraden: " + ids(maak(c, ["competitie"]))); klopt(!/festijn/.test(ids(maak(c, ["beker"]))), "beker verraden");
  klopt(!/reeks/.test(ids(maak({ ...c, prestaties: { reeks: 1 } }, []))), "een behaalde prestatie staat er nog"); klopt(maak({}, []).every(x => x.id === "stadion"), "een nieuwe club"); }
/* 5. roadmap en grootte */
const u = C.UPDATES.find(x => x.id === "2.3").punten; for (const w of ["Bouwen op één scherm", "Een nieuwe erelijst"]){ const p = u.find(x => x[1] === w); klopt(p && p[2].length < 150, "roadmap mist: " + w); klopt(lees("clubbaas-updates.html").includes("'" + w + "'"), "geen onderwerp voor: " + w); }
for (const f of ["clubbaas-bouwen.js", "clubbaas-bouwen.css"]){ klopt(gzipSync(lees(f)).length < 8000, f + " is te groot"); klopt(!/[\u2013\u2014]/.test(lees(f)), f + ": gedachtestreepje"); }
console.log(fouten.length ? "FOUT\n- " + fouten.join("\n- ") : "bouwen en erelijst: goed"); process.exit(fouten.length ? 1 : 0);
