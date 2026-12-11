// Telefon boyutlarında açılış sayfasının ilk ekranında ana düğmelerin görünür olduğunu ve
// /cv sayfasından ana sayfaya dönülebildiğini denetler. Gerçek tarayıcıyla çalışır.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('e2e/output');
const BASE = process.env.E2E_BASE_URL || 'http://localhost:5173';
fs.mkdirSync(OUT, { recursive: true });

let failed = false;
const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'HATA'} ${msg}`); if (!ok) failed = true; };
const shot = async (page, label, opts = {}) => {
  const file = path.join(OUT, `${label}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 70, ...opts });
  if (process.env.E2E_PRINT_IMAGES) console.log(`IMG-BEGIN ${label}\n${fs.readFileSync(file).toString('base64')}\nIMG-END ${label}`);
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  for (const [w, h] of [[390, 844], [360, 640]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'tr-TR' });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    await shot(page, `acilis-${w}x${h}`);
    const buttons = page.locator('.px-hero a:visible, .px-hero button:visible');
    const n = await buttons.count();
    check(n > 0, `${w}x${h}: açılışta ${n} düğme var`);
    for (let i = 0; i < n; i++) {
      const box = await buttons.nth(i).boundingBox();
      check(box && box.y >= 0 && box.y + box.height <= h, `${w}x${h}: "${(await buttons.nth(i).innerText()).trim()}" ilk ekranda görünüyor (alt kenar ${box ? Math.round(box.y + box.height) : '-'} / ${h})`);
    }
    await page.goto(`${BASE}/cv`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await shot(page, `cv-${w}x${h}`);
    const home = page.getByRole('link', { name: 'Ana sayfa' }).first();
    check(await home.isVisible(), `${w}x${h}: /cv sayfasında ana sayfa bağlantısı görünüyor`);
    await home.click();
    await page.waitForURL(`${BASE}/`);
    check(true, `${w}x${h}: bağlantı ana sayfaya götürüyor`);
    await ctx.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'tr-TR' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/cv`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await shot(page, 'cv-masaustu');
  await page.goto(`${BASE}/rehber/ats-uyumlu-cv`, { waitUntil: 'networkidle' });
  check(await page.getByRole('heading', { name: 'ATS uyumlu CV nasıl hazırlanır?' }).isVisible(), 'rehber sayfası açılıyor');
  check((await page.title()).includes('ATS Uyumlu CV'), `rehber sayfasının başlığı doğru (${await page.title()})`);
  await ctx.close();
} finally {
  await browser.close();
}
if (failed) { console.log('Bazı denetimler başarısız.'); process.exit(1); }
