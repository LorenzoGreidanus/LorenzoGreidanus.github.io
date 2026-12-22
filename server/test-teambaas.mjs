/* Test voor Teambaas, zonder server: de echte klasse uit teambaas.js met een nagebootste opslag.

     node server/test-teambaas.mjs

   Loopt na: de uitslag volgt de volgorde op de streep, een upgrade die klaar is terwijl de leerling weg is telt mee,
   racemunten komen een keer, een mislukte race wordt opnieuw geprobeerd, promotie en degradatie met drie divisies,
   de race van je oude divisie na een wissel, de wachttijd en de open vraag, en een gewist account.
   Sluit af met code 1 als er iets niet klopt. */
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
const M = await import("./teambaas.js");
const T = globalThis.TEAMBAAS || (await import("../leermiddelen/teambaas-data.js")).default, R = T.REGELS;

const fouten = []; let n = 0;
const klopt = (ok, tekst) => { n++; if (!ok) fouten.push(tekst); return ok; };
const echtNu = Date.now; let nu = Date.UTC(2026, 11, 23, 10);   /* woensdag; de race is zondag 27 december 19.00 UTC */
Date.now = () => nu;
const RACE = T.volgendeRace(nu), MIN = 60000;

function wereld(){
  const objs = {}, env = { TEAMBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => { await new Promise(k => setTimeout(k, 1)); return obj(x).fetch(new Request(u, i)); } }) } };
  function obj(x){
    if (!objs[x]){
      const m = new Map(); let alarm = null;
      const storage = { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => m.delete(k), deleteAll: async () => m.clear(), getAlarm: async () => alarm, setAlarm: async t => { alarm = t; } };
      objs[x] = new M.Teambaas({ storage, getWebSockets: () => [] }, env); objs[x].st = storage;
      objs[x].vragen = { reken: vragen(), ned: vragen() };
    }
    return objs[x];
  }
  return { obj, liga: () => obj("liga") };
}
function vragen(){ const l = Array.from({ length: 40 }, (_, i) => ({ v: "vraag " + i, o: ["goed", "a", "b", "c"], g: 0, n: 1 + i % 4, t: "x" })); l.delen = {}; return l; }
const doe = (o, p, b) => o.fetch(new Request("https://team" + p, { method: "POST", body: JSON.stringify(b || {}) })).then(r => r.json());
const lees = (o, p) => o.fetch(new Request("https://team" + (p || "/lees"))).then(r => r.json());
const team = async (w, id) => { const t = w.obj("t:" + id); await doe(t, "/start", { naam: "Team " + id, id, k1: "#204ECF", k2: "#EA9836" }); return t; };

/* ---------- de uitslag volgt wie het eerst over de streep komt ---------- */
{
  let scheef = 0;
  for (let s = 0; s < 40; s++){
    const deel = Array.from({ length: 10 }, (_, i) => ({ id: "t" + i, motor: 3, aero: 3, accu: 3, uitval: 0.05, c: [0, 1].map(k => ({ snel: 3 + (s + i) % 2, inhalen: 3, constant: 3, strat: T.STANDAARD[k] })) }));
    const u = M.simuleer(deel, s * 7919 + 1, T.BANEN[s % T.BANEN.length]), k = u.uitslag.filter(x => x.plek);
    /* een auto die in een vroeger beeld al binnen was, hoort voor een auto die toen nog reed */
    const eerst = i => u.beelden.findIndex(b => b[i] >= T.RONDEN * 1000);
    if (k.some((x, i) => i && eerst(x.a) < eerst(k[i - 1].a))) scheef++;
    klopt(k.every((x, i) => !i || x.tijd >= k[i - 1].tijd), "uitslag niet op tijd, zaad " + s);
  }
  klopt(!scheef, "uitslag tegen de beelden in: " + scheef + " races");
}

/* ---------- upgrade klaar terwijl de leerling weg is; munten een keer ---------- */
{
  const w = wereld(), a = await team(w, "a"), l = w.liga();
  await doe(a, "/upgrade", { wat: "motor" });
  nu = a.tm.jobs[0].eind - 1000; klopt((await l.bots(1)).mensen[0].motor === 1, "motor telt al voor hij klaar is");
  nu = a.tm.jobs[0].eind + 1000; const s = (await l.bots(1)).mensen[0];
  klopt(s.motor === 2 && s.gemiddeld > 1.9, "een upgrade die klaar is telt niet mee in de race");
  nu = RACE + 1000; await l.alarm();
  const week = l.lg.weken[0], prijs = l.st.m.get("res:" + week).a.munten, voor = a.tm.munten;
  klopt(l.lg.weken.length === 1 && l.lg.race === 1, "de race is niet gereden");
  await Promise.all([lees(a), lees(a), lees(a)]);
  klopt(a.tm.munten === voor + prijs, "racemunten: " + (a.tm.munten - voor) + " in plaats van " + prijs);
  klopt(a.tm.nieuws.filter(x => x.s === "race").length === 1, "race staat dubbel in het nieuws");
  await l.alarm(); klopt(l.lg.weken.length === 1, "dezelfde week twee keer gereden");
  /* na de race hoort de baan bij de race van volgende week */
  const st = (await lees(a)).liga; klopt(st.baan === T.baanVanWeek(st.volgende).baan.id, "baan hoort niet bij de volgende race");
  nu = Date.UTC(2026, 11, 23, 10);
}

/* ---------- een te vroege wekker rijdt niet; een mislukte race komt terug ---------- */
{
  const w = wereld(), l = w.liga(); for (let i = 0; i < 12; i++) await team(w, "p" + i);
  nu = RACE - 3600000; await l.alarm(); klopt(!l.lg.weken.length, "een wekker om 19.00 uur rijdt de race al"); klopt(await l.st.getAlarm() === RACE, "wekker niet op de race gezet");
  nu = RACE + 500; const put = l.st.put; l.st.put = async (k, v) => { if (/^race:.*:2$/.test(k)) throw new Error("opslag"); return put(k, v); };
  const fout = console.error; console.error = () => {}; await l.alarm(); console.error = fout;
  klopt(await l.st.getAlarm() === nu + MIN, "na een fout niet na een minuut opnieuw");
  l.st.put = put; nu += MIN; await l.alarm();
  const som = Object.values(l.lg.divs[1].punten).reduce((x, y) => x + y, 0), res = Object.values(l.st.m.get("res:" + l.lg.weken[0])).filter(x => x.div === 1).reduce((x, y) => x + y.punten, 0);
  klopt(l.lg.race === 1 && som === res, "na opnieuw rijden kloppen de punten niet: " + som + " en " + res);
  klopt(await l.st.getAlarm() === T.volgendeRace(nu + MIN), "wekker niet op volgende week");
  nu = Date.UTC(2026, 11, 23, 10);
}

/* ---------- einde van het seizoen met drie divisies ---------- */
{
  const w = wereld(), l = w.liga(); for (let i = 0; i < 30; i++) await team(w, "p" + i);
  const lg = l.lg, was = {}; for (const d of [1, 2, 3]) lg.divs[d].teams.forEach((id, i) => { was[id] = d; lg.divs[d].punten[id] = 1000 - i * 100; });
  const verwacht = { 1: ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "p10", "p11"], 2: ["p8", "p9", "p12", "p13", "p14", "p15", "p16", "p17", "p20", "p21"] };
  lg.race = R.seizoen - 1; nu = RACE + 1000; await l.alarm();
  klopt(lg.seizoen === 2 && lg.race === 0, "het seizoen is niet omgegaan");
  for (const d of [1, 2]) klopt(lg.divs[d].teams.slice().sort().join() === verwacht[d].slice().sort().join(), "divisie " + d + " na het seizoen: " + lg.divs[d].teams.join(" "));
  klopt([1, 2, 3].every(d => lg.divs[d].teams.length === 10), "een divisie heeft geen tien teams meer");
  const t = w.obj("t:p10"), r = await lees(t), e = r.team.nieuws.find(x => x.s === "seizoen");
  klopt(r.team.div === 1 && r.liga.laatste.div === 2, "wie promoveert ziet de race van divisie " + r.liga.laatste.div);
  klopt(e && e.div === 2 && e.naar === 1 && e.plek === 1, "eindstand niet in het nieuws: " + JSON.stringify(e));
  await lees(t); klopt(t.tm.einden.length === 1, "eindstand dubbel");
  /* een nieuw team na de wissel krijgt geen eindstand van een ander seizoen */
  const nieuw = await team(w, "later"); klopt(!(await lees(nieuw)).team.nieuws.length, "nieuw team krijgt oud nieuws");
  nu = Date.UTC(2026, 11, 23, 10);
}
/* een kleine divisie in het midden: een team gaat hoogstens een kant op */
{
  const w = wereld(), l = w.liga(); for (let i = 0; i < 24; i++) await team(w, "p" + i);
  const lg = l.lg; lg.divs[2].teams = lg.divs[2].teams.slice(0, 2); l.seizoenKlaar();
  const alle = [1, 2, 3].flatMap(d => lg.divs[d].teams); klopt(new Set(alle).size === alle.length && alle.length === 16, "teams dubbel of kwijt bij een kleine divisie");
}

/* ---------- vragen: open vraag, wachttijd ---------- */
{
  const w = wereld(), a = await team(w, "a"), q = (vak, niv) => lees(a, "/vraag?vak=" + vak + "&niv=" + niv);
  const v1 = await q("reken", 2), v2 = await q("reken", 4);
  klopt(v1.token && v1.token === v2.token && v2.nog === true && !v1.nog, "een open vraag kan worden overgeslagen");
  klopt(!("g" in v1) && !("u" in v1), "het goede antwoord gaat mee naar de pagina");
  /* tijdens het laden van een ander vak nog wisselen: de server houdt de laatste keuze vast */
  const b = await team(w, "b"); b.env.ASSETS = { fetch: async () => { await new Promise(k => setTimeout(k, 20)); return new Response("{}"); } }; delete b.vragen.reken;
  const warn = console.warn; console.warn = () => {}; const [, laatst] = await Promise.all([lees(b, "/vraag?vak=reken&niv=2").catch(() => 0), lees(b, "/vraag?vak=ned&niv=2")]); console.warn = warn;
  klopt(b.tm.vraag && b.tm.vraag.vak === "ned" && b.tm.vraag.token === laatst.token, "een oud verzoek verdringt de laatste vraag");
  const verwacht = R.foutWacht.concat(R.foutWacht.slice(-1));
  for (const s of verwacht){
    const v = await q("reken", 2), j = await doe(a, "/antwoord", { token: v.token, keuze: v.o.indexOf("a") });
    klopt(j.goed === false && j.wacht === s * 1000, "wachttijd " + j.wacht + ", verwacht " + s * 1000);
    klopt((await q("ned", 2)).wacht > 0, "een ander vak kiezen omzeilt het wachten"); nu += j.wacht + 1;
  }
  const v = await q("reken", 2), j = await doe(a, "/antwoord", { token: v.token, keuze: v.o.indexOf("goed") });
  klopt(j.goed && !j.wacht && a.tm.foutReeks === 0 && j.munten > 0, "goed antwoord zet de wachttijd niet terug");
}

/* ---------- een team dat de liga niet bereikte; een gewist account ---------- */
{
  const w = wereld(), a = w.obj("t:a"), echt = a.naarLiga; a.naarLiga = async () => { throw new Error("weg"); };
  const warn = console.warn; console.warn = () => {}; const f = await doe(a, "/start", { naam: "Team a", id: "a" }); console.warn = warn;
  klopt(f.fout && !a.tm, "een team bestaat zonder divisie"); a.naarLiga = echt;
  await team(w, "a"); await team(w, "b"); a.tm.div = 0; klopt((await lees(a)).team.div === 1, "team zonder divisie wordt niet hersteld");
  const l = w.liga(); nu = RACE + 1000; await l.alarm(); await doe(a, "/coureur", { nr: 1, naam: "Piet Puk" });
  await doe(a, "/weg"); const week = l.lg.weken[0], r = l.st.m.get("race:" + week + ":1"), tekst = JSON.stringify(r);
  klopt(r.ids.indexOf("a") < 0 && tekst.indexOf("Team a") < 0 && !l.st.m.get("res:" + week).a, "gewist account staat nog in een race");
  const kijk = await lees(l, "/liga/race?week=" + week + "&div=1&id=b"); klopt(kijk.sim.autos.every(x => x.t >= 0) && kijk.eigen >= 0, "de race is na het wissen kapot");
  /* oude herhalingen verdwijnen na zes weken */
  for (let i = 0; i < 7; i++){ nu += 7 * 864e5; await l.alarm(); }
  klopt([...l.st.m.keys()].filter(k => k.startsWith("race:")).length === 6, "er staan " + [...l.st.m.keys()].filter(k => k.startsWith("race:")).length + " herhalingen");
}
/* de eenmalige verversing van oude momentopnamen */
{
  nu = Date.UTC(2026, 11, 23, 10); const w = wereld(), a = await team(w, "a"), l = w.liga(); await doe(a, "/upgrade", { wat: "motor" });
  const oud = l.st.m.get("snap:a"); delete oud.jobs; nu = RACE + 1000; await l.alarm();
  klopt((l.st.m.get("snap:a").jobs || []).length === 1 && (await l.bots(1)).mensen[0].motor === 2, "oude momentopname niet ververst voor de race");
}
Date.now = echtNu;
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("Teambaas: alles klopt (" + n + " controles)");
