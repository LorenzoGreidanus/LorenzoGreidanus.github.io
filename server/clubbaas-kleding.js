/* CLUBBAAS, (2.1) DE KEURING VAN HET ATELIER: wat er van /kleding en /ontwerpen bewaard wordt, wat het kost, en wat andere clubs zien.
   Zonder opslag en zonder netwerk, dus los te testen: node server/test-clubbaas-atelier.mjs
     const K = maakKleding(CLUBBAAS, vies);
     K.keurKleding(tm, o)      { fout, status } of { zet, weg, kosten, wat }
     K.keurOntwerpen(lijst, o, nieuweId, nu, weg)   { fout, status } of { lijst, veranderd }; weg: teksten die de docent weghaalde (tm.embWeg)
     K.zonderNieuw(tm, o)      de opdracht zoals een oude pagina hem stuurt: voor als de update (nog) dicht is
     K.uiterlijkExtra(tm)      { emb, px } voor uiterlijk(tm)
     K.eigenTeksten(embleem), K.zonderEigenTekst(embleem, welke)   voor beheer: wat staat erin, en haal het weg
   De pagina stuurt nooit een prijs die telt. De server rekent zelf uit wat nieuw is. */
export const ONTWERPMAX = 6, EMBLEEMMAX = 4096, TENUEMAX = 6000;
const lengte = x => { try { return JSON.stringify(x === undefined ? null : x).length; } catch (e){ return Infinity; } };
const kopie = x => JSON.parse(JSON.stringify(x));
const mis = (fout, status) => ({ fout, status: status || 400 });

export function maakKleding(C, vies){
  const E = C.EMBLEEM, SETS = ["thuis", "uit", "keeper"];
  /* clubnaam, sponsor, stadion en eigen tekst: ook een scheldwoord dat aan een clubwoord vastzit gaat eruit */
  const lelijk = t => C.clubVies(t, vies);
  const jaarVan = tm => new Date(tm.gemaakt || Date.now()).getFullYear();

  /* drie tenues uit een opdracht: elk veld door C.tenue, een ontbrekend tenue blijft wat het was */
  function tenuesUit(o, oud){
    const tn = o && typeof o === "object" ? o : {}, uit = {};
    for (const k of SETS) uit[k] = tn[k] && typeof tn[k] === "object" ? C.tenue(tn[k], oud[k]) : C.tenue(oud[k]);
    return uit;
  }
  /* dezelfde tekst met andere hoofdletters, accenten of leestekens is nog steeds dezelfde tekst */
  const kaal = t => String(t).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "") || String(t);
  /* een embleem uit een opdracht: { emb } (null is: het oude logo) of { fout } */
  function embleemUit(x, weg){
    if (x === null) return { emb: null };
    if (lengte(x) > EMBLEEMMAX) return mis("dit embleem is te groot");
    const emb = E.keur(x); if (!emb) return mis("dit embleem klopt niet");
    for (const l of ["lint", "tekst"]) if (emb.e[l] && emb.e[l].eigen){
      if (lelijk(emb.e[l].eigen)) return mis("kies een andere tekst in je embleem");
      if ((weg || []).some(t => kaal(t) === kaal(emb.e[l].eigen))) return mis("je docent heeft deze tekst weggehaald. Kies een andere tekst in je embleem");
    }
    return { emb };
  }

  /* de stadionnaam: een nieuwe naam krijgt dezelfde tekens als de sponsor. De naam die er al staat blijft precies zo, ook met een ander teken erin */
  function stadionUit(s, oud){ s = String(s || ""); const v = s.replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 28); return v === oud ? oud : E.schoon(s, 28).trim(); }
  /* een opdracht die zo raar is dat er een fout uit komt, krijgt een net antwoord. Er is dan nog niets veranderd */
  const veilig = f => (...a) => { try { return f(...a); } catch (e){ return mis("dit klopt niet"); } };

  function keurKleding(tm, o){
    o = o || {}; const oud = C.tenues(tm);
    if (lengte(o.tenues) > TENUEMAX) return mis("dit tenue is te groot");
    const nieuw = tenuesUit(o.tenues, oud), th = nieuw.thuis;
    if (th.k1.toUpperCase() === th.k2.toUpperCase()) return mis("kies voor je thuisshirt twee verschillende kleuren");
    let vorm = o.vorm ? C.vormOk(o.vorm) : C.vormOk(tm.vorm), letters = o.letters === undefined ? C.lettersOk(tm.letters) : C.lettersOk(o.letters), logo = o.logo ? C.logoOk(o.logo) : tm.logo;
    if (letters && letters !== C.lettersOk(tm.letters) && vies(letters)) return mis("kies andere letters");
    const sponsor = o.sponsor === undefined ? tm.sponsor || "" : C.sponsorOk(o.sponsor);
    if (sponsor && sponsor !== tm.sponsor && (sponsor.length < 2 || lelijk(sponsor))) return mis("kies een andere sponsor");
    const rug = C.rugOk(o.rug === undefined ? tm.rug : o.rug);
    if (rug.naam && rug.naam !== C.rugOk(tm.rug).naam && lelijk(rug.naam)) return mis("kies een andere rugnaam");
    const stoelen = o.stoelen === undefined ? C.stoelenOk(tm.stoelen) : String(o.stoelen || "").replace(/^effen$/, "");
    if (stoelen && C.stoelenOk(stoelen) !== stoelen) return mis("kies andere stoelen");
    const stadionNaam = o.stadionNaam === undefined ? tm.stadionNaam || "" : stadionUit(o.stadionNaam, tm.stadionNaam || "");
    if (stadionNaam && stadionNaam !== tm.stadionNaam && (stadionNaam.length < 3 || lelijk(stadionNaam))) return mis("kies een andere naam voor je stadion");
    /* het embleem. Niet meegestuurd (een oude pagina): het blijft staan, tenzij die pagina een ander logo koos */
    let emb = tm.embleem || null;
    if (o.embleem !== undefined){ const r = embleemUit(o.embleem, tm.embWeg); if (r.fout) return r; emb = r.emb; }
    else if (emb && anderLogo(tm, logo, vorm, letters)) emb = null;
    /* met een embleem telt het oude logo niet mee in de prijs. Dan blijft het ook wat het was: anders kreeg je langs die weg een duur logo gratis */
    if (emb){ logo = tm.logo; vorm = tm.vorm; letters = tm.letters; }
    const ster = o.ster === undefined ? undefined : C.sterOk(o.ster);
    /* wat is nieuw, en wat kost het */
    const bezit = tm.bezit || [], k = C.kledingKosten({ tenues: nieuw, embleem: emb, sponsor, logo, vorm, letters }, bezit, C.clubDraagt(tm));
    /* de prijs op het scherm telt niet, maar de server rekent ook nooit stilletjes meer dan de leerling zag */
    if (typeof o.gezien === "number" && k.som > o.gezien) return Object.assign(mis("de prijs is veranderd: het kost nu " + k.som + " munten. Kijk het even na", 409), { kosten: k.som });
    if ((tm.munten || 0) < k.som) return mis("niet genoeg munten", 409);
    const zet = { tenues: nieuw, k1: th.k1, k2: th.k2, patroon: th.patroon, logo, vorm, letters, stadionNaam, sponsor, rug, munten: tm.munten - k.som, bezit: bezit.concat(k.wat) }, weg = [];
    if (emb) zet.embleem = emb; else weg.push("embleem");
    if (stoelen) zet.stoelen = stoelen; else weg.push("stoelen");
    if (ster) zet.ster = ster;
    return { zet, weg, kosten: k.som, wat: k.wat };
  }
  /* ---------- de docent ---------- */
  /* de eigen teksten van een embleem, om te laten zien in beheer. x: tm.embleem of het emb uit de liga */
  function eigenTeksten(x){ const e = (x && x.e) || {}; return ["lint", "tekst"].map(l => (e[l] && e[l].eigen) || "").filter((t, i, a) => t && a.indexOf(t) === i); }
  /* haal eigen teksten weg; op die plek komt weer de clubnaam of de afkorting. welke: alleen deze teksten (leeg: allemaal) */
  function zonderEigenTekst(x, welke){
    let raak = false; if (!x || !x.e) return raak;
    for (const l of ["lint", "tekst"]){ const w = x.e[l]; if (!w || !w.eigen || (welke && welke.indexOf(w.eigen) < 0)) continue; delete w.eigen; if (w.bron === "eigen") delete w.bron; if (!Object.keys(w).length) delete x.e[l]; raak = true; }
    return raak;
  }
  /* pas de keuring toe op de club */
  function pasToe(tm, r){ Object.assign(tm, r.zet); r.weg.forEach(k => { delete tm[k]; }); return tm; }
  function anderLogo(tm, logo, vorm, letters){ return logo !== tm.logo || C.vormOk(vorm) !== C.vormOk(tm.vorm) || C.lettersOk(letters) !== C.lettersOk(tm.letters); }

  /* De update is (nog) dicht: van de nieuwe velden blijft staan wat de club al had, en er komt niets bij. Dat is er alleen als de update in
     beheer eerder open is geweest en daarna weer dicht ging */
  function zonderNieuw(tm, o){
    const oud = C.tenues(tm), tn = (o && o.tenues) || {}, u = Object.assign({}, o, { tenues: {} });
    for (const k of SETS){
      const x = C.tenueKaal(tn[k], oud[k]), w = tn[k] || {};
      ["patroon", "hals", "nrStijl"].forEach(v => { if (w[v] === oud[k][v] || w[v] === undefined) x[v] = oud[k][v]; });
      u.tenues[k] = Object.assign(x, C.tenueExtra(oud[k]));
    }
    ["embleem", "ster", "gezien", "atelier"].forEach(k => { delete u[k]; });
    if (u.stoelen === "club" && tm.stoelen !== "club") delete u.stoelen;
    return u;
  }

  /* Mijn ontwerpen: hoogstens zes, gratis, in een eigen vak van de opslag (dus niet in elk antwoord van de server).
     o: {} lijst, { actie: "bij", ontwerp, plek } erbij, { actie: "weg", id } weg. Bij aantrekken en opslaan geldt gewoon de prijs */
  function keurOntwerpen(lijst, o, nieuweId, nu, weg){
    lijst = Array.isArray(lijst) ? lijst : []; o = o || {};
    if (!o.actie) return { lijst, veranderd: false };
    if (o.actie === "weg"){ const over = lijst.filter(x => x.id !== o.id); return { lijst: over, veranderd: over.length !== lijst.length }; }
    if (o.actie !== "bij") return mis("onbekende opdracht");
    if (lijst.length >= ONTWERPMAX) return mis("je hebt al zes ontwerpen. Haal er eerst een weg", 409);
    const x = o.ontwerp; if (!x || typeof x !== "object" || lengte(x) > TENUEMAX + EMBLEEMMAX || !x.tenues || SETS.some(k => !x.tenues[k] || typeof x.tenues[k] !== "object")) return mis("dit ontwerp klopt niet");
    const r = embleemUit(x.embleem === undefined ? null : x.embleem, weg); if (r.fout) return r;
    const leeg = C.tenues({ k1: "#204ECF", k2: "#FBF6F1", patroon: "effen" }), d = { id: String(nieuweId), t: nu, tenues: tenuesUit(x.tenues, leeg), embleem: r.emb };
    const plek = Number.isInteger(o.plek) ? Math.max(0, Math.min(lijst.length, o.plek)) : lijst.length, uit = lijst.slice(); uit.splice(plek, 0, d);
    return { lijst: uit, veranderd: true };
  }

  /* wat er bij uiterlijk(tm) komt: het embleem met de teksten die de server invult, en de extra velden die een gezichtje nodig heeft.
     Een club zonder embleem en zonder nieuwe patronen geeft twee keer undefined: het bericht verandert dan niet */
  function uiterlijkExtra(tm){
    const w = { naam: tm.naam, afk: C.afkVan(tm.naam, tm.letters, vies), jaar: jaarVan(tm) }, emb = tm.embleem ? E.uit(tm.embleem, w) : undefined;
    /* met een eigen tekst krijgt het embleem een merk van de club. Haalt de docent de tekst later weg, dan vindt de server hem ook in kopieen
       (krant, oude wedstrijden). De naam en de afkorting gaan mee, want die komen dan op die plek */
    if (emb && eigenTeksten(emb).length){ emb.i = merk(tm); emb.n = String(w.naam || ""); emb.a = String(w.afk || ""); }
    return { emb, px: C.pxVan(C.tenues(tm)) };
  }
  function merk(tm){ return Number(C.hash("emb:" + (tm.id || "") + ":" + (tm.gemaakt || ""))).toString(36); }
  /* haal weggehaalde teksten uit elk embleem in een antwoord. lijst: [{ i: merk, t: tekst }] */
  function zonderWeg(o, lijst){
    if (!o || typeof o !== "object") return;
    if (typeof o.i === "string" && o.e && typeof o.e === "object"){ const t = lijst.filter(x => x.i === o.i).map(x => x.t); if (t.length) zonderEigenTekst(o, t); }
    for (const k of Object.keys(o)) zonderWeg(o[k], lijst);
  }
  return { keurKleding: veilig(keurKleding), pasToe, anderLogo, zonderNieuw, keurOntwerpen: veilig(keurOntwerpen), uiterlijkExtra, eigenTeksten, zonderEigenTekst, merk, zonderWeg, embleemUit, lelijk, kopie };
}
