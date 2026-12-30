---
name: design-infrastructure
description: Design or change cloud infrastructure in Alethia through its MCP server. Use when the user wants a new project, a new environment, or a change to an existing design (add a database, resize a cluster, add a region), on AWS, Azure or Hetzner. Saves a design; never touches the cloud.
---

# Design infrastructure

You turn what the user asks for into an Alethia **design**: a document that says which services a
project needs, on which cloud, in which region. Saving a design changes nothing in the cloud. Only a
plan, and then a person's approval, does that (see the `plan-and-request-apply` skill).

The Alethia MCP server is the one configured as `alethia`. Its address is Alethia Cloud,
`https://alethialabs.io/api/mcp`, unless the user pointed the plugin at their own instance (the
plugin README says how, per agent). If no Alethia tools are available, tell the user to sign in to
the server (`/mcp` in Claude Code, `codex mcp login alethia` in Codex, the plugin's sign-in in
ChatGPT) and, if they self-host, to check the server address in the plugin's settings. Do not guess a URL.

## Tools you use

| Tool | What for |
| --- | --- |
| `list_resources` (kind `project`) | Find the project the user means |
| `get_resource` (kind `design`) | Read the current design and its `revision` |
| `catalog` | What can be built, and each cloud's valid regions, instance types, versions and engines |
| `cidr_for_hosts` | Size a network the target cloud accepts |
| `validate_design` | Check a design before you save it |
| `create_project` | Save a new project from a design |
| `apply_design_patch` | Change an existing design with JSON Patch |
| `open_change_pull_request` | In a git-managed project, propose the staged change as a pull request |
| `search_docs` | Ground an answer about how Alethia works |

## Steps

### A new project

1. Ask only what you cannot look up: the cloud, the region if it matters, and what the
   application needs (a cluster, a database, a cache, object storage, a queue).
2. Call `catalog` without `provider` to see the service kinds. Then call `catalog` with the chosen
   `provider` to get the values that cloud accepts. Use only values from that answer. Never
   invent a region, an instance type or an engine version.
3. If the design needs a network, call `cidr_for_hosts` with the expected host count and the
   `cloud`.
4. Write the design. If the user already has a project, read one with `get_resource` (kind
   `design`) to copy its shape.
5. Call `validate_design`. If `valid` is false, fix each entry in `errors`: it names a `path` and,
   when known, a `fix`. Validate again until it passes.
6. Call `create_project` with a name, the design, and an `idempotency_key` you make up (8 to 128
   characters, for example `create-<name>-<date>`). Reuse the same key if you retry, so a retry
   does not make a second project.
7. Tell the user the `project_id` and that nothing has been created in the cloud yet. Offer to
   plan it.

### A change to an existing design

1. Find the project with `list_resources` (kind `project`).
2. Read the design with `get_resource` (kind `design`, `id` = the project id, and
   `environment_id` if the user named an environment). Note the `revision`.
3. Write the change as JSON Patch operations (`add`, `remove`, `replace`) with JSON Pointer paths
   into that design. Keep the patch as small as the request.
4. Call `apply_design_patch` with `project_id`, `base_revision` = the revision you read, the
   `patch`, and an `idempotency_key`.
5. Read the `status`:
   - `applied`: report the new `revision`.
   - `invalid`: fix what `errors` names and try again with a new key.
   - `conflict`: someone changed the design since you read it. Read it again at
     `current_revision`, re-make the patch on top of it, and retry. Do not force your version.
   - `pull_request_opened`: the project is managed in git. Give the user the `pull_request_url`.
     A person reviews and merges it.
6. In a git-managed project, if the user wants the staged changes proposed together, call
   `open_change_pull_request`. Its first answer is `rendering` with a `job_id`: wait with
   `wait_for_job`, then call it again for the `pull_request_url`. If it returns `refused`, show
   the user its `message`.

## Rules

- A design is not a deployment. Never say that something "is created" or "is running" after a
  design call. Say that the design is saved.
- Use values from `catalog`, not from memory. Clouds differ, and the catalog is the source of truth
  for this console.
- Keep secrets out of designs. Credentials come from connected cloud accounts, never from a design.
- If the user has no cloud account connected, use the `connect-a-cloud` skill first.
