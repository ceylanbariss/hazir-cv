// Uçtan uca PDF testi: /cv aracında CV üretir, PDF indirir ve PDF'teki metnin gerçek metin olduğunu doğrular.
// CI'da çalışır (bkz. .github/workflows/ci.yml, client-e2e). Gerekenler:
//   - API mock modda: cd server && LLM_PROVIDER=mock node index.js   (port 5000)
//   - İstemci: VITE_API_URL=http://localhost:5000 npm run build && npx vite preview --port 5173 --strictPort
//   - playwright-core ve sistemdeki Chrome (CHROME_PATH), poppler-utils (pdftotext, pdffonts, pdftoppm)
// Çıktılar e2e/output/ altına yazılır (ekran görüntüleri, PDF'ler, PDF sayfa resimleri).

import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsPDF } from 'jspdf';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'output');
const BASE = process.env.E2E_BASE_URL || 'http://localhost:5173';
fs.mkdirSync(OUT, { recursive: true });

const CV_TEXT = `Ayşe Çağlar Öztürk
ayse.ozturk@example.com | +90 555 000 11 22 | linkedin.com/in/ayse-ozturk-demo
İş analisti. Süreç iyileştirme ve ERP projelerinde gereksinim toplama deneyimim var.
Deneyim
İş Analisti Stajyeri | Örnek Yazılım A.Ş. | Haziran 2025 - Eylül 2025
- Üç müşteri ekibiyle görüşerek gereksinimleri dokümante ettim.
- Satın alma sürecinin akış şemalarını çıkardım ve iyileştirme önerileri sundum.
- SQL ile raporlama sorguları yazdım.
Eğitim
Bilişim Sistemleri Mühendisliği Lisans | Sakarya Üniversitesi | 2021 - 2025
Yetenekler
SQL, Python, BPMN, Jira, Excel, iletişim, takım çalışması`;

const JOB = `İş Analisti (Yeni Mezun)
Aranan nitelikler:
- Gereksinim toplama ve dokümantasyon deneyimi
- SQL bilgisi
- BPMN ile süreç modelleme
- İyi derecede İngilizce
- Takım çalışmasına yatkınlık`;

// Yüklenecek CV: araç, kendi ürettiği PDF'lerdeki metni üst veriden okur (satır yapısı korunur).
function makeInputPdf() {
  const doc = new jsPDF();
  doc.text('Ornek CV', 20, 20);
  doc.setProperties({ title: 'CV', creator: 'Resumatch AI', subject: encodeURIComponent(CV_TEXT) });
  const file = path.join(OUT, 'input-cv.pdf');
  fs.writeFileSync(file, Buffer.from(doc.output('arraybuffer')));
  return file;
}

const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' });
const failures = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) failures.push(msg); };

async function downloadPdf(page, label) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 60_000 }),
    page.getByRole('button', { name: /PDF İNDİR/ }).click(),
  ]);
  const file = path.join(OUT, `${label}.pdf`);
  await download.saveAs(file);
  return file;
}

function inspectPdf(file, label) {
  const text = run('pdftotext', ['-layout', file, '-']);
  fs.writeFileSync(path.join(OUT, `${label}.txt`), text);
  const fonts = run('pdffonts', [file]);
  console.log(`--- ${label}: pdffonts ---\n${fonts}`);
  console.log(`--- ${label}: pdftotext (ilk 40 satır) ---\n${text.split('\n').slice(0, 40).join('\n')}`);
  run('pdftoppm', ['-r', '70', '-png', '-f', '1', '-l', '1', file, path.join(OUT, `${label}-sayfa`)]);
  check(/HzCv(Sans|Serif)/.test(fonts), `${label}: CV yazı tipi PDF'e gömülü (gerçek metin yolu kullanıldı)`);
  check(/Ayşe Çağlar Öztürk/i.test(text) || /AYŞE ÇAĞLAR ÖZTÜRK/.test(text), `${label}: ad Türkçe karakterleriyle okunuyor`);
  check(/Sakarya Üniversitesi/i.test(text), `${label}: eğitim bilgisi okunuyor`);
  check(/gereksinim/i.test(text), `${label}: deneyim maddeleri okunuyor`);
  const plain = run('pdftotext', [file, '-']);
  check(/DENEYİM/.test(plain) && /EĞİTİM/.test(plain), `${label}: harf aralıklı başlıklar bitişik okunuyor (DENEYİM, EĞİTİM)`);
  if (process.env.E2E_PRINT_IMAGES) {
    // Görsel kontrol için sayfa 1'in küçük resmini günlüğe yaz (yalnızca hata ayıklarken açılır).
    const jpg = path.join(OUT, `${label}-kucuk`);
    run('pdftoppm', ['-jpeg', '-scale-to', '900', '-f', '1', '-l', '1', '-singlefile', file, jpg]);
    console.log(`IMG-BEGIN ${label}\n${fs.readFileSync(`${jpg}.jpg`).toString('base64')}\nIMG-END ${label}`);
  }
  check(fs.statSync(file).size < 3_000_000, `${label}: dosya boyutu makul (${Math.round(fs.statSync(file).size / 1024)} KB)`);
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 1000 }, locale: 'tr-TR' });
  const page = await context.newPage();
  const consoleLines = [];
  page.on('console', (m) => consoleLines.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => consoleLines.push(`[pageerror] ${e.message}`));

  await page.goto(`${BASE}/cv`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.pdfjsLib), null, { timeout: 30_000 });
  await page.locator('input[type=file][accept=".pdf"]').setInputFiles(makeInputPdf());
  await page.locator('textarea').first().fill(JOB);
  await page.locator('#terms').check();
  await page.getByRole('button', { name: /Türkçe CV Tasarla/ }).click();
  await page.getByRole('button', { name: /PDF İNDİR/ }).waitFor({ timeout: 90_000 });
  await page.waitForTimeout(1500);
  await page.locator('#resume-preview').screenshot({ path: path.join(OUT, 'onizleme-modern.png') });
  if (process.env.E2E_PRINT_IMAGES) {
    await page.locator('#resume-preview').screenshot({ path: path.join(OUT, 'onizleme-modern.jpg'), type: 'jpeg', quality: 60 });
    console.log(`IMG-BEGIN onizleme-modern\n${fs.readFileSync(path.join(OUT, 'onizleme-modern.jpg')).toString('base64')}\nIMG-END onizleme-modern`);
  }

  inspectPdf(await downloadPdf(page, 'cv-modern'), 'cv-modern');

  // Serif şablon (Klasik)
  const classic = page.getByRole('button', { name: /Klasik/ }).first();
  if (await classic.count()) {
    await classic.click();
    await page.waitForTimeout(800);
    await page.locator('#resume-preview').screenshot({ path: path.join(OUT, 'onizleme-klasik.png') });
    inspectPdf(await downloadPdf(page, 'cv-klasik'), 'cv-klasik');
  } else {
    console.log('Klasik şablon düğmesi bulunamadı, serif testi atlandı.');
  }

  const fallback = consoleLines.filter((l) => /resim \+ görünmez|Gerçek metinli PDF hazırlanamadı|PDF oluşturulurken/.test(l));
  check(fallback.length === 0, `yedek yönteme düşülmedi${fallback.length ? `: ${fallback.join(' | ')}` : ''}`);
  fs.writeFileSync(path.join(OUT, 'console.log'), consoleLines.join('\n'));
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(`\n${failures.length} kontrol başarısız.`);
  process.exit(1);
}
console.log('\nTüm kontroller geçti.');
