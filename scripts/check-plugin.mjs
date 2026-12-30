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
//   4. every MCP config file declares exactly one server, `alethia`, and its address is Alethia
//      Cloud's: the hosted URL itself, or (Claude Code only) the `mcp_url` user option whose
//      manifest default is the hosted URL. Self-hosters override it per agent (README). No other
//      address, no environment variable: Claude's plugin directory blocks a `url` that is not an
//      absolute https URL, `${user_config.KEY}` or "", and Codex does not expand variables at all;
//   5. every manifest (Claude Code and its marketplace, Codex, Cursor, Grok, Gemini) names the same
//      version;
//   6. the Codex manifest and codex.mcp.json hold what OpenAI's upload and review require
//      (developers.openai.com/plugins/deploy/submission, read 2026-12-30);
//   7. the Grok manifest points at mcp.json, the fixed address: without it Grok Build reads the Claude
//      manifest, whose address is a Claude Code option.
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
	"get_evidence",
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

/** Alethia Cloud's MCP endpoint: the only address the plugin may carry. */
const HOSTED_URL = "https://alethialabs.io/api/mcp";

/** The MCP config files, the field that holds the `alethia` server's address, and its one value. */
const MCP_FILES = {
	".mcp.json": { field: "url", value: "${user_config.mcp_url}" },
	"mcp.json": { field: "url", value: HOSTED_URL },
	"codex.mcp.json": { field: "url", value: HOSTED_URL },
	// Gemini CLI 0.71 calls `httpUrl` deprecated and asks for `url` with `"type": "http"`.
	"gemini-extension.json": { field: "url", value: HOSTED_URL },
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

// 4. Every MCP config names the one `alethia` server at Alethia Cloud's address.
for (const [file, { field, value }] of Object.entries(MCP_FILES)) {
	const servers = JSON.parse(readFileSync(join(root, file), "utf8")).mcpServers ?? {};
	const names = Object.keys(servers);
	if (names.length !== 1 || names[0] !== "alethia") {
		errors.push(`${file}: must declare exactly one server, "alethia" (found: ${names.join(", ") || "none"})`);
	}
	for (const [server, config] of Object.entries(servers)) {
		if (config[field] !== value) errors.push(`${file}: "${server}" ${field} must be ${value}`);
		for (const other of ["url", "httpUrl", "command"].filter((k) => k !== field)) {
			if (other in config) errors.push(`${file}: "${server}" must not set ${other}`);
		}
	}
}

// 4d. Grok Build (Cursor) refuses a `${VAR}` in mcp.json that the manifest does not declare; carry none.
if (/\$\{/.test(readFileSync(join(root, "mcp.json"), "utf8"))) errors.push("mcp.json: holds a ${...} placeholder; it names the hosted URL only");

// 5. Every manifest names the same version.
const versions = Object.fromEntries(
	[".claude-plugin/plugin.json", ".codex-plugin/plugin.json", ".cursor-plugin/plugin.json", ".grok-plugin/plugin.json", "gemini-extension.json"].map((f) => [f, JSON.parse(readFileSync(join(root, f), "utf8")).version]),
);
for (const plugin of JSON.parse(readFileSync(join(root, ".claude-plugin/marketplace.json"), "utf8")).plugins) {
	versions[`.claude-plugin/marketplace.json (${plugin.name})`] = plugin.version;
}
if (new Set(Object.values(versions)).size !== 1) errors.push(`manifests disagree on the version: ${JSON.stringify(versions)}`);

// 4b. The Claude Code option behind ${user_config.mcp_url} defaults to the hosted address.
const claudeManifest = JSON.parse(readFileSync(join(root, ".claude-plugin/plugin.json"), "utf8"));
const mcpUrlOption = claudeManifest.userConfig?.mcp_url;
if (mcpUrlOption?.type !== "string" || mcpUrlOption.default !== HOSTED_URL) {
	errors.push(`.claude-plugin/plugin.json: userConfig.mcp_url must be a string option with default ${HOSTED_URL}`);
}
if (mcpUrlOption?.sensitive) errors.push(".claude-plugin/plugin.json: userConfig.mcp_url is an address, not a secret");

// 4c. No address other than the hosted one anywhere in the plugin's JSON or skills.
for (const file of walk(root).filter((f) => f.endsWith(".json") || f.endsWith(".md"))) {
	if (file.endsWith("README.md")) continue; // the README shows self-host examples on purpose
	for (const match of readFileSync(file, "utf8").matchAll(/https:\/\/[^\s"'`)]*\/api\/mcp\b/g)) {
		if (match[0] !== HOSTED_URL && !match[0].includes("example.com")) {
			errors.push(`${file.slice(root.length)}: names the server address ${match[0]}; only ${HOSTED_URL} is allowed`);
		}
	}
}

// 6. What OpenAI requires of the Codex package.
const codex = JSON.parse(readFileSync(join(root, ".codex-plugin/plugin.json"), "utf8"));
const listing = codex.interface ?? {};
/** Records an error unless `text` is a non-empty string of at most `limit` characters. */
function requireText(where, text, limit) {
	if (typeof text !== "string" || text === "") errors.push(`${where}: missing`);
	else if (text.length > limit) errors.push(`${where}: ${text.length} characters, limit ${limit}`);
}
const LISTING_LIMITS = { displayName: 30, shortDescription: 30, longDescription: 4000, developerName: 80, category: 80, logo: 1024, composerIcon: 1024 };
for (const [key, limit] of Object.entries(LISTING_LIMITS)) requireText(`.codex-plugin/plugin.json: interface.${key}`, listing[key], limit);
for (const key of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) {
	requireText(`.codex-plugin/plugin.json: interface.${key}`, listing[key], 1024);
	if (!String(listing[key]).startsWith("https://")) errors.push(`.codex-plugin/plugin.json: interface.${key} must be an https URL`);
}
if (!Array.isArray(listing.capabilities) || listing.capabilities.length > 20) errors.push(".codex-plugin/plugin.json: interface.capabilities must be a list of at most 20");
else for (const [i, text] of listing.capabilities.entries()) requireText(`.codex-plugin/plugin.json: interface.capabilities[${i}]`, text, 120);
if (!Array.isArray(listing.defaultPrompt) || listing.defaultPrompt.length > 3) errors.push(".codex-plugin/plugin.json: interface.defaultPrompt must be a list of at most 3");
else for (const [i, text] of listing.defaultPrompt.entries()) requireText(`.codex-plugin/plugin.json: interface.defaultPrompt[${i}]`, text, 128);
const cases = codex.extensions?.["com.openai"]?.review?.test_cases ?? {};
if (cases.positive?.length !== 5 || cases.negative?.length !== 3) errors.push(".codex-plugin/plugin.json: OpenAI's review needs exactly five positive and three negative test cases");
for (const { description, tools_triggered: tools } of cases.positive ?? []) {
	for (const tool of String(tools).split(", ")) {
		if (!KNOWN_TOOLS.has(tool)) errors.push(`.codex-plugin/plugin.json: test case "${description}" names "${tool}", which the MCP server does not declare`);
	}
}
const auth = JSON.parse(readFileSync(join(root, "codex.mcp.json"), "utf8")).mcpServers?.alethia?.extensions?.["com.openai"]?.auth;
if (auth?.type !== "oauth" || auth.client?.mode !== "cimd" || ![auth.authorizationUrl, auth.tokenUrl].every((u) => String(u).startsWith("https://alethialabs.io/"))) {
	errors.push("codex.mcp.json: OpenAI needs an oauth auth block with authorizationUrl, tokenUrl on alethialabs.io and client.mode cimd");
}

// 7. The Grok manifest names the fixed-address MCP file.
if (JSON.parse(readFileSync(join(root, ".grok-plugin/plugin.json"), "utf8")).mcpServers !== "./mcp.json") {
	errors.push(".grok-plugin/plugin.json: mcpServers must be ./mcp.json");
}

if (errors.length > 0) {
	console.error(errors.map((e) => `- ${e}`).join("\n"));
	process.exit(1);
}
console.log(`OK: ${present.length} skills, ${Object.keys(MCP_FILES).length} MCP config files.`);
