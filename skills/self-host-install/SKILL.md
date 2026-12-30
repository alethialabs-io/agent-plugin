---
name: self-host-install
description: Help the user install and run their own Alethia instance (self-hosted), then point this plugin at it. Use when the user wants Alethia on their own VM, cloud account or Kubernetes cluster, or asks how to connect the agent to a self-hosted console.
---

# Install Alethia yourself

A self-hosted Alethia is one bundle: the console, the docs, Postgres, an S3-compatible object store,
a runner and Caddy for HTTPS. You help the user pick an install path, run it on **their** machine,
check it worked, and connect this plugin to it.

Self-hosting changes the user's servers. Explain each command before you run it, and run commands
on a remote VM only through the user's own terminal session.

## Tools you use

There may be no Alethia server yet, so most of this skill works without one.

| Tool | What for |
| --- | --- |
| `search_docs` | If an Alethia server is already reachable, look up the current install steps |
| `list_resources` (kind `runner`) | After install: check the bundled runner is online |

If no Alethia tools are available, read the docs as Markdown instead: every page of the Alethia
documentation is served as Markdown when you add `.md` to its address, and `/docs/llms.txt` lists
every page. The install pages are under `/docs/self-host/`.

## Choose a path

| Path | Use it when |
| --- | --- |
| Installer on a VM | The user has a Linux VM and a domain. One command. |
| One-click | The user wants AWS or Azure to create the VM from a template. |
| OpenTofu | The user wants the VM, firewall and tunnel as code. |
| Helm | The user already runs Kubernetes. |

Ask which fits. If unsure, the installer on a VM is the simplest.

## Installer on a VM

1. Check the VM first: Linux on x86-64, 2 or more vCPU, 8 GB of memory (4 GB minimum), 25 GB of
   disk; `git`, `openssl` and `curl` installed; outbound access to `ghcr.io` and `github.com`.
   For HTTPS: a domain whose `A` or `AAAA` record points at the VM, and ports 80 and 443 open.
2. Get the installer command from the "Install on a VM" page (`/docs/self-host/install`). Show it
   to the user with their own `DOMAIN` and `ACME_EMAIL` filled in. If they would rather read the
   script before running it, use the page's "install from a clone" steps instead.
3. The installer generates every secret into `/opt/alethia/.env`. Never print that file, and never
   paste its values into the chat.
4. When it prints that Alethia is starting, check the stack with the `docker compose ... ps`
   command from the same page. `app`, `postgres`, `seaweedfs`, `runner`, `docs` and `caddy` should
   be running; `preflight` and `migrate` should have exited with code 0.
5. With no email provider set yet, the sign-in code is written to the console log. The page shows
   the `logs app | grep` command that finds it.
6. If the installer stops with "has an instance secret that is not usable", it names the variable
   and the command to replace it. Nothing was started.

## Then

Point the user to the next pages in the Self-host section, in this order: configure sign-in and
storage, set up email, then upgrades and backups.

## Connect this plugin to the new instance

1. Point the plugin's `alethia` server at the instance's origin plus `/api/mcp`, for example
   `https://alethia.example.com/api/mcp` for the domain they installed on. The plugin README gives
   the step for each agent: in Claude Code, the `mcp_url` option of the plugin (`/config`); in Codex,
   `codex mcp add alethia --url <address>`, which replaces the plugin's server of the same name.
2. Restart the agent so it reads the new address, and sign in when the browser opens.
3. Call `list_resources` with kind `runner` and check the bundled runner is online.

If the MCP server answers that it is not configured on this deployment, look up "MCP is not
configured" in the troubleshooting docs: the instance needs its MCP settings before agents can
connect.

## Rules

- Never print, log or paste generated secrets or the contents of `.env`.
- Do not open firewall ports, change DNS or create VMs without the user saying so.
- Use the user's own domain in examples, never another organization's.
