import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { configDefaults } from 'vitest/config'

// The backend runs on port 8080 during development. Proxying keeps the browser
// on a single origin, exactly as in production, where the frontend container
// forwards the same paths to the server (see nginx/default.conf.template).
const backend = 'http://localhost:8080'

// Which build this is. Release images pass the same values as the server image
// (APP_VERSION and GIT_COMMIT, see Dockerfile); without them the build is a
// development build, as on the server.
const build = {
  version: process.env.BOARDCRAFT_VERSION || '0.0.0-dev',
  commit: process.env.BOARDCRAFT_COMMIT || 'unknown',
}

/**
 * Writes the build into /version.json, so that a running web app can ask which
 * build is deployed now. The dev server answers the same path.
 */
function versionFile(): Plugin {
  const source = `${JSON.stringify(build)}\n`
  return {
    name: 'boardcraft-version-file',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source })
    },
    configureServer(server) {
      server.middlewares.use('/version.json', (_request, response) => {
        response.setHeader('Content-Type', 'application/json')
        response.setHeader('Cache-Control', 'no-cache')
        response.end(source)
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), versionFile()],
  define: {
    __APP_VERSION__: JSON.stringify(build.version),
    __APP_COMMIT__: JSON.stringify(build.commit),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': backend,
      '/ws': { target: backend, ws: true },
      '/mcp': backend,
      '/oauth': backend,
      '/.well-known/oauth-protected-resource': backend,
      '/.well-known/oauth-authorization-server': backend,
    },
  },
  test: {
    environment: 'jsdom',
    // The end-to-end tests in e2e/ belong to Playwright, not to Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**', 'e2e-real/**'],
    setupFiles: './src/test/setup.ts',
    restoreMocks: true,
    unstubGlobals: true,
  },
})
