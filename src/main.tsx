import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import LandingPage from './components/LandingPage.tsx';
import RegisterForm from './components/RegisterForm.tsx';
import SuperAdminPanel from './components/SuperAdminPanel.tsx';
import KvkkPage from './components/KvkkPage.tsx';
import CookieConsent from './components/CookieConsent.tsx';
import { checkAdminRoute } from './utils/libraryHelpers.ts';
import './index.css';

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center p-6">
      <div className="text-center">
        <div className="text-6xl font-black text-slate-700">404</div>
        <p className="mt-3 text-slate-400 text-sm">Aradığınız sayfa bulunamadı.</p>
        <a href="/" className="inline-block mt-5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold">
          Anasayfaya dön
        </a>
      </div>
    </div>
  );
}

function Router() {
  const raw = window.location.pathname.replace(/\/+$/, '');
  const path = raw === '' ? '/' : raw;
  const [adminOk, setAdminOk] = useState<boolean | null>(null);

  const isKnown =
    path === '/' || path === '/kayit' || path === '/kvkk' || path === '/giris';

  // Bilinmeyen yollar: gizli süper admin yolu mu? (sunucuya sorulur)
  useEffect(() => {
    if (isKnown) {
      setAdminOk(false);
      return;
    }
    let alive = true;
    checkAdminRoute(path).then((ok) => {
      if (alive) setAdminOk(ok);
    });
    return () => {
      alive = false;
    };
  }, [path, isKnown]);

  let page;
  if (path === '/') page = <LandingPage />;
  else if (path === '/kayit') page = <RegisterForm />;
  else if (path === '/kvkk') page = <KvkkPage />;
  else if (path === '/giris') page = <App />;
  else if (adminOk === null) page = <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center text-sm">Yükleniyor…</div>;
  else if (adminOk) page = <SuperAdminPanel />;
  else page = <NotFoundPage />;

  return (
    <>
      {page}
      <CookieConsent />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router />
  </StrictMode>,
);
