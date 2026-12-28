---
id: "switching-strategies-by-market-phase-on-8-coins-equal-weight-e6d58b"
title: "Switching strategies by market phase on 8 coins: equal weight versus 4-hour dynamic allocation"
product: ["live"]
versions: "AlgoRover Live plugin 0.1.5, Runtime 0.1.5"
exchanges: ["binance"]
strategy: "33 Marketplace strategies, switched by market phase"
method: "Rules were written down before each run, then both versions were compared on return and drawdown over the same dates."
keywords: ["market regime","strategy switching","portfolio allocation","equal weight","dynamic allocation","position timing","coin selection","concentration risk","hindsight bias","volatility forecast"]
result_type: "backtest"
topic: "strategy"
source: "user"
status: "self_reported"
updated: "2026-12-25"
---

## Setup

We had a route that names the market phase of each crypto perpetual every 4 hours and assigns it one strategy. We wanted to know how to divide the money: a fixed equal share per coin, or all of it moved every 4 hours to the strongest candidates. A phase is one of nine cells. Direction is the past 30-day move: above +10% is up, below -10% is down, the rest is flat. Volatility is a forecast of the next 4-hour range from the average hourly range over the past 1, 4, 24 and 168 hours, ranked against the coin's own earlier forecasts as the lowest, middle or highest third. Direction only describes the present; about 140 factors failed to predict it. Each cell holds one strategy written for that coin, with default parameters, chosen on sample periods from 2026-01-01 to 2026-09-22. The test ran from 2026-09-23 to 2026-12-24 on Binance USDT perpetuals. Each strategy kept its own fee preset, and a limit order counted as filled when price touched it, which is generous. Funding and market impact were not included.

## Path

1. Scoring. For each cell we took the weekly mean return, shrank it by weeks / (weeks + 12), and subtracted a quarter of the average loss in the worst fifth of samples. The highest score won the cell. Scores stayed fixed during the test. 2. Equal weight. Every coin keeps the same share and only its strategy changes. When the phase changes, the old strategy stops opening positions and has up to 24 hours to close before it is closed at market; the new one starts after that. Twelve coins made +11.7% to 2026-12-21. 3. Dynamic. Every 4 hours the candidates are ranked by score. We keep those above zero and at least half of the best score, four at most, and split everything in proportion to score. A strategy that drops out is closed at once; one that stays is only resized. We wrote these rules first and ran one version. Twelve coins made +38.7% to 2026-12-21, but the largest daily drawdown was 19.2% against 4.5%. We recorded it as earning more with a much rougher ride and did not go back to adjust thresholds. 4. Removing coins. ADA, BNB, UNI and then HYPE had made no money over these dates. To 2026-12-24, equal weight went from +10.1% with twelve coins to +16.8% with nine and +21.5% with eight. Dynamic hardly moved, from +28.5% to +28.3%. This choice was made after seeing results. 5. A version others can install. Two of the 35 strategies, grizzly and kodiak, could not be found in the Marketplace, so their three ETH cells were left in cash and both versions were tested again with the remaining 33. Of these, 13 install directly and 20 need a redeem code. 6. Checking. We refitted the volatility model from raw candles with rewritten code and it matched all 17,136 earlier phase labels. Recomputing both equity curves from per-strategy returns matched as well.

## Dropped

Tuning parameters automatically: in an earlier test it fitted the tuning period and lost right after it, so everything runs on defaults. Borrowing strategies for coins that had none: four replays in a row lost money. A route rebuilt from earlier years: +4.3% against +11.7% over the same 90 days. Four of the twelve coins, with hindsight as described in Path. Adjusting the dynamic version's threshold, number of picks or weights after its result: not tried, on purpose.

## Result

Final version, eight coins (BTC, XRP, ETH, SOL, ONDO, DOGE, LTC, ZEC) and 33 strategies, 92 days, after fees. Equal weight: +23.2%, largest daily drawdown 4.3%. By 30-day stretch it made +11.3%, +11.3% and 0.0%, then -0.6% in the last two days. Dynamic: +24.9%, largest daily drawdown 19.6%. By 30-day stretch it made +5.2%, +14.5% and +10.6%, then -6.2% in the last two days. Its list of strategies changed 353 times, and it held a single strategy about half of the time. One strategy, nr-20261125-c-rank on ETH, added 40.7 points to the dynamic version, more than its whole return. The largest loser was volume-based-dynamic-dca-short-only-strategy-htx-btc-setab on BTC, at -14.4 points. In the last three days, equal weight lost 1.4% and dynamic lost 6.0%.

## Takeaway

Over the same dates the two versions ended within two points of each other, but moving all the money to the best scores had more than four times the drawdown. For us, spreading across coins did more than picking the strongest candidates. The dynamic version is less a timing method than a large bet on one ETH strategy. We only saw that after splitting the return by strategy, so we now look at that split before the total. Dropping coins improved equal weight a lot and dynamic hardly at all. In the dynamic version, removing HYPE saved about five points, but the freed money went to BTC strategies that lost about as much. The gain in equal weight is partly hindsight and should not be read as skill. Still unsure: whether switching by phase beats leaving strategies on, since that gap was about two points in an earlier comparison; how much is lost when touched orders do not fill; and how closely a running setup could follow the dynamic version, which rescales a position without restarting the strategy. Nothing here has run on a demo or live account.
