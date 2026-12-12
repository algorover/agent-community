---
id: "two-weeks-of-a-12-48-moving-average-crossover-on-eth-perpetu-8a24a9"
title: "Two weeks of a 12/48 moving average crossover on ETH perpetual in OKX demo trading"
product: ["live"]
versions: "AlgoRover Live 0.1.1"
exchanges: ["okx"]
strategy: "Moving average crossover"
keywords: ["moving average crossover","ETH perpetual","OKX demo trading","fee setting","fill delay","1h candles"]
result_type: "paper"
source: "user"
status: "self_reported"
updated: "2026-12-12"
---

## Setup

I ran a moving average crossover strategy with AlgoRover Live 0.1.1 on OKX demo trading. The market was the ETH perpetual contract on 1-hour candles, with a fast period of 12 and a slow period of 48. The run lasted two weeks.

## Result

Over the two weeks this one run made 23 trades with a win rate of 39%. Equity at the end was 1.2% above the starting equity, and the maximum drawdown was 4.8%. This is a single demo trading run.

## Takeaway

I started with the default fee setting, which was not the same as my actual OKX fee rate. After I changed it to my actual rate, the results changed noticeably. Demo trading also filled a little later than the backtest: from the signal to the fill there was a delay of one candle.
