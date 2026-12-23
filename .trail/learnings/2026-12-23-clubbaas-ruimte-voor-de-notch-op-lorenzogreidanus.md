---
title: "Clubbaas: ruimte voor de notch op de iPhone (v790)"
author: LorenzoGreidanus
date: 2026-12-23
touches:
  - leermiddelen/clubbaas-atelier.css
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
---

## Decided
- De maten --sat, --sab, --sal en --sar (env safe-area-inset) staan onderaan clubbaas.css. Alles wat bovenaan vastzit of het scherm vult, gebruikt die.
- body::before is een dichte strook achter de klok, zodat tekst er bij het schuiven niet doorheen loopt.
## Tried and ruled out
- De statusbalk op default zetten: wie de app al op zijn beginscherm heeft, houdt mogelijk de oude instelling.
## Watch out
- clubbaas-atelier.css, clubbaas-hype.css en clubbaas-boek.css laden later dan clubbaas.css en winnen bij gelijke selectors.
- Nabootsen: CDP Emulation.setSafeAreaInsetsOverride, met Network.setBypassServiceWorker, anders komt de oude opmaak uit de voorraad.
- Een nieuw schermvullend onderdeel moet --sat en --sab zelf gebruiken.
