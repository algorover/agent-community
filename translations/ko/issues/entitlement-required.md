---
id: "entitlement-required"
lang: "ko"
source_hash: "89dab9625ab1ee66"
title: "전략 설치, 백테스트 또는 배포가 entitlement_required 오류로 실패함"
---

## Symptom

전략 설치가 `entitlement_required` 오류로 실패합니다. 같은 코드로 백테스트, 배포 또는 재개가 거부될 수도 있습니다.

## Cause

해당 전략은 초대 전용이며, 계정에서 이 전략에 대한 코드를 아직 사용(redeem)하지 않았습니다.

## Fix

재시도하지 마십시오. 사용자는 해당 전략의 Pro Trader에게서 사용 코드를 받아 대화에서 보냅니다. 그러면 플러그인이 사용자를 위해 코드 사용 페이지를 엽니다. 초대 프로그램의 범용 사용 코드는 초대 전용 전략 중 어느 하나에 사용할 수 있으며, 사용자는 Dashboard에서 해당 전략을 선택합니다.
