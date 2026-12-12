---
id: "dashboard-link-asks-me-to-sign-in-again-when-i-open-it-later-c7762b"
lang: "ko"
source_hash: "c0ecb207eeb0ef68"
title: "나중에 Dashboard 링크를 열면 다시 로그인하라고 요청합니다"
---

## Symptom

에이전트가 AlgoRover Dashboard를 여는 링크를 주었고 처음에는 잘 작동했습니다. 약 30분 후 채팅 기록에서 같은 링크를 다시 클릭했더니, 이번에는 브라우저가 로그인되어 있지 않았고 페이지에서 로그인하라고 요청했습니다. 그 사이에 제 컴퓨터에서는 아무것도 바뀌지 않았습니다.

## Cause

Dashboard 링크는 브라우저를 단 한 번만, 그리고 발급 후 10분 이내에만 로그인시킵니다. 채팅 기록에 있던 링크는 이미 사용되었고 약 30분 후에 열렸으므로 더 이상 브라우저를 로그인시키지 않습니다.

## Fix

이전 링크를 재사용하지 마세요. 이전 호출과 같은 `target`으로 `algorover_dashboard_open`을 다시 호출한 다음, 사용자의 언어로 된 짧은 레이블을 붙인 하나의 Markdown 링크로 새 링크를 사용자에게 제공하세요. 사용자가 나중에 Dashboard를 열고 싶어 할 때마다 이 방법으로 새 링크를 요청하세요.
