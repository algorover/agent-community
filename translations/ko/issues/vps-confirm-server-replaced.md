---
id: "vps-confirm-server-replaced"
lang: "ko"
source_hash: "24ded7347f9c5c40"
title: "VPS 배포 시 confirm_server_replaced 확인 요청"
---

## Symptom

VPS에 배포하면 `confirm_server_replaced`와 함께 `needs_input`이 반환됩니다.

## Cause

서버의 식별 정보가 AlgoRover가 이전에 확인한 것과 다릅니다. 이는 서버가 재설치되었거나 교체된 경우에 발생합니다.

## Fix

사용자에게 서버가 재설치되었거나 교체되었는지 물어보세요. 사용자가 이를 확인한 경우에만 동일한 인수에 `reset_host_key=true`를 추가하여 배포를 다시 호출하세요. 사용자가 서버를 교체하지 않았다면 키를 재설정하지 마세요.
