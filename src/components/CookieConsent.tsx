import React, { useEffect, useState } from 'react';

const KEY = 'lib_cookie_consent_v1';

export default function CookieConsent() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      setShow(true);
    }
  }, []);

  const accept = () => {
    try {
      localStorage.setItem(KEY, new Date().toISOString());
    } catch {
      /* ignore */
    }
    setShow(false);
  };

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-label="Çerez bilgilendirmesi"
      className="fixed inset-x-0 bottom-0 z-[100] border-t border-white/15 bg-slate-950/95 backdrop-blur px-4 py-3 text-slate-200 shadow-2xl"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
        <p className="flex-1 min-w-[240px] text-sm leading-relaxed text-slate-300">
          Bu site yalnızca oturumunuzu güvenli tutmak için zorunlu çerezler kullanır. Devam ederek{' '}
          <a href="/kvkk" className="text-blue-400 underline hover:text-blue-300">KVKK Aydınlatma Metni</a> ve çerez kullanımını kabul etmiş olursunuz.
        </p>
        <div className="flex items-center gap-2">
          <a href="/kvkk" className="px-3 py-2.5 min-h-[44px] inline-flex items-center rounded-lg text-sm text-slate-400 hover:text-slate-200">
            Detaylar
          </a>
          <button
            onClick={accept}
            className="px-5 py-2.5 min-h-[44px] rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
          >
            Kabul ediyorum
          </button>
        </div>
      </div>
    </div>
  );
}
