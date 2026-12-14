# The GM's Codex

AI assistant for tabletop RPG game masters — Fabula Ultima, D&D 5e and generic fantasy settings.

> Markdown version of the home page (`/`). The HTML page advertises this file with
> `<link rel="alternate" type="text/markdown" href="/index.md">`; site-level agent
> info lives in [llms.txt](/llms.txt) and [llms-full.txt](/llms-full.txt).

## What it does

- Turn a short idea into a ready-to-run scene: GM read-aloud, NPCs, lore/background hooks.
- Continue the story from what the players did last session.
- Generate combat hooks with difficulty hints, monsters, character backgrounds.
- One-shot adventures (with premade templates and NPC chat), sequels, player-mode games.
- Random battle maps (classic dungeon, caverns, ruins) with connected multi-floor layouts.
- Fabula Ultima character sheets with PDF preview/download.
- Campaign notes, useful links, dice roller — all saved locally.

## Modes and views

- **GM mode**: `campaigns` list and `one-shots` list (single-page app, in-app navigation).
- **Player mode**: player games with NPC chat and notes.

## Data and privacy

- Everything is stored in the browser `localStorage` (`gmsCodexState_anonymous` or
  `gmsCodexState_<google-sub>`; theme in `gmsCodexTheme`). No server database.
- The only network calls are AI prompts to the configured OpenAI-compatible gateway
  (`VITE_AI_BASE_URL` at build time).
- **Backup / import-export**: Backup modal → copy, download `.json`, or restore from
  file/paste. Agents use the `export_backup` / `import_backup` / `export_markdown`
  WebMCP tools (see [webmcp-tools.json](/webmcp-tools.json)).

## For agents

- Site index for LLMs: [llms.txt](/llms.txt) · full guide: [llms-full.txt](/llms-full.txt)
- WebMCP tool manifest: [webmcp-tools.json](/webmcp-tools.json) · MCP server card: [.well-known/mcp/server-card.json](/.well-known/mcp/server-card.json)
- Crawl policy: [robots.txt](/robots.txt) (staging is noindex) · [sitemap.xml](/sitemap.xml)
- Source: https://github.com/drakonkat/FabulaUltimaWeaver
