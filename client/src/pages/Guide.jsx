// Rehber: ATS uyumlu CV nasıl hazırlanır? İçerik src/seo/routes.js'te (statik HTML ile ortak).
import React from 'react';
import { Shell, TopBar, Footer } from '../hz/ui.jsx';
import { navigate } from '../router.js';
import { GUIDE } from '../seo/routes.js';

export default function Guide() {
  return (
    <Shell>
      <TopBar>
        <button type="button" className="hz-link" onClick={() => navigate('/cv')}>CV hazırla</button>
      </TopBar>
      <main className="hz-wrap hz-doc">
        <article>
          <p className="hz-eyebrow">Rehber</p>
          <h1 className="hz-h1">{GUIDE.title}</h1>
          <p className="hz-small">Son güncelleme: {GUIDE.updated}</p>
          <p>{GUIDE.intro}</p>
          {GUIDE.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.body.map((p) => <p key={p.slice(0, 32)}>{p}</p>)}
            </section>
          ))}
          <h2>{GUIDE.howTitle}</h2>
          <ul>{GUIDE.how.map((h) => <li key={h.slice(0, 32)}>{h}</li>)}</ul>
          <p style={{ marginTop: 28 }}>
            <button type="button" className="hz-btn hz-btn-murekkep" onClick={() => navigate('/cv')}>CV'ni ilana göre hazırla</button>
          </p>
        </article>
      </main>
      <Footer />
    </Shell>
  );
}
