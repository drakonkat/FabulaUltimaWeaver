// Agent-facing interfaces for The GM's Codex: WebMCP tools + import/export helpers.
//
// This module is intentionally dependency-free: vite.config.js imports
// AGENT_TOOLS_MANIFEST from here so the built /webmcp-tools.json always matches
// the tools the app actually registers in the browser.

const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';

const textResult = (value) => ({
    content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }]
});

const errorResult = (message) => ({
    content: [{ type: 'text', text: String(message) }],
    isError: true
});

// ---- Write (CRUD) helpers --------------------------------------------------
const uuid = () => (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2);
const findById = (arr, id) => (arr || []).find(x => x.id === id);
const mapById = (arr, id, fn) => (arr || []).map(x => (x.id === id ? fn(x) : x));
const withoutId = (arr, id) => (arr || []).filter(x => x.id !== id);
const touch = (item) => ({ ...item, lastModified: Date.now() });
const campOf = (s, id) => findById(s.campaigns, id) || `No campaign with id "${id}".`;

// A write tool: read the live state, mutate it in place, persist via loadState.
// The mutate fn returns a result value, or an error string.
const wtool = (name, description, inputSchema, fn) => ({
    name, description, inputSchema,
    run: (args, h) => {
        const s = h.getState && h.getState();
        if (!s || !Array.isArray(s.campaigns)) return errorResult('No app state in this browser session.');
        const res = fn(args || {}, s);
        if (typeof res === 'string') return errorResult(res);
        if (typeof h.loadState === 'function') h.loadState(s);
        return textResult(res ?? { ok: true });
    }
});

// add/update/remove tools for an array field of a campaign (heroes, monsters, chapters...).
const campaignListTools = (prefix, listKey, itemNoun) => [
    wtool(`add_${prefix}`, `Add a ${itemNoun} to a campaign (array "${listKey}"). An id is assigned if missing.`, {
        type: 'object',
        properties: { campaignId: { type: 'string' }, item: { type: 'object', description: `The ${itemNoun} object` } },
        required: ['campaignId', 'item']
    }, ({ campaignId, item }, s) => {
        const c = campOf(s, campaignId); if (typeof c === 'string') return c;
        if (!item || typeof item !== 'object' || Array.isArray(item)) return 'item must be an object.';
        const it = { ...item, id: item.id || uuid() };
        s.campaigns = mapById(s.campaigns, campaignId, cc => touch({ ...cc, [listKey]: [...(cc[listKey] || []), it] }));
        return { ok: true, id: it.id };
    }),
    wtool(`update_${prefix}`, `Merge changes into an existing ${itemNoun} of a campaign, matched by id.`, {
        type: 'object',
        properties: { campaignId: { type: 'string' }, itemId: { type: 'string' }, changes: { type: 'object' } },
        required: ['campaignId', 'itemId', 'changes']
    }, ({ campaignId, itemId, changes }, s) => {
        const c = campOf(s, campaignId); if (typeof c === 'string') return c;
        if (!findById(c[listKey], itemId)) return `No ${itemNoun} with id "${itemId}" in campaign "${campaignId}".`;
        s.campaigns = mapById(s.campaigns, campaignId, cc => touch({ ...cc, [listKey]: mapById(cc[listKey], itemId, x => ({ ...x, ...changes, id: x.id })) }));
        return { ok: true, id: itemId };
    }),
    wtool(`remove_${prefix}`, `Remove a ${itemNoun} from a campaign by id.`, {
        type: 'object',
        properties: { campaignId: { type: 'string' }, itemId: { type: 'string' } },
        required: ['campaignId', 'itemId']
    }, ({ campaignId, itemId }, s) => {
        const c = campOf(s, campaignId); if (typeof c === 'string') return c;
        s.campaigns = mapById(s.campaigns, campaignId, cc => touch({ ...cc, [listKey]: withoutId(cc[listKey], itemId) }));
        return { ok: true, id: itemId };
    })
];

/**
 * Move one-shot adventures into a campaign: kept verbatim as "chapters" (in
 * sequel-chain order), NPCs/monsters/heroes/useful links merged and deduped.
 */
export function mergeOneShotsIntoCampaign(camp, shots) {
    const byId = Object.fromEntries(shots.map(x => [x.id, x]));
    const ordered = [];
    const seen = new Set();
    for (const s of shots) {
        if (s.sequelOf && byId[s.sequelOf]) continue; // not a chain root
        let cur = s;
        while (cur && !seen.has(cur.id)) { seen.add(cur.id); ordered.push(cur); cur = shots.find(x => x.sequelOf === cur.id); }
    }
    for (const s of shots) if (!seen.has(s.id)) { seen.add(s.id); ordered.push(s); }
    const npcMap = new Map();
    const addNpc = (name, description) => {
        if (!name) return;
        const ex = npcMap.get(name);
        if (!ex || (description || '').length > (ex.description || '').length) npcMap.set(name, { name, description: description || '' });
    };
    for (const n of (camp.storyData && camp.storyData.NPC) || []) addNpc(n.name, n.description);
    for (const s of shots) for (const n of s.npcs || []) addNpc(n.name, [n.role, n.keyCharacteristic, n.motivation, n.keyInformation].filter(Boolean).join(' — '));
    const uniq = (arr, key) => { const m = new Map(); for (const x of arr || []) { const k = key(x); if (k && !m.has(k)) m.set(k, x); } return [...m.values()]; };
    return {
        ...camp,
        storyData: { ...(camp.storyData || {}), NPC: [...npcMap.values()] },
        heroes: uniq([...(camp.heroes || []), ...shots.flatMap(s => s.heroes || [])], h => h.name || h.id),
        monsters: uniq([...(camp.monsters || []), ...shots.flatMap(s => s.monsters || [])], m => (m.name || '') + '|' + (m.type || '')),
        usefulLinks: uniq([...(camp.usefulLinks || []), ...shots.flatMap(s => s.usefulLinks || [])], l => l.url),
        chapters: [...(camp.chapters || []), ...ordered],
        mergedFromOneShots: [...(camp.mergedFromOneShots || []), ...shots.map(x => x.id)],
        lastModified: Date.now()
    };
}

const WRITE_TOOLS = [
    wtool('create_campaign', 'Create a new empty campaign (storyData null, empty heroes/monsters).', {
        type: 'object',
        properties: { name: { type: 'string' }, system: { type: 'string' }, tone: { type: 'string' } },
        required: ['name']
    }, ({ name, system, tone }, s) => {
        const c = { id: uuid(), name, storyData: null, heroes: [], monsters: [], gameSettings: { system: system || 'Fabula Ultima', tone: tone || 'High Fantasy' }, lastModified: Date.now() };
        s.campaigns = [...(s.campaigns || []), c];
        return { ok: true, id: c.id, name: c.name };
    }),
    wtool('update_campaign', 'Update a campaign: name, gameSettings system/tone, and/or "story" fields shallow-merged into storyData (storyName, backgroundStory, previousSituation, masterToRead, worldSituationUpdate, mustCombat, NPC).', {
        type: 'object',
        properties: { id: { type: 'string' }, name: { type: 'string' }, system: { type: 'string' }, tone: { type: 'string' }, story: { type: 'object' } },
        required: ['id']
    }, ({ id, name, system, tone, story }, s) => {
        const c = campOf(s, id); if (typeof c === 'string') return c;
        const next = { ...c, lastModified: Date.now() };
        if (name) next.name = name;
        if (system || tone) next.gameSettings = { ...(c.gameSettings || {}), ...(system ? { system } : {}), ...(tone ? { tone } : {}) };
        if (story) next.storyData = { ...(c.storyData || {}), ...story };
        s.campaigns = mapById(s.campaigns, id, () => next);
        return { ok: true, id };
    }),
    wtool('delete_campaign', 'Delete a campaign and all its content.', {
        type: 'object',
        properties: { id: { type: 'string' } },
        required: ['id']
    }, ({ id }, s) => {
        if (!findById(s.campaigns, id)) return `No campaign with id "${id}".`;
        s.campaigns = withoutId(s.campaigns, id);
        return { ok: true, id };
    }),
    ...campaignListTools('hero', 'heroes', 'hero (playable character)'),
    ...campaignListTools('monster', 'monsters', 'monster'),
    ...campaignListTools('chapter', 'chapters', 'chapter (a one-shot merged into the campaign)'),
    // NPCs live in campaign.storyData.NPC and may lack an id -> matched by name too
    wtool('add_npc', 'Add an NPC to a campaign (storyData.NPC).', {
        type: 'object',
        properties: { campaignId: { type: 'string' }, name: { type: 'string' }, description: { type: 'string' } },
        required: ['campaignId', 'name']
    }, ({ campaignId, name, description }, s) => {
        const c = campOf(s, campaignId); if (typeof c === 'string') return c;
        const npc = { id: uuid(), name, description: description || '' };
        s.campaigns = mapById(s.campaigns, campaignId, cc => touch({ ...cc, storyData: { ...(cc.storyData || {}), NPC: [...((cc.storyData && cc.storyData.NPC) || []), npc] } }));
        return { ok: true, id: npc.id, name: npc.name };
    }),
    wtool('update_npc', 'Update a campaign NPC by npcId (or by current name). Pass newName to rename.', {
        type: 'object',
        properties: { campaignId: { type: 'string' }, npcId: { type: 'string' }, name: { type: 'string' }, newName: { type: 'string' }, description: { type: 'string' } },
        required: ['campaignId']
    }, ({ campaignId, npcId, name, newName, description }, s) => {
        const c = campOf(s, campaignId); if (typeof c === 'string') return c;
        const list = (c.storyData && c.storyData.NPC) || [];
        const idx = npcId ? list.findIndex(n => n.id === npcId) : list.findIndex(n => n.name === name);
        if (idx < 0) return `No NPC found (npcId "${npcId || ''}" / name "${name || ''}").`;
        const next = [...list];
        next[idx] = { ...next[idx], ...(newName ? { name: newName } : {}), ...(description !== undefined ? { description } : {}) };
        s.campaigns = mapById(s.campaigns, campaignId, cc => touch({ ...cc, storyData: { ...(cc.storyData || {}), NPC: next } }));
        return { ok: true, id: next[idx].id || null, name: next[idx].name };
    }),
    wtool('remove_npc', 'Remove a campaign NPC by npcId (or by name).', {
        type: 'object',
        properties: { campaignId: { type: 'string' }, npcId: { type: 'string' }, name: { type: 'string' } },
        required: ['campaignId']
    }, ({ campaignId, npcId, name }, s) => {
        const c = campOf(s, campaignId); if (typeof c === 'string') return c;
        const list = (c.storyData && c.storyData.NPC) || [];
        const next = npcId ? list.filter(n => n.id !== npcId) : list.filter(n => n.name !== name);
        s.campaigns = mapById(s.campaigns, campaignId, cc => touch({ ...cc, storyData: { ...(cc.storyData || {}), NPC: next } }));
        return { ok: true };
    }),
    // useful links on a campaign or a one-shot
    wtool('add_useful_link', 'Add a useful link to a campaign or one-shot.', {
        type: 'object',
        properties: { ownerType: { type: 'string', enum: ['campaign', 'oneShot'] }, ownerId: { type: 'string' }, name: { type: 'string' }, url: { type: 'string' } },
        required: ['ownerType', 'ownerId', 'url']
    }, ({ ownerType, ownerId, name, url }, s) => {
        const key = ownerType === 'oneShot' ? 'oneShots' : 'campaigns';
        if (!findById(s[key], ownerId)) return `No ${ownerType} with id "${ownerId}".`;
        const link = { id: uuid(), name: name || url, url };
        s[key] = mapById(s[key], ownerId, x => touch({ ...x, usefulLinks: [...(x.usefulLinks || []), link] }));
        return { ok: true, id: link.id };
    }),
    wtool('remove_useful_link', 'Remove a useful link by id from a campaign or one-shot.', {
        type: 'object',
        properties: { ownerType: { type: 'string', enum: ['campaign', 'oneShot'] }, ownerId: { type: 'string' }, linkId: { type: 'string' } },
        required: ['ownerType', 'ownerId', 'linkId']
    }, ({ ownerType, ownerId, linkId }, s) => {
        const key = ownerType === 'oneShot' ? 'oneShots' : 'campaigns';
        if (!findById(s[key], ownerId)) return `No ${ownerType} with id "${ownerId}".`;
        s[key] = mapById(s[key], ownerId, x => touch({ ...x, usefulLinks: withoutId(x.usefulLinks, linkId) }));
        return { ok: true, id: linkId };
    }),
    // one-shots
    wtool('create_one_shot', 'Create a new empty one-shot adventure (one empty story arc).', {
        type: 'object',
        properties: { title: { type: 'string' } },
        required: ['title']
    }, ({ title }, s) => {
        const os = { id: uuid(), title, mainStoryArcs: [{ id: uuid(), title, premise: '', hook: '', objective: '', stakes: '', climax: '', resolution: '' }], locations: [], events: [], npcs: [], items: [], heroes: [], monsters: [], lastModified: Date.now() };
        s.oneShots = [...(s.oneShots || []), os];
        return { ok: true, id: os.id, title: os.title };
    }),
    wtool('update_one_shot', 'Shallow-merge changes into a one-shot (title, mainStoryArcs, locations, events, npcs, items, heroes, monsters, sequelOf, usefulLinks).', {
        type: 'object',
        properties: { id: { type: 'string' }, changes: { type: 'object' } },
        required: ['id', 'changes']
    }, ({ id, changes }, s) => {
        if (!findById(s.oneShots, id)) return `No one-shot with id "${id}".`;
        s.oneShots = mapById(s.oneShots, id, x => touch({ ...x, ...changes, id: x.id }));
        return { ok: true, id };
    }),
    wtool('delete_one_shot', 'Delete a one-shot adventure.', {
        type: 'object',
        properties: { id: { type: 'string' } },
        required: ['id']
    }, ({ id }, s) => {
        if (!findById(s.oneShots, id)) return `No one-shot with id "${id}".`;
        s.oneShots = withoutId(s.oneShots, id);
        return { ok: true, id };
    }),
    wtool('merge_one_shots_into_campaign', 'Move one-shots into a campaign: pass oneShotIds, or omit to merge ALL one-shots. They are kept verbatim as campaign "chapters" (sequel-chain order), NPCs/monsters/heroes/useful links are merged and deduped, and the one-shots are removed from the one-shot list.', {
        type: 'object',
        properties: { campaignId: { type: 'string' }, oneShotIds: { type: 'array', items: { type: 'string' } } },
        required: ['campaignId']
    }, ({ campaignId, oneShotIds }, s) => {
        const c = campOf(s, campaignId); if (typeof c === 'string') return c;
        const shots = (s.oneShots || []).filter(os => !oneShotIds || oneShotIds.includes(os.id));
        if (!shots.length) return 'No matching one-shots to merge.';
        const merged = mergeOneShotsIntoCampaign(c, shots);
        s.campaigns = mapById(s.campaigns, campaignId, () => merged);
        s.oneShots = (s.oneShots || []).filter(os => !shots.includes(os));
        return { ok: true, merged: shots.length, chapters: merged.chapters.length };
    }),
    // player games
    wtool('create_player_game', 'Create a new player-mode game.', {
        type: 'object',
        properties: { name: { type: 'string' } },
        required: ['name']
    }, ({ name }, s) => {
        const g = { id: uuid(), name, hero: null, monsters: [], npcs: [], notes: [], lastModified: Date.now() };
        s.playerGames = [...(s.playerGames || []), g];
        return { ok: true, id: g.id, name: g.name };
    }),
    wtool('update_player_game', 'Shallow-merge changes into a player game (name, hero, monsters, npcs, notes).', {
        type: 'object',
        properties: { id: { type: 'string' }, changes: { type: 'object' } },
        required: ['id', 'changes']
    }, ({ id, changes }, s) => {
        if (!findById(s.playerGames, id)) return `No player game with id "${id}".`;
        s.playerGames = mapById(s.playerGames, id, x => touch({ ...x, ...changes, id: x.id }));
        return { ok: true, id };
    }),
    wtool('delete_player_game', 'Delete a player-mode game.', {
        type: 'object',
        properties: { id: { type: 'string' } },
        required: ['id']
    }, ({ id }, s) => {
        if (!findById(s.playerGames, id)) return `No player game with id "${id}".`;
        s.playerGames = withoutId(s.playerGames, id);
        return { ok: true, id };
    }),
    // battle maps: creation happens in the map editor UI; agents can list and delete
    wtool('delete_map', 'Delete a battle map by id.', {
        type: 'object',
        properties: { id: { type: 'string' } },
        required: ['id']
    }, ({ id }, s) => {
        if (!findById(s.maps, id)) return `No map with id "${id}".`;
        s.maps = withoutId(s.maps, id);
        return { ok: true, id };
    })
];


/** Same validation rule used by the in-app backup restore (BackupManager / App). */
export function isValidBackup(data) {
    return !!data && typeof data === 'object' && !Array.isArray(data)
        && typeof data.version === 'number' && data.version >= 3
        && Array.isArray(data.campaigns) && !!data.usage;
}

const summarize = (item) => ({
    id: item.id ?? null,
    name: item.name ?? item.title ?? null,
    system: item.system ?? null,
    tone: item.tone ?? null,
    lastModified: item.lastModified ?? null
});

/** Human/agent-readable Markdown overview of the whole app state. Full fidelity stays in the JSON backup. */
export function stateToMarkdown(state) {
    const s = state || {};
    const lines = [
        `# The GM's Codex — Markdown export`,
        '',
        `- State version: ${s.version ?? 'unknown'}`,
        `- Exported: ${new Date().toISOString()}`,
        ''
    ];
    const section = (title, items) => {
        lines.push(`## ${title} (${items.length})`, '');
        if (!items.length) lines.push('_None._', '');
        for (const item of items) {
            lines.push(`### ${item.name || item.title || item.id}`, '');
            if (item.system) lines.push(`- System: ${item.system}`);
            if (item.tone) lines.push(`- Tone: ${item.tone}`);
            if (item.lastModified) lines.push(`- Last modified: ${new Date(item.lastModified).toISOString()}`);
            for (const [key, value] of Object.entries(item)) {
                if (['id', 'name', 'title', 'system', 'tone', 'lastModified'].includes(key)) continue;
                if (Array.isArray(value)) lines.push(`- ${key}: ${value.length} item(s)`);
                else if (typeof value === 'string' && value.length <= 300) lines.push(`- ${key}: ${value}`);
                else if (typeof value === 'string') lines.push(`- ${key}: ${value.slice(0, 300)}… (${value.length} chars total — use the JSON backup for the full text)`);
            }
            lines.push('');
        }
    };
    section('Campaigns', s.campaigns || []);
    section('One-shots', s.oneShots || []);
    section('Player games', s.playerGames || []);
    section('Battle maps', s.maps || []);
    lines.push('---', '');
    lines.push('Full-fidelity export: JSON via the `export_backup` WebMCP tool or Backup → "Download Backup File" (`.json`).');
    lines.push('Import: the `import_backup` WebMCP tool or Backup → "Restore from File" / paste. The JSON needs `version >= 3`, a `campaigns` array and a `usage` object.');
    return lines.join('\n') + '\n';
}

const TOOLS = [
    {
        name: 'get_app_info',
        description: "Info about The GM's Codex: what it is, app version, modes/views, machine-readable endpoints and current content counts.",
        inputSchema: { type: 'object', properties: {} },
        run: (_args, h) => {
            const s = h.getState() || {};
            return textResult({
                name: "The GM's Codex",
                version: APP_VERSION,
                description: 'AI assistant for tabletop RPG game masters (Fabula Ultima, D&D 5e, generic fantasy): scenes, NPCs, monsters, one-shots, battle maps, campaign notes. Agents get read AND write (CRUD) tools: create/update/delete campaigns, heroes (PCs), monsters, NPCs, chapters, useful links, one-shots, player games and maps, plus export/import of the full state.',
                appType: 'Single-page React app on static hosting. All user data lives in browser localStorage only; nothing is sent to a server except AI prompts to the configured OpenAI-compatible gateway.',
                modes: ['gm', 'player'],
                gmViews: ['campaigns', 'one-shots'],
                machineReadableEndpoints: ['/llms.txt', '/llms-full.txt', '/index.md', '/webmcp-tools.json', '/.well-known/mcp/server-card.json', '/robots.txt', '/sitemap.xml'],
                counts: {
                    campaigns: (s.campaigns || []).length,
                    oneShots: (s.oneShots || []).length,
                    playerGames: (s.playerGames || []).length,
                    maps: (s.maps || []).length
                }
            });
        }
    },
    {
        name: 'list_campaigns',
        description: 'List the user\'s campaigns (id, name, system, tone, lastModified).',
        inputSchema: { type: 'object', properties: {} },
        run: (_args, h) => textResult((h.getState()?.campaigns || []).map(summarize))
    },
    {
        name: 'list_one_shots',
        description: 'List the user\'s one-shot adventures (id, title, lastModified).',
        inputSchema: { type: 'object', properties: {} },
        run: (_args, h) => textResult((h.getState()?.oneShots || []).map(summarize))
    },
    {
        name: 'list_player_games',
        description: 'List the user\'s player-mode games (id, name).',
        inputSchema: { type: 'object', properties: {} },
        run: (_args, h) => textResult((h.getState()?.playerGames || []).map(summarize))
    },
    {
        name: 'list_maps',
        description: 'List the user\'s battle maps (id, name).',
        inputSchema: { type: 'object', properties: {} },
        run: (_args, h) => textResult((h.getState()?.maps || []).map(summarize))
    },
    {
        name: 'get_campaign',
        description: 'Get the full data of one campaign by id (use list_campaigns first).',
        inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Campaign id' } }, required: ['id'] },
        run: ({ id }, h) => {
            const found = (h.getState()?.campaigns || []).find(c => c.id === id);
            return found ? textResult(found) : errorResult(`No campaign with id "${id}".`);
        }
    },
    {
        name: 'get_one_shot',
        description: 'Get the full data of one one-shot adventure by id (use list_one_shots first).',
        inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'One-shot id' } }, required: ['id'] },
        run: ({ id }, h) => {
            const found = (h.getState()?.oneShots || []).find(os => os.id === id);
            return found ? textResult(found) : errorResult(`No one-shot with id "${id}".`);
        }
    },
    {
        name: 'export_backup',
        description: 'Export the complete app state as a JSON backup string — the exact format accepted by import_backup and by the in-app Backup restore.',
        inputSchema: { type: 'object', properties: {} },
        run: (_args, h) => textResult(JSON.stringify(h.getState() || {}, null, 2))
    },
    {
        name: 'export_markdown',
        description: 'Export a human/agent-readable Markdown summary of campaigns, one-shots, player games and battle maps.',
        inputSchema: { type: 'object', properties: {} },
        run: (_args, h) => textResult(stateToMarkdown(h.getState()))
    },
    {
        name: 'import_backup',
        description: 'Import a JSON backup produced by export_backup (or Backup → Download Backup File) into the app. Validates the format before loading; replaces current content.',
        inputSchema: {
            type: 'object',
            properties: { json: { type: 'string', description: 'Full backup JSON string' } },
            required: ['json']
        },
        run: ({ json }, h) => {
            let data;
            try {
                data = JSON.parse(json);
            } catch {
                return errorResult('The provided string is not valid JSON.');
            }
            if (!isValidBackup(data)) {
                return errorResult('Not a valid The GM\'s Codex backup: it needs a numeric "version" >= 3, a "campaigns" array and a "usage" object.');
            }
            h.loadState(data);
            return textResult({ ok: true, version: data.version, campaigns: data.campaigns.length });
        }
    },
    ...WRITE_TOOLS
];

/** Manifest emitted at build time as /webmcp-tools.json (single source of truth for the tools below). */
export const AGENT_TOOLS_MANIFEST = {
    name: "The GM's Codex",
    transport: 'webmcp',
    description: "Tools exposed by The GM's Codex in the browser via WebMCP (document.modelContext.registerTool). The app is a static site, so there is no server-side MCP endpoint: user data lives in localStorage and is read/written by these in-page tools.",
    tools: TOOLS.map(({ run, ...def }) => def)
};

/**
 * Register the tools above on the WebMCP API (document.modelContext in current
 * browsers, navigator.modelContext in earlier ones). Feature-detected: on
 * browsers without support this is a no-op. Returns an unregister function.
 */
export function registerAgentTools(handlers) {
    const api = typeof document !== 'undefined'
        ? (document.modelContext || (typeof navigator !== 'undefined' ? navigator.modelContext : null))
        : null;
    if (!api || typeof api.registerTool !== 'function') return () => {};
    const cleanups = [];
    for (const tool of TOOLS) {
        const { run, ...def } = tool;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const execute = async (args) => {
            try {
                return await run(args || {}, handlers);
            } catch (e) {
                return errorResult(e && e.message ? e.message : e);
            }
        };
        try {
            const handle = api.registerTool({ ...def, execute }, controller ? { signal: controller.signal } : undefined);
            cleanups.push(() => {
                try { if (controller) controller.abort(); } catch { /* noop */ }
                try { if (handle && typeof handle.unregister === 'function') handle.unregister(); } catch { /* noop */ }
                try { if (typeof api.unregisterTool === 'function') api.unregisterTool(def.name); } catch { /* noop */ }
            });
        } catch {
            try {
                const handle = api.registerTool({ ...def, execute });
                cleanups.push(() => {
                    try { if (handle && typeof handle.unregister === 'function') handle.unregister(); } catch { /* noop */ }
                    try { if (typeof api.unregisterTool === 'function') api.unregisterTool(def.name); } catch { /* noop */ }
                });
            } catch { /* WebMCP not usable in this browser */ }
        }
    }
    return () => { for (const cleanup of cleanups) cleanup(); };
}
