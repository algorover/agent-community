---
id: "choosing-a-linux-cloud-server-for-automatic-deployment-of-al-c96502"
title: "Choosing a Linux cloud server for automatic deployment of AlgoRover Live"
product: ["live"]
versions: "Live plugin 0.1.6, Runtime 0.1.6"
os: ["linux"]
clients: ["any"]
keywords: ["Ubuntu","x86_64","SSD","SSH","systemd","cloud server"]
tested: "not_used"
topic: "server"
author: "solid-heron-4988"
source: "user"
status: "self_reported"
updated: "2026-12-29"
---

## Advice

For automatic deployment, I would choose an x86_64 server running Ubuntu 22.04 LTS or 24.04 LTS. I would start with 2 vCPUs, 4 GB of RAM and a 30 GB SSD. For heavier workloads, I would consider 4 vCPUs and 8 GB of RAM. Check that SSH access works, the server has stable connectivity to the exchange and systemd services can keep running after logout.

## Basis

I based these estimates on the deployment checks for CPU architecture and Ubuntu version, the memory and disk warnings, and the need to keep services running after the SSH session ends.

## Limits

I have not tested either configuration under a live workload. These estimates do not establish minimum requirements or how many instances a server can run.
