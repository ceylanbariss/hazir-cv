// CV'yi PDF'e gerçek metin olarak yazar.
//
// Eski yöntemde CV'nin tamamı resim olarak basılıyor, üstüne görünmez bir metin katmanı ekleniyordu.
// Bazı ATS'ler bu tür "resim + gizli metin" PDF'leri yanlış okuyabiliyor ya da gizli metni şüpheli
// sayabiliyor. Bu modülle:
//   1) CV'deki yazılar ölçülür (kelime kelime: yer, yazı tipi, boyut, renk),
//   2) resim yalnızca çizgiler, renkli alanlar ve fotoğraf için alınır (yazılar resimde saydam),
//   3) yazılar PDF'e aynı yazı tipiyle (HzCv Sans/Serif, PDF'e gömülü) görünür metin olarak yazılır.
// Böylece PDF'teki metin seçilebilir, aranabilir ve ATS'ler doğrudan okuyabilir.
// Desteklenmeyen bir karakter (ör. emoji) içeren yazılar resimde kalır ve görünmez metin olarak eklenir.

import { isCovered } from './cvFontCoverage.js';

// Öğe kendi belgesinin (ör. PDF için açılan iframe) penceresiyle ölçülür.
const styleOf = (el) => (el.ownerDocument?.defaultView || window).getComputedStyle(el);

const FONT_DIR = '/fonts/cv/';
const PDF_FAMILY = { sans: 'HzCvSans', serif: 'HzCvSerif' };
const fontCache = new Map(); // dosya adı -> base64

const styleKeyOf = (bold, italic) => (bold && italic ? 'bolditalic' : bold ? 'bold' : italic ? 'italic' : 'regular');
const pdfStyleOf = (bold, italic) => (bold && italic ? 'bolditalic' : bold ? 'bold' : italic ? 'italic' : 'normal');

/** Hesaplanmış stilden CV yazı tipini bulur. CV yazı tipi değilse null döner. */
export function faceOf(style) {
  const first = (style.fontFamily || '').split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();
  let family = null;
  if (first === 'hzcv sans') family = 'sans';
  else if (first === 'hzcv serif') family = 'serif';
  if (!family) return null;
  const weight = parseInt(style.fontWeight, 10) || 400;
  const italic = style.fontStyle === 'italic' || style.fontStyle.startsWith?.('oblique');
  // Yazı tipinde yalnızca 400 ve 700 var: tarayıcı 600 ve üstünü kalın, altını normal çizer.
  return { family, bold: weight >= 600, italic: Boolean(italic) };
}

/** "rgb(1, 2, 3)" / "rgba(1, 2, 3, 0.5)" -> [r, g, b, a] */
export function parseColor(value) {
  const m = /rgba?\(([^)]+)\)/.exec(value || '');
  if (!m) return [0, 0, 0, 1];
  const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0, parts.length > 3 ? parts[3] : 1];
}

const isHidden = (el) => {
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    const s = styleOf(e);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return true;
  }
  return false;
};

const opacityOf = (el, root) => {
  let o = 1;
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    o *= Number(styleOf(e).opacity);
    if (e === root) break;
  }
  return o;
};

/**
 * Kök öğedeki tüm yazıları kelime kelime ölçer.
 * Döner: { words: [...], vectorElements: Set<Element> }
 * vectorElements: yazısının tamamı PDF'e gerçek metin olarak yazılacak öğeler (resimde saydam yapılır).
 */
export function collectWords(root) {
  const rootRect = root.getBoundingClientRect();
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const words = [];
  const vectorElements = new Set();
  const rasterElements = new Set();
  const range = root.ownerDocument.createRange();

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const raw = node.nodeValue;
    const el = node.parentElement;
    if (!raw || !raw.trim() || !el || isHidden(el)) continue;
    const style = styleOf(el);
    const face = faceOf(style);
    const fontPx = parseFloat(style.fontSize) || 12;
    const upper = style.textTransform === 'uppercase';
    const lang = (el.closest('[lang]')?.getAttribute('lang') || 'tr').slice(0, 2);
    const letterSpacing = style.letterSpacing === 'normal' ? 0 : parseFloat(style.letterSpacing) || 0;
    const [r, g, b, a] = parseColor(style.color);
    const alpha = a * opacityOf(el, root);

    const nodeWords = [];
    let allVector = Boolean(face);
    for (const m of raw.matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const rects = range.getClientRects();
      if (!rects.length) continue;
      const rect = range.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const text = upper ? m[0].toLocaleUpperCase(lang === 'en' ? 'en-US' : 'tr-TR') : m[0];
      // Bir kelime satır sonunda bölünmüşse (tek kelimede birden çok kutu) güvenli tarafta kal: resimde bırak.
      // Harf aralığı açılmış yazılar (ör. bölüm başlıkları) gerçek metin olarak yazılırsa bazı okuyucular
      // harflerin arasına boşluk koyuyor ("D E N E Y İ M"). Bunlar resimde kalır, üstlerine harfleri bitişik
      // görünmez metin yazılır; böylece ATS başlığı doğru okur.
      const vector = Boolean(face) && rects.length === 1 && letterSpacing <= 0.5 && isCovered(text);
      if (!vector) allVector = false;
      nodeWords.push({
        text,
        x: rect.left - rootRect.left,
        top: rect.top - rootRect.top,
        w: rect.width,
        h: rect.height,
        fontPx,
        letterSpacing,
        color: [r, g, b],
        alpha,
        face,
        vector,
        el,
      });
    }
    if (!nodeWords.length) continue;

    // Taban çizgisini ölç: metnin önüne sıfır boyutlu bir işaret koyup alt kenarına bakılır.
    const first = nodeWords[0];
    let offset = first.h * 0.8;
    try {
      const probe = node.ownerDocument.createElement('span');
      probe.style.cssText = 'display:inline-block;width:0;height:0;padding:0;margin:0;border:0;vertical-align:baseline;';
      node.parentNode.insertBefore(probe, node);
      const base = probe.getBoundingClientRect().bottom - rootRect.top;
      probe.remove();
      if (base > first.top && base <= first.top + first.h + 1) offset = base - first.top;
    } catch { /* tahmini değer kalır */ }

    for (let i = 0; i < nodeWords.length; i++) {
      const w = nodeWords[i];
      const next = nodeWords[i + 1];
      // Aynı satırda bir sonraki kelime varsa metne boşluk ekle (ATS kelimeleri ayırabilsin).
      w.trailingSpace = Boolean(next && Math.abs(next.top - w.top) < w.h * 0.5);
      w.base = w.top + offset;
      words.push(w);
    }
    if (allVector) vectorElements.add(el);
    else rasterElements.add(el);
  }
  range.detach?.();
  // Aynı öğede hem resimde kalacak hem gerçek metin olacak yazı varsa öğenin tamamı resimde kalır.
  for (const el of rasterElements) vectorElements.delete(el);
  // Öğesi resimde kalan kelime görünür çizilmesin (çift yazı olur): görünmez metin olarak eklenir.
  for (const w of words) {
    if (w.vector && !vectorElements.has(w.el)) w.vector = false;
    delete w.el;
  }
  return { words, vectorElements };
}

/**
 * Resim alınmadan önce, gerçek metin olarak yazılacak yazıları saydam yapar.
 * Kenarlık, ikon ve liste işareti renkleri yerinde kalsın diye önce sabitlenir.
 */
export function hideVectorText(root, vectorElements) {
  const all = [root, ...root.querySelectorAll('*')];
  const pinned = all.map((el) => {
    const s = styleOf(el);
    return [el, {
      color: s.color,
      borderTopColor: s.borderTopColor,
      borderRightColor: s.borderRightColor,
      borderBottomColor: s.borderBottomColor,
      borderLeftColor: s.borderLeftColor,
      outlineColor: s.outlineColor,
      textDecorationColor: s.textDecorationColor,
      boxShadow: s.boxShadow,
    }];
  });
  for (const [el, s] of pinned) {
    el.style.borderTopColor = s.borderTopColor;
    el.style.borderRightColor = s.borderRightColor;
    el.style.borderBottomColor = s.borderBottomColor;
    el.style.borderLeftColor = s.borderLeftColor;
    el.style.outlineColor = s.outlineColor;
    el.style.textDecorationColor = s.textDecorationColor;
    if (s.boxShadow && s.boxShadow !== 'none') el.style.boxShadow = s.boxShadow;
    // Saydam yapılmayan her öğe kendi rengini açıkça taşısın (ikonlar, liste işaretleri, resimde kalan yazı).
    el.style.setProperty('color', vectorElements.has(el) ? 'transparent' : s.color, 'important');
  }
}

async function fetchFontB64(file) {
  if (fontCache.has(file)) return fontCache.get(file);
  const res = await fetch(FONT_DIR + file);
  if (!res.ok) throw new Error(`font ${file}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const b64 = btoa(bin);
  fontCache.set(file, b64);
  return b64;
}

/** Kelimelerde kullanılan CV yazı tiplerini PDF'e ekler. Biri yüklenemezse false döner. */
export async function registerFonts(pdf, words) {
  const needed = new Map();
  for (const w of words) {
    if (!w.face) continue;
    const key = `${w.face.family}-${styleKeyOf(w.face.bold, w.face.italic)}`;
    needed.set(key, w.face);
  }
  // Görünmez metin için her zaman normal sans gerekebilir.
  needed.set('sans-regular', { family: 'sans', bold: false, italic: false });
  try {
    for (const [key, face] of needed) {
      const file = `hzcv-${key}.ttf`;
      const b64 = await fetchFontB64(file);
      pdf.addFileToVFS(file, b64);
      pdf.addFont(file, PDF_FAMILY[face.family], pdfStyleOf(face.bold, face.italic));
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Ölçülen genişlik ile PDF yazı tipinin genişliği uyuşuyor mu? (Yazı tipi yüklenmeden ölçülmüşse uyuşmaz.)
 * Uyuşmayan kelime oranını döndürür.
 */
export function mismatchRatio(pdf, words, pxToMm) {
  let checked = 0;
  let bad = 0;
  for (const w of words) {
    if (!w.vector || w.text.length < 3) continue;
    pdf.setFont(PDF_FAMILY[w.face.family], pdfStyleOf(w.face.bold, w.face.italic));
    pdf.setFontSize((w.fontPx * pxToMm * 72) / 25.4);
    const natural = (pdf.getTextWidth(w.text) / pxToMm) + w.letterSpacing * w.text.length;
    checked++;
    if (Math.abs(natural - w.w) > Math.max(1, w.w * 0.04)) bad++;
    if (checked >= 300) break;
  }
  return checked ? bad / checked : 0;
}

/** Bir PDF sayfasına düşen kelimeleri yazar. */
export function drawWordsPage(pdf, words, { pxToMm, pageIndex, pageHeightMm }) {
  const pageTop = pageIndex * pageHeightMm;
  let currentAlpha = 1;
  const setAlpha = (a) => {
    if (Math.abs(a - currentAlpha) < 0.005) return;
    pdf.setGState(new pdf.GState({ opacity: a }));
    currentAlpha = a;
  };
  for (const w of words) {
    const baseline = w.base * pxToMm;
    if (baseline < pageTop || baseline >= pageTop + pageHeightMm) continue;
    const visible = w.vector;
    const face = visible ? w.face : { family: 'sans', bold: false, italic: false };
    pdf.setFont(PDF_FAMILY[face.family], pdfStyleOf(face.bold, face.italic));
    const fontPt = (w.fontPx * pxToMm * 72) / 25.4;
    pdf.setFontSize(fontPt);
    pdf.setCharSpace(visible ? w.letterSpacing * pxToMm : 0);
    const text = w.trailingSpace ? `${w.text} ` : w.text;
    if (visible) {
      pdf.setTextColor(w.color[0], w.color[1], w.color[2]);
      setAlpha(Math.max(0, Math.min(1, w.alpha)));
      pdf.text(text, w.x * pxToMm, baseline - pageTop, { baseline: 'alphabetic', renderingMode: 'fill', horizontalScale: 1 });
    } else {
      // Resimde kalan yazı: aranabilsin diye görünmez metin.
      setAlpha(1);
      const natural = pdf.getTextWidth(w.text);
      const target = w.w * pxToMm;
      const horizontalScale = natural > 0 ? Math.min(3, Math.max(0.3, target / natural)) : 1;
      pdf.text(text, w.x * pxToMm, baseline - pageTop, { baseline: 'alphabetic', renderingMode: 'invisible', horizontalScale });
    }
  }
  setAlpha(1);
  pdf.setCharSpace(0);
}
