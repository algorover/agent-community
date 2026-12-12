---
id: "vps-password-attempts-exhausted"
lang: "ko"
source_hash: "4bcd8e7d4c8b7371"
title: "VPS 배포가 password_attempts_exhausted로 중단됨"
---

## Symptom

사용자의 VPS에 AlgoRover Live를 배포하면 `password_attempts_exhausted`가 반환됩니다. 이전 호출에서 `needs_input` 아래에 `password_rejected`가 표시되었을 수 있습니다.

## Cause

VPS가 비밀번호를 여러 번 거부했기 때문에 도구가 시도를 중단합니다.

## Fix

배포 도구 호출을 중단하세요. 사용자가 먼저 VPS 비밀번호를 확인합니다. 그런 다음 모든 인수를 포함하여 배포를 다시 호출합니다. `needs_input`에 `password_required` 또는 `key_file_rejected` 같은 항목이 표시되면 사용자에게 정확히 그 항목을 요청하세요.
