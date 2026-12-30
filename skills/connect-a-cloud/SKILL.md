---
name: connect-a-cloud
description: Help the user connect a cloud account (AWS, Azure or Hetzner) to Alethia, and check which accounts are already connected and healthy. Use when a plan fails for lack of a cloud account, when the user asks how to connect a cloud, or before the first deploy.
---

# Connect a cloud account

Alethia provisions into cloud accounts the organization has connected. Each connected account is a
**cloud identity**. AWS and Azure connect **keylessly**: Alethia stores no key, and the cloud
trusts a short-lived token from Alethia's own issuer. Hetzner connects with a project-scoped API
token, encrypted at rest.

You can check what is connected. You cannot connect an account over MCP: no tool writes a
credential, on purpose. The user connects it in the console or with the `alethia` CLI, and you guide
them.

The Alethia MCP server is the one configured as `alethia`. Its address is Alethia Cloud,
`https://alethialabs.io/api/mcp`, unless the user pointed the plugin at their own instance (the
plugin README says how, per agent). If no Alethia tools are available, tell the user to sign in to
the server (`/mcp` in Claude Code, `codex mcp login alethia` in Codex, the plugin's sign-in in
ChatGPT) and, if they self-host, to check the server address in the plugin's settings.

## Tools you use

| Tool | What for |
| --- | --- |
| `list_resources` (kind `cloud_identity`) | Which cloud accounts are connected and verified |
| `list_resources` (kind `connector`) | Every connection, including Git providers and tools |
| `get_resource` (kind `cloud_inventory`) | The networks and regions Alethia found in one account |
| `search_docs` | The exact steps for the user's cloud |

## Steps

1. Call `list_resources` with kind `cloud_identity`. If the cloud the user needs is there and
   verified, say so and stop: nothing to connect.
2. If it is there but not healthy (limited permissions, verification failed), call `search_docs`
   with the cloud's name and "troubleshoot connect", and walk the user through the fix.
3. If it is missing, call `search_docs` for the cloud's connector guide (for example "connect AWS
   account keyless"). Give the user the steps from the result, with its link. The two ways are:
   - **Console**: open **Connectors**, find the provider, select **Connect**, and follow the
     guide.
   - **CLI**: `alethia connector aws`, `alethia connector azure`, or `alethia connector hetzner`.
     Each walks through the provider's setup and verifies the connection. They need `alethia login` first.
4. The user's role needs permission to manage connections. If they do not have it, say that an
   organization admin has to connect the account.
5. After the user says it is done, call `list_resources` (kind `cloud_identity`) again and confirm
   the account shows up. Then call `get_resource` (kind `cloud_inventory`, `id` = the cloud
   identity id) to show what Alethia can see in it.

## Rules

- Never ask the user to paste a cloud key, a secret, or a Hetzner token into the chat. For Hetzner,
  the CLI reads the token from standard input (`--token-stdin`) or prompts for it; tell them to
  use that.
- Do not run `alethia connector` yourself unless the user asks you to; it changes their cloud
  account's trust settings. If they ask, run it in their terminal so they see every step.
- Connections belong to the organization. Every member sees them.
