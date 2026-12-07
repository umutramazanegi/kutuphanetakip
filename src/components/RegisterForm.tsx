import React, { useEffect, useState } from 'react';
import { Building2, User, Mail, Phone, Lock, ArrowRight, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { registerInstitution, fetchCaptcha } from '../utils/libraryHelpers';

export default function RegisterForm() {
  const [form, setForm] = useState({ institutionName: '', name: '', email: '', phone: '', password: '' });
  const [captcha, setCaptcha] = useState<{ id: string; svg: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadCaptcha = async () => {
    const c = await fetchCaptcha();
    setCaptcha(c);
    setCaptchaAnswer('');
  };
  useEffect(() => {
    loadCaptcha();
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8 || !/[0-9]/.test(form.password)) {
      setError('Şifre en az 8 karakter ve bir rakam içermelidir.');
      return;
    }
    setLoading(true);
    const res = await registerInstitution({ ...form, captchaId: captcha?.id, captchaAnswer });
    setLoading(false);
    if ('error' in res) {
      setError(res.error);
      await loadCaptcha();
      return;
    }
    window.location.href = '/giris';
  };

  const field = (icon: React.ReactNode, label: string, input: React.ReactNode) => (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">{label}</label>
      <div className="relative">
        {input}
        <span className="absolute left-3.5 top-2.5 text-slate-500">{icon}</span>
      </div>
    </div>
  );
  const inputCls = 'w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-blue-500 focus:outline-none text-slate-200 text-sm transition';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(37,99,235,0.2),transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_90%,rgba(16,185,129,0.14),transparent_55%)]" />
      <div className="relative w-full max-w-md bg-slate-900/70 backdrop-blur-md border border-slate-800 rounded-2xl shadow-2xl p-7">
        <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r from-blue-600 to-emerald-500" />
        <div className="flex flex-col items-center mb-6">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-2xl mb-3 text-blue-400">
            <Building2 size={34} />
          </div>
          <h1 className="text-xl font-bold text-white text-center">7 Gün Ücretsiz Deneme</h1>
          <p className="text-slate-400 text-xs mt-1 text-center">Kurumunuzu oluşturun, dakikalar içinde başlayın. Kredi kartı yok.</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex gap-2 text-xs">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" /><span>{error}</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-3.5">
          {field(<Building2 size={16} />, 'Kurum / Kütüphane adı',
            <input className={inputCls} required value={form.institutionName} onChange={set('institutionName')} placeholder="Örn: Kadıköy Merkez Kütüphanesi" />)}
          {field(<User size={16} />, 'Yetkili ad soyad',
            <input className={inputCls} required value={form.name} onChange={set('name')} placeholder="Ad Soyad" />)}
          {field(<Mail size={16} />, 'E-posta',
            <input className={inputCls} type="email" required value={form.email} onChange={set('email')} placeholder="ornek@kurum.com" />)}
          {field(<Phone size={16} />, 'Telefon (opsiyonel)',
            <input className={inputCls} value={form.phone} onChange={set('phone')} placeholder="05xx xxx xx xx" />)}
          {field(<Lock size={16} />, 'Şifre (en az 8 karakter, harf + rakam)',
            <input className={inputCls} type="password" required minLength={8} value={form.password} onChange={set('password')} placeholder="••••••••" />)}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Güvenlik kodu</label>
            <div className="flex items-center gap-2">
              <div className="rounded-xl overflow-hidden border border-slate-800 shrink-0" dangerouslySetInnerHTML={{ __html: captcha?.svg || '' }} />
              <button type="button" onClick={loadCaptcha} aria-label="Kodu yenile" className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-slate-800 transition">
                <RefreshCw size={16} />
              </button>
            </div>
            <input
              className={inputCls.replace('pl-10', 'pl-4') + ' mt-2'}
              type="text"
              required
              autoComplete="off"
              placeholder="Görseldeki kodu girin"
              value={captchaAnswer}
              onChange={(e) => setCaptchaAnswer(e.target.value)}
              maxLength={8}
            />
          </div>

          <button type="submit" disabled={loading} className="w-full mt-2 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-lg transition flex items-center justify-center gap-1.5 disabled:opacity-50">
            {loading ? 'Oluşturuluyor...' : 'Ücretsiz Denemeyi Başlat'} {!loading && <ArrowRight size={15} />}
          </button>
        </form>

        <div className="flex items-center gap-2 mt-4 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-[11px] text-emerald-300">
          <CheckCircle2 size={14} /> Deneme paketi: 7 gün · 500 kitap · 100 üye · tüm modüller.
        </div>

        <p className="text-center text-xs text-slate-500 mt-5">
          Zaten hesabınız var mı? <a href="/giris" className="text-blue-400 hover:underline">Sisteme giriş yapın</a>
        </p>
        <p className="text-center text-xs text-slate-500 mt-1">
          <a href="/" className="hover:text-slate-300">← Anasayfaya dön</a>
        </p>
      </div>
    </div>
  );
}
