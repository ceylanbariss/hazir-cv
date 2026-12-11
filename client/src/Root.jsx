import React, { Suspense, lazy, useEffect } from 'react';
import { usePath } from './router.js';
import Landing from './pages/Landing.jsx';
import { pageFor, canonicalOf, GUIDE_PATH } from './seo/routes.js';

const CvApp = lazy(() => import('./App.jsx'));
const Automation = lazy(() => import('./pages/otomasyon/AutomationApp.jsx'));
const Privacy = lazy(() => import('./pages/Legal.jsx').then((m) => ({ default: m.Privacy })));
const Guide = lazy(() => import('./pages/Guide.jsx'));
const Terms = lazy(() => import('./pages/Legal.jsx').then((m) => ({ default: m.Terms })));

// Başlık ve açıklamalar src/seo/routes.js'te; derlemede her sayfa için ayrı HTML de oradan üretilir.
function useSeo(path) {
  useEffect(() => {
    const [key, page] = pageFor(path);
    document.title = page.title;
    const set = (sel, attr, val) => document.querySelector(sel)?.setAttribute(attr, val);
    const url = canonicalOf(key);
    set('meta[name="description"]', 'content', page.description);
    set('link[rel="canonical"]', 'href', url);
    set('meta[property="og:url"]', 'content', url);
    set('meta[property="og:title"]', 'content', page.title);
    set('meta[property="og:description"]', 'content', page.description);
    set('meta[property="og:type"]', 'content', page.type || 'website');
    set('meta[name="twitter:title"]', 'content', page.title);
    set('meta[name="twitter:description"]', 'content', page.description);
  }, [path]);
}

const Loading = () => <div style={{ minHeight: '100vh', background: '#e7ebf1' }} />;

export default function Root() {
  const path = usePath();
  useSeo(path);
  let page = <Landing />;
  if (path === '/cv') page = <CvApp />;
  else if (path.startsWith('/otomasyon')) page = <Automation />;
  else if (path === '/gizlilik') page = <Privacy />;
  else if (path === '/kosullar') page = <Terms />;
  else if (path === GUIDE_PATH) page = <Guide />;
  return <Suspense fallback={<Loading />}>{page}</Suspense>;
}
