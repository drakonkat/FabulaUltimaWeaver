# Agent Experience (AX) — what was implemented and why

Report for the "make the site agent-usable (MCP-compliant) + agent SEO" change (v1.7.0, branch `dev` → staging, then `main` → production).

Standards referenced: llms.txt v2.1 (llmstxt.org), Markdown-for-Agents conventions (keep.md checker: `Accept: text/markdown`, `.md` variant, `<link rel="alternate">`, `Link:` header, `Vary: Accept`), W3C WebMCP (`document.modelContext.registerTool`, webmcp.org), MCP discovery card `/.well-known/mcp/server-card.json`.

## What changed

| File | Change |
| --- | --- |
| `public/llms.txt` | llms.txt v2.1 index (H1 + blockquote summary + links) |
| `public/llms-full.txt` | Full agent guide: architecture, state model, backup format, WebMCP tools, endpoints, indexing policy |
| `public/index.md` | Markdown version of `/` (llms.txt `.md` convention) |
| `vite.config.js` | `agent-site` plugin: emits `robots.txt`, `sitemap.xml`, `.md`, `webmcp-tools.json`, `.well-known/mcp/server-card.json`; injects canonical + `og:url` (+ `meta robots noindex` when staging); `Accept: text/markdown` negotiation in dev/preview |
| `index.html` | meta description, OG/Twitter, JSON-LD `SoftwareApplication`, `<link rel="alternate" type="text/markdown">`, `<link rel="describedby" href="/llms.txt">`, WebMCP polyfill script |
| `services/agentTools.js` | WebMCP tool registrations (read + full CRUD write tools, incl. `merge_one_shots_into_campaign`) + manifest + `isValidBackup` + `stateToMarkdown` (dependency-free; also imported by `vite.config.js`) |
| `App.js` | Registers the WebMCP tools in `AppContent` (state read live from localStorage; load via existing `handleLoadAppState`) |
| `components/BackupManager.js` + `i18n/locales.js` | New "Download Markdown" backup button (en/it) |
| `services/agentTools.test.js` | Tests: manifest shape, backup validation, markdown export, no-op registration outside browsers (added to `npm test`) |
| `package.json`, `data/changelog.js`, `CHANGELOG.md` | v1.7.0 + changelog entries |

## Indexing policy (staging vs production)

Build-time decision in `vite.config.js`: `NOINDEX=true` (set on the staging Coolify app) or a non-`main` `COOLIFY_BRANCH` → `robots.txt` `Disallow: /` + `<meta name="robots" content="noindex, nofollow">`. Production (`main`) → `Allow: /` + `Sitemap:`, canonical from `SITE_URL`/`COOLIFY_FQDN`/`COOLIFY_URL` (fallback `https://gmcodex.tnl.one`). Local builds default to indexable.

## MCP note

The production deploy is a **static site**, so a server-side MCP (Streamable HTTP) endpoint is impossible there. The standard way to make a web page MCP-compliant is **WebMCP**: the page registers tools on `document.modelContext`, executed in the page context with access to localStorage — exactly what the app's import/export needs. Discovery files: `/webmcp-tools.json` + `/.well-known/mcp/server-card.json` (`transport: "webmcp"`). If a server-side MCP endpoint is ever wanted, it belongs on the AI gateway worker (`*.workers.dev`), not on this static app.

## Verify on staging (after push to `dev`)

```bash
curl -s https://staging.gmcodex.tnl.one/llms.txt | head
curl -s https://staging.gmcodex.tnl.one/robots.txt                 # Disallow: /
curl -s https://staging.gmcodex.tnl.one/index.md | head
curl -s https://staging.gmcodex.tnl.one/webmcp-tools.json | head -c 300
curl -s https://staging.gmcodex.tnl.one/.well-known/mcp/server-card.json
curl -s https://staging.gmcodex.tnl.one/ | grep -oE 'rel="(alternate|describedby)"[^>]*|name="robots"[^>]*|rel="canonical"[^>]*'
# production after merge to main: same but robots.txt allows + sitemap present, no noindex meta
```
