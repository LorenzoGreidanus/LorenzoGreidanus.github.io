/* Clubbaas (update 2.2, Competitie): de uitslagen van oudere rondes en de vorm met vrije rondes.
   Alleen lezen: de uitslagen staan al in de opslag van de liga (uit:<dag>:<div>), per gespeelde dag.

   GET /api/clubbaas/ronde?div=<divisie>&r=<ronde>    een ronde, of zonder r alle rondes van dit seizoen
     { ok, div, seizoen, ronde, namen: [clubnaam], r: [[ronde, dag, [[m, thuis, uit, goalsThuis, goalsUit]]]] }
   thuis en uit zijn een plek in namen. Een heel seizoen is zo een paar kB. Heet een club nu anders dan toen, dan
   staat zijn naam van nu erin: het id komt uit de bewaarde wedstrijd (wed:<dag>:<div>:<m>).

   reeks: per club de laatste vijf rondes van zijn divisie, oud naar nieuw: w, g, v of - (vrij). */
const STUK = 64;

async function haal(opslag, sleutels){
  const uit = new Map();
  for (let i = 0; i < sleutels.length; i += STUK) (await opslag.get(sleutels.slice(i, i + STUK))).forEach((v, k) => uit.set(k, v));
  return uit;
}
/* de dag van elke gespeelde ronde van dit seizoen: [[ronde, dag]] */
export function rondeDagen(lg){
  const n = lg.ronde || 0, d = n ? (lg.dagen || []).slice(-n) : [];
  return d.map((dag, i) => [n - d.length + i + 1, dag]);
}
/* clubs: de deelnemers van nu, met id en naam */
export async function leesRondes(opslag, lg, div, clubs, r){
  const dagen = rondeDagen(lg).filter(x => !r || x[0] === r), per = await haal(opslag, dagen.map(x => "uit:" + x[1] + ":" + div));
  const nu = {}, naamVan = {}; clubs.forEach(c => { nu[c.naam] = c.naam; naamVan[c.id] = c.naam; });
  const namen = [], plek = {}, rondes = [];
  for (const [ronde, dag] of dagen){
    const x = per.get("uit:" + dag + ":" + div);
    if (!x || !Array.isArray(x.wedstrijden) || !x.wedstrijden.length || (x.ronde && x.ronde !== ronde)) continue;
    const rij = [];
    for (const w of x.wedstrijden){
      if (!nu[w.t] || !nu[w.u]){
        /* een oude naam: een keer opzoeken wie dat nu is; is die club weg, dan blijft de oude naam staan */
        const v = await opslag.get("wed:" + dag + ":" + div + ":" + w.m), ids = (v && v.ids) || [];
        if (!nu[w.t]) nu[w.t] = naamVan[ids[0]] || w.t; if (!nu[w.u]) nu[w.u] = naamVan[ids[1]] || w.u;
      }
      const nr = [w.t, w.u].map(n => { const k = nu[n]; if (plek["n:" + k] == null){ plek["n:" + k] = namen.length; namen.push(k); } return plek["n:" + k]; });
      rij.push([w.m, nr[0], nr[1], w.s[0], w.s[1]]);
    }
    rondes.push([ronde, dag, rij]);
  }
  return { ok: true, div, seizoen: lg.seizoen, ronde: lg.ronde, namen, r: rondes };
}
/* de vorm uit de uitslagen (geef van leesRondes) voor een club */
export function reeksVan(x, naam, n){
  const i = x.namen.indexOf(naam);
  return x.r.slice(-(n || 5)).map(([, , rij]) => { const w = rij.filter(q => q[1] === i || q[2] === i)[0]; if (i < 0 || !w) return "-"; const a = w[1] === i ? w[3] : w[4], b = w[1] === i ? w[4] : w[3]; return a > b ? "w" : a === b ? "g" : "v"; }).join("");
}
/* zet reeks bij de clubs van de stand (kid is het id; metRand haalt dat daarna weg) */
export async function zetReeks(opslag, lg, div, clubs){
  const laatste = Object.assign({}, lg, { dagen: (lg.dagen || []).slice(-Math.min(lg.ronde || 0, 6)) });
  if (!lg.ronde) return;
  const x = await leesRondes(opslag, laatste, div, clubs.map(c => ({ id: c.kid, naam: c.naam })));
  if (x.r.length) clubs.forEach(c => { c.reeks = reeksVan(x, c.naam); });
}
