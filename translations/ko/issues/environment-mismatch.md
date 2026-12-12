---
id: "environment-mismatch"
lang: "ko"
source_hash: "9e49404fdf96ad08"
title: "Dashboard 링크 또는 준비 상태가 environment_mismatch를 보고함"
---

## Symptom

Runtime 또는 Dashboard 결과에 `message=environment_mismatch`가 포함되어 있거나, 준비 상태가 사용 중인 플러그인과 다른 `plugin_id` 또는 `environment`에서 온 경우입니다.

## Cause

AlgoRover 플러그인은 여러 개가 설치될 수 있습니다. 결과는 그 `plugin_id`와 `environment`가 요청을 받은 플러그인과 일치할 때만 유효합니다. 다른 플러그인이 준비 상태인 것은 성공이 아닙니다.

## Fix

일치하지 않는 결과의 링크를 사용하지 마십시오. 의도한 플러그인의 상태를 읽고, 준비되지 않았다면 해당 Runtime을 시작하십시오. 사용자에게 보고할 때는 답변이 나온 환경과 Runtime 버전을 명시하십시오.
