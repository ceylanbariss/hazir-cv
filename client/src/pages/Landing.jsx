// Açılış: kahraman → kaydırdıkça akan anlatım → "uydurmaz, doğrular" farkı → iki yol (tek ilana CV ya da başvuru asistanı).
import React from 'react';
import { navigate } from '../router.js';
import { Shell, TopBar, Footer, CvSheetArt, EnvelopeArt } from '../hz/ui.jsx';
import Scrolly from './landing/Scrolly.jsx';

export default function Landing() {
  return (
    <Shell>
      <TopBar>
        <button type="button" className="hz-link hz-wide-only" onClick={() => navigate('/cv')}>Tek ilana CV hazırla</button>
        <button type="button" className="hz-link" onClick={() => navigate('/otomasyon')}>Hesabına gir</button>
      </TopBar>
      <main>
        <Scrolly />

        <section className="hz-wrap hz-proof" aria-labelledby="fark-baslik">
          <div className="hz-section-title">
            <p className="hz-eyebrow">Hazır CV'yi farklı yapan</p>
            <h2 id="fark-baslik" className="hz-display" style={{ fontSize: 'clamp(32px, 4.4vw, 52px)', maxWidth: '18ch' }}>Yapay zekâ uydurmaz, her cümleyi CV'ne karşı kontrol eder</h2>
            <p className="hz-lead">Çoğu yapay zekâ CV aracı tek seferde bir puan verir ve fark ettirmeden başarı ekler. Hazır CV'de her puanın nedenini görürsün, CV'nde olmayan bir şey CV'ne giremez.</p>
          </div>
          <ol className="hz-proof-list">
            <li>
              <strong>Puanın nedenini görürsün</strong>
              <p>İlandaki her madde CV'ndeki bir alıntıyla "karşılıyor", "kısmen" ya da "eksik" diye işaretlenir. Puanı yapay zekâ seçmez, kod hesaplar: zorunlu maddeler 3, tercih sebebi olanlar 1 puan değerindedir ve hangi maddeden kaç puan geldiği gösterilir.</p>
            </li>
            <li>
              <strong>Alıntılar CV'nde aranır</strong>
              <p>Kanıt olarak gösterilen her cümle CV metninde aranır. CV'nde bulunamayan bir alıntı kanıt sayılmaz ve o madde bir seviye düşürülür.</p>
            </li>
            <li>
              <strong>Uydurma rakam geri alınır</strong>
              <p>Yeniden yazılan her madde, dayandığı orijinal cümleyle birlikte tutulur. CV'nde olmayan bir rakam, şirket ya da yıl eklenmişse madde kendiliğinden eski hâline döner.</p>
            </li>
            <li>
              <strong>Eksik beceriyi sen onaylarsın</strong>
              <p>İlanda istenen ama CV'nde olmayan bir beceri, sen gerçekten sahip olduğunu onaylamadan eklenmez. Deneyim maddesi yalnızca senin yazdığın notlardan oluşturulur.</p>
            </li>
          </ol>
          <button type="button" className="hz-btn" onClick={() => navigate('/cv')}>CV'ni ilana göre hazırla</button>
        </section>

        <section className="hz-wrap">
          <div className="hz-section-title">
            <h2 className="hz-display" style={{ fontSize: 'clamp(32px, 4.4vw, 52px)', maxWidth: '15ch' }}>Bugün ne yapmak istiyorsun?</h2>
          </div>
          <div className="hz-choices">
            <button type="button" className="hz-sheet hz-choice" onClick={() => navigate('/cv')}>
              <div className="hz-choice-art"><CvSheetArt /></div>
              <div className="hz-choice-body">
                <h3 className="hz-h1">İlana göre CV hazırla</h3>
                <p>CV'ni ve başvuracağın ilanı ver. İlana göre yeniden yazılmış, ATS uyumlu CV'ni, eksik ve güçlü yönlerinle birlikte al. İstersen mülakat provası yap.</p>
                <span className="hz-btn">CV hazırla</span>
              </div>
            </button>
            <button type="button" className="hz-sheet hz-choice" onClick={() => navigate('/otomasyon')}>
              <div className="hz-choice-art"><EnvelopeArt /></div>
              <div className="hz-choice-body">
                <h3 className="hz-h1">Başvuru asistanını kur</h3>
                <p>Rollerini ve şehrini bir kez seç. Asistan her gün uygun ilanları bulur, kendi CV'lerinden birini seçer, ilana özel ön yazını hazırlar ve onayınla Gmail'inden gönderir.</p>
                <span className="hz-btn hz-btn-posta">Asistanı kur</span>
              </div>
            </button>
          </div>
        </section>
      </main>
      <Footer />
    </Shell>
  );
}
