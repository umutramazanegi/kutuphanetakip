import React, { useEffect, useState } from 'react';
import {
  Mail, Lock, ShieldCheck, AlertTriangle, ArrowRight, Eye, EyeOff, KeyRound,
  BookOpen, Barcode, BarChart3, Loader2, ArrowLeft, RefreshCw,
} from 'lucide-react';
import { User } from '../types';
import { getDaysDifference, loginRequest, fetchCaptcha } from '../utils/libraryHelpers';

interface AuthScreenProps {
  onLogin: (user: User) => void;
}

const features = [
  { icon: Barcode, text: 'Barkodla saniyeler içinde ödünç ve iade' },
  { icon: BookOpen, text: 'Kitap, üye ve raf yönetimi tek panelde' },
  { icon: BarChart3, text: 'Detaylı raporlar ve Excel dışa aktarma' },
];

export default function AuthScreen({ onLogin }: AuthScreenProps) {
  const [step, setStep] = useState<'creds' | 'twofa'>('creds');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [captcha, setCaptcha] = useState<{ id: string; svg: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  const loadCaptcha = async () => {
    const c = await fetchCaptcha();
    setCaptcha(c);
    setCaptchaAnswer('');
  };

  useEffect(() => {
    loadCaptcha();
  }, []);

  const submitCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    const res = await loginRequest(email.trim(), password, undefined, captcha?.id, captchaAnswer);
    setIsLoading(false);
    if (res.twoFactorRequired) {
      setStep('twofa');
      await loadCaptcha();
      return;
    }
    if (res.error || !res.user) {
      setError(res.error || 'Geçersiz e-posta adresi veya şifre.');
      await loadCaptcha();
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    const daysRemaining = getDaysDifference(today, res.user.licenseEndDate);
    if (res.user.role !== 'Admin' && res.user.role !== 'super_admin' && daysRemaining <= 0) {
      setError(`Bu hesabın lisans süresi ${res.user.licenseEndDate} tarihinde doldu. Yöneticinizle iletişime geçin.`);
      return;
    }
    onLogin(res.user);
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    const res = await loginRequest(email.trim(), password, code.replace(/\D/g, ''), captcha?.id, captchaAnswer);
    setIsLoading(false);
    if (res.error || !res.user) {
      setError(res.error || 'Kod doğrulanamadı.');
      await loadCaptcha();
      return;
    }
    onLogin(res.user);
  };

  const inputBase =
    'w-full pl-10 pr-4 py-3 min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 text-sm transition focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30';

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-950 text-slate-200" style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}>
      {/* Sol marka paneli */}
      <aside className="relative hidden lg:flex flex-col justify-between p-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(700px_400px_at_20%_10%,rgba(37,99,235,0.35),transparent_65%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(600px_400px_at_90%_90%,rgba(16,185,129,0.22),transparent_65%)]" />
        <div className="relative flex items-center gap-3">
          <img src="/polimersoftlogo.png" alt="Polimersoft" className="w-11 h-11 rounded-xl bg-white p-1.5 object-contain" />
          <span className="text-white font-bold text-lg">Polimersoft <span className="text-blue-400">Kütüphane</span></span>
        </div>
        <div className="relative">
          <h1 className="text-4xl font-extrabold text-white leading-tight">
            Kütüphanenizi <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">tek panelden</span> yönetin
          </h1>
          <p className="text-slate-300 mt-4 max-w-md leading-relaxed">
            Ödünç ve iadeden raporlamaya kadar günlük işlerinizi dakikalar içinde tamamlayın.
          </p>
          <ul className="mt-8 space-y-3">
            {features.map((f) => (
              <li key={f.text} className="flex items-center gap-3 text-slate-300 text-sm">
                <span className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400 shrink-0">
                  <f.icon size={17} />
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative text-xs text-slate-500">© {new Date().getFullYear()} Polimersoft · Güvenli giriş</div>
      </aside>

      {/* Sağ form paneli */}
      <section className="flex items-center justify-center p-5 sm:p-10 bg-slate-900">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2.5 mb-8 justify-center">
            <img src="/polimersoftlogo.png" alt="Polimersoft" className="w-10 h-10 rounded-lg bg-white p-1.5 object-contain" />
            <span className="text-white font-bold">Polimersoft Kütüphane</span>
          </div>

          {step === 'creds' ? (
            <>
              <h2 className="text-2xl font-bold text-white">Tekrar hoş geldiniz</h2>
              <p className="text-sm text-slate-400 mt-1 mb-7">Devam etmek için hesabınıza giriş yapın.</p>

              {error && (
                <div className="mb-5 flex gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={submitCreds} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    E-posta adresi
                  </label>
                  <div className="relative">
                    <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="ornek@kutuphane.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputBase}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Şifre
                  </label>
                  <div className="relative">
                    <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      id="login-password"
                      type={showPw ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={inputBase + ' pr-11'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((s) => !s)}
                      aria-label={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition"
                    >
                      {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Güvenlik kodu</label>
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg overflow-hidden border border-slate-700 shrink-0" dangerouslySetInnerHTML={{ __html: captcha?.svg || '' }} />
                    <button type="button" onClick={loadCaptcha} aria-label="Kodu yenile" className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-slate-700 transition">
                      <RefreshCw size={16} />
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    placeholder="Görseldeki kodu girin"
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    maxLength={8}
                    className={inputBase + ' mt-2'}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoading ? <><Loader2 size={17} className="animate-spin" /> Giriş yapılıyor…</> : <>Giriş Yap <ArrowRight size={16} /></>}
                </button>
              </form>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => { setStep('creds'); setError(null); setCode(''); }}
                className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 mb-6 min-h-[44px]"
              >
                <ArrowLeft size={16} /> Geri
              </button>
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-400 mb-4">
                <KeyRound size={24} />
              </div>
              <h2 className="text-2xl font-bold text-white">İki adımlı doğrulama</h2>
              <p className="text-sm text-slate-400 mt-1 mb-7">
                Kimlik doğrulama uygulamanızdaki 6 haneli kodu girin.
              </p>

              {error && (
                <div className="mb-5 flex gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={submitCode} className="space-y-4">
                <div>
                  <label htmlFor="login-code" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Doğrulama kodu
                  </label>
                  <input
                    id="login-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    autoFocus
                    placeholder="123456"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full min-h-[52px] text-center text-2xl tracking-[0.5em] font-mono bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg overflow-hidden border border-slate-700 shrink-0" dangerouslySetInnerHTML={{ __html: captcha?.svg || '' }} />
                    <button type="button" onClick={loadCaptcha} aria-label="Kodu yenile" className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-slate-700 transition">
                      <RefreshCw size={16} />
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    placeholder="Görseldeki güvenlik kodu"
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    maxLength={8}
                    className="mt-2 w-full min-h-[44px] px-4 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading || code.length !== 6}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoading ? <><Loader2 size={17} className="animate-spin" /> Doğrulanıyor…</> : <><ShieldCheck size={17} /> Doğrula ve Giriş Yap</>}
                </button>
              </form>
            </>
          )}

          <div className="mt-7 flex items-center justify-center gap-3 text-sm">
            <a href="/" className="text-slate-400 hover:text-slate-200 transition">Anasayfa</a>
            <span className="text-slate-700">·</span>
            <a href="/kayit" className="text-blue-400 hover:text-blue-300 transition">Ücretsiz deneme başlat</a>
          </div>
          <p className="mt-3 text-center text-xs text-slate-600">Polimersoft · Tüm hakları saklıdır</p>
        </div>
      </section>
    </div>
  );
}
