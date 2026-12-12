---
id: "vps-password-attempts-exhausted"
lang: "zh-CN"
source_hash: "4bcd8e7d4c8b7371"
title: "VPS 部署因 password_attempts_exhausted 而停止"
---

## Symptom

将 AlgoRover Live 部署到用户的 VPS 时返回 `password_attempts_exhausted`。此前的调用可能已在 `needs_input` 下列出 `password_rejected`。

## Cause

VPS 多次拒绝了该密码，因此该工具停止尝试。

## Fix

停止调用部署工具。用户先核对 VPS 密码。之后再使用全部参数重新调用部署。当 `needs_input` 列出诸如 `password_required` 或 `key_file_rejected` 之类的项目时，只向用户索取该项目。
