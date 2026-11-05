/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, Lock, ShieldCheck, AlertTriangle, Key, ArrowRight, Info, LogIn } from 'lucide-react';
import { User } from '../types';
import { getDaysDifference, login } from '../utils/libraryHelpers';

interface AuthScreenProps {
  onLogin: (user: User) => void;
}

export default function AuthScreen({ onLogin }: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const foundUser = await login(email.trim(), password);

      if (!foundUser) {
        setError('Geçersiz e-posta adresi veya şifre! Lütfen kontrol edip tekrar deneyin.');
        setIsLoading(false);
        return;
      }

      // Check if user license is expired (relative to today's date)
      const systemToday = new Date().toISOString().split('T')[0];
      const daysRemaining = getDaysDifference(systemToday, foundUser.licenseEndDate);

      if (foundUser.role !== 'Admin' && daysRemaining <= 0) {
        setError(`Süresi Dolan Kullanıcı Engeli: ${foundUser.name} hesabının lisans süresi ${foundUser.licenseEndDate} tarihinde dolmuştur (${Math.abs(daysRemaining)} gün önce). Sisteme girişiniz otomatik olarak engellenmiştir.`);
        setIsLoading(false);
        return;
      }

      onLogin(foundUser);
    } catch (err) {
      setError('Giriş yapılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
    } finally {
      setIsLoading(false);
    }
  };

  const fillAdmin = async () => {
    setEmail('admin@kutuphane.com');
    setPassword('admin');
    setError(null);
    setIsLoading(true);
    try {
      const foundUser = await login('admin@kutuphane.com', 'admin');
      if (foundUser) {
        onLogin(foundUser);
      } else {
        setError('Yönetici hesabı doğrulanamadı. Lütfen tekrar deneyin.');
      }
    } catch (_) {
      setError('Giriş yapılırken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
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
          <div className="mb-5 p-3 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-300 flex gap-2.5 text-xs">
            <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-400" />
            <div className="space-y-1">
              <span className="font-bold">Giriş Hatası</span>
              <p className="leading-relaxed">{error}</p>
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
            disabled={isLoading}
            className="w-full mt-2 py-2.5 bg-primary-600 hover:bg-primary-500 text-white font-semibold rounded-xl shadow-lg transition-all focus:outline-none active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Giriş Yapılıyor...' : 'Sisteme Giriş Yap'}
            {!isLoading && <ArrowRight size={14} />}
          </button>

          <button
            type="button"
            onClick={fillAdmin}
            className="w-full py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-300 font-medium rounded-xl border border-slate-700 hover:border-slate-600 transition-all focus:outline-none active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 text-[11px]"
          >
            <ShieldCheck size={14} className="text-primary-400" />
            Yönetici Hesabı ile Hızlı Giriş
          </button>
        </form>

        <div className="mt-5 text-center text-[10px] text-slate-600 flex items-center justify-center gap-1 select-none">
          <span>Polimersoft tüm hakları saklıdır</span>
        </div>
      </div>
    </div>
  );
}
