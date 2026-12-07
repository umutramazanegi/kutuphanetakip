import React, { useEffect, useState } from 'react';
import { Lock, MessageCircle, X, ArrowRight } from 'lucide-react';
import { currentPlanName, onUpgradeRequest, upgradeWhatsappLink } from '../utils/planGate';

export default function UpgradeModal() {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => onUpgradeRequest((featureLabel) => setLabel(featureLabel)), []);

  if (!label) return null;
  const wa = upgradeWhatsappLink();
  const plan = currentPlanName();

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => setLabel(null)}
          className="absolute right-3 top-3 p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Kapat"
        >
          <X size={18} />
        </button>
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-200">
          <Lock size={26} />
        </div>
        <h2 className="text-center text-lg font-bold text-slate-800">Özellik kilitli</h2>
        <p className="mt-2 text-center text-sm leading-relaxed text-slate-600">
          <strong>{label}</strong> özelliği <strong>{plan}</strong> paketinde yer almamaktadır. Kullanmak için paketinizi yükseltin.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-400 transition"
            >
              <MessageCircle size={17} /> WhatsApp ile yükselt
            </a>
          ) : (
            <a
              href="mailto:info@polimersoft.com?subject=Lisans%20Y%C3%BCkseltme%20Talebi"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-400 transition"
            >
              <MessageCircle size={17} /> Yükseltme için yaz
            </a>
          )}
          <a
            href="/giris"
            onClick={() => setLabel(null)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 transition"
          >
            Lisans &amp; Yenileme paneli <ArrowRight size={15} />
          </a>
        </div>
        <p className="mt-4 text-center text-[11px] text-slate-400">Paketler hakkında: kitap.polimersoft.com/#paketler</p>
      </div>
    </div>
  );
}
