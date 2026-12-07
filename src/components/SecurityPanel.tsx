import React, { useEffect, useState } from 'react';
import {
  ShieldCheck, ShieldOff, KeyRound, Lock, Loader2, CheckCircle2, AlertTriangle,
  Copy, Check, Smartphone,
} from 'lucide-react';
import { setup2FA, enable2FA, disable2FA, changePassword, get2FAStatus } from '../utils/libraryHelpers';
import QRCode from 'qrcode';

export default function SecurityPanel() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // 2FA kurulum
  const [setup, setSetup] = useState<{ secret: string; otpauth: string } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [enableCode, setEnableCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [disableCode, setDisableCode] = useState('');

  // Şifre
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [next2, setNext2] = useState('');

  const flash = (type: 'ok' | 'err', text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  useEffect(() => {
    get2FAStatus().then(setEnabled);
  }, []);

  const startSetup = async () => {
    setBusy(true);
    const s = await setup2FA();
    setBusy(false);
    if (!s) return flash('err', 'Kurulum başlatılamadı.');
    setSetup(s);
    setEnableCode('');
    try {
      const url = await QRCode.toDataURL(s.otpauth, { margin: 1, width: 220, color: { dark: '#0f172a', light: '#ffffff' } });
      setQrDataUrl(url);
    } catch {
      setQrDataUrl(null);
    }
  };

  const confirmEnable = async () => {
    if (!setup) return;
    setBusy(true);
    const res = await enable2FA(setup.secret, enableCode.replace(/\D/g, ''));
    setBusy(false);
    if (res.ok) {
      setEnabled(true);
      setSetup(null);
      flash('ok', 'İki adımlı doğrulama açıldı.');
    } else flash('err', res.data?.error || 'Kod doğrulanamadı.');
  };

  const confirmDisable = async () => {
    setBusy(true);
    const res = await disable2FA(disableCode.replace(/\D/g, ''));
    setBusy(false);
    if (res.ok) {
      setEnabled(false);
      setDisableCode('');
      flash('ok', 'İki adımlı doğrulama kapatıldı.');
    } else flash('err', res.data?.error || 'Kod doğrulanamadı.');
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== next2) return flash('err', 'Yeni şifreler eşleşmiyor.');
    if (next.length < 8 || !/[0-9]/.test(next)) {
      return flash('err', 'Yeni şifre en az 8 karakter ve bir rakam içermeli.');
    }
    setBusy(true);
    const res = await changePassword(cur, next);
    setBusy(false);
    if (res.ok) {
      setCur(''); setNext(''); setNext2('');
      flash('ok', 'Şifreniz güncellendi.');
    } else flash('err', res.data?.error || 'Şifre güncellenemedi.');
  };

  const copySecret = async () => {
    if (!setup) return;
    try {
      await navigator.clipboard.writeText(setup.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const inputCls =
    'w-full px-3.5 py-2.5 min-h-[44px] bg-slate-900 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25';

  return (
    <div className="space-y-6 max-w-3xl">
      {msg && (
        <div className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${msg.type === 'ok' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
          {msg.type === 'ok' ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
          {msg.text}
        </div>
      )}

      {/* 2FA */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div className="flex-1">
            <h3 className="text-slate-900 font-bold">İki adımlı doğrulama (2FA)</h3>
            <p className="text-sm text-slate-500 mt-1">
              Şifrenizle birlikte telefonunuzdaki doğrulama uygulamasından (Google Authenticator, Microsoft Authenticator vb.) alınan kodu ister. Hesap güvenliğinizi belirgin biçimde artırır.
            </p>

            <div className="mt-3 inline-flex items-center gap-2 text-sm">
              {enabled === null ? (
                <span className="text-slate-400">Durum yükleniyor…</span>
              ) : enabled ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                  <ShieldCheck size={14} /> Açık
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                  <ShieldOff size={14} /> Kapalı
                </span>
              )}
            </div>

            {enabled === false && !setup && (
              <button
                onClick={startSetup}
                disabled={busy}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition disabled:opacity-60"
              >
                {busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />} 2FA Kur
              </button>
            )}

            {setup && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                  <Smartphone size={16} /> Kurulum adımları
                </div>
                <ol className="list-decimal list-inside text-sm text-slate-600 space-y-1.5">
                  <li>Doğrulama uygulamanızda "yeni hesap ekle" deyin.</li>
                  <li>Aşağıdaki QR kodu telefonunuzla okutun (veya anahtarı elle girin).</li>
                  <li>Uygulamanın ürettiği 6 haneli kodu aşağıya yazın.</li>
                </ol>
                {qrDataUrl && (
                  <div className="mt-4 flex justify-center">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={qrDataUrl} alt="2FA QR kodu" width={200} height={200} className="block" />
                    </div>
                  </div>
                )}
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  <code className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 font-mono text-sm tracking-wider select-all flex-1 break-all min-w-[200px]">
                    {setup.secret}
                  </code>
                  <button onClick={copySecret} className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50">
                    {copied ? <><Check size={15} className="text-emerald-600" /> Kopyalandı</> : <><Copy size={15} /> Kopyala</>}
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6 haneli kod"
                    value={enableCode}
                    onChange={(e) => setEnableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className={inputCls + ' max-w-[180px] text-center tracking-[0.3em] font-mono'}
                  />
                  <button
                    onClick={confirmEnable}
                    disabled={busy || enableCode.length !== 6}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition disabled:opacity-60"
                  >
                    {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />} Etkinleştir
                  </button>
                  <button onClick={() => setSetup(null)} className="text-sm text-slate-500 hover:text-slate-700 px-2">İptal</button>
                </div>
              </div>
            )}

            {enabled === true && (
              <div className="mt-4 flex items-center gap-2 flex-wrap">
                <input
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6 haneli kod"
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={inputCls + ' max-w-[180px]'}
                />
                <button
                  onClick={confirmDisable}
                  disabled={busy || disableCode.length !== 6}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-rose-300 bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100 transition disabled:opacity-60"
                >
                  <ShieldOff size={16} /> Kapat
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Parola */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Lock size={21} />
          </div>
          <div className="flex-1">
            <h3 className="text-slate-900 font-bold">Şifre değiştir</h3>
            <p className="text-sm text-slate-500 mt-1">En az 8 karakter, bir harf ve bir rakam kullanın.</p>
            <form onSubmit={submitPassword} className="mt-4 grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Mevcut şifre</label>
                <input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Yeni şifre</label>
                <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Yeni şifre (tekrar)</label>
                <input type="password" autoComplete="new-password" value={next2} onChange={(e) => setNext2(e.target.value)} required minLength={8} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition disabled:opacity-60"
                >
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />} Şifreyi güncelle
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
