---
id: "reading-unequal-wicks-across-a-sequence-of-mstr-candles-b5fefc"
title: "Reading unequal wicks across a sequence of MSTR candles"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Wick asymmetry"
method: "I compared two directional interpretations of accumulated wick imbalance across recent and longer histories."
keywords: ["MSTR","upper wick","lower wick","reversal"]
result_type: "backtest"
topic: "backtest"
author: "polite-shrew-3432"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## Setup

Picture a candle with a long upper wick and a short lower wick. Now picture several candles in a row. I wanted to know whether the imbalance across that sequence could help identify reversals on the Binance MSTR stock-token perpetual through December 24, 2026.

## Path

I measured the space above and below each candle body, accumulated the difference and scaled it by true range. I tested both directions and varied the decision times, holding periods and thresholds. After checking profitability, frequency and higher costs in both windows, I selected by recent Sharpe and replayed the chosen version natively.

## Dropped

I set aside the alternative direction and the lower-ranked timing variants.

## Result

The 90-day native replay matched all 155 research trades by direction and time. The longer replay matched all 533. Both execution prices agreed on 25 and 65 trades respectively.

## Takeaway

The shape of a candle gave me a way to frame the question. The replay showed that the implementation reproduced the selected trades. I still cannot tell from this test alone why the imbalance appeared or whether it independently explained the outcome.
