# Hearthbook: a household budget site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Rohit16Dutta/hearthbook-household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Rohit16Dutta/hearthbook-household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Hearthbook is a household budget planner that runs entirely in the browser, on desktop and phone, with no account and no network calls. It opens with a sample family (the Ashgroves) so every page shows real figures, and everything you change is saved in your browser.

- **Overview**: what is left to spend this month and per day, money in/spent/saved, a spending donut, a six-month chart, bills still due, categories running hot, and goal progress.
- **Budget**: an editable plan per category, grouped into needs, wants and savings, with "left to assign" and a 50/30/20 comparison.
- **Spending**: add income or expenses, search and filter by category or person, delete entries.
- **Bills**: a month calendar of recurring bills, paid or due, "Mark paid", and adding or removing bills.
- **Goals**: savings goals with pace checks (on track, or how much more a month is needed), "Add money", and new goals.
- **Guide**: six steps to a budget that lasts, an emergency-fund calculator, a debt-payoff estimator, and practical advice.

Plain HTML, CSS and ES modules in `app/`, with no framework and no build step.

## Run it

```sh
node serve.ts            # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies app/ and screenshots/, writes out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
