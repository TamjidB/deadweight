# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary (confirmed):** program managers and executive directors at small and mid-sized Canadian nonprofits, co-operatives and charities. They need to show a funder or board the social value of a program, and they have no SROI training and no budget for a consultant. They know their program well: who it serves, how many, what changes. They do not know the vocabulary (deadweight, attribution, drop-off, discount rate), and they will leave if the tool feels like an exam.

**Secondary** (per docs/SPEC.md): evaluators and consultants who already run SROIs, funders checking someone else's claim, students learning the method.

## Product Purpose

Deadweight is an open-source social return on investment (SROI) calculator built on Canadian public sources. It turns what a program manager knows (who changes, how many, for how long, what share would have happened anyway) into a ratio with its range, the assumptions that drive it, and how wrong each one would have to be before the program returns only what it costs.

Success: a program manager with no training finishes a defensible forecast in one sitting, understands what their ratio rests on, and can explain it to a funder without overstating it.

The product is also the author's open-source portfolio piece, shown publicly on LinkedIn and GitHub, sibling to Salient.

## Positioning

- **Makes over-claiming hard.** Every adjustment must be answered; 0% is treated as a claim that needs a reason. Most SROI calculators let deadweight sit at zero; this one is named after it.
- **The result is a range, not a number.** Estimates carry uncertainty, so the ratio is shown with conservative and optimistic ends, what moves it most, and each assumption's breakeven.
- **Canadian public sources, cited.** Proxies from Statistics Canada and other Canadian public bodies, converted to one price year with the CPI; discount rates from the Treasury Board CBA Guide (3% social, shown at the 7% central rate too).
- **Runs entirely in the browser.** Nothing is uploaded; work is saved to a file.

## Operating Context

- Users arrive before a grant application, a board report or a funder renewal, usually with a program description and some numbers in a spreadsheet or their head.
- They build one project at a time, often in two or three sittings, saving a `.sroi.json` project file between them.
- Outputs leave the tool as a sentence for a report, the impact map CSV, and (roadmap) a printable report.
- Secondary scene: short public demos and screenshots on LinkedIn.

## Capabilities and Constraints

Built today (engine, tested): impact map; four adjustments; CPI conversion; scenarios (conservative, central, optimistic); one-at-a-time sensitivity (tornado); breakeven per assumption; honesty checks (claims, warnings, notes); project file validation; impact map CSV.

Figure library: 25 cited Canadian figures across justice, health, housing, work and income, education, and life and safety, searchable in step 3 with suggestions matched to the outcome's words. Wellbeing outcomes are reported, not valued: Canada has no official WELLBY-equivalent value.

Constraints:
- Static single-page app (React 19, Vite). No backend, no analytics, no third-party requests at runtime. Fonts self-hosted or system.
- The engine keeps full ranges; any simplification in the interface must map losslessly to them, and expert users must still reach exact low and high values.

Undecided: printable report, Common Impact Data Standard export, CMHC and CIHI proxy licences, multi-year inputs.

## Brand Commitments

- **Name:** Deadweight. **Tagline:** "Social return on investment, with the working shown."
- **Voice:** plain Canadian English, evidence not campaign; teaches the method as it goes without lecturing. Sibling to Salient, which must read as a credible research instrument.
- **Must not feel:** alarmist, playful, salesy, or like a finance dashboard that flatters the number.
- **Honesty commitments the UI must keep:**
  - A 0% adjustment is a claim and asks for a reason.
  - The ratio is always shown with its range.
  - Outcomes without a defensible proxy are reported, not valued.
  - SROI ratios are not comparable across organizations.
  - Not financial or legal advice.
- **Design source (pinned by the user, as for Salient):** follow Hallmark (github.com/nutlope/hallmark) together with Impeccable: OKLCH tokens at :root, two families and two weights at most, untracked sentence-case labels, no em dashes in copy, no card in card, at most one shadow, instant focus-visible, reduced-motion fallbacks, overflow-x clip, capped centred container, tables with horizontal rules only.

## Evidence on Hand

- `data/proxies.json`, `data/cpi-canada.json`, `data/discount-rates.json`, `data/quality-of-life.json`: real Statistics Canada and Treasury Board figures with citations.
- `data/examples/supportive-housing.json`: a fictional supportive housing program (Example Housing Co-operative) that must stay labelled fictional.
- Absences: no users, customers, testimonials, press or benchmarks exist. Do not invent any.

## Product Principles

1. Easy to answer honestly; the method is on demand, never hidden.
2. Every number carries its range and its source.
3. Zero is a claim.
4. Report what can't be valued; never force a dollar onto it.
5. Private by default: nothing leaves the browser.
