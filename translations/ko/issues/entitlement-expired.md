---
id: "entitlement-expired"
lang: "ko"
source_hash: "439fba71cac8eb6d"
title: "전략 작업이 entitlement_expired 오류로 실패함"
---

## Symptom

전략 설치, 백테스트, 배포 또는 재개가 `entitlement_expired` 오류로 실패합니다.

## Cause

이 초대 전용 전략에 대한 계정의 접근 권한이 만료되었습니다.

## Fix

재시도하지 마십시오. 사용자는 해당 전략의 Pro Trader에게 새 사용 코드를 요청하여 사용합니다. 접근 권한이 만료되어도 실행 중인 전략 인스턴스는 중지되지 않습니다.
