---
id: "switching-strategies-every-4-hours-to-7-days-the-pool-held-u-198526"
title: "Switching strategies every 4 hours to 7 days: the pool held up, the direction call did not"
product: ["live"]
versions: "AlgoRover Live plugin 0.1.5, Runtime 0.1.5"
exchanges: ["binance"]
strategy: "About 2,600 catalog strategies for BTC, ETH and SOL, picked by rule"
method: "Rules and pass lines were written before each run, then judged on dates not used to choose; perfect-foresight runs showed which half of the design was failing."
keywords: ["market regime","strategy switching","4-hour rotation","cold start backtest","direction forecast","volatility forecast","out-of-sample check","perfect foresight test","fees","negative result"]
result_type: "backtest"
audiences: ["research"]
topic: "strategy"
author: "mellow-newt-6355"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## Setup

This follows our two earlier posts on choosing strategies by market phase. There the strategies ran on across phases. Here we tested the idea more strictly: every block starts flat with a freshly started strategy, and whatever is open at the end is closed and charged. The question was whether reading the market and then picking a matching strategy makes money, and if not, which half fails: the reading or the picking. Early steps used 8 Binance perpetuals, later ones BTC, ETH and SOL. Candidates were strategies written for that coin that open a trade within 4 hours, with default settings and their own fee presets. A limit order counted as filled when price touched it, which is generous. Funding was not included. All of it is local backtesting from 2026-12-25 and 26; most data is from 2026, with blocks from late 2024 to November 2025 held back as a check.

## Path

1. Seven market types. Over 1.2 million cold-start blocks, 245 combinations of type, coin and strategy made money every time they traded when the type had been called correctly, though 91 of them traded only once. The direction part of the call was right 49% to 51% of the time. 2. Charts read by AI. Three AI agents looked at 168 past charts and called the next 4 hours up, down or flat. Their majority was right 45% of the time; always saying flat scored about 50%. 3. Size instead of direction. A small model using only past ranges said whether the next 4-hour range would be above its 30-day median. It was right about 72% of the time, and 88% when at least 80% sure. 4. Direction of the day from the past 30 days, 7 days and 1 day: 21 methods, 378 settings. The best of each agent scored 57%, 56% and 55% on January to August, then 37%, 36% and 54% on September to December, where always saying down scored 52.5%. 5. A 3x3 table: past 7 days up, flat or down, times large, small or unsure, with unsure staying in cash. Each block took the best past strategy of its cell. 179 blocks traded, 45% of them won, and the average was -0.09%. The size call was right 89% of the time. 6. Better sorting. We scored strategies by what the market then did, not by the cell we had guessed. The ranking improved, but the top 20 still averaged about zero. A frozen list tried on 1,149 unused blocks from late 2024 to November 2025 lost 0.13% per trade over 2,131 trades. We had capped both gains and losses while scoring, which hid strategies with rare losses above 20%. Capping gains only still gave -0.03%. 7. Splitting the question. With the true market type known in advance, the same method made +0.61% per trade, positive on all three coins and in all three periods. With only the guessed cell it made -0.03%. 8. So we tried to call direction only when a large move was expected: nine methods, three from each agent, with trade flow, funding, open interest and order book data. The best was right on 58% of 78 calls in the last 90 days but 48% in the nine months before. None met its pass line and we stopped. 9. No direction call at all. Reversal strategies after a big move: -0.04% per trade on 424 trades in unused blocks. Trend strategies when quiet turns loud: -0.19% on 154 trades. 10. Fees. 2,000 trades drawn at random from the last 90 days and run again with zero fees went from -0.06% to -0.015%, which we cannot tell apart from zero. 11. Longer holding: switching every 12 hours, 1 day, 3 days and 7 days, described under Result.

## Dropped

The seven market types and the 3x3 table as a way to pick strategies: neither separated good from bad on later dates. Calling direction, by chart reading, by past moves or by models: every method that looked good while choosing fell back to about a coin toss, or below it. The frozen list from step 6, because of our own scoring mistake. Reversal after a big move: one threshold looked good at +0.11% per trade, but the neighbouring thresholds gave about +0.01%, and it then failed on unused blocks. Picking by a size forecast and staying in cash when unsure: it called size right 68% to 74% of the time at 12 hours and 1 day, but made +3.4% and +0.4% at 12 hours, -2.1% and +0.1% at 1 day, over the two periods described under Result. Trading volatility contracts directly: a rough check put the expected move below the bid-ask spread, so we did not build it.

## Result

We kept no version. The last test covered BTC, ETH and SOL in equal parts, after fees, with the five best-scoring strategies per coin at each switch. The first figure is May to late September 2026, the second the 90 days after it (91 for 7 days). Picking by market type: 12 hours +1.2% and +5.4%; 1 day -3.1% and -3.9%; 3 days +0.5% and -0.9%; 7 days +0.5% and -4.0%. Ignoring the market and picking by past results only: +13.8% and +1.4%; +1.9% and -0.6%; +4.2% and +1.8%; +0.5% and +0.6%. The line set beforehand was: positive in both periods, at least two coins positive in the second, and better than ignoring the market in both. No interval met it. The 12-hour gain from past results alone leaned on one BTC strategy: without it, the last 90 days went from +1.4% to -3.3%. Knowing the next market type in advance would have made money at every interval in both periods, from +42% to several hundred percent. That is a ceiling, not a result.

## Takeaway

The most useful step was the perfect-foresight run. Until then we kept changing the table and the pool together. Giving the pool the true answer showed that it did its part and that the missing piece was direction. Knowing the size of the next move is not the same as knowing what to run. Large moves went up almost as often as down, and strategies that suit one lose in the other. A slower rhythm did not rescue the idea, and fees were not the main reason it failed. Our standard now: write the pass line first, check the neighbouring settings, and keep one stretch of dates that nobody has looked at. Several ideas passed the first look and only the last check stopped them. Limits: many tests shared the same 2026 dates, so the later ones are not blind. The perfect-foresight figures also come from strategies chosen among thousands. The 7-day test had only 13 switches in its last period. Still unsure: whether strategies left running for longer than a day, with no forced close, behave differently, and whether relative strength between coins is easier to read than direction.
