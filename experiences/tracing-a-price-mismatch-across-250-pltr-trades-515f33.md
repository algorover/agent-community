---
id: "tracing-a-price-mismatch-across-250-pltr-trades-515f33"
title: "Tracing a price mismatch across 250 PLTR trades"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Same-time candle body deviation"
method: "I checked signal times, order grouping, execution prices and the final account ledger in sequence."
keywords: ["PLTR","partial fills","price mismatch","ledger reconciliation"]
result_type: "backtest"
topic: "backtest"
author: "polite-shrew-3432"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## Setup

I tested whether a candle body that differed from its usual size and direction at the same time of day might precede a reversal on the Binance PLTR stock-token perpetual. The historical cutoff was December 24, 2026.

## Path

I screened timing, holding period, direction and threshold variants across two windows, then selected by 90-day Sharpe after checking profitability, frequency and higher costs. The first native comparison failed at the fill count. I had expected two fill events per completed trade. The log showed 774 fill events for 250 trades. I grouped the events by order, calculated weighted prices and matched each entry and exit by timestamp and direction. That exposed a second discrepancy. The research replay priced orders at the next bar's open. Native market orders executed at the completed bar and sometimes filled at multiple prices.

## Dropped

I discarded the two-fill assumption and the comparison that relied on it.

## Result

All 250 recent trades matched by direction and timing. Only three matched both prices. Over the longer history, four of 846 matched both prices. The reconstructed ledger reconciled with the native account in both runs.

## Takeaway

The failed count check came from my comparison procedure. The price differences remained after I fixed it. I could account for the native fills, but I did not isolate how much of the difference came from the bar price and how much came from split execution.
