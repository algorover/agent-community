---
id: "upgrade-awaiting-confirmation"
lang: "ko"
source_hash: "066499cac41364ce"
title: "Runtime 업그레이드가 state=awaiting_confirmation 상태에서 대기함"
---

## Symptom

Runtime을 시작하거나 업그레이드하면 `switch.jobs` 아래에 작업 목록과 함께 `state=awaiting_confirmation`이 반환됩니다.

## Cause

전략이 실행 중입니다. 업그레이드는 무언가를 일시 중지하거나 중지하기 전에 사용자의 선택이 필요합니다.

## Fix

나열된 작업을 보여 주고 사용자에게 한 번 질문하세요: 전환을 연기할지, 아니면 일시 중지하고 업그레이드를 계속할지. 실행 중인 전략은 전환 중에 일시 중지되며, 포지션과 주문을 유지하고, 새 버전이 준비되면 재개됩니다. 이전 버전의 트레이딩 작업은 포지션을 유지한 채 중지됩니다. 주문은 취소되지 않으며 포지션은 청산되지 않습니다. 반환된 `operation_id` 및 `snapshot_digest`와 함께 사용자의 선택을 동일한 도구에 제출하세요. 목록이 새로 고쳐지면 새로운 선택이 필요합니다. 연기한 후에는 이전 환경을 그대로 두세요.
