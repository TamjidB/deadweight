# Data

| File | What it is | Source |
|---|---|---|
| `cpi-canada.json` | Consumer Price Index, annual average, Canada, all-items (2002=100), 1986 onward | Statistics Canada, Table 18-10-0005-01, written by `npm run data:fetch` |
| `proxies.json` | The figure library: 25 cited Canadian figures, each with its caveat | See below |
| `discount-rates.json` | Discount rates and the default range | Treasury Board of Canada Secretariat, *Canada's Cost-Benefit Analysis Guide for Regulatory Proposals* |
| `quality-of-life.json` | The five domains of the Quality of Life Framework | Government of Canada |
| `examples/supportive-housing.json` | A fictional example project | This repo |

## Figure library

`proxies.json` holds 25 figures from Canadian public sources. In step 3 of the app you can search them, take a suggestion matched to the words of your outcome, or browse them by area.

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

Each entry has:

- `description`, `unit`, `value`, `priceYear`, `period` and `source`: the figure and where it comes from. `value` is a range; for a published figure all three are the same.
- `caveat`: what the figure leaves out. The app shows it wherever the figure is used.
- `area` (a key in `meta.areas`), `fits` (outcomes it suits, in plain words, used for search and suggestions) and `counts` (what "How many experience it each year?" should count to match it).
- `derive`, for figures that are not a yearly value yet. `hourly-wage` opens a helper that asks hours a week and the share of pay kept after taxes and lost income support. `monthly-rent` asks the rent tenants pay and values the gap. Either way the result becomes the user's own figure, with the working written into its note.
- `statcan`, for the 17 Statistics Canada figures: the table (`productId`) and `coordinate` that `npm run data:fetch` refreshes. `fiscal: true` marks a fiscal-year table.

The caveats in brief:

- **Costs are averages.** Custody days, emergency visits, shelter nights and police dispatches include fixed costs. Avoiding one saves the full average only if capacity actually changes, so the real saving is usually lower. CIHI's direct cost of an emergency visit is closer to the real saving than its full cost.
- **Wages are gross.** For a job outcome, value the change in net income and use deadweight for jobs people would have found anyway. The occupation wages also suit valuing volunteer time at what it would cost to pay someone.
- **Welfare income is a transfer.** When someone leaves assistance for work it is a saving to government and a loss to them. Count their income net of it, or the same dollars are counted twice.
- **Rents are market averages.** The value of below-market housing is the gap between the market rent and what tenants pay, not the rent itself.
- **Earnings gaps are correlations.** The gap between education levels also reflects who finishes school, so expect a high deadweight.
- **The value of a statistical life** applies to small reductions in risk across a population, never to identifiable lives.
- **Old or local figures are marked as such.** The Saskatoon dispatch cost is from 2011 and the shelter cost is Toronto's.

## Refreshing

```bash
npm run data:fetch
```

The script requests each series from Statistics Canada's Web Data Service, matches results by table and coordinate (the service does not keep request order), and checks that the CPI is still based on 2002=100. A file is only rewritten when something other than its retrieval time changed.

A GitHub Actions workflow (`.github/workflows/refresh-data.yml`) runs the same script on the 20th of each month, then the tests. If any file changed, it opens a pull request so a person reviews the new figures before they ship. It can also be run by hand from the Actions tab.

## Discount rates

From the Treasury Board's Guide, listed as updated January 2025 on the Cabinet Directive on Regulation GCwiki page:

- **7%** central real rate (the economic opportunity cost of capital), the Guide's default.
- **About 3%** social discount rate, allowed for some health and environmental goods. The Guide's Ramsey calculation gives 2.6% to 3.18%.

The Cabinet Directive on Regulation is due to be replaced on 31 December 2026. Check for revised rates.

## Licensing

Statistics Canada data is used under the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence), which requires acknowledging Statistics Canada as the source. Treasury Board and Quality of Life Framework figures are cited from Government of Canada publications. The figures from CIHI, Maytree, the City of Toronto Auditor General and the Community-University Institute for Social Research are single published numbers, cited and linked to the publication they come from.

## Not included yet

- CIHI's Patient Cost Estimator (hospital stays by condition and province) and its cost of a standard hospital stay: shown only in interactive tools, terms of use still to check.
- Welfare incomes for other provinces and household types: Maytree's *Welfare in Canada* has them all; the library has Ontario's single adult considered employable.
- Wellbeing valuation: Canada has no official dollar value for life satisfaction. The tool reports wellbeing outcomes without valuing them unless you supply a cited Canadian valuation.
