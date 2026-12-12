---
id: "hyperliquid-agent-wallet-address"
lang: "ko"
source_hash: "f063b86f50ebd12d"
title: "지갑 주소 때문에 Hyperliquid 계정이 자격 증명 테스트에 실패함"
---

## Symptom

Hyperliquid 계정이 자격 증명 테스트를 통과하지 못하거나, Hyperliquid의 전략이 계정을 읽을 수 없습니다.

## Cause

계정에 저장된 주소가 에이전트 지갑의 주소입니다. Hyperliquid에서는 주소가 메인 계정의 주소여야 합니다.

## Fix

자격 증명 테스트를 실행하고 그 결과를 보고합니다. 사용자는 해당 계정에 에이전트 지갑의 주소 대신 메인 계정 주소를 저장합니다. 에이전트는 사용자에게 대화에 키를 붙여 넣으라고 절대 요청하지 않습니다.
