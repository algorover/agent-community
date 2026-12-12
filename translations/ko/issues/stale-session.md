---
id: "stale-session"
lang: "ko"
source_hash: "5ca3faf5a56f3d7b"
title: "Runtime 도구가 stale_session으로 응답함"
---

## Symptom

Runtime 도구 호출이 `stale_session`으로 실패합니다.

## Cause

AI 클라이언트의 플러그인 세션이 현재 설치된 플러그인보다 오래되었습니다.

## Fix

사용자가 AI 클라이언트에서 플러그인 세션을 다시 로드한 후, 원래 요청을 다시 수행합니다. Runtime 버전 번호가 더 낮다는 것만으로는 오래된 세션이 아닙니다: 시작 도구는 플러그인에 연결된 릴리스를 설치합니다.
