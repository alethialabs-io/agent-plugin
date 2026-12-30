# Alethia Labs

This extension connects Gemini CLI to the Alethia MCP server at `https://alethialabs.io/api/mcp`
(Alethia Cloud). The first tool call opens your browser so you can sign in.

An agent can design, plan and *request* an apply. It can never approve one: an apply or a destroy
waits until a person opens the approval link in the Alethia console and approves it there. When a
tool returns an approval link and a digest, show both to the user and wait; do not retry the apply.

Order of work: read (`list_resources`, `get_resource`), design (`create_project`,
`apply_design_patch`), `plan`, `wait_for_job`, `get_plan_result`, then `request_apply`.

Never ask for, print or store a cloud key or a kubeconfig: Alethia has no tool for either.

The skills in `skills/` describe each workflow in more detail. Documentation:
https://alethialabs.io/docs/agents
