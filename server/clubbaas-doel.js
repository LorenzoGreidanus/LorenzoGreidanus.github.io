/* Clubbaas (update 2.4): de tussenstappen bij het seizoensdoel. Losse functies zonder opslag; de aantallen staan in C.DOELSTAP.

   tm.doel.st = [{ s: "goed" | "goals" | "punten", n: hoeveel, m: munten, b: waar de telling begon, na: 1 als dat halverwege het seizoen was, ok: wanneer
   gehaald }], tm.doel.deel: voor welk deel van het seizoen de aantallen gelden, tm.doel.rest: wat het doel zelf nog oplevert. Wat gehaald is, blijft gehaald. De stappen en de rest zijn samen precies de beloning van het doel; wisselt de leerling nog van
   doel, dan gaat wat hij al kreeg van de nieuwe beloning af. */

/* de tellers van dit seizoen (tm.dit): goede antwoorden, goals en punten. Lopen ook zonder doel, zodat de stand klopt als er een doel komt */
export function dit(tm){ return ditVan(tm, tm.seizoen); }
/* de tellers van een seizoen. Haalt een club na een vakantie uitslagen van twee seizoenen tegelijk op, dan staan die van het andere seizoen zolang
   apart in tm.ditNa: { [seizoen]: tellers, met r: de laatste ronde }. Na de wissel (ditWissel) is dat gewoon tm.dit */
export function ditVan(tm, sz){
  if (tm.dit && tm.dit.seizoen === sz) return tm.dit;
  const na = tm.ditNa = tm.ditNa || {}, x = na[sz] || { seizoen: sz, goals: {}, groot: null };
  if (sz !== tm.seizoen) return na[sz] = x;
  if (tm.dit) na[tm.dit.seizoen] = tm.dit;
  delete na[sz]; return tm.dit = x;
}
/* de eindstanden zijn verwerkt en het seizoen staat goed: de tellers die klaarstonden, gelden nu */
export function ditWissel(tm){
  if (!tm.ditNa) return;
  if (tm.ditNa[tm.seizoen]){ const d = ditVan(tm, tm.seizoen); if (d.r) tm.szRonde = { seizoen: tm.seizoen, r: Math.max(d.r, tm.szRonde && tm.szRonde.seizoen === tm.seizoen ? tm.szRonde.r : 0) }; delete d.r; }
  delete tm.ditNa;
}
export function doelStand(tm){ const d = tm.dit && tm.dit.seizoen === tm.seizoen ? tm.dit : {}; return { goed: d.goed || 0, goals: d.dv || 0, punten: d.pt || 0 }; }

/* de stappen bij het doel zetten. oud: het vorige doel van dit seizoen, als de leerling wisselt. Had dat al stappen, dan loopt de telling gewoon door.
   laat: het seizoen liep al en er waren nog geen stappen, dan telt alles vanaf nu (na: 1, de pagina zegt dan "erbij") */
export function zetStappen(C, tm, nu, oud, laat){
  const d = tm.doel, x = d && C.doel(d.k); if (!x) return false;
  const stand = doelStand(tm), had = {}, was = {}; ((oud && oud.st) || []).forEach(s => { was[s.s] = s; if (s.ok) had[s.s] = s; });
  d.deel = oud && oud.st ? oud.deel || 1 : C.seizoenDeel(tm.seizoen, nu);
  let over = Math.max(0, x[3] - Object.values(had).reduce((a, s) => a + s.m, 0));
  d.st = C.doelStappen(d.k, d.deel).map(s => {
    if (had[s.s]) return had[s.s];
    const m = Math.min(s.m, over); over -= m;
    const w = was[s.s], na = w ? w.na : laat ? 1 : undefined;
    return Object.assign({ s: s.s, n: s.n, m, b: w ? w.b || 0 : laat ? stand[s.s] : 0 }, na ? { na: 1 } : {});
  });
  d.rest = over;
  return true;
}
/* welke stappen net gehaald zijn: betaalt ze uit en geeft ze terug. t: het moment, bij een wedstrijd de aftrap (de pagina verklapt dan niets) */
export function stappenKlaar(tm, t){
  const d = tm.doel; if (!d || !d.st || d.seizoen !== tm.seizoen) return [];
  const stand = doelStand(tm), uit = d.st.filter(s => !s.ok && stand[s.s] - (s.b || 0) >= s.n);
  uit.forEach(s => { s.ok = t; tm.munten += s.m; (tm.nieuws = tm.nieuws || []).unshift({ t, s: "doelstap", w: s.s, n: s.n, na: s.na, munten: s.m }); });
  return uit.map(s => ({ s: s.s, n: s.n, na: s.na, m: s.m }));
}
/* wat de stappen al opleverden */
export function stapMunten(d){ return ((d && d.st) || []).reduce((a, s) => a + (s.ok ? s.m : 0), 0); }
/* voor de pagina: het doel met bij elke stap hoe ver de club is (h) */
export function doelUit(tm){
  const d = tm.doel; if (!d || d.seizoen !== tm.seizoen) return null; if (!d.st) return d;
  const stand = doelStand(tm);
  return Object.assign({}, d, { st: d.st.map(s => Object.assign({}, s, { h: s.ok ? s.n : Math.max(0, Math.min(s.n, stand[s.s] - (s.b || 0))) })) });
}
