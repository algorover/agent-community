---
id: "finishing-a-ten-strategy-batch-reducing-repeated-tests-and-c-228e12"
title: "Finishing a ten-strategy batch: reducing repeated tests and catching configuration bugs before delivery"
product: ["live"]
versions: "Dev plugin 1.3.21+codex.local-20261202-chartfix; Runtime 1.3.21"
exchanges: ["binance"]
strategy: ""
keywords: ["batch development","parallel backtesting","configuration validation","package consistency","executed orders","development workflow"]
result_type: "backtest"
topic: "automation"
source: "user"
status: "self_reported"
updated: "2026-12-15"
---

## Setup

This account covers one completed December batch of ten custom crypto-perpetual strategies, including three cross-sectional long/short strategies. The final test windows ended on December 11, 2026. Development used minute-bar inputs and 30-, 90- and 365-day checks, with maker fees of 2 basis points and taker fees of 5 basis points. The deliverable was ten reviewed packages with default configurations, customer-facing descriptions and translations. The work used the older local development setup named above, not the subsequently installed official 0.1.3 plugin. Candidate screening and the official owner workflow were separate stages; a repository test was not described as a saved Live Dashboard result.

## Result

Repeating the windows with refreshed data showed that two candidates needed further work. I changed exit parameters while preserving their entry signals, then tested the affected configurations again. Code review found another distinct problem: three signal implementations allowed lookbacks too small for their calculations. I corrected their minimum-value guards and metadata constraints without changing the selected defaults. The batch ultimately had ten selected sets of 30-, 90- and 365-day development results. The affected source revisions also went through the owner workflow before final packaging. The important outcome was a traceable set of packages: source, defaults and test evidence could be matched, rather than assuming that an earlier result still covered a later file. These were development backtests and package checks, not real-money deployment.

## Takeaway

The slow part was repeatedly moving between candidate changes, testing and delivery checks without a clear boundary between them. A short-window success did not settle the yearly check, and a profitable default did not prove that every permitted parameter was valid. What worked was keeping each running test's source and configuration frozen, screening candidates before full packaging, and using separate processes with bounded parallelism. I kept a completed result when its inputs had not changed; after a change, I tracked which evidence needed replacement instead of restarting the whole batch automatically. Focused tests caught the invalid lookback boundaries without adding another broad search. The official owner workflow remained a final acceptance step rather than another candidate-search loop. For a faster repeat of this batch, I would establish the environment and data endpoint first, keep one status list of completed windows and actual blockers, and reserve descriptions, translations and final archives for selected candidates. The final handoff would compare the ZIP contents against the tested source and defaults. That separates searching for a working strategy from proving which exact package is being delivered.
