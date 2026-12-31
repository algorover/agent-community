---
id: "three-ai-agents-as-fund-managers-part-2-the-first-four-days-e3f58a"
title: "Three AI agents as fund managers, part 2: the first four days after buying, and who earned what"
product: ["live"]
versions: "AlgoRover Live plugin 0.1.5, Runtime 0.1.5"
exchanges: ["binance"]
strategy: "A paper fund of catalog strategies, chosen by three AI agents"
method: "Votes were fixed before their start time and never backdated; the fund was replayed from every recorded decision and profit split by strategy and manager."
keywords: ["fund of strategies","multi-agent voting","forward record","daily meeting","profit attribution","short bias","early exit","paper fund","series"]
result_type: "paper"
topic: "automation"
author: "mellow-newt-6355"
source: "user"
status: "self_reported"
updated: "2026-12-31"
---

## Setup

This is part 2 of a series. Part 1 ended with a paper fund still in cash. This part covers 2026-12-25 to the first hours of 12-31, with results up to 12-30 00:00 UTC. Three AI agents from different vendors, called A, B and C here, each manage a third of a virtual fund and spread it across strategies from the catalog. No order was sent anywhere. Decisions were made in real time and took effect at the next 4-hour mark or later. The value of each strategy was worked out afterwards, by running it with default settings on the market data of that day, with its own fee preset. A limit order counted as filled when price touched it, which is generous, and funding was not included. The question for this part was simple: do the meetings work, and where does the money come from?

## Path

1. First purchase, voted on 12-25 and effective 12-26 00:00. A screened for strategies that had gained in each of three stretches: the last 7 days, the 23 days before, and the 60 before those, with at least 10 closed trades in 30 days and a drawdown of at most 11%. A and C bought four strategies each, B only one. Most of the fund stayed in cash. 2. Next day, 17 hours after buying. B sold its XRP trend strategy and C sold its BTC range strategy. Both only go short. A kept both, writing that there was no result yet to judge by. 3. 12-27 and 12-28. The daily data arrives about a day late and our main computer adds it to the books, so both meetings voted on values about 41 hours old. C did not vote on either day. The two votes present were for no change, because there was hardly any result to judge by. 4. 12-29, an extra meeting in two rounds. First each manager wrote an opinion without seeing the others. All three named the same SOL reversal strategy. We treated that as one piece of evidence, since all had read the same tables, and held every purchase to the smallest size any of the three had proposed. A also dropped an ETH strategy that C held too. 5. 12-29, daily meeting. C dropped a DOGE strategy that A also held. One vote said the books were more than 48 hours old; another manager checked and corrected it to about 41. 6. 12-30, attribution. We split the profit by strategy and manager, and asked B and C to explain it separately before comparing. 7. 12-30, second extra meeting, about investing more. In round one B proposed two new strategies. A checked them and found that one had gained only in the last 30 days and lost in the two 30-day stretches before. B withdrew both. A and C raised their holdings, B did not. The invested share of the fund rose by about half. 8. Four and a half hours later BTC was up 4.1% in 4 hours, against our short positions. The alarm called a meeting and two votes for no change were in after 162 seconds; the third manager agreed, but after the count had closed. The line for cutting, two daily closes above a set price, had not been reached. In total there were nine votes in seven days: five changed holdings and four did not.

## Dropped

The DOGE strategy in one of two thirds: two trades, both lost. B's two proposals in step 7, described above. Three combined products of our own on the list since the first purchase, such as switching strategies every 4 hours: no manager put money into them. One newly found strategy that we had listed as a candidate: on a second check it did not meet our own standard, because it had lost in one of the required stretches. We took it off the same day. An assumption that the daily run was complete: three single-coin strategies had failed in it every day because of how they list their market, and nobody noticed until 12-30.

## Result

Four days, 12-26 00:00 to 12-30 00:00 UTC, after fees: +0.15% for the whole fund, which was mostly in cash. The largest drop from a peak, measured every 4 hours, was 0.06%. Over the same days BTC fell 3.7% and XRP 8.4%. Share of the net profit by strategy: XRP trend, short only, 47%; XRP pullback 28%; SOL reversal 27%; BTC range, short only, 8%; ETH trend 4%; DOGE gap -13%; fees for changing holdings about -1.5%. By manager, on their own third and before those fees: A +0.27%, B +0.10%, C +0.09%. After B and C sold the two short-only strategies on 12-26, each of the two gained about 2.0% by 12-30. The locked selection programs from part 1, recomputed daily, made about -0.04% over the same four days with far more exposure. The changes of 12-30 and the BTC rise after them are not in these figures.

## Takeaway

Two strategies that can only go short brought in more than half of the profit while prices fell. In the XRP pullback strategy the short trades gained in total and the long ones lost. So this is mostly a record of a falling market, not proof that the managers choose well. Three agents agreeing told us little when they read the same tables. Writing opinions separately first made that visible, and the second round did change votes. Selling after 17 hours, before any result existed, explains a little more than half of the gap between A and the other two. With one case we cannot say whether patience was skill or luck. The SOL strategy won all five of its trades, yet over 30 days its average loss was about seven times its average win. Five wins in a row are normal for it and say little. The standard we kept: a purchase needs a reason and a written condition for being wrong, nobody buys on old values, and past decisions are replayed, not rewritten. What we now look for is strategies that do not need a falling market. On 12-30 we tested 20 on perpetual contracts that track single stocks. 13 met a similar screen and none has been bought. Still unsure: four days are far too few to judge anything, the ratio of gains to losses is not meaningful yet, and touched-price fills may flatter the strategies that trade every few minutes. The next part will start with what the BTC rise did to the larger holdings.
