---
title: "Clubbaas v712: speelronde kan niet meer verschuiven door een late wekker"
author: LorenzoGreidanus
date: 2026-12-15
branch: Live-branch
touches:
  - server/clubbaas.js
  - sw.js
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
- Cause of the skipped 15 Dec 12:00 round: GraphQL alarm history showed an alarm at 11:00 (push) and none at 12:00. A stand read between 11:59 and 12:00 ran werkRondes -> planExtra. speeldagenTot(nu) starts at nu + 60 s, so it counted today's round as gone, added an extra day (Wed 16 Dec) and reset the alarm with volgendAlarm(nu), which also looks from nu + 60 s. The alarm jumped past 12:00.
- openMomenten(nu) lists every due, unplayed moment in (nu - 3h, nu + 61 s]: competition days (not in lg.dagen, not holiday, no open playoff), beker days (not in lg.bekerDagen), kerst rounds and the troostfinale. volgendAlarm always takes the earliest open moment first; a missed one retries after 1 s, then every minute, for up to 3 hours.
- alarm() wraps the work in alarmWerk() with try/finally, so a new alarm is set even after an error.
- klokNakijken() runs at the start of ligaFetch (at most every 20 s): if a moment is open and the alarm is missing or later than it should be, it logs a warning and corrects the alarm.
- Local-only route /test/klok (POST, 404 unless hulp.lokaal) shows open, volgend, wekker and telt for a given nu and dagen.

## Tried and ruled out
- Workers observability telemetry API with the wrangler OAuth token: 403. Cloudflare GraphQL durableObjectsInvocationsAdaptiveGroups (filter type "alarm") does work for alarm history.
- Teambaas has no such gap: its alarm is only set at the end of its alarm and when none exists.

## Watch out
- Any code that counts days "from nu + 60000" can miss a round that starts within the next minute. Go through openMomenten or volgendAlarm, never set the liga alarm by hand.
- The temporary public route /api/clubbaas/klokstatus (v709) is still live; remove it after Thursday 17 Dec 12:00 is confirmed.
