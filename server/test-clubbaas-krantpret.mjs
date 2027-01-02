/* CLUBBAAS, de krantpagina met pret: passen de verslagvormen van de server bij het leesscherm, en kloppen de tekeningen en de pretblokken?
   Geen browser en geen server nodig. Draaien: node --no-warnings server/test-clubbaas-krantpret.mjs */
import { register } from "node:module";
import { readFileSync } from "node:fs";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){ if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true }; return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), P = await import("./clubbaas-koppen.js"), V = await import("./clubbaas-vormen.js"), C = globalThis.CLUBBAAS;
const map = new URL("../leermiddelen/", import.meta.url), lees = f => readFileSync(new URL(f, map), "utf8").replace(/\r\n/g, "\n");
let n = 0; const fout = []; const klopt = (ok, wat, x) => { n++; if (!ok && fout.length < 15) fout.push(wat + ": " + String(JSON.stringify(x)).slice(0, 300)); };
const krant = lees("clubbaas-krant.js"), css = lees("clubbaas-krant.css");

/* ---------- laden: samen met de krant, niet bij het openen van het spel ---------- */
const DELEN = ["clubbaas-krant.css", "clubbaas-krantpret.css", "clubbaas-krantkunst.js", "clubbaas-krantpret.js"];
klopt(krant.includes("[" + DELEN.map(f => "'" + f + "'").join(", ") + "].forEach(los)"), "de krant laadt niet alle losse delen", DELEN);
for (const f of ["clubbaas.html", "clubbaas.js"]) klopt(!/clubbaas-krant(kunst|pret)/.test(lees(f)), "het spel laadt een los deel van de krant al bij het openen", f);
klopt(/el\.onload = el\.onerror = /.test(krant) && /setTimeout\(losKlaar, \d+\)/.test(krant), "de krant wacht te lang als een deel niet laadt", "");
klopt(!/\.(innerHTML|src) *= *['"]https?:/.test(krant), "iets van buiten", "");

(0, eval)(lees("clubbaas-krantkunst.js")); (0, eval)(lees("clubbaas-krantpret.js"));
const KU = globalThis.CBKRANTKUNST, PR = globalThis.CBKRANTPRET;
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const rng = z => { let a = C.hash(String(z)); return C.rng(a); }, leeg = () => "<g></g>";
const H = { gzIn: leeg, logoIn: leeg, ring: () => "#204ECF", volClub: c => c || {}, kop: leeg, esc, rng, tribune: leeg, bal: leeg, scorebord: leeg, ic: leeg };

/* ---------- de stukken van het leesscherm: de echte functies uit de krant ---------- */
const pak = re => { const m = re.exec(krant); if (!m) throw new Error("niet gevonden in clubbaas-krant.js: " + re); return m[0]; };
const { vormStuk } = new Function("hoofd", "logo", "volClub", pak(/function vorm\(a\)\{.*\}\n/) + pak(/function stand\(t, sc\)\{.*\}\n/) + pak(/function vormStuk\(a, t, zet\)\{[\s\S]*?\n  \}\n/) + "return { vormStuk };")(w => "<svg>" + w + "</svg>", c => "<svg>" + c.naam + "</svg>", c => c);
for (const v of ["live", "tribune", "bal", "vragen"]) klopt(new RegExp("\\b" + v + ": \\['[A-Z][^']+', '[A-Z][^']+'\\]").test(pak(/var VORM = .*\n/)), "een vorm zonder label", v);
for (const k of ["kk-v-live", "kk-li", "kk-min", "kk-goal", "kk-halte", "kk-zeg", "kk-noor", "kk-vrg", "kk-v-bal"]) klopt(css.includes("." + k), "een klasse zonder stijl", k);
/* het streepje van Per alinea is ook :before: een nummer daar zou de vraag laten instorten */
klopt(!/\.kk-(vrg|zeg|li)::?before/.test(css), "een stuk tekent iets in :before, daar staat het streepje van Per alinea", "");

const N = ["Sportclub Heidebloem", "FC Valk", "De Zeeleeuwen", "Vv. St. Joris", "Bosrand 1", "SC Vuurtoren Noord", "Kometen", "Noorderlicht"], F = ["4-3-3", "4-4-2", "5-3-2", "3-5-2"];
const maak = (nm, i, z) => { const over = C.startSelectie(z + ":" + nm, 60 + i * 2), elf = []; C.plekken(F[i % 4]).forEach(p => { let j = over.findIndex(s => s.pos === p.pos); if (j < 0) j = over.findIndex(s => s.pos !== "KEE"); elf.push(Object.assign({}, over.splice(j, 1)[0], { fitW: 90 })); });
  return { id: "geheim" + i, naam: nm, k1: "#204ECF", k2: "#FBF6F1", fans: 900, stadion: 2, stadionNaam: "", formatie: F[i % 4], elf, bank: over.slice(0, 7).map(s => Object.assign({}, s, { fitW: 95 })), training: {}, tactiek: C.tactiek({}) }; };
/* elke tekening heeft eigen nummers in de id's, anders botsen twee tekeningen op een pagina */
const zonderId = p => p.replace(/(id="|#)[\w-]+/g, "$1");
const LAM = /undefined|NaN|\bnull\b|geheim\d|\u2014|\u2013/, plaatjes = {}, vormen = {};
for (let z = 0; z < 24; z++){
  const A = maak(N[z * 2 % 8], 0, "kp" + z), B = maak(N[(z * 2 + 1) % 8], 1, "kp" + z), sim = (z % 4 ? M.speelWedstrijd : M.speelMotor)(A, B, C.hash("kp" + z), 0.04, {});
  for (const wil of V.VORMEN){
    const a = M.schrijfVerslag(A, B, sim, { plek: { geheim0: 3, geheim1: 5 }, plekNa: { geheim0: 2, geheim1: 6 }, vorm: {} }, z);
    P.beter([a], { C, ronde: 14, recent: [], gem: 9, namen: N, stijg: [], topper: [] }); V.vormen([a], { C, ronde: 14, recent: [], wil }); a.ronde = 14;
    vormen[a.vorm] = (vormen[a.vorm] || 0) + 1;
    const st = a.tekst.map(t => vormStuk(a, t, esc));
    if (/^(live|tribune|vragen)$/.test(a.vorm)){ klopt(st.every(Boolean), "een stuk past niet in het leesscherm", [a.vorm, a.tekst.filter((t, i) => !st[i])]); }
    else if (a.vorm === "bal") klopt(!st[0] && !st[st.length - 1] && st.slice(1, -1).every(x => x && !/<p><\/p>/.test(x.h)), "de bal staat niet goed op het scherm", [a.tekst, st]);
    else klopt(st.every(x => !x), "een gewoon verhaal krijgt vakjes", a.vorm);
    /* op het scherm staat alles wat in de tekst staat: anders is de leesvraag niet te vinden */
    st.forEach((x, i) => { if (!x) return; const zicht = x.h.replace(/<svg>.*?<\/svg>/, "").replace(/<b class="kk-tus2".*?<\/b>/, "").replace(/<[^>]+>/g, " "), w = s => s.replace(/[^\p{L}\p{N}]+/gu, " ").trim(); klopt(w(zicht) === w(esc(a.tekst[i])), "het scherm laat woorden weg", [a.tekst[i], zicht]); });
    if (a.vorm === "live"){
      const gz = st.map(x => (/kk-tus2[^>]*>([\d-]+)/.exec(x ? x.h : "") || [])[1]).filter(Boolean), echt = sim.momenten.filter(m => m.s === "goal").map(m => m.stand.join("-"));
      klopt(gz.every(s => echt.includes(s)), "een tussenstand die er niet was", [gz, echt]); if (echt.length) klopt(st.some(x => / kk-goal/.test(x.k)), "een goal is niet uitgelicht", a.tekst);
    }
    for (const vb of ["0 0 720 480", " -95 14 910 446"]){ const p = KU.plaat(a, vb, H); klopt(/^<svg/.test(p) && !LAM.test(p), "geen goede tekening", [a.vorm, p.slice(0, 200)]); klopt(zonderId(p) === zonderId(KU.plaat(a, vb, H)), "de tekening staat niet vast", a.kop); }
    const bij = KU.bij(a); klopt(!LAM.test(bij), "een slordig bijschrift", bij); plaatjes[KU.soort(a)] = 1;
  }
}
for (const v of V.VORMEN) klopt(vormen[v], "een vorm kwam niet voor", [v, vormen]);
klopt(Object.keys(plaatjes).length >= 8, "te weinig verschillende tekeningen", Object.keys(plaatjes));
klopt(KU.plaat({ soort: "voorbeschouwing", vorm: [["G", "V"]] }, "0 0 720 480", H) === "", "een voorbeschouwing krijgt een wedstrijdtekening", "");
/* oude artikelen: tekst zonder vorm blijft een gewone alinea */
klopt(vormStuk({ soort: "verslag" }, "Minuut 12: raak! 1-0.", esc) === null && vormStuk({ soort: "voorbeschouwing", vorm: ["G"] }, "Opa: hoi", esc) === null, "een oud artikel krijgt vakjes", "");

/* ---------- de pretblokken ---------- */
const strips = new Set(), heel = new Set(); let zelfde = 0;
for (let div = 1; div <= 4; div++) for (let r = 1; r <= 28; r++){
  const R = C.rng(C.hash("pret" + div + r)), X = { ronde: r, div, divNaam: "Divisie " + div, t: 1, namen: N, uits: [0, 1, 2, 3].map(i => ({ t: N[i * 2], u: N[i * 2 + 1], s: [Math.floor(R() * 4), Math.floor(R() * 4)] })), scorers: r < 3 ? [] : [7, 6, 5, 4, 3].map((g, i) => ({ naam: "Speler " + "ABCDE"[i], club: N[i], g })) };
  const s = zonderId(PR.strip(X, H)), h = zonderId(PR.html(X, H)); strips.add(s); heel.add(h); if (h.includes(s)) zelfde++;
  klopt(s && h && !LAM.test(s.replace(/<svg[\s\S]*?<\/svg>/g, "")) && !/undefined|NaN/.test(s + h) && !/\u2014|\u2013/.test(h), "een leeg of slordig pretblok", [div, r]);
  klopt(s === zonderId(PR.strip(X, H)) && h === zonderId(PR.html(X, H)), "de pret staat niet vast per editie", [div, r]);
  klopt(!/munt(en)? (erbij|verdiend)/i.test(h), "de pret belooft munten", [div, r]);
}
klopt(strips.size > 20 && heel.size > 100, "de pret wisselt te weinig", [strips.size, heel.size]); klopt(!zelfde, "dezelfde strip voor en achter in de krant", zelfde);
klopt(PR.klik({ target: { closest: () => null } }) !== true, "de pret pikt elke klik in", "");
for (const f of DELEN.slice(1)){ const t = lees(f); klopt(!/Math\.random|fetch\(|⚡\s*⚡/.test(t), "loting, server of twee bliksems", f); klopt(t.length < 46000, "een te groot bestand", [f, t.length]); }

console.log(fout.length ? "FOUT:\n" + fout.join("\n") : n + " controles goed; tekeningen: " + Object.keys(plaatjes).length + ", strips: " + strips.size);
process.exit(fout.length ? 1 : 0);
