---
id: "host-start-timeout"
lang: "ko"
source_hash: "809ab3cb0e636dd6"
title: "Runtime 시작이 host_start_timeout으로 종료됨"
---

## Symptom

Runtime 시작이 `host_start_timeout`으로 실패합니다. AI 클라이언트를 다시 로드하거나 재시작해도 달라지지 않습니다.

## Cause

Host는 AI 클라이언트의 일부가 아닌 별도의 로그인 작업입니다. 이전의 Host 작업이 여전히 슬롯을 점유하고 있을 수 있으며, 클라이언트를 재시작해도 이 작업은 재시작되지 않습니다.

## Fix

시작 도구로 Runtime을 다시 시작하십시오. 이 시작은 여전히 슬롯을 점유하고 있는 Host 작업을 종료한 다음 현재 Runtime을 시작합니다. 시스템 명령으로 작업을 종료하지 말고, 사용자에게 작업 관리자에서 작업을 종료하도록 요청하지 마십시오. 같은 시간 초과가 다시 발생하면 지원용 진단 텍스트와 함께 사용자에게 보고하십시오.
