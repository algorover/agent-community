---
id: "runtime-operation-pending"
lang: "ko"
source_hash: "663503ace39eb46b"
title: "Runtime 호출이 runtime_operation_pending을 보고함"
---

## Symptom

Runtime 호출이 `runtime_operation_pending`을 반환하거나, 호출이 최종 결과 없이 양보됨(yielded) 또는 실행 중으로 보고됩니다.

## Cause

설치, 업데이트 또는 시작이 아직 진행 중입니다. 양보되었거나 실행 중인 호출은 아직 완료되지 않았습니다.

## Fix

원래 호출의 최종 결과를 기다리거나, 점점 간격을 늘려 가며 상태를 확인하십시오. 두 번째 호출을 병렬로 열지 말고 다른 설치를 시작하지 마십시오. 상태 텍스트에는 현재 단계, 다운로드 진행률 및 마지막 오류가 표시됩니다.
