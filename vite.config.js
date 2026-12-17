import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'

/** Writes dist/sw.js with the list of built files to save for offline use */
function serviceWorker() {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const source = readFileSync('src/sw.js', 'utf8')
        const contents = new Map()
        for (const [name, file] of Object.entries(bundle)) {
          // Cloudflare redirects /index.html to /, and browsers reject a
          // redirected response for a page load, so save it as /
          const url = name === 'index.html' ? '/' : `/${name}`
          contents.set(url, file.type === 'chunk' ? file.code : file.source)
        }
        for (const name of readdirSync('public')) {
          // Files starting with _ (like _headers) are Cloudflare config
          if (!name.startsWith('_')) {
            contents.set(`/${name}`, readFileSync(`public/${name}`))
          }
        }
        if (!contents.has('/')) this.error('index.html is missing from build')

        // Any change to the app or to sw.js itself gives a new version
        const files = [...contents.keys()].sort()
        const hash = createHash('sha256').update(source)
        for (const url of files) hash.update(url).update(contents.get(url))

        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: source
            .replace('__SW_VERSION__', JSON.stringify(hash.digest('hex').slice(0, 12)))
            .replace('__SW_FILES__', JSON.stringify(files)),
        })
      },
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: true,
  },
  plugins: [preact(), serviceWorker()],
})
