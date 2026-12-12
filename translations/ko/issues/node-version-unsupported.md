---
id: "node-version-unsupported"
lang: "ko"
source_hash: "0fbb51ca0801de51"
title: "node_version_unsupported로 설치 또는 시작이 실패함"
---

## Symptom

AlgoRover Runtime의 설치 또는 시작이 실패합니다. 진단 텍스트에 `message=node_version_unsupported`가 포함되어 있으며, `node_version`이 `node_required`와 함께 표시됩니다.

## Cause

플러그인을 실행하는 Node.js가 플러그인에 필요한 버전보다 오래되었습니다.

## Fix

진단을 실행하고 `node_version`과 `node_required`를 사용자에게 그대로 전달하세요. 사용자는 공식 Node.js 사이트에서 현재 Node.js LTS(22 이상)를 설치하고 AI 클라이언트를 다시 시작합니다. 이 단계는 사용자가 수행하는 것이며, 에이전트는 Node.js를 설치하지 않습니다. Node.js가 업데이트되기 전까지는 다른 어떤 것도 작동하지 않으며, 이전 AlgoRover 폴더를 삭제해도 도움이 되지 않습니다.
