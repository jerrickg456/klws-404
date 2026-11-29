import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'node:path';

const root = import.meta.dirname;

// Inline the (small) stylesheet into every HTML page: no render-blocking
// request before a lost visitor sees the explanation and the way home.
const inlineCss = () => ({
  name: 'klws-inline-css',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    for (const html of Object.values(bundle)) {
      if (html.type !== 'asset' || !html.fileName.endsWith('.html')) continue;
      html.source = String(html.source).replace(/<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/g, (tag, file) => {
        const css = bundle[file];
        return css ? `<style>${String(css.source)}</style>` : tag;
      });
    }
  }
});

// Multi-page static build. 404.html is what every host (Vercel, Netlify,
// GitHub Pages, Cloudflare Pages, and server.js here) serves with a real
// HTTP 404 status for any address that does not exist.
export default defineConfig({
  // Preact (via its official preset, which aliases react → preact/compat)
  // runs the same React code at a fraction of the size — it matters for a
  // page people land on unexpectedly, often on a slow connection.
  plugins: [preact(), inlineCss()],
  base: '/',
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        home: resolve(root, 'index.html'),
        moon: resolve(root, 'weather/moon/index.html'),
        about: resolve(root, 'about/index.html'),
        notFound: resolve(root, '404.html')
      }
    }
  }
});
