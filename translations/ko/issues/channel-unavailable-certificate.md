---
id: "channel-unavailable-certificate"
lang: "ko"
source_hash: "acf70cd8020870a8"
title: "설치가 channel_unavailable 및 인증서 원인으로 실패함"
---

## Symptom

Runtime 다운로드가 `channel_unavailable`로 실패합니다. 진단 텍스트의 `detail` 줄에 `SELF_SIGNED_CERT_IN_CHAIN` 또는 `CERT_HAS_EXPIRED`와 같은 인증서 원인이 표시됩니다.

## Cause

보안 소프트웨어나 회사 게이트웨이가 HTTPS 트래픽을 가로채기 때문에 설치 프로그램이 다운로드 출처를 확인할 수 없습니다.

## Fix

진단을 실행하고 원인과 단계를 진단 텍스트에 나온 그대로 정확히 인용하십시오. 사용자가 보안 소프트웨어에서 HTTPS 검사를 끄거나 다운로드 호스트를 허용 목록에 추가한 다음, 동일한 설치 호출을 다시 수행합니다. 이 문제는 이전 설치에서 비롯된 것이 아니므로 사용자에게 이전 폴더를 삭제하라고 안내하지 마십시오.
