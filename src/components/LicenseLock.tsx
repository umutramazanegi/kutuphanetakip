import React from 'react';
import { Lock, Mail, ShieldAlert } from 'lucide-react';

const CONTACT_EMAIL = 'info@polimersoft.com';

export default function LicenseLock({
  institutionName,
  institutionEmail,
  institutionCode,
  suspended = false,
  onLogout,
}: {
  institutionName: string;
  institutionEmail: string;
  institutionCode: string;
  suspended?: boolean;
  onLogout?: () => void;
}) {
  const subject = encodeURIComponent(`${institutionName} (${institutionCode}) - Lisans Yenileme Talebi`);
  const body = encodeURIComponent(
    `Merhaba,\n\n${institutionName} (Kurum Kodu: ${institutionCode}) için lisans yenileme / paket yükseltme talebinde bulunmak istiyorum.\n\nKayıtlı e-posta: ${institutionEmail}\n\nTeşekkürler.`
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(37,99,235,0.18),transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_90%,rgba(16,185,129,0.12),transparent_55%)]" />
      <div className="relative w-full max-w-lg bg-slate-900/70 backdrop-blur-md border border-slate-800 rounded-2xl shadow-2xl p-8 text-center">
        <div className="mx-auto mb-4 w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400">
          {suspended ? <ShieldAlert size={32} /> : <Lock size={32} />}
        </div>
        <h1 className="text-xl font-bold text-white mb-2">
          {suspended ? 'Hesabınız Askıya Alındı' : 'Lisans Süreniz Doldu'}
        </h1>
        <p className="text-slate-400 text-sm leading-relaxed mb-6">
          {suspended
            ? 'Kurum hesabınız yönetici tarafından geçici olarak askıya alındı.'
            : 'Kesintisiz kullanım için lütfen lisansınızı yenileyin. Verileriniz güvende; yenileme sonrası kaldığınız yerden devam edebilirsiniz.'}
        </p>

        <div className="text-left bg-slate-950/60 border border-slate-800 rounded-xl p-4 mb-5 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Kurum</span>
            <strong className="text-slate-200">{institutionName}</strong>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Kurum Kodu</span>
            <strong className="text-slate-200 font-mono">{institutionCode}</strong>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Kayıtlı E-posta</span>
            <strong className="text-slate-200 break-all">{institutionEmail}</strong>
          </div>
        </div>

        <p className="text-slate-400 text-xs leading-relaxed mb-4">
          Lisans yenileme ve paket yükseltme için kayıtlı mail adresiniz üzerinden bizimle iletişime geçin:{' '}
          <strong className="text-primary-300">{CONTACT_EMAIL}</strong>
        </p>

        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-semibold transition-colors"
        >
          <Mail size={18} /> Lisans Yenileme İçin E-posta Gönder
        </a>

        {onLogout && (
          <button
            onClick={onLogout}
            className="mt-3 w-full py-2 text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            Farklı hesapla giriş yap
          </button>
        )}
      </div>
    </div>
  );
}
