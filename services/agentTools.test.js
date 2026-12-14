import assert from 'node:assert/strict';
import { AGENT_TOOLS_MANIFEST, isValidBackup, registerAgentTools, stateToMarkdown } from './agentTools.js';

// Manifest: unique tool names, each with description + inputSchema, no run functions leaked.
const names = AGENT_TOOLS_MANIFEST.tools.map(t => t.name);
assert.equal(new Set(names).size, names.length, 'tool names must be unique');
assert.ok(names.length >= 8, 'expected the full tool set');
for (const tool of AGENT_TOOLS_MANIFEST.tools) {
    assert.ok(tool.name && tool.description, `tool ${tool.name} needs name+description`);
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.run, undefined, 'manifest must not embed run functions');
}
for (const expected of ['get_app_info', 'list_campaigns', 'list_one_shots', 'get_campaign', 'get_one_shot', 'export_backup', 'export_markdown', 'import_backup']) {
    assert.ok(names.includes(expected), `missing tool ${expected}`);
}

// Backup validation mirrors the in-app restore rule (version >= 3, campaigns[], usage).
const good = { version: 8, campaigns: [], oneShots: [], playerGames: [], maps: [], usage: { promptsToday: 0, lastPromptDate: '2026-12-14' } };
assert.ok(isValidBackup(good));
assert.ok(isValidBackup({ version: 3, campaigns: [], usage: {} }), 'version 3 is the minimum accepted');
assert.ok(!isValidBackup({ version: 2, campaigns: [], usage: {} }));
assert.ok(!isValidBackup({ version: 8, usage: {} }), 'campaigns array required');
assert.ok(!isValidBackup(null) && !isValidBackup('x') && !isValidBackup([]));

// Markdown export mentions every section and entity names.
const md = stateToMarkdown({ ...good, campaigns: [{ id: 'c1', name: 'Campagna Alfa', system: 'Fabula Ultima', tone: 'JRPG', scenes: [{}, {}] }], oneShots: [{ id: 'o1', title: 'One-shot Beta' }] });
assert.match(md, /# The GM's Codex — Markdown export/);
assert.match(md, /## Campaigns \(1\)/);
assert.match(md, /### Campagna Alfa/);
assert.match(md, /- System: Fabula Ultima/);
assert.match(md, /- scenes: 2 item\(s\)/);
assert.match(md, /### One-shot Beta/);
assert.match(md, /## Player games \(0\)/);
assert.match(md, /_None\._/);

// registerAgentTools is a safe no-op outside a browser (no document).
const unregister = registerAgentTools({ getState: () => good, loadState: () => {} });
assert.equal(typeof unregister, 'function');
unregister();

console.log('agentTools.test.js: all checks passed');
