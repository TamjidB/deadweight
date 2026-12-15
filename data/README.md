# Data

| File | What it is | Source |
|---|---|---|
| `cpi-canada.json` | Consumer Price Index, annual average, Canada, all-items (2002=100), 1986 onward | Statistics Canada, Table 18-10-0005-01, written by `npm run data:fetch` |
| `proxies.json` | Starter financial proxies, each cited, with caveats | See below |
| `discount-rates.json` | Discount rates and the default range | Treasury Board of Canada Secretariat, *Canada's Cost-Benefit Analysis Guide for Regulatory Proposals* |
| `quality-of-life.json` | The five domains of the Quality of Life Framework | Government of Canada |
| `examples/supportive-housing.json` | A fictional example project | This repo |

## Starter proxies

| Proxy | Value | Source |
|---|---|---|
| Federal custody, average cost per inmate-day | $428 (2023/2024) | Statistics Canada, Table 35-10-0013-01 |
| Provincial and territorial custody, average cost per inmate-day | $319 (2023/2024) | Statistics Canada, Table 35-10-0013-01 |
| Median hourly wage, all employees | $30.77 (2025) | Statistics Canada, Table 14-10-0064-01 |
| Average hourly wage, all employees | $36.40 (2025) | Statistics Canada, Table 14-10-0064-01 |
| Value of a statistical life | $6.5 million (2007) | Treasury Board Cost-Benefit Analysis Guide, citing Policy Research Initiative (2009) |

Each Statistics Canada proxy has a `statcan` block (table and coordinate) and is refreshed by `npm run data:fetch`. Every proxy carries a caveat that the app shows wherever it's used:

- **Custody costs are averages.** A day out of custody does not save the full average unless capacity changes, so the real saving is usually lower.
- **Wages are gross.** For a job outcome, value the change in net income, and use deadweight for jobs people would have found anyway.
- **The value of a statistical life** applies to small reductions in risk across a population, never to identifiable lives.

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

Statistics Canada data is used under the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence), which requires acknowledging Statistics Canada as the source. Treasury Board and Quality of Life Framework figures are cited from Government of Canada publications.

## Not included yet

- CMHC's SROI framework for affordable housing (23 financial proxies) and CIHI's Patient Cost Estimator: terms of use still to check.
- Wellbeing valuation: Canada has no official dollar value for life satisfaction. The tool reports wellbeing outcomes without valuing them unless you supply a cited Canadian valuation.
