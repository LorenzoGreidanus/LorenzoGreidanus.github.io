/* Clubbaas (update 2.2): de eregalerij. 'Je elf aller tijden' per club, geteld uit alle bewaarde wedstrijden (wed:<dag>:<div>:<m>).
   Losse functies; de opslag (ctx.storage van de liga) en carVanWed (uit clubbaas.js) komen als argument binnen.

   Zo telt het:
   - erelijstStap leest hooguit STUK wedstrijden per keer, op volgorde van de sleutel. De tellingen en de plek waar hij is, gaan in
     een keer de opslag in: een onderbroken stap telt nooit half en nooit dubbel.
   - Een dag is pas klaar als hij voorbij is (cur.vast). Wat er in een ronde over de lijst van de lopende dag al geteld is, staat in
     cur.zien. Komt er op dezelfde dag nog een wedstrijd bij, ook met een eerdere sleutel, dan pakt een volgende ronde die mee.
   - Per club een record ev:<clubId>: { v, sp: { naam: rij } }. Zie RIJ hieronder.

   Bekende grens: in bewaarde wedstrijden staat alleen een naam. Wordt een naam later opnieuw uitgegeven, dan tellen twee spelers als
   een. Per club komt dat bijna nooit voor. Mee tellen de wedstrijden die carVanWed goedkeurt (geen oefenwedstrijden). */
export const EV_V = 1, STUK = 20, MINW = 5, ELF = [["KEE", 1], ["VER", 4], ["MID", 3], ["AAN", 3]], LINIES = ["KEE", "VER", "MID", "AAN"];
/* RIJ: 0 wedstrijden, 1 goals, 2 assists, 3 som van de cijfers maal tien, 4 aantal cijfers, 5 eerste en 6 laatste wedstrijd
   (dagen sinds 1970), 7 hoogste kwaliteit, 8 tot en met 11 hoe vaak als keeper, verdediger, middenvelder en aanvaller */
const DAG = 864e5, CUR = "evcur", BEZIG = new WeakSet();
const heel = v => Math.max(0, Math.floor(+v || 0));
export const evSleutel = id => "ev:" + id;
const dagVanSleutel = k => k.slice(4, 14);

/* wie er in een wedstrijd stond, met linie en kwaliteit: de basis, en de invallers van de bank */
export function wieStond(sim, k){
  const uit = {}, elf = ((sim.elf || [])[k]) || [], bank = ((sim.bank || [])[k]) || [];
  bank.forEach(s => { uit[s.naam] = [s.pos, heel(s.kw)]; });
  (sim.momenten || []).forEach(m => { if (m.s === "wissel" && m.k === k && m.in){ const p = elf[m.sp], b = uit[m.in]; uit[m.in] = [(p && p.pos) || (b && b[0]) || "MID", b ? b[1] : 0]; } });
  elf.forEach(s => { uit[s.naam] = [s.pos, heel(s.kw)]; });
  return uit;
}
/* een kant van een wedstrijd (uit carVanWed) bij het record van de club optellen */
export function erelijstTel(rec, kant, wie){
  const r = rec && rec.v === EV_V && rec.sp ? rec : { v: EV_V, sp: {} }, d = Math.floor((kant.t || 0) / DAG);
  Object.keys(kant.rij).forEach(naam => {
    const x = kant.rij[naam], w = wie[naam] || ["MID", 0], s = Object.prototype.hasOwnProperty.call(r.sp, naam) ? r.sp[naam] : (r.sp[naam] = [0, 0, 0, 0, 0, d, d, 0, 0, 0, 0, 0]);
    s[0]++; s[1] += heel(x[1]); s[2] += heel(x[2]);
    if (x[0] > 0){ s[3] += Math.round(x[0] * 10); s[4]++; }
    s[5] = Math.min(s[5], d); s[6] = Math.max(s[6], d); s[7] = Math.max(s[7], w[1]);
    s[8 + Math.max(0, LINIES.indexOf(w[0]))]++;
  });
  return r;
}
/* een stap. nu: het tijdstip, dag: de datum van nu in Nederlandse tijd (C.dagVan(nu)). opties.nieuw: er zijn net wedstrijden bij
   gekomen, begin een nieuwe ronde over de lopende dag. Geeft { klaar, n } terug; klaar: er valt nu niets meer te doen. */
export async function erelijstStap(storage, vanWed, nu, dag, opties){
  if (BEZIG.has(storage)) return { klaar: false, bezig: true, n: 0 };
  BEZIG.add(storage);
  try {
    const o = opties || {}, stuk = Math.max(1, Math.min(60, o.stuk || STUK));
    let cur = await storage.get(CUR);
    if (!cur || cur.v !== EV_V){
      /* een andere versie van de telling: alle clubs opnieuw */
      if (cur){ for (;;){ const oud = await storage.list({ prefix: "ev:", limit: 100 }); if (!oud.size) break; await storage.delete([...oud.keys()]); } }
      cur = { v: EV_V, na: "", vast: "", zien: [], start: dag, n: 0, klaar: 0 };
    }
    /* na een volle ronde: alleen verder als er iets nieuws is, of als de dag voorbij is */
    if (cur.klaar){
      if (!o.nieuw && !cur.weer && cur.vast >= dag) return { klaar: true, n: 0 };
      cur.klaar = 0; cur.na = ""; cur.start = dag; delete cur.weer;
    } else if (o.nieuw) cur.weer = 1;
    const opt = { prefix: "wed:", limit: stuk }; opt.startAfter = cur.na || "wed:" + cur.vast;
    const rij = await storage.list(opt), zien = new Set(cur.zien), per = []; let n = 0;
    rij.forEach((wd, k) => {
      cur.na = k;
      if (zien.has(k)) return;
      if (dagVanSleutel(k) >= cur.start) cur.zien.push(k);
      let x = null; try { x = vanWed(wd); } catch (e){ console.warn("clubbaas: wedstrijd " + k + " niet te lezen voor de eregalerij", e && e.message); }
      if (!x) return;
      n++; x.forEach((kant, z) => { if (kant) per.push([kant, wieStond(wd.sim, z)]); });
    });
    const sl = Array.from(new Set(per.map(q => evSleutel(q[0].id)))), oud = sl.length ? await storage.get(sl) : new Map(), zet = {};
    sl.forEach(k => { zet[k] = oud.get(k) || null; });
    per.forEach(([kant, wie]) => { const k = evSleutel(kant.id); zet[k] = erelijstTel(zet[k], kant, wie); });
    cur.n += n;
    if (rij.size < stuk){
      /* de lijst is uit: alles voor de dag waarop deze ronde begon, is nu voorgoed geteld */
      cur.vast = cur.start; cur.zien = cur.zien.filter(k => dagVanSleutel(k) >= cur.vast); cur.klaar = nu; cur.na = "";
    }
    zet[CUR] = cur;
    /* put neemt hooguit 128 sleutels tegelijk; stuk is hooguit 60 wedstrijden, dus hooguit 120 clubs en de plek */
    await storage.put(zet);
    return { klaar: !!cur.klaar && !cur.weer, n };
  } finally { BEZIG.delete(storage); }
}
/* voor beheer en tests: hoe ver is de telling */
export async function erelijstStand(storage){ const c = await storage.get(CUR); return c ? { klaar: !!c.klaar, n: c.n, na: c.na, vast: c.vast, open: c.zien.length } : null; }
export async function erelijstWeg(storage, id){ await storage.delete(evSleutel(id)); }

/* de score voor een plek in de elf: het gemiddelde cijfer keer tien, en een punt per wedstrijd (hoogstens twintig).
   Goals en assists zitten al in het cijfer en tellen dus niet nog een keer mee. */
export function erelijstScore(s){ return (s[4] ? s[3] / s[4] : 60) + Math.min(20, s[0]); }
/* wat de pagina krijgt. rec: het record van de club, hier: de namen in de selectie van nu, verhuurd: de namen die bij een andere
   club zijn, maar van deze club blijven. Een speler die er niet meer is, krijgt tot: zijn laatste wedstrijd. */
export function erelijstUit(rec, hier, verhuurd, klaar, min){
  const MIN = min || MINW, sp = (rec && rec.v === EV_V && rec.sp) || {}, nu = new Set(hier || []), huur = new Set(verhuurd || []);
  const alle = Object.keys(sp).map(naam => {
    const s = sp[naam]; let p = 0; for (let i = 1; i < 4; i++) if (s[8 + i] > s[8 + p]) p = i;
    const u = { naam, pos: LINIES[p], w: s[0], g: s[1], a: s[2], c: s[4] ? Math.round(s[3] / s[4]) / 10 : 0, van: s[5] * DAG, kw: s[7], sc: Math.round(erelijstScore(s) * 10) / 10 };
    if (huur.has(naam)) u.uit = 1; else if (!nu.has(naam)) u.tot = s[6] * DAG;
    return u;
  });
  const opNaam = (x, y) => x.naam < y.naam ? -1 : 1, kan = alle.filter(x => x.w >= MIN).sort((x, y) => y.sc - x.sc || y.w - x.w || y.g - x.g || opNaam(x, y)), elf = [];
  /* te weinig spelers in een linie: de plek blijft vrij (null), nooit iemand op een plek waar hij niet hoort */
  ELF.forEach(([pos, n]) => { const l = kan.filter(x => x.pos === pos).slice(0, n); for (let i = 0; i < n; i++) elf.push(l[i] || null); });
  const top = v => { const x = alle.slice().sort((p, q) => q[v] - p[v] || p.w - q.w || opNaam(p, q))[0]; return x && x[v] > 0 ? { naam: x.naam, n: x[v], pos: x.pos, tot: x.tot } : null; };
  return { klaar: !!klaar, min: MIN, formatie: "4-3-3", elf, spelers: alle.length, records: { w: top("w"), g: top("g"), a: top("a") } };
}
export async function erelijstLees(storage, id, hier, verhuurd){
  const m = await storage.get([evSleutel(id), CUR]), cur = m.get(CUR);
  /* tijdens de allereerste telling is er nog niets vast: de pagina zegt dan dat het nog loopt */
  return erelijstUit(m.get(evSleutel(id)), hier, verhuurd, !!(cur && cur.v === EV_V && cur.vast));
}
