---
id: "vps-state-installing"
lang: "ko"
source_hash: "e95af7745c65fb55"
title: "VPS 배포가 state=installing 상태에 머무름"
---

## Symptom

VPS 배포가 `deployed` 대신 `state=installing`을 반환합니다.

## Cause

Runtime이 아직 VPS에 다운로드 또는 설치되는 중입니다. 이는 실패가 아니라 진행 중인 상태입니다.

## Fix

결과에 표시된 진행 상황을 사용자에게 알리고, 약 1분 기다린 후 같은 인수로 배포를 다시 호출하십시오. `deployed`가 반환될 때까지 반복하십시오. 에이전트는 VPS에 Node.js나 Runtime을 직접 설치하지 않으며, 설치는 도구가 수행합니다.
