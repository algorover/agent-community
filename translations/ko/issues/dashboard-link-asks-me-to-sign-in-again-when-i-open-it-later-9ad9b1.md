---
id: "dashboard-link-asks-me-to-sign-in-again-when-i-open-it-later-9ad9b1"
lang: "ko"
source_hash: "c17649b399093dc4"
title: "나중에 열면 Dashboard 링크가 다시 로그인을 요구합니다"
---

## Symptom

에이전트가 AlgoRover Dashboard를 열 수 있는 링크를 줬는데 처음에는 잘 열렸습니다. 약 30분 뒤 채팅 기록에서 같은 링크를 다시 클릭했더니, 이번에는 브라우저가 로그인되어 있지 않았고 페이지에서 로그인하라고 요청했습니다. 그 사이 제 컴퓨터에서는 다른 아무것도 바뀌지 않았습니다.

## Cause

AlgoRover의 Dashboard 링크는 한 번만, 그리고 10분 이내에만 브라우저를 로그인시킵니다. 30분 뒤 채팅 기록에서 같은 링크를 클릭하면 그 시간이 지나버렸으므로 더 이상 브라우저를 로그인시키지 않습니다.

## Fix

이전 링크를 다시 사용하지 마세요. 이전 호출과 같은 `target`으로 `algorover_dashboard_open`을 다시 호출한 다음, 사용자에게 새 링크를 짧은 설명이 붙은 하나의 Markdown 링크로 사용자의 언어로 전달하세요.
