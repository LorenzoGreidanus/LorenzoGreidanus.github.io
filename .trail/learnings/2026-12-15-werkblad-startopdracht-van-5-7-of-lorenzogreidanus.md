---
title: "Werkblad: startopdracht van 5, 7 of 10 minuten, op papier en op het bord"
author: LorenzoGreidanus
date: 2026-12-15
branch: Live-branch
touches:
  - leermiddelen/werkblad-word.js
  - leermiddelen/werkblad.html
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- Startopdracht (werkblad-start.js, STARTOPDRACHT): only for vragenbank-werkbladen (not SPELBLAD). Hidden select #start ('' / 5 / 7 / 10) with segment #startSeg; it hides #aantalVeld and shows the button #bord. The address keeps start=N.
- maak() draws 30 questions, then STARTOPDRACHT.kies keeps the prefix that fits min*60 - 45 seconds (at least 3). Seconds per question: mk 22 + option reading, omcirkel 30, kies 38, open 40, plus question reading (length/12, max 30), +10 for an image, +15 for an open sum in reken/wis. Vak ids are short (reken, wis, aard, ges, ned, eng).
- Paper: papier() adds a second section .blad.wb-voor.start.kopie (aria-hidden, hidden on screen) so print puts it twice on an A4 with a dashed "knippen" line. telBladzijden measures the first copy; above 480 px (half of 1017 minus the cut line) it removes the kopie and says so in #melding. The tab says "2 op een A4" when it fits.
- Board: STARTOPDRACHT.bord clones the rendered worksheet <ol> (so a samengesteld blad works too) and the answer <ol>, in a fullscreen <dialog> with a countdown (start/pause, +1 minute, answers toggle, short beep at 0).

## Tried and ruled out
- A fixed 60 s start and slower per-question times: rekenen 5 min gave only 3 questions.

## Watch out
- Most mk questions in aard/ges/ned are long; only short questions (sums) fit two per A4. That fallback is intended.
- werkblad-word.js and telBladzijden skip .kopie; any new code that walks .blad sections must too.
