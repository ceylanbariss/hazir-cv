import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { PAGES, canonicalOf } from './src/seo/routes.js'

const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// Derlemeden sonra her sayfa için ayrı bir HTML üretir: doğru başlık, açıklama, standart adres,
// paylaşım etiketleri ve JavaScript çalışmadan da okunabilen kısa içerik. React yüklenince bu içerik
// sayfanın kendisiyle değiştirilir. Vercel önce bu dosyalara bakar, yoksa index.html'e düşer.
function staticPages() {
  let outDir = 'dist'
  return {
    name: 'hazircv-static-pages',
    apply: 'build',
    configResolved(cfg) { outDir = path.resolve(cfg.root, cfg.build.outDir) },
    closeBundle() {
      const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')
      for (const [route, page] of Object.entries(PAGES)) {
        const url = canonicalOf(route)
        const set = (html, re, value) => {
          if (!re.test(html)) throw new Error(`static-pages: ${re} bulunamadı`)
          return html.replace(re, (_, a, b) => `${a}${escAttr(value)}${b}`)
        }
        let html = template.replace(/<title>[^<]*<\/title>/, `<title>${escAttr(page.title)}</title>`)
        html = set(html, /(<meta name="description" content=")[^"]*(")/, page.description)
        html = set(html, /(<link rel="canonical" href=")[^"]*(")/, url)
        html = set(html, /(<meta property="og:url" content=")[^"]*(")/, url)
        html = set(html, /(<meta property="og:title" content=")[^"]*(")/, page.title)
        html = set(html, /(<meta property="og:description" content=")[^"]*(")/, page.description)
        html = set(html, /(<meta property="og:type" content=")[^"]*(")/, page.type || 'website')
        html = set(html, /(<meta name="twitter:title" content=")[^"]*(")/, page.title)
        html = set(html, /(<meta name="twitter:description" content=")[^"]*(")/, page.description)
        html = html.replace('<div id="root"></div>', `<div id="root"><div class="hz-static">\n${page.html}\n</div></div>`)
        const file = route === '/' ? path.join(outDir, 'index.html') : path.join(outDir, route.slice(1), 'index.html')
        fs.mkdirSync(path.dirname(file), { recursive: true })
        fs.writeFileSync(file, html)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), staticPages()],
})
