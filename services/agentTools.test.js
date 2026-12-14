import assert from 'node:assert/strict';
import { AGENT_TOOLS_MANIFEST, isValidBackup, mergeOneShotsIntoCampaign, registerAgentTools, stateToMarkdown } from './agentTools.js';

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
// CRUD write tools are part of the set
for (const expected of ['create_campaign', 'update_campaign', 'delete_campaign', 'add_hero', 'update_hero', 'remove_hero', 'add_monster', 'update_monster', 'remove_monster', 'add_npc', 'update_npc', 'remove_npc', 'add_chapter', 'update_chapter', 'remove_chapter', 'add_useful_link', 'remove_useful_link', 'create_one_shot', 'update_one_shot', 'delete_one_shot', 'merge_one_shots_into_campaign', 'create_player_game', 'update_player_game', 'delete_player_game', 'delete_map']) {
    assert.ok(names.includes(expected), `missing write tool ${expected}`);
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

// ---- Write tools end-to-end via a fake WebMCP api ---------------------------
const registered = new Map();
globalThis.document = { modelContext: { registerTool: (def) => { registered.set(def.name, def); return { unregister() { registered.delete(def.name); } }; } } };
let state = structuredClone(good);
const unregister2 = registerAgentTools({ getState: () => state, loadState: (s) => { state = s; } });
delete globalThis.document;
assert.equal(registered.size, names.length, 'every manifest tool is registered');
const call = (name, args) => registered.get(name).execute(args);
const okJson = async (name, args) => {
    const r = await call(name, args);
    assert.ok(!r.isError, `${name} should not error: ${r.content[0].text}`);
    return JSON.parse(r.content[0].text);
};
const errText = async (name, args) => {
    const r = await call(name, args);
    assert.ok(r.isError, `${name} should error`);
    return r.content[0].text;
};

// campaign CRUD (system is always Fabula Ultima, no longer a parameter)
const camp = await okJson('create_campaign', { name: 'Campagna Test', tone: 'JRPG' });
assert.ok(camp.id);
assert.equal(state.campaigns.length, 1);
assert.equal(state.campaigns[0].gameSettings.system, 'Fabula Ultima', 'system is hardcoded to Fabula Ultima');
assert.equal(state.campaigns[0].gameSettings.tone, 'JRPG');
assert.equal((await okJson('update_campaign', { id: camp.id, name: 'Renamed', story: { storyName: 'Saga', previousSituation: 'Inizio' } })).ok, true);
assert.equal(state.campaigns[0].name, 'Renamed');
assert.equal(state.campaigns[0].storyData.storyName, 'Saga');
assert.match(await errText('update_campaign', { id: 'nope' }), /No campaign/);

// heroes (PCs)
const hero = await okJson('add_hero', { campaignId: camp.id, item: { name: 'Aria', class: 'Mage' } });
assert.ok(hero.id);
await okJson('update_hero', { campaignId: camp.id, itemId: hero.id, changes: { background: 'Ex esiliata' } });
assert.equal(state.campaigns[0].heroes[0].background, 'Ex esiliata');
assert.equal(state.campaigns[0].heroes[0].name, 'Aria', 'update keeps original fields');
await okJson('remove_hero', { campaignId: camp.id, itemId: hero.id });
assert.equal(state.campaigns[0].heroes.length, 0);

// monsters
const mon = await okJson('add_monster', { campaignId: camp.id, item: { name: 'Golem', type: 'Minore' } });
await okJson('update_monster', { campaignId: camp.id, itemId: mon.id, changes: { level: 5 } });
assert.equal(state.campaigns[0].monsters[0].level, 5);
await okJson('remove_monster', { campaignId: camp.id, itemId: mon.id });
assert.equal(state.campaigns[0].monsters.length, 0);

// NPCs (by id or name)
const npc = await okJson('add_npc', { campaignId: camp.id, name: 'Eldrin', description: 'Custode del portale' });
await okJson('update_npc', { campaignId: camp.id, npcId: npc.id, description: 'Custode del Portale dei Mondi' });
assert.equal(state.campaigns[0].storyData.NPC[0].description, 'Custode del Portale dei Mondi');
await okJson('remove_npc', { campaignId: camp.id, name: 'Eldrin' });
assert.equal(state.campaigns[0].storyData.NPC.length, 0);

// useful links
const link = await okJson('add_useful_link', { ownerType: 'campaign', ownerId: camp.id, name: 'Mappa', url: 'https://example.com/m' });
await okJson('remove_useful_link', { ownerType: 'campaign', ownerId: camp.id, linkId: link.id });
assert.equal(state.campaigns[0].usefulLinks.length, 0);

// one-shot create/update/merge/delete
const os1 = await okJson('create_one_shot', { title: 'Avventura A' });
const os2 = await okJson('create_one_shot', { title: 'Avventura B' });
await okJson('update_one_shot', { id: os2.id, changes: { sequelOf: os1.id, npcs: [{ name: 'Pip', role: 'alleato' }] } });
const merged = await okJson('merge_one_shots_into_campaign', { campaignId: camp.id });
assert.equal(merged.merged, 2);
assert.equal(state.oneShots.length, 0, 'merged one-shots leave the one-shot list');
assert.equal(state.campaigns[0].chapters.length, 2);
assert.equal(state.campaigns[0].chapters[0].title, 'Avventura A', 'chain root first');
assert.equal(state.campaigns[0].chapters[1].sequelOf, os1.id, 'sequel keeps link');
assert.equal(state.campaigns[0].storyData.NPC[0].name, 'Pip', 'NPC merged from one-shot');
await okJson('remove_chapter', { campaignId: camp.id, itemId: os2.id });
assert.equal(state.campaigns[0].chapters.length, 1);
assert.match(await errText('delete_one_shot', { id: os1.id }), /No one-shot/, 'already-merged one-shot is gone from the list');

// player games + maps
const pg = await okJson('create_player_game', { name: 'Party' });
await okJson('update_player_game', { id: pg.id, changes: { notes: ['sessione 1'] } });
assert.deepEqual(state.playerGames[0].notes, ['sessione 1']);
await okJson('delete_player_game', { id: pg.id });
assert.equal(state.playerGames.length, 0);
state.maps = [{ id: 'm1', name: 'Mappa' }];
await okJson('delete_map', { id: 'm1' });
assert.equal(state.maps.length, 0);

// delete campaign
await okJson('delete_campaign', { id: camp.id });
assert.equal(state.campaigns.length, 0);

// merge helper: dedup + chain order on a bare campaign
const mergedCamp = mergeOneShotsIntoCampaign(
    { id: 'c', storyData: { NPC: [{ name: 'X', description: 'vecchia' }] }, heroes: [], monsters: [], usefulLinks: [{ id: 'l1', url: 'https://a' }] },
    [
        { id: 's2', title: 'B', sequelOf: 's1', monsters: [{ name: 'Slime', type: 'generic' }], npcs: [{ name: 'X', role: 'r' }], usefulLinks: [{ id: 'l2', url: 'https://a' }, { id: 'l3', url: 'https://b' }] },
        { id: 's1', title: 'A', monsters: [{ name: 'Slime', type: 'generic' }] }
    ]
);
assert.deepEqual(mergedCamp.chapters.map(c => c.id), ['s1', 's2'], 'sequel chain ordered');
assert.equal(mergedCamp.monsters.length, 1, 'monsters deduped');
assert.equal(mergedCamp.usefulLinks.length, 2, 'links deduped by url');
assert.equal(mergedCamp.storyData.NPC.length, 1, 'NPCs deduped by name');

unregister2();

console.log('agentTools.test.js: all checks passed');
