/* Kant-en-klare toetsen met getekende figuren, voor in Mijn materiaal.
   Openen met maken.html?klaartoets=<id>: de toets staat dan in de editor en de docent klikt op Bewaren,
   net als bij een kant-en-klare leestoets (leestoets.js). De figuren worden hier getekend als svg en
   gaan als plaatje (afbData) met de vraag mee.

     KLAARTOETS.KLAAR            de toetsen: { naam, vak, modus, items }
     KLAARTOETS.klaar(id)        een verse kopie, elke vraag met zijn figuur als svg in item.svg;
                                 een vraag met rekenstappen is een eigen tabel uit schema.js (dat moet geladen zijn)
     KLAARTOETS.metPlaatjes(m)   belofte: van elke item.svg een plaatje (afbData), zoals in maken-kiezer.js */
var KLAARTOETS = (function(){
  var INKT = '#14224C', VLAK = '#DCE7FB', STEUN = '#F26749';

  /* ---------- tekenen: een figuur op een wit vel van 600 bij 360 ---------- */
  function vel(binnen){
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360" width="600" height="360">' +
      '<rect width="600" height="360" fill="#ffffff"/>' +
      '<g font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" fill="' + INKT + '" stroke-linejoin="round" stroke-linecap="round">' + binnen + '</g></svg>';
  }
  function r(n){ return Math.round(n * 10) / 10; }
  function vorm(punten){ return '<polygon points="' + punten.map(function(p){ return r(p[0]) + ',' + r(p[1]); }).join(' ') + '" fill="' + VLAK + '" stroke="' + INKT + '" stroke-width="4"/>'; }
  function streep(x1, y1, x2, y2){ return '<line x1="' + r(x1) + '" y1="' + r(y1) + '" x2="' + r(x2) + '" y2="' + r(y2) + '" stroke="' + STEUN + '" stroke-width="3" stroke-dasharray="9 8"/>'; }
  /* een tekst met een witte rand eromheen, zodat hij ook op een lijn leesbaar blijft */
  function tekst(x, y, t, anker){ return '<text x="' + r(x) + '" y="' + r(y) + '" text-anchor="' + (anker || 'middle') + '" stroke="#ffffff" stroke-width="7" paint-order="stroke">' + t + '</text>'; }
  /* het teken van een rechte hoek in het punt (x, y); dx en dy zijn 1 of -1: naar welke kant het hoekje wijst */
  function haaks(x, y, dx, dy){ var s = 16; return '<polyline points="' + r(x + dx * s) + ',' + r(y) + ' ' + r(x + dx * s) + ',' + r(y + dy * s) + ' ' + r(x) + ',' + r(y + dy * s) + '" fill="none" stroke="' + INKT + '" stroke-width="2.5"/>'; }
  /* een staande maatlijn met een dwarsstreepje boven en onder */
  function maat(x, y1, y2){ return '<path d="M' + r(x - 8) + ' ' + r(y1) + 'h16M' + r(x - 8) + ' ' + r(y2) + 'h16M' + r(x) + ' ' + r(y1) + 'V' + r(y2) + '" fill="none" stroke="' + INKT + '" stroke-width="2.5"/>'; }
  /* de schaal en de linkerbovenhoek voor een figuur van b bij h (in eenheden), midden op het vel */
  function plek(b, h){ var s = Math.min(400 / b, 230 / h); return { s: s, x: 300 - b * s / 2 + 14, y: 172 - h * s / 2 }; }

  function rechthoek(b, h, eenheid){
    var p = plek(b, h), x = p.x, y = p.y, B = b * p.s, H = h * p.s;
    return vel(vorm([[x, y], [x + B, y], [x + B, y + H], [x, y + H]]) + haaks(x, y + H, 1, -1) +
      tekst(x + B / 2, y + H + 36, b + ' ' + eenheid) + tekst(x - 14, y + H / 2 + 9, h + ' ' + eenheid, 'end'));
  }
  /* een driehoek met de basis onder; top is de plek van de top boven de basis (0 = recht boven de linkerhoek) */
  function driehoek(b, h, top, eenheid){
    var p = plek(b, h), x = p.x, y = p.y, B = b * p.s, H = h * p.s, tx = x + top * p.s, uit = vorm([[x, y + H], [x + B, y + H], [tx, y]]);
    if (top === 0) uit += haaks(x, y + H, 1, -1) + tekst(x - 14, y + H / 2 + 9, h + ' ' + eenheid, 'end');
    else uit += streep(tx, y, tx, y + H) + haaks(tx, y + H, 1, -1) + tekst(tx + 12, y + H / 2 + 14, h + ' ' + eenheid, 'start');
    return vel(uit + tekst(x + B / 2, y + H + 36, b + ' ' + eenheid));
  }
  /* een vlieger: de korte diagonaal d1 ligt, de lange diagonaal d2 staat. De lange diagonaal verdeelt de vlieger in
     twee gelijke driehoeken: de basis is d2, de hoogte de helft van d1.
     deel: 'half' = bij elke driehoek staat de hoogte, anders staat de hele korte diagonaal erbij */
  function vlieger(d1, d2, eenheid, deel){
    var s = Math.min(300 / d1, 280 / d2), cx = 310, y = 180 - d2 * s / 2, B = d1 * s, H = d2 * s, ky = y + H * 0.34;
    var uit = vorm([[cx, y], [cx + B / 2, ky], [cx, y + H], [cx - B / 2, ky]]) +
      streep(cx - B / 2, ky, cx + B / 2, ky) + streep(cx, y, cx, y + H) + haaks(cx, ky, 1, -1) +
      maat(cx - B / 2 - 34, y, y + H) + tekst(cx - B / 2 - 48, y + H / 2 + 9, d2 + ' ' + eenheid, 'end');
    if (deel === 'half') uit += '<g font-size="22">' + tekst(cx - B / 4 - 2, ky + 30, d1 / 2 + ' ' + eenheid) + tekst(cx + B / 4 + 2, ky + 30, d1 / 2 + ' ' + eenheid) + '</g>';
    else uit += tekst(cx + B / 2 + 16, ky + 9, d1 + ' ' + eenheid, 'start');
    return vel(uit);
  }
  /* een recht trapezium: onder is de lange zijde, boven de korte, links staan de rechte hoeken.
     deel: 'alles' = de stippellijn met alle maten, 'lijn' = alleen de stippellijn, '' = geen hulp */
  function trapezium(onder, boven, h, deel, eenheid){
    var p = plek(onder, h), x = p.x, y = p.y, O = onder * p.s, Bv = boven * p.s, H = h * p.s;
    var uit = vorm([[x, y], [x + Bv, y], [x + O, y + H], [x, y + H]]) + haaks(x, y, 1, 1) + haaks(x, y + H, 1, -1);
    if (deel) uit += streep(x + Bv, y, x + Bv, y + H) + haaks(x + Bv, y + H, -1, -1);
    uit += tekst(x + Bv / 2, y - 14, boven + ' ' + eenheid) + tekst(x - 14, y + H / 2 + 9, h + ' ' + eenheid, 'end');
    if (deel === 'alles') uit += tekst(x + Bv / 2, y + H + 36, boven + ' ' + eenheid) + tekst(x + Bv + (O - Bv) / 2, y + H + 36, (onder - boven) + ' ' + eenheid);
    else uit += tekst(x + O / 2, y + H + 36, onder + ' ' + eenheid);
    return vel(uit);
  }

  /* ---------- de vragen ---------- */
  /* een open vraag met een getal als antwoord; de eenheid erachter mag, hoeft niet (met en zonder spatie: de server haalt spaties niet weg) */
  function som(vraag, getal, eenheid, uitleg, svg, punten){
    var e = eenheid, n = String(getal);
    return { vorm: 'open', vraag: vraag + ' Geef alleen het getal.', antwoorden: [n, n + ' ' + e + '2', n + e + '2', n + ' ' + e + '²', n + e + '²', n + ' ' + e + '^2', n + ' vierkante ' + (e === 'm' ? 'meter' : 'centimeter')], uitleg: uitleg, punten: punten || 1, svg: svg };
  }
  /* een vraag met rekenstappen: een eigen tabel (schema.js) met in elke rij een stap en een vakje voor de uitkomst.
     stappen: [['wat je uitrekent', uitkomst], ...]; elk goed vakje telt even zwaar, op papier staan de vakjes leeg */
  function stappen(vraag, rijen, uitleg, svg){
    return { vorm: 'schema', soort: 'tabel', vraag: vraag + ' Vul de rekenstappen in.', bron: rijen.map(function(x){ return x[0] + ' | [' + x[1] + ']'; }).join('\n'), uitleg: uitleg, punten: rijen.length, svg: svg };
  }
  function driehoekStappen(vraag, b, h, top, uitleg){ return stappen(vraag, [['basis × hoogte =', b * h], ['de uitkomst : 2 =', b * h / 2]], uitleg, driehoek(b, h, top, 'cm')); }
  /* een vlieger in twee gelijke driehoeken; half: de hoogte van een driehoek staat al in de figuur */
  function vliegerStappen(vraag, d1, d2, half){
    var h = d1 / 2, een = d2 * h / 2, rijen = [['oppervlakte van één driehoek =', een], ['oppervlakte van de vlieger =', een * 2]];
    if (!half) rijen.unshift(['hoogte van één driehoek =', h]);
    return stappen(vraag, rijen, (half ? '' : 'De hoogte van één driehoek is de helft van ' + d1 + ': ' + h + ' cm. ') + 'Eén driehoek: ' + d2 + ' × ' + h + ' : 2 = ' + een + ' cm². Twee driehoeken: ' + een + ' + ' + een + ' = ' + een * 2 + ' cm².', vlieger(d1, d2, 'cm', half ? 'half' : ''));
  }
  var KLAAR = {};
  KLAAR['oppervlakte-bb'] = {
    naam: 'Toets wiskunde: oppervlakte van vlakke figuren (vmbo-bb)', vak: 'wis', modus: 'toets',
    items: [
      som('Hoeveel cm² is de oppervlakte van deze rechthoek?', 40, 'cm', 'Oppervlakte rechthoek = lengte × breedte. 8 × 5 = 40 cm².', rechthoek(8, 5, 'cm')),
      som('Dit is een vierkant. Hoeveel cm² is de oppervlakte?', 36, 'cm', 'Een vierkant is een rechthoek met vier even lange zijden. 6 × 6 = 36 cm².', rechthoek(6, 6, 'cm')),
      som('Een tuin is 12 meter lang en 7 meter breed. Hoeveel m² is de oppervlakte van de tuin?', 84, 'm', 'Oppervlakte rechthoek = lengte × breedte. 12 × 7 = 84 m².', rechthoek(12, 7, 'm')),
      driehoekStappen('Reken de oppervlakte van deze driehoek uit.', 6, 4, 0, 'Oppervlakte driehoek = basis × hoogte : 2. 6 × 4 = 24 en 24 : 2 = 12 cm².'),
      driehoekStappen('De stippellijn is de hoogte van de driehoek. Reken de oppervlakte van deze driehoek uit.', 10, 6, 4, 'Oppervlakte driehoek = basis × hoogte : 2. 10 × 6 = 60 en 60 : 2 = 30 cm².'),
      { vorm: 'mk', vraag: 'Welke berekening hoort bij de oppervlakte van deze driehoek?', goed: '9 × 4 : 2', fout: ['9 × 4', '9 + 4', '9 + 4 : 2'],
        uitleg: 'Oppervlakte driehoek = basis × hoogte : 2. Dus 9 × 4 : 2. Dat is 18 cm².', punten: 1, svg: driehoek(9, 4, 0, 'cm') },
      vliegerStappen('De lange stippellijn verdeelt de vlieger in twee gelijke driehoeken. Reken de oppervlakte van de vlieger uit.', 8, 10, true),
      vliegerStappen('Verdeel de vlieger in twee gelijke driehoeken. Reken de oppervlakte van de vlieger uit.', 10, 12, false),
      vliegerStappen('Sem maakt een vlieger van papier. De diagonalen zijn 40 cm en 60 cm. Verdeel de vlieger in twee gelijke driehoeken. Hoeveel cm² papier heeft Sem nodig?', 40, 60, false),
      stappen('Dit trapezium is verdeeld in een rechthoek en een driehoek. Reken de oppervlakte van het hele trapezium uit.',
        [['oppervlakte rechthoek =', 24], ['oppervlakte driehoek =', 6], ['samen =', 30]],
        'Rechthoek: 6 × 4 = 24 cm². Driehoek: 3 × 4 : 2 = 6 cm². Samen: 24 + 6 = 30 cm².', trapezium(9, 6, 4, 'alles', 'cm')),
      stappen('Het trapezium is verdeeld in een rechthoek en een driehoek. Reken de oppervlakte van het hele trapezium uit.',
        [['oppervlakte rechthoek =', 30], ['basis van de driehoek =', 4], ['oppervlakte driehoek =', 10], ['samen =', 40]],
        'Rechthoek: 6 × 5 = 30 cm². De basis van de driehoek is 10 − 6 = 4 cm. Driehoek: 4 × 5 : 2 = 10 cm². Samen: 30 + 10 = 40 cm².', trapezium(10, 6, 5, 'lijn', 'cm')),
      stappen('Verdeel dit trapezium zelf in een rechthoek en een driehoek. Reken de oppervlakte van het hele trapezium uit.',
        [['oppervlakte rechthoek =', 48], ['basis van de driehoek =', 4], ['oppervlakte driehoek =', 12], ['samen =', 60]],
        'Rechthoek: 8 × 6 = 48 cm². De basis van de driehoek is 12 − 8 = 4 cm. Driehoek: 4 × 6 : 2 = 12 cm². Samen: 48 + 12 = 60 cm².', trapezium(12, 8, 6, '', 'cm'))
    ]
  };

  /* een verse kopie; van een vraag met rekenstappen maakt schema.js hier de tabel (kop en rijen) */
  function klaar(id){
    var k = KLAAR[id]; if (!k) return null;
    k = JSON.parse(JSON.stringify(k));
    k.items = k.items.map(function(it){
      if (it.vorm !== 'schema') return it;
      var b = window.SCHEMA ? SCHEMA.bouw('tabel', it.bron, {}) : { fout: 1 };
      if (b.fout) return null;
      it.kop = b.kop; it.rijen = b.rijen; return it;
    }).filter(Boolean);
    return k;
  }
  function metPlaatjes(m){
    return Promise.all(m.items.map(function(it){
      var svg = it.svg; delete it.svg;
      if (!svg || !window.KIEZER || !KIEZER.plaatje) return null;
      return KIEZER.plaatje({ svg: svg }).then(function(data){ it.afbData = data; }, function(){});
    })).then(function(){ return m; });
  }
  return { KLAAR: KLAAR, klaar: klaar, metPlaatjes: metPlaatjes };
})();
