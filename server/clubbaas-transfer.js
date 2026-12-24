/* Clubbaas (update 2.2, nieuwe transfermarkt): het transferplan van een club. Is de markt dicht, dan kiest een leerling een plek in zijn elftal en
   hoe sterk de nieuwe speler moet zijn; de pagina rekent uit hoeveel munten dat ongeveer kost. Het plan staat bij de club, dus het is op elk
   apparaat gelijk. Alleen getallen en een linie, geen eigen tekst: tm.plan = { pos, plek, kw, t }

   POST /api/clubbaas/transferplan   { plek: 0 tot en met 10, kw } of { weg: 1 }   geeft { club } of { fout } */
export const PLAN_VAN = 40, PLAN_TOT = 90;
const heel = x => typeof x === "number" && Number.isInteger(x);

/* het plan uit een opdracht, of null als er iets niet klopt. De linie volgt uit de formatie: die telt, de plek is alleen waar het scherm hem toont */
export function planVan(C, o, formatie, nu){
  const p = o && heel(o.plek) ? C.plekken(formatie)[o.plek] : null;
  return p && heel(o.kw) && o.kw >= PLAN_VAN && o.kw <= PLAN_TOT ? { pos: p.pos, plek: o.plek, kw: o.kw, t: nu } : null;
}
/* voor de pagina: alleen wat hij nodig heeft */
export const planUit = tm => tm.plan ? { pos: tm.plan.pos, plek: tm.plan.plek, kw: tm.plan.kw } : null;
/* een speler gekocht of gewonnen die zo sterk is als het plan, in die linie: het plan is gelukt en gaat weg */
export function planAf(tm, sp){ if (tm.plan && sp && sp.pos === tm.plan.pos && sp.kw >= tm.plan.kw) delete tm.plan; }
