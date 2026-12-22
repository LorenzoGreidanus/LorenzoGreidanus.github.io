/* Clubbaas (update 2.2): 'Speel hem nog 20 keer'. Een Web Worker: speelt een bewaarde wedstrijd opnieuw met een ander zaad, met
   dezelfde invoer, dezelfde motorversie en hetzelfde thuisvoordeel (dat zit al in pf). Rekent een wedstrijd per bericht, zodat de
   pagina op elk moment kan stoppen. Wordt gestart door clubbaas-uitleg.js.
   Erin: { nr, inv: { formatie, tk, zaad, elf, bank, ploeg, verlenging, v } }. Eruit: { nr, s: [thuis, uit] } of { nr, fout }. */
self.window = self;
importScripts('clubbaas-data.js', 'clubbaas-motor.js');
self.onmessage = function(e){
  var d = e.data || {}, m = self.CBMOTOR;
  try {
    if (!m || !d.inv || !(d.inv.v >= m.OUDSTE && d.inv.v <= (m.NIEUWST || m.VERSIE))) throw new Error('motorversie');
    var V = m.wedstrijd(Object.assign({ C: self.CLUBBAAS, clubs: ['', ''] }, d.inv));
    self.postMessage({ nr: d.nr, s: [V.MO.score[0], V.MO.score[1]] });
  } catch (x){ self.postMessage({ nr: d.nr, fout: String(x && x.message || x).slice(0, 80) }); }
};
