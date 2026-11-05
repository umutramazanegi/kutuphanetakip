/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  BookOpen, Clock, Calendar, ShieldAlert, LogOut, Info, CheckCircle, 
  HelpCircle, UserCheck, Receipt, AlertCircle, ArrowRight
} from 'lucide-react';
import { User, Borrow, Book } from '../types';
import { getDaysDifference, formatDate, formatCurrency } from '../utils/libraryHelpers';

interface CustomerDashboardProps {
  user: User;
  borrows: Borrow[];
  books: Book[];
  onLogout: () => void;
}

export default function CustomerDashboard({ user, borrows, books, onLogout }: CustomerDashboardProps) {
  const SYSTEM_TODAY = new Date().toISOString().split('T')[0];

  // Calculate remaining days
  const daysRemaining = getDaysDifference(SYSTEM_TODAY, user.licenseEndDate);
  const isExpired = daysRemaining <= 0;

  // Filter borrows belonging to this customer (by matching name)
  const customerBorrows = borrows.filter(b => {
    const bName = b.memberName.toLowerCase();
    const uName = user.name.toLowerCase();
    return bName.includes(uName) || uName.includes(bName);
  });

  const activeLoans = customerBorrows.filter(b => b.returnDate === null);
  const returnHistory = customerBorrows.filter(b => b.returnDate !== null);
  
  // Total unpaid fine
  const totalFines = activeLoans.reduce((sum, b) => sum + b.fine, 0);

  const displayTitle = user.panelTitle || 'KÜTÜPHANE ÜYE SİSTEMİ';
  const displaySubtitle = user.panelSubtitle || 'Öğrenci & Müşteri Dijital Paneli';

  return (
    <div id="customer-dashboard-root" className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-primary-500 selection:text-white">
      {/* Top Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 sticky top-0 z-40 shadow-md flex items-center justify-between text-white">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary-500 rounded-lg text-white font-bold text-md leading-none shadow-md shadow-primary-500/10 min-w-9 text-center uppercase">
            {displayTitle.charAt(0) || 'K'}
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight block uppercase">{displayTitle}</span>
            <span className="text-[10px] text-slate-400">{displaySubtitle}</span>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="px-3.5 py-1.5 bg-slate-800 hover:bg-rose-950/40 hover:text-rose-400 border border-slate-700/60 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <LogOut size={13} />
          Çıkış Yap
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-6 space-y-6">
        
        {/* Welcome Hero Banner */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="space-y-1 z-10">
            <span className="px-2 py-0.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-md text-[10px] font-bold uppercase tracking-wider">
              Hoş Geldiniz
            </span>
            <h2 className="text-xl font-black text-slate-800">{user.name}</h2>
            <p className="text-xs text-slate-400 font-mono">Hesap E-postası: {user.email}</p>
          </div>

          {/* Quick License Status Box */}
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl shrink-0 w-full md:w-auto min-w-[200px] z-10">
            <div className="flex items-center gap-2 mb-1.5">
              <UserCheck size={16} className="text-primary-500" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Lisanslı Üyelik</span>
            </div>
            {isExpired ? (
              <div className="text-rose-600 font-bold text-sm">Üyelik Süresi Doldu</div>
            ) : (
              <div>
                <div className="text-lg font-black text-emerald-600 font-mono">{daysRemaining} Gün Kaldı</div>
                <div className="text-[10px] text-slate-400 mt-1">Bitiş: {formatDate(user.licenseEndDate)}</div>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Warning Alert for Expired or Late Books */}
        {activeLoans.some(l => l.status === 'Delayed') && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex gap-3 text-xs text-rose-700 animate-pulse">
            <ShieldAlert size={20} className="shrink-0 text-rose-500 mt-0.5" />
            <div>
              <span className="font-bold text-sm">Gecikmiş İade Uyarısı!</span>
              <p className="mt-0.5 leading-relaxed">
                Üzerinizde iade tarihi geçmiş kitaplar bulunmaktadır. Geciken her gün için sistem tarafından para cezası tahakkuk ettirilmektedir. Lütfen kitapları en kısa sürede teslim ediniz.
              </p>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Üzerimdeki Kitaplar</span>
              <div className="text-2xl font-black text-slate-800 font-mono">{activeLoans.length} Adet</div>
            </div>
            <div className="p-3 bg-primary-50 text-primary-600 rounded-xl">
              <BookOpen size={20} />
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Toplam Ceza Tutarı</span>
              <div className={`text-2xl font-black font-mono ${totalFines > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                {formatCurrency(totalFines)}
              </div>
            </div>
            <div className={`p-3 rounded-xl ${totalFines > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-500'}`}>
              <Receipt size={20} />
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Geçmiş Okuma Oranı</span>
              <div className="text-2xl font-black text-slate-800 font-mono">{returnHistory.length} Kitap</div>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <CheckCircle size={20} />
            </div>
          </div>

        </div>

        {/* Loans Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider">Aktif Ödünç Alınan Kitaplar</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Şu an okumakta olduğunuz ve iade etmeniz gereken kitapların listesi.</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-600">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-3.5">Kitap Adı</th>
                  <th className="px-6 py-3.5">Alış Tarihi</th>
                  <th className="px-6 py-3.5">Son İade Tarihi</th>
                  <th className="px-6 py-3.5">Durum</th>
                  <th className="px-6 py-3.5">Güncel Gecikme Cezası</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {activeLoans.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-slate-400">
                      <CheckCircle size={32} className="mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-600">Üzerinizde ödünç kitap bulunmamaktadır.</p>
                      <p className="text-[10px] text-slate-400 mt-1">Kütüphaneye uğrayarak dilediğiniz kitabı ödünç alabilirsiniz.</p>
                    </td>
                  </tr>
                ) : (
                  activeLoans.map(loan => (
                    <tr key={loan.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-3.5 font-bold text-slate-800">{loan.bookTitle}</td>
                      <td className="px-6 py-3.5 font-mono text-slate-500">{formatDate(loan.borrowDate)}</td>
                      <td className="px-6 py-3.5 font-mono font-bold text-slate-700">{formatDate(loan.dueDate)}</td>
                      <td className="px-6 py-3.5">
                        <span className={`px-2 py-0.5 rounded font-bold text-[9px] ${
                          loan.status === 'Delayed' 
                            ? 'bg-rose-50 text-rose-600 border border-rose-100' 
                            : 'bg-primary-50 text-primary-600 border border-primary-100'
                        }`}>
                          {loan.status === 'Delayed' ? 'Gecikti ⚠️' : 'Devam Ediyor'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-mono font-bold text-slate-800">
                        {loan.fine > 0 ? (
                          <span className="text-rose-600">{formatCurrency(loan.fine)}</span>
                        ) : (
                          <span className="text-slate-400">Yok</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider">İade Edilen Kitap Geçmişi</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Daha önce okuyup kütüphaneye başarıyla teslim ettiğiniz kitapların geçmiş dökümü.</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-600">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-3.5">Kitap Adı</th>
                  <th className="px-6 py-3.5">Alış Tarihi</th>
                  <th className="px-6 py-3.5">İade Ettiğiniz Tarih</th>
                  <th className="px-6 py-3.5">Durum</th>
                  <th className="px-6 py-3.5">Ödenen Ceza</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {returnHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-slate-400">
                      <HelpCircle size={32} className="mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-600">Okuma geçmişiniz henüz boş.</p>
                    </td>
                  </tr>
                ) : (
                  returnHistory.map(loan => (
                    <tr key={loan.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-3.5 font-medium text-slate-700">{loan.bookTitle}</td>
                      <td className="px-6 py-3.5 font-mono text-slate-500">{formatDate(loan.borrowDate)}</td>
                      <td className="px-6 py-3.5 font-mono text-slate-500">{loan.returnDate ? formatDate(loan.returnDate) : '-'}</td>
                      <td className="px-6 py-3.5">
                        <span className="px-2 py-0.5 rounded font-bold text-[9px] bg-emerald-50 text-emerald-600 border border-emerald-100">
                          Teslim Edildi
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-slate-500">
                        {loan.fine > 0 ? formatCurrency(loan.fine) : '0,00 ₺'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Info Box */}
        <div className="p-4 bg-primary-50 border border-primary-100 rounded-2xl flex gap-3 text-xs text-primary-700">
          <Info size={18} className="shrink-0 text-primary-500 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold">Önemli Bilgilendirme</span>
            <p className="leading-relaxed">
              Herhangi bir lisans yenileme, süre uzatma, kitap ödünç alma/iade etme veya ceza ödeme işlemleri için lütfen ana bankodaki <strong>Kütüphane Görevlileriyle</strong> veya sistem yöneticinizle (Admin) iletişime geçiniz. Sistem üzerindeki tüm hareketleriniz loglanmaktadır.
            </p>
          </div>
        </div>

      </main>
      
      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-8 text-center text-[10px] text-slate-400 font-medium">
        v1.2.0 Kütüphane Otomasyon Sistemi © 2026 | Aktif Kullanıcı: {user.name} ({user.role})
      </footer>
    </div>
  );
}
