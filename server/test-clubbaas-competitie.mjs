/* Test voor de Competitie van update 2.2, zonder server en zonder browser: de uitslagen per ronde (server/clubbaas-ronde.js), en het
   rekenwerk en het digibord van leermiddelen/clubbaas-competitie.js. Draaien: node server/test-clubbaas-competitie.mjs */
import { readFileSync } from "node:fs";
import { rondeDagen, leesRondes, reeksVan, zetReeks } from "./clubbaas-ronde.js";
let mis = 0, n = 0;
const klopt = (naam, echt, moet) => { n++; const a = JSON.stringify(echt), b = JSON.stringify(moet); if (a !== b){ mis++; console.log("FOUT  " + naam + "\n      is   " + a + "\n      moet " + b); } else console.log("ok    " + naam); };
/* drie clubs, dus elke ronde is er een vrij. C heette in ronde 1 nog Oud. De dag d0 hoort bij het vorige seizoen */
const wed = (m, t, u, a, b) => ({ m, t, u, s: [a, b] });
const kast = new Map([["uit:d0:3", { ronde: 9, wedstrijden: [wed(0, "A", "B", 9, 9)] }], ["uit:d1:3", { ronde: 1, wedstrijden: [wed(0, "A", "Oud", 2, 1)] }],
  ["uit:d2:3", { ronde: 2, wedstrijden: [wed(0, "C", "B", 0, 0)] }], ["uit:d3:3", { ronde: 3, wedstrijden: [wed(1, "B", "A", 3, 0)] }], ["wed:d1:3:0", { ids: ["a", "c"] }]]);
let vraag = 0;
const opslag = { async get(k){ vraag++; if (!Array.isArray(k)) return kast.get(k); const u = new Map(); k.forEach(x => { if (kast.has(x)) u.set(x, kast.get(x)); }); return u; } };
const lg = { seizoen: 2, ronde: 3, dagen: ["d0", "d1", "d2", "d3"] }, clubs = [{ id: "a", naam: "A" }, { id: "b", naam: "B" }, { id: "c", naam: "C" }];
klopt("de dagen van dit seizoen", rondeDagen(lg), [[1, "d1"], [2, "d2"], [3, "d3"]]);
klopt("voor de eerste ronde is er niets", rondeDagen({ ronde: 0, dagen: ["d0"] }), []);
const x = await leesRondes(opslag, lg, 3, clubs);
klopt("alle rondes, met de naam van nu", [x.namen, x.r], [["A", "C", "B"], [[1, "d1", [[0, 0, 1, 2, 1]]], [2, "d2", [[0, 1, 2, 0, 0]]], [3, "d3", [[1, 2, 0, 3, 0]]]]]);
klopt("een ronde", (await leesRondes(opslag, lg, 3, clubs, 2)).r.map(q => q[0]), [2]);
klopt("een divisie zonder uitslagen", (await leesRondes(opslag, lg, 4, clubs)).r, []);
klopt("vorm met vrije rondes", ["A", "B", "C", "Weg"].map(q => reeksVan(x, q)), ["w-v", "-gw", "vg-", "---"]);
klopt("hoogstens zoveel rondes", reeksVan(x, "A", 2), "-v");
const stand = [{ kid: "a", naam: "A" }, { kid: "c", naam: "C" }]; await zetReeks(opslag, lg, 3, stand);
klopt("reeks bij de clubs van de stand", stand.map(c => c.reeks), ["w-v", "vg-"]);
const leeg = [{ kid: "a", naam: "A" }]; vraag = 0; await zetReeks(opslag, { seizoen: 1, ronde: 0, dagen: [] }, 3, leeg);
klopt("begin van het seizoen: niets lezen en geen veld", [vraag, "reeks" in leeg[0]], [0, false]);

/* ---------- de pagina: een kaal document en een kern met een verzonnen divisie ---------- */
globalThis.window = globalThis; await import("../leermiddelen/clubbaas-data.js"); const C = globalThis.CLUBBAAS;
const code = readFileSync(new URL("../leermiddelen/clubbaas-competitie.js", import.meta.url), "utf8"), klikken = [], els = {};
const maakEl = () => ({ attrs: {}, classList: { add(){}, remove(){} }, setAttribute(k, v){ this.attrs[k] = v; }, querySelector: () => null, remove(){ delete els[this.id]; } });
globalThis.document = { getElementById: i => els[i] || null, createElement: maakEl, body: { appendChild(e){ els[e.id] = e; } }, documentElement: maakEl(), querySelector: () => null, querySelectorAll: () => [], activeElement: null, addEventListener(s, f){ if (s === "click") klikken.push(f); } };
const LATER = {}; ["agendaItems", "jaarStrook", "kerstAankondiging", "pouleVsp", "vspTel", "speelVerloop", "bekerTijd", "troostTijd"].forEach(k => { LATER[k] = () => ""; });
const K = globalThis.CBKERN = { C, R: C.REGELS, esc: s => String(s), $: () => null, nu: () => Date.UTC(2027, 1, 20, 9), uurTekst: () => "12.00", rustig: () => true, metSterren: x => x, api: () => new Promise(() => {}), spoiler: () => "", scherm: "stand", ligaNu: () => K.liga,
  ongezien: n => !n.gezien, wedSleutel: n => n.dag + "|" + n.div + "|" + n.m };
/* een oude clubbaas-later.js kent de ingangen niet: dan komt er geen CBCOMP en tekent clubbaas.js de oude schermen */
globalThis.CBLATER = { tekenStand(){} }; (0, eval)(code); klopt("oude clubbaas-later.js: geen nieuw scherm", typeof globalThis.CBCOMP, "undefined");
globalThis.CBLATER = LATER; (0, eval)(code); const X = globalThis.CBCOMP;
/* n clubs, na k van de r rondes (iedereen een keer tegen iedereen). Bij een oneven aantal is er elke ronde een vrij. ik: het nummer van jouw club */
function divisie(n, k, ik, uitslag){
  const P = n + n % 2, sch = C.schema(P).slice(0, P - 1), clubs = Array.from({ length: n }, (_, i) => ({ naam: "Club " + i, jij: i === ik, p: 0, w: 0, g: 0, v: 0, dv: 0, dt: 0, bot: false })), programma = [], rondes = [];
  sch.forEach((ws, r) => {
    const echt = ws.filter(w => w[0] < n && w[1] < n), mijn = echt.filter(w => w.indexOf(ik) >= 0)[0], q = { ronde: r + 1 }, dag = "d" + (r + 1), uit = [];
    if (r < k) echt.forEach((w, m) => { const s = uitslag(w[0], w[1], r); uit.push({ m, t: clubs[w[0]].naam, u: clubs[w[1]].naam, s });
      [[w[0], s[0], s[1]], [w[1], s[1], s[0]]].forEach(([c, a, b]) => { const x = clubs[c]; x.dv += a; x.dt += b; if (a > b){ x.w++; x.p += 3; } else if (a === b){ x.g++; x.p++; } else x.v++; }); if (w === mijn) q.uitslag = { voor: s[w.indexOf(ik)], tegen: s[1 - w.indexOf(ik)], dag, div: 2, m }; });
    else q.t = K.nu() + (r - k + 1) * 2 * 864e5;
    if (mijn){ q.naam = clubs[mijn[0] === ik ? mijn[1] : mijn[0]].naam; q.thuis = mijn[0] === ik; } else q.vrij = true;
    programma.push(q); if (r < k) rondes.push([r + 1, dag, uit]);
  });
  clubs.sort((a, b) => b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv);
  return { l: { clubs, ronde: k, rondes: sch.length, div: 2, divisies: 3, seizoen: 1, programma, laatste: null }, sch, rondes };
}
const zet = d => { K.liga = d.l; K.club = { naam: d.l.clubs.filter(c => c.jij)[0].naam, nieuws: [] }; }, kaal = s => String(s).replace(/<[^>]*>/g, "");
/* 15 clubs, twee rondes te gaan: wat er over je plek staat, moet kloppen met elke afloop */
let fout = 0, klaarM = 0;
for (let zaad = 1; zaad <= 60; zaad++){
  const rr = C.rng(zaad), n = [14, 15, 13][zaad % 3], P = n + n % 2, over = 1 + (zaad >> 2) % 3, vrijL = Array.from({ length: n }, (_, i) => i).filter(i => { const w = C.schema(P)[P - 2].filter(q => q.indexOf(i) >= 0)[0]; return !w || w[0] >= n || w[1] >= n; }), ik = vrijL.length && zaad % 2 ? vrijL[0] : zaad % n, d = divisie(n, P - 1 - over, ik, (a, b) => zaad % 4 ? [Math.floor(rr() * 4), Math.floor(rr() * 4)] : a < b ? [3, 0] : [0, 3]); zet(d);
  const M = X.reken.maak(d.l, true), T = X.reken.standVan(M, M.zien), z = X.reken.inzet(M, T), m = /plek (\d+)(?: en plek (\d+))?\.$/.exec(z.slot); if (/zit erop/.test(z.kop)){ fout++; continue; } if (/Jij bent klaar/.test(z.kop)) klaarM++;
  if (!m) continue;
  const van = +m[1], tot = +(m[2] || m[1]), rest = d.sch.slice(P - 1 - over).map(ws => ws.filter(w => w[0] < n && w[1] < n)).flat();
  for (let p = 0; p < 300; p++){
    const st = {}; d.l.clubs.forEach(c => { st[c.naam] = { p: c.p, s: c.dv - c.dt }; }); const wil = p % 3;
    rest.forEach(([a, b]) => { const mee = a === ik || b === ik, x = mee && wil ? ((a === ik) === (wil === 1) ? 1 : -1) : Math.floor(rr() * 3) - 1, A = st["Club " + a], B = st["Club " + b], g = 1 + Math.floor(rr() * 9); if (x > 0){ A.p += 3; A.s += g; B.s -= g; } else if (x < 0){ B.p += 3; B.s += g; A.s -= g; } else { A.p++; B.p++; } });
    const me = st["Club " + ik], pl = Object.keys(st).filter(k => k !== "Club " + ik && (st[k].p > me.p || (st[k].p === me.p && st[k].s > me.s))).length + 1; if (pl < van || pl > tot){ fout++; break; }
  }
}
klopt("je plek: geen afloop buiten wat er staat, en nooit te vroeg dat het erop zit", fout, 0); klopt("je plek: de proef kwam langs iemand die al klaar is", klaarM > 2, true);
{ const d = divisie(14, 12, 0, (a, b) => a < b ? [3, 0] : [0, 3]); d.l.clubs[0].p += 9; zet(d); const M = X.reken.maak(d.l, true); klopt("ver voor met een ronde te gaan: zeker eerste", /Je eindigt zeker op plek 1\.$/.test(X.reken.inzet(M, X.reken.standVan(M, 12)).slot), true); }
/* evenveel punten: alleen een beter doelsaldo noemen als dat zo is */
{ const mk = (a, b) => { const l = [["Boven", ...a, false], ["Ik", ...b, true], ["Onder", 1, 1, 9, false]].map(q => ({ naam: q[0], p: q[1], dv: q[2], dt: q[3], w: 1, g: 0, v: 1, jij: q[4] })).concat(Array.from({ length: 5 }, (_, i) => ({ naam: "Rest " + i, p: 0, dv: 0, dt: 9, w: 0, g: 0, v: 2 })));
    const L2 = { clubs: l, ronde: 2, rondes: 14, div: 1, divisies: 3, seizoen: 1, programma: Array.from({ length: 14 }, (_, i) => ({ ronde: i + 1, naam: "Onder", t: i > 1 ? K.nu() + i * 864e5 : 0 })) }; K.liga = L2; K.club = { naam: "Ik", nieuws: [] }; const M = X.reken.maak(L2, true); return X.reken.inzet(M, X.reken.standVan(M, 2)).li.map(q => kaal(q[1])).join(" "); };
  const s = mk([6, 6, 8], [6, 5, 7]), t = mk([6, 8, 6], [6, 5, 7]);
  klopt("gelijk saldo, meer goals", [/doelsaldo/.test(s)], [false]); klopt("beter saldo of alleen gelijke punten", /Evenveel punten/.test(t), true); }
/* het digibord: met drie ongeziene wedstrijden begint het bij de eerste daarvan, en telt de stand niets mee van erna */
{ const d = divisie(14, 8, 3, (a, b) => [a % 4, b % 3]); zet(d); d.l.verloop = null;
  K.api = () => ({ then(f){ f({ ok: true, namen: d.l.clubs.map(c => c.naam), r: d.rondes.map(q => [q[0], q[1], q[2].map(w => [w.m, d.l.clubs.findIndex(c => c.naam === w.t), d.l.clubs.findIndex(c => c.naam === w.u), ...w.s])]) }); } }); d.l.div = 3;
  K.club.nieuws = d.l.programma.slice(5, 8).map(q => ({ s: "wedstrijd", dag: q.uitslag.dag, div: q.uitslag.div, m: q.uitslag.m }));
  X.reken.maak(d.l, true); X.bord({}); let h = els.cpBord.innerHTML; klopt("digibord begint voor de eerste ongeziene ronde", [/de stand voor ronde 6/.test(h), /ronde [78]/.test(h), /data-cpbordtab="top"/.test(h)], [true, false, false]);
  const pt = {}; d.rondes.slice(0, 5).forEach(q => q[2].forEach(w => { pt[w.t] = (pt[w.t] || 0) + (w.s[0] > w.s[1] ? 3 : w.s[0] === w.s[1] ? 1 : 0); pt[w.u] = (pt[w.u] || 0) + (w.s[1] > w.s[0] ? 3 : w.s[0] === w.s[1] ? 1 : 0); }));
  klopt("digibord: de punten van voor die ronde", [...h.matchAll(/data-cprij="([^"]+)".*?class="cp-pt">(\d+)/g)].every(q => (pt[q[1]] || 0) === +q[2]), true);
  const klik = (attr, w) => { const b = { tagName: "BUTTON", getAttribute: k => k === attr ? w : null, hasAttribute: k => k === attr }; klikken.slice(-1)[0]({ target: { closest: s => /^\.cp button/.test(s) ? b : null } }); };
  klik("data-cponthul", "99"); h = els.cpBord.innerHTML; klopt("na alles onthullen: verder naar de volgende ronde", [/de nieuwe stand/.test(h), /data-cpbordv="7"/.test(h)], [true, true]);
  klik("data-cpbordv", "7"); h = els.cpBord.innerHTML; klopt("de ronde erna is weer dicht", [/de stand voor ronde 7/.test(h), /class="cp-o[ "]/.test(h)], [true, false]);
  K.club.nieuws = []; X.bord({}); klopt("alles gezien: de laatste ronde", /de stand voor ronde 8/.test(els.cpBord.innerHTML), true);
  /* (v809) een koploper is pas na de laatste ronde kampioen, zo ook promotie en degradatie */
  const haal = K.api; K.api = () => new Promise(() => {});
  const zones = (k, div) => { const e = divisie(14, k, 3, (a, b) => [a % 4, b % 3]); e.l.div = div; e.l.seizoen = 5; zet(e); K.club.nieuws = []; const M = X.reken.maak(e.l, true); X.bord({}); klik("data-cponthul", "99"); return [M.tot, [...els.cpBord.innerHTML.matchAll(/class="cp-zone">([^<]*)</g)].map(q => q[1]).filter((q, i, l) => l.indexOf(q) === i)]; };
  klopt("na een ronde: koploper", zones(1, 1), [13, ["koploper", "plek voor play-offs", "plek voor degradatie"]]); klopt("voor de laatste ronde: een plek voor promotie", zones(12, 2)[1], ["plek voor promotie", "plek voor play-offs", "plek voor degradatie"]);
  klopt("na de laatste ronde: kampioen", zones(13, 1), [13, ["kampioen", "play-offs", "degradatie"]]); klopt("na de laatste ronde: promotie", zones(13, 2)[1], ["promotie", "play-offs", "degradatie"]);
  { const e = divisie(14, 13, -1, (a, b) => [a % 4, b % 3]); e.l.seizoen = 5; e.l.rondes = 26; klopt("meekijken: voor de laatste ronde niet zeker", X.reken.standVan(X.reken.maak(e.l, false), 13).eind, false); e.l.rondes = 13; klopt("meekijken: na de laatste ronde wel", X.reken.standVan(X.reken.maak(e.l, false), 13).eind, true); }
  { const e = divisie(14, 5, 3, (a, b) => [a % 4, b % 3]); e.l.div = 1; e.l.seizoen = 5; zet(e); X.bord({}); klik("data-cponthul", "99"); const een = X.reken.standVan(X.reken.maak(e.l, true), 5)[0].naam; e.l.clubs.filter(c => c.naam === een)[0].bot = true; X.bord({}); klik("data-cponthul", "99"); klopt("een computerclub bovenaan: de nummer 2 heet geen koploper", [/koploper/.test(els.cpBord.innerHTML), /plek voor de titel/.test(els.cpBord.innerHTML)], [false, true]); }
  /* in de tabel van de leerling korte woorden, met de hele tekst voor wie laat voorlezen */
  { const kort = [["op", 1, "nu promotie", "plek voor promotie"], ["neer", 9, "nu degradatie", "plek voor degradatie"], ["po", 3, "nu play-offs", "plek voor play-offs"], ["kamp", 2, "nu titelplek", "plek voor de titel"], ["kamp", 1, "koploper", ""]]; klopt("korte woorden in de stand", kort.map(q => X.reken.zoneKort({}, { z: q[0], plek: q[1] })), kort.map(q => q[3] ? '<span aria-hidden="true">' + q[2] + '</span><span class="sronly">' + q[3] + "</span>" : q[2])); klopt("na de laatste ronde het gewone woord", X.reken.zoneKort({ eind: true }, { z: "op", plek: 1 }), "promotie"); }
  K.api = haal; zet(d);
  /* de Kerstbeker: je halve finale is nog niet bekeken, de finale staat al klaar */
  const c = (naam, jij) => ({ naam, jij, k1: "#204ECF", k2: "#FBF6F1" }); d.l.kerst = { groepen: [], ko: [{ naam: "halve finale", wedstrijden: [{ a: c("Ik", true), b: c("Ander"), s: [1, 2] }] }, { naam: "finale", wedstrijden: [{ a: c("Ander"), b: c("Geheim"), s: null }] }] }; K.bekerSoort = "kerst"; K.scherm = "beker";
  K.club.nieuws = [{ s: "beker", kerst: 1, dag: "x-k", div: 0, m: 0 }]; klik("data-cpbord", "beker"); h = els.cpBord.innerHTML; klopt("digibord Kerstbeker verklapt de finale niet", [/Geheim|Ander/.test(h), /de Kerstbeker/.test(h)], [false, true]);
  K.club.nieuws = []; klik("data-cpbord", "beker"); klopt("digibord Kerstbeker na het kijken", /Ander[\s\S]*Geheim/.test(els.cpBord.innerHTML), true); }
console.log(mis ? "\n" + mis + " van de " + n + " klopt niet." : "\nAlle " + n + " punten kloppen."); process.exit(mis ? 1 : 0);
