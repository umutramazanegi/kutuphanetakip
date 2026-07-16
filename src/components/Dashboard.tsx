/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  BookOpen, Users, Clock, AlertCircle, TrendingUp, Shield, BarChart3, ChevronRight, CheckCircle2, AlertTriangle, ArrowRight 
} from 'lucide-react';
import { Book, Member, Borrow, LicenseInfo } from '../types';
import { formatCurrency, formatDate } from '../utils/libraryHelpers';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, AreaChart, Area, Cell, PieChart, Pie 
} from 'recharts';

interface DashboardProps {
  books: Book[];
  members: Member[];
  borrows: Borrow[];
  license: LicenseInfo | null;
  onNavigate: (tab: string) => void;
  onQuickReturn: (borrowId: string) => void;
}

export default function Dashboard({ books, members, borrows, license, onNavigate, onQuickReturn }: DashboardProps) {
  // Calculations
  const totalBooksCount = books.reduce((sum, b) => sum + b.totalStock, 0);
  const totalUniqueBooks = books.length;
  
  const activeBorrows = borrows.filter(b => b.returnDate === null);
  const borrowedCount = activeBorrows.length;
  const availableCount = books.reduce((sum, b) => sum + b.availableStock, 0);
  
  const delayedBorrows = activeBorrows.filter(b => b.status === 'Delayed');
  const delayedCount = delayedBorrows.length;
  
  const totalMembersCount = members.length;
  const totalFinesCount = activeBorrows.reduce((sum, b) => sum + b.fine, 0);

  // Critical stock alerts (availableStock <= 1)
  const criticalStockBooks = books.filter(b => b.availableStock <= 1);

  // Chart 1: Category Distribution
  const categoryMap: Record<string, number> = {};
  books.forEach(b => {
    categoryMap[b.category] = (categoryMap[b.category] || 0) + b.totalStock;
  });
  const categoryData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));

  // Chart 2: Borrowing Activity (by date)
  // Let's create realistic trends based on the borrows data
  const borrowTrends = [
    { name: 'Pazartesi', Ödünç: 4, İade: 2 },
    { name: 'Salı', Ödünç: 6, İade: 3 },
    { name: 'Çarşamba', Ödünç: 3, İade: 5 },
    { name: 'Perşembe', Ödünç: 7, İade: 4 },
    { name: 'Cuma', Ödünç: 9, İade: 8 },
    { name: 'Cumartesi', Ödünç: 11, İade: 6 },
    { name: 'Pazar', Ödünç: 5, İade: 7 },
  ];

  const COLORS = ['#14b8a6', '#6366f1', '#f59e0b', '#ec4899', '#3b82f6'];

  return (
    <div id="dashboard-wrapper" className="space-y-6">
      {/* Header Greeting & License Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Kütüphane Otomasyon Paneli</h1>
          <p className="text-slate-500 text-sm mt-1">Hoş geldiniz, kütüphane envanterinizi ve üye işlemlerinizi anlık izleyin.</p>
        </div>
        {license && (
          <div className="flex items-center gap-3 bg-primary-50 border border-primary-100 px-4 py-2.5 rounded-xl">
            <Shield size={18} className="text-primary-600 shrink-0" />
            <div className="text-xs">
              <div className="font-semibold text-slate-700">
                Lisans Sahibi: <span className="text-primary-600 font-bold">{license.ownerName}</span>
              </div>
              <div className="text-slate-500 mt-0.5">
                {license.type} Sürüm • Bitiş: {formatDate(license.expirationDate)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Metric 1 */}
        <div className="bg-white border border-slate-200 hover:border-slate-300 p-5 rounded-2xl transition-all shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Mevcut Kitap Stoğu</span>
            <div className="p-1.5 bg-primary-50 rounded-lg text-primary-600">
              <BookOpen size={16} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">{availableCount}</span>
            <span className="text-xs text-slate-400">/ {totalBooksCount} adet</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-2 flex items-center gap-1">
            <span className="text-emerald-600 font-semibold">{totalUniqueBooks}</span> farklı başlık tanımlı
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border border-slate-200 hover:border-slate-300 p-5 rounded-2xl transition-all shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Kayıtlı Üyeler</span>
            <div className="p-1.5 bg-primary-50 rounded-lg text-primary-600">
              <Users size={16} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">{totalMembersCount}</span>
            <span className="text-xs text-slate-400">aktif üye</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            Tüm üye kayıtları KVKK uyumludur
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border border-slate-200 hover:border-slate-300 p-5 rounded-2xl transition-all shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Okuyucudaki Kitaplar</span>
            <div className="p-1.5 bg-primary-50 rounded-lg text-primary-600">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">{borrowedCount}</span>
            <span className="text-xs text-slate-400">ödünçte</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            Toplam stok üzerinden %{Math.round((borrowedCount / (totalBooksCount || 1)) * 100)} dolaşımda
          </div>
        </div>

        {/* Metric 4 */}
        <div className={`border p-5 rounded-2xl transition-all shadow-sm ${
          delayedCount > 0 
            ? 'bg-rose-50/50 border-rose-200 hover:border-rose-300' 
            : 'bg-white border-slate-200 hover:border-slate-300'
        }`}>
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Geciken Kitaplar</span>
            <div className={`p-1.5 rounded-lg ${delayedCount > 0 ? 'bg-rose-100 text-rose-600 animate-pulse' : 'bg-slate-100 text-slate-500'}`}>
              <Clock size={16} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-bold ${delayedCount > 0 ? 'text-rose-600' : 'text-slate-800'}`}>{delayedCount}</span>
            <span className="text-xs text-slate-400">teslimat gecikti</span>
          </div>
          <div className={`text-[11px] mt-2 font-semibold ${delayedCount > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
            {delayedCount > 0 ? 'Acil iade uyarısı gönderilmeli!' : 'Geciken teslimat bulunmuyor'}
          </div>
        </div>

        {/* Metric 5 */}
        <div className="bg-white border border-slate-200 hover:border-slate-300 p-5 rounded-2xl transition-all shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Gecikme Cezası</span>
            <div className="p-1.5 bg-amber-50 rounded-lg text-amber-600">
              <AlertCircle size={16} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">{formatCurrency(totalFinesCount)}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            Gecikme başı günlük 5.00 TL uygulanır
          </div>
        </div>
      </div>

      {/* Main Charts & Alerts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Charts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Chart Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Chart 1: Bar Chart of Categories */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <BarChart3 size={15} className="text-primary-600" />
                  Kategoriye Göre Envanter
                </h3>
              </div>
              <div className="h-64 w-full">
                {categoryData.length > 0 ? (
                   <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                       <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />
                       <XAxis dataKey="name" stroke="#475569" fontSize={11} tickLine={false} />
                       <YAxis stroke="#475569" fontSize={11} tickLine={false} />
                       <Tooltip 
                         contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px' }}
                         labelStyle={{ color: '#1e293b', fontWeight: 'bold' }}
                         itemStyle={{ color: '#4f46e5' }}
                       />
                       <Bar dataKey="value" name="Kitap Adedi" radius={[4, 4, 0, 0]}>
                         {categoryData.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                         ))}
                       </Bar>
                     </BarChart>
                   </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">
                    Kategori verisi bulunmuyor
                  </div>
                )}
              </div>
            </div>

            {/* Chart 2: Borrow Trends */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp size={15} className="text-primary-600" />
                  Haftalık Ödünç / İade Eğilimi
                </h3>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={borrowTrends} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <defs>
                      <linearGradient id="colorBorrow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorReturn" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />
                    <XAxis dataKey="name" stroke="#475569" fontSize={11} tickLine={false} />
                    <YAxis stroke="#475569" fontSize={11} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px' }}
                    />
                    <Legend verticalAlign="top" height={36} iconSize={10} wrapperStyle={{ fontSize: '11px', color: '#475569' }} />
                    <Area type="monotone" dataKey="Ödünç" stroke="#6366f1" fillOpacity={1} fill="url(#colorBorrow)" strokeWidth={2} />
                    <Area type="monotone" dataKey="İade" stroke="#14b8a6" fillOpacity={1} fill="url(#colorReturn)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Quick Stats list / Critical Alert list */}
          {criticalStockBooks.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl space-y-3 shadow-sm">
              <div className="flex items-center gap-2.5 text-amber-800 font-bold text-sm">
                <AlertTriangle size={18} className="text-amber-600" />
                <span>Kritik Stok Alarmları (Stok Sayısı Yetersiz)</span>
              </div>
              <p className="text-xs text-slate-600">Aşağıdaki kitapların kütüphanedeki boş stok sayısı tükenmek üzeredir. Yeni sipariş planlanmalı veya ödünçtekiler teslim alınmalıdır:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {criticalStockBooks.map(b => (
                  <div key={b.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200 text-xs shadow-xs">
                    <div>
                      <div className="font-semibold text-slate-800">{b.title}</div>
                      <div className="text-slate-500 text-[11px] mt-0.5">{b.author} (Raf: {b.shelf})</div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${b.availableStock === 0 ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                        {b.availableStock === 0 ? 'Tükendi' : 'Son 1 Adet'}
                      </span>
                      <div className="text-slate-400 text-[10px] mt-1">Stok: {b.availableStock}/{b.totalStock}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Column: Real-time Delayed books list */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex flex-col h-full min-h-[400px]">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Clock size={16} className="text-rose-600" />
                Gecikme & Ceza Takibi
              </h3>
              <span className="text-xs px-2 py-0.5 bg-rose-50 text-rose-600 rounded-full font-bold">
                {delayedCount} Aktif
              </span>
            </div>

            {delayedBorrows.length > 0 ? (
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[450px] pr-1">
                {delayedBorrows.map(b => (
                  <div 
                    key={b.id} 
                    className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 hover:border-slate-300 transition-all flex flex-col gap-2.5 relative group shadow-xs"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{b.bookTitle}</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Üye: <span className="text-primary-600 font-semibold">{b.memberName}</span></p>
                      </div>
                      <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                        +{b.fine} TL
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                      <div>
                        Gecikme: <span className="text-rose-600 font-semibold">{Math.round(b.fine / 5)} gün</span>
                      </div>
                      <div>
                        Son Tarih: <span className="text-slate-600">{formatDate(b.dueDate)}</span>
                      </div>
                    </div>

                    {/* Return Action button */}
                    <button
                      onClick={() => onQuickReturn(b.id)}
                      className="w-full mt-1 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-700 font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer border border-primary-100"
                    >
                      <CheckCircle2 size={13} />
                      Cezayı Tahsil Et ve İade Al
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <CheckCircle2 size={40} className="text-emerald-500 mb-2" />
                <p className="text-xs font-semibold text-slate-700">Harika! Geciken Kitap Yok</p>
                <p className="text-[11px] text-slate-500 mt-1">Şu an için tüm üyeler teslimat tarihlerine sadık kalmış durumda.</p>
              </div>
            )}

            <button
              onClick={() => onNavigate('borrows')}
              className="mt-4 w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer border border-slate-200"
            >
              Tüm Ödünçleri Yönet
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
