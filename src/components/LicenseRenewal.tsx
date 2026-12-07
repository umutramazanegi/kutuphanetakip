import React, { useEffect, useState } from 'react';
import { CalendarClock, Send, CheckCircle2, AlertTriangle, Loader2, RefreshCw, Clock, Mail } from 'lucide-react';
import { submitLicenseRequest, getMyLicenseRequests, type LicenseRequestRow } from '../utils/libraryHelpers';

const PACKAGE_OPTIONS = [
  { key: 'monthly', label: 'Aylık (30 gün · 3.000 kitap / 500 üye)' },
  { key: 'quarterly', label: '3 Aylık (90 gün · 10.000 / 2.000)' },
  { key: 'semi_annual', label: '6 Aylık (180 gün · 25.000 / 5.000)' },
  { key: 'annual', label: 'Yıllık (365 gün · sınırsız)' },
];

const PACKAGE_LABEL: Record<string, string> = {
  trial: 'Deneme',
  monthly: 'Aylık',
  quarterly: '3 Aylık',
  semi_annual: '6 Aylık',
  annual: 'Yıllık',
  custom: 'Özel',
};

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Beklemede', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  approved: { label: 'Onaylandı', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rejected: { label: 'Reddedildi', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function LicenseRenewal({
  institutionCode,
  licenseStatus,
  onSubmitted,
}: {
  institutionCode?: string;
  licenseStatus: any;
  onSubmitted?: () => void;
}) {
  const [pkg, setPkg] = useState('monthly');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [requests, setRequests] = useState<LicenseRequestRow[]>([]);
  const [loadingReq, setLoadingReq] = useState(true);

  const loadRequests = async () => {
    setLoadingReq(true);
    const res = await getMyLicenseRequests();
    if (res.ok) setRequests(res.requests);
    setLoadingReq(false);
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await submitLicenseRequest({ package: pkg, note });
    setBusy(false);
    if (res.ok) {
      setMsg({ type: 'ok', text: 'Talebiniz alındı. Ekibimiz en kısa sürede sizinle iletişime geçecek.' });
      setNote('');
      await loadRequests();
      onSubmitted?.();
    } else {
      setMsg({ type: 'err', text: res.data?.error || 'Talep gönderilemedi. Lütfen tekrar deneyin.' });
    }
  };

  const daysLeft = licenseStatus?.daysLeft;
  const expired = licenseStatus?.expired === true;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Durum */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-5">
          <span className="p-1.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-lg"><CalendarClock size={20} /></span>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Lisans Durumu</h2>
            <p className="text-[11px] text-slate-400">Mevcut paketiniz ve kalan süreniz.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Paket</div>
            <div className="text-lg font-black text-slate-800 mt-1">{PACKAGE_LABEL[licenseStatus?.active?.package || licenseStatus?.license?.package || ''] || '—'}</div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Bitiş Tarihi</div>
            <div className="text-lg font-black text-slate-800 mt-1 font-mono">{licenseStatus?.license?.end_date || '—'}</div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Kalan Gün</div>
            <div className={`text-lg font-black mt-1 ${expired ? 'text-rose-600' : daysLeft <= 5 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {typeof daysLeft === 'number' ? (expired ? 'Süresi doldu' : `${daysLeft} gün`) : '—'}
            </div>
          </div>
        </div>
        {institutionCode && (
          <p className="text-[11px] text-slate-400 mt-3">Kurum Kodu: <span className="font-mono text-slate-600">{institutionCode}</span></p>
        )}
      </div>

      {/* Talep formu */}
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-5">
          <span className="p-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg"><Send size={18} /></span>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Paket Yenileme Talebi</h2>
            <p className="text-[11px] text-slate-400">Talebiniz yönetici panelindeki süper yöneticiye iletilir.</p>
          </div>
        </div>

        {msg && (
          <div className={`mb-4 flex gap-2 rounded-xl border p-3 text-xs ${msg.type === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
            {msg.type === 'ok' ? <CheckCircle2 size={16} className="shrink-0" /> : <AlertTriangle size={16} className="shrink-0" />}
            <span>{msg.text}</span>
          </div>
        )}

        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Talep edilen paket</label>
        <select
          value={pkg}
          onChange={(e) => setPkg(e.target.value)}
          className="w-full px-3 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 outline-none focus:border-primary-500 focus:bg-white transition-all"
        >
          {PACKAGE_OPTIONS.map((p) => (
            <option key={p.key} value={p.key}>{p.label}</option>
          ))}
        </select>

        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 mt-4">Notunuz (opsiyonel)</label>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Örn. 6 aylık pakete geçmek istiyoruz, fatura bilgileri güncellenecek."
          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 outline-none focus:border-primary-500 focus:bg-white transition-all resize-none"
        />

        <button
          type="submit"
          disabled={busy}
          className="mt-4 w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm rounded-xl shadow-md transition-all disabled:opacity-60"
        >
          {busy ? <><Loader2 size={16} className="animate-spin" /> Gönderiliyor…</> : <><Send size={15} /> Yenileme Talebi Gönder</>}
        </button>
      </form>

      {/* Geçmiş talepler */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider">Taleplerim</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Gönderdiğiniz yenileme taleplerinin durumu.</p>
          </div>
          <button onClick={loadRequests} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 flex items-center gap-1.5">
            <RefreshCw size={13} className={loadingReq ? 'animate-spin' : ''} /> Yenile
          </button>
        </div>
        <div className="divide-y divide-slate-50">
          {requests.length === 0 && !loadingReq && (
            <div className="p-8 text-center text-xs text-slate-400">
              <Clock size={24} className="mx-auto text-slate-300 mb-2" />
              Henüz bir talep göndermediniz.
            </div>
          )}
          {requests.map((r) => {
            const meta = STATUS_META[r.status] || STATUS_META.pending;
            return (
              <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-800">{PACKAGE_LABEL[r.package || ''] || r.package}</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${meta.cls}`}>{meta.label}</span>
                  </div>
                  {r.note && <p className="text-[11px] text-slate-500 mt-1 max-w-lg">{r.note}</p>}
                  <p className="text-[10px] text-slate-400 mt-1">{r.created_at}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2 text-[11px] text-slate-400">
        <Mail size={13} /> Acil durumlar için: <a href="mailto:info@polimersoft.com" className="text-primary-600 hover:underline">info@polimersoft.com</a>
      </div>
    </div>
  );
}
