/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, Lock, ShieldCheck, AlertTriangle, Key, ArrowRight, Info, LogIn } from 'lucide-react';
import { User } from '../types';
import { getDaysDifference } from '../utils/libraryHelpers';

interface AuthScreenProps {
  users: User[];
  onLogin: (user: User) => void;
}

export default function AuthScreen({ users, onLogin }: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isExpiredBlock, setIsExpiredBlock] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsExpiredBlock(false);

    const trimmedEmail = email.trim().toLowerCase();
    const foundUser = users.find(u => u.email.toLowerCase() === trimmedEmail && u.password === password);

    if (!foundUser) {
      setError('Geçersiz e-posta adresi veya şifre! Lütfen kontrol edip tekrar deneyin.');
      return;
    }

    // Check if user license is expired (relative to system current date 2026-07-16)
    const systemToday = '2026-07-16';
    const daysRemaining = getDaysDifference(systemToday, foundUser.licenseEndDate);

    if (foundUser.role !== 'Admin' && daysRemaining <= 0) {
      setIsExpiredBlock(true);
      setError(`Süresi Dolan Kullanıcı Engeli: ${foundUser.name} hesabının lisans süresi ${foundUser.licenseEndDate} tarihinde dolmuştur (${Math.abs(daysRemaining)} gün önce). Sisteme girişiniz otomatik olarak engellenmiştir.`);
      return;
    }

    onLogin(foundUser);
  };

  const fillCredentials = (user: User) => {
    setEmail(user.email);
    setPassword(user.password || '');
    setError(null);
    setIsExpiredBlock(false);
  };

  return (
    <div id="auth-screen-container" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 selection:bg-primary-500 selection:text-white font-sans relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.06),transparent_50%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(16,185,129,0.04),transparent_50%)] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-md border border-slate-800 rounded-2xl shadow-2xl p-7 relative overflow-hidden z-10">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-500 to-emerald-500" />

        <div className="flex flex-col items-center mb-6">
          <div className="p-3 bg-primary-500/10 border border-primary-500/20 rounded-2xl mb-3 text-primary-400">
            <LogIn size={36} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-center text-white uppercase">
            KÜTÜPHANE OTOMASYONU GİRİŞİ
          </h1>
          <p className="text-slate-400 text-xs mt-1">Lütfen e-posta ve şifrenizi girerek giriş yapınız.</p>
        </div>

        {error && (
          <div className={`mb-5 p-3 rounded-xl border flex gap-2.5 text-xs ${
            isExpiredBlock 
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' 
              : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
          }`}>
            <AlertTriangle size={18} className={`shrink-0 mt-0.5 ${isExpiredBlock ? 'text-rose-400' : 'text-amber-400'}`} />
            <div className="space-y-1">
              <span className="font-bold">{isExpiredBlock ? 'Erişim Engellendi (Lisans Aşımı)' : 'Giriş Hatası'}</span>
              <p className="leading-relaxed">{error}</p>
              {isExpiredBlock && (
                <p className="text-[10px] text-rose-400/80 font-medium">
                  * Lütfen sistem yöneticisi (Admin) hesabıyla giriş yapıp bu kullanıcının lisans süresini uzatın.
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              E-posta Adresi
            </label>
            <div className="relative">
              <input
                type="email"
                required
                placeholder="ornek@kutuphane.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl focus:border-primary-500 focus:outline-none text-slate-200 transition-all text-sm"
              />
              <Mail size={16} className="absolute left-3.5 top-2.5 text-slate-500" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Şifre
            </label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl focus:border-primary-500 focus:outline-none text-slate-200 transition-all text-sm"
              />
              <Lock size={16} className="absolute left-3.5 top-2.5 text-slate-500" />
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-2.5 bg-primary-600 hover:bg-primary-500 text-white font-semibold rounded-xl shadow-lg transition-all focus:outline-none active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 text-xs"
          >
            Sisteme Giriş Yap
            <ArrowRight size={14} />
          </button>
        </form>

        {/* Demo Credentials Helper */}
        <div className="mt-6 border-t border-slate-800/80 pt-5">
          <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs mb-2 uppercase tracking-wider">
            <Key size={12} className="text-primary-400" />
            <span>Hazır Demo Hesaplar (Tıkla-Doldur)</span>
          </div>
          <p className="text-slate-500 text-[10px] mb-3 leading-relaxed">
            Sistemi, rolleri ve lisans engellerini hızlıca test etmek için aşağıdaki butonlara tıklayarak alanları doldurabilirsiniz:
          </p>

          <div className="grid grid-cols-2 gap-2">
            {users.map((u) => {
              const systemToday = '2026-07-16';
              const daysRemaining = getDaysDifference(systemToday, u.licenseEndDate);
              const isExpired = u.role !== 'Admin' && daysRemaining <= 0;

              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => fillCredentials(u)}
                  className={`p-2 bg-slate-950 hover:bg-slate-900 border text-left rounded-xl transition-all cursor-pointer flex flex-col justify-between h-18 group border-slate-800 hover:border-slate-700`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="font-bold text-[10px] text-white truncate max-w-[80px] group-hover:text-primary-400">
                      {u.name.split(' ')[0]}
                    </span>
                    <span className={`px-1 rounded-[4px] text-[8px] font-bold ${
                      u.role === 'Admin' ? 'bg-primary-500/20 text-primary-400' :
                      u.role === 'Görevli' ? 'bg-emerald-500/20 text-emerald-400' :
                      'bg-amber-500/20 text-amber-400'
                    }`}>
                      {u.role}
                    </span>
                  </div>
                  <div className="flex flex-col mt-1">
                    <span className="text-[8px] text-slate-500 font-mono truncate">{u.email}</span>
                    <div className="flex justify-between items-center mt-0.5">
                      <span className="text-[8px] text-slate-400">Şifre: <strong className="font-mono">{u.password}</strong></span>
                      {isExpired ? (
                        <span className="text-[8px] text-rose-500 font-bold uppercase shrink-0">Engelli 🚫</span>
                      ) : (
                        u.role !== 'Admin' && (
                          <span className="text-[8px] text-emerald-500 shrink-0">{daysRemaining} Gün</span>
                        )
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 text-center text-[10px] text-slate-600 flex items-center justify-center gap-1 select-none">
          <Info size={11} />
          <span>Sistem Tarihi: 16 Temmuz 2026 olarak ayarlanmıştır.</span>
        </div>
      </div>
    </div>
  );
}
