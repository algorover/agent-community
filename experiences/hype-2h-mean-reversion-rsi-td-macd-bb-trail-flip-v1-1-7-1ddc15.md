---
id: "hype-2h-mean-reversion-rsi-td-macd-bb-trail-flip-v1-1-7-1ddc15"
title: "HYPE 2h Mean Reversion | RSI TD MACD BB Trail Flip v1.1.7"
title_zh: "HYPE 2 小时均值回归｜RSI TD MACD 布林带追踪止盈 v1.1.7"
product: ["live"]
versions: "strategy 1.1.7, backtest engine 1.231.34"
exchanges: ["binance","okx"]
strategy: "RSI TD MACD BB Trail Flip"
keywords: ["HYPE perpetual strategy","mean reversion","TD sequence","MACD histogram","RSI filter","Bollinger Bands","trailing stop","2-hour crypto strategy"]
result_type: "backtest"
topic: "strategy"
source: "team"
status: "team_run"
updated: "2026-12-18"
---

## 1. 策略基础逻辑

**在币安 HYPEUSDT 永续合约的 2 小时 K 线上，动能偏弱时价格刚开始回升就做多，动能偏强时价格刚开始回落就做空，想抓住随后的一小段反弹或回调。**

这个策略同时看四样东西。TD 计数看连续几根 K 线的收盘价高于（或低于）4 根前的收盘价。MACD 柱看最近 5 个值，判断动能是不是还偏在一边。RSI 用来确认行情还没有朝开仓方向走得太远。布林带用来排除已经在带外的价格。假设 HYPE 收在 30，这已经是连续第 2 根收盘价高于 4 根前收盘价的 K 线，最近 5 个 MACD 柱都小于 0，RSI（14）是 40，低于 50 减 7，布林上轨在 31，那么策略按市价买入。之后某根 K 线最高价到 30.30（比开仓价高 1%）时，启动追踪止盈。假设随后最高涨到 30.60，止盈线就在它下方 0.2%，约 30.54。另外还有一道亏损退出：某根 K 线最低价碰到 28.50（比平均开仓价低 5%）时平仓。以上价格都是假设。主要风险是开仓后行情继续单边走。默认 2.5% 的硬止损是关闭的，亏损只靠 5% 的亏损退出来限制。而且只在 K 线收完后检查，实际成交可能比设定的价位差不少。

## 2. 参数规则

- **可部署所**　AlgoRover Live 上可以部署到 BINANCE 和 OKX。
- **品种周期**　HYPEUSDT 永续合约（回测用币安数据），2 小时 K 线，按最新成交价生成。启动时先载入 60 天历史数据来预热指标。
- **确认时点**　每根 2 小时 K 线收完后检查一次信号和离场。
- **指标参数**　RSI 14（Wilder 平滑）。MACD 快线 12、慢线 26、信号线 9，看最近 5 个柱值。布林带 20 根、2 倍标准差（总体标准差）。TD 计数用当根收盘价和 4 根前的收盘价比较。
- **做多**　当根收盘价高于 4 根前收盘价，而且正好连续第 2 根；最近 5 个 MACD 柱都小于 0；RSI 不高于 50 减 7；收盘价不高于布林上轨。只在没有持仓、没有挂单时开仓。
- **做空**　当根收盘价低于 4 根前收盘价，而且正好连续第 2 根；最近 5 个 MACD 柱都大于 0；RSI 不低于 50 加 7；收盘价不低于布林下轨。只在没有持仓、没有挂单时开仓。
- **无信号**　任一条件不满足，或者已经有持仓、有挂单时，不开仓。
- **下单方式**　信号 K 线收盘后按市价下单，不挂限价单，也不改价。
- **仓位**　每次开仓用当前权益的 30%，总敞口上限 36%，等效杠杆上限 10 倍。
- **杠杆**　默认 1 倍。
- **加仓**　不加仓，只在没有持仓时开仓。
- **止盈**　某根 K 线最高价比开仓价高 1% 时（做空看最低价比开仓价低 1%），启动追踪止盈。止盈线跟着最高价（做空跟着最低价）走，距离 0.2%，只往有利方向移动。K 线最低价碰到止盈线时（做空看最高价），只减仓平掉。
- **止损**　硬止损默认关闭，打开后距离开仓价 2.5%。亏损退出一直开着：做多时某根 K 线最低价比平均开仓价低 5% 或更多（做空时最高价高 5% 或更多），就撤掉挂单，只减仓平掉，一直重复到完全平仓、没有挂单为止。
- **持仓期限**　没有时间限制。
- **反手**　追踪止盈或硬止损平仓的那根 K 线上如果也有开仓信号，要等确认已经平完、没有挂单后再开新仓。这个延后的信号只对这根 K 线有效。

## 3. 回测效果

AlgoRover｜365 天　2025-12-18 至 2026-12-18，累计 -5.65%，最大回撤 9.17%，81 笔平仓，胜率 65.43%。
AlgoRover｜90 天　2026-09-19 至 2026-12-18，累计 -4.13%，最大回撤 5.34%，16 笔平仓，胜率 56.25%。

90 天样本是 365 天样本的最后一段，两组结果有重叠。365 天回测里，表现最好的一笔是做空：2026-02-03 14:00 UTC 在 36.177 开仓，同日 16:00 UTC 在 34.184 平仓，涨跌幅 +5.51%。表现最差的一笔也是做空：2026-06-16 02:00 UTC 在 67.313 开仓，06:00 UTC 在 71.816 平仓，涨跌幅 -6.69%。成交记录里没有写平仓原因。回测用币安历史 K 线数据和默认参数，所有模拟成交的滑点都是零，结果里没有算资金费。手续费是挂单 2 个基点、吃单 5 个基点。模拟结果不代表实盘结果。

## 1. Strategy Logic

**On 2-hour bars of the HYPEUSDT perpetual on Binance, the strategy buys when price starts turning up inside a weak momentum phase, sells short when it starts turning down inside a strong one, and tries to catch the short rebound or pullback that follows.**

The idea combines four checks. A TD count measures how many bars in a row closed above (or below) the close four bars earlier. The last five MACD histogram values show whether momentum is still stretched one way. RSI checks that the market is not already extended in the trade direction, and the Bollinger Band filter rules out entries beyond the band. If HYPE closes at 30 on the second bar in a row above the close four bars earlier, the last five histogram values are all negative, RSI(14) is 40 (below 50 minus 7), and the upper band is at 31, the strategy buys at market. The trailing exit starts once a bar's high reaches 30.30 (1% above entry). If the peak is then 30.60, the stop sits 0.2% below it at about 30.54. A separate loss exit closes the position if a bar's low touches 28.50 (5% below the average entry). These prices are assumed for illustration. The main risk is a trend that keeps going after entry, because the default 2.5% hard stop is off and only the 5% loss exit limits losses. Exits are checked only on completed bars, so fills can land well past the stated levels.

## 2. Settings and Rules

- **Exchanges**　Can be deployed on AlgoRover Live on BINANCE and OKX.
- **Market, timeframe**　HYPEUSDT perpetual (Binance in the backtest), 2-hour bars built from last prices. 60 days of history are loaded at start to warm up the indicators.
- **Check timing**　All signals and exits are checked once per completed 2-hour bar.
- **Indicators**　RSI 14 (Wilder smoothing). MACD 12/26 with a 9-period signal line, using the last 5 histogram values. Bollinger Bands 20 periods, 2 standard deviations (population). The TD count compares each close with the close four bars earlier.
- **Long**　The current close is above the close four bars earlier for exactly the 2nd bar in a row, all 5 latest MACD histogram values are below 0, RSI is at or below 50 minus 7, and the close is at or below the upper band. Only taken when flat with no pending orders.
- **Short**　The current close is below the close four bars earlier for exactly the 2nd bar in a row, all 5 latest histogram values are above 0, RSI is at or above 50 plus 7, and the close is at or above the lower band. Only taken when flat with no pending orders.
- **No signal**　If any condition fails, or a position or order is already open, nothing is opened.
- **Orders**　Market orders at the signal bar's close. No limit orders and no repricing.
- **Size**　Each entry uses 30% of current equity, capped at 36% total exposure and an equivalent leverage of 10x.
- **Leverage**　1x by default.
- **Adding**　No adding. Entries happen only from flat.
- **Take profit**　The trailing stop arms once a bar's high reaches 1% above entry (or a bar's low reaches 1% below entry for shorts). It follows the highest high (or lowest low) at a 0.2% offset and only moves in the trade's favor. When a bar's low touches it (or a bar's high for shorts), the position is closed reduce-only.
- **Stop loss**　Off by default. If turned on, the hard stop is 2.5% from the entry price. The loss exit is always on: if a bar's low is 5% or more below the average entry price for a long (or a bar's high 5% or more above it for a short), open orders are cancelled and the position is closed reduce-only. This repeats until the account is flat with nothing pending.
- **Holding time**　No time limit.
- **Reversal**　If a trailing or hard stop closes a position on a bar that also has an entry signal, the new entry waits until the close is confirmed flat with no pending orders. The deferred entry is valid for that bar only.

## 3. Backtest Results

AlgoRover | 365 days Dec 18, 2025 to Dec 18, 2026. -5.65%, max drawdown 9.17%, 81 closed trades, 65.43% wins.
AlgoRover | 90 days Sep 19, 2026 to Dec 18, 2026. -4.13%, max drawdown 5.34%, 16 closed trades, 56.25% wins.

The 90-day window is the last part of the 365-day window, so the two results overlap. In the 365-day run, the best trade was a short opened at 36.177 on Feb 3, 2026 at 14:00 UTC and closed at 34.184 at 16:00 UTC the same day, a +5.51% move. The worst was a short opened at 67.313 on Jun 16, 2026 at 02:00 UTC and closed at 71.816 at 06:00 UTC, a -6.69% move. The trade records do not give an exit reason. The backtest ran on Binance historical bar data with default settings. Every simulated fill had zero slippage, and funding payments are not shown. Fees were 2 basis points for maker fills and 5 basis points for taker fills. Simulated results do not represent live trading results.
