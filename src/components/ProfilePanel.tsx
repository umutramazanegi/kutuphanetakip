import React, { useState } from 'react';
import { User as UserIcon, Mail, Lock, CheckCircle2, AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';
import { User } from '../types';
import { updateProfile } from '../utils/libraryHelpers';

interface ProfilePanelProps {
  user: User;
  onUpdated: (user: User) => void;
}

export default function ProfilePanel({ user, onUpdated }: ProfilePanelProps) {
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (newPassword && newPassword !== confirmPassword) {
      setError('Yeni şifreler birbiriyle uyuşmuyor.');
      return;
    }
    if (newPassword && newPassword.length < 8) {
      setError('Yeni şifre en az 8 karakter olmalıdır.');
      return;
    }
    setBusy(true);
    const res = await updateProfile({
      name,
      email,
      currentPassword: newPassword ? currentPassword : undefined,
      newPassword: newPassword || undefined,
    });
    setBusy(false);
    if (res.ok && res.user) {
      onUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Hesap bilgileriniz güncellendi.');
    } else {
      setError(res.error || 'Güncelleme başarısız.');
    }
  };

  const input = 'w-full pl-10 pr-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 focus:border-primary-500 focus:bg-white rounded-xl text-sm text-slate-800 outline-none transition-all';

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-5">
          <span className="p-1.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-lg"><UserIcon size={20} /></span>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Hesabım</h2>
            <p className="text-[11px] text-slate-400">Adınızı, e-posta adresinizi ve şifrenizi güncelleyin.</p>
          </div>
        </div>

        {error && <div className="mb-4 flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"><AlertTriangle size={16} className="shrink-0" /><span>{error}</span></div>}
        {success && <div className="mb-4 flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"><CheckCircle2 size={16} className="shrink-0" /><span>{success}</span></div>}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Ad Soyad</label>
            <div className="relative">
              <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={name} onChange={(e) => setName(e.target.value)} className={input} required />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">E-posta (giriş için)</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} required />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck size={15} className="text-primary-500" />
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Şifre Değiştir (opsiyonel)</span>
            </div>
            <div className="space-y-3">
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="password" autoComplete="current-password" placeholder="Mevcut şifre" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={input} />
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="password" autoComplete="new-password" placeholder="Yeni şifre (en az 8 karakter, harf + rakam)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={input} />
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="password" autoComplete="new-password" placeholder="Yeni şifre (tekrar)" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={input} />
              </div>
            </div>
          </div>

          <button disabled={busy} className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm rounded-xl shadow-md transition-all disabled:opacity-60 flex items-center justify-center gap-2">
            {busy ? <><Loader2 size={16} className="animate-spin" /> Kaydediliyor…</> : 'Değişiklikleri Kaydet'}
          </button>
        </form>
      </div>
    </div>
  );
}
