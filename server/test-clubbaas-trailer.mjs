/* De trailer van 4 januari 2027: wanneer hij opent, en of de server video in stukken stuurt (nodig voor de iPhone).
   Draaien: node server/test-clubbaas-trailer.mjs */
import { existsSync, statSync, readFileSync } from "node:fs";
import { videoDeel, MATEN } from "./video.js";
globalThis.window = globalThis; await import("../leermiddelen/clubbaas-data.js");
const C = globalThis.CLUBBAAS, fouten = [], klopt = (ok, t) => { if (!ok) fouten.push(t); };
const om = s => Date.parse(s);

klopt(!C.trailerAan(om("2027-01-04T07:59:59+01:00")), "de trailer staat al voor 08.00 uur aan");
klopt(C.trailerAan(om("2027-01-04T08:00:00+01:00")), "de trailer staat om 08.00 uur niet aan");
klopt(C.trailerAan(om("2027-01-08T13:59:00+01:00")) && !C.trailerAan(om("2027-01-08T14:00:00+01:00")), "de trailer stopt niet als het stadion in 3D opengaat");
klopt(C.vakantieVan(C.TRAILER.van - 9 * 3600e3) && !C.vakantieVan(C.TRAILER.van), "4 januari is niet de eerste dag na de vakantie");
["2.0.1", "2.1", "2.2", "2.3", "2.4"].forEach((id, i) => klopt(C.dagVan(C.updateT(id)) === ["2027-01-04", "2027-01-08", "2027-01-12", "2027-03-01", "2027-05-10"][i], "de trailer noemt voor " + id + " een andere dag dan het schema"));
const t = om("2027-01-05T09:00:00+01:00");
C.zetUpdates({ "2.2": { t: om("2027-02-01T00:00:00+01:00") } }); klopt(!C.trailerAan(t), "een verschoven datum houdt de trailer niet tegen");
C.zetUpdates({ "2.1": { uit: 1 } }); klopt(!C.trailerAan(t), "een update die uit staat houdt de trailer niet tegen");
C.zetUpdates({}); klopt(C.trailerAan(t) && C.lenteT("loting") === om("2027-02-19T12:00:00+01:00") && C.LENTE.start === "2027-02-20", "de trailer staat uit, of noemt andere dagen van de Lentebeker");
C.zetUpdates({ lente: { uit: 1 } }); klopt(!C.trailerAan(t), "zonder Lentebeker blijft de trailer staan");
C.zetUpdates({ lente: { loting: om("2027-02-18T12:00:00+01:00") } }); klopt(!C.trailerAan(t), "een verzette loting houdt de trailer niet tegen");
C.zetUpdates({ "2.0.1": { aan: 1 } }); klopt(C.trailerAan(t), "een update die al open is houdt de trailer tegen");
C.zetUpdates({});
/* (v819) de film van seizoen 2: van 22 februari tot en met de eerste schoolweek na de vakantie */
for (const [t2, aan] of [["2027-02-22T07:59:59+01:00", false], ["2027-02-22T08:00:00+01:00", true], ["2027-03-01T08:30:00+01:00", true], ["2027-03-05T16:59:00+01:00", true], ["2027-03-05T17:00:00+01:00", false], ["2027-01-05T09:00:00+01:00", false]]) klopt(C.film2Aan(om(t2)) === aan, t2 + ": de film van seizoen 2 is " + (aan ? "dicht" : "open"));
klopt(!C.vakantieVan(C.FILM2.tot), "de film van seizoen 2 stopt in de vakantie");
{ const f = om("2027-02-23T09:00:00+01:00"); C.zetUpdates({ "2.3": { t: om("2027-03-08T00:00:00+01:00") } }); klopt(!C.film2Aan(f), "een verzet seizoen 2 houdt de film niet tegen"); C.zetUpdates({ "2.3": { uit: 1 } }); klopt(!C.film2Aan(f), "zonder seizoen 2 speelt de film toch"); C.zetUpdates({ lente: { uit: 1 } }); klopt(!C.film2Aan(f), "zonder Lentebeker speelt de film toch"); C.zetUpdates({}); klopt(C.film2Aan(f), "de film van seizoen 2 staat uit"); }
for (const f of ["liggend.jpg", "staand.jpg"]) klopt(existsSync(new URL("../leermiddelen/beeld/clubbaas-seizoen2-" + f, import.meta.url)), "het beginbeeld van seizoen 2 ontbreekt: " + f);
for (const f of ["liggend.mp4", "staand.mp4", "bord.mp4", "liggend.jpg", "staand.jpg"]){
  const u = new URL("../leermiddelen/beeld/clubbaas-trailer-" + f, import.meta.url); klopt(existsSync(u), f + " ontbreekt");
  if (existsSync(u) && /mp4/.test(f)){ klopt(MATEN["/leermiddelen/beeld/clubbaas-trailer-" + f] === statSync(u).size, f + ": MATEN in server/video.js klopt niet meer"); klopt(statSync(u).size < 24e6, f + " is te groot voor Cloudflare"); const b = readFileSync(u); klopt(b.indexOf("moov") < b.indexOf("mdat"), f + " kan niet beginnen voor alles binnen is"); }
}

/* een bestand van 1000 bytes, in brokken van 64: elk stuk moet precies kloppen */
const alles = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
const haal = metLengte => async () => { let i = 0; return new Response(new ReadableStream({ pull(c){ if (i >= 1000) return c.close(); c.enqueue(alles.slice(i, i += 64)); } }), { headers: metLengte ? { "content-length": "1000" } : {} }); };
for (const lengte of [true, false]) for (const [vraag, status, van, tot] of [["", 200, 0, 999], ["bytes=0-1", 206, 0, 1], ["bytes=0-", 206, 0, 999], ["bytes=60-70", 206, 60, 70], ["bytes=128-191", 206, 128, 191], ["bytes=900-5000", 206, 900, 999], ["bytes=-10", 206, 990, 999], ["bytes=999-", 206, 999, 999], ["bytes=1000-", 416], ["bytes=0-1,5-6", 200, 0, 999]]){
  const r = await videoDeel(new Request("https://x/a.mp4", { headers: vraag ? { range: vraag } : {} }), haal(lengte)), b = new Uint8Array(await r.arrayBuffer());
  klopt(r.status === status, vraag + " geeft " + r.status);
  if (status === 416){ klopt(r.headers.get("content-range") === "bytes */1000", vraag + ": verkeerde grootte"); continue; }
  klopt(b.length === tot - van + 1 && b.every((x, i) => x === alles[van + i]), vraag + ": verkeerd stuk (" + b.length + " bytes)");
  if (status === 206) klopt(r.headers.get("content-range") === "bytes " + van + "-" + tot + "/1000" && r.headers.get("content-length") === String(tot - van + 1), vraag + ": verkeerde koppen");
}
if (fouten.length){ console.log("NIET GOED:\n  - " + fouten.join("\n  - ")); process.exit(1); }
console.log("De trailer klopt.");
