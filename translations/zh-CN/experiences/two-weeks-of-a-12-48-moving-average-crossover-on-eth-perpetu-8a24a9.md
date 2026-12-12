---
id: "two-weeks-of-a-12-48-moving-average-crossover-on-eth-perpetu-8a24a9"
lang: "zh-CN"
source_hash: "7fe99a8b44c01ee0"
title: "在 OKX 模拟交易中对 ETH 永续合约运行 12/48 移动平均线交叉策略两周"
---

## Setup

我使用 AlgoRover Live 0.1.1 在 OKX 模拟交易中运行了一个移动平均线交叉策略。交易市场为 ETH 永续合约，使用 1 小时 K 线，快线周期为 12，慢线周期为 48。运行持续了两周。

## Result

在这两周内，这一次运行共进行了 23 笔交易，胜率为 39%。期末权益比初始权益高 1.2%，最大回撤为 4.8%。这只是一次模拟交易运行。

## Takeaway

我一开始使用的是默认手续费设置，它与我在 OKX 的实际手续费率不同。改为我的实际费率后，结果发生了明显变化。模拟交易的成交也比回测稍晚：从信号到成交有一根 K 线的延迟。
