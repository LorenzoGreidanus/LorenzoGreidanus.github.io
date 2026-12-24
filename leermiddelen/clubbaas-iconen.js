/* Clubbaas-iconen: eigen set, vlakke merkkleur met een gelijkmatige inktlijn.
   C.icoon(naam, maat, { label, klasse })  geeft svg als tekst. Zonder label is het versiering (aria-hidden), met label een plaatje (role img).
     naam mag ook een emoji zijn. Een onbekende naam geeft een rustige stip en nooit een fout.
   C.ICOONVAN      van emoji of los teken naar naam     C.ICONEN   alle namen     C.heeftIcoon(naam)
   Elk icoon heeft twee tekeningen: raster 24 (vanaf 20 px) en raster 16 (tot en met 19 px, lijn 1, minder onderdelen).
   Op 20 tot en met 32 px schuiven rechte randen (coordinaten op een halve) naar een hele pixel, zodat ze ook op een gewoon scherm scherp zijn.
   Kleuren: --ic1 en --ic2 de vlakken, --ic3 het lichte vlak, --icl de lijn, --icr de rand om het icoon op een donkere ondergrond.
     Klasse ic-opdonker: op blauw of inkt, met lichte rand (gaat vanzelf aan bij data-theme=dark, en bij een donker systeem zonder data-theme=light). Klasse ic-oplicht zet dat binnen een licht vlak weer uit.
     Klasse ic-effen: alles in currentColor, voor menu's en knoppen; zet --ic-vlak op de kleur van de achtergrond. */
(function (w) {
  var C = w.CLUBBAAS = w.CLUBBAAS || {};
  var KL = { b: '#204ECF', k: '#F26749', a: '#EA9836', i: '#14224C', c: '#FBF6F1', l: '#83A5F2', r: '#FCDED6' };
  /* tekening: [kleuren, raster 24, raster 16]. Onderdelen gescheiden door |, het eerste teken zegt wat het is:
     1 2 3 vlak met lijn, 4 5 6 hetzelfde vlak zonder lijn, e f vlak 1 of 3 zonder lijn dat in één kleur leeg blijft, 0 inktvlak binnenin, 9 inktvlak aan de buitenkant, - dunne lijn erin, ~ buitenlijn, = dikke lijn, + glans, 7 8 dikke lijn in kleur 1 of 3, c en d vlak en lijn in currentColor. Een lijn met = of ~ krijgt op donker zelf een lichte rand.
     * en ^ los lijntje of blokje dat op donker creme wordt, ? alleen vanaf 24 px, ! alleen onder 24 px.
     Eigen opdrachten: O cx cy r (cirkel), B x1 y1 x2 y2 [r] (blok), S cx cy r [punten verhouding] (ster), G cx cy r (tandwiel). */
  var SHIRT = '1M8.5 2.5L2.5 5.5L4.5 11L6.5 10V20.5H17.5V10L19.5 11L21.5 5.5L15.5 2.5C15 5.5 9 5.5 8.5 2.5Z';
  var T = {
    wedstrijd: ['c', '3O12 12 9.5|0m12 8l4 3-1.5 4.5h-5L8 11zm-3-5.5h6l-3 3zm10.5 4l2 6-3.5-2.5zm.5 11.5l-5 3 .5-4zm-16 0l5 3-.5-4zm.5-11.5l-2 6 3.5-2.5z|-m12 5v3m6 2l-2 1m-1 7l-.5-2.5m-5.5 2.500l.5-2.500m-3.5-6l2 1', '3O8 8 6.5|0M8 5L10.5 7L9.5 10H6.5L5.5 7ZM6 2H10L8 3.5ZM13 4.5L14.5 8L12.5 7ZM3 4.5L1.5 8L3.5 7ZM12.5 12L9.5 14.5L10 12ZM3.5 12L6.5 14.5L6 12Z'],
    beker: ['a', '1M6.5 4.5H2.5V6A5 5 0 0 0 7.5 11Z|1M17.5 4.5H21.5V6A5 5 0 0 1 16.5 11Z|1M10.5 14V18.5H13.5V14Z|1M6.5 2.5H17.5V9A5.5 5.5 0 0 1 6.5 9Z|1B7.5 18.5 16.5 21.5|+M9 5V9', '1M4.5 3.5H1.5V4.5A3.5 3.5 0 0 0 5 8Z|1M11.5 3.5H14.5V4.5A3.5 3.5 0 0 1 11 8Z|9B7 9 9 12.5|1M4.5 1.5H11.5V6A3.5 3.5 0 0 1 4.5 6Z|1B4.5 12.5 11.5 14.5'],
    supercup: ['l', '1M10.5 14V18.5H13.5V14Z|1M3.5 2.5H20.5V7A8.5 8.5 0 0 1 3.5 7Z|1B7.5 18.5 16.5 21.5|6S12 8.5 5', '9B7 9 9 12.5|1M2.5 1.5H13.5V4.5A5.5 5.5 0 0 1 2.5 4.5Z|1B4.5 12.5 11.5 14.5|6S8 5.5 3.5'],
    lentebeker: ['ark', '=M6 9H4.5A2 2 0 0 0 4.500 13H7|=M18 9H19.5A2 2 0 0 1 19.500 13H17|1M10.5 15.5V18.5H13.5V15.5Z|1M12 16.5C7.5 16 5 12.500 5 7.500L4.500 3.500C7 4 8.500 5 9.500 6.500L12 2.500L14.500 6.500C15.500 5 17 4 19.500 3.500L19 7.500C19 12.500 16.500 16 12 16.500Z|5M12 16C10 13.500 9.500 10 12 6.500C14.500 10 14 13.500 12 16Z|-M9.500 6.500C8.800 10 9.500 14 12 16.500C14.500 14 15.200 10 14.500 6.500|1B7.5 18.5 16.5 21.5', '1M7 10.5V12.500H9V10.500Z|1M8 11C5 10.500 3.500 8.500 3.500 5.500L3 2.500C4.500 2.800 5.500 3.500 6.200 4.500L8 1.500L9.800 4.500C10.500 3.500 11.500 2.800 13 2.500L12.500 5.500C12.500 8.500 11 10.500 8 11Z|5M8 10.500C6.700 8.500 6.700 6.500 8 4.500C9.300 6.500 9.300 8.500 8 10.500Z|1B4.5 12.5 11.5 14.5'],
    kerstbeker: ['ak', '1M7 11.5H3.5V12A4 4 0 0 0 8.5 15.5Z|1M17 11.5H20.5V12A4 4 0 0 1 15.5 15.5Z|1M10.5 16V18.5H13.5V16Z|1M6.5 10.5H17.5V12A5.5 5 0 0 1 6.5 12Z|1B7.5 18.5 16.5 21.5|2M7.5 7.5L10.5 3.5C12.5 1.5 17 2 19 6L15.5 5.5L16.5 7.5Z|3B5.5 7.5 18.5 10.5 1|3O19.5 6 2', '1M5 8.5H2.5V9A3 3 0 0 0 5.5 11Z|1M11 8.5H13.5V9A3 3 0 0 1 10.5 11Z|9B7 11 9 13|1M4.5 7.5H11.5V8.5A3.5 3 0 0 1 4.5 8.5Z|1B4.5 12.5 11.5 14.5|2M4.5 5.5L7 2C8.5 1 11 1.5 12 3.5L10.5 5.5Z|3B3.5 5.5 12.5 7.5|3B11.5 2.5 13.5 4.5'],
    transfermarkt: ['lk', SHIRT + '|+M9 8.5V13|2M10.5 15.5H14.5V12L21.5 17L14.5 22V18.5H10.5Z', '1M5.5 1.5L1.5 3.5L2.5 7.5L4.5 6.5V12.5H10.5V6.5L12.5 7.5L13.5 3.5L9.5 1.5C9 3.5 6 3.5 5.5 1.5Z|2M7.5 9.5H10.5V7.5L14.5 11L10.5 14.5V12.5H7.5Z'],
    shirt: ['lc', SHIRT + '|2B6.5 11.5 17.5 15.5|+M9 6V9', '1M5.5 1.5L1.5 3.5L2.5 7.5L4.5 6.5V14.5H11.5V6.5L13.5 7.5L14.5 3.5L10.5 1.5C10 3.5 6 3.5 5.5 1.5Z|2B4.5 8.5 11.5 11.5'],
    veiling: ['akr', '3m12.5 10.500l9 9-2 2-9-9z|1m8 5l5 5-3 3-5-5z|1m10 2l6 6-2.5 2.5-6-6z|1m4.5 7.500l6 6-2.5 2.5-6-6z|2B2.5 18.5 13.5 21.5', '3m9.5 7.500l5 5-2 2-5-5z|1m6.5 1.500l4 4-5 5-4-4z|2B1.5 12.5 9.5 14.5'],
    prijskaart: ['k', '1M2.5 2.5H12L21.5 12L12 21.5L2.5 12Z|3O7.5 7.5 2|-m11 14.500l3.5-3.5', '1M1.5 1.5H8L14.5 8L8 14.5L1.5 8Z|6O5 5 1.5'],
    pupil: ['kl', '2M6.5 12V21.5L9 19.5L11.5 21.5V12Z|2M12.5 12V21.5L15 19.5L17.5 21.5V12Z|1O12 9 6.5|6S12 9 4.5', '2M4.5 8V14.5L6 13L7.5 14.5V8Z|2M8.5 8V14.5L10 13L11.5 14.5V8Z|1O8 6 4.5|6S8 6 3.5'],
    oefenen: ['k', '1M10.5 2.5H13.5L18.5 18.5H5.5Z|3M9 7.5H15L16.5 12.5H7.5Z|1B3.5 18.5 20.5 21.5', '1M6.5 1.5H9.5L12.5 11.5H3.5Z|3M5.5 5.5H10.5L11.5 8.5H4.5Z|1B2.5 11.5 13.5 14.5'],
    playoffs: ['al', '1M2.5 21.5V17.5H8.5V13.5H14.5V8.5H21.5V21.5Z|2M5.5 14V8.5H2.5L7 2.5L11.5 8.5H8.5V14Z', '1M1.5 14.5V11.5H5.5V8.5H9.5V5.5H14.5V14.5Z|2M3.5 9.5V5.5H1.5L5 1.5L8.5 5.5H6.5V9.5Z'],
    gesprek: ['lk', '2M9.5 2.5H21.5V11.5H19.5V15.5L15.5 11.5H9.5Z|1M2.5 7.5H15.5V17.5H9.5L5.5 21.5V17.5H2.5Z|-M5.5 11.5H12.5M5.5 14.5H9.5', '2M6.5 1.5H14.5V7.5H13.5V10.5L10.5 7.5H6.5Z|1M1.5 5.5H10.5V11.5H6.5L3.5 14.5V11.5H1.5Z|-M3.5 7.5H8.5M3.5 9.5H6.5'],
    blessure: ['r', '1m3.5 14.500l11-11a4 4 0 0 1 6 6l-11 11a4 4 0 0 1-6-6z|3m6.5 11.500l5-5 6 6-5 5z|?0O12 9.5 1|?0O9.5 12 1|?0O14.5 12 1|?0O12 14.5 1|!0O12 12 1.5', '1m2.5 9.500l7-7a2.5 2.5 0 0 1 4 4l-7 7a2.5 2.5 0 0 1-4-4z|3m4.5 7.500l3-3 4 4-3 3z|0B7 7 9 9'],
    medisch: ['ck', '~M8.5 6.5V3.5H15.5V6.5|1B2.5 6.5 21.5 20.5 1.5|5M10.5 9.5H13.5V12H16V15H13.5V17.5H10.5V15H8V12H10.5Z', '~M5.5 3.5V1.5H10.5V3.5|1B1.5 3.5 14.5 13.5|5M7 5H9V7.5H11.5V9.5H9V12H7V9.5H4.5V7.5H7Z'],
    bouwen: ['a', '1M3.5 16.5V13A7.5 8 0 0 1 18.5 13V16.5Z|1M8.5 12.5V5A2.5 1.5 0 0 1 13.5 5V12.5Z|1M2.5 16.5H18.5L21.5 18V20.5H2.5Z|+M6 13V11.5', '1M2.5 10.5V8A5 5.5 0 0 1 12.5 8V10.5Z|-M5.5 3.5V7.5M9.5 3.5V7.5|1M1.5 10.5H14.5V13.5H1.5Z'],
    vakantie: ['a', '*M12 2V3M12 21V22M2 12H3M21 12H22M5 5L5.5 5.5M18.5 18.5L19 19M19 5L18.5 5.5M5 19L5.5 18.5|1O12 12 5.5', '^M7 1H9V3H7ZM7 13H9V15H7ZM1 7H3V9H1ZM13 7H15V9H13ZM2.5 4L4 2.500L4.5 4L4 4.500ZM12 2.500L13.5 4L12 4.500L11.5 4ZM4 13.500L2.5 12L4 11.500L4.5 12ZM12 13.500L13.5 12L12 11.500L11.5 12Z|1O8 8 3.5'],
    seizoen: ['kl', '1M7.5 3.5H20.5L17 8L20.5 12.5H7.5Z|3B5.5 2.5 8.5 19.5|2B3.5 18.5 10.5 21.5 1', '1M4.5 2.5H13.5L11.5 5.5L13.5 8.5H4.5Z|9B3 1 5 13|2B1.5 12.5 6.5 14.5'],
    update: ['ka', '1M7.5 11.5L3.5 15.5V19.5L7.5 17Z|1M16.5 11.5L20.5 15.5V19.5L16.5 17Z|2M9.5 16.5H14.5L12 22Z|3M12 2.5C15.5 5 16.5 9 16.5 12.5V16.5H7.5V12.5C7.5 9 8.5 5 12 2.5Z|0O12 10 2', '1M5.5 7.5L2.5 10.5V13L5.5 11.5Z|1M10.5 7.5L13.5 10.5V13L10.5 11.5Z|2M6.5 11.5H9.5L8 14.5Z|3M8 1.5C10.5 3.5 10.5 6 10.5 8V11.5H5.5V8C5.5 6 5.5 3.5 8 1.5Z|0B7 6 9 8'],
    vragen: ['l', '1M5.5 8.5A6.5 6 0 0 1 18.5 8.5C18.5 12 14.5 12.5 14.5 15.5H9.5C9.5 11.5 13.5 11 13.5 8.5A1.5 1.5 0 0 0 10.5 8.5Z|1B9.5 18 14.5 21.5', '1M3.5 5.5A4.5 4 0 0 1 12.5 5.5C12.5 8 9.5 8 9.5 10.5H6.5C6.5 7.5 9.5 7 9.5 5.5A1.5 1.5 0 0 0 6.5 5.5Z|1B6.5 12.5 9.5 14.5'],
    talent: ['lk', '=M12 10V16|1M12 13C12 8 8.5 6.5 2.5 6.5C2.5 11.5 6 13.5 12 13Z|1M12 10C12 5 15.5 2.5 21.5 2.5C21.5 8 18 10.5 12 10Z|2M6.5 16.5H17.5L15.5 21.5H8.5Z', '=M8 6V10|1M8 8.5C8 5.5 5 4.5 1.5 4.5C1.5 7.5 4 9 8 8.5Z|1M8 6.5C8 3.5 10.5 1.5 14.5 1.5C14.5 5 12 7 8 6.5Z|2M4.5 10.5H11.5L10.5 14.5H5.5Z'],
    academie: ['la', '1M6.5 10V17C9 19.5 15 19.5 17.5 17V10Z|1M2.5 9L12 4L21.5 9L12 14Z|~M20.5 9.5V15|2O20.5 16.5 1.5', '1M4.5 7V12C6 13.5 10 13.5 11.5 12V7Z|1M1.5 6L8 2.5L14.5 6L8 9.5Z|=M14 6.5V11'],
    megafoon: ['kc', '2M4.5 14.5H9.5V21.5H6Z|2B2.5 8.5 9.5 14.5 1|1M9.5 8.5L18.5 3.5V19.5L9.5 14.5Z|*M21.5 9.5V13.5', '2M3.5 9.5H6.5V14.5H4.5Z|2B1.5 5.5 6.5 9.5|1M6.5 5.5L12.5 2.5V12.5L6.5 9.5Z|^B14 6 15 9'],
    topper: ['ak', '1M2.5 6.5L7.5 11L12 3.5L16.5 11L21.5 6.5L19.5 17.5H4.5Z|2B4.5 16.5 19.5 20.5', '1M1.5 4.5L5 7.5L8 2.5L11 7.5L14.5 4.5L13.5 11.5H2.5Z|2B2.5 10.5 13.5 13.5'],
    doel: ['k', '1O12 12 9.5|6O12 12 6.5|eO12 12 4|6O12 12 1.5', '1O8 8 6.5|6O8 8 4.5|eO8 8 2.5'],
    kompas: ['lk', '1O12 12 9.5|fO12 12 7|5M17 7L13.5 13.5L10.5 10.5Z|0M7 17L10.5 10.5L13.5 13.5Z', '3O8 8 6.5|5M11.5 4.5L9.5 9.5L6.5 6.5Z|0M4.5 11.5L6.5 6.5L9.5 9.5Z'],
    krant: ['cl', '1M17.5 8.5H21.5V18.5A2 2 0 0 1 17.5 18.5Z|1M2.5 3.5H17.5V18.5A2 2 0 0 0 19.5 20.5H4.5A2 2 0 0 1 2.5 18.5Z|0B5 6 15 9|2B5.5 11.5 9.5 16.5|-M12.5 12.5H14.5M12.5 15.5H14.5', '1M11.5 5.5H14.5V13.5H11.5Z|1B1.5 2.5 11.5 13.5|0B3 4 10 6|5B3 8 6 12|-M7.5 8.5H9.5M7.5 10.5H9.5'],
    agenda: ['k', '3B2.5 4.5 21.5 21.5 1.5|1B2.5 4.5 21.5 9.5 1|=M7.5 2.5V5.5M16.5 2.5V5.5|0B6 12 9 15|4B14 15 18 19', '3B1.5 2.5 14.5 14.5|1B1.5 2.5 14.5 6.5|=M4.5 1.5V3.5M11.5 1.5V3.5|4B9 9 12 12|0B4 9 6 11'],
    ster: ['a', '4S12 13 10|~S12 13 10', '4S8 8.5 7|~S8 8.5 7'],
    sterleeg: ['c', '3S12 13 10', '3S8 8.5 7'],
    groei: ['k', '3B2.5 3.5 21.5 20.5 1.5|7M6 16L10 12L13 14.5L17 9|4M13 7H18.5V12.5Z', '3B1.5 2.5 14.5 13.5|7M4 10.5L6.5 8L8.5 9.5L11 6.5|4M8.5 4.5H12.5V8.5Z'],
    cijfers: ['la', '1B2.5 11.5 7.5 21.5|2B9.5 2.5 14.5 21.5|1B16.5 7.5 21.5 21.5', '1B1.5 8.5 4.5 14.5|2B6.5 1.5 9.5 14.5|1B11.5 5.5 14.5 14.5'],
    stadion: ['lk', '*M12 8V2.5|?2M12.5 2.5H18.5L16.5 4.5L18.5 6.5H12.5Z|!5B12.5 2 19 7|1M2.5 11.5V17C2.5 21.5 21.5 21.5 21.5 17V11.5Z|3M2.5 11.5A9.5 4 0 0 1 21.5 11.5A9.5 4 0 0 1 2.5 11.5Z|0M7 11.5A5 1.5 0 0 1 17 11.5A5 1.5 0 0 1 7 11.5Z|-M7.5 17V19M12 17.500V19.500M16.5 17V19', '^B7 1 8 6|5B8 1 13 4|1M1.5 8.5V11.5C1.5 14.5 14.5 14.5 14.5 11.5V8.5Z|3M1.5 8.5A6.5 2.5 0 0 1 14.5 8.5A6.5 2.5 0 0 1 1.5 8.5Z|0B5 8 11 9'],
    boek: ['k', '3M11.5 6C9 4.5 6 4.5 2.5 4.5V18.5C6 18.5 9 18.5 11.5 20.5Z|3M12.5 6C15 4.5 18 4.5 21.5 4.5V18.5C18 18.5 15 18.5 12.5 20.5Z|1M15.5 4.5H19.5V13.5L17.5 11.5L15.5 13.5Z|-M5.5 9.5L8.5 10M5.5 13L8.5 13.5', '3M7.5 3.5C6 2.5 4 2.5 1.5 2.5V12.5C4 12.5 6 12.5 7.5 13.5Z|3M8.5 3.5C10 2.5 12 2.5 14.5 2.5V12.5C12 12.5 10 12.5 8.5 13.5Z|4M10 3H13V9L11.5 7.500L10 9Z'],
    rivaal: ['kl', '1M2.5 5.5H11.5V12C11.5 16 9.5 18.5 7 20.5C4.5 18.5 2.5 16 2.5 12Z|2M12.5 5.5H21.5V12C21.5 16 19.5 18.5 17 20.5C14.5 18.5 12.5 16 12.5 12Z|3M13.5 2.5L8.5 12.5H11.5L10.5 20.5L15.5 9.5H12.5Z', '1M1.5 2.5H7.5V8C7.5 10.5 6.5 12 4.5 13.5C2.5 12 1.5 10.5 1.5 8Z|2M8.5 2.5H14.5V8C14.5 10.5 13.5 12 11.5 13.5C9.5 12 8.5 10.5 8.5 8Z'],
    verf: ['kl', '3M12 3.5C6 3.5 2.5 7.5 2.5 12C2.5 17 6.5 20.5 11 20.5C14 20.5 12.5 17.5 13.5 16C14.5 14.5 21.5 17 21.5 11.5C21.5 7 17 3.5 12 3.5Z|4O7 11 1.5|5O11 7.5 1.5|0O16 9 1.5|4O8 15.5 1.5', '3M8 2.5C4 2.5 1.5 5 1.5 8C1.5 11.5 4 13.5 7.5 13.5C9.5 13.5 8 11.5 9 10.5C10 9.5 14.5 11.5 14.5 7.5C14.5 4.5 11.5 2.5 8 2.5Z|4B4 6 6 8|5B7 4 9 6|0B11 6 13 8'],
    klok: ['ck', '2B9.5 2.5 14.5 5.5|=M18 7.5L19.5 6|1O12 13.5 8|=M12 9.5V13.5L15 15.5', '9B6 1 10 3|1O8 9 5.5|-M7.5 5.5V9.5H10.5'],
    bliksem: ['a', '1M13.5 2.5L4.5 13.5H10.5L8.5 21.5L19.5 9.5H13L15.5 2.5Z', '1M8.5 1.5L2.5 8.5H6.5L5 14.5L13.5 6.5H9L10.5 1.5Z'],
    telefoon: ['lc', '2B5.5 2.5 18.5 21.5 2|1B5.5 5.5 18.5 17.5|0O12 19.5 1', '2B3.5 1.5 12.5 14.5 1|1B3.5 3.5 12.5 11.5|0B7 12.5 9 13.5'],
    tv: ['l', '*M8.5 3L12 6.5L15.5 3|=M7.5 19V21M16.5 19V21|1B2.5 6.5 21.5 18.5 1.5|3M10.5 9.5L15.5 12.5L10.5 15.5Z', '*M5.5 2L8 4.5L10.5 2|~M4.5 13V14.5M11.5 13V14.5|1B1.5 4.5 14.5 12.5|0M6.5 6L10.5 8.5L6.5 11Z'],
    muziek: ['k', '=M9 7V18M20 4V15.5|1M8.5 5.5L20.5 2.5V6.5L8.5 9.5Z|1O6 18 3.5|1O17 15.5 3.5', '=M6 4V12M13 3V10|1M5.5 3.5L13.5 1.5V4.5L5.5 6.5Z|1O4 12 2.5|1O11 10 2.5'],
    schild: ['lc', '1M3.5 3.5H20.5V11C20.5 16.5 17 20 12 21.5C7 20 3.5 16.5 3.5 11Z|2M12 3.5H20.5V11C20.5 16.5 17 20 12 21.5Z|+M6 6.5V11', '1M2.5 1.5H13.5V7.5C13.5 11 11.5 13.5 8 14.5C4.5 13.5 2.5 11 2.5 7.5Z|2M7.5 1.5H13.5V7.5C13.5 11 11.5 13.5 7.5 14.5Z'],
    camera: ['lk', '2M15.5 10.5L21.5 6.5V17.5L15.5 13.5Z|1B2.5 5.5 16.5 18.5 1.5|3O9.5 12 3.5', '2M10.5 7.5L14.5 4.5V11.5L10.5 8.5Z|1B1.5 3.5 11.5 12.5|6O6 8 2'],
    foto: ['l', '1M2.5 7.5H7L9 4.5H15L17 7.5H21.5V19.5H2.5Z|3O12 13 4.5|0O12 13 2', '1M1.5 4.5H4.5L5.5 2.5H10.5L11.5 4.5H14.5V13.5H1.5Z|3O8 9 3.5|0B7 8 9 10'],
    huis: ['kl', '3B4.5 9.5 19.5 21.5|2B9.5 13.5 14.5 21.5|1M12 2.5L21.5 11.5H2.5Z', '3B3.5 6.5 12.5 14.5|2B6.5 9.5 9.5 14.5|1M8 1.5L14.5 7.5H1.5Z'],
    film: ['kc', '2B2.5 10.5 21.5 21.5|1M3 10L2 6L20 2L21 6Z|-M8.5 5L10.5 8M14.5 3.500L16.5 6.5|0M10 13L15.5 16L10 19Z', '2B1.5 6.5 14.5 13.5|1M2 6L1.5 4L13 1.500L14 3.500Z|0M6.5 8L10 10L6.5 12Z'],
    puzzel: ['l', '1M3.5 8.5H7.5A3 3 0 1 1 12.5 8.5H16.5V12.5A3 3 0 1 1 16.5 17.5V21.5H3.5V17.5A3 3 0 1 0 3.5 12.5Z', '1M2.5 5.5H4.5A2 2 0 1 1 7.5 5.5H10.5V7.5A2 2 0 1 1 10.5 10.5V13.5H2.5Z'],
    idee: ['ac', '1M8.5 16.5C8.5 13.5 5.5 12.5 5.5 9A6.5 6.5 0 0 1 18.5 9C18.5 12.5 15.5 13.5 15.5 16.5Z|2B8.5 16.5 15.5 21.5 1|-M9 19H15|+M8.5 9A3.5 3.5 0 0 1 11 5.5', '1M5.5 10.5C5.5 8.5 3.5 8 3.5 5.5A4.5 4 0 0 1 12.5 5.5C12.5 8 10.5 8.5 10.5 10.5Z|2B5.5 10.5 10.5 14.5|-M6 12.5H10'],
    munten: ['a', '1O16 8 5.5|1O9.5 14.5 7|0B8 12 11 17', '1O10.5 5.5 4|1O6 9.5 4.5|0B5 7 7 12'],
    kaart: ['ak', '2M11.5 2.5H20.5V16.5H11.5Z|1B3.5 6.5 13.5 21.5 1|+M6.5 9.5V13', '2B7.5 1.5 13.5 10.5|1B2.5 4.5 9.5 14.5'],
    geschorst: ['k', '1B5.5 2.5 18.5 21.5 1.5|8M9.5 9.5L14.5 14.5M14.5 9.5L9.5 14.5', '1B3.5 1.5 12.5 14.5|8M6.5 6.5L9.5 9.5M9.5 6.5L6.5 9.5'],
    pen: ['ak', '1m16.5 2.500l5 5-12 12-5-5z|2m16.5 2.500l5 5-3 3-5-5z|3m4.5 14.500l5 5-7 2z|0m3.5 18l2.5 2.5-3.5 1z', '1m11.5 1.500l3 3-8.5 8.5-3-3z|2m11.5 1.500l3 3-2 2-3-3z|3m3 10l3 3-4.5 1.500z'],
    toetsenbord: ['l', '3B2.5 5.5 21.5 18.5 1.5|0B5 8 7 10B9 8 11 10B13 8 15 10B17 8 19 10B5 12 7 14B17 12 19 14|1B8.5 13 15.5 16', '3B1.5 3.5 14.5 12.5|0B3 5 5 7B7 5 9 7B11 5 13 7|0B4 9 12 11'],
    lijst: ['ck', '1B4.5 4.5 19.5 21.5 1.5|2B8.5 2.5 15.5 6.5 1|-M8 10.5H16M8 14H16M8 17.5H13', '1B2.5 2.5 13.5 14.5|2B5.5 1.5 10.5 4.5|-M5 7.5H11M5 9.5H11M5 11.5H9'],
    contract: ['ck', '1M4.5 2.5H15.5L19.5 6.5V21.5H4.5Z|-M8 7.5H13M8 11H16|2O15.5 16.5 3|-M7.5 16.5L9 15L10 17', '1M2.5 1.5H10.5L13.5 4.5V14.5H2.5Z|-M5 5.5H9M5 8.5H9|2O10.5 11.5 2.5'],
    assist: ['kc', '2O7 17 4.5|0m7 14.500l2.5 2-1 3h-3l-1-3z|1M13.5 2.5H21.5V10.5L18.5 7.5L13.5 12.5L11.5 10.5L16.5 5.5Z', '2O4.5 11.5 3|0B4 11 5 12|1M8.5 1.5H14.5V7.5L12.5 5.5L9 9L7 7L10.5 3.5Z'],
    zoek: ['la', '2m17.5 15.500l4 4-2 2-4-4z|1O10 10 7.5|+M6 10A4 4 0 0 1 10 6', '9M10 11.500L11.5 10L15 13.500L13.5 15Z|1O6.5 6.5 5'],
    instellen: ['l', '1G12 12 10|3O12 12 3.5', '1G8 8 7|6B7 7 9 9'],
    fit: ['cb', '1B18.5 9.5 21.5 14.5|1B2.5 6.5 18.5 17.5 1.5|5B5 9 8 15|5B9 9 12 15|5B13 9 16 15', '1B12.5 6.5 14.5 9.5|1B1.5 4.5 12.5 11.5|5B3 6 11 10'],
    conditie: ['ck', '1B18.5 9.5 21.5 14.5|1B2.5 6.5 18.5 17.5 1.5|5B5 9 9 15', '1B12.5 6.5 14.5 9.5|1B1.5 4.5 12.5 11.5|5B3 6 6 10'],
    geheim: ['ac', '2M6.5 10.5V7A5.5 4.5 0 0 1 17.5 7V10.5H14.5V7.5A2.5 2 0 0 0 9.5 7.5V10.5Z|1B4.5 10.5 19.5 21.5 1.5|0B11 14 13 18', '2M4.5 7.5V5A3.5 3.5 0 0 1 11.5 5V7.5H9.5V5A1.5 1.5 0 0 0 6.5 5V7.5Z|1B2.5 7.5 13.5 14.5|0B7 9.5 9 12.5'],
    stoel: ['kc', '=M9 17V21M17 17V21|1M3.5 4A1.5 1.5 0 0 1 5 2.5H7.5A1.5 1.5 0 0 1 9 4L10.5 13.5H6.5Z|1B6.5 13.5 20.5 17.5 1.5', '9B4 12 6 15B11 12 13 15|1M2.5 1.5H5.5L7 8.5H3.5Z|1B3.5 8.5 14.5 11.5'],
    letters: ['l', '1M9.5 2.5H14.5L21.5 20.5H16.5L15.5 17.5H8.5L7.5 20.5H2.5ZM12 8L13.5 13H10.5Z', '1M6.5 1.5H9.5L14.5 14.5H10.5L9.5 11.5H6.5L5.5 14.5H1.5ZM7.5 8.5H8.5L8 7Z'],
    voorspellen: ['la', '2M5.5 21.5L7.5 16.5H16.5L18.5 21.5Z|1O12 10 7.5|+M7.5 10A4.5 4.5 0 0 1 11 5.5|6S14 11.5 3 4 .4', '2M3.5 14.5L5.5 10.5H10.5L12.5 14.5Z|1O8 6.5 5|6O6.5 5 1'],
    knal: ['ka', '1S12 12 10.5 8 .58|5S12 12 6 8 .58', '1S8 8 7 8 .6|5O8 8 2.5'],
    schoen: ['kc', '^B4 19 7 21B10 19 13 21B17 19 20 21|1M2.5 5.5L8.5 4.5L13 9.5L18.5 11C20.5 11.5 21.5 13 21.5 15.5H2.5Z|2B2.5 15.5 21.5 18.5|-M9 10L10.8 8.2M11.7 12L13.4 10.3', '^B2 13 4 15B7 13 9 15B12 13 14 15|1M1.5 3.5L5.5 2.5L9 6.5L12.5 7.5C14 8 14.5 9 14.5 10.5H1.5Z|2B1.5 10.5 14.5 12.5|-M6.5 7.5L8 6'],
    handschoen: ['kc', '1M8.5 9.5L6.5 8A1.6 1.6 0 0 0 4 10.5L8.5 17.5Z|1M8.5 17.5V5.5A1.5 1.5 0 0 1 11.5 5.5V4A1.5 1.5 0 0 1 14.5 4V4.5A1.5 1.5 0 0 1 17.5 4.5V6.5A1.5 1.5 0 0 1 20.5 6.5V17.5Z|-M11.5 5.5V10M14.5 4.5V10M17.5 5.5V10|2B8.5 17.5 20.5 21.5', '1M4.5 6.5H1.5V8.5L4.5 11.5Z|1M4.5 10.5V3.5H6.5V1.5H11.5V2.5H13.5V10.5Z|-M7.5 2.5V6.5M10.5 2.5V6.5|2B4.5 10.5 13.5 14.5'],
    gereedschap: ['l', '1M15.5 2.5A6 6 0 0 0 9.5 10.5L2.5 17.5L6.5 21.5L13.5 14.5A6 6 0 0 0 21.5 8.5L17.5 10.5L13.5 6.5Z|0O6.5 17.5 1', '1M10.5 1.5A4 4 0 0 0 6.5 6.5L1.5 11.5L4.5 14.5L9.5 9.5A4 4 0 0 0 14.5 5.5L11.5 6.5L9.5 4.5Z'],
    hart: ['k', '1M12 21C5 15.5 2.5 12 2.5 8.5A5 5 0 0 1 12 6.5A5 5 0 0 1 21.5 8.5C21.5 12 19 15.5 12 21Z|+M5.5 8.5A2.5 2.5 0 0 1 7.5 6.5', '1M8 14C3.5 10.5 1.5 8 1.5 5.5A3.5 3.5 0 0 1 8 4A3.5 3.5 0 0 1 14.5 5.5C14.5 8 12.5 10.5 8 14Z'],
    landkaart: ['lk', '3M2.5 5.5L8.5 3.5V18.5L2.5 20.5Z|1M8.5 3.5L15.5 5.5V20.5L8.5 18.5Z|3M15.5 5.5L21.5 3.5V18.5L15.5 20.5Z|5O12 11.5 2', '3M1.5 3.5L5.5 1.5V12.5L1.5 14.5Z|1M5.5 1.5L10.5 3.5V14.5L5.5 12.5Z|3M10.5 3.5L14.5 1.5V12.5L10.5 14.5Z|5B7 7 9 9'],
    wissel: ['lk', '1M5.5 20.5V9.5H2.5L7 2.5L11.5 9.5H8.5V20.5Z|2M15.5 3.5V14.5H12.5L17 21.5L21.5 14.5H18.5V3.5Z', '1M3.5 13.5V6.5H1.5L4.5 1.5L7.5 6.5H5.5V13.5Z|2M10.5 2.5V9.5H8.5L11.5 14.5L14.5 9.5H12.5V2.5Z'],
    klik: ['l', '1M5.5 2.5V18.5L9.5 15L12.5 21.5L16 20L13 13.5H18.5Z', '1M3.5 1.5V12.5L6.5 10L8.5 14.5L10.5 13.5L8.5 9.5H12.5Z'],
    geluid: ['l', '1M2.5 8.5H6.5L12.5 3.5V20.5L6.5 15.5H2.5Z|*M15.5 9.5A4 4 0 0 1 15.5 14.5M18.5 6.5A8 8 0 0 1 18.5 17.5', '1M1.5 5.5H4.5L8.5 2.5V13.5L4.5 10.5H1.5Z|*M11 6A3 3 0 0 1 11 10|*M12.5 3.5A6 6 0 0 1 12.5 12.5'],
    archief: ['ac', '1M2.5 4.5H9.5L11.5 6.5H21.5V20.5H2.5Z|2B5.5 8.5 18.5 14.5|1M2.5 11.5H21.5V20.5H2.5Z|-M9.5 15.5H14.5', '1M1.5 2.5H6.5L7.5 4.5H14.5V13.5H1.5Z|2B3.5 6.5 12.5 10.5|1B1.5 8.5 14.5 13.5'],
    oorkonde: ['ca', '1B5.5 4.5 18.5 19.5|2B2.5 2.5 21.5 6.5 1.5|2B2.5 17.5 21.5 21.5 1.5|-M8.5 10.5H15.5M8.5 13.5H13.5', '1B3.5 3.5 12.5 12.5|2B1.5 1.5 14.5 4.5|2B1.5 11.5 14.5 14.5|-M5.5 7.5H10.5M5.5 9.5H8.5'],
    bewaren: ['lc', '1M2.5 2.5H17.5L21.5 6.5V21.5H2.5Z|2B6.5 13.5 17.5 21.5|2B7.5 2.5 15.5 8.5|0B12 4 14 7', '1M1.5 1.5H11.5L14.5 4.5V14.5H1.5Z|2B4.5 9.5 11.5 14.5|2B4.5 1.5 9.5 5.5'],
    vorm: ['ka', '1M12 2.5C13 7 19.5 9 19.5 15A7.5 6.5 0 0 1 4.5 15C4.5 12 6 10.5 7 8.5L9.5 11C11 9 12 6 12 2.5Z|5M12 12.5C13 14.5 16 15.5 16 17.500A4 3 0 0 1 8 17.500C8 15.5 11 14.5 12 12.5Z', '1M8 1.5C8.5 4.5 12.5 6 12.5 10A4.5 4.5 0 0 1 3.5 10C3.5 8 4.5 7 5 5.5L6.5 7C7.5 5.5 8 3.5 8 1.5Z|5M8 8.500L10 11.500A2 2 0 0 1 6 11.500Z'],
    goal: ['l', 'eB5 6 19 21|3M2.5 20.5V3.5H21.5V20.5H18.5V6.5H5.5V20.5Z|-M9.5 7V20M14.5 7V20M6 11H18M6 15.5H18', 'eB3 4 13 14|3M1.5 13.5V2.5H14.5V13.5H12.5V4.5H3.5V13.5Z|-M6.5 5V13M9.5 5V13M4 7.5H12M4 10.5H12'],
    bel: ['ak', '=M12 2.5V4|2M9.5 18.5A2.5 3 0 0 0 14.5 18.5Z|1M5.5 16.5V10A6.5 6.5 0 0 1 18.5 10V16.5Z|1B3.5 15.5 20.5 18.5 1.5|+M8.5 13V10', '=M8 1.5V2.5|^B7 13 9 15|1M4.5 11.5V6A3.5 3.5 0 0 1 11.5 6V11.5Z|1B2.5 10.5 13.5 12.5'],
    stemmen: ['lc', '2B6.5 2.5 17.5 14.5|-M9.5 7.5L11.5 9.5L15 5.5|1B2.5 12.5 21.5 21.5 1|0B5 15 19 16.5', '2B4.5 1.5 11.5 9.5|-M6 4.5L7.5 6L10 3.5|1B1.5 8.5 14.5 14.5|-M4 10.5H12'],
    microfoon: ['k', '=M12 18.5V21.5M8.5 21.5H15.5|~M5.5 10.5V11.5A6.5 6.5 0 0 0 18.5 11.5V10.5|1B8.5 2.5 15.5 14.5 3.5|+M11 5.500V7.5|-M9 10.5H15', '=M8 12.5V14.5|~M5.5 14.5H10.5M3.5 7.5V8A4.5 4.5 0 0 0 12.5 8V7.5|1B5.5 1.5 10.5 9.5 2'],
    goed: ['b', '1O12 12 9.5|8M7.5 12.5L10.5 15.5L16.5 8.5', '1O8 8 6.5|8M5 8.5L7 10.5L11 6'],
    muur: ['k', '1B2.5 4.5 21.5 19.5|-M2.5 9.5H21.5M2.5 14.5H21.5M9.5 4.5V9.5M16.5 4.5V9.5M6.5 9.5V14.5M13.5 9.5V14.5M9.5 14.5V19.5M16.5 14.5V19.5', '1B1.5 2.5 14.5 13.5|-M2 6.5H14M2 9.5H14M7.5 3V6.5M4.5 6.5V9.5M10.5 6.5V9.5M7.5 9.5V13'],
    kracht: ['lc', '2B2.5 10.5 21.5 13.5|1B4.5 5.5 8.5 18.5 1|1B15.5 5.5 19.5 18.5 1', '2B1.5 6.5 14.5 9.5|1B3.5 3.5 6.5 12.5|1B9.5 3.5 12.5 12.5'],
    herhalen: ['lk', '1M3.5 11A8.5 8.5 0 0 1 17 5L19.5 2.5V10.5H11.5L14 8A5 5 0 0 0 7 11Z|2M20.5 13A8.5 8.5 0 0 1 7 19L4.5 21.5V13.5H12.5L10 16A5 5 0 0 0 17 13Z', '1M7.5 2.5A6 6 0 1 0 13.5 8.5H10.5A3 3 0 1 1 7.5 5.5V7.5L12.5 4L7.5 .5Z'],
    vink: ['', 'dM4 12.5L9.5 18L20 6.5', 'dM2.5 8.5L6 12L13 4.5'],
    kruis: ['', 'dM5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5', 'dM3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5'],
    speel: ['', 'cM7 4L20 12L7 20Z', 'cM4 2L14 8L4 14Z'],
    op: ['', 'cM12 5L21 18H3Z', 'cM8 3L14 13H2Z'],
    neer: ['', 'cM12 19L21 6H3Z', 'cM8 13L14 3H2Z'],
    stip: ['', 'cO12 12 5', 'cO8 8 3'],
    links: ['', 'dM20 12H4.5M11 5L4 12L11 19', 'dM13.5 8H3M7.5 3.5L3 8L7.5 12.5'],
    rechts: ['', 'dM4 12H19.5M13 5L20 12L13 19', 'dM2.5 8H13M8.5 3.5L13 8L8.5 12.5'],
    terug: ['', 'dM8.5 4L4 8.5L8.5 13M4.5 8.5H14A5.5 5.5 0 0 1 14 19.5H9', 'dM5.5 2.5L2.5 5.5L5.5 8.5M3 5.5H9.5A3.5 3.5 0 0 1 9.5 12.5H6'],
    verder: ['', 'dM8.5 4.5L16 12L8.5 19.5', 'dM5.5 3L10.5 8L5.5 13'],
    onbekend: ['l', '1O12 12 7.5|0O12 12 2', '1O8 8 5.5|0B7 7 9 9'],
    eerder: ['', 'dM15.5 4.5L8 12L15.5 19.5', 'dM10.5 3L5.5 8L10.5 13'],
    vonk: ['', 'cS12 12 11 4 .36', 'cS8 8 7.5 4 .36'],
    omhoog: ['', 'dM12 20V4.5M5 11L12 4L19 11', 'dM8 13.5V3M3.5 7.5L8 3L12.5 7.5'],
    omlaag: ['', 'dM12 4V19.5M5 13L12 20L19 13', 'dM8 2.5V13M3.5 8.5L8 13L12.5 8.5']
  };
  var VAN = {
    wedstrijd: '⚽', beker: '🏆', kerstbeker: '🎄', transfermarkt: '🛒', shirt: '👕', prijskaart: '🏷', pupil: '🏅', gesprek: '💬', blessure: '🩹', medisch: '🏥', bouwen: '🏗', update: '🚀', vragen: '❓', talent: '🌱', academie: '🎓', megafoon: '📣', topper: '👑', doel: '🎯', kompas: '🧭', krant: '📰 🗞', agenda: '📅', ster: '⭐ ★', sterleeg: '☆', groei: '📈', cijfers: '📊', stadion: '🏟', boek: '📖', rivaal: '⚔ 🆚', verf: '🎨', klok: '⏱ ⏰', bliksem: '⚡', telefoon: '📱', tv: '📺', muziek: '🎶 🎵', schild: '🛡', camera: '🎥', foto: '📸', huis: '🏠', film: '🎬', puzzel: '🧩', idee: '💡', munten: '💰 €', kaart: '🟨', geschorst: '🟥', pen: '✏ ✍', toetsenbord: '⌨', lijst: '📋', contract: '🤝', zoek: '🔍 🔎', instellen: '⚙', conditie: '🥵 💤', geheim: '🤫', stoel: '💺', letters: '🔠', voorspellen: '🔮', knal: '💥', schoen: '👟', handschoen: '🧤', gereedschap: '🔧', hart: '❤', landkaart: '🗺', wissel: '🔄', klik: '👆', geluid: '🔊', archief: '🗂', oorkonde: '📜', bewaren: '💾', vorm: '🔥', goal: '🥅', bel: '🔔', stemmen: '🗳', microfoon: '🎤', goed: '✅', muur: '🧱', kracht: '💪 🏋', herhalen: '🔁', vakantie: '☀', vink: '✓ ✔', kruis: '✕ ✖ ×', speel: '▶', op: '▲', neer: '▼', stip: '●', links: '←', rechts: '→', terug: '↶', eerder: '‹', verder: '›', omhoog: '↑', omlaag: '↓'
  };
  var ICOONVAN = {}, k;
  for (k in VAN) VAN[k].split(' ').forEach(function (e) { ICOONVAN[e] = k; });

  function r2(x) { return Math.round(x * 100) / 100; }
  function ster(cx, cy, r, n, v) { var s = '', i, h, q; for (i = 0; i < 2 * n; i++) { h = Math.PI * i / n - Math.PI / 2; q = i % 2 ? r * v : r; s += (i ? 'L' : 'M') + r2(cx + q * Math.cos(h)) + ' ' + r2(cy + q * Math.sin(h)); } return s + 'Z'; }
  function wiel(cx, cy, r) { var s = '', i;
    for (i = 0; i < 8; i++) [[-.3, .76], [-.2, 1], [.2, 1], [.3, .76]].forEach(function (p) { var h = Math.PI / 4 * (i + p[0]); s += (s ? 'L' : 'M') + r2(cx + r * p[1] * Math.sin(h)) + ' ' + r2(cy - r * p[1] * Math.cos(h)); }); return s + 'Z'; }
  /* f: schaal, snap: naar welk deel van een pixel een halve coordinaat schuift (null: niet) */
  function pad(d, f, snap, vlak) {
    return d.replace(/([A-Za-z])([^A-Za-z]*)/g, function (m, c, g) {
      var a = (g.match(/-?\d*\.?\d+/g) || []).map(Number), vast = snap !== null && c < 'a';
      function p(x) { return vlak === 2 && snap !== null ? Math.round(x * f) : vast && Math.abs(x % 1) === .5 ? (snap ? Math.floor(x * f) + .5 : Math.round(x * f)) : r2(x * f); }
      if (c === 'S') return ster(a[0] * f, a[1] * f, a[2] * f, a[3] || 5, a[4] || .5);
      if (c === 'G') return wiel(a[0] * f, a[1] * f, a[2] * f);
      if (c === 'O') { var l = p(a[0] - a[2]), rr = p(a[0] + a[2]), y = r2(a[1] * f), q = r2((rr - l) / 2); if (a[1] % 1 === 0 && a[2] % 1) y = r2(p(a[1] - a[2]) + q); return 'M' + l + ' ' + y + 'A' + q + ' ' + q + ' 0 0 1 ' + rr + ' ' + y + 'A' + q + ' ' + q + ' 0 0 1 ' + l + ' ' + y + 'Z'; }
      if (c === 'B') { var b = a.slice(0, 4).map(vlak && snap !== null ? function (x) { return Math.round(x * f); } : p), h = a[4] ? r2(a[4] * f) : 0, A = h ? 'A' + h + ' ' + h + ' 0 0 1 ' : '';
        return h ? 'M' + r2(b[0] + h) + ' ' + b[1] + 'H' + r2(b[2] - h) + A + b[2] + ' ' + r2(b[1] + h) + 'V' + r2(b[3] - h) + A + r2(b[2] - h) + ' ' + b[3] + 'H' + r2(b[0] + h) + A + b[0] + ' ' + r2(b[3] - h) + 'V' + r2(b[1] + h) + A + r2(b[0] + h) + ' ' + b[1] + 'Z' : 'M' + b[0] + ' ' + b[1] + 'H' + b[2] + 'V' + b[3] + 'H' + b[0] + 'Z'; }
      if (c === 'A' || c === 'a') { var s = ''; for (var i = 0; i < a.length; i += 7) s += c + r2(a[i] * f) + ' ' + r2(a[i + 1] * f) + ' ' + a[i + 2] + ' ' + a[i + 3] + ' ' + a[i + 4] + ' ' + p(a[i + 5]) + ' ' + p(a[i + 6]); return s; }
      return c + a.map(p).join(' ');
    });
  }
  function los(k) { return 'var(--ice,' + k + ')'; }
  function kleur(n, t) { return 'var(--ic' + n + ',' + (KL[t[0].charAt(n - 1)] || KL[n === 3 ? 'c' : 'l']) + ')'; }
  function heeft(o, n) { return Object.prototype.hasOwnProperty.call(o, n); }
  function zoek(n) { n = String(n).replace(/\ufe0f/g, ''); return heeft(T, n) ? n : heeft(ICOONVAN, n) ? ICOONVAN[n] : ''; }
  function icoon(naam, maat, o) {
    o = o || {}; maat = +maat || 24;
    var t = T[zoek(naam)] || T.onbekend;
    var klein = maat < 20 && t[2], ras = klein ? 16 : 24, hint = !klein && maat >= 20 && maat <= 32;
    var f = hint ? maat / 24 : 1, vak = hint ? maat : ras, lijn = klein ? 1 : hint ? (maat < 24 ? 1.15 : maat < 28 ? 1.3 : maat / 16) : 1.5;
    var snap = hint && maat !== 24 ? (lijn < 1.6 ? 1 : 0) : null, rand = '', dik = '', hoek = '', uit = '', licht = Math.max(2 * vak / Math.max(maat, 20), klein ? 0 : vak / 32);
    (klein ? t[2] : t[1]).split('|').forEach(function (s) {
      var c = s.charAt(0), n = +c, d; if (c === '?' || c === '!'){ if ((maat < 24) === (c === '?')) return; s = s.slice(1); c = s.charAt(0); n = +c; } d = pad(s.slice(1), f, snap, c === 'c' ? 2 : '045679'.indexOf(c) >= 0).replace(/^m/, 'M'); var v = 'none', l = '', b = 0;
      if (n >= 1 && n <= 6) { v = kleur(n > 3 ? n - 3 : n, t); if (n > 3) { l = 'none'; v = los(v); } else rand += d; }
      else if (c === 'e' || c === 'f') { v = kleur(c === 'e' ? 1 : 3, t); l = 'none'; }
      else if (c === '0') { v = 'var(--icn,' + KL.i + ')'; l = 'none'; }
      else if (c === '9') { v = 'var(--icl,' + KL.i + ')'; l = 'none'; hoek += d; }
      else if (c === '~' || c === '=') { if (c === '=') { dik += d; b = lijn * 1.4; } else rand += d; }
      else if (c === '*') { l = 'var(--ico,' + KL.i + ')'; b = lijn * 1.4; }
      else if (c === '^') { v = 'var(--ico,' + KL.i + ')'; l = 'none'; }
      else if (c === '-') l = 'var(--icn,' + KL.i + ')';
      else if (c === '+') { l = kleur(3, t); b = f; }
      else if (c === '7' || c === '8') { l = los(kleur(c === '7' ? 1 : 3, t)); b = lijn * 1.6; }
      else if (c === 'c') { v = 'currentColor'; l = 'none'; }
      else if (c === 'd') { l = 'currentColor'; b = lijn * (klein ? 2 : 1.6); }
      uit += '<path d="' + d + '" fill="' + v + '"' + (l ? ' stroke="' + l + '"' : '') + (b ? ' stroke-width="' + r2(b) + '"' : '') + '/>';
    });
    if (hoek) uit = '<path d="' + hoek + '" fill="none" stroke="var(--icr,transparent)" stroke-width="' + r2(licht) + '"/>' + uit;
    if (rand) uit = '<path d="' + rand + '" fill="none" stroke="var(--icr,transparent)" stroke-width="' + r2(lijn + licht) + '"/>' + uit;
    if (dik) uit = '<path d="' + dik + '" fill="none" stroke="var(--icr,transparent)" stroke-width="' + r2(lijn * 1.4 + licht) + '"/>' + uit;
    return '<svg class="ic' + (o.klasse ? ' ' + o.klasse : '') + '" viewBox="0 0 ' + vak + ' ' + vak + '" width="' + maat + '" height="' + maat + '" fill-rule="evenodd" stroke="var(--icl,' + KL.i + ')" stroke-width="' + r2(lijn) + '" stroke-linecap="round" stroke-linejoin="round"' +
      (o.label ? ' role="img" aria-label="' + String(o.label).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '"' : ' aria-hidden="true" focusable="false"') + '>' + uit + '</svg>';
  }
  C.icoon = icoon; C.ICOONVAN = ICOONVAN; C.ICONEN = Object.keys(T).filter(function (n) { return n !== 'onbekend'; });
  C.heeftIcoon = function (n) { return !!zoek(n); };
  C.ICOONCSS = '.ic{flex:none;overflow:visible;vertical-align:-.2em}:root[data-theme=dark],.ic-opdonker{--icr:#FBF6F1;--ico:#FBF6F1}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--icr:#FBF6F1;--ico:#FBF6F1}}.ic-oplicht{--icr:transparent;--ico:#14224C}.ic-effen{--ice:currentColor;--ic1:var(--ic-vlak,transparent);--ic2:var(--ic-vlak,transparent);--ic3:var(--ic-vlak,transparent);--icl:currentColor;--icn:currentColor;--ico:currentColor;--icr:transparent}';
  if (w.document && !w.document.getElementById('cb-ic-stijl')) { var st = w.document.createElement('style'); st.id = 'cb-ic-stijl'; st.textContent = C.ICOONCSS; (w.document.head || w.document.documentElement).appendChild(st); }
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
