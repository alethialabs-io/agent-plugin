#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Alethia Labs <legal@alethialabs.io>
// SPDX-License-Identifier: Apache-2.0

// Checks the plugin's own rules, the ones no agent's validator knows about:
//   1. every JSON file parses;
//   2. every skill has `name` (equal to its folder) and `description` frontmatter, and is under
//      500 lines;
//   3. every tool a skill names in its "Tools you use" table is a tool the Alethia MCP server
//      declares (KNOWN_TOOLS below, copied from EXTERNAL_TOOLS in
//      apps/console/lib/ai/mcp/surface.ts of alethialabs-io/alethialabs);
//   4. no MCP config file carries a server address: the address comes only from ALETHIA_MCP_URL.
// Run: node scripts/check-plugin.mjs

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const errors = [];

/** The core tools the Alethia MCP server declares. Update with surface.ts when it changes. */
const KNOWN_TOOLS = new Set([
	"list_resources",
	"get_resource",
	"get_plan_result",
	"catalog",
	"cidr_for_hosts",
	"compare_providers",
	"get_usage",
	"search_docs",
	"validate_design",
	"apply_design_patch",
	"create_project",
	"open_change_pull_request",
	"scan_repo",
	"plan",
	"request_apply",
	"request_destroy",
	"wait_for_job",
	"get_job_logs",
	"cancel_job",
	"send_feedback",
]);

/** The eight skills the plugin ships. */
const SKILLS = [
	"design-infrastructure",
	"import-a-repo",
	"plan-and-request-apply",
	"connect-a-cloud",
	"debug-a-failed-job",
	"cost-review",
	"day-2-operations",
	"self-host-install",
];

/** The MCP config files, and the one value each server's address may hold. */
const MCP_FILES = {
	".mcp.json": "${ALETHIA_MCP_URL}",
	"mcp.json": "${env:ALETHIA_MCP_URL}",
	"codex.mcp.json": null,
};

/** Lists every file under a directory, skipping .git and node_modules. */
function walk(dir) {
	return readdirSync(dir).flatMap((name) => {
		if (name === ".git" || name === "node_modules") return [];
		const path = join(dir, name);
		return statSync(path).isDirectory() ? walk(path) : [path];
	});
}

// 1. JSON parses.
for (const file of walk(root).filter((f) => f.endsWith(".json"))) {
	try {
		JSON.parse(readFileSync(file, "utf8"));
	} catch (error) {
		errors.push(`${file}: invalid JSON (${error.message})`);
	}
}

// 2 and 3. Skills.
const present = readdirSync(join(root, "skills")).filter((n) =>
	statSync(join(root, "skills", n)).isDirectory(),
);
for (const name of SKILLS) {
	if (!present.includes(name)) errors.push(`skills/${name}: missing`);
}
for (const name of present) {
	if (!SKILLS.includes(name)) errors.push(`skills/${name}: not one of the eight skills`);
	const file = join(root, "skills", name, "SKILL.md");
	let text;
	try {
		text = readFileSync(file, "utf8");
	} catch {
		errors.push(`skills/${name}/SKILL.md: missing`);
		continue;
	}
	const lines = text.split("\n");
	if (lines.length >= 500) errors.push(`skills/${name}/SKILL.md: ${lines.length} lines, limit 500`);
	const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
	if (!fm) {
		errors.push(`skills/${name}/SKILL.md: no frontmatter`);
		continue;
	}
	const field = (key) => fm[1].match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1].trim();
	if (field("name") !== name) errors.push(`skills/${name}/SKILL.md: frontmatter name is not "${name}"`);
	if (!field("description")) errors.push(`skills/${name}/SKILL.md: no description`);
	// Tool table rows start with the tool name in backticks.
	for (const row of text.matchAll(/^\| `([a-z_]+)`/gm)) {
		if (!KNOWN_TOOLS.has(row[1])) {
			errors.push(`skills/${name}/SKILL.md: names "${row[1]}", which the MCP server does not declare`);
		}
	}
}

// 4. No server address in the MCP config files.
for (const [file, allowed] of Object.entries(MCP_FILES)) {
	const servers = JSON.parse(readFileSync(join(root, file), "utf8")).mcpServers ?? {};
	for (const [server, config] of Object.entries(servers)) {
		if (allowed === null) errors.push(`${file}: declares "${server}"; this file must stay empty`);
		else if (config.url !== allowed) errors.push(`${file}: "${server}" url must be ${allowed}`);
	}
}

if (errors.length > 0) {
	console.error(errors.map((e) => `- ${e}`).join("\n"));
	process.exit(1);
}
console.log(`OK: ${present.length} skills, ${Object.keys(MCP_FILES).length} MCP config files.`);
