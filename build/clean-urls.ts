// Clean URLs - Serves public/about.html at /about on the dev server, as Cloudflare does.
//
//   /about        → /about.html
//   /about?ref=x  → /about.html?ref=x
//   /missing      → /missing, as there's no public/missing.html
//
// Without it, the dev server answers /about with index.html. Builds don't need this:
// Cloudflare and vp preview both find about.html in dist/.
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite-plus';

export const cleanUrls = (): Plugin => ({
  name: 'clean-urls',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((request, _, next) => {
      if (request.url) request.url = toHtmlUrl(request.url, server.config.publicDir);
      next();
    });
  },
});

function toHtmlUrl(url: string, publicDir: string): string {
  const [pathname, query = ''] = url.split('?');
  if (!/^\/[\w-]+$/.test(pathname) || !existsSync(path.join(publicDir, `${pathname}.html`))) return url;
  return `${pathname}.html${query && '?' + query}`;
}
