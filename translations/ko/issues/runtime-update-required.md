---
id: "runtime-update-required"
lang: "ko"
source_hash: "4f4a092aec6c8fd9"
title: "Runtime 상태에 state=update_required가 표시됨"
---

## Symptom

Runtime 상태에 `state=update_required`가 표시됩니다. 결과에 `host_start_timeout`과 같은 이전 실패가 담긴 `previous_lifecycle`이 함께 포함될 수도 있습니다.

## Cause

설치된 Runtime이 현재 플러그인에 바인딩된 릴리스가 아닙니다. 호환되는 이전 Runtime이라도 준비된 것으로 간주되지 않으며, 바인딩된 릴리스는 버전 번호가 더 낮더라도 설치된 릴리스를 대체합니다.

## Fix

start 도구를 호출하십시오. 이 도구는 플러그인에 바인딩된 릴리스로 업그레이드합니다. `previous_lifecycle`의 실패는 이전 릴리스에 속한 것이므로, 이전 Host를 먼저 진단하거나 재시작하지 마십시오.
