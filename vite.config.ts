import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, existsSync } from 'fs'
import path from 'path'
import { buildHomepageSnapshot, SNAPSHOT_MARKER } from './scripts/lib/homepage-snapshot.mjs'

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'))

// Serve static HTML pages from public/ before SPA fallback
function serveStaticPages() {
  return {
    name: 'serve-static-pages',
    configureServer(server: any) {
      server.middlewares.use((req: any, res: any, next: any) => {
        const url = req.url?.split('?')[0] || '';
        const filePath = path.join(__dirname, 'public', url, 'index.html');
        if (url !== '/' && existsSync(filePath)) {
          res.setHeader('Content-Type', 'text/html');
          res.end(readFileSync(filePath, 'utf-8'));
          return;
        }
        next();
      });
    },
  };
}

// Build only: write the current listings into index.html's #root fallback so the raw HTML shows real programs.
// Refreshes on every build/deploy, never on a schedule (Oscar, 2026-12-02). See scripts/lib/homepage-snapshot.mjs.
function homepageListingsSnapshot(env: Record<string, string>) {
  return {
    name: 'homepage-listings-snapshot',
    apply: 'build' as const,
    async transformIndexHtml(html: string) {
      if (!html.includes(SNAPSHOT_MARKER)) return html;
      const snap = await buildHomepageSnapshot({ url: env.VITE_SUPABASE_URL, key: env.VITE_SUPABASE_ANON_KEY });
      if (!snap) return html;
      const c = snap.counts;
      console.log(`[homepage-snapshot] ${c.withOpenings} with openings (${c.openNow} open now, ${c.older} older), ${c.soon} opening soon — as of ${c.date}`);
      return html.replace(SNAPSHOT_MARKER, snap.html);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [serveStaticPages(), homepageListingsSnapshot(loadEnv(mode, process.cwd(), 'VITE_')), react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
}))
