---
id: "vps-sudo-password"
lang: "ko"
source_hash: "13e237af8b612518"
title: "VPS 배포 시 sudo_password를 요청함"
---

## Symptom

VPS에 배포하면 `sudo_password`와 함께 `needs_input`이 반환됩니다.

## Cause

사용자가 VPS에서 로그아웃한 후에도 AlgoRover가 계속 실행되도록 하려면 서버의 관리자 권한이 필요합니다.

## Fix

사용자에게 정확히 해당 항목을 요청하고, 모든 인수를 포함하여 배포를 다시 호출하세요. 사용자는 대신 `allow_not_durable=true`를 수락할 수도 있습니다. 이 경우 VPS에 아무도 로그인해 있지 않을 때마다 AlgoRover가 중지된다는 점을 사용자에게 알려 주세요.
