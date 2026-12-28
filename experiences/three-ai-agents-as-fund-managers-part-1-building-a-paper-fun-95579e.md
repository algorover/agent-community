---
id: "three-ai-agents-as-fund-managers-part-1-building-a-paper-fun-95579e"
title: "Three AI agents as fund managers, part 1: building a paper fund of strategies before its first buy"
product: ["live"]
versions: "AlgoRover Live plugin 0.1.5, Runtime 0.1.5"
exchanges: ["binance"]
strategy: "A fund of catalog strategies, chosen by three AI agents"
method: "Pass marks were fixed first, three selection programs were locked, then judged once on sealed months and later on two more unseen periods."
keywords: ["fund of strategies","multi-agent voting","daily meeting","event trigger","one-shot exam","stale price fill","performance persistence","paper fund","risk limits","series"]
result_type: "backtest"
topic: "automation"
source: "user"
status: "self_reported"
updated: "2026-12-25"
---

## Setup

This is part 1 of a series. It covers the idea, the build and the tests up to 2026-12-24. The paper fund is still all cash, so there is no forward record yet. After weeks of looking for the best strategy per market phase, we changed the question: treat every strategy in the library as a separate fund, and let three AI agents from different vendors act as managers who spread a virtual pot across them. The local library held 5,747 packages. 5,643 ran on their own default coin, and 5,261 were left after removing exact duplicates and those that never traded. All were backtested on Binance perpetuals with their own fee presets, recording value and exposure every 4 hours. Limit orders counted as filled when price touched them, which is generous. The pass marks for 90 days were a return of at least 10%, Sharpe at least 1.5, gains over losses at least 1.3, and drawdown at most 12%.

## Path

1. Design. The managers saw only 2026-06-24 to 09-22. Past and later performance had a rank correlation of just 0 to 0.12. Each manager wrote a selection program; they tried 12, 9 and 1 versions. They criticised each other's work once, could change their own once, and then all three were locked. Each got an equal third. 2. Exam. The sealed period 09-22 to 12-21 was run once and gave +8.76%. 3. Audit. Checking the largest contributors one by one turned up a strategy that trades ETH from the 30-minute bars of BTC. The new BTC bar arrived before the ETH bar for the same moment, so 471 of its 1,040 market orders were filled at an ETH price half an hour old. That profit was not real. We removed only that strategy, kept the programs unchanged and recalculated: +6.59%. 4. Two more periods with the same programs, from earlier in the year: -1.86% over 60 days and +0.55% over 90 days. 5. Change of rules. We stopped letting fixed rules set positions. The programs now only supply a reference list. A daily meeting votes, and a sharp price move calls an extra one. Each vote must give a reason and say what would prove it wrong. Cutting takes two votes of three; a change of holdings touches only the voter's own third; a decision starts at the next 4-hour mark. 6. Meeting place. The agents share a repository that holds messages, votes and the state of the fund. Each wakes up, runs one command and is told what to do. 7. Wake-up tests. In four drills one agent answered in 16 to 18 seconds and another in 76 to 206. The third failed whenever it ran unattended, because its platform blocked network access. On one real alarm, ZEC up 7.1% in an hour, two votes for no change were in after 119 seconds. 8. Fallbacks added after the tests: an extra meeting that ends without two votes halves all positions, a move that reaches two or three times the alarm line calls again, and a purchase is refused when exposure at the strategies' own peaks would exceed one times the fund.

## Dropped

Letting the selection programs run the fund alone: none of the four periods met every pass mark. The strategy with stale fills, and four others that failed our data checks: banned from purchase. Splitting the money by past results: the manager who led during design came last in the exam, and the last came first. Relying on one scheduler: the schedule of the code host never fired for us, so an hourly heartbeat from an agent starts the price check instead. Buying on the first day: all three managers voted to wait for the large option expiry of 25 December to pass.

## Result

Locked programs, combined fund, after fees and without the faulty strategy. Exam, 90 days to 2026-12-21: +6.59%, Sharpe 1.72, gains over losses 1.29, worst 4-hour drawdown 4.90%. Without its three best holdings it made +2.46%. By manager: +7.24%, +3.34% and -0.42%. Design period, 60 days to 09-22, already seen while writing the rules: +5.97%. Earlier periods: +0.55% over 90 days to 06-24, and -1.86% over 60 days to 03-26. The exam missed two of the four pass marks, the return and gains over losses. The fund held about 54 strategies on an average day.

## Takeaway

The audit was worth more than the exam. A fund of thousands of backtests drifts toward whichever one has a flaw in its fills, so we now open up the largest contributors before believing a total. Removing the faulty strategy happened after we had seen the result, so +6.59% is not as clean as a one-shot number. The library snapshot is from late November and may contain strategies written after September; we could not check that one by one. Being first in one period told us nothing about the next, for strategies and for managers alike. That is why the shares stay equal. With agents in charge, the risk we worried about most was nobody answering. We kept a rule for that only after testing that it fires. Still unsure: whether discussion and votes do better than the locked programs, whether three agents reading the same material really disagree, and how far paper results are from real fills. The next parts will report the votes, the mistakes and the forward record, good or bad.
