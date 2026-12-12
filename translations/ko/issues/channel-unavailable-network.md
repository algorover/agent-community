---
id: "channel-unavailable-network"
lang: "ko"
source_hash: "e1b0f1fa693086ce"
title: "설치가 channel_unavailable 및 네트워크 원인으로 실패함"
---

## Symptom

Runtime 다운로드가 `channel_unavailable`(으)로 실패합니다. 진단 텍스트의 `detail` 줄에 `UND_ERR_CONNECT_TIMEOUT`, `ECONNRESET` 또는 `ENOTFOUND` 같은 네트워크 원인이 표시됩니다.

## Cause

설치 프로그램이 다운로드 소스에 직접 연결하지 못했습니다. 설치 프로그램은 시스템 프록시를 절대 사용하지 않으므로, 시스템 프록시 설정을 통해서만 작동하는 프록시는 도움이 되지 않습니다.

## Fix

진단을 실행합니다. 텍스트에 `system_proxy=enabled`가 표시되면 사용자가 프록시 또는 VPN을 TUN 모드나 글로벌 모드로 전환한 후 동일한 설치 호출을 다시 실행합니다. 그렇지 않으면 사용자가 네트워크를 변경하거나 TUN 모드 또는 글로벌 모드로 VPN을 켠 후 다시 시도합니다. 진단 텍스트에 `detail` 줄이 없으면 추측하지 말고 먼저 진단 출력을 확보합니다.
