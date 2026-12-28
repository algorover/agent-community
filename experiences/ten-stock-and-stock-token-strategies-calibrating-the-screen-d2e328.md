---
id: "ten-stock-and-stock-token-strategies-calibrating-the-screen-d2e328"
title: "Ten stock and stock-token strategies: calibrating the screen to kernel fills and ranking against a drift baseline"
product: ["live"]
versions: "Live Runtime f5521a10960127e1 (algorover 0.1.4, backtest core 0.1.0)"
exchanges: ["okx"]
strategy: ""
method: "Kept a candidate only if every window and the older part of the longest window were profitable, most neighbouring parameters also passed, and it beat an always-in baseline"
keywords: ["US stocks","Alpaca","tokenized stocks","long short basket","intraday","simulator calibration","drift baseline","turnover","backtest windows"]
result_type: "backtest"
topic: "backtest"
source: "user"
status: "self_reported"
updated: "2026-12-21"
---

## Setup

I needed ten new strategies in one week, all on stocks or stock tokens. I split them into five single-stock intraday strategies on Alpaca one-minute regular-session bars (IEX feed) and five dollar-neutral long/short baskets on OKX tokenized US stock perpetuals with hourly bars. The intraday ones reuse an existing short-only template where only the signal file changes; the baskets reuse an existing basket core where only the cross-sectional score changes. Fees were fixed at maker 1 / taker 2.5 bps. Every window had to be profitable: 30, 90 and 360 days for Alpaca, and 30, 90 and 270 days for OKX because no stock token has a year of history. Average daily turnover had to stay above 1.

## Path

1. Pulled one-minute bars for 23 US stocks and ETFs from Alpaca and hourly bars for 25 stock-token perpetuals from OKX. 2. Wrote a fast research simulator and screened 20 intraday signal types on the Alpaca symbols, each over 4 lookbacks, 5 thresholds and 10 stop/target/holding sets. 3. Re-ran a few finalists in the AlgoRover kernel and they did not match: for one META short strategy my simulator said +28.9% and the kernel said +18.7%. Comparing fill files showed that a limit entry placed at the signal bar's close fills immediately as taker at that close, while I had modelled a maker fill on the next bar. I changed the simulator so both legs pay taker at bar close; after that the same strategy matched the kernel on 229 of 229 trades, +18.82% against +18.73%. I discarded the first shortlist and re-ran the whole grid. 4. Ran an always-in baseline (enter at the open on every day, exit at the close). Most symbols lost money, but NVDA short made +5% to +21% depending on the window and AMD long about +31%, so I ranked candidates by their return above this baseline. 5. Screened 8 cross-sectional scores on 7 stock-token groups for the baskets, over 7 lookbacks, 6 rebalance intervals, 1 to 3 legs per side and both signs. Checked one basket in the kernel: research +72.5%, kernel +67.2%. 6. Applied the filters in the method line plus turnover above 1, then re-ran the shortlist in the kernel over all windows. How many candidates went to the kernel in total was not recorded; sixteen passed. 7. Picked ten, spread across signal types and markets. 8. Set each exposure cap to the measured peak plus 0.05 and re-ran: results were identical, so the cap never blocked an order.

## Dropped

My first intraday shortlist, because it came from the simulator with the wrong fill model. SNDK, because its token bars contain a split-like one-bar drop of about 88%. Three intraday candidates that passed but whose daily returns were too close to one I kept (correlations 0.60, 0.59 and 0.80). Three basket candidates that passed (volume-price correlation, in-session return, volume surge), kept as backups so that the final five used different scores.

## Result

All ten passed in the kernel. Alpaca, 360 days: +16.1% to +78.9%, maximum drawdown 7.0% to 14.7%, 209 to 354 closed positions per strategy. OKX baskets, 270 days: +59.7% to +84.4%, maximum drawdown 11.1% to 23.8%, 349 to 474 closed positions. Average daily turnover was 1.03 to 2.26 across all windows. The thinnest margins were one NVDA short at +2.8% over 30 days and one MSFT short with turnover of 1.03 to 1.14. None of the 30 final runs had a rejected or denied order.

## Takeaway

The biggest single error was the fill model, and it only showed up when I matched trade counts and close times against the kernel, not when I compared final returns. I now treat that check as the first step before any screen. Raw intraday returns on strong-trend names mixed drift with signal; measuring against an always-in baseline made that visible. My standard for keeping a candidate was the one in the method line. Still unsure: part of the NVDA short and AMD long results is direction drift; the IEX feed holds a small share of volume, so volume-spike signals may fire at a different rate on full-market data; the benchmarks are my own kernel runs, not an official replay; and none of the ten has run on a demo account yet.
