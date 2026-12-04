# Alethia agent plugin

The plugin that connects a coding agent (Claude Code, Cursor, Codex) to
[Alethia](https://alethialabs.io): it carries the Alethia MCP server configuration and, as they
land, the skills that say when and how an agent should use it.

Alethia lets an agent design, plan and *request* an apply. It never lets an agent approve one:
apply and destroy wait for a person to open the approval link. See
[Alethia for agents](https://alethialabs.io/docs/agents).

> **Status: early.** This repository holds the manifests. The eight skills
> (`design-infrastructure`, `import-a-repo`, `plan-and-request-apply`, `connect-a-cloud`,
> `debug-a-failed-job`, `cost-review`, `day-2-operations`, `self-host-install`) are being written
> and will appear under `skills/`. Until then the plugin gives your agent the MCP server only.

## Which server it connects to

The plugin does not hard-code a server. Set `ALETHIA_MCP_URL` to your console's origin plus
`/api/mcp` before you start the agent:

```bash
# Alethia Cloud
export ALETHIA_MCP_URL=https://alethialabs.io/api/mcp

# A self-hosted instance
export ALETHIA_MCP_URL=https://<your-console-origin>/api/mcp
```

The first tool call opens a browser to sign in (OAuth). No token is stored in this repository or
in your configuration.

## Install

### Claude Code

```bash
claude plugin marketplace add alethialabs-io/agent-plugin
claude plugin install alethia-agent@alethialabs
```

### Cursor

`.cursor-plugin/plugin.json` points Cursor at `mcp.json`, which reads `ALETHIA_MCP_URL` from your
environment.

### Codex

`.codex-plugin/plugin.json` carries the listing metadata. Until the Codex manifest carries the
server, add it directly:

```bash
codex mcp add alethia --url "$ALETHIA_MCP_URL"
```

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
