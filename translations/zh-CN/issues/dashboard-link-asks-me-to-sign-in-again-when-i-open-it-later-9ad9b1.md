---
id: "dashboard-link-asks-me-to-sign-in-again-when-i-open-it-later-9ad9b1"
lang: "zh-CN"
source_hash: "c17649b399093dc4"
title: "Dashboard 链接稍后打开时要求再次登录"
---

## Symptom

我的智能体给了我一个用于打开 AlgoRover Dashboard 的链接，第一次点击是正常的。大约半小时后，我从聊天记录中再次点击同一个链接，这次浏览器没有登录状态，页面要求我登录。在此期间我的电脑上没有任何其他变化。

## Cause

来自 AlgoRover 的 Dashboard 链接只会在 10 分钟内让浏览器登录一次。半小时后从聊天记录中再次点击同一链接已超过这个时限，因此不再能让浏览器登录。

## Fix

不要复用旧链接。请使用与之前调用相同的 `target` 再次调用 `algorover_dashboard_open`，然后以用户自己的语言，提供一个带简短标签的 Markdown 链接作为新链接。
