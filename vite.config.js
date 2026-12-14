import path from 'path';

import { defineConfig } from 'vite';
import { existsSync, readFileSync } from 'node:fs';

import { AGENT_TOOLS_MANIFEST } from './services/agentTools.js';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Environment-aware site metadata (agent/SEO layer):
// - staging (Coolify app with NOINDEX=true, or a non-main COOLIFY_BRANCH) is noindex;
// - production (branch main) is indexable and gets a sitemap.
const noindex = process.env.NOINDEX === 'true'
    || (!!process.env.COOLIFY_BRANCH && process.env.COOLIFY_BRANCH !== 'main');
const rawSiteUrl = process.env.SITE_URL
    || process.env.COOLIFY_URL
    || (process.env.COOLIFY_FQDN && `https://${process.env.COOLIFY_FQDN}`)
    || 'https://gmcodex.tnl.one';
const siteUrl = (rawSiteUrl.startsWith('http') ? rawSiteUrl : `https://${rawSiteUrl}`).replace(/\/+$/, '');
const buildDate = new Date().toISOString().slice(0, 10);

const robotsTxt = noindex
    ? `# Staging environment of The GM's Codex: do not index.\nUser-agent: *\nDisallow: /\n`
    : `# The GM's Codex\nUser-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`;

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}/</loc><lastmod>${buildDate}</lastmod><changefreq>weekly</changefreq></url>\n</urlset>\n`;

const serverCard = {
    name: "The GM's Codex",
    description: "AI assistant for tabletop RPG game masters. Static site; tools run in the browser via WebMCP (no server-side MCP endpoint). Docs: /llms.txt",
    version,
    url: `${siteUrl}/`,
    transport: 'webmcp',
    capabilities: ['tools'],
    toolsManifest: `${siteUrl}/webmcp-tools.json`,
    docs: [`${siteUrl}/llms.txt`, `${siteUrl}/llms-full.txt`, `${siteUrl}/index.md`]
};

// Serves the Markdown variant of a page when the client asks for text/markdown
// (Markdown-for-Agents content negotiation). Used by the dev and preview servers;
// on the production static host agents fetch the emitted .md files directly.
function addMarkdownNegotiation(middlewares) {
    middlewares.use((req, res, next) => {
        const accept = String(req.headers.accept || '');
        const urlPath = String(req.url || '/').split('?')[0];
        if (!accept.includes('text/markdown')) return next();
        let mdPath = null;
        if (urlPath === '/' || urlPath === '/index.html') mdPath = '/index.md';
        else if (urlPath.endsWith('.html')) mdPath = `${urlPath.slice(0, -5)}.md`;
        else if (urlPath.endsWith('.md')) mdPath = urlPath;
        if (!mdPath) return next();
        const file = path.join(__dirname, 'public', mdPath);
        if (!existsSync(file)) return next();
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        res.setHeader('Vary', 'Accept');
        res.end(readFileSync(file, 'utf8'));
    });
}

function agentSitePlugin() {
    return {
        name: 'agent-site',
        transformIndexHtml(html) {
            const tags = [
                `<link rel="canonical" href="${siteUrl}/" />`,
                `<meta property="og:url" content="${siteUrl}/" />`
            ];
            if (noindex) tags.push('<meta name="robots" content="noindex, nofollow" />');
            return html.replace('</head>', `${tags.join('\n    ')}\n  </head>`);
        },
        generateBundle() {
            const indexMd = readFileSync(path.resolve(__dirname, 'public/index.md'), 'utf8');
            this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt });
            this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml });
            this.emitFile({ type: 'asset', fileName: '.md', source: indexMd });
            this.emitFile({ type: 'asset', fileName: 'webmcp-tools.json', source: `${JSON.stringify({ ...AGENT_TOOLS_MANIFEST, version }, null, 2)}\n` });
            this.emitFile({ type: 'asset', fileName: '.well-known/mcp/server-card.json', source: `${JSON.stringify(serverCard, null, 2)}\n` });
        },
        configureServer(server) {
            addMarkdownNegotiation(server.middlewares);
        },
        configurePreviewServer(server) {
            addMarkdownNegotiation(server.middlewares);
        }
    };
}

export default defineConfig(() => {
    return {
      base: '/',
      define: {
        __APP_VERSION__: JSON.stringify(version)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.')
        }
      },
      plugins: [agentSitePlugin()]
    };
});
