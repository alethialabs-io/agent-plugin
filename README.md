# Alethia Labs agent plugin

Let your coding agent build your cloud. You approve every apply.

This plugin connects a coding agent (Claude Code, Codex, Grok Build or Gemini CLI) to
[Alethia](https://alethialabs.io). Alethia builds Kubernetes and its backing services in your own AWS,
Azure or Hetzner account, from your repository, with a signed receipt for each apply. It gives the agent two things:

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
| `connect-a-cloud` | Checks which cloud accounts are connected, and walks you through connecting AWS, Azure or Hetzner. |
| `debug-a-failed-job` | Reads a failed job's logs, explains the cause, and proposes the smallest fix. |
| `cost-review` | Answers cost questions from Alethia's numbers: a plan's cost change, clouds compared, usage against your plan. |
| `day-2-operations` | Checks health and drift, and makes routine changes (scale, upgrade, add a service) through a plan and your approval. |
| `self-host-install` | Helps you install your own Alethia instance, then points the plugin at it. |

Each skill uses only tools the Alethia MCP server provides. `scripts/check-plugin.mjs` checks this
on every pull request.

## The server it connects to

The plugin connects to **Alethia Cloud**, `https://alethialabs.io/api/mcp`, as soon as it is
installed. That is the only address it carries. The agent sends the plugin's tool calls to that
server and to nothing else; the plugin itself reads no file on your machine and keeps nothing.

The first time the agent calls a tool, your browser opens so you can sign in (OAuth). No token is
stored in this repository or in your configuration.

If you run your own Alethia instance, point the plugin at it instead: the steps for each agent are
below. The address is your console's origin plus `/api/mcp`.

## Install

### Claude Code

```bash
claude plugin marketplace add alethialabs-io/agent-plugin
claude plugin install alethia-agent@alethialabs
```

Run `/mcp` to sign in.

**Your own instance.** The server address is the plugin's `mcp_url` option, which defaults to Alethia
Cloud. Change it in `/config`, or in your user `settings.json`:

```json
{
  "pluginConfigs": {
    "alethia-agent@alethialabs": {
      "options": { "mcp_url": "https://alethia.example.com/api/mcp" }
    }
  }
}
```

Claude Code reads this option only from user or managed settings, never from a project's settings,
so a cloned repository cannot redirect the plugin.

### Codex

```bash
codex plugin marketplace add alethialabs-io/agent-plugin
codex plugin add alethia-agent@alethialabs
codex mcp login alethia
```

**Your own instance.** Codex does not fill in variables in a plugin's MCP configuration, so the
plugin names Alethia Cloud directly. Add your own server under the same name; it replaces the
plugin's:

```bash
codex mcp add alethia --url https://alethia.example.com/api/mcp
codex mcp login alethia
```

Codex 0.154 and later hold MCP tools back from the model by default. To show the Alethia tools to
the model directly, add this to `~/.codex/config.toml`:

```toml
[features.code_mode]
direct_only_tool_namespaces = ["mcp__alethia"]
```

### Gemini CLI

```bash
gemini extensions install https://github.com/alethialabs-io/agent-plugin
```

`gemini-extension.json` names Alethia Cloud and loads `GEMINI.md` as context. Gemini CLI asks you
to sign in the first time a tool needs it.

**Your own instance.** A server in your Gemini `settings.json` with the same name replaces the
extension's:

```json
{
  "mcpServers": {
    "alethia": { "type": "http", "url": "https://alethia.example.com/api/mcp" }
  }
}
```

### Grok Build (formerly Cursor)

Add this repository as a plugin. `.cursor-plugin/plugin.json` (the editor) and
`.grok-plugin/plugin.json` (the terminal) both point Grok Build at `mcp.json`, which names Alethia
Cloud.

**Your own instance.** Grok Build shows a plugin's MCP configuration read-only. Turn off the plugin's
`alethia` server in its MCP settings, and add your own in `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "alethia-self-hosted": { "url": "https://alethia.example.com/api/mcp" }
  }
}
```

## What is in this repository

| Path | For |
| --- | --- |
| `skills/` | The eight skills, one folder each |
| `.claude-plugin/` | Claude Code plugin and marketplace manifests |
| `.mcp.json` | The server, for Claude Code (the `mcp_url` option, default Alethia Cloud) |
| `.cursor-plugin/` | Grok Build (formerly Cursor) plugin and marketplace manifests |
| `.grok-plugin/plugin.json` | Grok Build manifest for the xAI plugin marketplace |
| `mcp.json` | The server, for Grok Build (Alethia Cloud) |
| `.codex-plugin/plugin.json` | Codex and ChatGPT plugin manifest, with the listing and review details |
| `.agents/plugins/marketplace.json` | Codex marketplace |
| `codex.mcp.json` | The server, for Codex and ChatGPT (Alethia Cloud), with its OAuth endpoints |
| `gemini-extension.json`, `GEMINI.md` | The Gemini CLI extension: the server (Alethia Cloud) and its context file |
| `assets/` | The Alethia Labs logo (`logo.svg`) and the 1024 px plugin icon (`icon.png`) |
| `scripts/check-plugin.mjs` | Checks the skills, the MCP files and that every manifest has the same version |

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
