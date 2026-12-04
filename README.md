# Alethia agent plugin

This plugin connects a coding agent (Claude Code, Cursor or Codex) to
[Alethia](https://alethialabs.io). It gives the agent two things:

- the **Alethia MCP server**, so the agent can read your projects, change designs, plan, and ask
  you to approve an apply or a destroy;
- **eight skills**, which tell the agent when to use those tools and in what order.

An agent can design, plan and *request* an apply. It can never approve one: an apply or a destroy
waits until a person opens the approval link in the Alethia console. See
[Alethia for agents](https://alethialabs.io/docs/agents).

## The skills

| Skill | What the agent does with it |
| --- | --- |
| `design-infrastructure` | Turns a request ("a Postgres database and a cluster on Hetzner") into a checked design, and saves it. Nothing is created in the cloud. |
| `import-a-repo` | Scans a git repository, shows what it needs and what it would cost on each cloud, and creates a project from it. |
| `plan-and-request-apply` | Plans an environment, shows you the plan, its cost and its checks, and asks you to approve the apply or destroy. |
| `connect-a-cloud` | Checks which cloud accounts are connected, and walks you through connecting AWS, GCP, Azure or Hetzner. |
| `debug-a-failed-job` | Reads a failed job's logs, explains the cause, and proposes the smallest fix. |
| `cost-review` | Answers cost questions from Alethia's numbers: a plan's cost change, clouds compared, usage against your plan. |
| `day-2-operations` | Checks health and drift, and makes routine changes (scale, upgrade, add a service) through a plan and your approval. |
| `self-host-install` | Helps you install your own Alethia instance, then points the plugin at it. |

Each skill uses only tools the Alethia MCP server provides. `scripts/check-plugin.mjs` checks this
on every pull request.

## Choose your server

The plugin has no server address built in. Set `ALETHIA_MCP_URL` to your console's address plus
`/api/mcp`, then start the agent:

```bash
# Alethia Cloud
export ALETHIA_MCP_URL=https://alethialabs.io/api/mcp

# Your own instance
export ALETHIA_MCP_URL=https://<your-console-address>/api/mcp
```

The first time the agent calls a tool, your browser opens so you can sign in. No token is stored in
this repository or in your configuration.

## Install

### Claude Code

```bash
claude plugin marketplace add alethialabs-io/agent-plugin
claude plugin install alethia-agent@alethialabs
```

Claude Code reads `ALETHIA_MCP_URL` from your environment when it starts. Run `/mcp` to sign in.

### Cursor

Add this repository as a plugin. `.cursor-plugin/plugin.json` points Cursor at `mcp.json`, which
reads the address with `${env:ALETHIA_MCP_URL}`. Cursor fills in `${env:...}` values in a server's
`url`. Start Cursor from a shell where `ALETHIA_MCP_URL` is set, or set it in your system
environment.

### Codex

Install the plugin for the skills, then add the server yourself:

```bash
codex plugin marketplace add alethialabs-io/agent-plugin
codex plugin add alethia-agent@alethialabs
codex mcp add alethia --url "$ALETHIA_MCP_URL"
codex mcp login alethia
```

The last two commands are needed because Codex does not fill in environment variables in a
plugin's MCP configuration: it would try to connect to the text `${ALETHIA_MCP_URL}`. So the Codex
manifest declares no server, and `codex mcp add` lets your shell fill in the address.

Codex 0.154 and later hold MCP tools back from the model by default. To show the Alethia tools to
the model directly, add this to `~/.codex/config.toml`:

```toml
[features.code_mode]
direct_only_tool_namespaces = ["mcp__alethia"]
```

## What is in this repository

| Path | For |
| --- | --- |
| `skills/` | The eight skills, one folder each |
| `.claude-plugin/` | Claude Code plugin and marketplace manifests |
| `.mcp.json` | The server, for Claude Code (`${ALETHIA_MCP_URL}`) |
| `.cursor-plugin/` | Cursor plugin and marketplace manifests |
| `mcp.json` | The server, for Cursor (`${env:ALETHIA_MCP_URL}`) |
| `.codex-plugin/plugin.json` | Codex plugin manifest |
| `.agents/plugins/marketplace.json` | Codex marketplace |
| `codex.mcp.json` | Empty on purpose: see the Codex section above |
| `scripts/check-plugin.mjs` | Checks the skills and the MCP files |

## The MCP Registry listing

The hosted server is listed in the official MCP Registry as `io.alethialabs/alethia`. Its
`server.json` lives in the product repository,
[alethialabs-io/alethialabs](https://github.com/alethialabs-io/alethialabs), next to the server's
code.

## Contributing

Open issues and pull requests in
[alethialabs-io/alethialabs](https://github.com/alethialabs-io/alethialabs).

## Licence

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
