/* ============================================================================
   TEAMBAAS: de racemanager voor wie is ingelogd.

   Elke leerling met een account heeft een raceteam met twee coureurs. Met
   munten (vooral uit goed beantwoorde vragen) koop je upgrades voor de auto,
   de coureurs en het hoofdkwartier; een upgrade duurt even, en elk goed
   antwoord maakt hem tien minuten korter. Elke zondag om 20.00 rijdt de server
   in elke divisie een race op de baan van die week. De leerling kijkt hem
   daarna terug als stippen op de baan.

   Een Durable Object-klasse, twee soorten objecten (idFromName):
     "t:<account>"  een team: munten, onderdelen, coureurs, werkplaats, vragen
     "liga"         de divisies, de stand, de wekelijkse race (alarm) en de uitslagen
   Het team stuurt de liga na elke wijziging een momentopname van wat in de
   race telt; de liga rijdt met die momentopnamen. Na een race haalt het team
   bij het volgende bezoek zijn munten op.

   Routes (index.js geeft alles onder /api/teambaas hierheen, met het account):
     GET  /api/teambaas                  het team, de divisie, de volgende race
     POST /api/teambaas/start            { naam, k1, k2 } een nieuw team
     POST /api/teambaas/upgrade          { wat } motor, aero, accu, betrouw, hq, c1.snel, ...
     GET  /api/teambaas/vraag?vak=&niv=  een vraag (de server kent het antwoord)
     POST /api/teambaas/antwoord         { token, keuze, job }
     POST /api/teambaas/strategie        { nr, strat }
     POST /api/teambaas/helm             { nr, helm }
     GET  /api/teambaas/race?week=&div=  een race om terug te kijken
     POST /api/teambaas/test/race        alleen lokaal: rijd de race van deze week nu
   ============================================================================ */
import { DurableObject } from "cloudflare:workers";
import { vies } from "./naamfilter.js";
import { laadVragen, VRAAGVAKKEN } from "./stadvragen.js";
import { veiligSvg } from "./kamer.js";
import { magMunten, noteerVak, vakInfo } from "./vakregels.js";
import TEAMBAAS from "../leermiddelen/teambaas-data.js";

const T = TEAMBAAS, R = T.REGELS;
/* een team zonder gebruik is na twee jaar weg (net als een account); met het account gaat hij meteen mee */
const TERMIJN = 730 * 24 * 3600 * 1000;
/* zoveel weken blijven de herhalingen van de races staan */
const RACES_BEWAREN = 6;
function json(o, status){ return new Response(JSON.stringify(o), { status: status || 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }); }
function willekeur(n){ const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join(""); }
/* een toevalsgenerator met een zaadje: dezelfde race geeft altijd dezelfde uitkomst */
function rng(zaad){ let a = zaad >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(s){ let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/* ============================================================================
   DE RACE
   Tijd in seconden van een echte race, afstand in ronden. De snelheid hangt af van
   de plek op de baan (T.profiel: bochten en rechte stukken), de auto, de coureur en
   de banden. Elke halve seconde rijdt elke auto verder; om de twee seconden komt er
   een beeld bij voor de herhaling. Wat er gebeurt (crash, pech, gele vlag, safety
   car, pitstop) staat in de gebeurtenissen.
   Zoals in 2026: elke auto heeft een batterij die in de bochten laadt en op de rechte
   stukken extra vermogen geeft. Op de lange rechte stukken klapt de achtervleugel open
   (active aero). Zit je bij het begin van zo'n stuk binnen een seconde van je voorganger,
   dan krijg je overtake mode: extra stroom en een veel grotere kans om in te halen.
   ============================================================================ */
export function simuleer(deelnemers, zaad, baan){
  const r = rng(zaad), RONDEN = T.RONDEN, dt = 0.5, BEELD = 2;
  const b = baan || T.BANEN[0], prof = T.profiel(b), L = b.lengte, NP = T.NP, RT = prof.rondetijd;
  const autos = [];
  deelnemers.forEach(e => (e.c || []).slice(0, 2).forEach((c, i) => {
    const kans = Math.max(0, Math.min(0.5, +e.uitval || 0));
    const valt = r() < kans;
    autos.push({ team: e.id, nr: i + 1, motor: e.motor | 0, aero: e.aero | 0, snel: c.snel | 0,
      inh: c.inhalen | 0, con: c.constant | 0, accu: e.accu | 0 || 1, strat: T.strategie(c.strat),
      dnfRonde: valt ? 2 + Math.floor(r() * 12) : 0, dnfSoort: r() < 0.5 ? "crash" : "pech" });
  }));
  /* hoe snel een auto op een plek van de baan is: de motor telt op de rechte stukken,
     de aerodynamica in de bochten, de coureur overal een beetje */
  function factor(a, idx){ const st = prof.st[idx]; return 1 + 0.012 * (a.motor - 5) * st + 0.012 * (a.aero - 5) * (1 - st) + 0.006 * (a.snel - 5); }
  /* de startopstelling: een ronde op tempo met een beetje toeval, de snelste vooraan */
  autos.forEach(a => { let t0 = 0; for (let k = 0; k < NP; k++) t0 += prof.ds / (prof.v[k] * factor(a, k)); a.kwal = t0 + (r() - 0.5) * 0.6; });
  const grid = autos.map((a, i) => i).sort((x, y) => autos[x].kwal - autos[y].kwal);
  grid.forEach((ai, pos) => { const a = autos[ai]; a.p = -0.0025 * pos; a.band = a.strat.start; a.stint = 0; a.k = 0; a.pit = 0; a.scGepit = false; a.ruisRonde = -1; a.ruis = 1; a.uit = ""; a.klaar = 0; a.bat = 0.8; a.zone = false; a.ot = null; });
  const beelden = [], accu = [], ots = [], gebeurt = [], geel = [], ZONE = 0.85, AKKU = 3, GEEF = 0.014;
  let tLaad = 0, tGeef = 0;
  for (let k = 0; k < NP; k++){ const s = prof.ds / prof.v[k]; if (prof.st[k] < 0.5) tLaad += s; else if (prof.st[k] > 0.7) tGeef += s; }
  const LAAD = GEEF * tGeef / Math.max(1, tLaad) * 0.85;
  let t = 0, sc = 0, scStart = 0, volgend = 0;
  function noteer(s, ai, extra){ const o = { t: Math.round(t), s, a: ai }; if (extra) Object.assign(o, extra); gebeurt.push(o); return o; }
  function otKlaar(a){ if (a.ot){ a.ot[2] = Math.round(t); a.ot = null; } }
  const idxVan = p => Math.floor((((p % 1) + 1) % 1) * NP) % NP;
  while (t < 6000){
    const rijden = autos.map((a, i) => i).filter(i => !autos[i].uit && !autos[i].klaar).sort((x, y) => autos[y].p - autos[x].p);
    if (!rijden.length) break;
    if (scStart && t >= scStart){ scStart = 0; noteer("sc", -1); }
    if (sc && t >= sc){ sc = 0; noteer("scuit", -1); }
    const scNu = sc && !scStart;
    let voorIdx = -1;
    rijden.forEach(ai => {
      const a = autos[ai];
      if (a.pit > 0){ otKlaar(a); a.pit -= dt; if (a.pit <= 0){ a.band = a.nieuw; a.stint = a.p; noteer("pituit", ai, { b: a.band }); } return; }
      if (a.dnfRonde && a.p >= a.dnfRonde - 0.5){
        a.uit = a.dnfSoort; otKlaar(a); const sec = T.sector(a.p);
        noteer(a.uit, ai, { sec });
        /* gele vlag in die sector; bij een crash daarna de safety car */
        const tot = t + (a.uit === "crash" ? 15 : 25);
        geel.push({ sec, tot }); noteer("geel", -1, { sec, tot: Math.round(tot) });
        if (a.uit === "crash" && !sc){ scStart = t + 15; sc = scStart + 3 * RT * 1.4; }
        return;
      }
      const stop = a.strat.stops[a.k];
      if (stop && a.p >= stop.ronde){ a.k++; a.pit = scNu ? T.PIT_SC : T.PIT; a.nieuw = stop.band; noteer("pit", ai, { b: stop.band, sc: scNu ? 1 : 0 }); return; }
      if (scNu && a.strat.sc && !a.scGepit && a.k < a.strat.stops.length){ const s2 = a.strat.stops[a.k]; a.k++; a.scGepit = true; a.pit = T.PIT_SC; a.nieuw = s2.band; noteer("pit", ai, { b: s2.band, sc: 1 }); return; }
      const ronde = Math.floor(a.p);
      if (ronde !== a.ruisRonde){ a.ruisRonde = ronde; a.ruis = 1 + (r() - 0.5) * 0.008 * (11 - Math.max(1, Math.min(10, a.con))) / 5; }
      const idx = idxVan(a.p), band = 1 - T.bandTijd(a.band, Math.max(0, a.p - a.stint)) / RT;
      const sec = T.sector(a.p), geelHier = geel.some(g => g.sec === sec && t < g.tot);
      const voor = voorIdx >= 0 ? autos[voorIdx] : null, st = prof.st[idx], zone = st > ZONE && !geelHier && !scNu;
      /* overtake mode: bij het begin van een zone binnen een seconde van de auto voor je */
      if (zone && !a.zone && voor && !voor.klaar && (voor.p - a.p) * RT < 1 && a.bat > 0.2){ a.ot = [Math.round(t), ai, Math.round(t)]; ots.push(a.ot); }
      if (!zone) otKlaar(a);
      a.zone = zone;
      /* de batterij: laden in de bochten en onder de safety car, geven op de rechte stukken */
      let extra = 1;
      if (st < 0.5 || scNu) a.bat = Math.min(1, a.bat + dt * (scNu ? 0.02 : LAAD * (1 + 0.08 * (a.accu - 5))));
      else if (st > 0.7){
        const nodig = dt * (GEEF + (a.ot ? 0.016 : 0));
        if (a.bat >= nodig){ a.bat -= nodig; extra += 0.025 + (a.ot ? 0.03 : 0); } else otKlaar(a);
      }
      if (zone) extra += 0.02;   /* active aero: minder luchtweerstand */
      let v = prof.v[idx] * factor(a, idx) * band * a.ruis * extra * (geelHier ? 0.85 : 1) / L;
      if (scNu){
        const vSc = Math.min(prof.v[idx] * 0.6, 42) / L;
        if (!voor) v = vSc;
        else { const gat = voor.p - a.p; v = gat > 0.012 ? Math.min(v, vSc * 1.4) : Math.min(vSc, Math.max(0, (gat - 0.006) / dt)); }
      } else if (voor){
        const gat = voor.p - a.p, vVoor = voor.vNu || v;
        if (gat < 0.005 && v > vVoor){
          /* inhalen kan alleen op een recht stuk zonder gele vlag, en makkelijker op een baan met lange rechte stukken */
          const kans = prof.st[idx] > ZONE && !geelHier ? Math.max(0.01, Math.min(0.45, (0.03 + 0.02 * (a.inh - voor.inh)) * prof.inhaalKans * (a.ot ? 2.5 : 1))) : 0;
          if (r() >= kans) v = Math.min(v, Math.max(0, vVoor - (gat < 0.002 ? 0.00002 : 0)));
        }
      }
      a.vNu = v;
      const vorig = a.p;
      a.p += v * dt;
      /* het moment op de streep zelf, niet de halve seconde waarin het viel: anders beslist bij gelijke stand de volgorde van de lijst */
      if (a.p >= RONDEN){ a.klaar = t + dt * (RONDEN - vorig) / (a.p - vorig); a.p = RONDEN; otKlaar(a); noteer("finish", ai); }
      voorIdx = ai;
    });
    t += dt;
    if (t >= volgend){ if (beelden.length % AKKU === 0) accu.push(autos.map(a => Math.round(a.bat * 100))); beelden.push(autos.map(a => Math.round(a.p * 1000))); volgend += BEELD; }
  }
  beelden.push(autos.map(a => Math.round(a.p * 1000)));
  const klaar = autos.map((a, i) => i).filter(i => autos[i].klaar).sort((x, y) => autos[x].klaar - autos[y].klaar);
  const uit = autos.map((a, i) => i).filter(i => !autos[i].klaar).sort((x, y) => autos[y].p - autos[x].p);
  const volgorde = klaar.concat(uit);
  return {
    autos: autos.map(a => ({ team: a.team, nr: a.nr, start: a.strat.start })),
    grid, beelden, stap: BEELD, accu, accuStap: BEELD * AKKU, ot: ots, gebeurt, ronde: Math.round(RT * 10) / 10,
    uitslag: volgorde.map((ai, i) => ({ a: ai, team: autos[ai].team, nr: autos[ai].nr, plek: autos[ai].klaar ? i + 1 : 0, tijd: autos[ai].klaar ? Math.round(autos[ai].klaar * 10) / 10 : 0, uit: autos[ai].uit || "" }))
  };
}

/* ============================================================================
   HET TEAM
   ============================================================================ */
/* de lopende upgrades die op moment t klaar zijn, alvast in een momentopname verwerken: wie na zijn aankoop niet meer
   langskomt, rijdt zo toch met de nieuwe onderdelen (de liga krijgt anders pas bij het volgende bezoek een nieuwe opname) */
function bijgewerkt(s, t){
  const klaar = (s.jobs || []).filter(j => j.eind <= t);
  if (!klaar.length) return s;
  const n = Object.assign({}, s, { c: s.c.map(c => Object.assign({}, c)) });
  klaar.forEach(j => zetNiveau(n, j.wat, j.naar));
  n.gemiddeld = gemiddeldVan(n);
  if (typeof n.betr === "number") n.uitval = R.uitval(n.betr, n.betrouw);
  return n;
}
function gemiddeldVan(tm){ return (tm.motor + tm.aero + tm.c[0].snel + tm.c[1].snel) / 4; }
const START_C = () => ({ snel: 3, inhalen: 3, constant: 3 });
function nieuwTeam(id, naam, k1, k2){
  return { id, naam, k1, k2, munten: R.startMunten, hq: 1, motor: 1, aero: 1, accu: 1, betrouw: 1,
    c: [1, 2].map(n => Object.assign({ naam: T.naamVoor(id + ":" + n), helm: T.helm({ basis: n === 1 ? k1 : k2, streep: "#FBF6F1", accent: n === 1 ? k2 : k1, patroon: "midden" }), strat: T.STANDAARD[n - 1] }, START_C())),
    jobs: [], hist: "", dag: { d: "", m: 0 }, vraag: null, bezit: [], zeges: 0, div: 0, laatsteWeek: "", gemaakt: Date.now(), nieuws: [] };
}
function huidig(tm, wat){
  if (wat === "hq" || wat === "motor" || wat === "aero" || wat === "accu" || wat === "betrouw") return tm[wat] || 1;
  const m = /^c([12])\.(snel|inhalen|constant)$/.exec(wat);
  return m ? tm.c[+m[1] - 1][m[2]] : null;
}
function zetNiveau(tm, wat, n){
  if (wat === "hq" || wat === "motor" || wat === "aero" || wat === "accu" || wat === "betrouw"){ tm[wat] = n; return; }
  const m = /^c([12])\.(snel|inhalen|constant)$/.exec(wat);
  if (m) tm.c[+m[1] - 1][m[2]] = n;
}
function prijs(wat, naar){ return wat === "hq" ? R.hq(naar) : /^c[12]\./.test(wat) ? R.training(naar) : R.onderdeel(naar); }
/* wat in de race telt, voor de liga */
function snap(tm){
  return { id: tm.id, naam: tm.naam, k1: tm.k1, k2: tm.k2, embleem: T.embleemOk(tm.embleem), motor: tm.motor, aero: tm.aero, accu: tm.accu || 1, betrouw: tm.betrouw,
    uitval: R.uitval(R.betrouw(tm.hist), tm.betrouw), betr: R.betrouw(tm.hist), gemiddeld: gemiddeldVan(tm),
    jobs: tm.jobs.map(j => ({ wat: j.wat, naar: j.naar, eind: j.eind })),
    c: tm.c.map(c => ({ naam: c.naam, snel: c.snel, inhalen: c.inhalen, constant: c.constant, helm: c.helm, strat: c.strat })) };
}

/* wat de pagina van een vraag krijgt: nooit het goede antwoord */
function vraagUit(v){ const uit = { token: v.token, v: v.v, o: v.o, vak: v.vak, n: v.n, deel: v.deel || "" }; if (v.svg) uit.svg = v.svg; return uit; }

export class Teambaas extends DurableObject {
  constructor(ctx, env){
    super(ctx, env);
    this.ctx = ctx; this.env = env; this.vragen = {};
  }
  liga(){ return this.env.TEAMBAAS.get(this.env.TEAMBAAS.idFromName("liga")); }
  async naarLiga(pad, body){
    const r = await this.liga().fetch("https://liga/liga/" + pad, { method: "POST", body: JSON.stringify(body || {}) });
    return r.json();
  }
  async fetch(req){
    const url = new URL(req.url), p = url.pathname;
    if (p === "/liga/live") return this.ligaLijn(url, req);
    let o = {};
    if (req.method === "POST"){ try { o = await req.json(); } catch (e){ o = {}; } }
    if (p.startsWith("/liga/")){ const r = await this.ligaFetch(p.slice(5), o, url); this.seinen(); return r; }
    return this.teamFetch(p, o, url);
  }
  /* De directe lijn (zoals in Clubbaas sinds v676): de pagina van een team houdt een WebSocket open met de liga. Na elk
     verzoek aan de liga en na een race rekent de liga voor elke open lijn het kenmerk opnieuw uit; is het veranderd, dan
     krijgt die pagina een seintje ("n" + het kenmerk) en haalt hij alles opnieuw op. De lijn draagt geen gegevens en neemt
     geen opdrachten aan. Bij een nieuwe versie van de site valt hij weg; de pagina kijkt dan welke versie er staat. */
  async ligaLijn(url, req){
    if (req.headers.get("Upgrade") !== "websocket") return json({ fout: "hier hoort een WebSocket" }, 426);
    const id = String(url.searchParams.get("id") || "").slice(0, 200);
    if (!id) return json({ fout: "geen team" }, 400);
    await this.laadLiga();
    const al = this.ctx.getWebSockets(id);
    if (al.length >= 3) try { al[0].close(1000, "vervangen"); } catch (e){}
    const paar = new WebSocketPair();
    this.ctx.acceptWebSocket(paar[1], [id]);
    paar[1].serializeAttachment({ id, s: this.stempel(id) });
    try { this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "p")); } catch (e){}
    return new Response(null, { status: 101, webSocket: paar[0] });
  }
  /* wat een open pagina opnieuw moet ophalen: een gereden race, een nieuw seizoen, een team dat erbij komt of weggaat */
  stempel(id){
    const lg = this.lg; if (!lg) return "";
    let div = 0; for (const k of Object.keys(lg.divs)) if (lg.divs[k].teams.indexOf(id) >= 0) div = +k;
    return [lg.seizoen, lg.race, lg.weken.length, div, div ? lg.divs[div].teams.length : 0].join("|");
  }
  seinen(){
    if (!this.lg) return;
    let lijnen = [];
    try { lijnen = this.ctx.getWebSockets(); } catch (e){ return; }
    for (const ws of lijnen){
      try {
        const a = ws.deserializeAttachment() || {}, s = this.stempel(a.id);
        if (s !== a.s){ ws.serializeAttachment(Object.assign({}, a, { s })); ws.send("n" + s); }
      } catch (e){}
    }
  }
  async webSocketMessage(ws, m){}
  async webSocketClose(ws, code){ try { ws.close(code === 1005 || code === 1006 ? 1000 : code, "dicht"); } catch (e){} }
  async webSocketError(ws){ try { ws.close(1011, "fout"); } catch (e){} }

  /* ---------------- het team ---------------- */
  async laadTeam(){ if (this.tm === undefined) this.tm = (await this.ctx.storage.get("team")) || null; return this.tm; }
  async bewaarTeam(stuurLiga){
    await this.ctx.storage.put("team", this.tm);
    if (stuurLiga && this.tm.div) { try { await this.naarLiga("zet", snap(this.tm)); } catch (e){ console.warn("teambaas: liga niet bereikt", e && e.message); } }
  }
  /* klaar met bouwen? Dan is de upgrade binnen. */
  afronden(){
    const nu = Date.now(), tm = this.tm; let iets = false;
    tm.jobs = tm.jobs.filter(j => {
      if (j.eind > nu) return true;
      zetNiveau(tm, j.wat, j.naar); iets = true;
      tm.nieuws.unshift({ t: j.eind, s: "klaar", wat: j.wat, naar: j.naar });
      return false;
    });
    tm.nieuws = tm.nieuws.slice(0, 12);
    return iets;
  }
  async teamFetch(p, o, url){
    const tm = await this.laadTeam();
    if (p === "/weg") return json(await this.weg());
    if (p === "/termijn"){ if (tm && !(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + TERMIJN); return json({ ok: true }); }
    /* de liga vraagt een verse momentopname (eenmalig, zie alarm) */
    if (p === "/snap") return json({ snap: tm ? snap(tm) : null });
    if (tm) await this.houdVast();
    if (p === "/lees"){
      if (!tm) return json({ nieuw: true });
      let veranderd = this.afronden();
      /* een team dat bij het starten de liga niet bereikte, komt alsnog in een divisie */
      if (!tm.div){
        try { const d = await this.naarLiga("inschrijven", snap(tm)); if (d.div && !tm.div){ tm.div = d.div; tm.laatsteWeek = d.week || ""; veranderd = true; } }
        catch (e){ console.warn("teambaas: alsnog inschrijven mislukt", e && e.message); }
      }
      /* de munten van races die er sinds het vorige bezoek zijn gereden */
      if (tm.div){
        try {
          const u = await this.naarLiga("uitslag", { id: tm.id, sinds: tm.laatsteWeek, seizoen: tm.laatsteSeizoen || 0 });
          (u.lijst || []).forEach(x => {
            /* twee bezoeken tegelijk (laptop en telefoon) vragen dezelfde uitslag op: elke race telt een keer */
            if (tm.laatsteWeek && x.week <= tm.laatsteWeek) return;
            tm.munten += x.munten; tm.laatsteWeek = x.week; if (x.zege) tm.zeges++;
            tm.nieuws.unshift({ t: Date.now(), s: "race", week: x.week, plekken: x.plekken, punten: x.punten, munten: x.munten });
            veranderd = true;
          });
          /* een afgelopen seizoen: op welke plek je eindigde en naar welke divisie je gaat */
          (u.einden || []).forEach(x => {
            if (x.seizoen <= (tm.laatsteSeizoen || 0)) return;
            tm.laatsteSeizoen = x.seizoen;
            tm.einden = (tm.einden || []).concat([x]).slice(-20);
            tm.nieuws.unshift({ t: Date.now(), s: "seizoen", seizoen: x.seizoen, div: x.div, naar: x.naar, plek: x.plek, punten: x.punten });
            veranderd = true;
          });
          if (u.div && u.div !== tm.div){ tm.div = u.div; veranderd = true; }
        } catch (e){ console.warn("teambaas: uitslag ophalen mislukt", e && e.message); }
      }
      if (veranderd) await this.bewaarTeam(true);
      let liga = null;
      try { liga = await this.naarLiga("stand", { div: tm.div, id: tm.id }); } catch (e){ liga = null; }
      return json({ team: this.publiek(), liga });
    }
    if (p === "/start"){
      if (tm) return json({ fout: "je hebt al een team" }, 409);
      /* zoals nette() in naamfilter.js, maar tot 24 tekens en zonder vervangnaam: een naam die niet door het filter komt, wordt geweigerd */
      const naam = String(o.naam || "").replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
      if (naam.length < 2 || vies(naam)) return json({ fout: "kies een andere teamnaam" }, 400);
      const k1 = T.kleurOk(o.k1) ? o.k1 : "#F26749", k2 = T.kleurOk(o.k2) && o.k2 !== k1 ? o.k2 : (k1 === "#204ECF" ? "#F26749" : "#204ECF");
      /* pas bewaren als de liga het team heeft: anders bestaat er een team dat nergens meedoet */
      const nieuw = nieuwTeam(String(o.id || "").slice(0, 80), naam, k1, k2);
      let d = null;
      try { d = await this.naarLiga("inschrijven", snap(nieuw)); } catch (e){ console.warn("teambaas: inschrijven mislukt", e && e.message); }
      if (!d || !d.div) return json({ fout: "dat lukte even niet, probeer het zo nog eens" }, 503);
      if (this.tm) return json({ fout: "je hebt al een team" }, 409);
      this.tm = nieuw;
      this.tm.div = d.div; this.tm.laatsteWeek = d.week || ""; this.tm.laatsteSeizoen = (d.seizoen || 1) - 1;
      await this.bewaarTeam(true);
      return json({ team: this.publiek() });
    }
    if (!tm) return json({ fout: "je hebt nog geen team" }, 404);
    this.afronden();
    if (p === "/upgrade"){
      const wat = String(o.wat || ""), nu = huidig(tm, wat);
      if (nu === null || nu === undefined) return json({ fout: "onbekende upgrade" }, 400);
      if (tm.jobs.some(j => j.wat === wat)) return json({ fout: "daar wordt al aan gewerkt" }, 409);
      const naar = nu + 1;
      if (wat === "hq" ? naar > R.hqMax : naar > R.maxNiveau(tm.hq)) return json({ fout: wat === "hq" ? "je hoofdkwartier is al op het hoogste niveau" : "eerst je hoofdkwartier verbeteren" }, 409);
      if (tm.jobs.length >= R.werkplaatsen(tm.hq)) return json({ fout: "alle werkplaatsen zijn bezet" }, 409);
      const k = prijs(wat, naar);
      if (tm.munten < k.munten) return json({ fout: "niet genoeg munten" }, 409);
      tm.munten -= k.munten;
      tm.jobs.push({ id: willekeur(6), wat, naar, start: Date.now(), eind: Date.now() + k.tijd, duur: k.tijd });
      await this.bewaarTeam(true);
      return json({ team: this.publiek() });
    }
    if (p === "/vraag"){
      let vak = String(url.searchParams.get("vak") || "reken"), niv = Math.max(1, Math.min(4, parseInt(url.searchParams.get("niv"), 10) || 2));
      if (VRAAGVAKKEN.indexOf(vak) < 0) vak = "reken";
      /* na een fout antwoord eerst even wachten: gokken wordt traag (zoals in Clubbaas) */
      if ((tm.wachtTot || 0) > Date.now()) return json({ wacht: tm.wachtTot - Date.now() });
      /* een vraag die nog openstaat, komt terug: herladen of een ander niveau kiezen helpt niet */
      if (tm.vraag && tm.vraag.vak === vak && tm.vraag.v && Date.now() - tm.vraag.t < 3600000) return json(Object.assign(vraagUit(tm.vraag), { nog: tm.vraag.niv !== niv }));
      /* kiest de leerling tijdens het laden al een ander vak, dan telt alleen het laatste verzoek */
      const beurt = this.vraagBeurt = (this.vraagBeurt || 0) + 1;
      if (!this.vragen[vak]) this.vragen[vak] = await laadVragen(this.env, url.searchParams.get("o") || "", vak);
      if (beurt !== this.vraagBeurt) return json({ fout: "je koos intussen een andere vraag" }, 409);
      const alle = this.vragen[vak].filter(q => !q.vlag && (!q.svg || veiligSvg(q.svg)));
      let lijst = alle.filter(q => (q.n | 0) === niv);
      if (lijst.length < 20) lijst = alle.filter(q => (q.n | 0) <= niv);
      if (!lijst.length) lijst = alle;
      if (!lijst.length) return json({ fout: "er zijn even geen vragen" }, 503);
      const q = lijst[Math.floor(Math.random() * lijst.length)];
      const volgorde = q.o.map((x, i) => i);
      for (let i = volgorde.length - 1; i > 0; i--){ const k = Math.floor(Math.random() * (i + 1)), h = volgorde[i]; volgorde[i] = volgorde[k]; volgorde[k] = h; }
      tm.vraag = { token: willekeur(10), g: volgorde.indexOf(q.g), o: volgorde.map(i => q.o[i]), u: q.u || "", n: Math.max(1, Math.min(4, q.n | 0 || niv)), t: Date.now(), vak, niv, v: q.v, deel: (this.vragen[vak].delen || {})[q.t] || "", svg: q.svg || "" };
      await this.bewaarTeam(false);
      return json(vraagUit(tm.vraag));
    }
    if (p === "/antwoord"){
      const v = tm.vraag;
      if (!v || o.token !== v.token) return json({ fout: "deze vraag is al beantwoord" }, 409);
      tm.vraag = null;
      const goed = (o.keuze | 0) === v.g;
      tm.hist = (tm.hist + (goed ? "1" : "0")).slice(-30);
      let wacht = 0;
      if (goed) tm.foutReeks = 0;
      else { tm.foutReeks = (tm.foutReeks || 0) + 1; wacht = R.foutWacht[Math.min(tm.foutReeks, R.foutWacht.length) - 1] * 1000; tm.wachtTot = Date.now() + wacht; }
      const vandaag = T.dagVan(Date.now());
      if (tm.dag.d !== vandaag) tm.dag = { d: vandaag, m: 0 };
      let munten = 0, sneller = 0, bonus = 0;
      /* met je hoofdvak van gisteren verdien je vandaag geen munten; wel gaat je upgrade sneller */
      const mag = magMunten(tm, v.vak, vandaag);
      if (goed){
        munten = mag ? Math.max(0, Math.min(R.perGoed[v.n] || 10, R.dagMax - tm.dag.m)) : 0;
        tm.munten += munten; tm.dag.m += munten;
        bonus = noteerVak(tm, v.vak, vandaag, munten, R);
        const job = tm.jobs.filter(j => j.id === o.job)[0] || tm.jobs.slice().sort((a, b) => a.eind - b.eind)[0];
        if (job){ const voor = job.eind; job.eind = Math.max(Date.now(), job.eind - (R.versnelPer[v.n] || 10) * 60000); sneller = voor - job.eind; }
      }
      this.afronden();
      await this.bewaarTeam(true);
      return json({ goed, juist: v.o[v.g], uitleg: v.u, munten, sneller, geblokt: goed && !mag, weekBonus: bonus, dagVol: tm.dag.m >= R.dagMax, wacht, team: this.publiek() });
    }
    if (p === "/strategie"){
      const nr = o.nr === 2 ? 1 : 0;
      tm.c[nr].strat = T.strategie(o.strat);
      await this.bewaarTeam(true);
      return json({ team: this.publiek() });
    }
    /* een coureur een andere naam geven: 2 tot 20 tekens, door het naamfilter; zijn gezichtje blijft */
    if (p === "/coureur"){
      const nr = o.nr === 2 ? 1 : 0, cr = tm.c[nr];
      const naam = String(o.naam || "").replace(/[\u0000-\u001f\u007f<>"'`]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
      if (naam.length < 2 || vies(naam)) return json({ fout: "kies een andere naam voor je coureur" }, 400);
      if (tm.c[1 - nr].naam.toLowerCase() === naam.toLowerCase()) return json({ fout: "je andere coureur heet al zo" }, 409);
      if (!cr.gezicht) cr.gezicht = cr.naam;
      cr.naam = naam;
      await this.bewaarTeam(true);
      return json({ team: this.publiek() });
    }
    /* (v711) de teamkleuren en het embleem: gratis, net als de kleuren van de helm */
    if (p === "/uiterlijk"){
      const k1 = T.kleurOk(o.k1) ? o.k1.toUpperCase() : tm.k1, k2 = T.kleurOk(o.k2) ? o.k2.toUpperCase() : tm.k2;
      if (k1 === k2) return json({ fout: "kies twee verschillende kleuren" }, 400);
      tm.k1 = k1; tm.k2 = k2; tm.embleem = T.embleemOk(o.embleem);
      await this.bewaarTeam(true);
      return json({ team: this.publiek() });
    }
    if (p === "/helm"){
      const nr = o.nr === 2 ? 1 : 0, h = T.helm(o.helm, tm.c[nr].helm.basis);
      let kosten = 0;
      const pat = T.PATRONEN.filter(x => x.id === h.patroon)[0], viz = T.VIZIEREN.filter(x => x.id === h.vizier)[0];
      if (pat.zege && !tm.zeges) return json({ fout: "de finishvlag krijg je bij je eerste overwinning" }, 409);
      const nieuw = [];
      if (pat.prijs && tm.bezit.indexOf("p:" + pat.id) < 0){ kosten += pat.prijs; nieuw.push("p:" + pat.id); }
      if (viz.prijs && tm.bezit.indexOf("v:" + viz.id) < 0){ kosten += viz.prijs; nieuw.push("v:" + viz.id); }
      if (tm.munten < kosten) return json({ fout: "niet genoeg munten" }, 409);
      tm.munten -= kosten; tm.bezit = tm.bezit.concat(nieuw);
      tm.c[nr].helm = h;
      await this.bewaarTeam(true);
      return json({ team: this.publiek(), kosten });
    }
    return json({ fout: "onbekend" }, 404);
  }
  publiek(){
    const tm = this.tm;
    return { naam: tm.naam, k1: tm.k1, k2: tm.k2, embleem: T.embleemOk(tm.embleem), munten: tm.munten, hq: tm.hq, motor: tm.motor, aero: tm.aero, accu: tm.accu || 1, betrouw: tm.betrouw, c: tm.c,
      jobs: tm.jobs, betrouwbaarheid: R.betrouw(tm.hist), antwoorden: tm.hist.length, uitval: R.uitval(R.betrouw(tm.hist), tm.betrouw),
      dag: tm.dag.d === T.dagVan(Date.now()) ? tm.dag.m : 0, vakken: vakInfo(tm, T.dagVan(Date.now()), R), bezit: tm.bezit, zeges: tm.zeges, div: tm.div, nieuws: tm.nieuws.slice(0, 6), nu: Date.now() };
  }

  /* de klok van de bewaartermijn: hoogstens een keer per uur opnieuw zetten */
  async houdVast(){
    const nu = Date.now();
    if (nu - (this.vast || 0) < 3600000) return;
    this.vast = nu;
    await this.ctx.storage.setAlarm(nu + TERMIJN);
  }
  /* de team weg: eerst uit de liga, dan alles van dit object */
  async weg(){
    const tm = await this.laadTeam();
    if (tm && tm.div){ try { await this.naarLiga("uit", { id: tm.id }); } catch (e){ console.warn("teambaas: liga niet bereikt bij wissen", e && e.message); } }
    await this.ctx.storage.deleteAll();
    this.tm = null;
    return { ok: true };
  }

  /* ---------------- de liga ---------------- */
  async laadLiga(){
    if (!this.lg){
      this.lg = (await this.ctx.storage.get("liga")) || { divs: {}, seizoen: 1, race: 0, weken: [] };
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(T.volgendeRace(Date.now()));
    }
    return this.lg;
  }
  async bewaarLiga(){ await this.ctx.storage.put("liga", this.lg); }
  /* teams die een divisie aanvullen tot tien: ongeveer zo sterk als de echte teams erin */
  async bots(div, t){
    const d = this.lg.divs[div], mensen = [], moment = t || Date.now();
    for (const id of d.teams){ const s = await this.ctx.storage.get("snap:" + id); if (s) mensen.push(bijgewerkt(s, moment)); }
    const gem = mensen.length ? mensen.reduce((a, s) => a + s.gemiddeld, 0) / mensen.length : 2;
    const uit = [], bezet = mensen.map(s => String(s.naam).toLowerCase());
    /* computerteams krijgen een heldere kleur (geen nachtblauw of zwart op de donkere baan) en nooit de naam van een echt team */
    const kleuren = T.KLEUREN.map(k => k[0]).filter(k => k !== "#14224C" && k !== "#1A1C24");
    const namen = T.BOTTEAMS.filter(n => bezet.indexOf(n.toLowerCase()) < 0);
    for (let i = 0; uit.length + mensen.length < R.perDivisie; i++){
      const id = "bot:" + div + ":" + i, rr = rng(hash(id + this.lg.seizoen)), lv = Math.max(1, Math.min(10, Math.round(gem + (rr() - 0.5) * 3)));
      const naam = namen[(div * 7 + i) % namen.length], kl = kleuren[(div * 5 + i * 3) % kleuren.length], kl2 = kleuren[(div * 5 + i * 3 + 4) % kleuren.length];
      uit.push({ id, naam, k1: kl, k2: kl2, embleem: T.embleemOk({ vorm: T.EMVORMEN[(div + i) % T.EMVORMEN.length][0], teken: T.EMTEKENS[(div * 3 + i) % T.EMTEKENS.length][0] }), bot: true, motor: lv, aero: Math.max(1, lv - 1 + Math.round(rr() * 2)), accu: lv, betrouw: lv, uitval: 0.05,
        c: [1, 2].map(n => ({ naam: T.naamVoor(id + ":" + n), snel: Math.max(1, Math.min(10, lv + Math.round((rr() - 0.5) * 2))), inhalen: lv, constant: lv, helm: T.helm({ basis: n === 1 ? kl : kl2, accent: n === 1 ? kl2 : kl }), strat: T.STANDAARD[(i + n) % 2] })) });
    }
    return { mensen, bots: uit };
  }
  async ligaFetch(p, o, url){
    const lg = await this.laadLiga();
    if (p === "/inschrijven"){
      const id = String(o.id || "");
      for (const k of Object.keys(lg.divs)) if (lg.divs[k].teams.indexOf(id) >= 0) return json({ div: +k, week: lg.weken[lg.weken.length - 1] || "", seizoen: lg.seizoen });
      /* de laagste divisie met plek, anders een nieuwe onderaan */
      const nrs = Object.keys(lg.divs).map(Number).sort((a, b) => b - a);
      let div = nrs.filter(n => lg.divs[n].teams.length < R.perDivisie)[0];
      if (!div){ div = (nrs[0] || 0) + 1; lg.divs[div] = { teams: [], punten: {} }; }
      lg.divs[div].teams.push(id); lg.divs[div].punten[id] = 0;
      await this.ctx.storage.put("snap:" + id, o);
      await this.bewaarLiga();
      return json({ div, week: lg.weken[lg.weken.length - 1] || "", seizoen: lg.seizoen });
    }
    if (p === "/uit"){
      const id = String(o.id || "");
      for (const k of Object.keys(lg.divs)){
        const d = lg.divs[k];
        d.teams = d.teams.filter(x => x !== id); delete (d.punten || {})[id];
      }
      await this.ctx.storage.delete("snap:" + id);
      (lg.einden || []).forEach(e => { delete e.teams[id]; });
      await this.wisUitRaces(id);
      await this.bewaarLiga();
      return json({ ok: true });
    }
    if (p === "/zet"){
      if (!o || !o.id) return json({ ok: false }, 400);
      await this.ctx.storage.put("snap:" + o.id, o);
      return json({ ok: true });
    }
    if (p === "/stand"){
      const div = +o.div || 1, d = lg.divs[div];
      const nu = Date.now(), volgende = T.volgendeRace(nu), wk = T.baanVanWeek(volgende);
      const uit = { div, divisies: Object.keys(lg.divs).length, seizoen: lg.seizoen, race: lg.race, races: R.seizoen, volgende, baan: wk.baan.id, herhaling: wk.herhaling, teams: [], laatste: null };
      if (d){
        const { mensen, bots } = await this.bots(div);
        mensen.forEach(s => uit.teams.push({ id: s.id === o.id ? "jij" : "", naam: s.naam, k1: s.k1, k2: s.k2, embleem: T.embleemOk(s.embleem), punten: d.punten[s.id] || 0 }));
        bots.forEach(b => uit.teams.push({ id: "", naam: b.naam, k1: b.k1, k2: b.k2, embleem: b.embleem, punten: (d.botPunten || {})[b.id] || 0, bot: true }));
        uit.teams.sort((a, b) => b.punten - a.punten);
        const laatst = lg.weken[lg.weken.length - 1];
        /* wie net van divisie wisselde, kijkt de race terug van de divisie waarin hij reed */
        if (laatst){ const res = await this.ctx.storage.get("res:" + laatst), x = res && res[o.id]; uit.laatste = { week: laatst, div: (x && x.div) || div }; }
      }
      return json(uit);
    }
    if (p === "/uitslag"){
      const id = String(o.id || ""), lijst = [];
      let mijnDiv = 0;
      for (const k of Object.keys(lg.divs)) if (lg.divs[k].teams.indexOf(id) >= 0) mijnDiv = +k;
      for (const w of lg.weken){
        if (o.sinds && w <= o.sinds) continue;
        const res = await this.ctx.storage.get("res:" + w);
        if (res && res[id]) lijst.push(Object.assign({ week: w }, res[id]));
      }
      const einden = (lg.einden || []).filter(e => e.seizoen > (+o.seizoen || 0) && e.teams[id]).map(e => Object.assign({ seizoen: e.seizoen }, e.teams[id]));
      return json({ lijst, div: mijnDiv, einden });
    }
    if (p === "/race"){
      const r = await this.ctx.storage.get("race:" + url.searchParams.get("week") + ":" + (+url.searchParams.get("div") || 1));
      if (!r) return json({ fout: "deze race is er niet" }, 404);
      const eigen = r.ids.indexOf(url.searchParams.get("id") || "-");
      const uit = Object.assign({}, r, { eigen }); delete uit.ids;
      /* de sim kent de teams als id: vervang ze door hun plek in de lijst deelnemers */
      uit.sim = Object.assign({}, r.sim, { autos: r.sim.autos.map(a => ({ t: r.ids.indexOf(a.team), nr: a.nr, start: a.start })), uitslag: r.sim.uitslag.map(u => ({ a: u.a, t: r.ids.indexOf(u.team), nr: u.nr, plek: u.plek, tijd: u.tijd, uit: u.uit })) });
      return json(uit);
    }
    if (p === "/rijden"){ await this.rijden(Date.now(), true); return json({ ok: true, weken: lg.weken }); }
    return json({ fout: "onbekend" }, 404);
  }
  async alarm(){
    if (await this.ctx.storage.get("team")){ await this.weg(); return; }
    await this.laadLiga();
    /* eenmalig: teams van voor de termijn krijgen alsnog hun klok */
    if (!this.lg.termijn){
      for (const k of Object.keys(this.lg.divs)) for (const id of this.lg.divs[k].teams){
        try { await this.env.TEAMBAAS.get(this.env.TEAMBAAS.idFromName("t:" + id)).fetch("https://team/termijn", { method: "POST", body: "{}" }); } catch (e){}
      }
      this.lg.termijn = 1; await this.bewaarLiga();
    }
    /* eenmalig: de momentopnamen van voor deze versie kennen de lopende upgrades nog niet */
    if (!this.lg.snapJobs){
      for (const k of Object.keys(this.lg.divs)) for (const id of this.lg.divs[k].teams.slice()){
        try {
          const r = await (await this.env.TEAMBAAS.get(this.env.TEAMBAAS.idFromName("t:" + id)).fetch("https://team/snap", { method: "POST", body: "{}" })).json();
          if (r.snap && r.snap.id === id) await this.ctx.storage.put("snap:" + id, r.snap);
        } catch (e){ console.warn("teambaas: momentopname niet opgehaald", e && e.message); }
      }
      this.lg.snapJobs = 1; await this.bewaarLiga();
    }
    /* rijden kan alleen na het startmoment. Mislukt het, dan de half bijgewerkte stand vergeten en het elke minuut
       opnieuw proberen, tot drie uur na de start. */
    const start = T.raceVanWeek(Date.now() - 3600000);
    if (start <= Date.now() + 5000){
      try { await this.rijden(Date.now(), false); }
      catch (e){
        console.error("teambaas: race mislukt", e && e.stack || e);
        this.lg = null;
        if (Date.now() - start < 3 * 3600000){ await this.ctx.storage.setAlarm(Date.now() + 60000); return; }
      }
    }
    this.seinen();
    await this.ctx.storage.setAlarm(T.volgendeRace(Date.now() + 60000));
  }
  /* de race van deze week in elke divisie; daarna de stand, de munten en na het seizoen promotie en degradatie */
  async rijden(nu, test){
    const lg = this.lg, week = T.weekVan(nu - 3600000) + (test ? "-t" + (1 + Math.max(0, ...lg.weken.map(w => +(w.split("-t")[1] || 0)))) : "");
    if (lg.weken.indexOf(week) >= 0) return;
    const wk = T.baanVanWeek(nu - 3600000), res = {};
    for (const k of Object.keys(lg.divs)){
      const div = +k, d = lg.divs[div];
      if (!d.teams.length) continue;
      const { mensen, bots } = await this.bots(div, test ? nu : T.raceVanWeek(nu - 3600000)), deel = mensen.concat(bots);
      const uit = simuleer(deel, hash(week + ":" + div), wk.baan);
      const teams = {};
      uit.uitslag.forEach((u, i) => {
        const pt = u.plek && u.plek <= R.punten.length ? R.punten[u.plek - 1] : 0;
        const x = teams[u.team] || (teams[u.team] = { plekken: [0, 0], punten: 0, munten: 0, zege: false, div });
        x.plekken[u.nr - 1] = u.plek; x.punten += pt; x.munten += R.raceMunten(u.plek); if (u.plek === 1) x.zege = true;
      });
      Object.keys(teams).forEach(id => {
        if (/^bot:/.test(id)){ d.botPunten = d.botPunten || {}; d.botPunten[id] = (d.botPunten[id] || 0) + teams[id].punten; }
        else { d.punten[id] = (d.punten[id] || 0) + teams[id].punten; res[id] = teams[id]; }
      });
      await this.ctx.storage.put("race:" + week + ":" + div, {
        week, div, baan: wk.baan.id, herhaling: wk.herhaling, gereden: nu,
        deelnemers: deel.map(e => ({ naam: e.naam, k1: e.k1, k2: e.k2, embleem: T.embleemOk(e.embleem), bot: !!e.bot, c: e.c.map(c => ({ naam: c.naam, helm: c.helm })) })),
        /* de accounts achter de teams gaan nooit mee naar de pagina; alleen welk team van de vrager is */
        ids: deel.map(e => e.id), sim: uit
      });
    }
    await this.ctx.storage.put("res:" + week, res);
    lg.weken.push(week); if (lg.weken.length > 30){ const oud = lg.weken.shift(); await this.ctx.storage.delete("res:" + oud); }
    /* de herhalingen zelf (zo'n 90 kB per divisie) blijven zes weken */
    const weg = lg.weken[lg.weken.length - 1 - RACES_BEWAREN];
    if (weg) for (const k of Object.keys(lg.divs)) await this.ctx.storage.delete("race:" + weg + ":" + k);
    lg.race++;
    if (lg.race >= R.seizoen) this.seizoenKlaar();
    await this.bewaarLiga();
  }
  /* een gewist account: zijn kenmerk en de zelfgekozen namen ook uit de bewaarde races halen */
  async wisUitRaces(id){
    for (const w of this.lg.weken){
      const res = await this.ctx.storage.get("res:" + w); if (!res || !res[id]) continue;
      const sleutel = "race:" + w + ":" + res[id].div, r = await this.ctx.storage.get(sleutel);
      delete res[id]; await this.ctx.storage.put("res:" + w, res);
      const i = r ? r.ids.indexOf(id) : -1; if (i < 0) continue;
      const leeg = "weg:" + willekeur(8), ruil = x => { if (x.team === id) x.team = leeg; };
      r.ids[i] = leeg; r.sim.autos.forEach(ruil); r.sim.uitslag.forEach(ruil);
      const e = r.deelnemers[i]; e.naam = "Oud team"; e.c.forEach((c, k) => { c.naam = "Coureur " + (k + 1); });
      await this.ctx.storage.put(sleutel, r);
    }
  }
  /* Het einde van een seizoen: eerst voor elke divisie bepalen wie omhoog en omlaag gaat, dan pas verplaatsen. Anders telt
     een team dat net zakte in zijn nieuwe divisie als laatste (nul punten) en zakt het meteen nog een keer. */
  seizoenKlaar(){
    const lg = this.lg, nrs = Object.keys(lg.divs).map(Number).sort((a, b) => a - b);
    const pt = (n, id) => lg.divs[n].punten[id] || 0, naar = {}, wissels = [];
    for (let i = 1; i < nrs.length; i++){
      const b = nrs[i - 1], o = nrs[i];
      const op = lg.divs[o].teams.slice().sort((x, y) => pt(o, y) - pt(o, x)).slice(0, R.promotie);
      const neer = lg.divs[b].teams.filter(x => !naar[x]).sort((x, y) => pt(b, x) - pt(b, y)).slice(0, Math.min(R.promotie, op.length));
      op.forEach(id => { naar[id] = b; }); neer.forEach(id => { naar[id] = o; });
      wissels.push({ b, o, op, neer });
    }
    /* de eindstand bewaren, met de computerteams erbij zoals in de stand; elk team haalt zijn regel op bij het volgende bezoek */
    const einde = { seizoen: lg.seizoen, teams: {} };
    nrs.forEach(n => {
      const d = lg.divs[n], bots = [];
      for (let i = 0; i < R.perDivisie - d.teams.length; i++) bots.push((d.botPunten || {})["bot:" + n + ":" + i] || 0);
      const alle = d.teams.map(id => pt(n, id)).concat(bots);
      d.teams.forEach(id => { const p = pt(n, id); einde.teams[id] = { div: n, naar: naar[id] || n, plek: 1 + alle.filter(x => x > p).length, punten: p }; });
    });
    lg.einden = (lg.einden || []).concat([einde]).slice(-4);
    wissels.forEach(w => {
      const boven = lg.divs[w.b], onder = lg.divs[w.o];
      boven.teams = boven.teams.filter(x => w.neer.indexOf(x) < 0).concat(w.op);
      onder.teams = onder.teams.filter(x => w.op.indexOf(x) < 0).concat(w.neer);
    });
    nrs.forEach(n => { const d = lg.divs[n]; d.punten = {}; d.teams.forEach(id => { d.punten[id] = 0; }); d.botPunten = {}; });
    lg.seizoen++; lg.race = 0;
  }
}

/* ============================================================================
   DE ROUTES. hulp: { id (het account of in een lokale test een testnaam), magDoor, lokaal, origin }
   ============================================================================ */
export async function behandel(req, env, url, hulp){
  const p = url.pathname.replace(/^\/api\/teambaas/, "") || "/";
  if (!hulp.id) return json({ fout: "log in om een raceteam te hebben", uit: true }, 401);
  const team = env.TEAMBAAS.get(env.TEAMBAAS.idFromName("t:" + hulp.id));
  const liga = env.TEAMBAAS.get(env.TEAMBAAS.idFromName("liga"));
  const post = (pad, body) => team.fetch("https://team" + pad, { method: "POST", body: JSON.stringify(body || {}) });
  let o = {};
  if (req.method === "POST"){ try { o = await req.json(); } catch (e){ return json({ fout: "geen geldige opdracht" }, 400); } }
  if ((p === "/" || p === "") && req.method === "GET") return team.fetch("https://team/lees");
  /* de directe lijn met de liga: alleen seintjes dat er iets veranderd is (zie ligaLijn) */
  if (p === "/live" && req.method === "GET"){
    if (req.headers.get("Upgrade") !== "websocket") return json({ fout: "hier hoort een WebSocket" }, 426);
    return liga.fetch(new Request("https://liga/liga/live?id=" + encodeURIComponent(hulp.id), req));
  }
  if (p === "/start" && req.method === "POST") return post("/start", { naam: o.naam, k1: o.k1, k2: o.k2, id: hulp.id });
  if (p === "/upgrade" && req.method === "POST") return post("/upgrade", { wat: o.wat });
  if (p === "/vraag" && req.method === "GET"){
    if (!await hulp.magDoor("tb-vraag", 3000, 600)) return json({ fout: "even wachten" }, 429);
    return team.fetch("https://team/vraag?vak=" + encodeURIComponent(url.searchParams.get("vak") || "") + "&niv=" + encodeURIComponent(url.searchParams.get("niv") || "") + "&o=" + encodeURIComponent(url.origin));
  }
  if (p === "/antwoord" && req.method === "POST") return post("/antwoord", { token: o.token, keuze: o.keuze, job: o.job });
  if (p === "/strategie" && req.method === "POST") return post("/strategie", { nr: o.nr, strat: o.strat });
  if (p === "/uiterlijk" && req.method === "POST") return post("/uiterlijk", { k1: o.k1, k2: o.k2, embleem: o.embleem });
  if (p === "/helm" && req.method === "POST") return post("/helm", { nr: o.nr, helm: o.helm });
  if (p === "/coureur" && req.method === "POST") return post("/coureur", { nr: o.nr, naam: o.naam });
  if (p === "/race" && req.method === "GET"){
    return liga.fetch("https://liga/liga/race?week=" + encodeURIComponent(url.searchParams.get("week") || "") + "&div=" + encodeURIComponent(url.searchParams.get("div") || "1") + "&id=" + encodeURIComponent(hulp.id));
  }
  if (p === "/test/race" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return liga.fetch("https://liga/liga/rijden", { method: "POST", body: "{}" });
  }
  if (p === "/test/weg" && req.method === "POST"){
    if (!hulp.lokaal) return json({ fout: "onbekend" }, 404);
    return post("/weg");
  }
  return json({ fout: "onbekend" }, 404);
}
