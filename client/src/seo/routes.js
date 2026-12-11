// Sayfaların başlık, açıklama ve arama motorları için statik içeriği. Tek kaynak:
//  - Root.jsx sayfa değişince başlığı ve meta etiketlerini buradan günceller,
//  - vite.config.js derlemede her sayfa için ayrı bir HTML dosyası üretir (JavaScript çalıştırmayan
//    tarayıcılar ve sosyal medya önizlemeleri doğru başlığı, açıklamayı ve içeriği görsün).
// Bu dosya Node'da da çalışır: tarayıcıya özgü bir şey kullanma.

export const ORIGIN = 'https://www.hazircv.com.tr';
export const OG_IMAGE = `${ORIGIN}/og/hazircv-og.png`;

export const GUIDE_PATH = '/rehber/ats-uyumlu-cv';

// Rehber içeriği: hem React sayfası hem statik HTML bundan üretilir.
export const GUIDE = {
  title: 'ATS uyumlu CV nasıl hazırlanır?',
  updated: '11 Aralık 2026',
  intro: 'Büyük şirketlerin çoğu başvuruları bir aday takip sistemi (ATS) ile toplar. ATS, CV\'ndeki metni okur, alanlara ayırır ve işe alım uzmanının arama yaptığı kelimelerle eşleştirir. CV\'n güzel görünse bile sistem metnini okuyamazsa ya da yanlış okursa, uzmanın karşısına eksik bilgiyle çıkar. Aşağıdaki adımlar bunun önüne geçer.',
  sections: [
    {
      heading: '1. PDF\'in metni gerçek metin olsun',
      body: [
        'CV\'ni Word, Google Dokümanlar ya da metin tabanlı bir araçtan PDF olarak kaydet. Taranmış bir kâğıt ya da ekran görüntüsünden oluşan PDF\'te metin yoktur, yalnızca resim vardır; ATS bunu okumak için yazı tanıma kullanmak zorunda kalır ve hata yapabilir.',
        'Basit bir deneme: PDF\'i aç ve metni fareyle seçip başka bir yere yapıştır. Yapıştırdığın metin CV\'ndekiyle aynı sırada ve harf hatası olmadan geliyorsa ATS de büyük ihtimalle doğru okur.',
      ],
    },
    {
      heading: '2. Standart bölüm başlıkları kullan',
      body: [
        '"Deneyim", "Eğitim", "Yetenekler", "Projeler", "Sertifikalar" gibi herkesin bildiği başlıklar kullan. "Yolculuğum" ya da "Neler yaptım" gibi yaratıcı başlıklar, sistemin bilgiyi doğru alana koymasını zorlaştırır.',
      ],
    },
    {
      heading: '3. İlandaki kelimeleri, gerçekten yaptıklarınla eşleştir',
      body: [
        'İlanda geçen teknik terimleri ve becerileri not et. Bunlardan gerçekten sahip olduklarını, ilanın kullandığı adla CV\'ne yaz: ilan "SQL" diyorsa sen de "SQL" yaz, yalnızca "veritabanı sorguları" deme.',
        'Sahip olmadığın bir beceriyi eklemek ya da kelimeleri beyaz yazıyla gizlemek işe yaramaz. Uzman CV\'ni okuduğunda ya da mülakatta fark edilir ve güveni zedeler.',
      ],
    },
    {
      heading: '4. Düzeni sade tut',
      body: [
        'Tek sütunlu ya da çok basit iki sütunlu bir düzen en güvenlisidir. Önemli bilgileri (ad, e-posta, telefon, tarihler) resim, ikon ya da metin kutusu içine koyma; sistem bunları atlayabilir.',
        'Yaygın yazı tiplerini (Arial, Calibri, Times New Roman ve benzerleri) ve 10 ile 12 punto arası yazı boyutunu tercih et.',
      ],
    },
    {
      heading: '5. Tarihleri ve iletişim bilgilerini tutarlı yaz',
      body: [
        'Tarihleri her yerde aynı biçimde yaz ("Haziran 2025 - Eylül 2025" ya da "06/2025 - 09/2025"). İletişim bilgilerini CV\'nin en üstüne, düz metin olarak koy.',
      ],
    },
    {
      heading: '6. Her ilana göre küçük düzenlemeler yap',
      body: [
        'Aynı CV\'yi her ilana göndermek yerine özetini ve en üstteki maddeleri ilana göre öne çıkar. İlanın istediği deneyimin CV\'nde nerede yazdığını uzman tek bakışta görebilmeli.',
      ],
    },
  ],
  howTitle: 'Hazır CV bunu nasıl yapar?',
  how: [
    'CV\'ni ve ilanı verirsin; ilanın her maddesi CV\'ndeki bir alıntıyla "karşılıyor", "kısmen" ya da "eksik" diye işaretlenir ve puanın nedenini görürsün.',
    'CV\'n ilana göre yeniden yazılır. CV\'nde olmayan bir rakam, şirket ya da yıl eklenirse o madde kendiliğinden eski hâline döner.',
    'İndirdiğin PDF\'teki yazılar gerçek metindir: seçilebilir, kopyalanabilir ve ATS tarafından okunabilir.',
  ],
};

// path -> [başlık, açıklama, statik içerik (HTML)]
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const navLinks = `<p><a href="/cv">İlana göre CV hazırla</a> · <a href="/otomasyon">Başvuru asistanı</a> · <a href="${GUIDE_PATH}">ATS uyumlu CV rehberi</a></p>`;

function guideHtml() {
  const parts = [`<h1>${esc(GUIDE.title)}</h1>`, `<p>${esc(GUIDE.intro)}</p>`];
  for (const s of GUIDE.sections) {
    parts.push(`<h2>${esc(s.heading)}</h2>`);
    for (const p of s.body) parts.push(`<p>${esc(p)}</p>`);
  }
  parts.push(`<h2>${esc(GUIDE.howTitle)}</h2><ul>${GUIDE.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`);
  parts.push('<p><a href="/cv">CV\'ni ilana göre hazırla</a></p>');
  return parts.join('\n');
}

export const PAGES = {
  '/': {
    title: 'Hazır CV | Yapay Zekâ ile İlana Özel, ATS Uyumlu CV',
    description: 'CV\'ni ve iş ilanını ver: yapay zekâ CV\'ni ilana göre yeniden yazsın, puanın nedenini göstersin ve hiçbir deneyimi uydurmasın. ATS uyumlu PDF, ön yazı ve mülakat provası. Ücretsiz.',
    html: `<h1>Yapay zekâ ile ilana özel, ATS uyumlu CV</h1>
<p>Hazır CV, CV'ni başvuracağın ilana göre yeniden yazar. İlandaki her madde CV'ndeki bir alıntıyla eşleştirilir, puanın nedeni gösterilir ve CV'nde olmayan bir deneyim, rakam ya da yıl eklenmez.</p>
<p>Başvuru asistanı ise CV'ne uygun ilanları her gün bulur, her biri için ön yazı hazırlar ve onayınla kendi Gmail adresinden gönderir. İkisi de ücretsizdir.</p>
${navLinks}`,
  },
  '/cv': {
    title: 'İlana Özel CV Hazırla | ATS Skoru ve Ön Yazı | Hazır CV',
    description: 'CV\'ni yükle, ilan bağlantısını yapıştır: yapay zekâ CV\'ni ilana göre düzenlesin, ATS uyumluluğunu ölçsün ve ilana özel ön yazı yazsın. Ücretsiz.',
    html: `<h1>İlana özel CV hazırla</h1>
<p>CV'ni PDF olarak yükle, başvuracağın ilanın metnini ya da bağlantısını ekle. Yapay zekâ CV'ni ilana göre yeniden yazar, eksik ve güçlü yönlerini puanlarıyla gösterir, ilana özel ön yazı hazırlar ve istersen mülakat provası yaptırır. İndirdiğin PDF'teki yazılar gerçek metindir, ATS tarafından okunabilir.</p>
${navLinks}`,
  },
  '/otomasyon': {
    title: 'Başvuru Asistanı | Sana Uygun İlanları Her Gün Bulur | Hazır CV',
    description: 'Başvuru asistanı CV\'ne uygun ilanları her gün tarar, her biri için ön yazı hazırlar ve onayınla kendi Gmail\'inden gönderir. Ücretsiz.',
    html: `<h1>Başvuru asistanı</h1>
<p>Rollerini ve şehirlerini bir kez seç. Asistan her gün uygun ilanları bulur, CV'ne göre puanlar, ilana özel ön yazını hazırlar ve onayınla başvuruyu kendi Gmail adresinden gönderir.</p>
${navLinks}`,
  },
  [GUIDE_PATH]: {
    title: 'ATS Uyumlu CV Nasıl Hazırlanır? 6 Adımda Rehber | Hazır CV',
    description: 'ATS (aday takip sistemi) CV\'ni nasıl okur, neden yanlış okur ve CV\'ni buna göre nasıl hazırlarsın? Gerçek metinli PDF, standart başlıklar, ilandaki kelimeler ve sade düzen.',
    html: guideHtml(),
    type: 'article',
  },
  '/gizlilik': {
    title: 'Gizlilik Politikası | Hazır CV',
    description: 'Hazır CV\'nin hangi verileri neden işlediği, Google kullanıcı verilerini nasıl koruduğu ve KVKK kapsamındaki hakların.',
    html: `<h1>Gizlilik politikası</h1>\n${navLinks}`,
  },
  '/kosullar': {
    title: 'Kullanım Koşulları | Hazır CV',
    description: 'Hazır CV kullanım koşulları.',
    html: `<h1>Kullanım koşulları</h1>\n${navLinks}`,
  },
};

/** Bir yol için sayfa bilgisini döndürür (/otomasyon/... alt yolları /otomasyon sayılır). */
export function pageFor(path) {
  if (path.startsWith('/otomasyon')) return ['/otomasyon', PAGES['/otomasyon']];
  if (PAGES[path]) return [path, PAGES[path]];
  return ['/', PAGES['/']];
}

export const canonicalOf = (key) => ORIGIN + (key === '/' ? '/' : key);
