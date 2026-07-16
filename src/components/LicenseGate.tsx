/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Key, ShieldCheck, HelpCircle, Copy, Check, Terminal, FileText, AlertTriangle } from 'lucide-react';
import { LicenseInfo } from '../types';
import { VALID_LICENSES } from '../utils/libraryHelpers';

interface LicenseGateProps {
  onActivate: (license: LicenseInfo) => void;
}

export default function LicenseGate({ onActivate }: LicenseGateProps) {
  const [keyInput, setKeyInput] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedKey = keyInput.trim();
    if (!trimmedKey) {
      setError('Lütfen bir lisans anahtarı girin.');
      return;
    }

    const matched = VALID_LICENSES[trimmedKey];
    if (matched) {
      const now = new Date();
      const expDate = new Date();
      expDate.setDate(now.getDate() + matched.durationDays);

      const license: LicenseInfo = {
        key: trimmedKey,
        type: matched.type,
        status: 'Active',
        activationDate: now.toISOString().split('T')[0],
        expirationDate: expDate.toISOString().split('T')[0],
        ownerName: ownerName.trim() || matched.owner
      };

      onActivate(license);
    } else {
      setError('Geçersiz lisans anahtarı! Lütfen aşağıdaki geçerli test anahtarlarından birini deneyin.');
    }
  };

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div id="license-gate-container" className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4 selection:bg-teal-500 selection:text-slate-950 font-sans">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(13,148,136,0.08),transparent_50%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(99,102,241,0.08),transparent_50%)] pointer-events-none" />

      <div className="w-full max-w-lg bg-slate-800/60 backdrop-blur-md border border-slate-700/80 rounded-2xl shadow-2xl p-8 relative overflow-hidden z-10">
        {/* Glow Element */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 via-primary-500 to-teal-500 animate-pulse" />

        <div className="flex flex-col items-center mb-6">
          <div className="p-4 bg-teal-500/10 border border-teal-500/30 rounded-2xl mb-4 text-teal-400">
            <ShieldCheck size={48} className="animate-pulse" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-center bg-gradient-to-r from-teal-300 to-primary-200 bg-clip-text text-transparent">
            KÜTÜPHANE OTOMASYON SİSTEMİ
          </h1>
          <p className="text-slate-400 text-sm mt-1">Yazılım Etkinleştirme ve Lisans Doğrulama</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-2.5 text-rose-300 text-sm">
            <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleActivate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Kurum / Lisans Sahibi Adı (Opsiyonel)
            </label>
            <input
              type="text"
              placeholder="Örn: Kadıköy Belediyesi Merkez Kütüphanesi"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl focus:border-teal-500 focus:outline-none text-slate-200 placeholder-slate-500 transition-all text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Yazılım Lisans Anahtarı (License Key)
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl focus:border-teal-500 focus:outline-none text-slate-200 font-mono tracking-wider placeholder-slate-600 transition-all text-sm"
              />
              <Key size={18} className="absolute left-4 top-3 text-slate-500" />
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-3 bg-gradient-to-r from-teal-500 to-primary-600 hover:from-teal-400 hover:to-primary-500 text-white font-medium rounded-xl shadow-lg transition-all focus:outline-none active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
          >
            <ShieldCheck size={18} />
            Sistemi Etkinleştir
          </button>
        </form>

        <div className="mt-8 border-t border-slate-700/50 pt-6">
          <div className="flex items-center gap-2 text-slate-300 font-medium text-xs mb-3 uppercase tracking-wider">
            <Terminal size={14} className="text-primary-400" />
            <span>Sistem Geliştirici Test Anahtarları</span>
          </div>
          <p className="text-slate-400 text-xs mb-4 leading-relaxed">
            Otomasyonu anında tam sürüm test etmek için lütfen aşağıdaki hazır lisans kodlarından birini kopyalayıp yukarıya giriniz:
          </p>

          <div className="space-y-2">
            {Object.entries(VALID_LICENSES).map(([key, info]) => (
              <div
                key={key}
                className="flex items-center justify-between p-2.5 bg-slate-900/60 rounded-lg border border-slate-800 hover:border-slate-700 transition-all text-xs"
              >
                <div className="font-mono text-teal-300 font-bold select-all tracking-wider">
                  {key}
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-primary-500/10 text-primary-300 border border-primary-500/20 rounded font-medium text-[10px]">
                    {info.type} ({info.durationDays} Gün)
                  </span>
                  <button
                    onClick={() => handleCopy(key)}
                    className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 transition-colors"
                    title="Anahtarı kopyala"
                  >
                    {copiedKey === key ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 text-center text-[11px] text-slate-500 flex items-center justify-center gap-1">
          <FileText size={12} />
          <span>Kullanıcı Sözleşmesi ve KVKK Kılavuzu Aktiftir.</span>
        </div>
      </div>
    </div>
  );
}
