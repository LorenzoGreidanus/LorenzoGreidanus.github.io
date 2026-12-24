/* Clubbaas (update 2.3): de huldiging na een gewonnen beker of een titel, en bij oude bekers de wedstrijd terugvinden waarin ze gewonnen zijn.

   tm.hulde is een lijstje met prijzen die nog gevierd moeten worden: { id, soort, nr, seizoen, div, wed, t }. Alleen goud telt, en alleen wat er na de
   opening van 2.3 bij komt: oudere prijzen vier je zelf na in de prijzenkast. De Lentebeker heeft een eigen huldiging en staat er niet bij.
   De pagina wacht tot je de finale (of de laatste speelronde) gezien hebt en vraagt dan met POST /api/clubbaas/gehuldigd { id } of het mag. De server
   zegt een keer ja, dus met een laptop en een telefoon naast elkaar zie je de huldiging maar een keer vanzelf. */
export const HULDE_DAGEN = 45, HULDE_MAX = 3;
const geldig = (tm, nu) => (tm.hulde || []).filter(x => nu - x.t < HULDE_DAGEN * 864e5);
/* o: { soort: klassen, kerst, super of schaal, nr, seizoen, div, wed, na }. na: { dag, div, m, t }, bij een titel de laatste wedstrijd: eerst die kijken */
export function huldeErbij(tm, o, nu){
  if (/^lente/.test(o.soort)) return;
  const id = o.soort + (o.soort === "schaal" ? o.seizoen : (o.nr || "") + "-" + (o.seizoen || 1));
  tm.hulde = geldig(tm, nu).filter(x => x.id !== id).concat([JSON.parse(JSON.stringify({ id, soort: o.soort, nr: o.nr, seizoen: o.seizoen, div: o.div, wed: o.wed, na: o.na, t: nu }))]).slice(-HULDE_MAX);
}
export const huldeUit = (tm, nu) => geldig(tm, nu).map(x => ({ id: x.id, soort: x.soort, nr: x.nr, seizoen: x.seizoen, div: x.div, wed: x.wed, na: x.na, t: x.t }));
export function gehuldigd(tm, id, nu){
  const l = geldig(tm, nu), mag = l.some(x => x.id === id); tm.hulde = l.filter(x => x.id !== id); if (!tm.hulde.length) delete tm.hulde;
  return mag;
}

/* ---------- bekers van voor deze versie: de dag en de wedstrijd stonden er niet bij ----------
   De club vraagt het een keer aan de liga, die de uitslagen van de bekerdagen bewaart. Wat er niet meer is, krijgt zoek: 1 en geen knop */
export const zonderFinale = tm => (tm.bekers || []).filter(b => !b.wed && !b.zoek && !b.test && b.t).map(b => b.t);
export function zetFinales(tm, gevonden){
  let anders = false;
  (tm.bekers || []).forEach(b => { if (b.wed || b.zoek || b.test || !b.t) return; const f = gevonden[b.t]; if (f) b.wed = { div: 0, dag: f.dag, m: f.m }; else b.zoek = 1; anders = true; });
  return anders;
}
/* in de liga: per tijdstip de dag en de wedstrijd van deze club */
export async function zoekFinales(tijden, id, dagen, resVan){
  const uit = {}, nog = new Set((Array.isArray(tijden) ? tijden : []).slice(0, 40));
  for (const dag of dagen.slice().reverse()){ if (!nog.size) break; const res = await resVan(dag), x = res && res[id]; if (x && nog.has(x.t)){ nog.delete(x.t); if (!x.walk && Number.isInteger(x.m)) uit[x.t] = { dag, m: x.m }; } }
  return uit;
}
