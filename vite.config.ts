import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type UserConfig} from 'vite';

// Öffentliche Adresse, nur für `npm run build:web`. Bei einem Umzug hier ändern.
const SITE_URL = 'https://xdragonclawx.github.io/PhiRaum/';

export default defineConfig(({mode}): UserConfig => {
  const web = mode === 'web';
  return {
    base: web ? new URL(SITE_URL).pathname : '/',
    plugins: [
      // Vorschaubilder in WhatsApp, Slack usw. brauchen eine absolute Adresse.
      {
        name: 'absolute-share-image',
        transformIndexHtml: {
          order: 'post',
          handler: (html: string) => web
            ? html.replace(/content="[^"]*\/og-image\.jpg"/g, `content="${SITE_URL}og-image.jpg"`)
            : html,
        },
      },
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Keep stable dependencies cacheable across changes to models and UI.
    // Three's renderer depends on core. Keep the two entry points separate.
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              { name: 'three-core', test: /[\\/]three[\\/]build[\\/]three\.core\.js$/ },
              { name: 'three-renderer', test: /[\\/]three[\\/]build[\\/]three\.module\.js$/ },
              {
                name: 'react-ui',
                tags: ['$initial'],
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler|lucide-react)[\\/]/,
              },
              // Only group the data used on startup. Keep lessons and hints on demand.
              {
                name: 'catalog',
                tags: ['$initial'],
                test: /[\\/]src[\\/](patterns[\\/]|utils[\\/]formulaParser\.ts$)/,
              },
            ],
          },
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
