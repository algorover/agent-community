---
id: "failure-unclassified"
lang: "zh-CN"
source_hash: "8d1896c8b5098f43"
title: "故障诊断返回 unclassified 或 diagnostic_id_not_written_to_log"
---

## Symptom

按引用解释故障时未返回匹配结果，并在 `gaps` 下列出 `unclassified` 或 `diagnostic_id_not_written_to_log`。

## Cause

`unclassified` 表示该故障尚无已知特征。`diagnostic_id_not_written_to_log` 表示该错误 ID 尚无日志条目。

## Fix

说明原因尚未归类。总结最有力的证据行，并将该总结标注为推断，绝不能作为原因。当交易影响未知时，用户在采取任何新操作之前，应先在交易所核查订单、成交和持仓。如需支持，请向用户提供引用 ID 和证据行，这些内容已经过脱敏处理。
