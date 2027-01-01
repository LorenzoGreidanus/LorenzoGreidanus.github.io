/* Wat er gebeurt als het misgaat: een storing halverwege een speelmoment, een bod waarvan het antwoord wegvalt, acht keer tegelijk hetzelfde
   antwoord, en de rekenregel voor Nederlandse tijd. Draaien: node server/test-clubbaas-robuust.mjs */
import { readFileSync } from "node:fs";
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){ if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true }; return n(s, c); }`), import.meta.url);
globalThis.WebSocketPair = globalThis.WebSocketPair || class {};
const M = await import("./clubbaas.js"), V = await import("./clubbaas-verhaal.js"), C = globalThis.CLUBBAAS;
const fout = []; let n = 0;
const klopt = (x, wat) => { n++; if (!x && fout.length < 20) fout.push(wat); };
const bron = readFileSync(new URL("./clubbaas.js", import.meta.url), "utf8");

/* Nederlandse tijd: gelijk aan wat de computer zelf weet, tien jaar lang elk uur, en vlak voor het hele uur */
{ const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hour: "2-digit", hour12: false });
  for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2035, 0, 1); t += 3600000) for (const x of [t, t + 3599999]){ const u = (new Date(x).getUTCHours() + C.verschil(x) / 3600000) % 24; if (u !== +f.format(x) % 24){ klopt(false, "de Nederlandse tijd klopt niet op " + new Date(x).toISOString()); break; } n++; } }

/* alles of niets: na een storing staat de opslag terug en leest de liga zichzelf opnieuw */
{ const m = new Map([["liga", { ronde: 4, speeldagen: 3 }]]);
  const st = { get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, transaction: async f => { const oud = new Map(m); try { return await f(); } catch (e){ m.clear(); oud.forEach((v, k) => m.set(k, v)); throw e; } } };
  const L = Object.assign(Object.create(M.Clubbaas.prototype), { ctx: { storage: st }, lg: await st.get("liga"), snapMem: new Map([["snap:a", 1]]), snapV: 1 });
  L.laadLiga = async function(){ if (!this.lg) this.lg = await this.ctx.storage.get("liga"); };
  let e = null; try { await L.heel(async () => { L.lg.ronde++; await st.put("liga", L.lg); await st.put("wed:1", 1); throw new Error("storing"); }); } catch (x){ e = x; }
  klopt(e && e.message === "storing", "de storing komt niet bij de klok aan"); klopt(m.get("liga").ronde === 4 && !m.has("wed:1") && L.lg.ronde === 4, "na een storing blijft een halve ronde staan");
  klopt(!L.snapMem && L.snapV === 2, "na een storing blijven oude kopieen in het geheugen");
  await L.heel(async () => { L.lg.ronde++; await st.put("liga", L.lg); }); klopt(m.get("liga").ronde === 5, "een goede ronde wordt niet bewaard"); }
{ const a = bron.slice(bron.indexOf("  async alarmWerk(){"), bron.indexOf("  openMomenten(nu){"));
  for (const f of ["lenteBeurt", "this.spelen", "this.troostSpelen", "this.bekerSpelen", "this.kerstSpelen", "this.superSpelen"]) klopt(a.includes("this.heel(() => " + f + "("), f + " loopt niet via heel()"); }

/* een bod: valt het antwoord weg, dan vraagt de club het na met nog: 1 */
{ const club = Object.create(M.Clubbaas.prototype); let k = []; club.naarLiga = async (p, o) => { k.push(o); if (k.length === 1) throw new Error("weg"); return { ok: true }; };
  const r = await club.bodNaar("bied", { bedrag: 50 }); klopt(r.ok && k.length === 2 && k[1].nog === 1 && !k[0].nog && k[0].bn && k[0].bn === k[1].bn, "een bod zonder antwoord wordt niet nagevraagd");
  club.naarLiga = async () => { throw new Error("weg"); }; klopt((await club.bodNaar("bied", {})).fout, "zonder verbinding geen nette melding"); }
klopt((bron.match(/o\.nog && o\.bn && (x|pu\.bod\[id\])\.bn === o\.bn/g) || []).length === 3, "de liga herkent een bod niet aan zijn kenmerk: dan betaalt een club twee keer");
klopt(/const RIJ = new Set\(\[[^\]]*"\/leesvraag"/.test(bron), "de leesvraag wacht niet op zijn beurt: dan levert hij vaker munten op");

/* geen pass bij een strafschop of directe vrije trap, wel bij een kopgoal uit een vrije trap */
klopt(V.passer({ sh: "pen", asNaam: "A" }) === "" && V.passer({ sh: "vrij", asNaam: "A" }) === "" && V.passer({ sh: "vrij", kop: 1, asNaam: "A" }) === "A" && V.passer({ asNaam: "A" }) === "A" && V.passer({}) === "", "de pass klopt niet");

if (fout.length){ console.log("FOUT\n- " + fout.join("\n- ")); process.exit(1); }
console.log(n + " controles, ook bij storingen gaat het goed"); process.exit(0);
