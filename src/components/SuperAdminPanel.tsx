import React, { useEffect, useRef, useState } from 'react';
import {
  Building2, LogOut, Plus, RefreshCw, Download, ShieldCheck, Users, BookOpen,
  CalendarClock, Power, KeyRound, AlertTriangle, Loader2, CheckCircle2, X, Mail,
  MessageCircle, Upload, FileText, Edit3, Trash2, XCircle, Lock, Inbox,
} from 'lucide-react';
import {
  getMe, loginRequest, logout, saGetInstitutions, saExtend, saCreateInstitution,
  saToggle, saResetPassword, fullBackupUrl, getToken, saRestore,
  saGetSiteSettings, saSaveSiteSettings, saGetInstitutionUsers, saUpdateUser, saDeleteUser,
  fetchCaptcha, saGetPath, saSetPath, saGetLicenseRequests, saResolveLicenseRequest,
  changePassword, type LicenseRequestRow,
} from '../utils/libraryHelpers';

const PACKAGE_OPTIONS = [
  { key: 'monthly', label: 'Aylık (30 gün · 3.000 kitap / 500 üye)' },
  { key: 'quarterly', label: '3 Aylık (90 gün · 10.000 / 2.000)' },
  { key: 'semi_annual', label: '6 Aylık (180 gün · 25.000 / 5.000)' },
  { key: 'annual', label: 'Yıllık (365 gün · sınırsız)' },
  { key: 'custom', label: 'Özel gün' },
];

function levelBadge(level: string, daysLeft: number) {
  if (level === 'expired') return { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30', text: `Süresi doldu (${Math.abs(daysLeft)}g)` };
  if (level === 'warning') return { cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30', text: `${daysLeft} gün kaldı` };
  if (level === 'none') return { cls: 'bg-slate-500/15 text-slate-300 border-slate-500/30', text: 'Lisans yok' };
  return { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', text: `${daysLeft} gün kaldı` };
}

export default function SuperAdminPanel() {
  const [checking, setChecking] = useState(true);
  const [isSuper, setIsSuper] = useState(false);
  const [meName, setMeName] = useState('');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [saCode, setSaCode] = useState('');
  const [saNeedsCode, setSaNeedsCode] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [data, setData] = useState<any>({ institutions: [], packages: {} });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({ name: '', email: '', phone: '', adminName: '', adminPassword: '', package: 'trial' });

  // WhatsApp site ayarı
  const [wa, setWa] = useState({ whatsapp_number: '', whatsapp_message: '', whatsapp_enabled: true });
  const [waBusy, setWaBusy] = useState(false);
  // Hakkımızda / İletişim içeriği
  const emptyContent = { aboutTitle: '', aboutText: '', contactTitle: '', contactText: '', contactEmail: '', contactPhone: '', contactAddress: '' };
  const [content, setContent] = useState({ ...emptyContent });
  const [contentBusy, setContentBusy] = useState(false);
  // Kurum kullanıcıları yönetimi
  const [usersByInst, setUsersByInst] = useState<Record<number, any[]>>({});
  const [openInst, setOpenInst] = useState<number | null>(null);
  const [userModal, setUserModal] = useState<any | null>(null);
  const [userBusy, setUserBusy] = useState(false);
  // Tam yedek geri yükleme
  const fileRef = useRef<HTMLInputElement>(null);
  const [restoring, setRestoring] = useState(false);

  // CAPTCHA (bot koruması)
  const [captcha, setCaptcha] = useState<{ id: string; svg: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const loadCaptcha = async () => {
    const c = await fetchCaptcha();
    setCaptcha(c);
    setCaptchaAnswer('');
  };

  // Gizli panel yolu
  const [saPath, setSaPath] = useState('');
  const [pathInput, setPathInput] = useState('');
  const [pathBusy, setPathBusy] = useState(false);
  const [pathMsg, setPathMsg] = useState<string | null>(null);

  // Kendi şifre değiştirme
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Lisans yenileme talepleri
  const [licReqs, setLicReqs] = useState<LicenseRequestRow[]>([]);
  const [licBusy, setLicBusy] = useState<number | null>(null);

  const loadPath = async () => {
    const r = await saGetPath();
    if (r.ok && r.path) {
      setSaPath(r.path);
      setPathInput(r.path);
    }
  };
  const loadLicReqs = async () => {
    const r = await saGetLicenseRequests();
    if (r.ok) setLicReqs(r.requests);
  };

  const load = async () => {
    setLoading(true);
    const res = await saGetInstitutions();
    setLoading(false);
    if (res.ok) setData(res.data);
  };

  const loadSiteSettings = async () => {
    const res = await saGetSiteSettings();
    if (res.ok) {
      setWa({
        whatsapp_number: res.data.whatsapp_number || '',
        whatsapp_message: res.data.whatsapp_message || '',
        whatsapp_enabled: res.data.whatsapp_enabled !== false,
      });
      if (res.data.content) {
        setContent({
          aboutTitle: res.data.content.aboutTitle || '',
          aboutText: res.data.content.aboutText || '',
          contactTitle: res.data.content.contactTitle || '',
          contactText: res.data.content.contactText || '',
          contactEmail: res.data.content.contactEmail || '',
          contactPhone: res.data.content.contactPhone || '',
          contactAddress: res.data.content.contactAddress || '',
        });
      }
    }
  };

  const loadInstUsers = async (id: number) => {
    const res = await saGetInstitutionUsers(id);
    if (res.ok) setUsersByInst((prev) => ({ ...prev, [id]: res.data.users || [] }));
  };

  const toggleInstUsers = async (id: number) => {
    if (openInst === id) { setOpenInst(null); return; }
    setOpenInst(id);
    if (!usersByInst[id]) await loadInstUsers(id);
  };

  const openUserModal = (inst: any, u: any) => {
    setUserModal({ ...u, _instId: inst.id, password: '', _active: (u.active ?? 1) === 1 });
  };

  const saveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userModal) return;
    setUserBusy(true);
    try {
      const r = await saUpdateUser(userModal.id, {
        name: userModal.name,
        email: userModal.email,
        role: userModal.role,
        password: userModal.password,
        active: userModal._active ? 1 : 0,
        licenseDuration: userModal.licenseDuration,
        licenseStartDate: userModal.licenseStartDate,
        licenseEndDate: userModal.licenseEndDate,
      });
      if (!r.ok) { flash(r.data?.error || 'Kullanıcı güncellenemedi'); return; }
      flash('Kullanıcı bilgileri kaydedildi.');
      setUserModal(null);
      await loadInstUsers(userModal._instId);
    } finally {
      setUserBusy(false);
    }
  };

  const deleteUser = async (instId: number, u: any) => {
    const isLast = (usersByInst[instId] || []).filter((x) => x.id !== u.id).length === 0;
    const warning = isLast
      ? `\n\nDİKKAT: Bu kurumun son kullanıcısı. Kullanıcıyla birlikte "${u.email}" kurumu, lisansı ve tüm verileri de kalıcı olarak silinecek.`
      : '';
    if (!window.confirm(`"${u.name}" (${u.email}) kullanıcısı kalıcı olarak silinsin mi? Bu işlem geri alınamaz.${warning}`)) return;
    const r = await saDeleteUser(u.id);
    if (r.ok) {
      flash(r.data?.institutionRemoved ? 'Kullanıcı ve sahipsiz kurum silindi.' : 'Kullanıcı sistemden silindi.');
      await loadInstUsers(instId);
      await load();
    } else {
      flash(r.data?.error || 'Kullanıcı silinemedi.');
    }
  };

  const saveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setContentBusy(true);
    const res = await saSaveSiteSettings({ content });
    setContentBusy(false);
    if (res.ok) {
      flash('Hakkımızda ve iletişim içeriği kaydedildi.');
      if (res.data.content) setContent({
        aboutTitle: res.data.content.aboutTitle || '',
        aboutText: res.data.content.aboutText || '',
        contactTitle: res.data.content.contactTitle || '',
        contactText: res.data.content.contactText || '',
        contactEmail: res.data.content.contactEmail || '',
        contactPhone: res.data.content.contactPhone || '',
        contactAddress: res.data.content.contactAddress || '',
      });
    } else {
      flash('İçerik kaydedilemedi.');
    }
  };

  useEffect(() => {
    (async () => {
      await loadCaptcha();
      const me = await getMe();
      if (me?.user && (me.user.role || '').trim() === 'super_admin') {
        setIsSuper(true);
        setMeName(me.user.name);
        await Promise.all([load(), loadSiteSettings(), loadPath(), loadLicReqs()]);
      }
      setChecking(false);
    })();
  }, []);

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    const res = await loginRequest(loginForm.email, loginForm.password, saCode, captcha?.id, captchaAnswer);
    if (res.twoFactorRequired) {
      setLoggingIn(false);
      setSaNeedsCode(true);
      await loadCaptcha();
      return;
    }
    if (!res.user || (res.user.role || '').trim() !== 'super_admin') {
      setLoggingIn(false);
      setLoginError('Bu hesap süper yönetici değil veya bilgiler hatalı.');
      await loadCaptcha();
      return;
    }
    const me = await getMe();
    if (me?.user) {
      setIsSuper(true);
      setMeName(me.user.name);
      await Promise.all([load(), loadSiteSettings(), loadPath(), loadLicReqs()]);
    }
    setLoggingIn(false);
  };

  const doLogout = async () => {
    await logout();
    setIsSuper(false);
    setMeName('');
    window.location.href = '/giris';
  };

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 3000);
  };

  const savePath = async (e: React.FormEvent) => {
    e.preventDefault();
    setPathBusy(true);
    setPathMsg(null);
    const slug = pathInput.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
    const res = await saSetPath(slug);
    setPathBusy(false);
    if (res.ok && res.data?.path) {
      setSaPath(res.data.path);
      setPathInput(res.data.path);
      setPathMsg(`Panel yolu güncellendi: /${res.data.path}`);
    } else {
      setPathMsg(res.data?.error || 'Yol güncellenemedi.');
    }
  };

  const randomPath = () => {
    const hex = Array.from({ length: 16 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
    setPathInput('yonetim-' + hex);
  };

  const saveOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg(null);
    const res = await changePassword(curPw, newPw);
    setPwBusy(false);
    if (res.ok) {
      setPwMsg({ type: 'ok', text: 'Şifreniz güncellendi.' });
      setCurPw('');
      setNewPw('');
    } else {
      setPwMsg({ type: 'err', text: res.data?.error || 'Şifre güncellenemedi.' });
    }
  };

  const resolveRequest = async (row: LicenseRequestRow, action: 'approve' | 'reject', pkg?: string) => {
    setLicBusy(row.id);
    const res = await saResolveLicenseRequest(row.id, { action, package: pkg || row.package });
    setLicBusy(null);
    if (res.ok) {
      flash(action === 'approve' ? `Talep onaylandı. Yeni bitiş: ${res.data?.endDate || '-'}` : 'Talep reddedildi.');
      await Promise.all([loadLicReqs(), load()]);
    } else {
      flash(res.data?.error || 'İşlem başarısız');
    }
  };

  const onExtend = async (id: number, form: HTMLFormElement) => {
    const fd = new FormData(form);
    const packageKey = String(fd.get('package') || 'monthly');
    const days = Number(fd.get('days') || '') || undefined;
    const res = await saExtend({ institutionId: id, package: packageKey, days });
    if (res.ok) {
      flash(`Lisans güncellendi. Yeni bitiş: ${res.data.endDate}`);
      await load();
    } else flash(res.data?.error || 'İşlem başarısız');
  };

  const onToggle = async (id: number, active: boolean) => {
    const res = await saToggle({ institutionId: id, active: !active });
    if (res.ok) await load();
  };

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateBusy(true);
    try {
      const res = await saCreateInstitution(createForm);
      if (res.ok) {
        flash(`Kurum oluşturuldu. Kod: ${res.data.code}`);
        setShowCreate(false);
        setCreateForm({ name: '', email: '', phone: '', adminName: '', adminPassword: '', package: 'trial' });
        await load();
      } else {
        setCreateError(res.data?.error || 'Kurum oluşturulamadı');
      }
    } catch {
      setCreateError('Sunucuya ulaşılamadı. Lütfen tekrar deneyin.');
    } finally {
      setCreateBusy(false);
    }
  };

  const onResetPw = async (email: string) => {
    const pw = window.prompt(`${email} için yeni şifre (en az 8 karakter, harf + rakam):`);
    if (!pw || pw.length < 8) return;
    const res = await saResetPassword({ email, password: pw });
    flash(res.ok ? 'Şifre güncellendi.' : res.data?.error || 'Şifre güncellenemedi');
  };

  const downloadBackup = async () => {
    const res = await fetch(fullBackupUrl(), { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) return flash('Yedek alınamadı');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kutuphane-full-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = window.confirm(
      'Bu işlem MEVCUT tüm verileri silip yedekteki verilerle değiştirir. Devam etmek istiyor musunuz?'
    );
    if (!ok) {
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setRestoring(true);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await saRestore(json);
      if (res.ok) {
        flash('Yedek geri yüklendi. Sayfa yenileniyor…');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        flash(res.data?.error || 'Geri yükleme başarısız.');
      }
    } catch {
      flash('Dosya okunamadı. Geçerli bir JSON yedeği seçin.');
    } finally {
      setRestoring(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const saveWhatsapp = async (e: React.FormEvent) => {
    e.preventDefault();
    setWaBusy(true);
    const res = await saSaveSiteSettings(wa);
    setWaBusy(false);
    if (res.ok) {
      flash(
        res.data?.resolved?.enabled
          ? 'WhatsApp yönlendirmesi kaydedildi ve aktif.'
          : 'Kaydedildi (numara 10 haneden kısa olduğu için buton gizli).'
      );
    } else {
      flash('Kaydedilemedi.');
    }
  };

  const wrap = (children: React.ReactNode) => (
    <div className="min-h-screen bg-slate-950 text-slate-200" style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}>{children}</div>
  );

  if (checking) {
    return wrap(
      <div className="min-h-screen flex items-center justify-center text-slate-400"><Loader2 className="animate-spin mr-2" size={18} /> Kontrol ediliyor…</div>
    );
  }

  if (!isSuper) {
    return wrap(
      <div className="min-h-screen flex items-center justify-center p-4 relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(37,99,235,0.2),transparent_55%)]" />
        <div className="relative w-full max-w-sm bg-slate-900/70 backdrop-blur border border-slate-800 rounded-2xl p-7 shadow-2xl">
          <div className="flex flex-col items-center mb-6">
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-2xl text-blue-400 mb-3"><ShieldCheck size={34} /></div>
            <h1 className="text-lg font-bold text-white">Süper Admin Girişi</h1>
            <p className="text-xs text-slate-400 mt-1">Yalnızca SaaS yöneticisi erişebilir.</p>
          </div>
          {loginError && <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex gap-2"><AlertTriangle size={14} className="mt-0.5 shrink-0" />{loginError}</div>}
          <form onSubmit={doLogin} className="space-y-3">
            <input className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-blue-500 focus:outline-none" placeholder="E-posta" type="email" required value={loginForm.email} onChange={(e) => setLoginForm((f) => ({ ...f, email: e.target.value }))} />
            <input className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-blue-500 focus:outline-none" placeholder="Şifre" type="password" required value={loginForm.password} onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))} />
            {saNeedsCode && (
              <input
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-blue-500 focus:outline-none text-center tracking-[0.3em] font-mono"
                placeholder="2FA kodu"
                inputMode="numeric"
                maxLength={6}
                value={saCode}
                onChange={(e) => setSaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            )}
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Güvenlik kodu</label>
              <div className="flex items-center gap-2">
                <div className="rounded-lg overflow-hidden border border-slate-800 shrink-0" dangerouslySetInnerHTML={{ __html: captcha?.svg || '' }} />
                <button type="button" onClick={loadCaptcha} aria-label="Kodu yenile" className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-slate-800 transition">
                  <RefreshCw size={16} />
                </button>
              </div>
              <input
                className="mt-2 w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-blue-500 focus:outline-none"
                placeholder="Görseldeki kodu girin"
                type="text"
                required
                autoComplete="off"
                maxLength={8}
                value={captchaAnswer}
                onChange={(e) => setCaptchaAnswer(e.target.value)}
              />
            </div>
            <button disabled={loggingIn} className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm disabled:opacity-50">{loggingIn ? 'Giriş yapılıyor…' : saNeedsCode ? 'Kodu Doğrula' : 'Giriş Yap'}</button>
          </form>
          <a href="/" className="block text-center text-xs text-slate-500 mt-4 hover:text-slate-300">← Anasayfa</a>
        </div>
      </div>
    );
  }

  const insts: any[] = data.institutions || [];
  const total = insts.length;
  const active = insts.filter((i) => i.active).length;
  const expiring = insts.filter((i) => i.level === 'warning' || i.level === 'expired').length;

  return wrap(
    <>
      <header className="border-b border-white/10 bg-slate-900/70 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/polimersoftlogo.png" alt="Polimersoft" className="w-8 h-8 rounded-lg bg-white p-1 object-contain" />
            <div>
              <div className="text-sm font-bold text-white leading-tight">Süper Admin Paneli</div>
              <div className="text-[10px] text-slate-400">Polimersoft Kütüphane SaaS</div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={downloadBackup} className="px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 flex items-center gap-1.5"><Download size={14} /> Tam Yedek</button>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={restoring}
              className="px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 flex items-center gap-1.5 disabled:opacity-60"
            >
              {restoring ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Geri Yükle
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onRestoreFile} />
            <a href="/giris" className="px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 flex items-center">Uygulama</a>
            <button onClick={doLogout} className="px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 flex items-center gap-1.5"><LogOut size={14} /> Çıkış</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 py-8">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white">Kurumlar</h1>
            <p className="text-sm text-slate-400 mt-0.5">Hoş geldiniz, {meName}. {total} kayıtlı kurum.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={load} className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 flex items-center gap-1.5"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Yenile</button>
            <button onClick={() => { setCreateError(null); setShowCreate(true); }} className="px-3 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 flex items-center gap-1.5"><Plus size={14} /> Yeni Kurum</button>
          </div>
        </div>

        {msg && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2"><CheckCircle2 size={16} /> {msg}</div>}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { l: 'Toplam Kurum', v: total, c: 'text-blue-400' },
            { l: 'Aktif', v: active, c: 'text-emerald-400' },
            { l: 'Süresi Yaklaşan/Dolan', v: expiring, c: 'text-amber-400' },
            { l: 'Paket', v: insts.reduce((a, i) => a + i.bookCount, 0).toLocaleString('tr-TR') + ' kitap', c: 'text-slate-200' },
          ].map((s) => (
            <div key={s.l} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-[11px] text-slate-400">{s.l}</div>
              <div className={`text-xl font-extrabold ${s.c}`}>{s.v}</div>
            </div>
          ))}
        </div>

        {/* Panel güvenliği: gizli yol + şifre */}
        <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-5">
          <div className="flex items-center gap-2 mb-1">
            <Lock size={16} className="text-amber-400" />
            <h2 className="text-sm font-bold text-white">Panel Güvenliği</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Bu panelin adresi tahmin edilemez gizli bir yoldur. Adresi değiştirdiğinizde eski adres anında kapanır.
            Adres 5-40 karakter; küçük harf, rakam ve tire içerebilir.
          </p>

          <form onSubmit={savePath} className="grid md:grid-cols-[1fr_auto_auto] gap-2 items-end">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Panel adresi</label>
              <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 px-3 min-h-[44px] text-sm">
                <span className="text-slate-500 select-none">kitap.polimersoft.com/</span>
                <input
                  className="w-full bg-transparent text-slate-200 focus:outline-none ml-1 font-mono"
                  value={pathInput}
                  onChange={(e) => setPathInput(e.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="yonetim-xxxxxxxx"
                />
              </div>
            </div>
            <button type="button" onClick={randomPath} className="px-3 py-2.5 min-h-[44px] rounded-lg text-xs font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10">Rastgele üret</button>
            <button type="submit" disabled={pathBusy} className="px-4 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold text-slate-900 bg-amber-400 hover:bg-amber-300 disabled:opacity-60">{pathBusy ? 'Kaydediliyor…' : 'Yolu Kaydet'}</button>
          </form>
          <p className="text-[11px] text-slate-400 mt-2">Aktif gizli yol: <span className="font-mono text-amber-300">/{saPath}</span></p>
          {pathMsg && <p className="mt-1 text-[11px] text-amber-200">{pathMsg}</p>}

          <form onSubmit={saveOwnPassword} className="mt-5 pt-4 border-t border-white/10 grid md:grid-cols-[1fr_1fr_auto] gap-2 items-end">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Mevcut şifre</label>
              <input type="password" autoComplete="current-password" value={curPw} onChange={(e) => setCurPw(e.target.value)} className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-amber-500" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Yeni şifre (8+ karakter, harf+rakam)</label>
              <input type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-amber-500" />
            </div>
            <button type="submit" disabled={pwBusy || !curPw || newPw.length < 8} className="px-4 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50">{pwBusy ? 'Kaydediliyor…' : 'Şifreyi Değiştir'}</button>
          </form>
          {pwMsg && <p className={`mt-1 text-[11px] ${pwMsg.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>{pwMsg.text}</p>}
        </div>

        <form onSubmit={saveWhatsapp} className="mb-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5">
          <div className="flex items-center gap-2 mb-1">
            <MessageCircle size={16} className="text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Site Ayarları — WhatsApp Yönlendirme</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Anasayfadaki WhatsApp butonuna tıklandığında bu numaraya yönlendirilir. Numara boş veya 10 haneden kısa ise buton gizlenir.
          </p>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Telefon (ülke kodlu, örn. 905551112233)</label>
              <input
                className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                placeholder="905551112233"
                inputMode="numeric"
                value={wa.whatsapp_number}
                onChange={(e) => setWa((w) => ({ ...w, whatsapp_number: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Hazır mesaj</label>
              <input
                className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                placeholder="Merhaba, Polimersoft Kütüphane hakkında bilgi almak istiyorum."
                value={wa.whatsapp_message}
                onChange={(e) => setWa((w) => ({ ...w, whatsapp_message: e.target.value }))}
              />
            </div>
          </div>
          <label className="mt-4 inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              className="w-4 h-4 accent-emerald-500"
              checked={wa.whatsapp_enabled}
              onChange={(e) => setWa((w) => ({ ...w, whatsapp_enabled: e.target.checked }))}
            />
            Anasayfada WhatsApp butonunu göster
          </label>
          <div className="mt-4 flex items-center gap-3">
            <button disabled={waBusy} className="px-4 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold text-slate-900 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60">
              {waBusy ? 'Kaydediliyor…' : 'WhatsApp ayarını kaydet'}
            </button>
            <span className="text-xs text-slate-400">
              {wa.whatsapp_enabled && wa.whatsapp_number.replace(/\D/g, '').length >= 10
                ? '● Buton aktif'
                : wa.whatsapp_number.replace(/\D/g, '').length < 10
                  ? '○ Buton gizli (numara eksik)'
                  : '○ Buton kapalı (onay kutusu işaretsiz)'}
            </span>
          </div>
        </form>

        {/* Hakkımızda / İletişim içeriği */}
        <form onSubmit={saveContent} className="mb-6 rounded-2xl border border-blue-500/30 bg-blue-500/[0.05] p-5">
          <div className="flex items-center gap-2 mb-1">
            <FileText size={16} className="text-blue-400" />
            <h2 className="text-sm font-bold text-white">Site İçeriği — Hakkımızda &amp; İletişim</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">Anasayfadaki “Hakkımızda” ve “İletişim” bölümlerinin metinlerini buradan düzenleyin. Değişiklikler veritabanına kaydedilir.</p>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Hakkımızda — başlık</label>
              <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={content.aboutTitle} onChange={(e) => setContent((c) => ({ ...c, aboutTitle: e.target.value }))} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">İletişim — başlık</label>
              <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={content.contactTitle} onChange={(e) => setContent((c) => ({ ...c, contactTitle: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Hakkımızda — metin</label>
              <textarea rows={4} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={content.aboutText} onChange={(e) => setContent((c) => ({ ...c, aboutText: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">İletişim — açıklama</label>
              <textarea rows={2} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={content.contactText} onChange={(e) => setContent((c) => ({ ...c, contactText: e.target.value }))} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">E-posta</label>
              <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" placeholder="info@polimersoft.com" value={content.contactEmail} onChange={(e) => setContent((c) => ({ ...c, contactEmail: e.target.value }))} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Telefon</label>
              <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" placeholder="+90 555 111 22 33" value={content.contactPhone} onChange={(e) => setContent((c) => ({ ...c, contactPhone: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Adres</label>
              <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={content.contactAddress} onChange={(e) => setContent((c) => ({ ...c, contactAddress: e.target.value }))} />
            </div>
          </div>
          <div className="mt-4">
            <button disabled={contentBusy} className="px-4 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold text-slate-900 bg-blue-500 hover:bg-blue-400 disabled:opacity-60">
              {contentBusy ? 'Kaydediliyor…' : 'Site içeriğini kaydet'}
            </button>
          </div>
        </form>

        {/* Lisans yenileme talepleri */}
        <div className="mb-6 rounded-2xl border border-violet-500/30 bg-violet-500/[0.06] p-5">
          <div className="flex items-center gap-2 mb-1">
            <Inbox size={16} className="text-violet-400" />
            <h2 className="text-sm font-bold text-white">Lisans Yenileme Talepleri</h2>
            <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-200 border border-violet-500/30">
              {licReqs.filter((r) => r.status === 'pending').length} bekleyen
            </span>
            <button onClick={loadLicReqs} className="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 flex items-center gap-1">
              <RefreshCw size={12} /> Yenile
            </button>
          </div>
          <p className="text-xs text-slate-400 mb-4">Kurum kullanıcılarının panelden gönderdiği paket yenileme talepleri. Onayladığınızda seçilen paket kuruma uygulanır.</p>
          {licReqs.length === 0 && <p className="text-xs text-slate-500 py-3">Henüz talep yok.</p>}
          <div className="space-y-2">
            {licReqs.map((r) => {
              const st = r.status === 'pending' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : r.status === 'approved' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 border-rose-500/30';
              const stLabel = r.status === 'pending' ? 'Beklemede' : r.status === 'approved' ? 'Onaylandı' : 'Reddedildi';
              return (
                <div key={r.id} className="rounded-xl border border-white/10 bg-slate-950/40 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white">{r.institution_name || `Kurum #${r.institution_id}`}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{r.institution_code || ''}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${st}`}>{stLabel}</span>
                        <span className="text-[11px] text-blue-300">→ {PACKAGE_OPTIONS.find((p) => p.key === r.package)?.label || r.package}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{r.user_name} · {r.user_email} · {r.created_at}</p>
                      {r.note && <p className="text-[11px] text-slate-300 mt-1 whitespace-pre-line">{r.note}</p>}
                    </div>
                    {r.status === 'pending' && (
                      <div className="flex items-center gap-1.5">
                        <select
                          defaultValue={r.package || 'monthly'}
                          onChange={(e) => { (r as any)._pkg = e.target.value; }}
                          id={`pkg-${r.id}`}
                          className="px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-[11px] text-slate-200 focus:outline-none focus:border-violet-500"
                        >
                          {PACKAGE_OPTIONS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                        </select>
                        <button
                          onClick={() => resolveRequest(r, 'approve', (document.getElementById(`pkg-${r.id}`) as HTMLSelectElement)?.value)}
                          disabled={licBusy === r.id}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 flex items-center gap-1"
                        >
                          <CheckCircle2 size={12} /> Onayla
                        </button>
                        <button
                          onClick={() => resolveRequest(r, 'reject')}
                          disabled={licBusy === r.id}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 disabled:opacity-60 flex items-center gap-1"
                        >
                          <XCircle size={12} /> Reddet
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          {insts.map((i) => {
            const b = levelBadge(i.level, i.daysLeft);
            return (
              <div key={i.id} className={`rounded-2xl border p-5 ${i.active ? 'border-white/10 bg-white/[0.03]' : 'border-rose-500/25 bg-rose-500/[0.05]'}`}>
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Building2 size={16} className="text-blue-400" />
                      <h3 className="text-white font-bold">{i.name}</h3>
                      <span className="text-xs text-slate-400 font-mono">({i.code})</span>
                      {i.active ? <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Aktif</span> : <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">Askıda</span>}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1"><Mail size={12} /> {i.email}</div>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${b.cls}`}>{b.text}</span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-300"><ShieldCheck size={13} className="text-slate-500" /> {i.packageName || 'Lisans yok'}</div>
                  <div className="flex items-center gap-1.5 text-slate-300"><CalendarClock size={13} className="text-slate-500" /> Bitiş: {i.endDate || '—'}</div>
                  <div className="flex items-center gap-1.5 text-slate-300"><BookOpen size={13} className="text-slate-500" /> {i.bookCount}{i.maxBooks != null ? ` / ${i.maxBooks}` : '+'} kitap</div>
                  <div className="flex items-center gap-1.5 text-slate-300"><Users size={13} className="text-slate-500" /> {i.memberCount}{i.maxMembers != null ? ` / ${i.maxMembers}` : '+'} üye</div>
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
                  <form onSubmit={(e) => { e.preventDefault(); onExtend(i.id, e.currentTarget); }} className="flex flex-wrap items-center gap-2">
                    <select name="package" defaultValue="monthly" className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500">
                      {PACKAGE_OPTIONS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                    </select>
                    <input name="days" type="number" min={1} placeholder="Gün (özel)" className="w-24 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500" />
                    <button className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500">Lisansı Uzat</button>
                  </form>
                  <button onClick={() => onResetPw(i.email)} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 flex items-center gap-1.5"><KeyRound size={13} /> Şifre Sıfırla</button>
                  <button onClick={() => onToggle(i.id, i.active)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${i.active ? 'text-rose-300 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20' : 'text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/20'}`}><Power size={13} /> {i.active ? 'Askıya Al' : 'Aktifleştir'}</button>
                  <button onClick={() => toggleInstUsers(i.id)} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 flex items-center gap-1.5"><Users size={13} /> Kullanıcılar {openInst === i.id ? '▲' : '▼'}</button>
                </div>

                {openInst === i.id && (
                  <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/40 overflow-hidden">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead>
                        <tr className="bg-white/5 text-[10px] uppercase tracking-wider text-slate-400">
                          <th className="px-4 py-2">Ad</th>
                          <th className="px-4 py-2">E-posta</th>
                          <th className="px-4 py-2">Rol</th>
                          <th className="px-4 py-2">Durum</th>
                          <th className="px-4 py-2 text-right">İşlem</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {(usersByInst[i.id] || []).map((u) => (
                          <tr key={u.id}>
                            <td className="px-4 py-2 font-semibold text-white">{u.name}</td>
                            <td className="px-4 py-2 font-mono text-[11px]">{u.email}</td>
                            <td className="px-4 py-2">{u.role}</td>
                            <td className="px-4 py-2">
                              {(u.active ?? 1) === 1
                                ? <span className="text-emerald-300">Aktif</span>
                                : <span className="text-rose-300">Pasif</span>}
                            </td>
                            <td className="px-4 py-2 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button onClick={() => openUserModal(i, u)} className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-200 bg-white/5 border border-white/15 hover:bg-white/10 inline-flex items-center gap-1"><Edit3 size={12} /> Düzenle</button>
                                <button onClick={() => deleteUser(i.id, u)} className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 inline-flex items-center gap-1"><Trash2 size={12} /> Sil</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {(usersByInst[i.id] || []).length === 0 && (
                          <tr><td colSpan={5} className="px-4 py-4 text-center text-slate-500">Kullanıcı yok.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
          {insts.length === 0 && !loading && <div className="text-center text-slate-500 py-10">Kurum bulunamadı.</div>}
        </div>
      </main>

      {showCreate && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2"><Building2 size={16} className="text-blue-400" /> Yeni Kurum Ekle</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>
            <form onSubmit={onCreate} className="space-y-3">
              {createError && (
                <div className="flex gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" /><span>{createError}</span>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Kurum adı *</label>
                <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" placeholder="Örn. Merkez Kütüphane" required value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Kurum e-posta *</label>
                  <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" placeholder="kurum@ornek.com" type="email" required value={createForm.email} onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Telefon (opsiyonel)</label>
                  <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" placeholder="05xx xxx xx xx" value={createForm.phone} onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="pt-2 border-t border-white/5">
                <p className="text-[11px] text-slate-500 mb-2">Kurum yöneticisi (giriş hesabı)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Yönetici ad soyad *</label>
                    <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" placeholder="Ad Soyad" required value={createForm.adminName} onChange={(e) => setCreateForm((f) => ({ ...f, adminName: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Yönetici şifresi *</label>
                    <input className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" placeholder="8+ karakter, harf + rakam" required value={createForm.adminPassword} onChange={(e) => setCreateForm((f) => ({ ...f, adminPassword: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Lisans paketi</label>
                <select className="w-full px-3 py-2 min-h-[44px] bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={createForm.package} onChange={(e) => setCreateForm((f) => ({ ...f, package: e.target.value }))}>
                  <option value="trial">Deneme (7 gün)</option>
                  {PACKAGE_OPTIONS.filter((p) => p.key !== 'custom').map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-300 bg-white/5 border border-white/15 hover:bg-white/10">İptal</button>
                <button type="submit" disabled={createBusy} className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60 flex items-center gap-2">
                  {createBusy ? <><Loader2 size={15} className="animate-spin" /> Oluşturuluyor…</> : <>Kurum Oluştur</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {userModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2"><Users size={16} className="text-blue-400" /> Kullanıcıyı Düzenle</h3>
              <button onClick={() => setUserModal(null)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>
            <form onSubmit={saveUser} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Ad Soyad</label>
                <input required className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={userModal.name} onChange={(e) => setUserModal((m: any) => ({ ...m, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">E-posta</label>
                <input required type="email" className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={userModal.email} onChange={(e) => setUserModal((m: any) => ({ ...m, email: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Rol</label>
                  <select className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={userModal.role} onChange={(e) => setUserModal((m: any) => ({ ...m, role: e.target.value }))}>
                    <option value="Admin">Admin</option>
                    <option value="Görevli">Görevli</option>
                    <option value="Müşteri">Müşteri</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Durum</label>
                  <label className="flex items-center gap-2 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200">
                    <input type="checkbox" className="w-4 h-4 accent-emerald-500" checked={!!userModal._active} onChange={(e) => setUserModal((m: any) => ({ ...m, _active: e.target.checked }))} />
                    Aktif
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Yeni şifre (değişmeyecekse boş bırakın)</label>
                <input type="text" autoComplete="new-password" className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" placeholder="••••••••" value={userModal.password} onChange={(e) => setUserModal((m: any) => ({ ...m, password: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Lisans bitiş</label>
                  <input className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={userModal.licenseEndDate || ''} onChange={(e) => setUserModal((m: any) => ({ ...m, licenseEndDate: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Lisans süresi</label>
                  <input className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500" value={userModal.licenseDuration || ''} onChange={(e) => setUserModal((m: any) => ({ ...m, licenseDuration: e.target.value }))} />
                </div>
              </div>
              <p className="text-[11px] text-slate-500">Not: Kurumun genel erişimi “Lisansı Uzat” ile belirlenir. Buradaki tarih kullanıcı kaydında görünen bilgidir.</p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setUserModal(null)} className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-300 bg-white/5 border border-white/15 hover:bg-white/10">İptal</button>
                <button disabled={userBusy} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60">{userBusy ? 'Kaydediliyor…' : 'Kaydet'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
