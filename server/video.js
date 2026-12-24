/* Video: Safari (iPhone, iPad) speelt alleen af als de server om een stuk gevraagd kan worden (Range, 206), en de bestandsopslag
   van Cloudflare stuurt altijd het hele bestand. Hier gaat het stuk eruit, zonder het hele bestand in het geheugen te zetten. */
/* de grootte, voor als de opslag die niet meestuurt: dan hoeft de film niet in het geheugen. test-clubbaas-trailer.mjs kijkt of het klopt */
export const MATEN = { "/leermiddelen/beeld/clubbaas-trailer-liggend.mp4": 12459404, "/leermiddelen/beeld/clubbaas-trailer-staand.mp4": 11450638, "/leermiddelen/beeld/clubbaas-trailer-bord.mp4": 21799870 };
/* wat er gevraagd wordt met Range: null is het hele bestand, { mis } een stuk dat er niet is, anders { van, tot } */
export function bereik(vraag, n){
  const m = /^bytes=(\d*)-(\d*)$/.exec((vraag || "").trim()); if (!m || (!m[1] && !m[2])) return null;
  const van = m[1] ? Number(m[1]) : Math.max(0, n - Number(m[2])), tot = m[1] && m[2] ? Math.min(Number(m[2]), n - 1) : n - 1;
  return van >= n || van > tot ? { mis: true } : { van, tot };
}
export async function videoDeel(req, haal){
  const r = await haal(); if (r.status !== 200 || !r.body) return r;
  const h = new Headers(r.headers); h.set("accept-ranges", "bytes"); h.set("content-type", "video/mp4");
  if (!bereik(req.headers.get("range"), 1)) return new Response(r.body, { status: 200, headers: h });
  let bron = r.body, n = Number(r.headers.get("content-length") || MATEN[new URL(req.url).pathname] || 0);
  if (!n){ const b = await r.arrayBuffer(); n = b.byteLength; bron = new Response(b).body; }
  const { van, tot, mis } = bereik(req.headers.get("range"), n);
  if (mis){ await bron.cancel().catch(() => {}); h.set("content-range", "bytes */" + n); h.delete("content-length"); return new Response(null, { status: 416, headers: h }); }
  h.set("content-range", "bytes " + van + "-" + tot + "/" + n); h.set("content-length", String(tot - van + 1));
  if (req.method === "HEAD"){ await bron.cancel().catch(() => {}); return new Response(null, { status: 206, headers: h }); }
  const lezer = bron.getReader(); let plek = 0;
  const uit = new ReadableStream({
    async pull(c){
      for (;;){
        const { done, value } = await lezer.read(); if (done){ c.close(); return; }
        const a = Math.max(0, van - plek), b = Math.min(value.length, tot + 1 - plek); plek += value.length;
        if (b > a) c.enqueue(value.subarray(a, b));
        if (plek > tot){ c.close(); await lezer.cancel().catch(() => {}); return; }
        if (b > a) return;
      }
    },
    cancel(){ return lezer.cancel().catch(() => {}); }
  });
  /* met een vaste lengte gaat content-length mee; daar rekent Safari op */
  const vast = typeof FixedLengthStream === "undefined" ? uit : uit.pipeThrough(new FixedLengthStream(tot - van + 1));
  return new Response(vast, { status: 206, headers: h });
}
