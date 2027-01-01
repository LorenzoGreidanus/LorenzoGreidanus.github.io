/* De service worker van meneergreidanus.nl: maakt de leeromgeving
   installeerbaar en speelbaar zonder verbinding.

   Wat hij doet:
   - bij het installeren de kern van de leeromgeving alvast bewaren (de
     voorpagina, de stijl en de gedeelde scripts);
   - elk spel dat een keer geopend is bewaren, zodat het daarna ook zonder
     wifi start;
   - lettertypen, vlaggen en kaartgegevens uit de voorraad geven (die
     veranderen nooit);
   - de rest eerst aan het net vragen en alleen uit de voorraad geven als dat
     niet lukt, zodat een pagina en zijn scripts altijd van dezelfde versie
     zijn.

   Waarom niet andersom, want dat was het wel. Andersom is sneller, maar bij
   een nieuwe versie is de oude service worker nog de baas over die ene
   navigatie. Dan kwam de pagina uit de voorraad van gisteren terwijl een
   script dat nog nooit geopend was vers van het net kwam, en die twee passen
   niet op elkaar. Dat gebeurde op 21 september midden in een les.

   Wat hij niet aanraakt: de spelkamers en het klassement (/api/, /ws/, /q),
   want die moeten altijd live zijn. */
var VERSIE = "v833";
/* KERN en VAST horen bij een versie. VOORRAAD niet: daar staan de pagina's en
   scripts die van het net kwamen, en die worden bij elk bezoek ververst (eerst
   het net). Vroeger hoorde ook die bij een versie, en dan was na elke nieuwe
   versie alles wat een leerling ooit speelde weg: zonder wifi startte het
   niet meer, en het eerste bezoek was weer helemaal koud. */
var KERN = "kern-" + VERSIE, VAST = "vast-" + VERSIE, VOORRAAD = "voorraad";
/* hoe lang er op het net gewacht wordt voor de voorraad het overneemt */
var NETGEDULD = 3000;
var STARTSET = [
  "/leermiddelen/", "/leermiddelen/index.html", "/leermiddelen/mee.html", "/leermiddelen/basis.css", "/leermiddelen/thema.js",
  "/leermiddelen/strijd.js", "/leermiddelen/naamfilter.js", "/leermiddelen/adaptief.js", "/leermiddelen/klas.js", "/leermiddelen/categorie.js", "/leermiddelen/crisis-spel.js", "/leermiddelen/crisis-team.html", "/leermiddelen/spel.js", "/leermiddelen/nagekeken.js", "/leermiddelen/merk.js", "/leermiddelen/spel.css", "/leermiddelen/voorlezen.js", "/leermiddelen/geluid.js", "/leermiddelen/iconen.css", "/leermiddelen/cosmetica.js", "/leermiddelen/wapens.js", "/leermiddelen/avatar.js", "/leermiddelen/podium.js", "/leermiddelen/mijnwerker.html", "/leermiddelen/mijnwerker-motor.js", "/leermiddelen/teambaas.html", "/leermiddelen/teambaas.js", "/leermiddelen/teambaas-data.js", "/leermiddelen/teambaas-helm.js", "/leermiddelen/clubbaas.html", "/leermiddelen/clubbaas.js", "/leermiddelen/clubbaas-data.js", "/leermiddelen/clubbaas-tenue.js", "/leermiddelen/clubbaas-embleem.js", "/leermiddelen/clubbaas-iconen.js", "/leermiddelen/clubbaas-teken.js", "/leermiddelen/clubbaas-speler.js", "/leermiddelen/clubbaas-motor.js", "/leermiddelen/clubbaas-updates.html", "/leermiddelen/clubbaas-intro.js", "/leermiddelen/clubbaas-kern.css", "/leermiddelen/clubbaas.css", "/clubbaas.webmanifest", "/clubbaas-192.png", "/clubbaas.svg", "/leermiddelen/poortrace.html", "/leermiddelen/poortrace-motor.js", "/leermiddelen/poortrace-regels.js", "/leermiddelen/werkblad-dictee.js", "/leermiddelen/kaarttoren.html", "/leermiddelen/kaarttoren.css", "/leermiddelen/kaarttoren-motor.js", "/leermiddelen/kaarttoren-vakkaarten.js", "/leermiddelen/kaarttoren-figuren.js", "/leermiddelen/kaarttoren-scherm.js", "/leermiddelen/kaarttoren-decor.js", "/leermiddelen/verbinding.js", "/leermiddelen/rekenmanieren.js", "/leermiddelen/werkblad-manieren.js", "/leermiddelen/werkblad-route.js", "/leermiddelen/werkblad-driehoek.js", "/leermiddelen/spelthema.js", "/leermiddelen/profiel.js", "/leermiddelen/bank.js", "/fonts.css", "/manifest.json", "/vangnet.js"
];

/* (snel, stap 7) Staat alleen Clubbaas open, dan halen we alleen op wat Clubbaas nodig heeft en niet alle andere spellen. Een ander spel
   komt in de voorraad zodra het een keer geopend is. Clubbaas heeft de server nodig, dus de wedstrijdspeler hoort hier niet bij. */
var CLUBSET = [
  "/leermiddelen/clubbaas.html", "/leermiddelen/clubbaas.js", "/leermiddelen/clubbaas-data.js", "/leermiddelen/clubbaas-tenue.js", "/leermiddelen/clubbaas-embleem.js", "/leermiddelen/clubbaas-iconen.js", "/leermiddelen/clubbaas-teken.js", "/leermiddelen/clubbaas-kern.css", "/leermiddelen/clubbaas.css", "/clubbaas.webmanifest", "/clubbaas-192.png", "/clubbaas.svg",
  "/leermiddelen/thema.js", "/leermiddelen/profiel.js", "/leermiddelen/avatar.js", "/leermiddelen/geluid.js", "/leermiddelen/merk.js", "/fonts.css", "/manifest.json", "/vangnet.js"
];
function haal(c, u){
  /* de voorpagina heeft twee adressen: een keer ophalen, twee keer bewaren */
  if (u === "/leermiddelen/index.html") return Promise.resolve();
  /* een bestand dat even niet lukt mag de installatie niet tegenhouden */
  return fetch(u).then(function(r){
    if (!r || !r.ok) return;
    return Promise.all([u === "/leermiddelen/" ? c.put("/leermiddelen/index.html", r.clone()) : null, c.put(u, r)]);
  }).catch(function(){});
}
self.addEventListener("install", function(e){
  e.waitUntil(Promise.all([caches.open(KERN), self.clients.matchAll({ type: "window", includeUncontrolled: true }).catch(function(){ return []; })]).then(function(d){
    var alleenClub = d[1].length > 0 && d[1].every(function(w){ return /^\/leermiddelen\/clubbaas(-updates)?\.html$/.test(new URL(w.url).pathname); });
    return Promise.all((alleenClub ? CLUBSET : STARTSET).map(function(u){ return haal(d[0], u); }));
  }).then(function(){ return self.skipWaiting(); }));
});
/* wat niet opnieuw is opgehaald, verhuist van de vorige kern naar de nieuwe: anders verliest wie een nieuwe versie via Clubbaas krijgt
   zijn andere spellen zonder wifi. De bestanden van Clubbaas zelf niet: Clubbaas kan niet zonder server, en bij een traag net zou een oude
   motor of speler bij de nieuwe pagina terechtkomen */
function verhuis(namen){
  return caches.open(KERN).then(function(nieuw){
    return Promise.all(namen.filter(function(n){ return n !== KERN && n.indexOf("kern-") === 0; }).map(function(n){
      return caches.open(n).then(function(oud){
        return Promise.all(STARTSET.filter(function(u){ return u.indexOf("/leermiddelen/clubbaas") !== 0; }).map(function(u){
          return nieuw.match(u).then(function(r){ return r ? null : oud.match(u).then(function(o){ return o ? nieuw.put(u, o) : null; }); });
        }));
      });
    }));
  }).catch(function(){});
}

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(namen){
    return verhuis(namen).then(function(){ return Promise.all(namen.filter(function(n){ return n !== KERN && n !== VAST && n !== VOORRAAD; }).map(function(n){ return caches.delete(n); })); });
  }).then(function(){ return self.clients.claim(); }));
});

function nooitBewaren(url){
  return url.pathname.indexOf("/api/") === 0 || url.pathname.indexOf("/ws/") === 0 || url.pathname === "/q" || url.pathname.indexOf("/q/") === 0 ||
         url.pathname === "/sw.js" ||
         /\.(mp4|webm)$/i.test(url.pathname);   /* video komt in stukken van de server en hoort niet in de voorraad */
}
function vast(url){
  return /\.(woff2?|ttf|otf|png|jpg|jpeg|gif|webp|ico)$/i.test(url.pathname) || url.pathname.indexOf("/leermiddelen/vlaggen/") === 0 ||
         /\.json$/i.test(url.pathname) && url.pathname !== "/manifest.json";
}

/* Pushmeldingen (Clubbaas): de server stuurt { titel, tekst, tag, url }. Een tik op de melding opent de pagina,
   of haalt hem naar voren als hij al open staat. Alleen adressen op deze site. */
self.addEventListener("push", function(e){
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x){ d = {}; }
  var pad = typeof d.url === "string" && d.url.charAt(0) === "/" && d.url.charAt(1) !== "/" ? d.url : "/leermiddelen/clubbaas.html";
  e.waitUntil(self.registration.showNotification(String(d.titel || "Clubbaas").slice(0, 80), {
    body: String(d.tekst || "").slice(0, 200), icon: "/clubbaas-192.png", badge: "/clubbaas-192.png", tag: String(d.tag || "clubbaas").slice(0, 40), data: { pad: pad }
  }));
});
self.addEventListener("notificationclick", function(e){
  e.notification.close();
  var pad = (e.notification.data && e.notification.data.pad) || "/leermiddelen/clubbaas.html";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(lijst){
    for (var i = 0; i < lijst.length; i++){
      if (new URL(lijst[i].url).pathname === pad && lijst[i].focus) return lijst[i].focus();
    }
    return self.clients.openWindow(pad);
  }));
});
self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin || nooitBewaren(url)) return;

  /* wat nooit verandert: uit de voorraad, anders ophalen en bewaren */
  if (vast(url)){
    e.respondWith(caches.open(VAST).then(function(c){
      return c.match(req).then(function(r){
        return r || fetch(req).then(function(vers){ if (vers && vers.ok) c.put(req, vers.clone()); return vers; });
      });
    }));
    return;
  }

  /* Pagina's, stijl en scripts: eerst het net, en de voorraad is het vangnet.
     Zo horen een pagina en zijn scripts altijd bij dezelfde versie. Duurt het
     net te lang, dan komt de voorraad alsnog. */
  /* de voorraad bewaart op het adres zonder wat er achter het vraagteken staat: zo zoekt hij direct en loopt hij niet alles langs (ignoreSearch).
     Het net begint meteen, tijdens het zoeken */
  var sleutel = url.origin + url.pathname, net = fetch(req);
  net.catch(function(){});
  e.respondWith(caches.open(VOORRAAD).then(function(c){
    /* De kern wordt bij het installeren gevuld maar werd daarna nooit
       geraadpleegd, dus zonder verbinding startte de leeromgeving alsnog niet.
       Nu telt hij mee als vangnet. */
    var inVoorraad = true;
    return c.match(sleutel).then(function(r){
      inVoorraad = !!r;
      return r || caches.open(KERN).then(function(k){ return k.match(sleutel); });
    }).then(function(r){
      /* lang geleden bewaard met een vraagteken erbij: alleen dan alles langslopen */
      return r || c.match(req, { ignoreSearch: true });
    }).then(function(bewaard){
      var vanNet = net.then(function(r){
        if (r && r.ok){
          /* hetzelfde bestand staat er al: niet nog een keer wegschrijven */
          var merk = r.headers.get("etag");
          if (!inVoorraad || !merk || merk !== bewaard.headers.get("etag")) c.put(new Request(sleutel), r.clone());
          return r;
        }
        /* een foutmelding van de server is geen reden om een werkende pagina weg te gooien */
        return bewaard || r;
      });
      /* zonder voorraad is er niets om op terug te vallen: dan gewoon wachten */
      if (!bewaard) return vanNet;
      /* met voorraad: wie het eerst klaar is, met drie seconden geduld voor het net */
      return Promise.race([
        vanNet.catch(function(){ return bewaard; }),
        new Promise(function(klaar){ setTimeout(function(){ klaar(bewaard); }, NETGEDULD); })
      ]).then(function(r){
        /* ook als de voorraad won, wordt de verse versie alsnog bewaard */
        /* won de voorraad en heeft het net een andere versie, dan hoort de pagina dat: die werkt zich op een rustig moment bij */
        e.waitUntil(vanNet.then(function(vers){
          if (r !== bewaard || !vers || vers === bewaard || !vers.headers.get("etag") || vers.headers.get("etag") === bewaard.headers.get("etag")) return;
          return self.clients.get(e.resultingClientId || e.clientId).then(function(w){ if (w) w.postMessage({ oud: 1 }); });
        }).catch(function(){}));
        return r || bewaard;
      });
    });
  }));
});
