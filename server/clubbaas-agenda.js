/* Clubbaas (update 2.2, agenda): wat de pagina zelf niet weet. Alleen lezen, zo klein mogelijk.

   GET /api/clubbaas/agenda          je biedingen op lopende veilingen: { ok, bod: [[speler, eind, hoogste (1 of 0)]] }
   GET /api/clubbaas/agenda?oud=1    ook wat dit schooljaar al gespeeld is en niet meer in /stand staat:
     clubs: [{ naam, k1, k2, logo, vorm, letters, emb }]
     comp:  [[seizoen, ronde, dag, div, m, thuis (1 of 0), voor, tegen, plek in clubs]]            alleen eerdere seizoenen
     beker: [[soort, ronde, dag, m, thuis, voor, tegen, plek in clubs (-1: vrij), door (1, 0 of -1)]]   soort: b, k, le, su of po

   dag is de sleutel van de speeldag: jjjj-mm-dd, bij een beker soms met iets erachter (2026-12-19-k).
   De liga bewaart de uitslag van een speeldag per club maar veertig dagen (res:<dag>). De korte uitslagen per divisie
   (uit:<dag>:<div>) blijven staan, dus daar komt de competitie vandaan, met leesRondes. Een vrije ronde staat daar niet in.
   De pagina bewaart het antwoord een week, dus dit wordt per apparaat hoogstens een keer per week gelezen. */
import { leesRondes } from "./clubbaas-ronde.js";
const kit = c => ({ naam: String(c.naam || "").slice(0, 40), k1: c.k1, k2: c.k2, logo: c.logo, vorm: c.vorm, letters: c.letters, emb: c.emb });
const lijstUit = async (opslag, sleutels) => { const uit = new Map(); for (let i = 0; i < sleutels.length; i += 64) (await opslag.get(sleutels.slice(i, i + 64))).forEach((v, k) => uit.set(k, v)); return uit; };

/* je eigen biedingen; veil is de lijst van je divisie */
export function mijnBod(veil, id, nu){
  const van = x => x.door === id ? 1 : 0;
  return (veil || []).filter(x => !x.klaar && x.eind > nu && (van(x) || (x.biedingen || []).some(b => b.i === id))).map(x => [x.naam || "", x.eind, van(x)]).slice(0, 8);
}

/* seizoenen: C.SEIZOENEN */
export async function leesAgenda(opslag, lg, id, seizoenen){
  const uit = { ok: true, clubs: [], comp: [], beker: [] }, plek = {};
  const club = c => { if (plek["n:" + c.naam] == null){ plek["n:" + c.naam] = uit.clubs.length; uit.clubs.push(kit(c)); } return plek["n:" + c.naam]; };
  const ik = seizoenen.filter(s => s.nr === lg.seizoen)[0]; if (!ik) return uit;
  /* in de zomer telt het nieuwe schooljaar al. Zolang dat nog niet speelt, hoort het laatste seizoen van het vorige erbij */
  let jaar = seizoenen.filter(s => s.jaar === ik.jaar); if (!lg.ronde && jaar[0].nr === ik.nr) jaar = seizoenen.filter(s => s.nr === ik.nr - 1).concat(jaar);
  const van = jaar[0].van;
  for (const e of lg.einden || []){
    const mij = e.per && e.per[id]; if (!mij || !mij.div || e.seizoen >= lg.seizoen || !jaar.some(s => s.nr === e.seizoen)) continue;
    const ids = Object.keys(e.per).filter(x => e.per[x].div === mij.div), snap = await lijstUit(opslag, ids.map(x => "snap:" + x));
    const deel = ids.map(x => Object.assign({}, snap.get("snap:" + x), { id: x })).filter(x => x.naam), ikke = deel.filter(x => x.id === id)[0]; if (!ikke) continue;
    const dagen = e.dagen || [], x = await leesRondes(opslag, { seizoen: e.seizoen, ronde: dagen.length, dagen }, mij.div, deel), n = x.namen.indexOf(ikke.naam);
    x.r.forEach(([ronde, dag, weds]) => weds.forEach(([m, t, u, a, b]) => {
      if (t !== n && u !== n) return;
      const thuis = t === n, naam = x.namen[thuis ? u : t];
      uit.comp.push([e.seizoen, ronde, dag, mij.div, m, thuis ? 1 : 0, thuis ? a : b, thuis ? b : a, club(deel.filter(q => q.naam === naam)[0] || { naam })]);
    }));
  }
  /* een voor een: in een bekerdag staan alle clubs, dus niet allemaal tegelijk in het geheugen */
  for (const dag of (lg.bekerDagen || []).filter(d => String(d).slice(0, 10) >= van)){
    const r = ((await opslag.get("bres:" + dag)) || {})[id]; if (!r) continue;
    uit.beker.push([r.lente ? "le" : r.kerst ? "k" : r.supercup ? "su" : r.playoff ? "po" : "b", String(r.rondeNaam || ""), dag, r.m || 0, r.thuis ? 1 : 0, r.voor || 0, r.tegenGoals || 0, r.walk || !r.tegen ? -1 : club(Object.assign({ naam: r.tegen }, r.tk)), r.door == null ? -1 : r.door ? 1 : 0]);
  }
  return uit;
}
