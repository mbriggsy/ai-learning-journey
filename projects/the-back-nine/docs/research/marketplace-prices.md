# Marketplace prices by county (note 26b)

Read first-hand 2026-12-21. The code: `src/engine/constants/marketplacePrices.ts` (the readers), `marketplacePrices.data.ts` beside it
(generated), `scripts/build-marketplace-prices.ts` (the yearly refresh), `quoteInPlanYear` in `src/engine/healthOverlay.ts`.

## What CMS's file says
- **The 2027 file is out.** QHP Landscape PY2027, individual market medical: data.healthcare.gov/datafile/py2027/individual_market_medical.zip,
  modified 2026-12-01, "current as of November 24, 2026". 90,939 plan rows, 2,019 counties, 29 states. Oregon left for its own marketplace after 2026.
- **Columns used:** state, FIPS county, county name, metal level, insurer ID, child-only offering, the essential-health-benefit (EHB) share of the
  premium, and the price at age 21. One row per plan per county.
- **Ages priced:** 0-14, 18, 21, 27, 30, 40, 50, 60, and couples (a couple is two singles).
- **No rows to filter but metal level.** Every row "Allows Adult and Child-Only". Cost-sharing and tribal variants are not separate rows.
- **Rating areas:** every county has exactly one. CMS: outside Alaska the price is for "a rating area that includes all county residents"; in Alaska,
  the area with the most people. One rating area can hold several benchmarks (104 of 342 do), so the key is the county, never the rating area.
- **ZIP splits:** the Landscape lists a plan if it covers any part of the county. The Service Area file says which insurers cover only some ZIP codes.
  Five counties have one; in three the benchmark would change without it: Oscoda and Roscommon, MI, and Hays, TX (`splitCounties`). None in NC.

## The benchmark rule (26 CFR 1.36B-3, eCFR at 2026-12-01)
- (f)(1): the second-lowest-cost silver plan. (f)(8): the only one, if there is one (no county has fewer than two).
- (j)(1): extras (adult dental, vision) come out of the price **before** ranking. This changes the plan picked in 492 of 2,019 counties and the
  price by at most 2.2%. So each county carries two figures: the EHB part (the discount) and the full price (what he pays).
- (f)(3), children's dental: $0 for adults (its Example 4).

## Pricing by age
- **NC uses the federal default curve.** CMS's state list names no NC exception, and all 1,629 NC silver rows fit the curve at every age printed.
- Of the 29 states, Alabama and Mississippi differ only under 21, and **Utah has its own adult curve** (checked against the file at every adult age).
- Off the file: New York and Vermont charge every adult the same; DC and Massachusetts have their own curves (CMS's newest posting; no 2027 price
  to check against).
- Stored at age 21, times the age factor. That lands within 5 cents a month of CMS's printed price per person.

## Checks from a second source
- KFF's 2027 state averages come from the same prices, weighted by sign-ups. Where one price covers a whole state the two must match, and do:
  Arkansas $757 and Delaware $876 at age 40.
- NC's plain county average is $743 against KFF's $660: the big counties are cheaper. In NC the county benchmark runs $557 to $996, so the state
  average can miss by hundreds of dollars a month either way.

## The year
- The engine's 2027 poverty line (2026 guidelines) and 2027 discount table are already in, so 2027 prices line up for coverage year 2027.
- **The trap:** the engine reads a typed quote at the plan's build year and grows it. A 2027 price in a plan built in 2026 would take the 2027 jump
  (703/624, 12.7%) twice. `quoteInPlanYear` takes it back first, so 2027 lands on the printed price. Every use of a B9 price must go through it.

## How B9 uses them (built 2026-12-21)
- **One home:** `marketplaceFigures` (`src/intake/marketplaceFigures.ts`). The plan saves the place alone (`health.marketplaceArea`, version 21): a county's FIPS
  code, or a state's letters for its average. A blank price beside it is B9's, worked out at every read through `quoteInPlanYear`; a typed one wins. So a
  birth year, a move, New Year or the next list never leaves an old price behind.
- **Who gets what:** the state picker offers NC, FL, PA and "elsewhere". NC and FL pick a county. PA runs its own marketplace, so it gets KFF's average.
  Elsewhere types both. The other 27 states' counties are carried and not yet offered. No county in NC or FL is split by ZIP (`variesByZip`), so no
  screen says a ZIP code can change the price; say it if Michigan or Texas is ever offered.
- **A typed price is read at the plan's own year**, so while the plan starts before the list's year a price quoted now is raised once too often (12.7% high for
  2027, the cautious side, `marketplaceCostTrend`'s known lean). The drawer says which year's price to type (`listYearAhead`); it goes quiet once the plan starts
  in the list's year.
- **Out of date:** from `MARKETPLACE_PRICES_DUE_ON`, a plan that reads a B9 price says so on the answer and on its health care card (`overdueMarketplaceYear`).
- **The age priced is the one on January 1** (45 CFR 147.102(a)(1)(iii): the age “as of the date of policy issuance or renewal”), a year under the age reached in the year:
  `marketplaceAges` hands the lists that age for the plan's first year, and `escalateQuote` reads it for every later one. Someone still 20 on January 1 gets no B9 price: the lists start at 21.
- **Ages past the first year:** `escalateQuote` (`intakeMap.ts`) uses the federal curve in every state, so UT, DC, MA, NY and VT would be right today and drift as the
  couple ages. None of them is offered.

## When CMS posts the next list
- First postings, from data.healthcare.gov's catalogue ("issued", read 2026-12-21): 2013-11-27, 2014-11-13, 2015-10-28, 2016-11-07, 2017-10-24,
  2018-10-24, 2019-10-16, 2020-10-21, and 2026-11-24 for 2027. Plan years 2022 to 2026 show only a later summer re-posting, so their first dates are
  not known. Hence December 1. CMS re-posts after that (2027's on 2026-12-01).
- The list prices plans now, so a new one is a priced change: every plan on a picked county moves the day it lands. Follow the order in `TODO.md`'s landmines (*A
  priced change goes in this order*), and add the new year's step to `marketplaceCostTrend.publishedSteps` in the same commit.
- A saved recommendation on a picked county will then say "Your numbers have changed since then" (`copy.ts`), though he changed nothing: the saved match is on
  the built run. Reword that line for a new price list in the same commit (the 2026-12-21 review's suspicion; it can't be shown until a second list exists).

## URLs
- data.healthcare.gov/datafile/py2027/med-ind-lndscp-in.pdf (the file's instructions); cms.gov/files/document/servicearea-datadictionary-py27.pdf
- cms.gov/cciio/programs-and-initiatives/health-insurance-market-reforms/state-rating (state age rules);
  cms.gov/CCIIO/Programs-and-Initiatives/Health-Insurance-Market-Reforms/Downloads/StateSpecAgeCrv053117.pdf
- kff.org/affordable-care-act/state-indicator/average-marketplace-premiums-by-metal-tier/ (corrected 2026-11-06; the page also carries 2026)
