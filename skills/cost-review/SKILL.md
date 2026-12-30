---
name: cost-review
description: Review what Alethia-managed infrastructure costs or will cost. Use when the user asks what a change will cost, which cloud is cheapest for a stack, how much of the plan's runner minutes or AI credit is used, or wants a cost check before approving an apply.
---

# Cost review

You answer cost questions from Alethia's own numbers: the cost change of a plan, a comparison of
clouds for a scanned stack, and the organization's usage against its plan. You do not estimate from
memory.

The Alethia MCP server is the one configured as `alethia`. Its address is Alethia Cloud,
`https://alethialabs.io/api/mcp`, unless the user pointed the plugin at their own instance (the
plugin README says how, per agent). If no Alethia tools are available, tell the user to sign in to
the server (`/mcp` in Claude Code, `codex mcp login alethia` in Codex, the plugin's sign-in in
ChatGPT) and, if they self-host, to check the server address in the plugin's settings.

## Tools you use

| Tool | What for |
| --- | --- |
| `get_plan_result` | The monthly cost change of one plan (`monthly_cost_delta`) |
| `plan` and `wait_for_job` | Make a fresh plan when the user asks "what would this cost" |
| `compare_providers` | Monthly cost of a scanned stack on each cloud |
| `get_usage` | Runner minutes (`runner_minutes`), AI credit (`ai`), or the billing plan and seats (`billing`) |
| `list_resources` (kinds `project`, `job`) | Find the project or the plan job |

## Money

Amounts come as `{ amount_minor, currency }`: whole minor units (cents) and an ISO 4217 currency.
Divide by 100 for EUR and USD, and always show the currency. A negative amount is a saving.

## Steps

### What will this change cost?

1. Find the latest succeeded plan for the environment with `list_resources` (kind `job`, filtered
   by `project_id` and `environment_id`). If there is none, or the design changed since, offer to
   plan (see `plan-and-request-apply`).
2. Call `get_plan_result`. Report `monthly_cost_delta` next to what the plan adds, changes and
   destroys, so the user sees what the money buys.
3. If the delta is null, say the plan carries no cost estimate. Do not make one up.

### Which cloud is cheapest?

1. This needs a scan. If the user has none, use the `import-a-repo` skill to scan the repository.
2. Call `compare_providers` with the scan's job id. Show each cloud, its region and the monthly
   amount, cheapest first.
3. Say what the estimate covers: the stack the scan found, not traffic, egress, or support plans.

### How much have we used?

1. Call `get_usage` with the kind the user asks about: `runner_minutes`, `ai` or `billing`.
2. Report used against included, in the units the tool returns. Say plainly when the
   organization is close to or over a limit.

## Rules

- Report Alethia's numbers as estimates, not invoices. The cloud provider's bill is the final word.
- Cost is one input to an approval, not the decision. Do not approve or reject on the user's behalf.
- Do not add up amounts in different currencies.
