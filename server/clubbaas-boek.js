/* Clubbaas (update 2.4): het clubboek van een schooljaar. Losse functies zonder opslag; server/clubbaas.js haalt de gegevens op en bewaart het boek.

   boekSeizoen(lijst, id, carVanWed)   een seizoen uit de bewaarde competitiewedstrijden van een club: { v, n, rec (als in de eregalerij), mooi }
   samenRec(recs)                      de spelers van een paar seizoenen bij elkaar
   maakBoek(...)                       het boek zoals de club het bewaart, zie onderaan
   boekUit(boek, id, weg)              wat de pagina krijgt: met de namen die de docent weghaalde vervangen */
import { erelijstTel, wieStond } from "./clubbaas-erelijst.js";
export const BOEK_V = 2;
const heel = v => Math.max(0, Math.floor(+v || 0));
const kop = c => ({ naam: String((c && c.naam) || "").slice(0, 30), k1: c && c.k1, k2: c && c.k2, logo: c && c.logo, vorm: c && c.vorm, letters: c && c.letters, emb: c && c.emb });
const gem = l => (l || []).length ? l.reduce((a, s) => a + (+s.kw || 0), 0) / l.length : 0;

/* ---------- de mooiste wedstrijd ----------
   Winst gaat voor een gelijkspel en dat voor verlies. Daarbinnen tellen een achterstand die goedgemaakt is, een late beslissing, veel goals en een
   sterkere tegenstander. Zo heeft ook een club zonder zeges een mooiste wedstrijd. */
export function wedPunt(wd, k){
  const sim = wd.sim, a = heel(sim.score[k]), b = heel(sim.score[1 - k]), goals = (sim.momenten || []).filter(m => m.s === "goal" && m.stand), u = a > b ? "w" : a === b ? "g" : "v";
  let achter = 0, diep = "", laat = 0; goals.forEach(m => { const d = m.stand[1 - k] - m.stand[k]; if (d > achter){ achter = d; diep = m.stand.join("-"); } });
  const l = goals[goals.length - 1]; if (l && l.k === k && (u === "w" ? a - b === 1 : u === "g" && a > 0)) laat = l.m || 0;
  const sterker = sim.elf ? Math.round((gem(sim.elf[1 - k]) - gem(sim.elf[k])) * 10) / 10 : 0;
  let p = u === "w" ? 20 + Math.min(4, (a - b) * 0.8) : u === "g" ? 8 : a - (b - a) * 0.8;
  if (u !== "v") p += Math.min(3, achter) * 3 + (laat >= 85 ? 3 : laat >= 75 ? 1.5 : 0) + Math.max(0, Math.min(6, sterker)) * 0.8;
  p += Math.min(5, (a + b) * 0.5);
  const soort = u === "w" ? (achter ? "terug" : laat >= 80 ? "laat" : sterker >= 3 ? "stunt" : a - b >= 4 ? "ruim" : a + b >= 6 ? "goals" : "zege") : u === "g" ? (achter ? "gelijkterug" : "gelijk") : "verlies";
  return { p, u, a, b, soort, achter, diep, laat, wie: laat && l ? String(l.naam || "") : "" };
}
const TELWOORD = ["Nul", "Een", "Twee", "Drie", "Vier", "Vijf", "Zes", "Zeven", "Acht", "Negen", "Tien", "Elf", "Twaalf"];
/* de kop boven de wedstrijd, als in de krant. w: het antwoord van wedPunt, X: de eigen club, Y: de tegenstander */
export function wedKop(w, X, Y){
  if (w.soort === "terug") return X + " knokt zich terug en verslaat " + Y;
  if (w.soort === "laat") return w.wie ? w.wie + " beslist het duel in minuut " + w.laat : X + " wint in de slotfase van " + Y;
  if (w.soort === "stunt") return X + " verrast het sterkere " + Y;
  if (w.soort === "ruim") return X + " is veel te sterk voor " + Y;
  if (w.soort === "goals") return (TELWOORD[w.a + w.b] || w.a + w.b) + " goals! " + X + " wint van " + Y;
  if (w.soort === "zege") return X + " verslaat " + Y;
  if (w.soort === "gelijkterug") return X + " knokt zich terug tegen " + Y;
  if (w.soort === "gelijk") return X + " pakt een punt tegen " + Y;
  return X + " geeft alles tegen " + Y;
}
/* twee of drie zinnen over het verloop. Namen en minuten van de goals staan er op de pagina los onder */
export function wedTekst(w, X, Y, thuis, ronde){
  const uit = ["In ronde " + ronde + " speelde " + X + (thuis ? " thuis tegen " : " uit bij ") + Y + "."], eind = thuis ? w.a + "-" + w.b : w.b + "-" + w.a;
  if (w.achter && w.u !== "v") uit.push(X + " keek tegen een achterstand aan: het stond " + w.diep + ".");
  if (w.laat >= 75) uit.push("Pas in minuut " + w.laat + " viel de laatste goal" + (w.wie ? ", van " + w.wie : "") + ".");
  if (w.u === "w") uit.push(w.a - w.b >= 4 ? "Het werd een ruime zege: " + eind + "." : "Het werd " + eind + ", en de drie punten gingen naar " + X + ".");
  else if (w.u === "g") uit.push(w.a + w.b ? "Het bleef " + eind + ", dus beide clubs kregen een punt." : "Er viel geen goal, dus beide clubs kregen een punt.");
  else uit.push("Het werd " + eind + ". " + (w.b - w.a === 1 ? "Het scheelde maar een goal." : w.a ? "Toch wist " + X + " te scoren." : "De ploeg bleef tot het einde strijden."));
  return uit.join(" ");
}

export function boekSeizoen(lijst, id, carVanWed){
  const uit = { v: BOEK_V, n: 0, rec: null, mooi: null };
  lijst.forEach(wd => {
    const k = wd && wd.ids ? wd.ids.indexOf(id) : -1, sim = wd && wd.sim;
    if (k < 0 || wd.beker || wd.vrij || !sim || !sim.score) return;
    uit.n++;
    const kant = (carVanWed(wd) || [])[k]; if (kant) uit.rec = erelijstTel(uit.rec, kant, wieStond(sim, k));
    const w = wedPunt(wd, k); if (uit.mooi && uit.mooi.p >= w.p) return;
    /* de kop en de tekst maakt boekUit, met de namen die dan mogen */
    uit.mooi = { p: Math.round(w.p * 10) / 10, k, u: w.u, s: [heel(sim.score[0]), heel(sim.score[1])], clubs: [kop(wd.thuis), kop(wd.uit)], ids: wd.ids.slice(0, 2), w, r: wd.ronde || 0, dag: wd.dag || "",
      goals: (sim.momenten || []).filter(m => m.s === "goal").slice(0, 14).map(m => ({ m: m.m || 0, k: m.k, naam: String(m.naam || "").slice(0, 40), pen: m.sh === "pen" ? 1 : undefined })) };
  });
  return uit;
}
export function samenRec(recs){
  let uit = null;
  recs.filter(r => r && r.sp).forEach(r => {
    if (!uit){ uit = { v: r.v, sp: {} }; }
    Object.keys(r.sp).forEach(n => { const s = r.sp[n], o = Object.prototype.hasOwnProperty.call(uit.sp, n) ? uit.sp[n] : null;
      uit.sp[n] = !o ? s.slice() : s.map((v, i) => i === 5 ? Math.min(o[5], v) : i === 6 || i === 7 ? Math.max(o[i], v) : o[i] + v); });
  });
  return uit;
}

/* ---------- per vak wat goed gaat ----------
   Uit de teller per onderdeel (kentVan: 2 gaat goed, 1 onderweg, 0 net begonnen). Nooit wat fout ging, wel waar je mee bezig bent */
export function boekVakken(kent){
  return Object.keys(kent || {}).map(vak => { const k = kent[vak], namen = st => k.o.filter(x => x[2] === st && x[1]).map(x => x[1]); return { vak, n: k.n || 0, goed: namen(2), bezig: namen(1).concat(namen(0)).slice(0, 4) }; })
    .filter(x => x.n > 0).sort((a, b) => b.goed.length - a.goed.length || b.n - a.n);
}

/* ---------- het boek ----------
   o: { C, tm, jaar: { jaar, seizoenen: [nr] }, per: { [nr]: antwoord van boekSeizoen of null }, elf (erelijstUit), foto: { goed, kent } (de tellers aan het eind van
   het jaar), goedVoor: goede antwoorden van voor dit schooljaar } */
export function maakBoek(o){
  const { C, tm, jaar } = o, ges = (tm.geschiedenis || []).filter(g => !g.test), van = Date.parse((C.SEIZOENEN.find(s => s.nr === jaar.seizoenen[0]) || {}).van), tot = Date.parse((C.SEIZOENEN.find(s => s.nr === jaar.seizoenen[jaar.seizoenen.length - 1]) || {}).tot) + 864e5;
  const rijen = jaar.seizoenen.map(nr => ges.find(g => g.seizoen === nr)).filter(Boolean), prijzen = [];
  const seizoenen = rijen.map(g => {
    const n = ges.find(x => x.seizoen === g.seizoen + 1), na = n ? n.div : g.seizoen + 1 === tm.seizoen ? tm.div : g.div;
    return { nr: g.seizoen, naam: g.naam || tm.naam, div: g.div, plek: g.plek, van: g.van || 0, w: g.w || 0, g: g.g || 0, v: g.v || 0, p: g.p || 0, dv: g.dv || 0, dt: g.dt || 0, topscorer: g.topscorer || null,
      doel: g.doel && C.doel(g.doel.k) ? { naam: C.doel(g.doel.k)[1], ok: g.doel.ok ? 1 : 0 } : null, na: na < g.div ? "op" : na > g.div ? (g.door ? "door" : "neer") : "" };
  });
  const erbij = (titel, sz, soort) => prijzen.push({ titel, sz, soort });
  rijen.forEach(g => { if (g.plek >= 1 && g.plek <= 3) erbij((g.plek === 1 ? "Kampioen" : g.plek === 2 ? "Tweede plek" : "Derde plek") + " in de " + C.divNaam(g.div), g.seizoen, g.plek === 1 ? "goud" : g.plek === 2 ? "zilver" : "brons"); });
  (tm.bekers || []).filter(b => jaar.seizoenen.indexOf(b.seizoen) >= 0 && !b.test).forEach(b => {
    const n = { klassen: "Klassenbeker", kerst: "Kerstbeker", lente: "Lentebeker", lentez: "Zilveren Lentebeker", super: "Supercup" }[b.soort || "klassen"] || "Beker"; erbij(n + (b.soort !== "super" && b.nr ? " " + b.nr : "") + (b.plek > 1 || (b.plek && b.soort !== "lentez") ? ": " + b.plek + "e plek" : " gewonnen"), b.seizoen, b.plek === 2 || (b.plek === 1 && b.soort === "lentez") ? "zilver" : b.plek ? "brons" : "goud"); });
  rijen.forEach(g => { (g.galaLijst || []).filter(a => a.mijn).forEach(a => erbij((C.GALA[a.k] || a.k) + (a.naam && a.k !== "stunt" ? ": " + a.naam : ""), g.seizoen, "gala")); });
  const svw = (tm.svw || []).filter(x => x.t >= van && x.t < tot); if (svw.length) erbij("Speler van de week: " + [...new Set(svw.map(x => x.naam))].slice(0, 4).join(", ") + (svw.length > 1 ? " (" + svw.length + " keer)" : ""), 0, "week");
  const weds = jaar.seizoenen.map(nr => o.per[nr]), beste = jaar.seizoenen.map(nr => o.per[nr] && o.per[nr].mooi && Object.assign({ sz: nr }, o.per[nr].mooi)).filter(Boolean).sort((a, b) => b.p - a.p)[0] || null;
  const som = k => seizoenen.reduce((a, g) => a + g[k], 0);
  return { v: BOEK_V, jaar: jaar.jaar, naam: tm.naam, begon: seizoenen.length ? seizoenen[0].nr : 0, eerste: jaar.seizoenen[0], seizoenen, samen: { n: som("w") + som("g") + som("v"), w: som("w"), dv: som("dv") }, prijzen, mooi: beste,
    elf: o.elf || null, goed: Math.max(0, ((o.foto && o.foto.goed) || 0) - (o.goedVoor || 0)), vakken: boekVakken(o.foto && o.foto.kent), heel: rijen.every(g => { const p = o.per[g.seizoen]; return p && p.n >= g.w + g.g + g.v; }),
    /* mist: van een seizoen lukte het ophalen net niet, later nog eens proberen */
    mist: rijen.some(g => !o.per[g.seizoen]) ? 1 : undefined };
}
/* weg: clubnamen die de docent veranderde, [{ i: club, o: oude naam, n: nieuwe naam }] op volgorde. Ze staan ook in boeken van tegenstanders, dus dit
   gebeurt pas bij het openen. Een naam die de leerling zelf veranderde, blijft staan */
export function boekUit(boek, id, weg){
  const naam = (i, n) => { (weg || []).forEach(x => { if (x.i === i && x.o === n) n = x.n; }); return n; }, b = Object.assign({}, boek, { naam: naam(id, boek.naam), seizoenen: boek.seizoenen.map(g => Object.assign({}, g, { naam: naam(id, g.naam) })) }), m = boek.mooi;
  if (!m) return b;
  const clubs = m.clubs.map((c, i) => Object.assign({}, c, { naam: naam(m.ids[i], c.naam) })), X = clubs[m.k].naam, Y = clubs[1 - m.k].naam;
  b.mooi = Object.assign({}, m, { clubs, kop: wedKop(m.w, X, Y), tekst: wedTekst(m.w, X, Y, !m.k, m.r), ids: undefined, w: undefined });
  return b;
}
