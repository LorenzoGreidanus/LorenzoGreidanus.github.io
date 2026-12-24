/* Clubbaas (update 2.2): vaste rugnummers, en de presentatie van een nieuwe speler.

   Rugnummers. Elke speler krijgt een nummer en houdt dat zolang hij bij de club is. Alles staat in een veld van de club: tm.nrs = { id: nummer }
   (niet in tm.rug: daar staat de naam en het nummer dat de club op zijn shirts laat zien).
   De eerste keer krijgt de basis 1 tot en met 11, in de volgorde van de opstelling; de rest krijgt 12 en hoger. Wie later komt, krijgt een nummer
   dat bij zijn linie past als dat vrij is, en anders het laagste vrije nummer vanaf 12. Een uitgeleende speler houdt zijn nummer: tm.nrsLeen = { id: tot }.

   Presentatie. tm.nieuwe is een lijstje met wie er net bij kwam: { id, s, prijs, van, t }, s is koop, terug (zelf eerder verkocht),
   veiling, pupil, topper, legende of klas. De pagina
   vraagt met POST /api/clubbaas/gepresenteerd { id } of hij het filmpje mag tonen. De server haalt de speler dan meteen van de lijst en zegt maar
   een keer ja, dus ook met een laptop en een telefoon naast elkaar zie je het nooit twee keer. */
export const PRES_DAGEN = 7, PRES_MAX = 6;
const LINIE = { KEE: [1], VER: [2, 5, 3, 4], MID: [8, 6, 10], AAN: [9, 11, 7] };

/* nummers bijwerken; geeft true als er iets veranderde */
export function zetNummers(tm, nu){
  const eerst = !tm.nrs, rug = tm.nrs || {}, hier = {}, leen = tm.nrsLeen || {}; let anders = eerst;
  (tm.spelers || []).forEach(s => { hier[s.id] = s; });
  Object.keys(leen).forEach(id => { if (hier[id] || leen[id] < nu){ delete leen[id]; anders = true; } });
  Object.keys(rug).forEach(id => { if (!hier[id] && !leen[id]){ delete rug[id]; anders = true; } });
  const bezet = new Set(Object.values(rug)), geef = (id, n) => { rug[id] = n; bezet.add(n); anders = true; };
  if (eerst) (tm.basis || []).slice(0, 11).forEach((id, i) => { if (hier[id] && !rug[id] && !bezet.has(i + 1)) geef(id, i + 1); });
  (tm.spelers || []).forEach(s => {
    if (rug[s.id]) return;
    let n = eerst ? 0 : (LINIE[s.pos] || []).find(x => !bezet.has(x)) || 0;
    for (let i = 12; !n && i < 100; i++) if (!bezet.has(i)) n = i;
    if (n) geef(s.id, n);
  });
  if (anders){ tm.nrs = rug; if (Object.keys(leen).length) tm.nrsLeen = leen; else delete tm.nrsLeen; }
  return anders;
}
/* uitgeleend tot en met tot: het nummer blijft van hem, met drie weken speling voor een club die lang niet kijkt */
export function leenNummer(tm, sp, tot, nu){ if (tm.nrs && sp && tm.nrs[sp.id]) (tm.nrsLeen = tm.nrsLeen || {})[sp.id] = Math.max(tot || 0, nu) + 21 * 864e5; }

/* er kwam een speler bij: klaarzetten voor de presentatie */
export function presenteer(tm, sp, s, prijs, van, nu){
  tm.nieuwe = (tm.nieuwe || []).filter(x => x.id !== sp.id).concat([Object.assign({ id: sp.id, s, prijs: prijs || 0, t: nu }, van ? { van: String(van).slice(0, 24) } : {})]).slice(-PRES_MAX);
}
const geldig = (tm, nu) => (tm.nieuwe || []).filter(x => nu - x.t < PRES_DAGEN * 864e5 && (tm.spelers || []).some(s => s.id === x.id));
export const nieuweUit = (tm, nu) => geldig(tm, nu).map(x => ({ id: x.id, s: x.s, prijs: x.prijs, van: x.van }));
/* de pagina wil deze speler tonen (of met alles: true de hele lijst overslaan). Geeft true als het mag */
export function gepresenteerd(tm, o, nu){
  const l = geldig(tm, nu), id = String((o && o.id) || ""), mag = l.some(x => x.id === id);
  tm.nieuwe = o && o.alles ? [] : l.filter(x => x.id !== id); if (!tm.nieuwe.length) delete tm.nieuwe;
  return mag;
}
