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
                description: 'AI assistant for tabletop RPG game masters (Fabula Ultima, D&D 5e, generic fantasy): scenes, NPCs, monsters, one-shots, battle maps, campaign notes.',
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
    }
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
