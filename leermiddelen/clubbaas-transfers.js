/* ============================================================================
   CLUBBAAS, update 2.2: het scherm Transfers met Kopen, Mijn selectie en Andere clubs, en het transferplan als de markt dicht is.
   clubbaas.js laadt dit bestand (metTransfers) zodra 2.2 open is en je Transfers opent. Gaat dat mis, dan tekent clubbaas-later.js het oude scherm.
   K is de kern (window.CBKERN). Alles staat in #cb-transfers onder .tm; de opmaak staat in clubbaas-transfers.css.

   Ingang (window.CBTRANS): teken(extra)   'stil' tekent opnieuw en laat staan wat er stond; 'selectie', 'andere' of 'kopen' opent dat deel.
   De server beslist alles: deze pagina rekent alleen voor wat een koop betekent (reken) en stuurt opdrachten door. Na elke opdracht en na het
   sluiten van de markt haalt ververs() de spelers, de veilingen en het venster opnieuw op, in een vraag.

   Knoppen: data-a is de opdracht (A), data-v en data-n zijn waarden. Formulieren: data-f (F).
   ============================================================================ */
(function(){
'use strict';
var K=window.CBKERN;
if(!K||window.CBTRANS||typeof K.naOpdracht!=='function'||!K.C.icoon)return;   /* een oud bestand uit de voorraad: dan het oude scherm */
var C=K.C,R=C.REGELS,esc=K.esc,$=function(i){return document.getElementById(i)},DAG=864e5;
var LIN={KEE:['keeper','Keepers','in het doel'],VER:['verdediger','Verdedigers','achterin'],MID:['middenvelder','Middenvelders','op het middenveld'],AAN:['aanvaller','Aanvallers','voorin']};
/* d: wat de server gaf, in een vorm. r: de sommen daarbij. c: je club. plan: het transferplan of null. ui: wat er op het scherm open staat */
var d,r,c,plan,ui=nieuw(),MARKT=null,VS=null,VSA={},misM=false,misV=false,bezigM=false,bezigV=false,wachtM=0;
function nieuw(){return{tab:'kopen',deel:'elftal',sel:{},meer:{},loopt:null,vers:'',plek:-1,kand:null,zeker:null,net:null,filter:'alles',sort:K.ls('cb-marktsort')||'beter',betaal:K.ls('cb-marktbetaal')==='1',zoek:'',alle:false,dlg:null,bod:{},vs:{},div:0,club:'',lijn:'alles',ant:{},doel:{},reken:false,vr:'|'}}
function nu(){return K.nu()}
function m(n){return K.munt(Math.round(n))}
function k1(n){return n.toFixed(1).replace('.',',')}
function pl(n,a,b){return n+' '+(n===1?a:b)}
function ic(n,s,k){return C.icoon(n,s||20,{klasse:k==null?'ic-effen':k})}
function achter(n){return n.split(' ').slice(1).join(' ')||n}

/* ---------- de gegevens ---------- */
var LEEGVS={dicht:'',clubs:[],div:0,toon:0,divs:[],kruis:null,koop:{n:0,max:R.vsWeekMax},in:[],uit:[],huur:[],leeg:true};
/* alles in een vorm. Een speler die net gekocht is, kan nog even in de oude lijst staan */
function pak(){
  c=K.club;if(K.marktLijst)MARKT=K.marktLijst;if(K.vsData&&K.vsData!==VS&&!K.vsData.leeg&&K.vsData.toon===K.vsData.div){VS=K.vsData;VSA={}}
  var l=K.liga||{},g=l.legende,eigen={};c.spelers.forEach(function(s){eigen[s.id]=1});
  d={club:c,liga:Object.assign({},l,{venster:Object.assign({tot:R.transferTot,weer:'seizoen',dicht:0,opent:0},l.venster,{open:!!l.open}),legende:g&&!g.geen?g:null,pupil:l.pupil||null}),
    markt:{laadt:!MARKT,spelers:(MARKT||[]).filter(function(s){return !eigen[s.id]}),veilingen:K.veilLijst||[]},vs:VS||LEEGVS,vsAnder:VSA};
  r=reken();plan=planNu(c.plan)}
/* het plan van de server op het veld van nu: koos je intussen een andere formatie, dan hoort het bij de zwakste plek in die linie */
function planNu(p){if(!p||!r.per[p.pos])return null;return{pos:p.pos,kw:p.kw,plek:r.plekken[p.plek]&&r.plekken[p.plek].pos===p.pos?p.plek:r.per[p.pos].plek}}
/* de sommen, precies zoals de server ze maakt */
function reken(){
  var LL=['KEE','VER','MID','AAN'],p0=C.plekken(c.formatie),max=R.selectieMax(c.complex),inBod=Object.keys(c.biedt||{}).length,inVs=c.vsGeld?Object.keys(c.vsGeld).length:d.vs.uit.length,per={};
  /* zoveel telt iemand op plek i: in zijn eigen linie zijn kwaliteit, daarbuiten 0,8 keer, een keeper in het veld 0,3 keer */
  function telt(s,i){return s?Math.round(s.kw*C.pasBij(C.rolVan(s),p0[i].rol,p0[i].pos)):0}
  LL.forEach(function(l){per[l]={n:0,beste:null,zwak:null,plek:-1,telt:0,plekken:p0.filter(function(p){return p.pos===l}).length}});
  c.spelers.forEach(function(s){var x=per[s.pos];x.n++;if(!x.beste||s.kw>x.beste.kw)x.beste=s});
  p0.forEach(function(p,i){var s=sp(c.basis[i]),x=per[p.pos];if(s&&(!x.zwak||telt(s,i)<x.telt)){x.zwak=s;x.plek=i;x.telt=telt(s,i)}});
  function telElf(ids){return ids.reduce(function(a,id,i){return a+telt(sp(id),i)},0)/11}
  return{inBod:inBod,inVs:inVs,telt:telt,telElf:telElf,puurElf:function(ids){return ids.reduce(function(a,id){return a+((sp(id)||{}).kw||0)},0)/11},per:per,plekken:p0,elfKw:telElf(c.basis),selectieMax:max,
    vol:c.spelers.length>=max,volVoorVeiling:c.spelers.length+inBod>=max,volVoorVoorstel:c.spelers.length+inBod+inVs>=max,
    /* naast de zwakste basisspeler in zijn linie: boven 0 komt hij in de basis */
    winst:function(s){var x=per[s.pos];return{wie:x.zwak,plek:x.plek,winst:x.zwak?s.kw-x.telt:s.kw}},
    verkoop:function(s){return K.verkoopPrijs(s)},
    magWeg:function(s){if(s.huur)return'gehuurd';if(s.academie>nu())return'academie';if(c.spelers.length<=R.selectieMin)return'minimum';if(s.pos==='KEE'&&c.spelers.filter(function(x){return x.pos==='KEE'&&!x.huur}).length<=1)return'keeper';return''},
    huurprijs:function(kw,dagen){return Math.max(R.vsMin,Math.round(C.waarde(kw)*0.15*(dagen||28)/7/10)*10)},
    /* een schatting: goede antwoorden, munten per antwoord, wat er vandaag nog bij kan, en hoeveel dagen het minstens duurt */
    antwoorden:function(munten){var niv=+(K.ls('cb-niv')||K.ls('tb-niv')||2)||2,p=R.perGoed[niv]||R.perGoed[2]||10,v=Math.max(0,R.dagMax-(c.dag||0));return{n:Math.ceil(Math.max(0,munten)/p),per:p,vandaag:v,dagen:munten<=0?0:munten<=v?1:1+Math.ceil((munten-v)/R.dagMax)}}}}
/* de markt, de veilingen en het venster opnieuw ophalen (ms later). Er loopt er een tegelijk */
function ververs(ms){clearTimeout(wachtM);wachtM=setTimeout(function(){if(bezigM)return ververs(500);bezigM=true;
  K.api('/markt').then(function(j){bezigM=false;misM=!j.spelers;if(j.spelers){K.marktLijst=MARKT=j.spelers;K.veilLijst=j.veilingen||[];if(j.venster&&K.liga){K.liga.venster=j.venster;K.liga.open=!!j.venster.open}}hertoon()})},ms||0)}
/* de server telt andere voorstellen dan er in de lijst staan: er kwam er een bij of ging er een weg. Een keer per keer dat de liga binnenkomt */
var vsVan=null;function vsAnders(){var a=K.liga&&K.liga.vs,b=VS&&vsTel();return !!(a&&b&&K.liga!==vsVan&&((a.in||0)!==b.in||(a.tegen||0)!==b.tegen))}
function vsTel(){return{in:VS.in.filter(function(x){return x.status==='open'}).length,tegen:VS.uit.filter(function(x){return x.status==='tegen'}).length}}
function haalVs(){if(bezigV)return;bezigV=true;vsVan=K.liga;K.api('/voorstellen').then(function(j){bezigV=false;misV=!!j.fout||!j.clubs;if(!misV)zetVs(j);else K.vsData=VS||LEEGVS;hertoon()})}
function zetVs(j){K.vsData=VS=j;VSA={};telVs();if(ui.div&&ui.div!==j.div)haalDiv(ui.div)}
function telVs(){if(K.liga)K.liga.vs=vsTel();K.tabs()}
function haalDiv(n){K.api('/voorstellen?div='+n).then(function(j){VSA[n]=j.fout||!j.clubs?{mis:true,clubs:[],kruis:null}:j;hertoon()})}
function hertoon(){if(K.scherm==='transfers'&&$('tmIn'))teken()}
/* een opdracht aan de server. Eentje tegelijk, zodat dubbel tikken niet twee keer koopt. Lukt het niet, dan zegt hij waarom en is alles weer vers */
var bezig=false,wacht=false,traag=false,traagT=0;
function doe(pad,body,goed,o){if(bezig)return;bezig=true;var stil=pad==='/volg'||pad==='/transferplan'&&!body.weg;if(!stil){wacht=true;wachtUi();traagT=setTimeout(function(){traag=true;wachtUi()},300)}
  K.api(pad,body).then(function(j){var zat=ui.zeker;bezig=wacht=traag=false;clearTimeout(traagT);ui.zeker=null;
    if(!j.club){if(zat&&ui.vraagVan)ui.naar=ui.vraagVan;if(o&&o.mis)o.mis(j);teken();meld(zinVan(j.fout));if(pad!=='/transferplan'&&pad!=='/volg'){ververs(0);if(/voorstel/.test(pad))haalVs()}return}
    K.naOpdracht(j);if(j.lijst&&!j.lijst.fout)zetVs(j.lijst);pak();goed(j);if(!(o&&o.kaal))ververs(0)})}
/* zolang de opdracht loopt: de knoppen in het vak doen even niets, en na een tel zegt de grote knop dat hij bezig is */
function wachtUi(){[].forEach.call((ui.dlg?$('tmDlg'):$('tmIn')).querySelectorAll('.zeker button,.antf button,.welkom~.knoppen button'),function(b){b.setAttribute('aria-disabled','true');if(traag&&/ vol/.test(b.className))b.textContent='Even wachten'});if(traag)zeg('Even wachten')}
function zinVan(t){t=hoofdl(String(t||'dat lukte niet'));return /[.!?]$/.test(t)?t:t+'.'}

/* tijd: altijd in Nederlandse tijd */
function deel(t,o){return new Intl.DateTimeFormat('nl-NL',Object.assign({timeZone:'Europe/Amsterdam'},o)).format(new Date(t))}
function dagKort(t){return deel(t,{day:'numeric',month:'short'}).replace(/\./g,'')}
function dag(t){return deel(t,{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'')}
function dagLang(t){return deel(t,{weekday:'long',day:'numeric',month:'long'})}
function uur(t){return deel(t,{hour:'numeric',minute:'2-digit'}).replace(':','.').replace(/^0(\d)/,'$1')}
function nog(t){var x=Math.max(0,t-nu()),D=Math.floor(x/DAG),u=Math.floor(x%DAG/36e5),mi=Math.ceil(x%36e5/6e4);if(mi===60){mi=0;u++}
  return D?pl(D,'dag','dagen')+(u&&!(D>1&&smal())?' en '+u+' uur':''):u?u+' uur'+(mi?' en '+pl(mi,'minuut','minuten'):''):pl(mi,'minuut','minuten')}
/* gezichtjes: eigen spelers in het clubshirt, spelers van andere clubs in hun clubkleur, de rest met de ring van hun linie */
function gz(s,maat,kit){var t=null;if(kit===true||c.spelers.some(function(x){return x.id===s.id}))t=c.tenues||C.tenues(c);
  kit=t?(s.pos==='KEE'?t.keeper:t.thuis):kit;return '<span class="gz" style="--ring:'+(C.POSKLEUR[s.pos]||'#83A5F2')+'">'+(!window.AVATAR?'':kit?C.gezichtTenue(s.naam,maat,kit,maat<44):AVATAR.svg(s.naam,maat))+'</span>'}
function sp(id){return c.spelers.filter(function(s){return s.id===id})[0]}
function rol(s){return C.ROLLEN[C.rolVan(s)][0]}

/* ---------- wat kan er nu ---------- */
function open(){return d.liga.venster.open}
function kv(){return open()?C.koopVanaf(nu()):null}
function op(a,b){return '<span class="lp">'+a+'</span><span class="tl">'+b+'</span>'}
function voor(s){return esc(s.naam.split(' ')[0])}
function telt(i){return r.telt(sp(c.basis[i]),i)}
function mis(i){var e=sp(c.basis[i]),p=r.plekken[i];return !!e&&C.pasBij(C.rolVan(e),p.rol,p.pos)<1}
function dagT(t){return '<b>'+op(dagLang(t),dag(t))+', '+uur(t)+' uur</b>'}
function kortT(){var k=c.achter&&c.achter.korting;return k?'<b>Jij krijgt '+(k===.25?'een kwart':Math.round(k*100)+'%')+' korting</b>, omdat je '+loopt()+' achterloopt. ':''}
function vast(){var n=0,k;for(k in c.biedt)n+=c.biedt[k];if(c.vsGeld)for(k in c.vsGeld)n+=c.vsGeld[k];else d.vs.uit.forEach(function(x){n+=x.status==='akkoord'?x.tegen:x.bedrag});return n}
function hoofdl(t){return t.charAt(0).toUpperCase()+t.slice(1)}
function stand(){var x=stand0(),v=d.liga.venster;if(ui.tab==='selectie'){if(!open()){x.kop='Verkopen kan nu niet';x.sub=x.sub.replace(/^Hij /,'De markt ').replace(/anneer hij /,'anneer de markt ')}else if(teKlein()){x.klas='wacht';x.kop='Verkopen kan nu niet';x.sub='Je hebt minstens '+R.selectieMin+' spelers nodig. Koop eerst iemand.'}else if(!r.vol){x.kop='Je kunt nu verkopen';x.sub=v.dicht?'Tot '+dagT(v.dicht)+'.':'';if(kv()){x.klas='aan';x.klok=v.dicht;x.klokt='sluit over';x.sub+=' Kopen kan vanaf '+kv().uur+' uur.'}}}
  else if(ui.tab==='andere'){x.klok=0;if(d.vs.dicht){x.klas='uit';x.kop='Andere clubs zijn nu dicht';x.sub=hoofdl(esc(d.vs.dicht))+'. Na de Kerstbeker kan het weer.'}else{x.klas='aan';x.kop='Je kunt andere clubs vragen';x.sub='Ook als de markt dicht is. De andere club beslist.'}}return x}
function stand0(){var v=d.liga.venster,x={kop:'',sub:'',klok:0,klas:'aan'},vr=r.selectieMax-c.spelers.length,vrij='Nog <b>'+pl(vr,'plek','plekken')+'</b> vrij.';
  if(!open()){x.klas='uit';x.kop='De markt is dicht';
    if(!v.opent)x.sub=v.even?'Even kijken wanneer hij weer opengaat.':(v.handDicht?'Hij is tijdelijk gesloten. ':'')+'Wanneer hij weer opengaat, is nog niet bekend.';
    else if(v.handDicht)x.sub='Hij is tijdelijk gesloten en gaat open op <b>'+op(dagLang(v.opent),dag(v.opent))+' om '+uur(v.opent)+' uur</b>.';
    else if(v.opentExtra)x.sub='Hij gaat open op <b>'+op(dagLang(v.opent),dag(v.opent))+' om '+uur(v.opent)+' uur</b>'+(v.extraTot-v.opent>DAG?op(', tot en met '+dag(v.extraTot),''):'')+'.'+(v.inhaal>nu()&&v.inhaalIk?' Jij mag er al in op '+dag(v.inhaal)+', omdat je '+loopt()+' achterloopt.':'');
    else x.sub='Hij gaat open na de '+(v.weer==='midden'?'speelronde halverwege het seizoen':'laatste speelronde')+', op <b>'+op(dagLang(v.opent),dag(v.opent))+'</b>.';
    x.klok=v.opent;x.klokt='gaat open over';return x}
  if(kv()){x.klas='wacht';x.kop='Kopen kan vanaf '+kv().uur+' uur';x.sub='Kijk vast rond en volg spelers. Verkopen kan al.';x.klok=kv().t;x.klokt='begint over';return x}
  x.klok=v.dicht;x.klokt='sluit over';var tot=v.dicht?'Tot '+dagT(v.dicht)+'. ':'';
  if(r.vol){x.klas='wacht';x.kop='Je selectie is vol';x.sub='Verkoop eerst een speler, dan kun je weer kopen.';return x}
  if(ui.net){x.kop='Gekocht';x.sub=vrij;return x}
  if(!d.markt.spelers.length){x.kop='De markt is open';x.sub=tot+vrij;return x}
  var goed=Math.min.apply(null,d.markt.spelers.map(function(s){return s.prijs}));if(goed>c.munten){x.klas='wacht';x.kop='Verdien eerst munten';x.sub=(kortT()||tot)+'De goedkoopste speler kost '+m(goed)+'.';return x}
  x.kop='Je kunt nu kopen';x.sub=kortT()+(v.verleng?'Vandaag is alleen voor clubs die achterlopen.':kortT()?'':tot+vrij);
  if(v.dicht&&v.dicht-nu()<36e5){x.klas='haast';x.kop='Je kunt nog tot '+uur(v.dicht)+' uur kopen';x.sub=kortT()+vrij}
  return x}
function teKlein(){return c.spelers.length<=R.selectieMin}
/* vol, met waarom: ook wie je in een bod (en bij vs in een voorstel) hebt staan, houdt een plek bezet */
function volZin(vs){var l=[pl(c.spelers.length,'speler','spelers')];if(r.inBod)l.push(pl(r.inBod,'bod','biedingen'));if(vs&&r.inVs)l.push(pl(r.inVs,'voorstel','voorstellen'));
  return l.length<2?'Je selectie is vol.':'Er is geen plek meer vrij: '+l.slice(0,-1).join(', ')+' en '+l[l.length-1]+' op '+r.selectieMax+' plekken.'}
/* waarom kopen niet kan; leeg = het kan */
function koopNee(s){if(!open())return'dicht';if(kv())return'wacht';if(r.vol)return'vol';if(s.prijs>c.munten)return'munten';return''}

/* ---------- kandidaten voor een plek: markt, veiling, legende en pupil bij elkaar ---------- */
/* de hamer is gevallen, ook als de server dat nog niet meldde */
function vKlaar(v){return v.klaar||nu()>=v.eind}
function alles(){var l=[];if(open())d.markt.spelers.forEach(function(s){l.push(Object.assign({soort:'markt'},s))});
  if(open())d.markt.veilingen.forEach(function(v){if(!vKlaar(v))l.push(Object.assign({soort:'veiling',prijs:v.jij?0:v.minimum},v))});
  var g=d.liga.legende,p=d.liga.pupil;if(g&&!g.verkocht)l.push(Object.assign({soort:'legende'},g));if(p&&!p.klaar&&nu()<p.eind&&c.div>=1&&c.div<=p.divMax)l.push(Object.assign({soort:'pupil',prijs:p.start,jeugd:true},p));return l}
function betaalt(s){return s.prijs<=c.munten}
function winstOp(s,i){return s.kw-telt(i)}
function kandidaten(i){var p=r.plekken[i].pos;return alles().filter(function(s){return s.pos===p}).sort(function(a,b){var x=betaalt(b)&&b.kw>0,y=betaalt(a),wa=winstOp(a,i)>0,wb=winstOp(b,i)>0;return (wb&&x)-(wa&&y)||b.kw-a.kw||a.prijs-b.prijs})}
function beste(){var u=null;if(!open())return null;d.markt.spelers.forEach(function(s){var w=r.winst(s),x={s:s,plek:w.plek,winst:w.winst,kan:betaalt(s)};if(w.winst<=0)return;
    if(!u||x.kan>u.kan||(x.kan===u.kan&&(x.kan?(x.winst>u.winst||(x.winst===u.winst&&s.prijs<u.s.prijs)):(x.winst/s.prijs>u.winst/u.s.prijs))))u=x});return u}
function zwakste(){var b=-1;c.basis.forEach(function(id,i){if(i&&(b<0||telt(i)<telt(b)))b=i});return b}
function kies(i){ui.plek=i;ui.wacht=false;ui.kand=null;ui.zeker=null;ui.net=null}
function kandNu(){var l=kandidaten(ui.plek),b=beste(),w=ui.kand||(b&&b.plek===ui.plek?b.s.id:'');return l.filter(function(s){return s.id===w})[0]||l.filter(function(s){return s.soort==='markt'})[0]||l.filter(function(s){return s.soort==='veiling'})[0]||l[0]}
function vind(id){if(!id)return null;return alles().filter(function(s){return s.id===id})[0]||sp(id)&&Object.assign({soort:'eigen'},sp(id))||vsVind(id)}

/* zo ver ligt een elf achter op de divisie, op dezelfde manier als de server */
/* vanaf seizoen 2 telt de hele club: de beste elf en de training, wie er ook opgesteld staat */
function loopt(){return c.achter&&c.achter.heel?'club':'elftal'}
function heelMet(sp){var tr=c.tr||{};return Math.round((c.achter.heel-C.clubKracht(c.spelers.concat(sp),Object.keys(tr).reduce(function(a,k){return a+tr[k]},0)/5))*10)/10}
function achterMet(ids){return Math.round((c.achter.gem-r.puurElf(ids))*10)/10}

/* ---------- het veld ---------- */
function veld(){var rij={},vol=r.vol,dicht=!open(),b=beste(),plus=0,fout=0;
  r.plekken.forEach(function(p,i){var z=p.pos;(rij[z]=rij[z]||[]).push(i)});
  var al=dicht?[]:alles().filter(function(s){return betaalt(s)&&s.soort==='markt'});
  function vak(i){var p=r.plekken[i],s=sp(c.basis[i]),zw=r.per[p.pos].plek===i,w=zw?al.reduce(function(a,x){return x.pos===p.pos?Math.max(a,winstOp(x,i)):a},0):0,doel=plan&&plan.plek===i,mi=mis(i);if(w>0)plus++;if(mi)fout++;
    return '<li><button type="button" class="pk'+(mi?' mis':'')+'" data-a="plek" data-v="'+i+'" aria-pressed="'+(ui.plek===i)+'" aria-label="'+C.ROLLEN[p.rol][0]+': '+esc(s.naam)+(mi?', speelt niet in zijn eigen linie en telt voor '+telt(i):', kwaliteit '+s.kw)+(w>0?'. Hier kun je '+w+' winnen':'')+(doel?'. Jouw plan: '+plan.kw:'')+'">'+gz(s,46)+'<span class="kw num">'+telt(i)+'</span>'+(doel?'<span class="wn doel num">'+ic('doel',16)+plan.kw+'</span>':w>0?'<span class="wn num">+'+w+'</span>':'')+'<span class="nm"><span class="an">'+esc(achter(s.naam))+'</span><span class="vn">'+esc(s.naam.split(' ')[0])+'</span></span></button></li>'}
  var stap='',zin=function(h,t,n,k){return '<button type="button" class="stap" data-a="'+(k||'stap')+'"'+(k?' data-v="selectie"':'')+'><span><span class="t-hand">'+h+'</span><b>'+t+'</b></span>'+n+'</button>'},kijk='<span class="t-knop vol">Bekijk</span>',
    tekort=[];Object.keys(LIN).forEach(function(l){var x=r.per[l],n=LIN[l][1].toLowerCase();if(!x.n)tekort.push('Je hebt geen '+n);else if(x.n<x.plekken)tekort.push('Je hebt te weinig '+n);else if(x.n===x.plekken)tekort.push('Je hebt geen reserve bij de '+n)});
  if(ui.net);else if(vol)stap=zin('je selectie is vol','Kies wie er weg mag','<span class="t-knop vol">Kies</span>','tab');
  else if(dicht)stap=zin('je plan',plan?'Spaar voor je '+LIN[r.plekken[plan.plek].pos][0]+' van '+plan.kw:'Maak een transferplan',kijk);
  else if(b)stap=zin('je beste koop',(b.kan||kv()?'':'Spaar voor ')+esc(b.s.naam)+' <i class="num">+'+b.winst+'</i>',kijk);
  var vakken=['AAN','MID','VER','KEE'].map(function(l){return '<ul>'+rij[l].map(vak).join('')+'</ul>'}).join('');
  return '<section class="t-veld" aria-label="Jouw elftal">'+stap+'<div class="vkop"><div><span class="t-hand">jouw elftal</span><b class="num">'+k1(r.elfKw)+'</b><span>gemiddeld</span></div><span class="num">'+esc(c.formatie)+'</span></div><div class="gras"><svg class="lijnen" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H100V100H0zM0 38H100M27 100V83H73V100M39 100V93H61V100"/></svg>'+
    vakken+'</div><p class="vtip">'+(dicht?'Tik de plek aan die je wilt versterken.':'')+(dicht?'':!plus?'Tik een plek aan om te vergelijken.':op('Tik een plek aan. De + is je beste koop op de markt voor die linie.','De + is je beste koop op de markt per linie.'))+(tekort.length?' <b>'+tekort.join('. ')+'.</b>':'')+(fout?' <b>'+(fout===1?'Eén speler staat':fout+' spelers staan')+' niet in de eigen linie en telt'+(fout===1?'':'len')+' minder mee.</b>':'')+'</p></section>'}

/* ---------- twee spelers naast elkaar ---------- */
function duel(s,i,o){o=o||{};var e=sp(c.basis[i]),w=winstOp(s,i);
  var bron=s.soort==='doel'?'':s.soort==='eigen'?'':s.soort==='legende'?'legende van vandaag':s.soort==='pupil'?'pupil van de week':s.soort==='veiling'?(C.isDocent(s.naam)?'docent, in de veiling':'in de veiling'):s.soort==='vs'?s.clubNaam:s.club?'van '+s.club:'vrije speler';
  return '<div class="duel"><div class="ik"><span class="t-hand">nu op deze plek</span><div class="wie">'+gz(e,o.klein?52:64)+'<strong class="num">'+telt(i)+'</strong></div><b>'+esc(e.naam)+'</b><small>'+rol(e)+(mis(i)?', kwaliteit '+e.kw:'')+'</small></div>'+
    '<span class="plus num'+(w>0?'':w===0?' nul':' min')+'"><b>'+(w>0?'+':'')+w+'</b></span>'+
    '<div class="hij"><span class="t-hand">'+(o.hand||'&nbsp;')+'</span><div class="wie">'+(s.soort==='doel'?'<span class="t-leeg">'+ic('doel',32,'')+'</span>':gz(s,o.klein?52:64,s.kit))+'<strong class="num">'+s.kw+'</strong></div><b>'+esc(s.naam)+'</b><small>'+(s.soort==='doel'?'een '+LIN[s.pos][0]+' met deze kwaliteit':rol(s)+(bron?', '+esc(bron):''))+'</small></div></div>'}
/* wat het je oplevert en kost */
function gevolg(s,i,prijs,o){o=o||{};var ei=telt(i),na=r.elfKw+Math.max(0,s.kw-ei)/11,over=c.munten-prijs,mis=over<0,pct=mis?c.munten/prijs*100:over/Math.max(1,c.munten)*100,
    pr=(s.was&&!o.bod?'<s>'+m(s.was)+'</s> ':'')+m(prijs),vak=function(a,b,k){return '<div'+(k?' class="'+k+'"':'')+'><dt>'+a+'</dt><dd class="num">'+b+'</dd></div>'};
  return '<div class="gevolg"><p class="ge"><span>Je elftal gemiddeld</span><b class="num">'+(s.kw>ei?k1(r.elfKw)+ic('verder',16)+'<strong>'+k1(na)+'</strong>':'blijft '+k1(r.elfKw))+'</b></p>'+(o.elf?'':'<div class="geld"><dl>'+(mis?vak(o.bod||'Kost',pr)+vak('Jij hebt',m(c.munten))+vak('Je mist',m(-over),'mis'):vak('Jij hebt',m(c.munten))+vak(o.bod||'Prijs',pr)+vak('Je houdt over',m(over),'uitk'))+'</dl><i class="mbalk'+(mis?' tek':'')+'" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,pct))+'%"></i></i></div>')+'</div>'}
function rolZin(s,i){var e=sp(c.basis[i]);if(mis(i))return '<p class="rolz">'+voor(e)+' is geen '+LIN[r.plekken[i].pos][0]+'. Daarom telt zijn kwaliteit van '+e.kw+' hier maar voor '+telt(i)+'.</p>';return s.pos==='KEE'||s.rol===e.rol||!s.rol?'':'<p class="rolz">'+voor(s)+' is '+rol(s)+'. Hij kan ook op deze plek, zonder verlies.</p>'}
/* het roze vak: altijd dezelfde vraag voordat er munten of spelers weggaan */
function zeker(tekst,ja,act,v,k){return '<div class="zeker"><p data-vraag tabindex="-1">'+tekst+'</p><div class="knoppen"><button type="button" class="t-knop vol" data-a="'+act+'"'+(v?' data-v="'+v+'"':'')+'>'+ja+'</button><button type="button" class="t-knop'+(k||'')+'" type="button" data-a="toch">Toch niet</button></div></div>'}
function over(n){return c.munten-n}
function spaarZin(n){var a=r.antwoorden(n);return 'Dat zijn ongeveer <b>'+m(a.n)+' goede '+(a.n===1?'antwoord':'antwoorden')+'</b>'+(a.dagen>1&&n>300?', verdeeld over minstens '+a.dagen+' dagen':'')+'.'}
/* de inhaalkorting geldt niet op een speler die een club zelf verkocht (v795) */
function zonderKort(s){return s.soort!=='vs'&&!!s.terug&&!!(c.achter&&c.achter.korting)}
function kortZin(s){return zonderKort(s)?'<p class="rolz">Op '+voor(s)+' krijg je geen korting, omdat een club hem zelf verkocht.</p>':''}
function volgt(id){return (c.volg||[]).some(function(v){return v.id===id})}
function volgKnop(s,vol){var a=volgt(s.id);return '<button type="button" class="t-knop'+(vol?' vol':'')+' volgk" data-a="volg" data-v="'+s.id+'" aria-pressed="'+a+'">'+ic(a?'ster':'sterleeg',20)+(a?'Je volgt hem':'Volgen')+'</button>'}

/* ---------- koopknoppen, per soort ---------- */
function koopDeel(s,i,plek){var nee=koopNee(s),h='';
  if(s.soort==='veiling')return veilDeel(s,plek);if(s.soort==='pupil')return pupilDeel(s,plek);
  if(s.soort==='legende'&&(nee==='dicht'||nee==='wacht'))nee=r.vol?'vol':s.prijs>c.munten?'munten':'';
  if(ui.zeker==='koop'+s.id&&!nee)return zeker('<b>'+esc(s.naam)+' kopen voor '+m(s.prijs)+' munten?</b> Je houdt er '+m(over(s.prijs))+' over. Dat kun je niet terugdraaien.'+(c.achter&&c.achter.heel&&c.achter.korting&&heelMet([s])<R.achterstand?' <b>Let op:</b> je club loopt dan niet meer achter. Je korting stopt.':''),'Ja, koop '+esc(s.naam.split(' ')[0]),'koopja',s.id);
  if(!nee)h='<button type="button" class="t-knop vol" data-a="koop" data-v="'+s.id+'">'+(s.club||s.soort==='legende'?'Koop':'Geef contract')+' voor '+(s.was?'<s>'+m(s.was)+'</s> ':'')+m(s.prijs)+'</button>';
  else if(nee==='munten')return '<p class="spaar">'+spaarZin(s.prijs-c.munten)+'</p><div class="knoppen"><button type="button" class="t-knop vol" data-a="weg" data-v="vragen">Verdien munten</button>'+(s.soort==='markt'?volgKnop(s):'')+(open()?'<button type="button" class="link" data-a="tab" data-v="selectie">Of verkoop een speler</button>':'')+'</div>';
  else if(nee==='vol')h='<button type="button" class="t-knop vol" data-a="tab" data-v="selectie">Verkoop eerst een speler</button>';
  else if(nee==='wacht')return '<p class="spaar">Kopen kan vanaf '+kv().uur+' uur.</p><div class="knoppen">'+volgKnop(s,!volgt(s.id))+'</div>';
  return '<div class="knoppen">'+h+(s.soort==='markt'?volgKnop(s):'')+(plek&&smal()?'<button type="button" class="link" data-a="speler" data-v="'+s.id+'">Meer over '+esc(s.naam.split(' ')[0])+'</button>':'')+'</div>'}
function vStand(v){return v.klaar?'':v.jij?['hoog','Jij biedt het hoogst']:v.jijBood?['over','Je bent overboden: '+m(v.bod)+' van '+v.doorNaam]:v.bod?['','Hoogste bod: '+m(v.bod)+' van '+v.doorNaam]:['','Nog geen bod']}
function veilDeel(v,plek){var st=vStand(v),kop='<p class="vst '+st[0]+'" data-fk="stand" tabindex="-1">'+ic('veiling',20)+'<span><b>'+esc(st[1])+'</b> '+(v.verlengd?'Verlengd: de veiling stopt nu om ':'De veiling stopt om ')+uur(v.eind)+' uur.'+(v.bieders?' '+pl(v.bieders,'club biedt','clubs bieden')+'.':'')+'</span></p>',mag=c.munten>=v.minimum;
  if(kv())return kop+'<p class="spaar">Bieden kan vanaf '+kv().uur+' uur, vanaf '+m(v.minimum)+' munten. Hij is '+m(v.waarde)+' waard.</p>';
  if(v.jij)return kop+'<p class="spaar">Wacht rustig af. Biedt iemand meer, dan krijg je je '+m(v.bod)+' munten terug.</p>'+(plek?'':lijstBod(v));
  if(r.volVoorVeiling)return kop+'<p class="spaar">'+volZin()+'</p><div class="knoppen"><button type="button" class="t-knop vol" data-a="tab" data-v="selectie">Verkoop eerst een speler</button></div>'+(plek?'':lijstBod(v));
  if(!mag)return kop+'<p class="spaar">'+spaarZin(v.minimum-c.munten)+' Het hoogste bod wint, dus reken op meer. Hij is '+m(v.waarde)+' waard.</p>'+(plek?'':lijstBod(v));
  if(plek)return kop+'<div class="knoppen"><button type="button" class="t-knop vol" data-a="naarbod" data-v="'+v.id+'">Bied vanaf '+m(v.minimum)+'</button></div>';
  var b=+(ui.bod[v.id]||v.minimum);
  if(ui.zeker==='bied'+v.id)return kop+zeker('<b>'+m(b)+' munten bieden op '+esc(v.naam)+'?</b> '+duurder(b,v.waarde)+'Je houdt er '+m(over(b))+' over. Je bod staat vast tot iemand meer biedt. Dan krijg je alles terug.','Ja, bied '+m(b),'biedja',v.id);
  return kop+bodVeld(v.id,b,v.minimum,[0,50,100,250],'bied','Bied '+m(b),v.waarde)+lijstBod(v)}
function duurder(b,w){return 'Hij is '+m(w)+' waard. '+(b>w?'Jij biedt '+m(b-w)+' meer. ':'')}
function waardZin(b,w){return 'Hij is <b class="num">'+m(w)+'</b> munten waard.'+(b>w?' <strong>Dit bod is '+m(b-w)+' hoger.</strong>':'')}
function bodVeld(id,b,min,stap,act,knop,w){return '<form class="bodf" data-f="'+act+'" data-v="'+id+'"><div class="snel" role="group" aria-label="Snel kiezen">'+stap.map(function(x){var n=min+x;return '<button type="button" data-a="snel" data-v="'+id+'" data-n="'+n+'" aria-pressed="'+(b===n)+'"'+(n>c.munten?' disabled':'')+'>'+m(n)+'</button>'}).join('')+'</div><div class="inv"><label for="tmBod'+id+'">Jouw bod</label><input id="tmBod'+id+'" data-bod="'+id+'" type="number" inputmode="numeric" min="'+min+'" max="'+c.munten+'" step="1" value="'+b+'"><button class="t-knop vol">'+knop+'</button></div><p class="na" data-na role="status"></p><p class="wrdz" data-w="'+w+'">'+waardZin(b,w)+'</p></form>'}
function lijstBod(v){return v.biedingen.length?'<h4>Laatste biedingen</h4><ol class="bied">'+v.biedingen.map(function(b){return '<li><span>'+esc(b.n)+'</span><b class="num">'+m(b.b)+'</b><small class="num">'+uur(b.t)+'</small></li>'}).join('')+'</ol>':''}
function pupilDeel(p,plek){var kop='<p class="vst" data-fk="stand" tabindex="-1">'+ic('geheim',20)+'<span><b>'+(p.n?pl(p.n,'club heeft','clubs hebben')+' geboden':'Nog geen bod')+'.</b> Een geheim bod, tot '+dag(p.eind)+' om '+uur(p.eind)+' uur.</span></p>';
  if(p.mijn)return kop+'<p class="spaar">Jouw geheime bod is <b>'+m(p.mijn)+' munten</b>. Win je niet, dan krijg je ze terug.</p>';
  if(r.volVoorVoorstel)return kop+'<p class="spaar">'+volZin(1)+'</p><div class="knoppen"><button type="button" class="t-knop vol" data-a="tab" data-v="selectie">Verkoop eerst een speler</button></div>';if(c.munten<p.start)return kop+'<p class="spaar">'+spaarZin(p.start-c.munten)+'</p>';
  if(plek)return kop+'<div class="knoppen"><button type="button" class="t-knop vol" data-a="naarbod" data-v="'+p.id+'">Doe een geheim bod</button></div>';
  var b=+(ui.bod[p.id]||p.start);
  if(ui.zeker==='pupil')return kop+zeker('<b>'+m(b)+' munten bieden op '+esc(p.naam)+'?</b> '+(b>C.waarde(p.kw)?'Hij is nu '+m(C.waarde(p.kw))+' waard, maar kan nog groeien. ':'')+'Je houdt er '+m(over(b))+' over. Je biedt maar één keer en kunt het niet meer veranderen.','Ja, bied '+m(b),'pupilja',p.id);
  return kop+bodVeld(p.id,b,p.start,[0,50,100,250],'pupil','Bied '+m(b),C.waarde(p.kw))}
function welkom(s){var w=r.winst(s),basis=c.basis.indexOf(s.id)>=0,vrij=r.selectieMax-c.spelers.length;return '<div class="welkom">'+gz(s,smal()||ui.dlg||ui.deel!=='elftal'?96:136)+'<div><span class="t-hand">welkom bij je club</span><h3 tabindex="-1" data-fk="welkom">'+esc(s.naam)+' is van jou</h3><p>Je hebt nog <b>'+m(c.munten)+' munten</b> en <b>'+pl(vrij,'plek','plekken')+'</b> vrij.'+(basis?' Je elftal is nu gemiddeld <b>'+k1(r.elfKw)+'</b>.':w.winst>0?' Hij zit nu op de bank.':' Hij begint op de bank.')+'</p></div></div>'+(!basis&&w.winst>0?stopZin(s,w.plek):'')+'<div class="knoppen">'+
  (!basis&&w.winst>0?'<button type="button" class="t-knop vol" data-a="basis" data-v="'+s.id+'" data-n="'+w.plek+'">Zet hem op de plek van '+esc(w.wie.naam.split(' ')[0])+' (+'+w.winst+')</button>':'')+'<button class="t-knop'+(!basis&&w.winst>0?'':' vol')+'" data-a="klaar">'+(basis||w.winst<=0?'Verder kijken':'Laat hem op de bank')+'</button></div>'}

/* waarschuwing: met hem in de basis loop je niet meer achter */
function stopZin(s,i){if(!c.achter||!c.achter.korting||c.achter.heel)return'';var b=c.basis.slice();b[i]=s.id;return achterMet(b)>=R.achterstand?'':'<p class="spaar stopz"><b>Let op:</b> zet je hem in de basis, dan loopt je elftal niet meer achter. Je korting stopt.'+(d.liga.venster.verleng?' Je kunt dan pas morgen weer kopen.':'')+'</p>'}

/* nog bezig met ophalen, of het lukte niet */
function laadt(vs){return (vs?misV:misM)?'<p class="leegt">Dat laden lukte niet.</p><button type="button" class="t-knop" data-a="opnieuw">Probeer het opnieuw</button>':K.skelet('rijen')}

/* ---------- het beslisvak naast het veld ---------- */
function prijsT(s){return s.soort==='veiling'?(s.jij?'<b>'+m(s.bod)+'</b><small>jouw bod</small>':'<b>'+m(s.minimum)+'</b><small>vanaf</small>'):s.soort==='pupil'?'<b>'+m(s.start)+'</b><small>vanaf</small>':'<b>'+(s.was?'<s>'+m(s.was)+'</s> ':'')+m(s.prijs)+'</b><small'+(betaalt(s)?' class="mt">munten':'>mist '+m(s.prijs-c.munten))+'</small>'}
function winstT(w){return '<span class="w num '+(w>0?'op':'')+'">'+(w>0?'+':'')+w+'</span>'}
function bronT(s){return s.soort==='legende'?'legende van vandaag':s.soort==='pupil'?'pupil van de week':s.soort==='veiling'?(s.jij?'jij biedt het hoogst':s.jijBood?'je bent overboden':C.isDocent(s.naam)?'docent, in de veiling':'in de veiling'):s.club||'vrije speler'}
function beslis(){if(ui.net&&sp(ui.net))return '<section class="vak net">'+welkom(sp(ui.net))+'</section>';
  if(!open())return planvak();
  if(d.markt.laadt)return '<section class="vak laadt">'+laadt()+'</section>';
  var i=ui.plek,p=r.plekken[i],l=kandidaten(i),s=kandNu(),b=beste(),e=sp(c.basis[i]),bs=b&&s&&b.s.id===s.id&&b.plek===i,zw=r.per[p.pos];if(!s)return '<section class="vak"><p class="leegt">Er is nu geen '+LIN[p.pos][0]+' te koop.</p></section>';
  var tip=s.kw>zw.telt&&zw.plek!==i?'<button type="button" class="t-knop tipk" data-a="ruil" data-v="'+zw.plek+'" data-n="'+s.id+'">Op de plek van '+esc(zw.zwak.naam.split(' ')[0])+' levert hij +'+(s.kw-zw.telt)+' op</button>':'';
  var rest=l.filter(function(x){return x.id!==s.id}),N=3;
  var pz=plan&&r.plekken[plan.plek].pos===p.pos?(function(){var n=l.filter(function(x){return x.soort==='markt'&&x.kw>=plan.kw}).length;return '<p class="tip">'+ic('doel',16)+'Jouw plan was een '+LIN[p.pos][0]+' van '+plan.kw+'. '+(n?'Die '+(n===1?'is er: 1 speler':'zijn er: '+n+' spelers')+'.':'Die is er nu niet.')+' <button type="button" class="link" data-a="planweg">Plan klaar</button></p>'})():'';
  return '<section class="vak" id="tmVak"><h3 class="sr">Kandidaten voor '+C.ROLLEN[p.rol][0]+'</h3>'+duel(s,i,{hand:bs?(b.kan&&!r.vol?'je beste koop':'de beste voor jou'):s.soort==='veiling'?'in de veiling':'te koop'})+gevolg(s,i,s.prijs,{bod:s.soort==='veiling'?'Laagste bod':s.soort==='pupil'?'Laagste bod':'',elf:s.jij||s.mijn||geenPlek(s)})+rolZin(s,i)+kortZin(s)+'<div class="act">'+koopDeel(s,i,true)+tip+pz+'</div>'+
   '<div class="lk"><h4>Ook voor deze plek</h4>'+(b&&!bs?'<button type="button" class="link" data-a="stap">Naar je beste koop</button>':'')+'</div><ul class="kand">'+rest.slice(0,N).map(function(x){return '<li><button type="button" data-a="kand" data-v="'+x.id+'">'+gz(x,34)+'<span class="nm"><b>'+esc(x.naam)+'</b><small'+(x.jijBood&&!x.jij?' class="let"':'')+'>'+esc(bronT(x))+'</small></span><span class="k num">'+x.kw+'</span>'+winstT(winstOp(x,i))+'<span class="p num">'+prijsT(x)+'</span></button></li>'}).join('')+'</ul>'+
   '<button type="button" class="link alle" data-a="lijst" data-v="'+p.pos+'">Bekijk alle '+LIN[p.pos][1].toLowerCase()+'</button></section>'}

/* is er geen plek, dan heeft 'je houdt over' geen zin */
function geenPlek(s){return s.soort==='veiling'?r.volVoorVeiling:s.soort==='pupil'?r.volVoorVoorstel:r.vol}
/* ---------- transferplan: hetzelfde veld, met een spaardoel ---------- */
function prijsVoor(kw){var p=C.waarde(kw),k=c.achter&&c.achter.korting;return k?Math.max(10,Math.round(p*(1-k)/10)*10):p}
function bankWeg(){var l=c.spelers.filter(function(s){return c.basis.indexOf(s.id)<0&&!r.magWeg(s)&&!s.jeugd&&!s.legende}).sort(function(a,b){return kanWeg(b)-kanWeg(a)||a.kw-b.kw});return l[0]}
function planStand(){var i=ui.plek,p=r.plekken[i],e=sp(c.basis[i]),g=c.achter?Math.round(c.achter.gem):0,mv=(R.marktVast||{})[c.div],x={i:i,p:p,e:e,lo:mv?mv[0]:g?Math.max(45,g-R.marktOnder):Math.max(45,e.kw-3),hi:mv?mv[1]:g?Math.min(86,g+R.marktBoven):0},wel=0,k;
  x.bew=!!plan&&plan.plek===i;x.min=x.lo;x.max=Math.max(x.min+4,Math.min(86,(x.hi||e.kw+6)+4));
  /* een plan van voor de divisie sterker of zwakker werd, blijft op de schaal staan */
  if(x.bew){x.min=Math.min(x.min,plan.kw);x.max=Math.max(x.max,plan.kw)}for(k=x.min;k<=x.max;k++)if(prijsVoor(k)<=c.munten)wel=k;x.wel=wel;
  k=ui.doel[i]||(x.bew?plan.kw:Math.max(e.kw+1,Math.min(x.hi||x.max,(wel||x.min)+2)));x.kw=Math.max(x.min,Math.min(x.max,k));ui.doel[i]=x.kw;return x}
function planvak(){var x=planStand(),p=x.p,kw=x.kw,prijs=prijsVoor(kw),w=bankWeg(),bij=ui.reken&&w?r.verkoop(w):0,heb=c.munten+bij,mist=Math.max(0,prijs-heb),pct=Math.min(100,heb/prijs*100),pos=(kw-x.min)/(x.max-x.min),
    vraag=d.vs.dicht?null:d.vs.in.filter(function(y){return y.status==='open'&&y.soort==='koop'&&sp(y.speler.id)}).sort(function(a,b){return b.bedrag-a.bedrag})[0],a=r.antwoorden(mist);
  return '<section class="vak planv" id="tmVak"><h3 class="sr">Transferplan</h3>'+duel({soort:'doel',pos:p.pos,kw:kw,naam:'Jouw spaardoel'},x.i,{hand:'jouw transferplan'})+
   '<div class="t-schuif"><label for="tmDoel">Hoe sterk moet hij zijn?</label><div class="sch"><button type="button" class="rond" data-a="doel" data-v="-1" aria-label="Een punt lager"'+(kw<=x.min?' disabled':'')+'>&minus;</button><span class="baan"><output for="tmDoel" class="num" style="left:calc(11px + (100% - 22px)*'+pos.toFixed(3)+')">'+kw+'</output><input id="tmDoel" type="range" style="--p:'+(pos*100).toFixed(1)+'%" min="'+x.min+'" max="'+x.max+'" value="'+kw+'" aria-valuetext="kwaliteit '+kw+', '+m(prijs)+' munten"></span><button type="button" class="rond" data-a="doel" data-v="1" aria-label="Een punt hoger"'+(kw>=x.max?' disabled':'')+'>+</button></div>'+(x.hi?'<p class="fijn">Op de markt van jouw divisie zijn spelers meestal '+x.lo+' tot '+x.hi+'.</p>':'')+(kw<=telt(x.i)?'<p class="fijn"><b>'+voor(x.e)+' is hier al even goed of beter.</b> Kies een andere plek, daar win je meer.</p>':'')+'</div>'+
   '<div class="plan2"><div class="spaarvak"><div class="groot">'+(mist?'<span>Je mist</span><strong class="num">'+m(mist)+'</strong><span>munten</span>':'<span>Je hebt genoeg:</span><strong class="num">'+m(heb)+'</strong>')+'</div><i class="mbalk dik" role="img" aria-label="'+m(heb)+' van '+m(prijs)+' munten"><i style="width:'+pct+'%"></i></i><p class="num t-bk"><span>je hebt '+m(heb)+(bij?', met de verkoop erbij':'')+'</span><span>hij kost ongeveer '+m(prijs)+'</span></p>'+
   '<p class="zin">'+(mist?spaarZin(mist)+' Wedstrijden leveren ook munten op.':'Je houdt dan ongeveer '+m(heb-prijs)+' munten over.')+(c.achter&&c.achter.korting?' Je korting van nu is meegeteld.':'')+'</p></div>'+
   '<div class="sneller">'+(mist||bij?'<h4>Sneller bij je doel</h4><ul>'+'<li><button type="button" class="rj" data-a="weg" data-v="vragen">'+ic('vragen',24)+'<span class="nm"><b>Vragen maken</b><small>'+a.per+' munten per goed antwoord, vandaag nog hoogstens '+m(a.vandaag)+'</small></span>'+ic('verder',16)+'</button></li>'+
      (vraag?'<li><button type="button" class="rj" data-a="tab" data-v="andere">'+ic('wissel',24)+'<span class="nm"><b>'+esc(vraag.vanNaam)+' biedt '+m(vraag.bedrag)+'</b><small>op '+esc(vraag.speler.naam)+(c.basis.indexOf(vraag.speler.id)<0?', van je bank':', uit je basis')+'</small></span>'+ic('verder',16)+'</button></li>':'')+
      (w?'<li><label class="rj"><input type="checkbox" id="tmReken"'+(ui.reken?' checked':'')+'><span class="nm"><b>'+esc(w.naam)+' verkopen: +'+m(r.verkoop(w))+'</b><small>zit op de bank, kan als de markt open is</small></span></label></li>':'')+'</ul>':'')+'</div></div>'+
   '<div class="knoppen">'+(mist?'<button type="button" class="t-knop vol" data-a="weg" data-v="vragen">Verdien munten</button>':'')+(x.bew?'<span class="bew">'+ic('vink',20)+''+(kw===plan.kw?'Bewaard bij je club':'Even bewaren')+'</span><button type="button" class="link" data-a="planweg">Plan weghalen</button>':'<button type="button" class="t-knop'+(mist?'':' vol')+'" data-a="plan">Maak dit mijn plan</button>'+(plan?'<span class="fijn">Je plan is nu een '+LIN[r.plekken[plan.plek].pos][0]+' van '+plan.kw+'.</span>':''))+'</div>'+
   '<p class="fijn">'+(!x.wel?'':x.wel===x.max?'Met '+m(c.munten)+' munten kun je elke speler op deze schaal betalen. ':'Met '+m(c.munten)+' munten haal je nu een speler van '+x.wel+'. ')+'Wie er straks te koop is, weet nog niemand.'+(d.vs.dicht||d.vs.leeg?'':' <button type="button" class="link" data-a="tab" data-v="andere">Vraag nu al een andere club</button>')+'</p></section>'}
/* tijdens het schuiven blijft de schuif zelf staan, de rest eromheen wordt ververst */
function schuift(){var t=document.createElement('div'),o=$('tmVak'),h,i;if(!o)return;t.innerHTML=planvak();h=t.firstChild;for(i=o.children.length-1;i>=0;i--){var a=o.children[i],b=h.children[i];if(!b)continue;if(!a.classList.contains('t-schuif'))o.replaceChild(b,a);else{var u=a.querySelector('output'),v=b.querySelector('output');u.textContent=v.textContent;u.style.left=v.style.left;a.querySelector('input').style.setProperty('--p',b.querySelector('input').style.getPropertyValue('--p'));a.querySelector('input').setAttribute('aria-valuetext',b.querySelector('input').getAttribute('aria-valuetext'));a.querySelectorAll('.rond').forEach(function(k,j){k.disabled=b.querySelectorAll('.rond')[j].disabled})}}
  t.innerHTML=veld();$('tmIn').querySelector('.t-veld').replaceWith(t.firstChild)}
/* ---------- Kopen: onder het veld ---------- */
function nmr(n){return (n+100)%100}
/* weg: hij is al van iemand, dan zegt een + niets meer */
function kaal(s,weg){return '<span class="rl">'+LIN[s.pos][0]+'</span><span class="k num">'+s.kw+'</span>'+(weg?'<span class="w"></span>':winstT(r.winst(s).winst))}
function aan(id){return !smal()&&ui.sel[kd()]===id&&!ui.net}
function rijKnop(s,maat,klein,p){return '<button type="button" class="t-rij" data-a="speler" data-v="'+s.id+'"'+(smal()?'':' aria-pressed="'+aan(s.id)+'"')+'>'+gz(s,maat,s.kit)+'<span class="nm"><b>'+esc(s.naam)+'</b>'+klein+'</span>'+kaal(s)+'<span class="p num">'+p+'</span></button>'}
function posT(s,t){return '<span class="ps">'+LIN[s.pos][0]+(t?', ':'')+'</span>'+(t||'')}
function kolom(l,ster){return '<div class="kolom'+(ster?' mst':'')+'" aria-hidden="true"><span></span><span>Speler</span><span class="rl">Positie</span><span>Kwaliteit</span><span>Versterking</span><span>'+(l||'Munten')+'</span></div>'}
function rijV(v){var st=vStand(v);return '<li'+(aan(v.id)?' class="aan"':'')+'>'+rijKnop(v,40,'<small class="'+st[0]+'">'+(C.isDocent(v.naam)?'<em class="mk">docent</em> ':'')+(st[0]?'':'<span class="ps">'+LIN[v.pos][0]+'. </span>')+(v.jij?'Jij biedt het hoogst':v.jijBood?'Je bent overboden':v.bod?m(v.bod)+' van '+esc(v.doorNaam):'Nog geen bod')+'</small>',v.jij?'<b>'+m(v.bod)+'</b><small>jouw bod</small>':'<b>'+m(v.minimum)+'</b><small>vanaf</small>')+'</li>'}
function rijB(s){if(s.klaar||s.soort==='pupil'&&nu()>=s.eind)return pupilUit(s);var t=s.soort==='pupil'?(s.mijn?'jouw geheime bod ligt klaar':'groeit tot '+s.pot):s.verkocht?(s.verkocht===String(c.naam).slice(0,24)?'van jou':'verkocht')+', morgen een nieuwe':'',kop=s.soort==='pupil'?'pupil van de week':'legende van vandaag',in_='<small><span class="ps">'+LIN[s.pos][0]+'. </span>'+hoofdl(kop)+'</small>'+(t?'<small>'+hoofdl(t)+'</small>':'<small class="lp">Ook als de markt dicht is</small>');
  return s.verkocht?'<li><div class="t-rij">'+gz(s,40)+'<span class="nm"><b>'+esc(s.naam)+'</b>'+in_+'</span>'+kaal(s,1)+'<span class="p num"><small>'+(s.verkocht===String(c.naam).slice(0,24)?'van jou':'verkocht')+'</small></span></div></li>':'<li'+(aan(s.id)?' class="aan"':'')+'>'+rijKnop(s,40,in_,s.soort==='pupil'?(s.mijn?'<b>'+m(s.mijn)+'</b><small>jouw bod</small>':'<b>'+m(s.start)+'</b><small>vanaf</small>'):prijsT(s))+'</li>'}
/* de pupil na vrijdag 12.00 uur: wie won, en wat er met jouw munten gebeurde */
function pupilUit(s){var w=s.winnaar;return '<li><div class="t-rij uitsl">'+gz(s,40)+'<span class="nm"><b>'+esc(s.naam)+'</b><small><span class="ps">'+LIN[s.pos][0]+'. </span>Pupil van de week, afgelopen</small></span>'+kaal(s,1)+'<span class="p num">'+(w?'<b>'+m(w.bedrag)+'</b><small>munten</small>':'<small>'+(s.klaar?'geen bod':'even wachten')+'</small>')+'</span><p class="pu">'+(!s.klaar?'De uitslag komt zo.':!w?'Niemand bood op hem.':w.jij?'<b>Jij hebt hem!</b> Hij zit in je selectie.':'<b>'+esc(w.club)+' heeft hem.</b>'+(s.mijn?' Jij bood '+m(s.mijn)+'. Die munten heb je terug.':''))+'</p></div></li>'}
function ster(s,a){return '<button type="button" class="ster" data-a="volg" data-v="'+s.id+'" aria-pressed="'+a+'" aria-label="'+esc(s.naam)+' volgen">'+ic(a?'ster':'sterleeg',20,a?'':'ic-effen')+'</button>'}
function rijM(s,vg){var a=volgt(s.id),nieuw=s.dag===C.dagVan(nu()),club=esc(s.club||'vrije speler'),was=vg&&vg.prijs>s.prijs&&!s.was;
  return '<li'+(aan(s.id)?' class="aan"':'')+'>'+rijKnop(s,40,'<small>'+(nieuw?'<em class="mk">nieuw</em> ':'')+(s.jeugd?'<em class="mk tal">talent</em> ':'')+(zonderKort(s)?'<em class="mk gk">geen korting</em> ':'')+posT(s,'')+'<span class="clb'+(ui.zoek?' toon':'')+'">'+(s.jeugd?'groeit tot '+s.pot:club)+'</span>'+(was?', kostte '+m(vg.prijs):'')+'</small>',prijsT(s))+ster(s,a)+'</li>'}
function marktL(){var z=ui.zoek.trim().toLowerCase(),vd=C.dagVan(nu()),l=d.markt.spelers.filter(function(s){return (ui.filter==='alles'||(ui.filter==='talent'?s.jeugd:s.pos===ui.filter))&&(!ui.betaal||betaalt(s))&&(!z||(s.naam+' '+(s.club||'vrije speler')).toLowerCase().indexOf(z)>=0)});
  var w=function(s){return r.winst(s).winst};return l.sort({beter:function(a,b){return w(b)-w(a)||a.prijs-b.prijs},nieuw:function(a,b){return (b.dag===vd)-(a.dag===vd)||w(b)-w(a)},kw:function(a,b){return b.kw-a.kw||a.prijs-b.prijs},prijs:function(a,b){return a.prijs-b.prijs||b.kw-a.kw},waarde:function(a,b){return b.kw/b.prijs-a.kw/a.prijs}}[ui.sort])}
function markt(){if(d.markt.laadt)return laadt();var l=marktL(),N=8,k=ui.alle||l.length<=N+2;return l.length?'<p class="sr" role="status">'+pl(l.length,'speler','spelers')+'</p><div class="lijst">'+kolom('',1)+'<ul>'+(k?l:l.slice(0,N)).map(function(s){return rijM(s)}).join('')+'</ul></div>'+(k?'':'<button type="button" class="t-knop meer" data-a="alle">Toon alle '+l.length+' spelers</button>'):'<p class="leegt">Niemand gevonden. Kies een ander filter of zoek op een andere naam.</p>'}
/* welke speler staat er in de kaart naast de lijst (laptop) */
function kd(){return ui.tab==='andere'?'andere':ui.deel}
function kiesUit(l){var k=kd();if(!l.some(function(s){return s.id===ui.sel[k]}))ui.sel[k]=l[0]?l[0].id:null;return ui.sel[k]}
/* tijdens het zoeken: de kaart naast de lijst hoort bij een speler die in de lijst staat, ook de koopknop */
function kaartVers(){var k=$('tmKaart'),w=ui.sel.lijst,s;kiesUit(marktL());if(w!==ui.sel.lijst||ui.net){ui.zeker=null;ui.net=null}if(!k||smal())return;s=ui.sel.lijst&&vind(ui.sel.lijst);k.setAttribute('aria-label',s?s.naam:'Speler');k.innerHTML=s?kaartIn(s):'<p class="leegt">Geen speler gevonden.</p>'}
function metKaart(links){if(smal())return '<div class="een">'+links+'</div>';var id=ui.sel[kd()],s=id&&vind(id),n=ui.net&&sp(ui.net);if(!s&&!n&&d.markt.laadt&&ui.tab==='kopen')return '<div class="een">'+links+'</div>';return '<div class="twee"><div>'+links+'</div><aside class="t-kaart" id="tmKaart" aria-label="'+(n?'Gekocht':s?esc(s.naam):'Speler')+'">'+(n?'<div class="kw2">'+welkom(n)+'</div>':s?kaartIn(s):'<p class="leegt">'+(ui.tab==='kopen'&&ui.deel==='lijst'?'Geen speler gevonden.':'Kies een speler in de lijst.')+'</p>')+'</aside></div>'}
function filters(){var f=[['alles','Alles'],['KEE','Keepers'],['VER','Verdedigers'],['MID',op('Middenvelders','Midden')],['AAN','Aanvallers']];if(d.markt.spelers.some(function(s){return s.jeugd}))f.push(['talent','Talenten']);
  return '<div class="chips" role="group" aria-label="Welke spelers">'+f.map(function(x){return '<button type="button" data-a="filter" data-v="'+x[0]+'" aria-pressed="'+(ui.filter===x[0])+'">'+x[1]+'</button>'}).join('')+'</div><div class="opt"><label class="zk"><span class="sr">Zoek op naam of club</span>'+ic('zoek',20)+'<input type="search" id="tmZoek" placeholder="Naam of club" autocomplete="off" value="'+esc(ui.zoek)+'"></label><label class="srt"><span>Sorteer op</span><select id="tmSort">'+[['beter','beste versterking'],['nieuw','nieuw'],['kw','kwaliteit'],['prijs','laagste prijs'],['waarde','kwaliteit per munt']].map(function(o){return '<option value="'+o[0]+'"'+(ui.sort===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label><label class="t-vink"><input type="checkbox" id="tmBetaal"'+(ui.betaal?' checked':'')+'><span>Kan ik betalen</span></label></div>'}
function volglijst(){var l=c.volg||[],o=open()&&!d.markt.laadt,te=function(v){return o&&d.markt.spelers.filter(function(x){return x.id===v.id})[0]};kiesUit(l.map(te).filter(Boolean));
  var h='<div class="hk"><h3>Volglijst</h3><span class="num">'+l.length+' van '+R.volgMax+' plekken</span></div>'+(l.length?'<div class="lijst">'+kolom('',1)+'<ul>'+l.map(function(v){var s=te(v);return s?rijM(s,v):'<li><div class="t-rij">'+gz(v,40)+'<span class="nm"><b>'+esc(v.naam)+'</b><small>'+posT(v,'')+(o?'<span class="nt">niet meer te koop</span>':'')+'</small></span>'+kaal(v)+'<span class="p num">'+(o?'<small>weg</small>':'<small>kostte</small><b>'+m(v.prijs)+'</b>')+'</span></div>'+ster(v,true)+'</li>'}).join('')+'</ul></div>':'<p class="leegt">'+(open()?'Tik op de ster bij een speler. Dan zie je hier of hij nog te koop is.':'Je volgt nog niemand. Dat kan weer als de markt open is.')+'</p>');
  return o&&l.some(te)?metKaart(h):'<div class="een">'+h+'</div>'}
function bijzL(){var g=d.liga.legende,p=d.liga.pupil,l=[];if(p&&c.div>=1&&c.div<=p.divMax)l.push(Object.assign({soort:'pupil',prijs:p.start,jeugd:true},p));if(g)l.push(Object.assign({soort:'legende'},g));return l}
function veiling(){var v=open()?d.markt.veilingen:[],lo=v.filter(function(x){return !vKlaar(x)}),kl=v.filter(vKlaar),b=bijzL(),klaarL=kl.length?'<details class="dt"><summary>Al afgelopen ('+kl.length+')</summary>'+kl.map(function(x){return '<p>'+esc(x.naam)+', '+LIN[x.pos][0]+' van '+x.kw+(!x.klaar?': de hamer valt nu, de uitslag komt zo':x.doorNaam?', ging voor '+m(x.bod)+' munten naar '+(x.jij?'jou':esc(x.doorNaam)):': geen bod, hij staat nu op de markt')+'.</p>'}).join('')+'</details>':'';kiesUit(lo.concat(b.filter(function(s){return !s.verkocht&&!s.klaar&&!(s.soort==='pupil'&&nu()>=s.eind)})));
  return metKaart((lo.length?'<section><div class="hk"><h3>Veiling</h3><span>'+(kv()?'bieden vanaf '+kv().uur+' uur':'het hoogste bod wint om '+uur(lo[0].eind)+' uur')+'</span></div><div class="lijst veil">'+kolom('Bod')+'<ul>'+lo.map(rijV).join('')+'</ul></div>'+klaarL+'</section>':open()?'<section><h4 class="sr">Veiling</h4>'+(d.markt.laadt?laadt():'<p class="leegt">'+(kl.length?'De veilingen van vandaag zijn voorbij.':'Vandaag zijn er geen veilingen.')+'</p>'+klaarL)+'</section>':'')+
   (b.length?'<section><div class="hk"><h3>Bijzondere spelers</h3>'+(open()?'':'<span>'+(b.some(function(s){return s.soort==='pupil'&&!s.klaar})?'deze spelers kun je ook nu krijgen':'de legende kun je ook nu kopen')+'</span>')+'</div><div class="lijst">'+(lo.length?'':kolom())+'<ul>'+b.map(rijB).join('')+'</ul></div></section>':''))}
function overb(){return open()&&!kv()?d.markt.veilingen.filter(function(x){return !vKlaar(x)&&x.jijBood&&!x.jij}):[]}
function kopen(){var o=open(),lo=o?d.markt.veilingen.filter(function(x){return !vKlaar(x)}).length:0,nb=bijzL().filter(function(s){return !s.klaar}).length,ob=overb(),ov=ob[0],geen=ov&&r.volVoorVeiling,tk=ov&&!geen?ov.minimum-c.munten:0;if(!o&&ui.deel==='lijst')ui.deel='elftal';
  var D=o?[['elftal',op('Voor jouw elftal','Jouw elftal'),''],['lijst',op('Alle spelers','Spelers'),d.markt.laadt?'':d.markt.spelers.length],['veiling',op('Veiling en bijzonder','Veiling'),lo+nb],['volg',op('Volglijst','Volglijst'),(c.volg||[]).length]]:[['elftal',op('Transferplan','Transferplan'),''],['veiling',op('Bijzondere spelers','Bijzonder'),nb],['volg',op('Volglijst','Volglijst'),(c.volg||[]).length]];
  var h='<div class="keus"><div class="kz" role="group" aria-label="Kopen">'+D.map(function(x){return '<button type="button" data-a="deel" data-v="'+x[0]+'" aria-pressed="'+(ui.deel===x[0])+'">'+x[1]+(x[2]!==''?' <small class="num">'+x[2]+'</small>':'')+(x[0]==='veiling'&&ob.length?'<i aria-label="overboden">'+ob.length+'</i>':'')+'</button>'}).join('')+'</div>'+
    (ob.length&&ui.deel!=='veiling'?'<button type="button" class="overb" '+(geen?'data-a="tab" data-v="selectie"':'data-a="naarbod" data-v="'+ov.id+'"')+'>'+ic('veiling',20)+'<span><b>'+op('Je bent overboden','Overboden')+' op '+esc(ob[0].naam)+(ob.length>1?' en nog '+(ob.length-1):'')+'</b><small>'+(geen?op('Je hebt geen plek meer vrij. Verkoop eerst een speler, dan kun je weer bieden','verkoop eerst een speler'):tk>0?op('Bied minstens '+m(ov.minimum)+'. Je mist er '+m(tk),'je mist '+m(tk)):op('Bied minstens '+m(ov.minimum)+', dat kan tot '+uur(ov.eind)+' uur','bied '+m(ov.minimum)))+'</small></span>'+ic('verder',16)+'</button>':'')+'</div>';
  if(ui.vers)h+='<p class="vers">'+ic('vink',20)+'<span>'+ui.vers+'</span></p>';
  if(ui.deel==='elftal')h+='<div class="t-plek">'+veld()+beslis()+'</div>';
  else if(ui.deel==='lijst'){kiesUit(marktL());h+=metKaart('<section id="tmMarkt"><h3 class="sr">Alle spelers op de markt</h3>'+filters()+'<div id="tmLijst">'+markt()+'</div></section>')}
  else h+=ui.deel==='veiling'?veiling():volglijst();
  return h+regels('kopen')}
function regels(w){var x={kopen:[['Kopen','De markt is voor iedereen in je divisie hetzelfde. Elke speler is er maar één keer: wie hem het eerst koopt, heeft hem.'],['Versterking','Een + is het verschil met de zwakste basisspeler in die linie. Op het veld telt alleen de gewone markt mee, niet de veiling. Het zegt niets over wie er wint.'],['Veiling','Je bod gaat meteen van je munten af. Word je overboden, dan krijg je alles terug. Een nieuw bod is minstens '+R.veilStap+' munten of 5% hoger. Komt er een bod in de laatste '+R.veilVerleng+' minuten, dan loopt de veiling '+R.veilVerleng+' minuten door.'],['Inhaalregeling',(c.achter&&c.achter.heel?'Je beste elf en je trainingen tellen samen. Is je club '+R.achterstand:'Is je elftal gemiddeld '+R.achterstand)+' punten of meer zwakker dan de andere clubs? Dan koop je op de markt met '+Math.round(R.marktKorting*100)+'% korting. Op een speler die een club zelf verkocht, geldt dat niet. Ook groeit je zwakste basisspeler een punt na elke '+R.inhaalPer+' goede antwoorden.']],
   selectie:[['Fit','Het streepje laat zien hoe fit een speler is. 100% is helemaal uitgerust.'],['Kaarten','Elk oranje kaartje is een gele kaart in de competitie. Bij '+R.geelSchorsing+' gele kaarten, of na een rode kaart, mist hij de volgende wedstrijd.'],['Verkopen','Je krijgt '+Math.round(R.verkoop*100)+'% van de waarde. De speler komt daarna op de markt van je divisie.'],['Wie moet blijven','Je hebt altijd '+R.selectieMin+' spelers en een eigen keeper nodig.'],['Gehuurde speler','Terugsturen kan na '+R.huurTerugDagen+' dagen. De huur krijg je niet terug.']],
   andere:[['Voorstel','Je munten gaan opzij tot de andere club antwoordt. Zegt die nee, of komt er binnen een dag geen antwoord, dan krijg je ze terug. Je kunt '+R.vsMax+' voorstellen tegelijk doen.'],['Kopen','Hoogstens '+R.vsWeekMax+' transfers per week, kopen en verkopen samen. Een gekochte speler blijft '+R.vsVastDagen+' dagen bij je. Voor huren geldt dit niet.'],['Andere divisie','Je kunt per week 1 speler halen en 1 laten gaan. De prijs moet bij de waarde liggen. In de laatste '+R.vsKruisSlot+' rondes kan het niet.']]}[w];
  return '<details class="dt uitl"><summary>Zo werkt het</summary><dl>'+x.map(function(y){return '<div><dt>'+y[0]+'</dt><dd>'+y[1]+'</dd></div>'}).join('')+'</dl></details>'}

/* ---------- Mijn selectie ---------- */
function wegTxt(s){var g=r.magWeg(s);if(s.huur){var v=s.huur.sinds+R.huurTerugDagen*DAG;return v>nu()?'terugsturen vanaf '+dag(v):c.spelers.length<=R.selectieMin?'je hebt er minstens '+R.selectieMin+' nodig':s.pos==='KEE'&&r.per.KEE.n<=1?'je enige keeper':''}return g==='academie'?'haal hem eerst terug van de academie':g==='minimum'?'je hebt er minstens '+R.selectieMin+' nodig':g==='keeper'?'je enige keeper':''}
/* waarom hij niet kan spelen: kort in de rij, lang op de kaart */
function uitval(s){var l=[];if(s.geschorst)l.push(['geschorst','Geschorst','mist de volgende wedstrijd, '+dag(d.liga.volgende||C.volgendeWedstrijd(nu()))]);if(s.blessure>nu())l.push(['blessure','Geblesseerd','nog '+pl(Math.ceil((s.blessure-nu())/DAG),'dag','dagen')]);if(s.academie>nu())l.push(['academie','Op de academie','terug op '+dag(s.academie)]);return l}
function kanWeg(s){var x=r.per[s.pos];return !r.magWeg(s)&&c.basis.indexOf(s.id)<0&&!s.huur&&!s.legende&&!(s.jeugd&&s.kw<s.pot)&&x.n>x.plekken+1&&s.kw<=x.beste.kw-6}
function eigenRij(s){var b=c.basis.indexOf(s.id)>=0,no=s.academie>nu()?'eerst terughalen':wegTxt(s),o=open(),ex=[];
  uitval(s).forEach(function(x){ex.push('<span class="'+(x[0]==='academie'?'':'let')+'">'+ic(x[0],16,'')+(x[0]==='geschorst'?'geschorst voor 1 wedstrijd':x[1].toLowerCase()+', '+x[2])+'</span>')});if(b&&mis(c.basis.indexOf(s.id)))ex.push('staat niet in zijn eigen linie');if(s.huur)ex.push('gehuurd tot '+dag(s.huur.tot));if(s.jeugd&&!(s.academie>nu()))ex.push('talent, groeit tot '+s.pot);
  var kn=s.huur?(no?'<span class="niet">'+no+'</span>':'<button type="button" class="t-knop kl" data-a="speler" data-v="'+s.id+'">Terugsturen</button>'):!o?'<span class="wrd num"><b>'+m(r.verkoop(s))+'</b><small>levert hij op</small></span>':no?'<span class="niet">'+no+'</span>':'<button type="button" class="t-knop kl" data-a="speler" data-v="'+s.id+'">Verkoop <span class="num">'+m(r.verkoop(s))+'</span></button>';
  return '<li><button type="button" class="rj" data-a="speler" data-v="'+s.id+'">'+gz(s,40)+'<span class="k num">'+s.kw+'</span><span class="nm"><b>'+esc(s.naam)+'</b><small>'+(ex.length?ex.join(', '):LIN[s.pos][0])+(kanWeg(s)?' <em class="t-hand">kan weg</em>':'')+'</small><span class="fg"><span class="fit" aria-hidden="true"><i style="width:'+s.fit+'%"></i></span><span class="fp num">fit '+s.fit+'%</span>'+(s.geel?'<span class="geel" role="img" aria-label="'+pl(s.geel,'gele kaart','gele kaarten')+'">'+new Array(s.geel+1).join('<i></i>')+'</span>':'')+'</span></span></button>'+kn+'</li>'}
function selectie(){var bk=[],bs=[],vo={KEE:0,VER:1,MID:2,AAN:3},b=c.bod&&open()&&sp(c.bod.id)?c.bod:null,o=open(),n=c.spelers.length;c.spelers.forEach(function(s){(c.basis.indexOf(s.id)<0?bk:bs).push(s)});
  bk.sort(function(a,b){return kanWeg(b)-kanWeg(a)||a.kw-b.kw});bs.sort(function(a,b){return vo[a.pos]-vo[b.pos]||b.kw-a.kw});
  var pl1='',i;for(i=0;i<r.selectieMax;i++)pl1+='<i class="'+(i<n?'v':'')+'"></i>';
  var h='';if(b){var s=sp(b.id),z=r.verkoop(s),bn=wegTxt(s);h+='<section class="bodvak"><div class="wie">'+gz(s,72)+'<div><span class="t-hand">bod op jouw speler</span><h3>'+esc(b.club)+' wil '+esc(s.naam)+'</h3><p>'+LIN[s.pos][0].charAt(0).toUpperCase()+LIN[s.pos][0].slice(1)+' van '+s.kw+', '+(c.basis.indexOf(s.id)<0?'zit op de bank':'staat in je basis')+'</p></div></div><dl class="meet"><div class="hoog"><dt>'+esc(b.club)+' betaalt</dt><dd class="num"><i style="width:100%"></i><b>'+m(b.prijs)+'</b></dd></div><div><dt>Zelf verkopen</dt><dd class="num"><i style="width:'+Math.round(z/b.prijs*100)+'%"></i><b>'+m(z)+'</b></dd></div></dl>'+(ui.zeker==='bot'+b.id+b.prijs&&!bn?zeker('<b>'+esc(s.naam)+' verkopen voor '+m(b.prijs)+' munten?</b> '+zonderZin(s)+' Dat kun je niet terugdraaien.','Ja, verkoop','botja'):ui.zeker==='botnee'+b.id+b.prijs?zeker('<b>Bod van '+m(b.prijs)+' munten weigeren?</b> Het komt niet terug.','Ja, weiger','botnee'):(bn?'<p class="spaar">Verkopen kan nu niet: '+bn+'.</p>':'')+'<div class="knoppen">'+(bn?'':'<button type="button" class="t-knop vol" data-a="bot">Verkoop voor '+m(b.prijs)+'</button>')+'<button type="button" class="t-knop licht" data-a="botneez">Weiger</button></div>')+'</section>'}
  h+='<div class="plekv"><p><b class="num">'+n+' van '+r.selectieMax+' plekken</b> bezet'+(r.vol?'. Verkoop iemand om ruimte te maken.':o?'':'. Verkopen kan weer als de markt open is.')+'</p><span class="stoel" aria-hidden="true">'+pl1+'</span><ul class="res" aria-label="Je selectie per linie">'+Object.keys(LIN).map(function(l){var x=r.per[l],w=x.n-x.plekken;return '<li><b class="num">'+x.n+'</b> '+(x.n===1?LIN[l][0]:op(LIN[l][1].toLowerCase(),l==='MID'?'midden':LIN[l][1].toLowerCase()))+(w<1?'<small class="let">'+(w<0?'te weinig':'geen reserve')+'</small>':'')+'</li>'}).join('')+'</ul>'+(r.vol&&c.complex<R.complexMax?'<button class="link" data-naarcomplex="1">Of bouw je complex uit voor '+R.selectieMax(c.complex+1)+' plekken</button>':'')+'</div>';
  return h+'<div class="selv"><section><div class="hk"><h3 id="tmBank" tabindex="-1">Bank</h3><span>'+pl(bk.length,'speler','spelers')+(o&&!teKlein()?', hier verkoop je het makkelijkst':'')+'</span></div><ul class="kl eig">'+bk.map(eigenRij).join('')+'</ul></section><section>'+(smal()?'<button type="button" class="loopt" data-a="groep" aria-expanded="'+!!ui.basisOp+'"><b>Basis</b><span>11 spelers, gemiddeld '+k1(r.elfKw)+'</span>'+ic('verder',16)+'</button>':'<div class="hk"><h3>Basis</h3><span>'+esc(c.formatie)+', gemiddeld '+k1(r.elfKw)+'</span></div>')+(smal()&&!ui.basisOp?'':'<ul class="kl eig">'+bs.map(eigenRij).join('')+'</ul>')+'</section></div>'+regels('selectie')}

/* ---------- Andere clubs ---------- */
function vsNu(){return ui.div&&ui.div!==d.vs.div?d.vsAnder[ui.div]||{laadt:true,clubs:[],kruis:null}:d.vs}
function vsAlle(){return [d.vs].concat(Object.keys(d.vsAnder).map(function(k){return d.vsAnder[k]}))}
function sterk(s,v){return !!(v.kruis&&v.kruis.grens&&s.kw>v.kruis.grens)}
function waardeVs(k){return C.waarde(k)}
function vsLijst(v){var l=[];(v||vsNu()).clubs.forEach(function(x){x.spelers.forEach(function(s){l.push(Object.assign({soort:'vs',clubId:x.id,clubNaam:x.naam,kit:{k1:x.k1,k2:x.k2,patroon:'effen'}},s))})});return l}
function vsVind(id){var u;vsAlle().forEach(function(v){u=u||vsLijst(v).filter(function(s){return s.id===id})[0]});return u}
function clubKit(n){var x;vsAlle().forEach(function(v){x=x||v.clubs.filter(function(y){return y.naam===n})[0]});return x}
function logo(n,s){var x=n===c.naam?c:clubKit(n);return x?'<span class="lg">'+C.clubLogo(x,s)+'</span>':''}
function duur(x){return x.soort==='huur'?'huren '+(x.dagen?'voor '+x.dagen+' dagen':'voor de rest van het seizoen'):'kopen'}
function vsKaart(x,inn){var s=x.speler,e=sp(s.id),wie=inn?x.vanNaam:x.naarNaam,vn=esc(s.naam.split(' ')[0]),knop='',meer='',zin=inn?x.zin:x.zin2,laat='nog '+Math.max(1,Math.round((x.tot-nu())/36e5))+' uur',kit=inn?null:clubKit(wie),kop,bed=x.bedrag,vol=0,
    info=hoofdl(LIN[s.pos][0])+', '+m(waardeVs(s.kw))+' waard. ',weg=inn&&!e,no=inn&&e?wegTxt(e):'',plekT=!inn?'':weg?'al weg bij jouw club':c.basis.indexOf(e.id)>=0?'staat in je basis':'zit op de bank';
  if(inn&&x.status==='open'){vol=1;kop='<b>'+esc(wie)+'</b> wil '+esc(s.naam)+' '+duur(x);meer=info+(e&&!no&&x.soort==='koop'&&open()?'Zelf verkopen levert '+m(r.verkoop(e))+' op.':'');
    knop=ui.ant.id===x.id?'<form class="antf" data-f="ant" data-v="'+x.id+'"><p class="sr">Jouw antwoord</p>'+(ui.ant.w==='tegen'?'<label>Jouw prijs<input type="number" inputmode="numeric" id="tmTegen" min="'+R.vsMin+'" step="1" required value="'+(ui.ant.b||x.bedrag+Math.max(10,Math.round(x.bedrag*.1/10)*10))+'"></label>':'')+zinVeld('antwoord','tmAntzin',ui.ant.z)+'<div class="knoppen"><button class="t-knop vol">'+(ui.ant.w==='tegen'?'Stuur tegenbod':'Zeg nee')+'</button><button type="button" class="t-knop" data-a="toch">Terug</button></div></form>':
     weg||no?'<p class="spaar">'+(weg?'Deze speler is al weg bij jouw club.':'Ja zeggen kan nu niet: '+no+'.')+'</p><div class="knoppen"><button type="button" class="t-knop" data-a="ant" data-v="'+x.id+'" data-n="nee">Nee</button>#</div>':
     ui.zeker==='vs'+x.id?zeker('<b>'+esc(s.naam)+' '+(x.soort==='huur'?'verhuren':'verkopen')+' voor '+m(bed)+' munten?</b> '+zonderZin(e)+' '+(x.soort==='huur'?(x.dagen?'Na '+x.dagen+' dagen komt hij terug.':'Na het seizoen komt hij terug.'):'Dat kun je niet terugdraaien.'),'Ja, '+(x.soort==='huur'?'verhuur ':'verkoop ')+vn,'vsja',x.id):
     '<div class="knoppen"><button type="button" class="t-knop vol" data-a="vszeker" data-v="'+x.id+'">Ja</button><button type="button" class="t-knop" data-a="ant" data-v="'+x.id+'" data-n="tegen">Andere prijs</button><button type="button" class="t-knop" data-a="ant" data-v="'+x.id+'" data-n="nee">Nee</button>#</div>'}
  else if(inn&&x.status==='akkoord'){kop='<b>'+esc(wie)+'</b> zegt ja voor '+esc(s.naam);bed=x.tegen;meer='De '+(x.soort==='huur'?'huur':'verkoop')+' gaat nu door.';laat=''}
  else if(inn){kop='Jij vroeg <b>'+esc(wie)+'</b> '+m(x.tegen)+' voor '+esc(s.naam);bed=x.tegen;meer='Zij boden '+m(x.bedrag)+' om hem te '+duur(x)+'. Wacht op antwoord.'}
  else if(x.status==='tegen'){vol=1;var bij=x.tegen-x.bedrag,ok=bij<=c.munten;kop='<b>'+esc(wie)+'</b> vraagt meer voor '+esc(s.naam);bed=x.tegen;meer=info+'Je bood '+m(x.bedrag)+' om hem te '+duur(x)+'. '+(bij>0?'Bij ja betaal je nog '+m(bij)+' bij.':'Bij ja krijg je '+m(-bij)+' munten terug.');
    knop=ui.zeker==='un'+x.id?neeVak(x):ui.zeker==='uj'+x.id?zeker('<b>'+esc(s.naam)+' '+duur(x)+' voor '+m(x.tegen)+' munten?</b> '+(bij>0?'Je betaalt nu nog '+m(bij)+' bij en houdt er '+m(over(bij))+' over.':'Je krijgt '+m(-bij)+' munten terug en hebt er dan '+m(over(bij))+'.'),bij>0?'Ja, betaal '+m(bij)+' bij':'Ja, voor '+m(x.tegen),'uitja',x.id):
     (ok?'':'<p class="spaar">Je mist '+m(bij-c.munten)+' munten.</p>')+'<div class="knoppen"><button type="button" class="t-knop vol" data-a="ujz" data-v="'+x.id+'"'+(ok?'':' disabled')+'>Ja, voor '+m(x.tegen)+'</button><button type="button" class="t-knop" data-a="uitneez" data-v="'+x.id+'">Nee</button>#</div>'}
  else if(x.status==='akkoord'){kop='Afgesproken: '+esc(s.naam)+' komt naar jou';bed=x.tegen;meer='Hij komt zodra '+esc(wie)+' Clubbaas opent.';laat=''}
  else{kop='Jij wilt '+esc(s.naam)+' van <b>'+esc(wie)+'</b> '+duur(x);meer='Wacht op antwoord. Je munten liggen opzij.';knop=ui.zeker==='un'+x.id?neeVak(x):'<div class="knoppen"><button type="button" class="t-knop" data-a="uitneez" data-v="'+x.id+'">Trek in</button></div>'}
  var mo=!vol||ui.meer[x.id];knop=knop.replace('#','<button type="button" class="link" data-a="meer" data-v="'+x.id+'" aria-expanded="'+!!mo+'">'+(mo?'Minder':zin?op('Lees bericht','Bericht'):'Meer')+'</button>');
  return '<li class="vs'+(vol?'':' rust')+'">'+gz(s,44,kit&&{k1:kit.k1,k2:kit.k2,patroon:'effen'})+'<div class="vt"><p class="vk">'+kop+'</p><p class="vi"><span class="num">kwaliteit '+s.kw+'</span>'+(plekT?', '+plekT:'')+(laat?', <b>'+laat+'</b>':'')+'</p></div><div class="bd num"><b>'+m(bed)+'</b><small>munten</small></div>'+(knop||mo?'<div class="vv">'+(mo?'<p>'+meer+'</p>'+(zin?'<q>'+esc(zin)+'</q>':''):'')+knop+'</div>':'')+'</li>'}
function neeVak(x){return zeker('<b>'+(x.status==='tegen'?'Nee zeggen tegen ':'Je voorstel intrekken bij ')+esc(x.naarNaam)+'?</b> Je krijgt je '+m(x.bedrag)+' munten terug. Het voorstel is dan weg.',x.status==='tegen'?'Zeg nee':'Trek in','uitnee',x.id)}
function zinVeld(s,id,v){return '<label>Bericht erbij (mag)<input type="text" id="'+id+'" maxlength="'+C.VS_ZINMAX+'" list="'+id+'l" autocomplete="off" value="'+esc(v||'')+'"></label><datalist id="'+id+'l">'+C.VS_ZINNEN[s].map(function(z){return '<option value="'+esc(z)+'">'}).join('')+'</datalist>'}
function andere(){var v=d.vs,x=vsNu(),h='',doen=v.in.filter(function(y){return y.status==='open'}).map(function(y){return[y,true]}).concat(v.uit.filter(function(y){return y.status==='tegen'}).map(function(y){return[y,false]})),wacht=v.in.filter(function(y){return y.status!=='open'}).map(function(y){return[y,true]}).concat(v.uit.filter(function(y){return y.status!=='tegen'}).map(function(y){return[y,false]}));
  var lt=ui.loopt==null?!smal():ui.loopt;if(doen.length||wacht.length||v.huur.length)h+='<div class="vsv"><section class="wach"><div class="hk"><h3 id="tmZet" tabindex="-1">'+(doen.length?'Jij bent aan zet':'Niets te beslissen')+'</h3></div>'+(doen.length?'<ul>'+doen.map(function(y){return vsKaart(y[0],y[1])}).join('')+'</ul>':'<p class="leegt">Er ligt geen voorstel voor je klaar.</p>')+'</section>'+(!wacht.length&&!v.huur.length?'':'<section class="wachten"><button type="button" class="loopt" data-a="loopt" aria-expanded="'+lt+'"><b>Loopt nog</b><span>'+[wacht.length?pl(wacht.length,'voorstel','voorstellen'):'',v.huur.length?v.huur.length+' gehuurd':''].filter(Boolean).join(', ')+'</span>'+ic('verder',16)+'</button>'+(!lt?'':(wacht.length?'<ul>'+wacht.map(function(y){return vsKaart(y[0],y[1])}).join('')+'</ul>':'')+v.huur.map(function(y){return '<p class="hr">'+(y.uit?esc(y.naam)+' speelt tot '+dag(y.tot)+' bij '+esc(y.club)+'.':'Je huurt '+esc(y.naam)+' van '+esc(y.club)+' tot '+dag(y.tot)+'.')+'</p>'}).join(''))+'</section>')+'</div>';
  if(d.vs.leeg)return '<section>'+laadt(1)+'</section>'+regels('andere');
  if(d.vs.dicht)return h+'<section id="tmVsl"><div class="hk"><h3>Dit kan nu wel</h3></div><ul class="kl">'+(d.liga.legende?'<li><button type="button" class="rj" data-a="legende"><span class="nm"><b>De legende van vandaag bekijken</b><small>die blijft te koop</small></span>'+ic('verder',16)+'</button></li>':'')+'<li><button type="button" class="rj" data-a="naarplan"><span class="nm"><b>Een transferplan maken</b><small>voor als de markt weer opengaat</small></span>'+ic('verder',16)+'</button></li></ul></section>'+regels('andere');
  var kopje=h;h='<section id="tmVsl"><div class="hk"><h3>Vraag een speler</h3><span>gekocht of verkocht deze week: '+v.koop.n+' van '+v.koop.max+'</span></div><div class="opt"><label class="srt"><span>Divisie</span><select id="tmVsdiv">'+[v.div].concat(v.divs.filter(function(n){return n!==v.div})).map(function(n){return '<option value="'+n+'"'+((ui.div||v.div)===n?' selected':'')+'>'+(n===v.div?'Jouw divisie':esc(C.divNaam(n)))+'</option>'}).join('')+'</select></label><label class="srt"><span>Club</span><select id="tmVsclub"><option value="">alle clubs</option>'+x.clubs.map(function(y){return '<option value="'+y.id+'"'+(ui.club===y.id?' selected':'')+'>'+esc(y.naam)+'</option>'}).join('')+'</select></label><div class="chips" role="group" aria-label="Welke spelers">'+[['alles','Alles']].concat(Object.keys(LIN).map(function(k){return[k,k==='MID'?op('Middenvelders','Midden'):LIN[k][1]]})).map(function(f){return '<button type="button" data-a="lijn" data-v="'+f[0]+'" aria-pressed="'+(ui.lijn===f[0])+'">'+f[1]+'</button>'}).join('')+'</div></div>';
  if(x.kruis)h+='<p class="fijn">'+(x.kruis.dicht?hoofdl(esc(x.kruis.dicht))+'.':'Een andere divisie: je kunt er deze week nog '+Math.max(0,x.kruis.max-x.kruis.n)+' halen.')+(x.kruis.grens?' Spelers boven '+x.kruis.grens+' zijn te sterk voor jouw divisie.':'')+'</p>';
  var l=vsLijst(x).filter(function(s){return (!ui.club||s.clubId===ui.club)&&(ui.lijn==='alles'||s.pos===ui.lijn)}).sort(function(a,b){return sterk(a,x)-sterk(b,x)||r.winst(b).winst-r.winst(a).winst||a.kw-b.kw}),N=8;
  if(x.laadt||x.mis||!l.length)return kopje+h+(x.laadt?K.skelet('rijen'):x.mis?'<p class="leegt">Dat laden lukte niet.</p><button type="button" class="t-knop" data-a="opnieuw">Probeer het opnieuw</button>':'<p class="leegt">'+(vsLijst(x).length?'Niemand gevonden. Kies een andere club of linie.':'Er zijn hier nog geen andere clubs van leerlingen.')+'</p>')+'</section>'+regels('andere');
  kiesUit(l);
  h+='<div class="lijst breedl">'+kolom('Waard')+'<ul>'+(ui.alleVs?l:l.slice(0,N)).map(function(s){var lo=v.uit.some(function(y){return y.speler.id===s.id});var te=sterk(s,x);return '<li class="'+(aan(s.id)?'aan':te?'te':'')+'">'+rijKnop(s,40,'<small>'+(s.jeugd?'<em class="mk tal">talent</em> ':'')+posT(s,ui.club?'':' ')+(ui.club?'':esc(s.clubNaam))+'</small>',te?'<small>te sterk</small>':s.huur?'<small>al gehuurd</small>':lo?'<small>loopt al</small>':'<b>'+m(waardeVs(s.kw))+'</b><small class="mt">waard</small>')+'</li>'}).join('')+'</ul></div>'+(!ui.alleVs&&l.length>N?'<button type="button" class="t-knop meer" data-a="allevs">Toon alle '+l.length+' spelers</button>':'')+'</section>';return kopje+metKaart(h)+regels('andere')}
/* de grenzen van een bod, op dezelfde manier afgerond als de server (vsKruisPrijs) */
function vsGrens(s){var v=vsAlle().filter(function(y){return vsLijst(y).some(function(z){return z.id===s.id})})[0]||d.vs,kr=v.kruis,f=ui.vs[s.id]||(ui.vs[s.id]={soort:'koop',dagen:7}),w=waardeVs(s.kw),basis=f.soort==='koop'?w:r.huurprijs(s.kw,f.dagen),g=kr&&(f.soort==='koop'?kr.koop:kr.huur),gr=g?[Math.max(R.vsMin,Math.ceil(basis*g[0]/10)*10),Math.max(R.vsMin,Math.floor(basis*g[1]/10)*10)]:null,min=gr?gr[0]:R.vsMin;return{v:v,kr:kr,f:f,w:w,basis:basis,gr:gr,min:min,b:f.bedrag||Math.min(c.munten,gr?Math.max(min,Math.min(gr[1],basis)):basis)}}
function vsForm(s){var x=vsGrens(s),v=x.v,kr=x.kr,f=x.f,w=x.w,basis=x.basis,gr=x.gr;
  if(s.huur)return '<p class="spaar">Deze speler is zelf gehuurd. Daar kun je geen voorstel voor doen.</p>';if(d.vs.uit.some(function(y){return y.speler.id===s.id}))return '<p class="spaar">Je voorstel loopt al. Je ziet het bij Loopt nog.</p>';if(v.dicht||kr&&kr.dicht)return '<p class="spaar">'+hoofdl(esc(v.dicht||kr.dicht))+'.</p>';
  if(sterk(s,v))return '<p class="spaar">Hij is te sterk voor jouw divisie. Uit een hogere divisie mag je spelers halen tot en met kwaliteit '+kr.grens+'.</p>';
  if(d.vs.uit.length>=R.vsMax)return '<p class="spaar">Je hebt al '+R.vsMax+' voorstellen lopen. Wacht op antwoord of trek er een in.</p>';if(r.volVoorVoorstel)return '<p class="spaar">'+volZin(1)+'</p><div class="knoppen"><button type="button" class="t-knop vol" data-a="tab" data-v="selectie">Naar mijn selectie</button></div>';
  if(kr&&kr.n>=kr.max)return '<p class="spaar">Je hebt deze week al een speler uit een andere divisie gehaald. Maandag kan het weer.</p>';
  var nee=f.soort==='koop'&&(s.vast>nu()?s.naam+' is net van club gewisseld. Kopen kan vanaf '+dag(s.vast)+', huren kan nu al.':d.vs.koop.n>=d.vs.koop.max?'Je hebt deze week al '+d.vs.koop.max+' transfers met klasgenoten. Huren kan nog wel.':''),b=x.b,arm=!nee&&c.munten<x.min;
  if(ui.zeker==='vsn'+s.id&&!nee)return zeker('<b>'+esc(s.naam)+' '+duur(f)+' voor '+m(b)+' munten?</b> '+(f.soort==='koop'?duurder(b,w):'Een gewone huurprijs is ongeveer '+m(basis)+'. '+(b>basis?'Jij biedt '+m(b-basis)+' meer. ':''))+'Je houdt er '+m(over(b))+' over. '+esc(s.clubNaam)+' heeft '+R.vsUren+' uur om te antwoorden. Is het nee, dan krijg je alles terug.','Ja, stuur voorstel','vsstuur',s.id);
  return '<form class="vsf" data-f="vs" data-v="'+s.id+'"><div class="seg" role="group" aria-label="Kopen of huren"><button type="button" data-a="soort" data-v="'+s.id+'" data-n="koop" aria-pressed="'+(f.soort==='koop')+'">Kopen</button><button type="button" data-a="soort" data-v="'+s.id+'" data-n="huur" aria-pressed="'+(f.soort==='huur')+'">Huren</button></div>'+(nee?'<p class="spaar">'+esc(nee)+'</p>':
   (f.soort==='huur'?'<div class="snel" role="group" aria-label="Hoe lang">'+[3,7,14,0].map(function(n){return '<button type="button" data-a="dagen" data-v="'+s.id+'" data-n="'+n+'" aria-pressed="'+(f.dagen===n)+'">'+(n?n+' dagen':'rest seizoen')+'</button>'}).join('')+'</div>':'')+
   (arm?'<p class="spaar">Een bod is '+(gr?'hier ':'')+'minstens '+m(x.min)+' munten. Je mist er '+m(x.min-c.munten)+'.</p><button type="button" class="t-knop vol breed" data-a="weg" data-v="vragen">Verdien munten</button>':'<label>Jouw bod in munten<input type="number" inputmode="numeric" id="tmVsbed" step="1" min="'+(gr?gr[0]:R.vsMin)+'" max="'+(gr?Math.min(gr[1],c.munten):c.munten)+'" value="'+b+'" required></label><p class="na">'+(f.soort==='koop'?'Hij is '+m(w)+' waard.':'Een gewone huurprijs is ongeveer '+m(basis)+'.')+(gr?' Bied tussen '+m(gr[0])+' en '+m(gr[1])+'.':'')+' <b data-na role="status"></b></p>'+zinVeld('bod','tmVszin',f.zin)+'<button class="t-knop vol breed">Stuur voorstel</button>'))+'</form>'}

/* ---------- een speler bekijken ---------- */
/* (2.3) de zes eigen waardes van een speler (C.eigen), vanaf seizoen 2 */
function eigenW(s){if(!C.eigen||!C.updateAan('2.3'))return '';var l=(C.ROLLEN[C.rolVan(s)]||[0,s.pos])[1],e=C.eigen(s.naam,l,s.kw);return '<div class="eigw"><p><b>'+e.stijl+'</b>, valt op door '+C.EIGNAAM[e.top].toLowerCase()+'</p><dl>'+e.w.map(function(x){return '<div'+(x[0]===e.top?' class="top"':'')+'><dt>'+x[1]+'</dt><dd>'+x[2]+'</dd></div>'}).join('')+'</dl></div>'}
function cijfers(s){return eigenW(s)+cijfersOud(s)}
function cijfersOud(s){var x=s.car;if(!x||!x.w)return s.soort==='markt'||s.soort==='veiling'?'<p class="fijn">Hij speelde nog niet bij een club van een leerling. Daarom zijn er nog geen cijfers.</p>':'';var l=[[x.w,'gespeeld'],[x.g||0,'goals']];if(x.a!=null)l.push([x.a,'assists']);if(x.cn)l.push([k1(x.c/x.cn/10),'gemiddeld']);if(x.ge!=null)l.push([x.ge,'geel']);if(x.ro)l.push([x.ro,'rood']);
  return '<h4>Tot nu toe</h4><ul class="cijf">'+l.map(function(y){return '<li><b class="num">'+y[0]+'</b><span>'+y[1]+'</span></li>'}).join('')+'</ul>'+(x.b?'<p class="fijn">Beste wedstrijd: een '+k1(x.b.c)+' tegen '+esc(x.b.tg)+'.</p>':'')+(x.cl&&x.cl.length?'<p class="fijn">'+(x.cl.length===1?'Club: ':'Clubs: ')+x.cl.map(function(y){return esc(y.n)}).join(', ')+'.</p>':'')}
/* wat er gebeurt als een basisspeler weggaat: dezelfde keuze als de server (zorgElf), dus een hele nieuwe elf */
function naVerkoop(s){if(!s||c.basis.indexOf(s.id)<0)return null;var l=c.spelers.filter(function(x){return x.id!==s.id}),elf=C.besteElf(l.map(function(x){return Object.assign({},x,{fitT:nu()})}),c.formatie,nu()),nieuw=elf.filter(function(i){return c.basis.indexOf(i)<0}).map(sp);
  return{elf:elf,nieuw:nieuw,gem:r.telElf(elf),fout:elf.filter(function(i,k){return C.pasBij(C.rolVan(sp(i)),r.plekken[k].rol,r.plekken[k].pos)<1&&!mis(k)}).length}}
function zonderZin(s){var n=naVerkoop(s);if(!n)return 'Hij zit op de bank, dus je elftal blijft gelijk.';return 'Hij staat in je basis. '+elfZin(n)}
function elfZin(n){return (n.nieuw.length===1?esc(n.nieuw[0].naam)+' ('+n.nieuw[0].kw+') komt in de basis. ':'Je assistent kiest een nieuwe elf. ')+(n.fout?'Er speelt dan iemand buiten zijn eigen linie. ':'')+'Je elftal gaat van '+k1(r.elfKw)+' naar <b class="num">'+k1(n.gem)+'</b>.'}
function eigenKaart(s){var n=naVerkoop(s),no=wegTxt(s),z=r.verkoop(s),b=c.basis.indexOf(s.id)>=0,h='<div class="ekop">'+gz(s,88)+'<div><span class="t-hand">'+(b?'in je basis':'op de bank')+'</span><h3>'+esc(s.naam)+'</h3><p>'+rol(s)+'</p></div><strong class="num">'+s.kw+'</strong></div>'+uitval(s).map(function(x){return '<p class="uitv">'+ic(x[0],24,'')+'<span><b>'+x[1]+'</b> '+x[2]+'</span></p>'}).join('')+'<dl class="feit"><div><dt>Waarde</dt><dd class="num">'+m(s.waarde)+'</dd></div><div><dt>Fit</dt><dd class="num">'+s.fit+'%</dd></div>'+(s.geel?'<div><dt>Gele kaarten</dt><dd class="num">'+s.geel+' van '+R.geelSchorsing+'</dd></div>':'')+(s.jeugd?'<div><dt>Talent, groeit tot</dt><dd class="num">'+s.pot+'</dd></div>':'')+(s.huur?'<div><dt>Gehuurd tot</dt><dd>'+dag(s.huur.tot)+'</dd></div>':'')+'</dl>';
  if(s.huur)h+=no?'<p class="spaar">'+no.charAt(0).toUpperCase()+no.slice(1)+'.</p>':ui.zeker==='terug'?zeker('<b>'+esc(s.naam)+' terugsturen naar '+esc(s.huur.club)+'?</b> Je krijgt geen munten terug.','Ja, stuur terug','terugja',s.id):'<div class="knoppen"><button type="button" class="t-knop" data-a="terug">Stuur eerder terug naar '+esc(s.huur.club)+'</button></div>';
  else if(!open())h+='<p class="spaar">Verkopen kan weer als de markt open is. Hij levert dan ongeveer '+m(z)+' munten op.</p>';
  else if(no)h+='<p class="spaar">Verkopen kan niet: '+no+'.</p>';
  else{h+='<div class="vkgev"><h4>Als je hem verkoopt</h4><ul><li>'+ic('munten',20,'')+'<span>Je krijgt <b class="num">'+m(z)+' munten</b> en hebt er dan '+m(c.munten+z)+'.</span></li><li>'+ic('shirt',20,'')+'<span>'+(n?elfZin(n):'Je elftal blijft gelijk.')+'</span></li>'+(s.jeugd&&s.kw<s.pot?'<li>'+ic('talent',20,'')+'<span>Hij kan nog groeien tot '+s.pot+'.</span></li>':'')+'</ul></div>'+(ui.zeker==='verkoop'?zeker('<b>'+esc(s.naam)+' verkopen voor '+m(z)+' munten?</b> Een andere club kan hem dan kopen.','Ja, verkoop voor '+m(z),'verkoopja',s.id):'<div class="knoppen"><button type="button" class="t-knop vol" data-a="verkoop">Verkoop voor '+m(z)+'</button></div>')}
  return h+cijfers(s)+'<p class="spk"><button type="button" class="link" data-spkaart="'+esc(s.id)+'" data-spbron="eigen">Hele spelerskaart</button></p>'}
function kaartIn(s){if(s.soort==='eigen')return eigenKaart(s);var i=ui.dplek!=null&&r.plekken[ui.dplek].pos===s.pos?ui.dplek:r.per[s.pos].plek,act=s.soort==='vs'?vsForm(s):koopDeel(s,i,false),vraag=s.soort==='vs',f=ui.vs[s.id],
    bod=vraag?'Jouw bod':s.soort==='veiling'||s.soort==='pupil'?'Jouw bod':'',dicht=vraag&&!/id="tmVsbed"|vsstuur/.test(act),
    prijs=vraag?(f?vsGrens(s).b:0):s.soort==='veiling'?+(ui.bod[s.id]||s.minimum):s.soort==='pupil'?+(ui.bod[s.id]||s.start):s.prijs;
  if(s.soort==='veiling'&&c.munten<s.minimum)bod='Laagste bod';if(s.soort==='pupil'&&c.munten<s.start)bod='Laagste bod';
  ui.gv=function(p){return gevolg(s,i,p,{bod:bod,elf:dicht||s.jij||s.mijn||p<=0||!vraag&&geenPlek(s)})};
  return '<h3 class="sr">'+esc(s.naam)+'</h3>'+duel(s,i,{hand:vraag?'andere club':s.soort==='veiling'?'veiling':s.soort==='pupil'?'groeit tot '+s.pot:s.jeugd?'talent, tot '+s.pot:s.soort==='legende'?'legende':'te koop',klein:true})+ui.gv(prijs)+rolZin(s,i)+kortZin(s)+'<div class="act">'+act+'</div>'+(s.jeugd?'<p class="fijn">Een talent groeit als hij speelt: een punt per '+R.jeugdGroeiPer+' wedstrijden.</p>':'')+cijfers(s)}
function dialoog(){var D=$('tmDlg');if(!ui.dlg){if(D.open)D.close();D.innerHTML='';return}
  var s=vind(ui.dlg),h;if(ui.net===ui.dlg&&sp(ui.net))h='<h3 class="sr">Gekocht</h3>'+welkom(sp(ui.net));
  else if(!s){ui.dlg=null;return dialoog()}
  else h=kaartIn(s);
  var sc=D.querySelector('.dr'),y=sc&&D.dataset.id===ui.dlg?sc.scrollTop:0;D.dataset.id=ui.dlg;
  D.innerHTML='<div class="dk"><button type="button" class="sluit" data-a="sluit" aria-label="Sluiten">'+ic('kruis',20)+'</button></div><div class="dr">'+h+'</div>';D.setAttribute('aria-label',s?s.naam:'Speler');if(!D.open)D.showModal();D.querySelector('.dr').scrollTop=y}

/* ---------- tekenen ---------- */
function sleutel(e){if(!e||e===document.body||!e.closest('.tm'))return'';return e.id?'#'+CSS.escape(e.id):e.dataset&&e.dataset.fk?'[data-fk="'+e.dataset.fk+'"]':e.dataset&&e.dataset.a?'[data-a="'+e.dataset.a+'"]'+(e.dataset.v?'[data-v="'+CSS.escape(e.dataset.v)+'"]':'')+(e.dataset.n?'[data-n="'+CSS.escape(e.dataset.n)+'"]':''):e.form&&e.form.dataset.f?'[data-f="'+e.form.dataset.f+'"][data-v="'+CSS.escape(e.form.dataset.v)+'"] .t-knop.vol':''}
function klok(){var e=$('tmKlok');if(e)e.textContent=nog(+e.dataset.t)}
/* welke munten liggen vast, en wanneer komen ze terug: bij een tik op je munten in de kop */
function vastVak(){var l=[],b=c.biedt||{},p=d.liga.pupil,va=vast();Object.keys(b).forEach(function(k){var geheim=/^[PT]/.test(k),v=geheim?(p&&'P'+p.week===k?p:null):d.markt.veilingen.filter(function(x){return x.id===k})[0];l.push([v?v.naam:'Een speler',geheim?'geheim bod':'bod in de veiling',b[k]])});
  d.vs.uit.forEach(function(x){l.push([x.speler.naam,(x.status==='akkoord'?'afgesproken met ':'voorstel aan ')+x.naarNaam,x.status==='akkoord'?x.tegen:x.bedrag])});
  return '<div class="vastv" role="region" aria-label="Munten die vastliggen"><b>'+m(va)+' munten liggen vast</b><p>Je kunt ze nu niet uitgeven. Win je niet, of zegt de andere club nee? Dan krijg je ze terug.</p><ul>'+l.map(function(x){return '<li><span><b>'+esc(x[0])+'</b><small>'+esc(x[1])+'</small></span><b class="num">'+m(x[2])+'</b></li>'}).join('')+'</ul><button type="button" class="link" data-uitleg="munten">Zo verdien je munten</button></div>'}
function vastWeg(){var e=$('tmVast');if(e)e.remove()}
function vastToon(){if($('tmVast'))return vastWeg();var e=document.createElement('div'),k=document.querySelector('#cbBalk .cb-munt');pak();e.id='tmVast';e.className='tm tm-vast';e.innerHTML=vastVak();$('cbBalk').appendChild(e);
  var a=k.getBoundingClientRect(),b=$('cbBalk').getBoundingClientRect();e.style.top=a.bottom-b.top+6+'px';e.style.left=Math.max(0,Math.min(a.left-b.left,b.width-e.offsetWidth))+'px'}
function schil(){var el=$('cb-transfers');if($('tmIn'))return;el.innerHTML='<div class="tm"><div id="tmIn"></div><dialog id="tmDlg"></dialog><p id="tmMeld" role="status"></p><p id="tmZeg" class="sr" role="status"></p></div>'}
function teken(){schil();pak();
  if(!K.marktLijst&&!bezigM&&!misM)ververs(0);if(!bezigV&&(!K.vsData||vsAnders()))haalVs();
  var ouds=verouderd();if(ui.plek<0||ui.wacht&&!d.markt.laadt)beginPlek();
  var act=document.activeElement,f=sleutel(act),van=null,tot=null;if(f&&/^(text|search)$/.test(act.type||'')){van=act.selectionStart;tot=act.selectionEnd}
  var s=stand(),v0=d.vs,n1=overb().length,n2=c.bod&&open()&&sp(c.bod.id)?1:0,n3=v0.in.filter(function(x){return x.status==='open'&&sp(x.speler.id)}).length+v0.uit.filter(function(x){return x.status==='tegen'}).length;
  var tab=function(k,t,n,w){return '<button type="button" role="tab" id="tm-'+k+'" aria-controls="tmPaneel" aria-selected="'+(ui.tab===k)+'" tabindex="'+(ui.tab===k?0:-1)+'" data-a="tab" data-v="'+k+'">'+t+(n?'<i aria-label="'+w+'">'+n+'</i>':'')+'</button>'};
  $('tmIn').innerHTML='<header class="nu '+s.klas+'"><div class="st"><h2><i></i>'+s.kop+'</h2><p>'+s.sub+'</p></div>'+(s.klok>nu()?'<p class="klk'+(/^sluit/.test(s.klokt)?'':' over')+'"><span>'+s.klokt+'</span><b class="num" id="tmKlok" data-t="'+s.klok+'">'+nog(s.klok)+'</b></p>':'')+'<div class="tabs" role="tablist" aria-label="Transfers">'+tab('kopen','Kopen',n1,'overboden')+tab('selectie','Mijn selectie',n2,'een bod')+tab('andere','Andere clubs',n3,'voorstellen die op jou wachten')+'</div></header><div id="tmPaneel" role="tabpanel" aria-labelledby="tm-'+ui.tab+'">'+(ui.tab==='kopen'?kopen():ui.tab==='selectie'?selectie():andere())+'</div>';
  var D=$('tmDlg'),was=D.open;if(ui.dlg&&!was)ui.van=f;dialoog();if(was&&!ui.dlg&&ui.van){f=ui.van;ui.van=''}
  if(wacht)wachtUi();if(ouds)meld(ouds);
  /* een vraag of een venster dat net verscheen of net weg is: zie tevroeg */
  var vr=ui.zeker||(ui.ant.id?'ant'+ui.ant.id+ui.ant.w:'')||(ui.net?'net'+ui.net:'');vr+='|'+(ui.dlg||'');if(vr!==ui.vr){ui.vr=vr;ui.vrT=Date.now()}
  var bak=ui.dlg?D:$('tmIn'),ja=ui.zeker&&bak.querySelector('[data-vraag]');
  if(ja&&ui.zk!==ui.zeker){ui.vraagVan=f;K.melding('');ja.focus({preventScroll:true});inBeeld(ja.closest('.zeker'))}ui.zk=ui.zeker;
  if(ui.naar){var g=bak.querySelector(ui.naar);ui.naar='';if(g){if(g.tabIndex<0)g.tabIndex=-1;g.focus({preventScroll:true});inBeeld(g);return}}
  if(f&&(document.activeElement===document.body||!document.activeElement)){var e=bak.querySelector(f);if(e){e.focus({preventScroll:true});if(van!=null&&e.setSelectionRange)try{e.setSelectionRange(van,tot)}catch(x){}}}}
/* in beeld, onder de menubalk en boven de knoppen onderaan */
function inBeeld(e){var a=e.getBoundingClientRect();if(a.top<80||a.bottom>innerHeight-80)e.scrollIntoView({block:'nearest'})}
/* een korte melding. Staat er een venster open, dan daarin: anders zit hij erachter */
var mt;function meld(t){if(!ui.dlg||!$('tmDlg').open)return K.melding(t);var e=$('tmMeld');$('tmDlg').appendChild(e);e.textContent=t;e.classList.add('aan');clearTimeout(mt);mt=setTimeout(function(){e.classList.remove('aan')},4200)}
function zeg(t){var e=$('tmZeg');if(e)e.textContent=t}
function smal(){return innerWidth<=960}
function naar(el){el=typeof el==='string'?$(el):el;if(el)el.scrollIntoView({block:'start',behavior:K.rustig()?'auto':'smooth'})}

/* ---------- wat er gebeurt ---------- */
function vsIn(v){return d.vs.in.filter(function(y){return y.id===v})[0]||{speler:{}}}
function vsUit(v){return d.vs.uit.filter(function(y){return y.id===v})[0]||{speler:{}}}
/* de vraag kan niet meer doorgaan: weg ermee, en zeggen waarom */
var WEG='Deze speler is net weg. Een andere club was eerder.';
function anders(t){ui.zeker=null;ui.naar=ui.vraagVan||'';teken();meld(t)}
/* veranderde er iets terwijl de vraag openstond (een hoger bod, een andere prijs, de speler is weg)? Dan klopt de vraag niet meer. Geeft de zin die dat zegt */
function verouderd(){var z=ui.zeker||'',t='',x,s,b;d.markt.veilingen.forEach(function(v){b=+ui.bod[v.id];if(vKlaar(v)||v.jij)return;x=z==='bied'+v.id;
    if(x&&(b||0)<v.minimum){t=v.doorNaam+' bood net meer. '+(v.minimum>c.munten?'Bied je mee, dan mis je '+m(v.minimum-c.munten)+' munten.':'Bied nu minstens '+m(v.minimum)+' munten.');delete ui.bod[v.id];ui.zeker=null}
    else if(b&&b<v.minimum&&document.activeElement!==$('tmBod'+v.id))delete ui.bod[v.id]});
  if(/^koop/.test(z)&&!bezig&&!d.markt.laadt){s=vind(z.slice(4));if(!s||s.prijs!==ui.zegd){ui.zeker=null;t=!s?(open()?WEG:''):'De prijs van '+s.naam+' is nu '+m(s.prijs)+' munten.'}}
  if(t)ui.naar=ui.vraagVan||'';return t}
function veil(v){return d.markt.veilingen.filter(function(y){return y.id===v})[0]}
var A={
 tab:function(v){ui.tab=v;ui.zeker=null;ui.dlg=null;ui.net=null;ui.ant={};teken();if(smal()&&$('tmIn').getBoundingClientRect().top<0)naar('cb-transfers')},
 plek:function(v){kies(+v);teken();if(smal())naar('tmVak')},
 stap:function(){var b=beste();if(b){kies(b.plek);ui.kand=b.s.id}teken();if(smal())naar('tmVak')},
 kand:function(v){if(smal()){ui.dplek=ui.plek;return A.speler(v,1)}ui.kand=v;ui.zeker=null;teken()},
 ruil:function(v,n){kies(+v);ui.kand=n;teken()},
 speler:function(v,houd){if(houd!==1)ui.dplek=null;ui.zeker=null;ui.net=null;var s=vind(v);if(!smal()&&s&&s.soort!=='eigen'&&(ui.tab==='andere'||ui.tab==='kopen'&&ui.deel!=='elftal')){ui.sel[kd()]=v;teken();zeg(s.naam+', kwaliteit '+s.kw+'. De vergelijking staat naast de lijst.');return}ui.dlg=v;teken()},
 deel:function(v){ui.deel=v;ui.zeker=null;ui.net=null;ui.dplek=null;teken()},
 naarbod:function(v){ui.dplek=null;ui.zeker=null;ui.net=null;if(smal()){ui.dlg=v;return teken()}ui.deel='veiling';ui.sel.veiling=v;teken();var k=$('tmIn').querySelector('.t-rij[data-v="'+CSS.escape(v)+'"]');if(k)k.focus({preventScroll:true})},
 legende:function(){ui.tab='kopen';A.deel('veiling')},naarplan:function(){ui.tab='kopen';A.deel('elftal')},
 meer:function(v){ui.meer[v]=!ui.meer[v];teken()},loopt:function(){ui.loopt=!(ui.loopt==null?!smal():ui.loopt);teken()},groep:function(){ui.basisOp=!ui.basisOp;teken()},
 sluit:function(){ui.dlg=null;ui.zeker=null;ui.net=null;teken()},
 toch:function(){ui.naar=ui.ant.id?'[data-a="ant"][data-v="'+ui.ant.id+'"]':ui.vraagVan;ui.zeker=null;ui.ant={};teken()},
 opnieuw:function(){misM=misV=false;VSA={};if(!VS)K.vsData=null;ververs(0);if(ui.div)haalDiv(ui.div);teken()},
 lijst:function(v){ui.filter=v;ui.alle=false;ui.deel='lijst';ui.sel.lijst=null;teken();if(smal())naar('tmPaneel')},filter:function(v){ui.filter=v;teken()},alle:function(){ui.alle=true;teken()},allevs:function(){ui.alleVs=true;teken()},lijn:function(v){ui.lijn=v;ui.alleVs=false;teken()},
 volg:function(v){var aan=!volgt(v),s=d.markt.spelers.filter(function(x){return x.id===v})[0];if(aan&&!s)return;if(aan&&(c.volg||[]).length>=R.volgMax)return meld('Je volglijst is vol: hoogstens '+R.volgMax+' spelers.');
   doe('/volg',{speler:s?{id:s.id,naam:s.naam,pos:s.pos,kw:s.kw,prijs:s.prijs}:{id:v},aan:aan},function(){teken();meld(aan?'Je volgt '+s.naam+'.':'Van je volglijst gehaald.')},{kaal:1})},
 koop:function(v){var s=vind(v);if(!s)return anders(WEG);ui.zeker='koop'+v;ui.zegd=s.prijs;teken()},
 koopja:function(v){if(bezig)return;var s=vind(v),nee=s&&(s.soort==='markt'?koopNee(s):r.vol?'vol':s.prijs>c.munten?'munten':'');if(!s)return anders(open()?WEG:'De markt is net gesloten. Er is niets gekocht.');if(nee)return anders(nee==='vol'?volZin():nee==='munten'?'Je hebt niet genoeg munten.':nee==='wacht'?'Kopen kan vanaf '+kv().uur+' uur.':'De markt is net gesloten. Er is niets gekocht.');var leg=s.soort==='legende';
   doe(leg?'/legende':'/koop',leg?{id:v}:{id:v,prijs:s.prijs},function(){ui.net=v;teken();var h=(ui.dlg?$('tmDlg'):$('tmIn')).querySelector('.welkom h3');if(h)h.focus({preventScroll:true});if(smal()&&!ui.dlg)naar($('tmIn').querySelector('.vak'))},{mis:function(){ui.kand=null}})},
 basis:function(v,n){var x=r.elfKw,k0=c.achter&&c.achter.korting,b=c.basis.slice();b[+n]=v;
   doe('/opstelling',{formatie:c.formatie,basis:b},function(){var kw=k0&&!(c.achter&&c.achter.korting),s=sp(v);ui.dlg=null;ui.net=null;ui.kand=null;var be=beste();ui.plek=be?be.plek:+n;ui.vers='<b>'+esc(s.naam)+' staat in de basis.</b> Je elftal ging van '+k1(x)+' naar <b>'+k1(r.elfKw)+'</b>.'+(kw?' Je loopt niet meer achter, dus de korting is gestopt.':'');teken();zeg(s.naam+' staat in de basis.');if(smal())naar('tmPaneel');var k=$('tmIn').querySelector('.pk[data-v="'+n+'"]')||$('tmIn').querySelector('.t-rij[aria-pressed=true]');if(k)k.focus({preventScroll:true});if(k)k.classList.add('verse')})},
 klaar:function(){ui.net=null;ui.dlg=null;ui.kand=null;var b=beste();if(b)ui.plek=b.plek;teken();var k=$('tmIn').querySelector('.pk[aria-pressed=true],.t-rij[aria-pressed=true]');if(k)k.focus({preventScroll:true});if(smal()&&ui.tab==='kopen')naar('tmPaneel')},
 snel:function(v,n){ui.bod[v]=+n;teken()},
 biedja:function(v){if(bezig)return;var x=veil(v);if(!x||vKlaar(x))return anders('Deze veiling is voorbij.');var b=Math.round(+(ui.bod[v]||x.minimum));if(x.jij)return anders('Jij biedt al het hoogst.');if(b<x.minimum)return teken();if(b>c.munten)return anders('Zoveel munten heb je niet.');doe('/bied',{veiling:v,bedrag:b},function(){delete ui.bod[v];x.jij=x.jijBood=true;x.bod=b;x.doorNaam=c.naam;ui.naar='.vst';teken();meld('Jij biedt nu het hoogst op '+x.naam+'.')},{mis:function(){delete ui.bod[v]}})},
 pupilja:function(v){if(bezig)return;var p=d.liga.pupil;if(!p||p.klaar||nu()>=p.eind)return anders('Bieden kan niet meer.');var b=Math.round(+(ui.bod[v]||p.start));if(b>c.munten||b<p.start)return anders('Bied tussen '+m(p.start)+' en '+m(c.munten)+' munten.');doe('/pupil-bied',{bedrag:b},function(){delete ui.bod[v];if(K.liga.pupil&&!K.liga.pupil.mijn)K.liga.pupil.mijn=b;ui.naar='.vst';teken();meld('Je geheime bod is binnen.')},{kaal:1})},
 verkoop:function(){ui.zeker='verkoop';teken()},terug:function(){ui.zeker='terug';teken()},
 verkoopja:function(v){var s=sp(v),z=r.verkoop(s);doe('/verkoop',{id:v},function(){ui.dlg=null;ui.naar='#tmBank';teken();meld(s.naam+' is verkocht. Je krijgt '+m(z)+' munten.')})},
 terugja:function(v){var s=sp(v);doe('/huur-terug',{id:v},function(){K.vsData=null;ui.dlg=null;ui.naar='#tmBank';teken();meld(s.naam+' is terug bij '+s.huur.club+'.')})},
 bot:function(){ui.zeker='bot'+c.bod.id+c.bod.prijs;teken()},botja:function(){var b=c.bod;if(!b)return anders('Dit bod is er niet meer.');doe('/bod',{ja:true,id:b.id,prijs:b.prijs},function(){ui.naar='#tmBank';teken();meld(b.naam+' gaat naar '+b.club+'. Je krijgt '+m(b.prijs)+' munten.')})},
 botneez:function(){ui.zeker='botnee'+c.bod.id+c.bod.prijs;teken()},botnee:function(){var b=c.bod;if(!b)return anders('Dit bod is er niet meer.');doe('/bod',{ja:false,id:b.id,prijs:b.prijs},function(){ui.naar='#tmBank';teken();meld('Je weigert het bod van '+b.club+'.')},{kaal:1})},
 doel:function(v){ui.doel[ui.plek]+=+v;teken();planLater()},
 plan:function(){clearTimeout(planT);planStuur(ui.plek,ui.doel[ui.plek],true)},
 planweg:function(){clearTimeout(planT);doe('/transferplan',{weg:1},function(){teken();meld('Je plan is weggehaald.')},{kaal:1})},
 soort:function(v,n){ui.vs[v].soort=n;ui.vs[v].bedrag=0;teken()},dagen:function(v,n){ui.vs[v].dagen=+n;ui.vs[v].bedrag=0;teken()},
 ujz:function(v){ui.zeker='uj'+v;ui.ant={};teken()},vszeker:function(v){ui.zeker='vs'+v;ui.ant={};teken()},uitneez:function(v){ui.zeker='un'+v;ui.ant={};teken()},
 ant:function(v,n){ui.ant={id:v,w:n};ui.zeker=null;teken()},
 vsja:function(v){var x=vsIn(v);doe('/voorstel-antwoord',{vs:v,keuze:'ja'},function(){ui.naar='#tmZet';teken();meld(x.speler.naam+' gaat naar '+x.vanNaam+'. Je krijgt '+m(x.bedrag)+' munten.')})},
 uitja:function(v){var x=vsUit(v);doe('/voorstel-antwoord',{vs:v,keuze:'ja'},function(){ui.naar='#tmZet';teken();meld('Afgesproken met '+x.naarNaam+'.')},{kaal:1})},
 uitnee:function(v){var x=vsUit(v);doe('/voorstel-antwoord',{vs:v,keuze:'nee'},function(){ui.naar='#tmZet';teken();meld('Je krijgt je '+m(x.bedrag)+' munten terug.')},{kaal:1})},
 vsstuur:function(v){if(bezig)return;var s=vsVind(v),f=ui.vs[v];if(!s)return anders('Deze speler speelt niet meer bij die club.');if(f.bedrag>c.munten)return anders('Zoveel munten heb je niet.');doe('/voorstel',{naar:s.clubId,speler:v,soort:f.soort,dagen:f.dagen,bedrag:f.bedrag,zin:f.zin||''},function(){delete ui.vs[v];ui.dlg=null;ui.tab='andere';ui.loopt=true;ui.naar='#tmZet';teken();meld('Je voorstel is verstuurd naar '+s.clubNaam+'.')},{kaal:1})},
 weg:function(v){ui.dlg=null;ui.zeker=null;if($('tmDlg').open)$('tmDlg').close();K.naar(v)}
};
/* het plan gaat naar de server: meteen met de knop, en een tel nadat je de schuif van je plan loslaat */
var planT=0;
function planStuur(plek,kw,zelf){if(bezig)return planLater();doe('/transferplan',{plek:plek,kw:kw},function(){if(zelf||!schuiftNu())teken();else schuift();if(zelf)zeg('Je plan is bewaard.')},{kaal:1})}
function planLater(){clearTimeout(planT);if(!plan||plan.plek!==ui.plek)return;var p=ui.plek;planT=setTimeout(function(){if(ui.doel[p]!==(plan&&plan.kw))planStuur(p,ui.doel[p])},900)}
function schuiftNu(){return document.activeElement&&document.activeElement.id==='tmDoel'}
var F={
 bied:function(v){var x=veil(v);if(!x)return;var b=Math.round(+(ui.bod[v]||x.minimum));if(!(b>=x.minimum))return meld('Bied minstens '+m(x.minimum)+' munten.');if(b>c.munten)return meld('Zoveel munten heb je niet.');if(x.jij)return anders('Jij biedt al het hoogst.');ui.bod[v]=b;ui.zeker='bied'+v;teken()},
 pupil:function(v){var p=d.liga.pupil,b=Math.round(+(ui.bod[v]||p.start));if(!(b>=p.start&&b<=c.munten))return meld('Bied tussen '+m(p.start)+' en '+m(c.munten)+' munten.');ui.bod[v]=b;ui.zeker='pupil';teken()},
 vs:function(v){if(!$('tmVsbed'))return;var b=Math.round(+$('tmVsbed').value);if(b>c.munten)return meld('Zoveel munten heb je niet.');ui.vs[v].bedrag=b;ui.zeker='vsn'+v;teken()},
 ant:function(v){var x=vsIn(v),w=ui.ant.w,b=0,o={vs:v,keuze:w};if(ui.ant.z)o.zin=ui.ant.z;if(w==='tegen'){b=Math.round(+$('tmTegen').value);if(b===x.bedrag)return meld('Dat is hetzelfde bedrag. Kies een andere prijs of zeg ja.');o.bedrag=b}
   doe('/voorstel-antwoord',o,function(){ui.ant={};ui.naar='#tmZet';teken();meld(w==='tegen'?'Je tegenbod is verstuurd naar '+x.vanNaam+'.':'Je zegt nee tegen '+x.vanNaam+'.')},{kaal:1})}
};
var EL=$('cb-transfers');
/* een dubbeltik: de knop Ja verschijnt op een telefoon precies onder je vinger. Alles in het vak met de vraag (en wat er na het antwoord voor in de plaats
   komt) doet daarom de eerste 600 ms niets. Ook de rand om het venster niet: anders sluit de tweede tik het */
var RUST=600,GEVOLG=/^(koopja|biedja|pupilja|verkoopja|terugja|botja|botnee|vsja|uitja|uitnee|vsstuur|basis|klaar|toch)$/;
function tevroeg(b){return Date.now()-(ui.vrT||0)<RUST&&!!(!b||GEVOLG.test(b.dataset.a||'')||b.closest('.zeker,.antf,.welkom'))}
EL.addEventListener('click',function(e){if(!$('tmIn'))return;var b=e.target.closest('[data-a]');if(b&&(b.getAttribute('aria-disabled')==='true'||tevroeg(b))||e.target===$('tmDlg')&&tevroeg(null))return;if(b&&!b.disabled){if(b.dataset.a!=='basis')ui.vers='';A[b.dataset.a](b.dataset.v,b.dataset.n);return}if(e.target===$('tmDlg'))A.sluit()});
EL.addEventListener('submit',function(e){var f=e.target;if(F[f.dataset.f]){e.preventDefault();if(bezig||f.dataset.f==='ant'&&tevroeg(f))return;F[f.dataset.f](f.dataset.v)}});
EL.addEventListener('input',function(e){var t=e.target;if(t.id==='tmZoek'){ui.zoek=t.value;ui.alle=!!t.value;kaartVers();$('tmLijst').innerHTML=markt()}else if(t.id==='tmDoel'){ui.doel[ui.plek]=+t.value;schuift();planLater()}
 else if(t.dataset.bod||t.id==='tmVsbed'){var v=t.dataset.bod||t.form.dataset.v,n=+t.value||0,ok=n>=+t.min&&n<=+t.max;if(t.dataset.bod)ui.bod[v]=t.value;else ui.vs[v].bedrag=n;t.form.querySelector('[data-na]').textContent=n>c.munten?'Zoveel munten heb je niet.':n<+t.min?'Bied minstens '+m(+t.min)+'.':ok?'':'Bied hoogstens '+m(+t.max)+'.';if(t.dataset.bod){t.parentNode.querySelector('.t-knop').textContent='Bied '+m(n);t.form.querySelectorAll('.snel button').forEach(function(k){k.setAttribute('aria-pressed',+k.dataset.n===n)})}var g=t.closest('.dr,.t-kaart').querySelector('.gevolg');if(g)g.outerHTML=ui.gv(n);var wz=t.form.querySelector('[data-w]');if(wz)wz.innerHTML=waardZin(n,+wz.dataset.w)}else if(t.id==='tmVszin')ui.vs[t.form.dataset.v].zin=t.value;else if(t.id==='tmTegen')ui.ant.b=t.value;else if(t.id==='tmAntzin')ui.ant.z=t.value});
EL.addEventListener('change',function(e){var t=e.target;if(t.id==='tmSort'){ui.sort=t.value;K.ls('cb-marktsort',ui.sort);teken()}else if(t.id==='tmBetaal'){ui.betaal=t.checked;K.ls('cb-marktbetaal',ui.betaal?'1':'0');teken()}else if(t.id==='tmReken'){ui.reken=t.checked;teken()}else if(t.id==='tmVsdiv'){ui.div=+t.value===d.vs.div?0:+t.value;ui.club='';ui.alleVs=false;if(ui.div&&!VSA[ui.div])haalDiv(ui.div);teken()}else if(t.id==='tmDoel')teken();else if(t.id==='tmVsclub'){ui.club=t.value;ui.alleVs=false;teken()}});
EL.addEventListener('keydown',function(e){var t=e.target;if(t.getAttribute&&t.getAttribute('role')==='tab'&&/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)){var l=['kopen','selectie','andere'],i=l.indexOf(ui.tab);i=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;e.preventDefault();A.tab(l[i]);$('tm-'+l[i]).focus()}});
EL.addEventListener('cancel',function(e){if(e.target===$('tmDlg')){e.preventDefault();A.sluit()}},true);
/* je munten in de kop: liggen er munten vast, dan zie je op dit scherm waar */
document.addEventListener('click',function(e){if(!e.target.closest)return;var k=e.target.closest('#cbBalk .cb-munt');if(k&&K.scherm==='transfers'&&$('tmIn')&&c&&vast()){e.stopPropagation();e.preventDefault();return vastToon()}if(!e.target.closest('#tmVast')||e.target.closest('[data-uitleg]'))setTimeout(vastWeg,0)},true);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&$('tmVast')){vastWeg();var k=document.querySelector('#cbBalk .cb-munt');if(k)k.focus()}});
matchMedia('(max-width:960px)').addEventListener('change',function(){if(K.scherm!=='transfers'||!d||!$('tmIn'))return;if(!smal()&&ui.dlg&&(vind(ui.dlg)||{}).soort!=='eigen')ui.dlg=null;teken()});
/* de klok: gaat de markt dicht of open, valt de hamer of begint het koopmoment, dan verandert het scherm vanzelf. Niet iedereen vraagt het tegelijk */
var wasKv,keer={};
function eens(k,n){keer[k]=(keer[k]||0)+1;return keer[k]<=(n||1)}
setInterval(function(){if(!d||K.scherm!=='transfers'||!$('tmIn')||document.visibilityState!=='visible')return;
  var v=d.liga.venster,t=nu(),k=!!kv(),weer=wasKv!==undefined&&wasKv!==k,laat=1500+Math.random()*5000;wasKv=k;
  if(v.open&&v.dicht&&t>=v.dicht&&eens('d'+v.dicht,5)){K.liga.open=false;K.liga.venster=Object.assign({},K.liga.venster,{open:false,opent:0,verleng:false,even:true});ui.zeker=null;weer=true;ververs(laat)}
  else if(!v.open&&v.opent&&t>=v.opent&&eens('o'+v.opent+Math.floor((t-v.opent)/15000),1)&&t-v.opent<12e4)ververs(laat);
  d.markt.veilingen.forEach(function(x){if(!x.klaar&&t>=x.eind&&eens('v'+x.id+x.eind)){if(ui.zeker==='bied'+x.id)ui.zeker=null;weer=true;ververs(laat)}});
  if(d.liga.pupil&&!d.liga.pupil.klaar&&t>=d.liga.pupil.eind&&eens('p'+d.liga.pupil.eind)){if(ui.zeker==='pupil')ui.zeker=null;weer=true}
  if(weer)teken();else klok()},1000);
/* zijn de spelers er nog niet, dan kiest hij opnieuw zodra ze binnen zijn (ui.wacht), tenzij je zelf al een plek koos */
function beginPlek(){ui.wacht=open()&&d.markt.laadt;var b=beste();ui.plek=!open()&&plan?plan.plek:b?b.plek:zwakste()}
window.CBTRANS={teken:function(extra){var vers=false;   /* bij binnenkomst: de oude voorstellen blijven staan tot de nieuwe er zijn */
  if(extra!=='stil'){var o=ui;ui=nieuw();ui.vs=o.vs;ui.bod=o.bod;ui.tab=/^(selectie|andere)$/.test(extra)?extra:'kopen';misM=misV=false;if(K.vsData)vers=true}
  teken();if(vers)haalVs()},
  /* voor server/test-clubbaas-transfers.mjs */
  proef:{ui:function(){return ui},d:function(){return d},r:function(){return r},A:A,F:F,naVerkoop:naVerkoop,vsGrens:vsGrens,beste:function(){return beste()},prijsVoor:prijsVoor}};
})();
