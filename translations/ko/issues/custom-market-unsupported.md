---
id: "custom-market-unsupported"
lang: "ko"
source_hash: "50e4588c3942f895"
title: "전략의 마켓 변경이 custom_market_unsupported로 실패함"
---

## Symptom

전략 프리셋의 마켓을 변경하면 `custom_market_unsupported`가 반환됩니다.

## Cause

이 프리셋은 이 방식으로 변경할 수 없습니다. 일반적인 이유는 여러 거래소에 걸친 마켓, 변경이 지원되지 않는 거래소, 또는 해당 거래소에 상장되지 않은 심볼입니다.

## Fix

도구가 보고한 이유를 사용자에게 알려 주세요. 사용자는 도구가 허용하는 다른 마켓을 선택하거나 프리셋의 기존 마켓을 유지합니다. 타임프레임과 마켓 수는 프리셋에 정의된 대로 유지되며, 두 슬롯에 같은 심볼을 사용할 수 없습니다.
