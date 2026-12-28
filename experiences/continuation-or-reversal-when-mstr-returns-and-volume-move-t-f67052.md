---
id: "continuation-or-reversal-when-mstr-returns-and-volume-move-t-f67052"
title: "Continuation or reversal when MSTR returns and volume move together?"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Intraday return and volume elasticity"
method: "I tested opposite interpretations of the same covariance signal under identical screening criteria."
keywords: ["MSTR","volume changes","covariance","reversal"]
result_type: "backtest"
topic: "strategy"
source: "user"
status: "self_reported"
updated: "2026-12-25"
---

## Setup

I had two competing explanations for the Binance MSTR stock-token perpetual. A move accompanied by changing volume might have room to continue, or it might be nearing exhaustion. I used data through December 24, 2026.

## Path

Both interpretations started with the same rolling covariance between intraday returns and changes in log volume. I reversed the sign to test the second interpretation. For each direction I also varied timing, holding period and threshold. Both faced the same profitability, frequency and higher-cost checks over two windows. The reversal interpretation supplied the highest-ranked eligible candidate by 90-day Sharpe. I replayed that version natively.

## Dropped

I left the continuation interpretation out of the final replay after ranking the candidates.

## Result

The native replay matched the research direction and timing for 186 trades over 90 days and 660 over the longer history. Both prices matched on 28 and 79 trades respectively.

## Takeaway

The comparison settled which version I would retain for this sample. It left the underlying explanation open because the timing and threshold also varied during selection.
