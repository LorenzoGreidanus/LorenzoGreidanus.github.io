/* Test voor de eigen iconen van update 2.2 (leermiddelen/clubbaas-iconen.js), zonder server en zonder browser:

     node server/test-clubbaas-iconen.mjs

   Loopt na: elke tekening is geldige svg in merkkleuren, een onbekende naam geeft een rustige stip, elke emoji uit het spel heeft een icoon, elke naam
   die het spel opvraagt bestaat, en met 2.2 dicht blijft het oude teken letterlijk staan. Sluit af met code 1 bij een fout. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const map = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "leermiddelen"), bestand = path.join(map, "clubbaas-iconen.js");
const uitSet = { exports: {} }; new Function("window", "module", fs.readFileSync(bestand, "utf8"))({}, uitSet); const C = uitSet.exports; let mis = 0, goed = 0;
const eis = (ok, wat) => { if (ok) goed++; else { mis++; console.log('FOUT  ' + wat); } };
const bytes = fs.statSync(bestand).size, bron = fs.readFileSync(bestand, 'utf8');
eis(bytes <= 40 * 1024, 'hoogstens 40 kB, nu ' + bytes);
/* werkt ook als gewoon script in een pagina, zonder een bestaande CLUBBAAS te wissen */
const w = { CLUBBAAS: { blijft: 1 } }; new Function('window', 'module', bron)(w, undefined);
eis(w.CLUBBAAS.blijft === 1 && typeof w.CLUBBAAS.icoon === 'function' && w.CLUBBAAS.ICOONVAN, 'C.icoon en C.ICOONVAN op window.CLUBBAAS');
/* elk icoon op elke maat: geldige svg, alleen merkkleuren */
const merk = ['#204ECF', '#F26749', '#EA9836', '#14224C', '#FBF6F1', '#83A5F2', '#FCDED6'];
for (const n of C.ICONEN) for (const m of [10, 16, 19, 20, 24, 32, 48, 256]) {
  const s = C.icoon(n, m), open = (s.match(/<path /g) || []).length;
  eis(/^<svg [^>]*>(<path [^>]*\/>)+<\/svg>$/.test(s) && open > 0 && !/NaN|undefined|Infinity/.test(s), n + ' op ' + m + ' is geen nette svg');
  eis((s.match(/#[0-9a-f]{3,6}/gi) || []).every(k => merk.includes(k.toUpperCase())), n + ' heeft een kleur buiten het merk');
  eis(s.includes('width="' + m + '"') && s.includes('aria-hidden="true"') && !s.includes('role='), n + ' op ' + m + ': maat of aria');
}
const l = C.icoon('beker', 24, { label: 'Beker "A" <b>&' });
eis(l.includes('role="img"') && l.includes('aria-label="Beker &quot;A&quot; &lt;b>&amp;"') && !l.includes('aria-hidden'), 'label geeft role img en is veilig');
/* terugval */
const on = C.icoon('onbekend', 24);
for (const x of ['bestaat niet', '', null, undefined, 0, {}, 'constructor', 'toString', '__proto__', '🦄']) {
  let s; try { s = C.icoon(x, 24); } catch (e) { s = e.message; } eis(s === on && !C.heeftIcoon(x), 'terugval bij ' + String(x));
}
eis(C.icoon('beker').includes('width="24"') && C.icoon('beker', 'x').includes('width="24"'), 'zonder maat wordt het 24');
eis(C.icoon('⏱\ufe0f', 24) === C.icoon('⏱', 24), 'emoji met en zonder FE0F');
for (const [e, n] of Object.entries(C.ICOONVAN)) eis(C.ICONEN.includes(n), e + ' wijst naar ' + n);
/* elke emoji en elk los teken uit het spel, ook als \u-code, surrogaatpaar, &#code; of css-content */
const tekst = f => { let t = fs.readFileSync(f, 'utf8').replace(/\\u\{([0-9a-f]+)\}/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/\\u([0-9a-f]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (m, h) => String.fromCodePoint(+h)).replace(/&(times|euro|larr|rarr|uarr|darr|lsaquo|rsaquo);/g, (m, k) => ({ times: '×', euro: '€', larr: '←', rarr: '→', uarr: '↑', darr: '↓', lsaquo: '‹', rsaquo: '›' })[k]);
  if (/\.(css|html)$/.test(f)) t = t.replace(/content:\s*(["'])(.*?)\1/g, (m, q, x) => x.replace(/\\([0-9a-f]{4,6})\s?/gi, (n, h) => String.fromCodePoint(parseInt(h, 16)))); return t; };
/* gewone leestekens: geen icoon */
const lees = new Set([...'·°−–—…“”‘’′″\u00a0\u2060\u200b\u200d\ufe0f©®•½¼¾²³ªº«»¡¿§±\u0300\u036f']); let bestanden = 0; const gezien = new Set();
for (const f of fs.readdirSync(map).filter(x => /^clubbaas.*\.(js|html|css)$/.test(x) && x !== 'clubbaas-iconen.js')) { bestanden++;
  for (const c of tekst(path.join(map, f)).match(/[^\x00-\x7f]/gu) || []) { if (/\p{L}|\p{M}/u.test(c) || lees.has(c) || gezien.has(c)) continue; gezien.add(c); eis(C.heeftIcoon(c), 'geen icoon voor ' + c + ' (U+' + c.codePointAt(0).toString(16) + ') in ' + f); } }
eis(bestanden > 10, 'bestanden gevonden in ' + map);
/* het hulpje: dicht is letterlijk het oude teken, open een icoon, en zonder de set ook het oude teken */
const bron2 = f => fs.readFileSync(path.join(map, f), 'utf8'), spel = bron2('clubbaas.js');
{ const r = (spel.match(/function ic\(oud, naam, maat, o\)\{.*\}/) || [''])[0], maak = (c, open) => new Function('C', 'kan', r + ';return ic')(c, () => open);
  eis(r, 'het hulpje ic staat in clubbaas.js');
  if (r) { eis(maak(C, false)('&#9733;', 'ster', 16) === '&#9733;' && maak({}, true)('&#9733;', 'ster', 16) === '&#9733;', 'dicht of zonder set: het oude teken');
    eis(maak(C, true)('&#9733;', 'ster', 16) === C.icoon('ster', 16) && maak(C, true)('⚽', '', 24) === C.icoon('wedstrijd', 24), 'open: het icoon, met naam of via het teken'); } }
/* elke naam en maat die het spel opvraagt; de lijsten met namen (medailles, tijdlijn, bekers) ook */
let gevraagd = 0; const JS = fs.readdirSync(map).filter(x => /^clubbaas.*\.js$/.test(x) && !/iconen|atelier/.test(x));
for (const f of JS) { const t = bron2(f);
  for (const m of t.matchAll(/\b(?:ic|icoon)\('(?:[^'\\]|\\.)*', '([a-z]+)', (\d+)/g)) { gevraagd++; eis(C.ICONEN.includes(m[1]), f + ' vraagt om ' + m[1] + ', dat icoon is er niet'); eis([16, 20, 24, 32].includes(+m[2]), f + ' vraagt ' + m[1] + ' op ' + m[2] + ' px'); }
  for (const l of t.matchAll(/var (?:PRESTATIEIC|BEKERIC|TLIC) = \{([^}]*)\}/g)) for (const m of l[1].matchAll(/: \[?'([a-z]+)'/g)) { gevraagd++; eis(C.ICONEN.includes(m[1]), f + ' heeft een lijst met ' + m[1] + ', dat icoon is er niet'); }
  eis(!/esc\((?:K\.)?ic\(/.test(t), f + ': de uitkomst van ic gaat door esc'); }
eis(gevraagd > 50, 'genoeg plekken gevonden: ' + gevraagd);
/* een teken dat als icoon in een i, span, s of knop staat, gaat door ic */
for (const f of JS.concat('clubbaas.html', 'clubbaas-updates.html')) { const m = bron2(f).match(/<(?:i|s|span|button)[^<>]*>(?:&#\d{4,6};|\\u2[0-9a-f]{3}|[\u2190-\u27bf]|\p{Extended_Pictographic})/u); eis(!m, f + ': los teken zonder ic: ' + (m && m[0])); }
for (const f of ['clubbaas.html', 'clubbaas-updates.html']) eis(/clubbaas-embleem\.js"><\/script>\s*<script src="clubbaas-iconen\.js"/.test(bron2(f)), f + ' laadt de iconen niet na het embleem');
console.log(goed + ' goed, ' + mis + ' fout; ' + bytes + ' bytes, ' + C.ICONEN.length + ' iconen, ' + gezien.size + ' tekens uit ' + bestanden + ' bestanden');
process.exitCode = mis ? 1 : 0;
