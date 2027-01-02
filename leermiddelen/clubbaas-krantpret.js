/* Clubbaas: de pret op de achterpagina van De Clubbaas Courant. window.CBKRANTPRET.
   Laadt samen met clubbaas-krant.js; de stijl staat in clubbaas-krantpret.css.

   html(X, H)    de blokken voor de achterpagina: een strip, een puzzel, kleine advertenties en een mop
   strip(X, H)   alleen een strip, voor de voorpagina (nooit dezelfde als die op de achterpagina)
   cartoon(a, H) de cartoon van de week, als de bal, de paal of het net aan het woord is
   klik(ev)      een tik in de krant; geeft true terug als hij voor ons was

   Alles ligt vast per editie (zaad: divisie en ronde), levert geen munten op en vraagt niets aan de server.
   Over echte spelers staan hier alleen feiten uit de topscorers. Bal en Paal en de advertenties zijn verzonnen. */
(function(){
  'use strict';
  var I = '#14224C', B = '#204ECF', L = '#83A5F2', O = '#EA9836', K = '#F26749', W = '#FFFDF8', S = '#D3DDF6', Y = '#FFD257', G = '#3E9B63', GD = '#2F7D4F';
  var nu = null, staat = {}, uid = 0;   /* nu: de laatste krant; staat: wat de lezer al deed, per editie */

  /* ---------- de strips ----------
     Drie plaatjes per strip, met | ertussen. Eerst wat je ziet, dan na elke ~ een tekstballon: B praat Bal, P praat Paal.
     b=gezicht,x,y,draai  p=gezicht  n,g,k,m = de kleur van de lucht  de rest staat in DING */
  var STRIPS = [
    ['', 'In de weg', 'b=blij vaart~B Ik ging er bijna in!|g b=boos p=opzij~P Ik stond in de weg.~B Deed je dat expres?|b=sip~P Ik ben een paal. Ik sta altijd in de weg.'],
    ['', 'Verstoppertje', 'm p=dicht~P Acht, negen, tien. Ik kom!|m b=lach,268,122|m b=sip,268,122 p=opzij~B Je komt niet.~P Nee. Ik kan niet lopen.'],
    ['', 'Op reis', 'g b=blij koffer~B Ik ga op vakantie! Ga je mee?|g b=vraag koffer~P Ik sta hier vast.~B Heb je het druk?|k b=oeps koffer~P Nee. Ik sta hier echt vast.'],
    ['', 'Lachen', 'b=blij telefoon~B Lach eens! Ik maak een foto.|b=vraag telefoon~P Ik lach.|g b=sip telefoon~B Ik zie het niet.~P Van binnen.'],
    ['', 'Rond', 'b=vraag~B Waarom ben jij zo recht?|g b=blij~P Waarom ben jij zo rond?~B Dat is lucht. Heel veel lucht.|k b=trots~P Ook in je hoofd?~B Ik ben alleen maar hoofd.'],
    ['nul', 'De duif', 'b=sip~B Nul-nul. Er is niets gebeurd.|g b=vraag~P Ik vond het spannend.~B Wat dan?|m b=oeps p=omhoog duif~P Er zat een duif op mijn hoofd.'],
    ['nul', 'En nu?', 'b=blij~B Hoeveel staat het?~P Nul-nul.|g b=slaap zz|b=vraag~B En nu?~P Nog steeds.'],
    ['veel', 'Het kussen', 'b=moe,262,124~B Ik lag vandaag heel vaak in het net.|g b=sip,262,124~P Ik heb het gezien.|k b=slaap,262,112 kussen zz2~B Volgende keer neem ik een kussen mee.'],
    ['veel', 'Erin en eruit', 'b=duizel~B Erin. Eruit. Erin. Eruit.|g b=duizel~P Veel doelpunten, hè?|m b=oeps~B Kan hier geen draaideur in?'],
    ['gelijk', 'Gelijkspel', 'b=vraag~B Gelijkspel. Wie heeft gewonnen?~P Niemand.|g b=boos~B En wie heeft verloren?~P Niemand.|k b=oeps~B Wat doen we hier dan?~P Ik sta hier altijd.'],
    ['gelijk', 'Eerlijk', 'b=blij~B Gelijkspel! Allebei een punt.|g b=vraag~B En wat krijgen wij?|k b=oeps p=trots~P Jij krijgt lucht. Ik krijg verf.'],
    ['winter', 'Familie', 'b=blij,120,126 sneeuw sneeuwbal~B Kijk, nog een bal! Hallo!|b=vraag,120,126 sneeuw sneeuwbal~B Hij zegt niets.~P Dat is een sneeuwbal.|b=lach,120,126 sneeuw sneeuwbal~B Dus toch familie!'],
    ['winter', 'Muts', 'b=blij sneeuw muts~B Mooi hè? Mijn nieuwe muts.|g b=blij sneeuw muts~P Heel mooi. Maar hoe kopt iemand jou nu?|k b=trots sneeuw muts~B Zacht.'],
    ['', 'Paraplu', 'b=blij regen paraplu~B Het regent. Wil jij ook een paraplu?|b=vraag regen paraplu~P Ik heb geen handen.|b=lach regen paraplu p=groot~B Ik ook niet.'],
    ['', 'Midden in de nacht', 'n b=vraag maan~B Paal, ben je nog wakker?|n b=blij maan~P Ja.~B Wat doe je?|n b=slaap maan zz~P Staan.'],
    ['', 'Het hondje', 'm b=blij,50,126 hond~B Kijk, een hondje! Hij komt naar jou toe.|m b=oeps,50,126 hond2 p=groot~P Hij tilt zijn poot op.|k b=bang,40,126 p=dicht hond2~P Jij kunt tenminste wegrollen.'],
    ['', 'Over de lijn', 'b=vraag~B Was ik over de lijn?~P Dat weet ik niet.|k b=boos~B Je stond ernaast!|m b=boos duif2 p=omhoog~P Ik keek net naar een vogel.'],
    ['', 'Sterk', 'g b=blij pomp~B Ik ga trainen. Ik word heel sterk.|g b=trots,84,112,0,1.3 pomp~B Kijk eens: spieren!|k b=oeps,84,112,0,1.3 pomp~P Dat is lucht.'],
    ['', 'Een beetje leeg', 'b=plat~B Ik voel me een beetje leeg.|g b=plat~P Wil je erover praten?|k b=plat~B Nee. Ik wil een pomp.'],
    ['', 'De toets', 'g b=bang boek~B Ik heb morgen een toets.~P Waarover?|g b=sip boek~B Over rollen.|m b=lach,110,126,40 vaart~P O, dat gaat vanzelf.'],
    ['', 'Jarig', 'm b=blij kado~B Je bent jarig! Hier: sokken.|m b=vraag kado~P Ik heb geen voeten.|g b=trots p=groot sok~B Het is er ook maar één.'],
    ['', 'Lat', 'b=vraag p=omhoog lat~B Wie is dat daarboven?~P Dat is Lat.|g b=blij lat~B Hoi, Lat!|k b=sip lat~B Hij zegt niets.~P Nee. Lat ligt altijd dwars.'],
    ['', 'De mop', 'b=lach~B Ken je die mop van de bal en de paal?|g b=lach~B Er rolt een bal naar een paal.|k b=dicht,158,118 ster p=boos~P Ja. Die ken ik.'],
    ['', 'Stilstaan', 'g b=blij~B Wie het langst stil kan staan, wint!|g b=oeps,64,126,-30 vaart2|k b=sip,30,126~P Gewonnen. Alweer.'],
    ['', 'Wissel', 'b=moe~B Spelers mogen wisselen als ze moe zijn.|g b=vraag~B Zou jij ook willen wisselen?|k b=oeps~P Graag. Ik wacht al sinds 1998.'],
    ['', 'De voorspelling', 'm b=blij krant~B In de krant staat: jij gaat op reis.|g b=vraag krant p=opzij|k b=oeps krant~P Ik merk nog niets.'],
    ['', 'Rust', 'g b=blij~B Het is rust! Wat ga jij doen?~P Rusten.|g b=vraag~B En wat deed je hiervoor?|m b=oeps p=dicht~P Ook rusten.'],
    ['', 'In de krant', 'b=trots krant~B Ik sta in de krant!~P Sta ik er ook in?|g b=blij krant~B Ja hoor. Hier, kijk maar.|k b=lach krant p=groot~B Te koop: een paal.']
  ];

  /* ---------- kleine advertenties: kopje|tekst ---------- */
  var ADS = [
    'Te koop|Tent. Lekt alleen als het regent.', 'Te koop|Stoel met drie poten. Goed om te leren vallen.',
    'Te koop|Keepershandschoenen. Er zitten gaten in. Dat verklaart veel.', 'Gevonden|Bal. Hij is wit en rond. Van wie is hij?', 'Te koop|Een linkerschoen, maat 42. De rechter wil niet mee.',
    'Gevraagd|Iemand die het gras maait. Met een schaar. Het is een straf.', 'Verloren|Mijn plek op de tribune. Ik was alleen even naar de wc.', 'Ruilen|Mijn fluitje voor een ander fluitje. Deze zegt alleen pfff.',
    'Les|Leer juichen in drie stappen. Stap een: armen omhoog. Stap twee en drie volgen.', 'Te koop|Paraplu voor twee. De een blijft droog, de ander houdt vast.', 'Gevonden|Een sok op de middenstip. Hij ruikt naar een lange wedstrijd.',
    'Gevraagd|Nieuwe cornervlag. De oude is weggewaaid. Hij zwaaide nog.', 'Gratis|Een emmer modder. Zelf ophalen. Neem een emmer mee.', 'Te koop|Thermoskan. Houdt soep warm. En de thee smaakt nu ook naar soep.',
    'Te huur|Reservebank. Zit heel rustig. Je hoeft er bijna nooit af.', 'Verloren|Mijn stem. Zaterdag, rond de laatste minuut. Graag niet bellen.', 'Cursus|Stilstaan voor beginners. De les geeft een doelpaal.',
    'Te koop|Wekker. Werkt goed. Daarom doe ik hem weg.', 'Gevraagd|Persoon met lange armen. Er ligt een bal op het dak.', 'Gevonden|Broodje kaas in de kleedkamer. Het broodje is van september.',
    'Te koop|Shirt met nummer 10. Nooit gebruikt. Ik zat op de bank.', 'Ruilen|Mijn wekker voor een seizoenkaart. Dan heb ik iets om voor op te staan.', 'Gevraagd|Nieuwe voordeur. Ik oefende strafschoppen. Ik schoot raak.',
    'Te koop|Trampoline. Springt goed. De buren zeggen ons nu altijd gedag.', 'Bericht|Aan de duif op de lat: de wedstrijd is afgelopen. Je mag naar huis.', 'Te koop|Kaartje voor de wedstrijd van gisteren. Nu heel goedkoop.',
    'Verloren|Een contactlens, ergens op het veld. Graag voorzichtig voetballen.', 'Aangeboden|Ik loop met je hond. Hij moet wel zelf willen.', 'Te koop|Goudvis. Kan goed dribbelen. Zegt hij.',
    'Cursus|Leer op tijd komen. Begint om acht uur, of iets later.', 'Te koop|Een halve tribune. De andere helft is al bezet.', 'Gevraagd|Vriend voor de doelpaal. Moet goed kunnen luisteren.',
    'Bericht|Wie heeft de klok in de kantine teruggezet? Het is al een week pauze.', 'Aangeboden|Ik doe je huiswerk voor gym.', 'Verloren|Mijn hoed. Hij vloog weg bij een doelpunt.',
    'Ruilen|Twee oude sokken voor een nieuwe. Ik was ze eerst. Beloofd.', 'Gevraagd|Een grotere kast. De prijzen passen wel. De dozen patat niet.', 'Te koop|Voetbal. Een keer gebruikt. Daarna lag hij in de sloot.',
    'Te koop|Verrekijker. Je ziet er alles mee. Behalve waar je hem hebt gelegd.', 'Gratis|Patat bij elk bakje mayonaise. Zolang de mayonaise er is.'
  ];

  /* ---------- moppen: vraag|antwoord ---------- */
  var MOPPEN = [
    'Waarom mag Assepoester niet meedoen met voetbal?|Ze rent altijd weg van het bal.', 'Wat zegt de bal tegen de voet?|Je hebt me geraakt.', 'Waarom wint het team van de skeletten nooit?|Ze spelen zonder hart.',
    'Welk dier hoort in een doel?|Een spin. Die zit altijd in het net.', 'Wat is het nadeel van een octopus als keeper?|Hij heeft vier paar handschoenen nodig.', 'Wat zit er in de soep van een voetballer?|Balletjes.',
    'Welk dier speelt altijd een thuiswedstrijd?|Een slak.', 'Waarom eet de scheidsrechter nooit twee plakken kaas?|Twee keer geel is rood.', 'Wie zit elke week op de bank en wordt toch niet rijk?|De wisselspeler.',
    'Waarom schiet een vampier nooit in de kruising?|Hij is bang voor een kruis.', 'Wat ligt er midden in een stadion?|De letter d.', 'Hoe begint elke wedstrijd?|Met een w.',
    'Ken je de mop van de bal die over het hek ging?|Ik ook niet. Hij is nog niet terug.', 'Hoeveel trainers heb je nodig voor een nieuwe lamp?|Eén. En honderd mensen die het beter weten.', 'Waarom vindt de middenstip zichzelf zo belangrijk?|Iedereen begint bij hem.',
    'Waarom zit er een banaan op de reservebank?|Hij is nog niet rijp voor het eerste elftal.', 'Wat is het verschil tussen een bus en een keeper?|Een bus mag te laat komen.', 'Hoe leest een keeper een spannend boek?|Hij laat het niet meer los.',
    'Waarom kijkt een koe graag naar voetbal?|Voor het gras.', 'Wat roept een schaap na een mooi doelpunt?|Mèèèsterlijk!', 'Waarom namen de supporters een ladder mee?|Ze wilden hoger in de stand.',
    'Waarom heeft het veld nog maar drie hoeken?|Iemand heeft er één genomen.', 'Waarom is de wifi in het doel zo slecht?|Het net zit vol gaten.', 'Wat is een grensrechter zonder vlag?|Iemand die een stukje gaat rennen.',
    'Hoe noem je een boemerang die niet terugkomt?|Een stok.', 'Wat zegt de nul tegen de acht?|Mooie riem heb je om!', 'Waarom was het rekenboek zo verdrietig?|Het zat vol problemen.',
    'De leraar vraagt vijf dieren uit Afrika. Wat zegt de klas?|Vier leeuwen en een giraf.', 'Wat is het toppunt van snel?|Je doet het licht uit. En je ligt in bed voor het donker is.', 'Waarom is een boom een slechte verdediger?|In de herfst laat hij alles vallen.',
    'Wat doet een bal als hij moe is?|Hij rolt zijn bed in.'
  ];

  /* ---------- loting ---------- */
  function zaad(H,t){return H.rng(t);}
  function meng(l,r){l=l.slice();for (var i=l.length - 1;i>0;i--){var j=Math.floor(r()*(i+1)),q=l[i];l[i]=l[j];l[j]=q;}return l;}
  /* het nummer van de krant; zonder ronde telt de week */
  function editie(X){return X.ronde||Math.floor((X.t||0) / 6048e5);}
  function sleutel(X){return (X.div||1)+'|'+editie(X);}
  /* een vaste volgorde per divisie: zo komt iets pas terug als de hele lijst op is */
  function uitRij(l,naam,X,H,n){var r=meng(l,zaad(H,'pret-'+naam+'-'+(X.div||1)));return r[n % r.length];}
  function tags(X){
    var u=X.uits||[],som=function(q){return q.s[0]+q.s[1];},m=X.t?new Date(X.t).getMonth():5,t=[];
    u=u.filter(function(q){return q&&q.s;});
    if (u.some(function(q){return som(q)===0;})) t.push('nul');
    if (u.some(function(q){return som(q)>=6;})||(u.length&&u.reduce(function(a,q){return a+som(q);},0) / u.length>=3.6)) t.push('veel');
    if (u.some(function(q){return som(q)>0&&q.s[0]===q.s[1];})) t.push('gelijk');
    if (m===11||m<2) t.push('winter');
    return t;
  }
  function kiesStrip(X,H,plek){
    var e=editie(X),t=tags(X),r=zaad(H,'pret-strip-'+sleutel(X)),gewoon=STRIPS.filter(function(s){return !s[0];});
    if (!plek&&t.length&&r()<0.4){var k=t[Math.floor(r()*t.length)];return uitRij(STRIPS.filter(function(s){return s[0]===k;}),k,X,H,e);}
    return uitRij(gewoon,'strip',X,H,e*2+(plek?1:0)+Math.floor(e*2/gewoon.length));
  }

  /* ---------- tekenen: kleine hulpen ---------- */
  function p(d,f,s,w,x){return '<path d="'+d+'" fill="'+(f||'none')+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||3)+'"':'')+(x||'')+'/>';}
  function lijn(d,w,x){return p(d,'',I,w,x);}
  function c(x,y,r,f,s,w){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+' fill="'+(f||'none')+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||3)+'"':'')+'/>';}
  function v(x,y,b,h,f,s,w,r){return '<rect x="'+x+'" y="'+y+'" width="'+b+'" height="'+h+'" rx="'+(r||0)+'" fill="'+(f||'none')+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||3)+'"':'')+'/>';}
  function g(x,y,in_,x2){return '<g transform="translate('+x+' '+y+')'+(x2?' '+x2:'')+'">'+in_+'</g>';}
  function txt(x,y,m,t,f){return '<text x="'+x+'" y="'+y+'" font-size="'+m+'" font-family="Poppins,sans-serif" font-weight="600" text-anchor="middle" fill="'+(f||I)+'">'+t+'</text>';}
  function r1(n){return Math.round(n*10) / 10;}
  /* de gewone voetbal, straal 40: vijf vlakken aan de rand met naden ertussen. Met los = geen vlak in het midden (daar komt een gezicht) */
  function voetbal(draai,los){
    var d='',n='',i,k,q=[],id='kkbal'+(++uid);
    for (i=0;i<5;i++){var a=i*1.2566,v5=[];for (k=0;k<5;k++){var h=a+3.1416+k*1.2566;v5.push(r1(38*Math.sin(a)+14*Math.sin(h))+' '+r1(-38*Math.cos(a) - 14*Math.cos(h)));}q.push(v5);d+='M'+v5.join('L')+'Z';if (!los) n+='M'+r1(13*Math.sin(a))+' '+r1(-13*Math.cos(a))+'L'+v5[0];}
    for (i=0;i<5;i++) n+='M'+q[i][4]+'L'+q[(i+1) % 5][1];
    if (!los){d+='M';for (i=0;i<5;i++) d+=(i?'L':'')+r1(13*Math.sin(i*1.2566))+' '+r1(-13*Math.cos(i*1.2566));d+='Z';}
    return '<clipPath id="'+id+'">'+c(0,0,40,W)+'</clipPath>'+c(0,0,40,W)+'<g clip-path="url(#'+id+')"><g transform="rotate('+(draai||0)+')">'+p(d,I,I,2)+lijn(n,2.4)+'</g>'+p('M44-22A44 44 0 0 1-26 36A52 52 0 0 0 44-22Z','#7E94CF','',0,' opacity=".42"')+'</g>'+c(0,0,40,'',I,4);
  }
  /* gezichten: ogen, wenkbrauwen en mond. Bal is druk, Paal heeft zware oogleden */
  var OOG={
    open:function(k){return p('M-12-5a5 7 0 1 0 .01 0ZM12-5a5 7 0 1 0 .01 0Z',I)+c(-10+(k||0),-1,1.9,W)+c(14+(k||0),-1,1.9,W);},
    lach:function(){return lijn('M-19 4q7-11 14 0M5 4q7-11 14 0',4);},
    dicht:function(){return lijn('M-19 1q7 7 14 0M5 1q7 7 14 0',4);},
    groot:function(){return c(-12,0,9,W,I)+c(12,0,9,W,I)+c(-12,1,3.4,I)+c(12,1,3.4,I);},
    duizel:function(){return lijn('M-18-4l11 9M-7-4l-11 9M7-4l11 9M18-4l-11 9',4);}
  };
  var BAL={
    blij:['open','M-11 14q11 15 22 0Z',1],lach:['lach','M-13 12q13 22 26 0Z',1],trots:['dicht','M-9 15q11 9 19-2',0,'M-19-10q7-6 13-2M6-12q7-4 13 2'],
    sip:['open','M-9 21q9-10 18 0',0,'M-20-9l11-5M20-9l-11-5'],boos:['open','M-9 20q9-8 18 0',0,'M-20-14l13 6M20-14l-13 6'],vraag:['open','M-5 18q6-4 12 0',0,'M-19-10q6-4 12-1M6-15q7-6 13 0'],
    oeps:['groot','M-5 18a5.5 5 0 1 0 11 0a5.5 5 0 1 0-11 0Z',0],bang:['groot','M-12 19l5-4 5 4 5-4 5 4 5-4',0,'M-20-14l10-4M20-14l-10-4'],moe:['dicht','M-6 17a6 5 0 1 0 12 0a6 5 0 1 0-12 0Z',1,'M-20-9l11-4M20-9l-11-4'],
    slaap:['dicht','M-4 17a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z',0],dicht:['duizel','M-9 19l6-5 6 5 6-5',0],duizel:['duizel','M-10 18q5-6 10 0t10 0',0],plat:['open','M-9 19q9-7 18 0',0,'M-20-9l11-5M20-9l-11-5']
  };
  function balMan(w){
    var q=(w||'blij').split(','),s=q[0],f=BAL[s]||BAL.blij,x=+(q[1]||85),y=+(q[2]||126),m=+(q[4]||1),d=+(q[3]||0);
    var in_=voetbal(d+12,true)+'<g transform="rotate('+d / 2+')"><ellipse cx="-21" cy="12" rx="5" ry="3.4" fill="#F9B3A2"/><ellipse cx="21" cy="12" rx="5" ry="3.4" fill="#F9B3A2"/>'+OOG[f[0]](1)+p(f[1],f[2]?K:'none',I,3.4)+(f[3]?lijn(f[3],3.4):'')+'</g>';
    return '<ellipse cx="'+x+'" cy="160" rx="'+r1(33*m)+'" ry="5" fill="#14224C" opacity=".22"/>'+g(x,s==='plat'?137:y,in_,s==='plat'?'scale(.98 .56)':'scale('+r1(m*85) / 100+')');
  }
  var PAAL={
    lui:[0,'M-7 27h13',.5],opzij:[-4,'M-7 27q7-3 13 0',.5],dicht:[0,'M-6 27h12',1],moe:[0,'M-7 29q7-6 14 0',.7],groot:[0,'M-4 28a4 5 0 1 0 8 0a4 5 0 1 0-8 0Z',0],omhoog:[0,'M-6 28q7-2 12 0',.2,-4],boos:[-2,'M-8 29q8-6 16 0',.45],trots:[0,'M-8 25q8 7 15-1',1]
  };
  function paal(x,s){
    var f=PAAL[s]||PAAL.lui,o='',i;
    for (i=-1;i<2;i+=2){
      var ex=i*9.5;
      o+=f[2]===1?p('M'+(ex - 7)+' 7q7 5 14 0','',I,3.2):c(ex,6,8,W,I,2.8)+c(ex+f[0],7+(f[3]||0),3,I)+(f[2]?p('M'+(ex - 8)+' '+r1(-2+f[2]*14)+'V5a8 8 0 0 1 16 0V'+r1(-2+f[2]*14)+'Z','#B9C8EE',I,2.8):'');
    }
    return p('M'+(x - 22)+' 164V22q0 -10 10 -10H'+'330V40H'+(x+22)+'V164Z',W,I,4)+p('M'+(x+10)+' 162V40h10v122Z',S)+p('M'+(x+24)+' 38V30H330v8Z',S)+g(x - 1,56,'<g>'+o+p(f[1],s==='groot'?I:'',I,3.2)+(s==='boos'?lijn('M-17-7l12 5M17-7l-12 5',3.2):'')+'</g>');
  }
  function druppels(wit){var d='',i;for (i=0;i<26;i++){var x=(i*47) % 306,y=(i*61) % 150;d+=wit?c(x,y,2.5+i % 3,'#fff'):'M'+x+' '+y+'l-5 14';}return wit?d:p(d,'','#5C7FD6',3,' opacity=".8"');}
  function zz(x){return txt(x,74,20,'z',B)+txt(x+16,54,26,'z',B)+txt(x+36,30,34,'z',B);}
  function duif(x,y){return g(x,y,p('M-20 0q2-14 18-13q3-9 11-8q8 1 7 9q-1 15-18 16q-10 1-18-4l-10 3Z','#A9B7DC',I,3)+p('M15-14l9 3-8 3Z',O,I,2)+c(8,-15,2.2,I)+lijn('M-12-4q8 7 16-1',2.6)+p('M-4 4v8M4 3v9','',K,3));}
  function hond(poot){return g(140,122,lijn('M-28-4q-10-8-8-18',5)+v(-28,-12,46,24,'#C98544',I,3,11)+p('M-22 8v26h8v-22M4 8v26h8v-22','#C98544',I,3)+(poot?p('M-20 2l-20-12-5 7 18 15Z','#C98544',I,3):'')+g(22,-18,c(0,0,15,'#C98544',I)+p('M-8-12q-14 2-11 20q10 0 12-12Z','#8A5527',I,2.6)+c(4,-3,2.4,I)+c(14,2,3.6,I)+lijn('M4 8q5 3 9-1',2.4)),poot?'scale(-1 1)':'');}
  var DING={
    regen:druppels(),sneeuw:druppels(1)+p('M0 164q40-9 90-3t110-2 100 2v40H0Z','#fff'),
    maan:p('M44 14a24 24 0 1 0 26 32a20 20 0 0 1-26-32Z',Y,I,3)+c(110,24,2,W)+c(146,46,2,W)+c(20,78,2,W)+c(128,82,1.6,W),
    vaart:lijn('M6 104h28M0 124h34M8 144h26',4,' opacity=".7"'),vaart2:lijn('M104 112h28M104 132h36',4,' opacity=".55"'),
    zz:zz(112),zz2:txt(248,76,20,'z',B)+txt(266,62,26,'z',B),
    duif:duif(206,2),duif2:g(60,44,duif(0,0),'rotate(-14)'),
    koffer:v(128,124,46,38,K,I,3.4,5)+lijn('M142 124v-9h18v9',3.4)+lijn('M138 125v36M164 125v36',2.6)+c(151,143,5,Y,I,2),
    telefoon:lijn('M136 162l12-34 12 34M148 128v34',3.4)+v(135,92,26,40,I,I,3,5)+v(139,97,18,27,L)+c(148,128,1.6,W),
    paraplu:lijn('M86 92V54',4)+p('M34 64a52 46 0 0 1 104 0q-9-8-17 0q-9-8-17.5 0q-9-8-17.5 0q-9-8-17.5 0q-9-8-17 0q-8-8-17.5 0Z',K,I,3.4)+lijn('M86 18v-7',4)+lijn('M69 62q0-32 17-43q17 11 17 43',2.6),
    kussen:p('M226 148q36 8 74 0q5 10 0 17q-38 6-74 0q-5-8 0-17Z',L,I,3.4),
    ster:p('M182 84l3 14 13-7-7 13 14 4-14 4 6 13-13-6-4 14-4-14-12 6 6-13-13-4 13-4-6-13 13 7Z',Y,I,3),
    sneeuwbal:c(42,138,26,'#fff',I,3.4)+p('M58 128q6 18-10 28','','#B9C8EE',4),
    muts:p('M58 104q0-34 27-34t27 34Z',B,I,3.4)+v(53,98,64,13,W,I,3.2,6)+c(85,68,8,K,I,3),
    pomp:v(136,116,14,46,O,I,3.2,3)+lijn('M143 116V94M130 94h26',4.5)+lijn('M137 154q-10 8-20-8',3)+v(128,158,30,6,I),
    boek:p('M124 156q14-8 26 0q12-8 26 0v-26q-14-8-26 0q-12-8-26 0Z',W,I,3.2)+lijn('M150 130v26M131 136h11M131 143h11M158 136h11M158 143h11',2.2),
    kado:v(130,128,40,34,Y,I,3.2,3)+p('M150 128v34M130 143h40','',K,6)+p('M150 127q-16-2-13-11t13 11q0-14 11-12t-11 12','',K,4),
    sok:p('M180 40V6q0-8 8-8h34q8 0 8 8v34Z',K,I,3.4)+p('M180 12h50M180 24h50','',W,5)+v(177,34,56,10,W,I,3,4),
    krant:p('M116 126l26-6 26 6v34l-26-6-26 6Z',W,I,3.2)+lijn('M142 120v34',2.4)+lijn('M121 132l16-4M121 139l16-4M121 146l16-4M147 128l16 4M147 135l16 4',2.2),
    hond:hond(),hond2:hond(1),
    netman:c(252,96,11,W,I,3)+c(280,96,11,W,I,3)+c(250,98,4,I)+c(278,98,4,I)+p('M256 118q10 8 20 0','',I,3.6),netmoe:c(252,96,11,W,I,3)+c(280,96,11,W,I,3)+p('M241 96a11 11 0 0 1 22 0ZM269 96a11 11 0 0 1 22 0Z',L,I,2.6)+c(252,101,3.4,I)+c(280,101,3.4,I)+p('M256 124q10-9 20 0','',I,3.6),ballen:g(262,142,voetbal(20),'scale(.42)')+g(232,146,voetbal(60),'scale(.34)')+g(288,146,voetbal(100),'scale(.34)'),
    lat:g(268,26,c(-9,0,6,W,I,2.4)+c(9,0,6,W,I,2.4)+c(-11,1,2.4,I)+c(7,1,2.4,I)),
  };
  var LUCHT={a:'#CFDDFB',g:'#FFE7B0',k:'#FBD3C7',m:'#D2ECDB',n:'#33478F'},VOOR={kussen:1,regen:1,sneeuw:1};
  /* een plaatje: eerst de tekst (gewone html, dus die past altijd), daaronder de tekening */
  function plaatje(s,H){
    var d=s.split('~'),tk=d[0].trim().split(/\s+/),lucht='a',b='',pl='lui',achter='',voor='',net='',i;
    tk.forEach(function(q){if (LUCHT[q]) lucht=q;else if (/^b=/.test(q)) b=q.slice(2);else if (/^p=/.test(q)) pl=q.slice(2);else if (DING[q]){if (VOOR[q]) achter+=DING[q];else voor+=DING[q];}});if (lucht==='n') voor=voor.replace(/#204ECF/g,'#FFD257');
    for (i=0;i<7;i++) net+='M'+(238+i*14)+' 40V164M228 '+(54+i*18)+'H300';
    var t=d.slice(1).map(function(q){return{w:q.charAt(0),t:q.slice(2)};});
    var gras=p('M0 160h300v40H0Z',lucht==='n'?'#24593F':'#7CC08F')+lijn('M0 160h300',4)+p('M18 172l5-7 4 7M108 176l5-7 4 7M270 176l5-7 4 7','',lucht==='n'?'#163B2A':GD,2.6);
    return '<li class="kkp-pl kkp-'+lucht+'" style="background:'+LUCHT[lucht]+'"><div class="kkp-bl'+(t.length>1?' kkp-twee':'')+'">'+(t.length?t.map(function(q,j){return '<p class="kkp-b kkp-'+q.w.toLowerCase()+'"><span class="kk-sr">'+(q.w==='B'?'Bal: ':q.w==='N'?'Het net: ':'Paal: ')+'</span>'+H.esc(q.t)+'</p><svg class="kkp-st kkp-'+q.w.toLowerCase()+j+'" viewBox="0 0 20 20" preserveAspectRatio="none" aria-hidden="true">'+p('M0 0L'+(q.w==='B'?'4':'12')+' 20L17 0',W,I,2.5,' vector-effect="non-scaling-stroke" stroke-linejoin="round"')+'</svg>';}).join(''):'<p class="kk-sr">Niemand zegt iets.</p>')+'</div><svg class="kkp-t" viewBox="0 0 300 182" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+'<g opacity=".5">'+p(net,'',lucht==='n'?L:I,1.3)+'</g>'+gras+achter+paal(206,pl)+(b?balMan(b):'')+voor+'</svg></li>';
  }
  function stripHtml(s,H){return '<section><div class="kkp-kop"><h3>Bal <i>&amp;</i> Paal</h3><p>'+H.esc(s[1])+'</p></div><ol class="kkp-rij">'+s[2].split('|').map(function(q){return plaatje(q,H);}).join('')+'</ol></section>';}

  /* ---------- de cartoon van de week (vanaf 2.2) ----------
     Alleen de bal, de paal en het net praten: spelers heten naar echte mensen */
  var CT={pen:'sip',laat:'blij',comeback:'duizel',hattrick:'lach',rood:'oeps',groot:'moe',nul:'vraag'},CP={pen:'trots',laat:'moe',comeback:'trots',hattrick:'groot',rood:'dicht'};
  function cartoon(a,H){
    var k=a.cartoon,w=k.spreker,s=w==='net'?'k '+(k.scene==='nul'?'netman':'netmoe ballen')+' b='+(k.scene==='nul'?'slaap':'lach')+'~N ':w==='paal'?'g b='+(CT[k.scene]||'blij')+' p='+(CP[k.scene]||'lui')+'~P ':(k.scene==='groot'?'m':'a')+' b='+(CT[k.scene]||'blij')+'~B ';
    return '<div class="kkp"><ol class="kkp-rij kkp-een">'+plaatje(s+k.ballon,H)+'</ol></div>';
  }

  /* ---------- Wie ben ik? Alleen feiten uit de topscorers ---------- */
  function letters(n){return (n.match(/[a-zà-žß-öø-ÿĀ-žȘ-ț]/gi)||[]).length;}
  function wieVraag(X,H){
    var l=(X.scorers||[]).filter(function(q,i,a){return q&&q.naam&&q.g>0&&a.findIndex(function(z){return z.naam===q.naam;})===i;}),r=zaad(H,'pret-wie-'+sleutel(X));if (l.length<3) return null;
    var ik=l[Math.floor(r()*Math.min(3,l.length))],an=meng(l.filter(function(q){return q!==ik;}),r),eerste=function(q){return q.naam.charAt(0).toUpperCase();},ander=an.filter(function(q){return q.club!==ik.club||eerste(q)!==eerste(ik);}).slice(0,2);
    if (ander.length<2) return null;
    var h=[],keus=meng([ik].concat(ander),r),n=letters(ik.naam),laatste=ik.naam.charAt(ik.naam.length - 1).toLowerCase(),weg=[],met=function(f){var w=ander.map(function(q){return f(q)!==f(ik);});weg.push(w);return w.filter(Boolean).length;};
    h.push([met(function(q){return q.g;}),'Bij de topscorers staat deze speler op '+ik.g+(ik.g===1?' goal.':' goals.')]);
    h.push([met(function(q){return letters(q.naam);}),'De hele naam heeft '+n+' letters. Tel maar na.']);
    h.push([met(function(q){return q.naam.charAt(q.naam.length - 1).toLowerCase();}),'De naam eindigt op een '+laatste+'.']);
    h.push([met(eerste)+0.1,'De naam begint met een '+eerste(ik)+'.']);
    var bij=met(function(q){return q.club;});if (bij) h.push([bij+0.2,'Deze speler speelt bij '+ik.club+'.']);
    /* van vaag naar duidelijk: de hint die het meeste weggeeft, komt als laatste */
    h=h.map(function(q,i){return [q[0],i,q[1],weg[i]];}).sort(function(a,b){return a[0] - b[0]||a[1] - b[1];});
    /* de eerste hint laat minstens een ander gezicht over. Weten we het dan met drie hints nog niet, dan de drie sterkste */
    var vaag=h.filter(function(q){return q[0]<2;}).pop(),drie=vaag?[vaag].concat(h.filter(function(q){return q!==vaag;}).slice(-2)):h.slice(-3);
    if (![0,1].every(function(j){return drie.some(function(q){return q[3][j];});})) drie=h.slice(-3);
    h=drie.map(function(q){return q[2];});
    return{ik:ik,keus:keus,h:h};
  }
  function wieHtml(X,H){
    var q=wieVraag(X,H),s=staat[sleutel(X)];if (!q) return '';var klaar=s.raak,n=s.open;
    var uit=klaar?'Goed! Het is '+q.ik.naam+'. '+(n<=1?'En dat met maar één hint.':'Je had '+n+' hints nodig.'):s.mis.length?q.keus[s.mis[s.mis.length - 1]].naam+' is het niet.'+(n<3?' Pak nog een hint.':' Lees de hints nog eens.'):'Weet je het al? Kies een gezicht.';
    return '<section class="kkp-vak" data-kkblok="wie"><p class="kk-lab">Puzzel</p><h3 class="kk-k2">Wie ben ik?</h3><p>Het is een van de topscorers. Lees de hints en kies.</p><div class="kkp-wr"><ol class="kkp-h">'+q.h.map(function(t,i){return '<li'+(i<n?' tabindex="-1"':'')+'>'+(i<n?'<b>'+(i+1)+'</b><span>'+H.esc(t)+'</span>':'<button type="button" data-kkpret="hint|'+i+'"'+(i===n?'':' disabled')+'><b>'+(i+1)+'</b><span>'+(i===n?'Tik voor hint '+(i+1):'Nog dicht')+'</span></button>')+'</li>';}).join('')+'</ol><div class="kkp-gz">'+q.keus.map(function(k,i){
      var mis=s.mis.indexOf(i)>=0,ja=klaar&&k===q.ik,kl=H.ring(H.volClub({naam:k.club}));
      return '<button type="button" data-kkpret="wie|'+i+'" class="'+(ja?'kkp-ja':'')+'"'+(mis||klaar?' disabled':'')+'><svg viewBox="0 0 120 120" aria-hidden="true">'+H.gzIn(k.naam,60,60,56,kl,ja?'blij':'neutraal')+(mis?p('M26 26L94 94M94 26L26 94','',K,9):'')+'</svg><span>'+H.esc(k.naam)+'</span></button>';}).join('')+'</div></div><p class="kkp-uit" role="status">'+H.esc(uit)+'</p></section>';
  }

  /* ---------- Zoek de vijf verschillen ----------
     Elk ding staat in zijn eigen vak en heeft twee gedaantes:[naam,eerste,tweede,tekenen(u,kleur)]. Midden van het vak is 0,0;
     de vloer ligt op 30. Elk vak is een knop, ook als er niets anders is: zo verklapt de tab-toets niets. */
  function fan(k,in_,haar){return p('M-26 40q0-24 26-24t26 24Z',k[0],I,3)+c(0,0,19,k[1],I,3)+p('M-19-3a19 19 0 0 1 38 0q-19-11-38 0Z',haar||'#5A3A22',I,2.6)+c(-7,2,2.6,I)+c(7,2,2.6,I)+in_;}
  var MOND=p('M-7 8q7 8 14 0Z',K,I,2.4);
  var KAST=[
    ['de bal','een voetbal','een meloen',function(u){return u?c(0,4,26,'#4FA864',I)+p('M-14-18q-10 22 0 44M0-22v52M14-18q10 22 0 44','','#24613A',4):g(0,4,voetbal(0),'scale(.66)');}],
    ['de klok','drie uur','negen uur',function(u){return c(0,2,27,W,I,4)+p('M0 2V-15M0 2H'+(u?-15:15),'',I,4.5)+lijn('M0-21v3M0 22v3M-21 2h-2M21 2h2',3);}],
    ['de schoen','een voetbalschoen','een klomp',function(u){return u?p('M-30 2q0-13 15-11q8 15 21 7q13-3 26-15q5 22-5 37q-4 10-17 10h-30q-13 0-10-28Z',Y,I)+p('M10 8q7 3 9 11','',K,4):p('M-28-12h20q6 14 20 16q20 2 20 20h-60Z',K,I)+p('M-4-2l8-6M4 4l8-6','',W,3.4)+lijn('M-24 26v5M-10 26v5M10 26v5M24 26v5',5);}],
    ['de fles','een fles water','een fles met een vis erin',function(u){return p('M-7-28h14v10q11 6 11 16v32h-36v-32q0-10 11-16Z','#DCEBFF',I)+p('M-16 4h32v24h-32Z',L)+(u?p('M-9 16q8-9 16 0l6-5v10l-6-5q-8 9-16 0Z',O,I,2):'')+v(-8,-31,16,8,K,I);}],
    ['de pot','een plant','een cactus',function(u){return(u?p('M-9 10v-28q0-9 9-9t9 9v28ZM9-2h6q5 0 5-6v-6M-9 2h-6q-5 0-5-6v-4',G,I,3.4):p('M0 10q-26-6-22-28q20 2 22 22q0-24 18-30q8 24-18 36',G,I))+p('M-17 8h34l-5 22h-24Z',K,I);}],
    ['het shirt','een shirt met nummer 7','een shirt met nummer 1',function(u){return p('M-14-25q14 9 28 0l20 12-8 15-9-4v32h-34v-32l-9 4-8-15Z',B,I)+txt(0,20,27,u?'1':'7',W);}],
    ['het bord','een tekening met pijlen','een tekening van een lachend gezicht',function(u){return v(-34,-25,68,48,'#2E7A55',I,4,2)+lijn('M-20 23l-6 8M20 23l6 8',4)+(u?c(-9,-7,3,W)+c(9,-7,3,W)+p('M-15 3q15 16 30 0','',W,3.4):p('M-26 12q14-28 32-14l-8-6M6-2l-9 4M14 8l10 10M24 8l-10 10','',W,3));}],
    ['de kat','de kat is wakker','de kat slaapt',function(u){return lijn('M26 20q14-6 8-24',6)+p('M-24 30q-4-26 20-28q30 0 30 28Z','#8D9AC0',I)+p('M-24-4l-2-18 11 7h12l11-7-2 18q-2 14-15 14t-15-14Z','#8D9AC0',I)+(u?lijn('M-18-3q3 4 7 0M-6-3q3 4 7 0',2.8):c(-14,-4,4.4,Y,I,2)+c(-3,-4,4.4,Y,I,2)+c(-14,-4,1.6,I)+c(-3,-4,1.6,I))+p('M-10 3h4l-2 2Z',K,I,1.6);}],
    ['de pion','een oranje pion','een pion met een feesthoed',function(u){return p('M-9-20h18l12 44h-42Z',O,I)+p('M-13-6h26l3 12h-32Z',W,I,2.6)+v(-28,23,56,8,O,I)+(u?p('M-11-18L0-37L11-18Z',B,I,2.6)+c(0,-36,3.4,Y,I,2):'');}],
    ['op de rand','twee sokken','één sok',function(u){var s=function(x){return p('M'+x+' -24h14v30l11 11q4 12-8 13h-9l-8-14Z',W,I)+p('M'+(x+1)+' -15h12M'+(x+1)+' -7h12','',K,4.4);};return s(u?-12:-30)+(u?'':s(4));}]
  ];
  var VOLK=[
    ['een supporter','met een pet op','met een pan op',function(u,k){return fan(k,MOND+(u?p('M-19-6v-18h38v18ZM19-18h17','#AEB9D6',I,3.4):p('M-19-6q0-20 19-20t19 20h15',K,I,3.4)));}],
    ['een supporter','met een zonnebril','zonder bril',function(u,k){return fan(k,MOND+(u?'':v(-16,-4,14,10,I,'',0,3)+v(2,-4,14,10,I,'',0,3)+lijn('M-4-1h8',3)));}],
    ['een supporter','met een rode sjaal','met een gele sjaal',function(u,k){return fan(k,MOND+p('M-18 17q18 9 36 0v10q-18 9-36 0ZM6 24h11v17h-11Z',u?Y:'#D63A2F',I),'#1F1A17');}],
    ['een supporter','hij juicht','hij slaapt',function(u,k){return lijn(u?'M0 0':'M-22 26L-31-14M22 26L31-14',12)+p(u?'M0 0':'M-22 26L-31-14M22 26L31-14','',k[1],7)+p('M-26 40q0-24 26-24t26 24Z',k[0],I)+c(0,0,19,k[1],I)+p('M-19-3a19 19 0 0 1 38 0q-19-11-38 0Z','#C9782B',I,2.6)+(u?lijn('M-11 3q4 4 8 0M3 3q4 4 8 0',2.8)+c(0,11,3,I)+txt(25,-12,20,'z',W)+txt(35,-24,15,'z',W):lijn('M-11 2q4-6 8 0M3 2q4-6 8 0',2.8)+p('M-9 7q9 13 18 0Z',K,I,2.4));}],
    ['op een stoel','een supporter','een kip',function(u,k){return u?p('M-24 40q-10-34 14-30q-4-28 12-28t13 20q14 6 11 38Z',W,I)+p('M-6-18q-2-10 5-8q2-8 8-3q8-2 5 9Z',K,I,2.6)+p('M15-6l13 4-13 6Z',O,I,2.4)+c(6,-6,2.8,I)+lijn('M-14 20q10 10 22 0',3):fan(k,MOND,'#E2B04A');}],
    ['een supporter','met een snor','zonder snor',function(u,k){return fan(k,(u?'':p('M0 7q-5-4-15 3q9 6 15 1q6 5 15-1q-10-7-15-3Z',I))+lijn('M-5 13q5 3 10 0',2.4),'#8C8C94');}],
    ['een supporter','met patat','met een ijsje',function(u,k){return fan(k,MOND+(u?p('M16 18h16l-8 24Z','#E2A75C',I,2.6)+c(24,12,10,'#FBC6D2',I,2.6):p('M15 20V6M21 20V2M27 20V5M33 20V8','',Y,5)+p('M11 16h26l-4 24h-18Z',K,I,2.6)),'#1F1A17');}],
    ['op een stoel','een supporter met een strik','een grote plant',function(u,k){return u?p('M0 14q-30-4-28-32q24 0 28 26q-4-32 14-36q16 20-14 42q14-22 30-12q-2 18-30 16',G,I)+p('M-18 14h36l-5 26h-26Z',K,I):fan(k,MOND+p('M0-19l-14-8v14ZM0-19l14-8v14Z',K,I,2.6),'#5A3A22');}],
    ['een supporter','met een blauwe muts','met een groene muts',function(u,k){return fan(k,MOND+p('M-19-6q0-20 19-20t19 20Z',u?G:B,I)+v(-22,-10,44,8,W,I,2.6,4)+c(0,-28,5,W,I,2.4));}]
  ];
  VOLK.push(['een supporter','met een bord waar HUP op staat','met een bord waar HAP op staat',function(u,k){return fan(k,MOND,'#C9782B')+v(-26,16,52,23,W,I,3,2)+txt(0,35,20,u?'HAP':'HUP','#C2331B');}]);
  var BOVEN=[
    ['de zon','een gewone zon','een zon met een bril',function(u){return p('M0-31v62M-31 0h62M-22-22l44 44M-22 22l44-44','',O,5)+c(0,0,20,Y,I)+(u?v(-15,-7,13,10,I,'',0,3)+v(2,-7,13,10,I,'',0,3)+lijn('M-4-4h8',3):c(-6,-2,2.4,I)+c(6,-2,2.4,I))+lijn('M-6 7q6 5 12 0',2.6);}],
    ['het scorebord','er staat 2-1','er staat 2-7',function(u){return v(-38,-24,76,44,'#0B1029',I,3,4)+v(-35,-21,70,38,'',L,2,2)+txt(0,9,27,u?'2-7':'2-1',Y);}],
    ['in de lucht','een vogel','een vliegtuig',function(u){return u?p('M-32 2q0-7 8-7h36q18 2 20 9q-4 6-18 6h-38ZM-32 2l-6-15h9l8 9M-6 8l-10 17h9l16-17',W,I)+c(4,1,2.4,B)+c(13,1,2.4,B):g(0,4,duif(0,0),'scale(1.15)');}],
    ['aan de paal','een vlag','een onderbroek',function(u){return lijn('M-26 36V-30',5)+(u?p('M-24-24h50l-4 30h-15l-6-12-6 12h-15Z',W,I)+c(-8,-12,3,K)+c(12,-13,3,K)+c(-14,-1,3,K):p('M-24-26q14-7 27 0t25 0v34q-12 7-25 0t-27 0Z',B,I)+p('M-24-9q14-7 27 0t25 0','',W,9));}],
    ['de ballon','een ronde ballon','een ballon als een ster',function(u){return lijn('M0 16q-8 10 2 22',2.6)+p(u?'M0-32l8 16 18 2-13 12 4 18-17-9-17 9 4-18-13-12 18-2Z':'M0 18q-20-12-20-28a20 20 0 0 1 40 0q0 16-20 28Z',K,I)+(u?'':p('M-10-14q2-8 8-9','',W,4));}]
  ];
  var ONDER=[
    KAST[0],KAST[2],KAST[7],KAST[8],
    ['de hoekvlag','een vlag','een bloem',function(u){return lijn('M0 31V-24',5)+(u?g(0,-14,c(0,-10,8,W,I,2.4)+c(10,-2,8,W,I,2.4)+c(6,9,8,W,I,2.4)+c(-6,9,8,W,I,2.4)+c(-10,-2,8,W,I,2.4)+c(0,0,7,Y,I,2.4))+p('M0 18q14-2 16-12q-14 0-16 12',G,I,2.4):p('M1-26l28 10-28 12Z',O,I));}],
    ['de emmer','een lege emmer','een emmer met een eend',function(u){return(u?p('M-18 14q-2-14 12-12q-2-18 12-18q13 2 9 15q-2 14-16 15Z',Y,I)+c(7,-7,2.4,I)+p('M14-6l11 2-10 5Z',O,I,2):'')+p('M-21 4h42l-6 27h-30Z',L,I)+p('M-21 4q21 '+(u?'40 42 0':'-44 42 0'),'',I,3);}]
  ];
  function verschilData(X,H){
    var r=zaad(H,'pret-zoek-'+sleutel(X)),kast=Math.floor(editie(X) / 2) % 2===1,kol=kast?4:5,w=400 / kol,h=kast?100:75,l;
    l=kast?meng(KAST.concat(ONDER.slice(4)),r):meng(BOVEN,r).concat(meng(VOLK,r),meng(ONDER,r).slice(0,5));
    var d=l.map(function(q,i){return{n:q[0],a:q[1],b:q[2],f:q[3],x:(i % kol+.5)*w,y:Math.floor(i / kol)*h+h / 2,v:r()<.5?0:1,k:[[B,K,O,W,G,L][Math.floor(r()*6)],['#F6CDA6','#C98B5B','#8D5A3A','#F3BE93'][Math.floor(r()*4)]],i:i};});
    /* in elke rij minstens een verschil: zo zit niet alles bij elkaar */
    var an=[],nog=[];
    for (var j=0;j*kol<d.length;j++){var rij=meng(d.slice(j*kol,j*kol+kol),r);an.push(rij[0]);nog=nog.concat(rij.slice(1));}
    an=an.concat(meng(nog,r)).slice(0,5);
    return{kast:kast,d:d,an:an,w:w,h:h};
  }
  function tafereel(q,tweede){
    var a,i;
    if (q.kast){a=v(0,0,400,300,'#F1D9B8')+p('M0 0h400v300h-400Z','','#8A5527',10);for (i=1;i<4;i++) a+=v(0,i*100 - 11,400,11,'#B9783F')+p('M0 '+(i*100 - 11)+'h400','','#6E4220',2.4);}
    else{a=v(0,0,400,80,'#BFD5FB')+v(0,76,400,74,'#3D5FC4')+v(0,150,400,78,'#2C4BA8')+lijn('M0 76h400M0 150h400',3)+v(0,225,400,75,'#66B37D')+v(0,217,400,11,W,I,3)+p('M0 292h400','',W,5);}
    return a+q.d.map(function(o){return g(o.x,o.y+(q.kast||o.i>14?0:o.i>4?-3:0),o.f(tweede&&q.an.indexOf(o)>=0?1 - o.v:o.v,o.k),q.kast?'scale(1.24)':o.i<5||o.i>14?'':'scale(.92)');}).join('');
  }
  function kring(o,w,nieuw,m){var d='M4-33C-'+w+' -40 -'+w+' 34 0 34C'+w+' 35 '+(w - 2)+' -35 -6 -31';return g(o.x,o.y,p(d,'',W,8)+p(d,'','#C2331B',4.5,' pathLength="100" class="'+(nieuw?'kkp-nw':'')+'"'),'scale('+m+')');}
  function verschilHtml(X,H){
    var q=verschilData(X,H),s=staat[sleutel(X)],n=s.vind.length,klaar=n===5;
    var t=klaar?'Alle vijf gevonden! Jij hebt goede ogen.':s.zeg||'Tik op een plek die anders is.';
    function plaat(nr){
      return '<div class="kkp-pz"><svg viewBox="0 0 400 300" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+tafereel(q,nr)+s.vind.map(function(i){return kring(q.d.filter(function(o){return o.i===i;})[0],54,i===s.net,q.h/75);}).join('')+'</svg>'+q.d.map(function(o){
        var va=o.v?o.b:o.a,vb=q.an.indexOf(o)>=0?(o.v?o.a:o.b):va,st='left:'+r1((o.x - q.w / 2) / 4)+'%;top:'+r1((o.y - q.h / 2) / 3)+'%;width:'+r1(q.w / 4)+'%;height:'+r1(q.h / 3)+'%';
        return '<button type="button" data-kkpret="zoek|'+o.i+'|'+nr+'" style="'+st+'"'+(nr?' tabindex="-1" aria-hidden="true"':' aria-label="'+H.esc(o.n.charAt(0).toUpperCase()+o.n.slice(1)+'. Eerste plaatje: '+va+'. Tweede plaatje: '+vb+'.'+(s.vind.indexOf(o.i)>=0?' Gevonden.':''))+'"')+(klaar?' disabled':'')+'></button>';}).join('')+'</div>';
    }
    return '<section class="kkp-vak" data-kkblok="zoek"><p class="kk-lab">Puzzel</p><div class="kkp-zk"><h3 class="kk-k2">Zoek de vijf verschillen</h3><p class="kkp-tel"><span aria-hidden="true">'+[0,1,2,3,4].map(function(i){return '<i'+(i<n?' class="kk-v"':'')+'></i>';}).join('')+'</span>'+n+' van 5</p></div><div class="kkp-twee2" role="group" aria-label="'+(q.kast?'Twee plaatjes van de kast in de kleedkamer':'Twee plaatjes van de tribune')+'">'+plaat(0)+plaat(1)+'</div><div class="kkp-onder"><p class="kkp-uit" role="status" tabindex="-1">'+H.esc(t)+'</p>'+(klaar?'':'<button type="button" class="kk-kn kk-rand" data-kkpret="tip">Geef een tip</button>')+'</div></section>';
  }

  /* ---------- advertenties en de mop ---------- */
  function adsHtml(X,H){
    var e=editie(X),l=[0,1,2].map(function(i){return uitRij(ADS,'ads',X,H,e*3+i).split('|');});
    return '<section class="kkp-ads"><h3 class="kk-rub">Kleine advertenties</h3><ul>'+l.map(function(a){return '<li><b>'+H.esc(a[0])+'</b><p>'+H.esc(a[1])+'</p></li>';}).join('')+'</ul></section>';
  }
  function mopHtml(X,H){
    var m=uitRij(MOPPEN,'mop',X,H,editie(X)).split('|'),s=staat[sleutel(X)];
    return '<section class="kkp-mop" data-kkblok="mop"><p class="kk-hand">mop van de week</p><p class="kkp-mv">'+H.esc(m[0])+'</p><div class="kkp-ma">'+(s.mop?'<p tabindex="-1" class="kkp-clou">'+H.esc(m[1])+'</p>':'<button type="button" class="kk-kn" data-kkpret="mop">Ik geef het op</button><p class="kkp-clou kkp-dicht" aria-hidden="true">'+H.esc(m[1])+'</p>')+'</div></section>';
  }

  /* ---------- de pagina ---------- */
  function klaar(X,H){nu={X:X,H:H};var k=sleutel(X);if (!staat[k]) staat[k]={open:1,mis:[],raak:false,vind:[],net:-1,zeg:'',mop:false};return staat[k];}
  function puzzel(X,H){return (editie(X) % 2===0&&wieHtml(X,H))||verschilHtml(X,H);}
  function html(X,H){
    if (!X||!H) return '';klaar(X,H).net=-1;
    return '<div class="kkp">'+stripHtml(kiesStrip(X,H,1),H)+puzzel(X,H)+'<div class="kkp-rest">'+adsHtml(X,H)+mopHtml(X,H)+'</div></div>';
  }
  function strip(X,H){if (!X||!H) return '';return '<div class="kkp">'+stripHtml(kiesStrip(X,H,0),H)+'</div>';}
  function opnieuw(b,naam,h,f){var blok=b.closest('[data-kkblok]'),o=blok&&blok.parentNode,x;if (!blok) return;blok.outerHTML=h;x=o.querySelector('[data-kkblok="'+naam+'"]');x=x&&(x.querySelector(f)||x.querySelector('.kkp-uit'));if (x){if (!x.hasAttribute('tabindex')&&x.tagName!=='BUTTON') x.setAttribute('tabindex','-1');x.focus({preventScroll:true});}x=o.querySelector('[data-kkblok="'+naam+'"] .kkp-uit');if (x) setTimeout(function(){x.textContent=x.textContent;},60);}
  function klik(ev){
    var b=ev&&ev.target&&ev.target.closest&&ev.target.closest('[data-kkpret]');if (!b||!nu||b.disabled) return false;
    var d=b.getAttribute('data-kkpret').split('|'),X=nu.X,H=nu.H,s=klaar(X,H),i=+d[1];
    if (d[0]==='mop'){s.mop=true;opnieuw(b,'mop',mopHtml(X,H),'.kkp-clou');}
    else if (d[0]==='hint'){s.open=Math.max(s.open,i+1);opnieuw(b,'wie',wieHtml(X,H),'.kkp-h li:nth-child('+(i+1)+')');}
    else if (d[0]==='wie'){var w=wieVraag(X,H);if (w&&!s.raak&&s.mis.indexOf(i)<0){if (w.keus[i]===w.ik) s.raak=true;else s.mis.push(i);opnieuw(b,'wie',wieHtml(X,H),'.kkp-uit');}}
    else if (d[0]==='zoek'||d[0]==='tip'){
      var q=verschilData(X,H),over=q.an.filter(function(o){return s.vind.indexOf(o.i)<0;}),o=q.an.filter(function(z){return z.i===i;})[0],oud=s.vind.indexOf(i)>=0;s.net=-1;
      if (d[0]==='tip'){if (over.length){var t=over[0],rij=Math.floor(t.y / q.h);s.zeg='Kijk eens goed op '+(q.kast?['de bovenste plank','de middelste plank','de onderste plank']:['de bovenste rij','de tweede rij','de derde rij','de onderste rij'])[rij]+', '+(t.x<150?'links.':t.x>250?'rechts.':'in het midden.');}}
      else if (oud) s.zeg='Die had je al. Zoek verder.';
      else if (o){s.vind.push(i);s.net=i;s.zeg='Ja! Die is anders.'+(over.length>1?' Nog '+(over.length - 1)+' te gaan.':'');}
      else s.zeg='Hier is alles hetzelfde.';
      opnieuw(b,'zoek',verschilHtml(X,H),s.vind.length===5?'.kkp-uit':'[data-kkpret="'+b.getAttribute('data-kkpret')+'"]');
    }else return false;
    return true;
  }
  window.CBKRANTPRET = { html: html, strip: strip, cartoon: cartoon, klik: klik };
})();
