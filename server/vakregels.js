/* De vakregels voor vragen in Teambaas en Clubbaas.

   - Met het vak waarmee je gisteren de meeste munten verdiende, verdien je vandaag geen munten (een
     goed antwoord maakt je upgrade of training wel sneller). Zo wissel je van vak, in plaats van een
     hele week alleen aardrijkskunde. Alleen dat ene vak: wie gisteren veel vakken deed, kan vandaag
     met alle andere vakken gewoon verdienen.
   - Weekbonus: beantwoord in een week (maandag tot en met zondag) in R.weekVakken verschillende vakken
     een vraag goed, en je krijgt een keer R.weekBonus munten (bovenop het dagmaximum).

   Bewaard in het team of de club:
     vakDagen  { vak: [dagen] }   de laatste dagen waarop je met dat vak munten verdiende
     vakMunten { dag: { vak: munten } }  hoeveel munten per vak per dag (de laatste drie dagen)
     week      { w, vakken, bonus }  de maandag van deze week, de vakken met een goed antwoord, de bonus */

export function gisteren(dag){ const d = new Date(dag + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
export function weekVan(dag){ const d = new Date(dag + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }

/* het vak waarmee je op een dag de meeste munten verdiende (of niets) */
export function hoofdVak(tm, dag){
  const per = (tm.vakMunten || {})[dag];
  if (!per) return "";
  let best = "", n = 0;
  Object.keys(per).forEach(v => { if (per[v] > n){ n = per[v]; best = v; } });
  return best;
}
/* mag dit vak vandaag munten opleveren? Niet als het gisteren je hoofdvak was */
export function magMunten(tm, vak, vandaag){ return !vak || hoofdVak(tm, gisteren(vandaag)) !== vak; }

/* een goed antwoord noteren; geeft de weekbonus terug als die nu gehaald is (en telt hem bij de munten) */
export function noteerVak(tm, vak, vandaag, munten, R){
  if (!vak) return 0;
  tm.vakDagen = tm.vakDagen || {};
  if (munten > 0){
    const l = (tm.vakDagen[vak] || []).filter(d => d !== vandaag); l.push(vandaag); tm.vakDagen[vak] = l.slice(-3);
    const vm = tm.vakMunten = tm.vakMunten || {};
    vm[vandaag] = vm[vandaag] || {}; vm[vandaag][vak] = (vm[vandaag][vak] || 0) + munten;
    Object.keys(vm).sort().slice(0, -3).forEach(d => { delete vm[d]; });
  }
  const w = weekVan(vandaag);
  if (!tm.week || tm.week.w !== w) tm.week = { w, vakken: [], bonus: 0 };
  if (tm.week.vakken.indexOf(vak) < 0) tm.week.vakken.push(vak);
  if (!tm.week.bonus && tm.week.vakken.length >= R.weekVakken){ tm.week.bonus = R.weekBonus; tm.munten += R.weekBonus; return R.weekBonus; }
  return 0;
}

/* voor de pagina: welke vakken vandaag geen munten geven, en hoe de weekbonus ervoor staat */
export function vakInfo(tm, vandaag, R){
  const g = gisteren(vandaag), w = weekVan(vandaag), vd = tm.vakDagen || {};
  const wk = tm.week && tm.week.w === w ? tm.week : { vakken: [], bonus: 0 };
  const hv = hoofdVak(tm, g);
  return { geblokt: hv ? [hv] : [], week: wk.vakken.slice(), bonus: wk.bonus || 0, nodig: R.weekVakken, weekBonus: R.weekBonus };
}
