# Changelog

## v1.11.0 (2026-12-14)
- Dice roller: real 3D polyhedral dice with physics (@3d-dice/dice-box, MIT — BabylonJS), lazy-loaded on first roll so the app stays fast; supports d4–d20 and d100.
- Lancio dei dadi: veri dadi poliedrici 3D con fisica (@3d-dice/dice-box, MIT — BabylonJS), caricati solo al primo tiro così l'app resta veloce; supporta d4–d20 e d100.

## v1.10.0 (2026-12-14)
- Dice roller: rolling a die now plays a 3D tumbling dice animation (pure CSS 3D cube, no extra libraries) that lands on the rolled face; d6 shows real pips.
- Removed the GitHub Pages workflow: deployments happen only via Coolify (staging on dev, production on main).
- Lancio dei dadi: tirare un dado ora mostra un'animazione 3D di un dado che rotola (cubo 3D in puro CSS, senza librerie extra) e si ferma sulla faccia tirata; il d6 mostra i puntini reali.
- Rimossa la GitHub Action per GitHub Pages: i deploy avvengono solo via Coolify (staging su dev, produzione su main).

## v1.9.0 (2026-12-14)
- Fabula Ultima only: the game-system picker (D&D) and the 'generic' hero/monster types are removed — every campaign, hero and monster now uses Fabula Ultima (classes, DEX/INS/MIG/WLP, HP/MP/Fabula Points, monster level/rank/species/affinities).
- AI generation prompts are now Fabula Ultima-specific, including one-shot adventures.
- WebMCP tools: create_campaign/update_campaign no longer take a system parameter (always Fabula Ultima).
- Solo Fabula Ultima: rimossi il selettore di sistema (D&D) e i tipi 'generici' di eroi/mostri — ogni campagna, eroe e mostro usa ora Fabula Ultima (classi, DES/INS/MIG/VOL, PF/PM/Punti Fabula, livello/rango/specie/affinità dei mostri).
- I prompt di generazione AI sono ora specifici di Fabula Ultima, incluse le one-shot.
- Tool WebMCP: create_campaign/update_campaign non accettano più un parametro system (sempre Fabula Ultima).

## v1.8.0 (2026-12-14)
- WebMCP write tools — full CRUD for agents: create/update/delete campaigns, add/update/remove heroes (PCs), monsters, NPCs and chapters, useful links, one-shots, player games and battle maps.
- New merge_one_shots_into_campaign tool: folds one-shots into a single campaign, kept verbatim as chapters with NPCs/monsters/heroes/links merged and deduped.
- /webmcp-tools.json and /llms-full.txt now document the complete tool set.
- Tool WebMCP di scrittura — CRUD completo per gli agenti: crea/aggiorna/elimina campagne, aggiungi/aggiorna/rimuovi eroi (PG), mostri, PNG e capitoli, link utili, one-shot, partite giocatore e mappe da battaglia.
- Nuovo tool merge_one_shots_into_campaign: piega le one-shot in un'unica campagna, conservate verbatim come capitoli con PNG/mostri/eroi/link uniti e deduplicati.
- /webmcp-tools.json e /llms-full.txt documentano ora l'intero set di tool.

## v1.7.0 (2026-12-14)
- Agent-ready site: /llms.txt, /llms-full.txt and a Markdown version of the home page (/index.md, link rel=alternate), SEO meta + JSON-LD, generated sitemap and environment-aware robots.txt (staging stays noindex).
- WebMCP: the app registers agent tools in the browser (get_app_info, list/get campaigns and one-shots, export_backup, export_markdown, import_backup), with manifest at /webmcp-tools.json and MCP server card at /.well-known/mcp/server-card.json.
- Backup: new Download Markdown button exports a readable .md summary of your content.
- Sito pronto per gli agenti: /llms.txt, /llms-full.txt e versione Markdown della home (/index.md, link rel=alternate), meta SEO + JSON-LD, sitemap generata e robots.txt in base all'ambiente (lo staging resta noindex).
- WebMCP: l'app registra tool per agenti nel browser (get_app_info, elenco/dettaglio di campagne e one-shot, export_backup, export_markdown, import_backup), con manifest su /webmcp-tools.json e server card MCP su /.well-known/mcp/server-card.json.
- Backup: nuovo pulsante Scarica Markdown esporta un riepilogo .md leggibile dei tuoi contenuti.

## v1.6.0 (2026-10-26)
- Resize one-shot text boxes vertically to read and edit longer content.
- Add named, clickable useful links at the top of campaigns and one-shots; links are saved with the adventure and included in backups.
- Ridimensiona verticalmente i box di testo delle one-shot per leggere e modificare i contenuti più lunghi.
- Aggiungi link utili con nome e indirizzo in cima a campagne e one-shot: i link sono salvati con l’avventura e inclusi nei backup.

## v1.5.0 (2026-10-26)
- Continue any one-shot as a sequel: heroes, monsters, locations, events, NPCs and items are cloned into a new adventure.
- The footer version button opens What is new with the changelog for each version.
- Continua una one-shot come seguito: eroi, mostri, luoghi, eventi, PNG e oggetti vengono clonati in una nuova avventura.
- Il pulsante della versione nel footer apre Novita con il registro delle modifiche per versione.

## v1.4.0 (2026-10-05)
- Bulk AI refinement for entire one-shot adventures.
- Read-only Ask buttons on one-shot sections.
- AI monster creation and guided content refinement.
- AI proxy with mobile usability improvements.

## v1.2.0 (2025-09-20)
- Fabula Ultima character sheets with PDF preview and download.
- Improved text wrapping in PDF generation.

## v1.1.0 (2025-09-09)
- One-shot adventure generation with NPC chat and premade templates.
- Battle maps with layers and dungeon types.
- Onboarding tutorial with GM and player modes.
- Fabula Ultima heroes with classes and multi-class support.

## v1.0.0 (2025-08-20)
- Campaigns with AI story continuation.
- Player mode with dice roller and NPC management.
- Hero and monster managers with backup and restore.
