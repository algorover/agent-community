---
id: "research-sign-in-required"
lang: "zh-CN"
source_hash: "2cca7f68dbc57109"
title: "Research 在访问我的策略、设置或回测时要求登录"
---

## Symptom

在 AlgoRover Research 中，搜索策略可以正常使用，但访问我的策略、策略设置或回测时会提示需要登录。

## Cause

搜索、策略详情和按条件筛选对所有人开放。我的策略、设置和回测属于账户，需要登录。

## Fix

告诉用户这一步需要登录。用户通过其 AI 客户端打开的授权页面登录。代理不处理用户的密码。
