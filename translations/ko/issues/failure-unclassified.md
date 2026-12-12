---
id: "failure-unclassified"
lang: "ko"
source_hash: "8d1896c8b5098f43"
title: "실패 진단이 unclassified 또는 diagnostic_id_not_written_to_log를 반환함"
---

## Symptom

참조로 실패를 설명하면 일치 항목이 반환되지 않고 `gaps` 아래에 `unclassified` 또는 `diagnostic_id_not_written_to_log`가 표시됩니다.

## Cause

`unclassified`는 해당 실패에 아직 알려진 시그니처가 없다는 뜻입니다. `diagnostic_id_not_written_to_log`는 해당 오류 ID에 아직 로그 항목이 없다는 뜻입니다.

## Fix

원인이 분류되지 않았다고 말하십시오. 가장 유력한 증거 라인을 요약하고, 그 요약을 원인이 아닌 추론으로 표시하십시오. 거래에 미친 영향을 알 수 없는 경우, 사용자는 새로운 조치를 취하기 전에 거래소에서 주문, 체결 및 포지션을 확인합니다. 지원을 요청할 때는 사용자에게 참조 ID와 증거 라인을 제공하십시오. 증거 라인은 이미 민감 정보가 가려져 있습니다.
