---
id: "dashboard-link-asks-me-to-sign-in-again-when-i-open-it-later-c7762b"
lang: "zh-CN"
source_hash: "c0ecb207eeb0ef68"
title: "稍后打开 Dashboard 链接时要求我重新登录"
---

## Symptom

我的智能体给了我一个打开 AlgoRover Dashboard 的链接，第一次可以正常使用。大约半小时后，我从聊天记录中再次点击同一个链接，这次浏览器没有登录，页面要求我登录。在此期间我的电脑上没有任何其他变化。

## Cause

Dashboard 链接只能让浏览器登录一次，并且只在签发后 10 分钟内有效。聊天记录中的链接已经被使用过，并且是在大约半小时后才打开的，因此它不再能让浏览器登录。

## Fix

不要重复使用旧链接。使用与之前调用相同的 `target` 再次调用 `algorover_dashboard_open`，然后将新链接以一个 Markdown 链接的形式提供给用户，并使用用户语言的简短标签。用户以后每次想要打开 Dashboard 时，都按此方式请求一个新链接。
