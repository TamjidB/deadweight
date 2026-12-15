# Deadweight

**Social return on investment, with the working shown.**

*Deadweight* is SROI's term for the share of an outcome that would have happened anyway. It's the adjustment calculators most often let you leave at zero. This one doesn't.

Deadweight is an open-source social return on investment (SROI) calculator built on Canadian public sources and designed to make over-claiming hard. It runs entirely in your browser: nothing you enter is uploaded or stored.

**Try it:** https://tamjidb.github.io/deadweight/ (or jump straight to [the example's result](https://tamjidb.github.io/deadweight/#example/result))

## Why

"Every $1 invested returns $7" is easy to produce and hard to check. An SROI ratio rests on a handful of judgments (how much would have happened anyway, how much is due to others, how fast the effect fades) that most calculators let you skip or leave at zero. Social Value International's principles say *Do not over-claim*. This tool builds that into the arithmetic:

- **Every adjustment is required.** Deadweight, displacement, attribution and drop-off are on every outcome. A 0% is allowed, but it is a claim, so the tool asks you to explain it.
- **Every estimate is a range,** so the result is a range: a central ratio, a conservative one and an optimistic one.
- **It shows what moves the ratio most** (a tornado chart) and **how wrong each assumption would have to be before the program returns only what it costs** (breakeven).
- **Every proxy cites its source** and is converted to one price year with Statistics Canada's Consumer Price Index.
- **Outcomes without a defensible dollar value are reported, not valued.** Canada has no official price for wellbeing, so the tool doesn't borrow the UK's.

## Canadian sources

| What | Source |
|---|---|
| Price-year conversion | Statistics Canada, Consumer Price Index, Table 18-10-0005-01 |
| Discount rate | Treasury Board of Canada Secretariat, *Cost-Benefit Analysis Guide*: 7% central real rate, about 3% social rate. Default range 2.6% to 7%, centred on 3%, and the result is always shown at 7% too. |
| Figure library | 25 figures: Statistics Canada custody costs, wages by occupation and CMHC rents; CIHI emergency department costs; Toronto shelter costs; Maytree's welfare incomes; Census earnings by education; a Saskatoon police dispatch cost; the Treasury Board's value of a statistical life |
| Outcome tags | The federal *Quality of Life Framework for Canada* |

Statistics Canada data is used under the Statistics Canada Open Licence. Details and caveats are in [data/README.md](data/README.md).

## How to use it

The app walks through a logic model in five steps. A strip of five boxes along the top shows each step's figure as you answer, and is how you move between them.

1. **What goes in.** Name the program and list what it uses: money, plus donated time, goods or space at what they would cost to buy.
2. **Who changes.** The groups whose lives change, and how you found out.
3. **What changes.** For each group, the change in their words, how many a year and for how long, and what a year of it is worth: a cited Canadian figure, your own with its source, or no dollar value at all. Search the 25 figures in the library, or take a suggestion matched to the outcome you wrote. A wage or a rent opens a short helper that turns it into a yearly value for your program.
4. **What would have happened anyway.** Four plain questions per outcome (deadweight, displacement, attribution and drop-off), answered with quick picks. A 0% answer asks you to say why.
5. **What it adds up to.** One sentence with the ratio and its range, a chart from everything that changed to what the program caused, and a short "Check these first" list that links back to the questions behind it. The scenarios, sensitivity chart and breakeven table sit under **Show the working**.

Each estimate is one number plus **how sure you are** (sure, fairly sure, rough guess), which sets the range it is tested across. You can set an exact range instead. The discount rate and price year live in **Settings**. Click **Try the example** to open a fictional supportive housing program, **Save** to keep a project file, and **Impact map (CSV)** to share the result.

The example comes out at about 0.81 : 1, less than it costs on its assumptions. Most of its value is avoided days in provincial custody. Statistics Canada puts the average cost at $319 a day (2023/2024), but a day out of custody only saves that much when a unit closes, so the example counts about half. At the full average it would show about 1.28 : 1. The breakeven table shows it reaches 1 : 1 only if an avoided day saves about $235 in 2025 dollars, roughly 70% of the average. The tenants' own main outcome, feeling safe at home, is reported but not valued. Surfacing choices like these is what the tool is for.

SROI ratios are not comparable across organizations. This is not financial or legal advice.

## Quick start

Requires Node 22.18+ (`.nvmrc` pins 24).

```bash
npm install
```

```bash
npm run dev
```

Other commands:

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run build
```

Refresh the Statistics Canada data (a workflow also does this monthly and opens a pull request when anything changes):

```bash
npm run data:fetch
```

## How it works

| Piece | What it does |
|---|---|
| [`packages/engine`](packages/engine) | Pure TypeScript, zero dependencies: present value, scenarios, sensitivity, breakeven, honesty checks, validation, CSV |
| [`packages/ingest`](packages/ingest) | Fetches Statistics Canada tables through the Web Data Service into `data/` |
| [`apps/web`](apps/web) | React + Vite single-page app. Static, no backend, no analytics |
| [`data`](data) | CPI, the figure library, discount rates, Quality of Life domains and the example project |

The method, scope and roadmap are in **[docs/SPEC.md](docs/SPEC.md)**.

## Roadmap

- [ ] Printable report
- [ ] Export to the Common Impact Data Standard
- [ ] Design pass
- [ ] More library figures (CIHI hospital stays, other provinces' welfare incomes), after licence checks
- [ ] French interface

## License

Code: [MIT](LICENSE). Statistics Canada data: Statistics Canada Open Licence.
