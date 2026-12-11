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

// İki sayfaya taşan uzun CV: sayfa geçişinde yazı ile resmin hizasını sınar.
const LONG_CV_TEXT = `Mehmet Can Yıldırım
mehmet.yildirim@example.com | +90 555 000 33 44 | linkedin.com/in/mehmet-yildirim-demo
Kıdemli iş analisti. ERP, raporlama ve süreç iyileştirme projelerinde sekiz yıllık deneyim.
Deneyim
Kıdemli İş Analisti | Örnek Lojistik A.Ş. | Ocak 2022 - Halen
- Satın alma, depo ve sevkiyat süreçleri için gereksinim toplama atölyeleri yönettim ve sonuçları dokümante ettim.
- SAP ve ERP entegrasyon projelerinde iş birimleri ile yazılım ekibi arasında köprü görevi üstlendim.
- SQL ve Power BI ile yönetim raporlarını yeniden tasarladım, aylık kapanış süresini kısalttım.
- BPMN ile otuzdan fazla süreci modelleyip iyileştirme önerilerini önceliklendirdim.
- Jira üzerinde backlog yönetimi yaptım, Scrum törenlerine ürün sahibi adına katıldım.
İş Analisti | Örnek Perakende A.Ş. | Mart 2019 - Aralık 2021
- Mağaza stok süreçleri için kullanıcı hikayeleri ve kabul kriterleri yazdım.
- Excel ve SQL ile haftalık satış analizleri hazırladım ve bölge müdürlerine sundum.
- Yeni ERP modülünün kullanıcı kabul testlerini planladım ve koordine ettim.
- Tedarikçi portalı projesinde gereksinim dokümanlarını hazırladım ve değişiklik taleplerini yönettim.
- Agile dönüşüm sürecinde ekiplere BPMN ve UML eğitimleri verdim.
Raporlama Uzmanı | Örnek Finans A.Ş. | Haziran 2017 - Şubat 2019
- Tableau ile risk ve tahsilat panoları hazırladım, günlük raporları otomatikleştirdim.
- SQL sorgularını iyileştirerek rapor üretim süresini düşürdüm.
- Python ve Pandas ile veri temizleme betikleri yazdım.
- İç denetim ekibine veri talepleri için destek verdim.
Stajyer | Örnek Danışmanlık | Temmuz 2016 - Eylül 2016
- Müşteri görüşmelerinde not tuttum ve süreç haritalarını çizdim.
- Excel ile maliyet analizi tablolarını güncelledim.
- Proje sunumlarının hazırlanmasına destek verdim.
Eğitim
Endüstri Mühendisliği Lisans | Sakarya Üniversitesi | 2012 - 2016
İşletme Yüksek Lisans | Marmara Üniversitesi | 2018 - 2020
Projeler
Depo Yerleşim Optimizasyonu
- Python ile sipariş verisini analiz edip raf yerleşimi için öneri modeli geliştirdim.
- Sonuçları Power BI panosu ile yönetime sundum.
Tedarikçi Performans Panosu
- SQL ve Tableau ile tedarikçi teslim performansını izleyen bir pano kurdum.
- Haftalık uyarı e-postalarını otomatikleştirdim.
Yetenekler
SQL, Python, Pandas, BPMN, UML, Jira, Scrum, Agile, Excel, Power BI, Tableau, SAP, ERP, İngilizce`;

const JOB = `İş Analisti (Yeni Mezun)
Aranan nitelikler:
- Gereksinim toplama ve dokümantasyon deneyimi
- SQL bilgisi
- BPMN ile süreç modelleme
- İyi derecede İngilizce
- Takım çalışmasına yatkınlık`;

// Yüklenecek CV: araç, kendi ürettiği PDF'lerdeki metni üst veriden okur (satır yapısı korunur).
function makeInputPdf(cvText = CV_TEXT, name = 'input-cv') {
  const doc = new jsPDF();
  doc.text('Ornek CV', 20, 20);
  doc.setProperties({ title: 'CV', creator: 'Resumatch AI', subject: encodeURIComponent(cvText) });
  const file = path.join(OUT, `${name}.pdf`);
  fs.writeFileSync(file, Buffer.from(doc.output('arraybuffer')));
  return file;
}

const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' });
const failures = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) failures.push(msg); };

// Sayfa resminde, PDF'teki her kelimenin kutusuna denk gelen yerde gerçekten yazı (koyu piksel) var mı?
// Resim ile metin katmanı kayarsa (ör. 2. sayfada) resimde kalan başlıkların kutuları boş kalır.
const DPI = 100;
function readPgm(file) {
  const buf = fs.readFileSync(file);
  let pos = 0;
  const tokens = [];
  while (tokens.length < 4) {
    while (/\s/.test(String.fromCharCode(buf[pos]))) pos++;
    if (buf[pos] === 0x23) { while (buf[pos] !== 0x0a) pos++; continue; }
    let t = '';
    while (!/\s/.test(String.fromCharCode(buf[pos]))) t += String.fromCharCode(buf[pos++]);
    tokens.push(t);
  }
  pos++;
  return { w: Number(tokens[1]), h: Number(tokens[2]), data: buf.subarray(pos) };
}

function pageCount(file) {
  return Number(/Pages:\s+(\d+)/.exec(run('pdfinfo', [file]))[1]);
}

function checkAlignment(file, label) {
  const pages = pageCount(file);
  const empty = [];
  let total = 0;
  for (let p = 1; p <= pages; p++) {
    const base = path.join(OUT, `${label}-hiza-${p}`);
    run('pdftoppm', ['-gray', '-r', String(DPI), '-f', String(p), '-l', String(p), '-singlefile', file, base]);
    const img = readPgm(`${base}.pgm`);
    const html = run('pdftotext', ['-bbox', '-f', String(p), '-l', String(p), file, '-']);
    const k = DPI / 72;
    for (const m of html.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)) {
      const text = m[5];
      if (text.replace(/[^\p{L}\p{N}]/gu, '').length < 2) continue;
      const [x0, y0, x1, y1] = [m[1], m[2], m[3], m[4]].map((v) => Number(v) * k);
      let dark = 0;
      let area = 0;
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(img.h, Math.ceil(y1)); y++) {
        for (let x = Math.max(0, Math.floor(x0)); x < Math.min(img.w, Math.ceil(x1)); x++) {
          area++;
          if (img.data[y * img.w + x] < 170) dark++;
        }
      }
      total++;
      if (!area || dark / area < 0.03) empty.push(`s${p}: ${text}`);
    }
  }
  check(empty.length === 0, `${label}: ${total} kelimenin hepsi sayfa resmindeki yerinde (${pages} sayfa)${empty.length ? `; boş kalanlar: ${empty.slice(0, 12).join(', ')}` : ''}`);
  return pages;
}

function printPages(file, label) {
  if (!process.env.E2E_PRINT_IMAGES) return;
  const pages = pageCount(file);
  for (let p = 1; p <= pages; p++) {
    const jpg = path.join(OUT, `${label}-s${p}`);
    run('pdftoppm', ['-jpeg', '-scale-to', '900', '-f', String(p), '-l', String(p), '-singlefile', file, jpg]);
    console.log(`IMG-BEGIN ${label}-s${p}\n${fs.readFileSync(`${jpg}.jpg`).toString('base64')}\nIMG-END ${label}-s${p}`);
  }
}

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
  checkAlignment(file, label);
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
  await page.getByText('PDF Yüklendi').waitFor({ timeout: 30_000 });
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

  // İki sayfalık CV: sayfa geçişinden sonra başlıklar, maddeler ve yazılar üst üste binmemeli.
  const longContext = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 1000 }, locale: 'tr-TR' });
  const longPage = await longContext.newPage();
  longPage.on('console', (m) => consoleLines.push(`[uzun ${m.type()}] ${m.text()}`));
  longPage.on('pageerror', (e) => consoleLines.push(`[uzun pageerror] ${e.message}`));
  await longPage.goto(`${BASE}/cv`, { waitUntil: 'networkidle' });
  await longPage.waitForFunction(() => Boolean(window.pdfjsLib), null, { timeout: 30_000 });
  await longPage.locator('input[type=file][accept=".pdf"]').setInputFiles(makeInputPdf(LONG_CV_TEXT, 'input-uzun-cv'));
  await longPage.getByText('PDF Yüklendi').waitFor({ timeout: 30_000 });
  await longPage.locator('textarea').first().fill(JOB);
  await longPage.locator('#terms').check();
  await longPage.getByRole('button', { name: /Türkçe CV Tasarla/ }).click();
  try {
    await longPage.getByRole('button', { name: /PDF İNDİR/ }).waitFor({ timeout: 90_000 });
  } catch (e) {
    await longPage.screenshot({ path: path.join(OUT, 'uzun-cv-hata.jpg'), type: 'jpeg', quality: 50 });
    console.log(`IMG-BEGIN uzun-cv-hata\n${fs.readFileSync(path.join(OUT, 'uzun-cv-hata.jpg')).toString('base64')}\nIMG-END uzun-cv-hata`);
    console.log(consoleLines.filter((l) => l.startsWith('[uzun')).join('\n'));
    throw e;
  }
  await longPage.waitForTimeout(1500);
  for (const tpl of ['Modern', 'Klasik']) {
    const btn = longPage.getByRole('button', { name: new RegExp(tpl) }).first();
    if (await btn.count()) { await btn.click(); await longPage.waitForTimeout(800); }
    const label = `cv-uzun-${tpl.toLowerCase()}`;
    const file = await downloadPdf(longPage, label);
    const plain = run('pdftotext', [file, '-']);
    fs.writeFileSync(path.join(OUT, `${label}.txt`), plain);
    const pages = checkAlignment(file, label);
    check(pages >= 2, `${label}: CV iki sayfaya taşıyor (${pages} sayfa)`);
    const p2 = run('pdftotext', ['-f', '2', '-l', String(pages), file, '-']);
    check(/Sakarya Üniversitesi|Tedarikçi Performans|Python/.test(plain) && p2.trim().length > 50, `${label}: 2. sayfada okunur metin var`);
    printPages(file, label);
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
