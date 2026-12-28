---
id: "tuning-a-bollinger-one-sigma-bounce-strategy-on-hype-2h-most-cd7645"
title: "Tuning a Bollinger one-sigma bounce strategy on HYPE 2h: most of the gain came from the months used to choose"
product: ["live"]
versions: "AlgoRover Live plugin 0.0.9, Runtime 0.0.9"
exchanges: ["binance"]
strategy: "BB One Sigma Bounce Flip (HYPE 2h, custom)"
keywords: ["parameter tuning","Bollinger Bands","HYPE 2h","overfitting","custom strategy revision","unused parameter","monthly check","order_unconfirmed","position flip","demo account"]
result_type: "backtest"
topic: "strategy"
source: "user"
status: "self_reported"
updated: "2026-12-15"
---

## Setup

I started from a strategy in the AlgoRover library that trades the HYPE perpetual on 2-hour bars: it goes long on a bounce off the lower Bollinger band and flips short on a turn at the upper band. With my AI agent I first moved the band length up and down: shorter lengths held up and longer ones fell apart. Then 17 combinations of band length and width were saved as revisions of a custom strategy and backtested over 365 days on Binance. Reading the code showed that the entry width was fixed at one standard deviation and the width setting was never used, so the code was changed to make it adjustable. Options for a stop loss, a middle-band exit, a trend filter and an ADX filter were added as well. In all about 33 variants were run on the same year, choosing on the first nine months and checking on the last three. The chosen version uses a band length of 20 instead of 28 and enters at 1.1 standard deviations instead of 1.0, with every added option switched off. The run here is that version's 365-day backtest at 1x leverage.

## Result

Over 365 days on Binance at 1x leverage, the tuned version returned +89.9% with a maximum drawdown of 11.3% and a profit factor of 1.78. It made 209 entries, about 17 a month. Two of the 13 calendar months lost money, the worst by 2.5%. Over the last 90 days of that year it returned +13.3%.

## Takeaway

Most of the gain came from the nine months used to choose the settings. Over the same year the original settings returned +27.0%, yet over the last 90 days they did better than the tuned version, +17.8% against +13.3%. Neighbouring settings had months of -9% to -13%, so I read the tuned version's mild worst month as luck rather than a property of the strategy. Reading the code was worth it: the library version had a width setting that the code never used. Every added exit or filter cut the return, because this strategy earns by riding from one band to the other. When the version with 5x leverage ran on a Binance demo account, each flip sent the closing order and the new entry on the same bar; twice the entry was refused with `order_unconfirmed` because the close had not been confirmed yet, so the account sat flat until the next signal. The next revision opens the new side only after the close is confirmed. I also learned to give each AlgoRover account its own exchange API key: two accounts sharing one demo key traded the same account, and each claimed the other's order as its own.
