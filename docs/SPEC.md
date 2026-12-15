# Deadweight: product spec

*Deadweight* is SROI's term for the share of an outcome that would have happened anyway, and the adjustment calculators most often leave at zero. The name lives in one place in the code (`apps/web/src/brand.ts`).

Status: draft v0.1, 14 December 2026.

## 1. Summary

An open-source, browser-only **social return on investment (SROI)** calculator built on **Canadian public sources**. It is designed to make over-claiming hard.

SROI's best-known weakness is the inflated ratio. "Every $1 invested returns $7" is easy to produce and hard to check, because the result depends on a handful of assumptions that most calculators let you skip or leave at zero. Social Value International's principles include *Do not over-claim*. This tool builds that principle into the arithmetic:

- Every adjustment (deadweight, attribution, displacement, drop-off) is required on every outcome. A value of 0% is allowed but has to be explained, because 0% is itself a claim.
- Every assumption is a **range** (low, central, high), so the result is a range, not a single number.
- It shows **which assumptions move the ratio most** (a tornado chart) and **how wrong each one would have to be before the ratio falls to 1:1** (breakeven).
- Every financial proxy cites its source and price year, and is converted to the project's price year with Statistics Canada's Consumer Price Index.
- Outcomes that matter but have no defensible dollar value are **reported, not valued**. Canada has no official price for wellbeing, so the tool does not borrow one.
- Ratios are presented with the warning that they are not comparable across organizations.

It is a sibling to [Salient](https://github.com/TamjidB/salient) and deliberately separate from it: the UN Guiding Principles (commentary to Principle 11) are clear that positive contributions do not offset a failure to respect human rights, so social value and human rights risk should not share a scorecard.

## 2. Users

**Primary:** people in Canadian nonprofits, charities, co-operatives and social enterprises who need to show the value of a program to a funder, board or government partner, usually without budget for a consultant-led SROI.

**Secondary:**
- funders and social finance intermediaries reviewing SROI claims (the sensitivity and breakeven views are for them)
- social procurement and community benefit teams in governments and companies
- students and evaluators learning the SROI method

**Jobs to be done:**
1. Build an impact map for a program: stakeholders, inputs, outcomes, indicators, proxies.
2. Get an honest ratio, with a range and the assumptions that drive it.
3. Export something a funder can check: the impact map (CSV), the project file (JSON) and, later, a printable report and a Common Impact Data Standard export.

## 3. Principles

The tool follows the Principles of Social Value published by Social Value International, of which Social Value Canada is the Canadian network. How each one shows up:

| Principle | In the tool |
|---|---|
| Involve stakeholders | Each stakeholder has a "how they were involved" field. An empty field is flagged. |
| Understand what changes | Outcomes are written as changes for a stakeholder, each with an indicator. |
| Value the things that matter | Outcomes can be included without a dollar value ("reported, not valued"). |
| Only include what is material | Each outcome shows its share of total value; very small ones are easy to spot. |
| Do not over-claim | Required adjustments, ranges, conservative scenario, sensitivity and breakeven. |
| Be transparent | Every proxy and adjustment carries a source or rationale, exported with the map. |
| Verify the result | The breakeven view shows reviewers which assumptions to check first. |
| Be responsive | Out of scope for a calculator; the docs point to it. |

**House rules for copy and behaviour:**
- Never show a ratio without its range.
- Never call a forecast a result. Label every project *forecast* or *evaluative*.
- Never invent a proxy value. Library figures come from cited public sources; anything else is the user's, with their citation.
- Private by default: no backend, no analytics, no third-party requests. Projects are saved as files on the user's computer.

## 4. Scope

**v1 (this scaffold):**
- Project setup: title, organization, forecast or evaluative, price year, discount rate range.
- Stakeholders, inputs (cash and in-kind) and outcomes, edited in the browser.
- A library of 25 cited Canadian figures, with search and suggestions (section 6).
- Calculation engine: present value, NPV, SROI ratio, three scenarios, tornado sensitivity, breakeven, honesty checks.
- Fictional example project (a supportive housing pilot).
- Save and open projects as JSON files. Export the impact map as CSV.

**Next:**
- Printable report.
- Export to the Common Impact Data Standard (CIDS).
- Design pass (Impeccable and Hallmark, as with Salient).
- More library figures, after licence checks (section 6.3).

**Not in scope:**
- Accounts, cloud storage or sharing links.
- Automatically suggesting deadweight or attribution values. These depend on the program and its evidence; the tool asks, explains and flags, but does not guess.
- Comparing ratios across organizations or ranking programs by ratio.

## 5. Method

### 5.1 The impact map

Each **outcome** belongs to one stakeholder and has:

| Field | Meaning |
|---|---|
| Outcome | The change experienced, e.g. "Tenants keep their housing for a year". |
| Indicator | How the change is measured, with its source. |
| Quantity | How many units experience it (people, days, visits). Range. |
| Duration | How many years the outcome lasts. Range of whole years, at least 1. |
| Financial proxy | Dollar value per unit per year, with source and price year. Range. Optional: an outcome with no proxy is reported, not valued. |
| Deadweight | Share that would have happened anyway. Range, 0 to 100%. |
| Displacement | Share that displaced the same outcome elsewhere. Range. |
| Attribution | Share due to other organizations or people. Range. |
| Drop-off | How much the outcome declines each year after the first. Range. |
| Quality of Life domain | Optional tag from Canada's Quality of Life Framework. |

**Inputs** are what was invested: cash and in-kind (volunteer time, donated goods or space), each with an amount in the project's price year.

### 5.2 Calculation

For each valued outcome, using one value per assumption:

```
proxy'      = proxy × CPI[project price year] / CPI[proxy price year]
impact_1    = quantity × proxy' × (1 − deadweight) × (1 − displacement) × (1 − attribution)
impact_t    = impact_1 × (1 − drop-off)^(t − 1)          for t = 1 … duration
PV          = Σ_t impact_t / (1 + r)^t
```

Then across the project:

```
Total PV        = Σ PV over valued outcomes
Inputs          = Σ input amounts                 (undiscounted in v1: treated as invested up front)
NPV             = Total PV − Inputs
SROI ratio      = Total PV / Inputs               (undefined if Inputs = 0)
```

Year 1 is discounted, following the SROI Guide's convention. All values are **real** (constant price-year dollars), matching the Treasury Board's instruction that cost-benefit analysis exclude general inflation; the discount rate is therefore a real rate.

### 5.3 Scenarios

Every assumption is a range. The engine computes three scenarios:

- **Central:** every assumption at its central value.
- **Conservative:** every assumption at the end of its range that lowers value (low quantity, duration and proxy; high deadweight, displacement, attribution, drop-off and discount rate).
- **Optimistic:** the opposite end.

The headline is always "central ratio, conservative to optimistic". The conservative scenario is deliberately harsh: it assumes everything goes wrong at once. That is stated next to it.

The result is also shown at the **Treasury Board central rate of 7%**, whatever the project's own rate, so readers can see how much the choice of rate matters.

### 5.4 Sensitivity (tornado)

For each assumption whose range is not a single point, the engine recalculates the ratio at its low and high values, holding everything else at central. Assumptions are sorted by the size of that swing. The top of the list is what a reviewer should check first.

### 5.5 Breakeven

For each assumption, holding everything else at central, the engine finds the value at which the ratio equals 1:1:

- If the central ratio is above 1, this answers "how wrong could this be before the program stops returning more than it costs?"
- If it is below 1, it answers "what would need to be true to reach 1:1?"
- If no value in the assumption's valid range reaches 1:1, it says so (for example, "stays above 1:1 even at 100% deadweight").

Monotonic bisection is used for all assumptions; duration is searched over whole years.

### 5.6 Honesty checks

The engine returns checks with a level (*claim*, *warning*, *note*):

| Check | Level | Trigger |
|---|---|---|
| Unexplained zero | claim | Deadweight, displacement or attribution is 0% (central) with no rationale. |
| No drop-off | claim | Duration over one year, drop-off 0%, no rationale. |
| Long duration | warning | Central duration over 5 years. |
| No range | warning | Every assumption on an outcome is a single point. |
| Proxy without source | warning | A proxy has no source title or URL. |
| Missing CPI year | warning | A proxy or the project price year has no CPI value; no conversion possible. |
| Concentration | warning | One outcome holds more than half of total PV. |
| Range crosses 1:1 | warning | Conservative ratio below 1 while central is above. |
| No inputs | warning | Inputs total 0; no ratio. |
| Stakeholder not involved | note | A stakeholder's involvement field is empty. |
| Stakeholder without outcomes | note | A stakeholder has no outcomes. |
| No in-kind inputs | note | All inputs are cash. Volunteer time and donated goods are inputs too. |
| Proxy caveat | note | The proxy carries a caveat, e.g. average rather than marginal cost. |
| Not valued | note | Lists outcomes reported without a dollar value. |

### 5.7 Discount rate

Defaults come from the Treasury Board of Canada Secretariat's *Canada's Cost-Benefit Analysis Guide for Regulatory Proposals* (listed as updated January 2025):

- **Central real rate: 7%**, the economic opportunity cost of capital, the Guide's default for regulatory proposals.
- **Social discount rate: about 3%**, which the Guide allows "in certain circumstances (such as certain human health and environmental goods and services)". Its Ramsey-formula calculation gives **2.6% to 3.18%**.

The tool's default range is **low 2.6%, central 3%, high 7%**: social programs are closest to the Guide's social-rate circumstances, and the 7% end keeps the opportunity-cost view in the conservative scenario. Users can change it, and the result at 7% is always shown.

The Cabinet Directive on Regulation, under which the Guide sits, is due to be replaced by the Cabinet Directive on Regulatory Competitiveness and Red Tape Reduction on 31 December 2026. The rates may change; `data/discount-rates.json` records the edition used.

### 5.8 Employment outcomes

Gross wages overstate the value of a job. The Treasury Board Guide notes that the opportunity cost of labour differs from the market wage because of income taxes and Employment Insurance, and gives shadow-wage formulas for labour used by regulatory projects. Those formulas value labour as a *cost*, so v1 does not apply them to outcomes. Instead, the library's wage figures carry a caveat: value the **change in net income** (wages less lost income support and taxes), and use deadweight for jobs people would have found anyway. Choosing one opens a helper that asks hours a week and the share of pay kept, so the figure used is a yearly net gain, not an hourly wage.

### 5.9 Wellbeing

The UK Green Book values one WELLBY (one point of life satisfaction for one person for one year) at £13,000 in 2019 prices. **Canada has no official equivalent.** Statistics Canada measures life satisfaction quarterly, and it is a headline indicator of the federal Quality of Life Framework, but no federal guidance puts a dollar value on it. The tool does not convert the UK value. Wellbeing outcomes can be tagged and reported, not valued, unless the user supplies a cited Canadian valuation.

## 6. Data

All data files live in `data/` and carry a `meta` block with publisher, edition, URL, licence and retrieval date.

### 6.1 Sources in v1

| File | Source | Licence |
|---|---|---|
| `cpi-canada.json` | Statistics Canada, Table 18-10-0005-01, *Consumer Price Index, annual average, not seasonally adjusted*, Canada, all-items (2002=100), vector v41693271 | Statistics Canada Open Licence |
| `proxies.json` | Figure library; see 6.2 | Per entry |
| `discount-rates.json` | Treasury Board, *Canada's Cost-Benefit Analysis Guide for Regulatory Proposals* | Government of Canada publication, cited |
| `quality-of-life.json` | *Quality of Life Framework for Canada*: five domains | Government of Canada publication, cited |
| `examples/supportive-housing.json` | Fictional project | This repo (MIT) |

The Statistics Canada Open Licence allows use, reproduction and redistribution, including commercially, provided Statistics Canada is acknowledged as the source.

### 6.2 Figure library (v1)

| Area | Figure | Value | Source |
|---|---|---|---|
| Justice | Provincial and territorial custody: average cost per inmate-day | $319 per inmate-day (2023/2024 fiscal year) | Statistics Canada, Table 35-10-0013-01 |
| Justice | Federal custody: average cost per inmate-day | $428 per inmate-day (2023/2024 fiscal year) | Statistics Canada, Table 35-10-0013-01 |
| Justice | Police dispatch: average cost per patrol call-out, Saskatoon | $430 per dispatch (2011) | Community-University Institute for Social Research, University of Saskatchewan |
| Health | Emergency department visit: direct hospital cost | $158 per visit (2018–2019) | Canadian Institute for Health Information |
| Health | Emergency department visit: full hospital cost | $304 per visit (2018–2019) | Canadian Institute for Health Information |
| Housing | Emergency shelter: average cost per bed night, Toronto base shelters | $136 per bed night (2023/24 winter season) | City of Toronto Auditor General |
| Housing | Average market rent, one-bedroom apartment, Vancouver | $1,806 per month (2025) | Statistics Canada, Table 34-10-0133-01 |
| Housing | Average market rent, one-bedroom apartment, Calgary | $1,582 per month (2025) | Statistics Canada, Table 34-10-0133-01 |
| Housing | Average market rent, one-bedroom apartment, Edmonton | $1,301 per month (2025) | Statistics Canada, Table 34-10-0133-01 |
| Housing | Average market rent, one-bedroom apartment, Winnipeg | $1,232 per month (2025) | Statistics Canada, Table 34-10-0133-01 |
| Housing | Average market rent, one-bedroom apartment, Toronto | $1,761 per month (2025) | Statistics Canada, Table 34-10-0133-01 |
| Housing | Average market rent, one-bedroom apartment, Ottawa-Gatineau | $1,543 per month (2025) | Statistics Canada, Table 34-10-0133-01 |
| Housing | Average market rent, one-bedroom apartment, Montréal | $1,131 per month (2025) | Statistics Canada, Table 34-10-0133-01 |
| Housing | Average market rent, one-bedroom apartment, Halifax | $1,540 per month (2025) | Statistics Canada, Table 34-10-0133-01 |
| Work and income | Median hourly wage, all employees, Canada | $30.77 per hour (2025) | Statistics Canada, Table 14-10-0064-01 |
| Work and income | Average hourly wage, all employees, Canada | $36.40 per hour (2025) | Statistics Canada, Table 14-10-0064-01 |
| Work and income | Median hourly wage: administrative and financial support occupations | $25.00 per hour (2025) | Statistics Canada, Table 14-10-0417-01 |
| Work and income | Median hourly wage: assisting occupations in support of health services | $25.00 per hour (2025) | Statistics Canada, Table 14-10-0417-01 |
| Work and income | Median hourly wage: social, community and education paraprofessionals | $26.00 per hour (2025) | Statistics Canada, Table 14-10-0417-01 |
| Work and income | Median hourly wage: care providers and public protection support occupations | $21.00 per hour (2025) | Statistics Canada, Table 14-10-0417-01 |
| Work and income | Median hourly wage: sales and service support occupations | $18.00 per hour (2025) | Statistics Canada, Table 14-10-0417-01 |
| Work and income | Total welfare income: single adult considered employable, Ontario | $10,242 per person per year (2025) | Maytree |
| Education | Earnings gap: high school diploma compared with no diploma | $7,600 per person per year (2019 income, 2021 Census) | Statistics Canada, Table 98-10-0411-01 |
| Education | Earnings gap: postsecondary credential compared with high school diploma | $12,800 per person per year (2019 income, 2021 Census) | Statistics Canada, Table 98-10-0411-01 |
| Life and safety | Value of a statistical life | $6.5 million per statistical life (2007) | Treasury Board of Canada Secretariat |

The 17 Statistics Canada figures record their table, vector and reference period, and are refreshed by `npm run data:fetch`. Every figure carries a caveat, an area, the outcomes it fits and what the quantity should count; wages and rents also say how to turn them into a yearly value. `data/README.md` describes the fields and the caveats.

**Finding a figure.** Step 3 searches the library as you type (every word must match the start of a word in a figure's description, fits or source, accents ignored) and, before you type, suggests up to three figures whose *fits* phrases all appear in the outcome as written. It suggests nothing rather than a poor fit. Wages open a helper (hours a week × 52 × share of pay kept), rents another ((market rent − rent paid) × 12); the result becomes the user's own figure at *fairly sure*, with the working in its note. Links to Statistics Canada's data and the Global Value Exchange cover what the library doesn't.

**Caveats carried with the figures:**
- *Costs are averages*, based on operating costs. A custody day, emergency visit, shelter night or dispatch avoided does not save the average unless capacity actually changes, so the marginal saving is usually lower.
- *Wages are gross*. See 5.8.
- *Welfare income is a transfer*: a saving to government and a loss to the person. Count their income net of it.
- *Rents are market averages*: value the gap, not the rent.
- *Earnings gaps by education are correlations*: expect a high deadweight.
- *The value of a statistical life* applies to small risk reductions spread across a population, never to identifiable lives.

### 6.3 Candidate sources (licence or method checks needed)

- **CMHC**: an SROI framework for affordable housing that names impacts, financial proxies and Canadian data sources for each. Check terms of use before drawing values from it.
- **CIHI Patient Cost Estimator**: hospital costs by condition and province. Check terms of use.
- **Maytree, *Welfare in Canada***: welfare incomes for every province and household type; one is in the library.
- **SROI Canada proxy database**: useful context, but values date from the 2010s.
- **Common Impact Data Standard (CIDS)**: export format. Required for organizations funded through the federal Social Finance Fund. Spec and ontology are public on GitHub and Zenodo; licence not yet confirmed.

## 7. File formats

### 7.1 Project file (`*.sroi.json`)

```jsonc
{
  "schema": 1,
  "title": "…", "organization": "…",
  "type": "forecast" | "evaluative",
  "description": "…",
  "priceYear": 2025,
  "discountRate": { "low": 0.026, "central": 0.03, "high": 0.07 },
  "stakeholders": [{ "id": "…", "name": "…", "involvement": "…" }],
  "inputs": [{ "id": "…", "description": "…", "amount": 450000, "inKind": false, "stakeholderId": "…", "note": "…" }],
  "outcomes": [{
    "id": "…", "stakeholderId": "…",
    "outcome": "…", "indicator": "…", "indicatorSource": "…",
    "quantity": { "low": 0, "central": 0, "high": 0 },
    "duration": { "low": 1, "central": 2, "high": 3 },
    "proxy": null | {
      "libraryId": "…", "description": "…", "unit": "…",
      "value": { "low": 0, "central": 0, "high": 0 },
      "priceYear": 2023,
      "source": { "title": "…", "publisher": "…", "url": "…", "table": "…" },
      "caveat": "…"
    },
    "deadweight": { … }, "displacement": { … }, "attribution": { … }, "dropOff": { … },
    "rationale": { "deadweight": "…", "displacement": "…", "attribution": "…", "dropOff": "…" },
    "qolDomain": "prosperity" | "health" | "society" | "environment" | "good-governance"
  }]
}
```

Fractions are stored as decimals (0.25 = 25%). Ranges must satisfy low ≤ central ≤ high.

### 7.2 Impact map CSV

One row per outcome: stakeholder, outcome, indicator, QoL domain, quantity, duration, proxy description, proxy value, proxy price year, proxy source, deadweight, displacement, attribution, drop-off (each as low / central / high), rationale, present value (central) and share of total.

## 8. Architecture

```
packages/engine   Pure TypeScript, zero dependencies: types, validation, CPI conversion,
                  calculation, scenarios, sensitivity, breakeven, checks. Vitest.
packages/ingest   Node script: fetches Statistics Canada tables through the Web Data
                  Service and writes data/cpi-canada.json and the StatCan-backed proxies.
apps/web          React + Vite single-page app. Static; no backend.
data/             Data files and the example project.
```

Same toolchain as Salient: Node 24, npm workspaces, TypeScript, Vitest, React 19, Vite.

## 9. Interface

Built for nonprofit staff with no SROI training: easy to answer honestly, with the method one click away. The visual direction is a logic model worksheet (see `apps/web/DESIGN.md`).

A strip of five boxes joined by arrows sits under the project title. Each box shows its step's live figure and is the way between steps.

1. **What goes in**: title, organization, forecast or looking back, and the inputs table (amount, donated or in-kind).
2. **Who changes**: stakeholder groups and how each was involved.
3. **What changes**: one collapsible row per outcome. Questions are in plain language, with the SROI term and its meaning in the margin. Quantity and duration are one number plus *How sure are you?* (sure, fairly sure, rough guess), which maps to the stored range; *Set exact range* edits low and high directly, and any other range shows as the user's own. The proxy is a cited figure from the library (searched, suggested from the outcome's words, or browsed by area), the user's own with a source, or no dollar value. With a library figure, the quantity question says what to count to match it.
4. **What would have happened anyway**: per valued outcome, deadweight, displacement, attribution and drop-off as quick picks (0, 10, 20, 30, 40, 50, 75% or other) plus how sure. A 0% that the engine treats as a claim is highlighted until it has a reason.
5. **What it adds up to**: a sentence with the central ratio, its range and the ratio at 7%; a chart from value before adjustments, through each adjustment, to value counted, against the inputs; *Check these first* (claims, a range crossing 1 : 1, the assumptions that move the ratio most with their breakeven, then warnings), each linking to its question. *Show the working* holds the scenarios, tornado, breakeven table, value by outcome, unvalued outcomes, every other check and the method.

Discount rate and price year are in *Settings*. Actions: *Try the example*, *Start your own*, *Open a saved project*, *Save*, *Copy this summary*, *Impact map (CSV)*. A link to `#example/<step>` opens the example at that step.

## 10. Roadmap

- [ ] Printable report
- [ ] Common Impact Data Standard export
- [ ] Design pass
- [ ] More library figures (CIHI hospital stays, other provinces' welfare incomes), after licence checks
- [ ] Quality of Life Framework indicators, not just domains
- [ ] French interface
- [ ] Multi-year inputs with discounting
- [ ] Monte Carlo option alongside the three scenarios

## 11. Open questions

1. ~~**Name.**~~ Resolved: *Deadweight*.
2. **CIDS licence** and which version to target.
3. **CMHC and CIHI terms of use** for redistributing proxy values.
4. **Default discount rate.** 3% central with 2.6% to 7% is defensible from the Treasury Board Guide; revisit if the new Cabinet Directive changes the guidance.
5. **Inputs over several years.** v1 treats inputs as invested up front and does not discount them. For multi-year programs this slightly understates the ratio compared with discounting later inputs, which errs on the conservative side; decide whether to add yearly inputs.
