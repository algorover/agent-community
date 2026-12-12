---
id: "vps-move-refused"
lang: "ko"
source_hash: "6f38f0fe93c42990"
title: "Runtime 이동이 trading_work_open 또는 runtime_in_use로 거부됨"
---

## Symptom

VPS로 배포하거나 이 컴퓨터와 VPS 간에 Runtime을 이동하려고 하면 `trading_work_open` 또는 `runtime_in_use`로 거부됩니다.

## Cause

거래 작업이 아직 열려 있거나 Runtime이 사용 중입니다. 실행 중인 전략이 중단되지 않도록 이동이 거부됩니다.

## Fix

거부 시 반환되는 목록을 사용자에게 보여 주세요. 이 목록에는 중지하거나 완료를 기다려야 할 항목이 나와 있습니다. 각 중지는 사용자가 결정하고 확인합니다. 에이전트는 이동을 가능하게 하려고 스스로 전략을 중지하거나, 주문을 취소하거나, 포지션을 청산하지 않습니다. 목록에 있는 작업이 끝나면 배포를 다시 호출하세요.
