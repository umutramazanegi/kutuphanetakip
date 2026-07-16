/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BarChart3, FileText, Download, Users, TrendingUp, AlertCircle, Search, Calendar, ShieldCheck 
} from 'lucide-react';
import { Book, Member, Borrow, SystemLog } from '../types';
import { formatCurrency, formatDate } from '../utils/libraryHelpers';

interface ReportingProps {
  books: Book[];
  members: Member[];
  borrows: Borrow[];
  logs: SystemLog[];
  showLogs?: boolean;
}

export default function Reporting({ books, members, borrows, logs, showLogs = false }: ReportingProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [logFilter, setLogFilter] = useState('All');

  // 1. Most Borrowed Books leaderboard
  const bookBorrowCounts: Record<string, { title: string; count: number; category: string }> = {};
  borrows.forEach(b => {
    if (!bookBorrowCounts[b.bookId]) {
      bookBorrowCounts[b.bookId] = { title: b.bookTitle, count: 0, category: '' };
      const originalBook = books.find(book => book.id === b.bookId);
      if (originalBook) {
        bookBorrowCounts[b.bookId].category = originalBook.category;
      }
    }
    bookBorrowCounts[b.bookId].count += 1;
  });

  const popularBooks = Object.values(bookBorrowCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // 2. Active Reader Leaderboard
  const memberBorrowCounts: Record<string, { name: string; count: number; email: string }> = {};
  borrows.forEach(b => {
    if (!memberBorrowCounts[b.memberId]) {
      memberBorrowCounts[b.memberId] = { name: b.memberName, count: 0, email: '' };
      const originalMember = members.find(m => m.id === b.memberId);
      if (originalMember) {
        memberBorrowCounts[b.memberId].email = originalMember.email;
      }
    }
    memberBorrowCounts[b.memberId].count += 1;
  });

  const topReaders = Object.values(memberBorrowCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // 3. Fines Summary
  const activeFines = borrows.filter(b => b.returnDate === null && b.fine > 0);
  const totalFineTL = activeFines.reduce((sum, b) => sum + b.fine, 0);

  // Export to CSV Generator Helper
  const exportToCSV = (type: 'books' | 'transactions') => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = '';

    if (type === 'books') {
      headers = ['Kitap ID', 'Kitap Adı', 'Yazar', 'Kategori', 'ISBN', 'Raf', 'Mevcut Stok', 'Toplam Stok'];
      rows = books.map(b => [
        b.id,
        b.title,
        b.author,
        b.category,
        b.isbn,
        b.shelf,
        b.availableStock.toString(),
        b.totalStock.toString()
      ]);
      filename = 'Kutuphane_Kitap_Envanteri.csv';
    } else {
      headers = ['İşlem ID', 'Kitap Adı', 'Üye Adı', 'Veriliş Tarihi', 'Son Teslim Tarihi', 'İade Tarihi', 'Durum', 'Ceza (TL)'];
      rows = borrows.map(b => [
        b.id,
        b.bookTitle,
        b.memberName,
        b.borrowDate,
        b.dueDate,
        b.returnDate || 'Teslim Edilmedi',
        b.returnDate ? 'İade Edildi' : b.status === 'Delayed' ? 'Gecikmeli' : 'Aktif',
        b.fine.toString()
      ]);
      filename = 'Kutuphane_Odunc_Islemleri.csv';
    }

    // Convert arrays to UTF-8 CSV with BOM for Turkish excel compatibility
    const csvContent = "\uFEFF" + [headers.join(';'), ...rows.map(r => r.map(cell => `"${cell.replace(/"/g, '""')}"`).join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter logs
  const filteredLogs = logs.filter(l => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = l.details.toLowerCase().includes(term) || l.action.toLowerCase().includes(term) || l.user.toLowerCase().includes(term);
    const matchesAction = logFilter === 'All' || l.action === logFilter;
    return matchesSearch && matchesAction;
  });

  const logActions = ['All', ...Array.from(new Set(logs.map(l => l.action)))];

  return (
    <div id="reporting-wrapper" className="space-y-6">
      {/* Excel/CSV Export Section */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <BarChart3 size={16} className="text-primary-600" />
            İndirilebilir Excel / CSV Raporları
          </h2>
          <p className="text-xs text-slate-500 mt-1">Verilerinizi çevrimdışı işlemek için anında uyumlu Excel/CSV formatında dışa aktarın.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <button
            onClick={() => exportToCSV('books')}
            className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-primary-600 border border-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Download size={14} /> Kitap Envanterini İndir
          </button>
          <button
            onClick={() => exportToCSV('transactions')}
            className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-primary-600 border border-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Download size={14} /> Ödünç Hareketlerini İndir
          </button>
        </div>
      </div>

      {/* Grid of leaderboards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Leaderboard 1: Popular books */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4 shadow-sm">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-primary-600 font-bold text-xs uppercase tracking-wider">
            <TrendingUp size={16} />
            <span>En Çok Okunan Kitaplar</span>
          </div>

          <div className="space-y-3">
            {popularBooks.length > 0 ? (
              popularBooks.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="w-5 h-5 flex items-center justify-center bg-primary-50 text-primary-600 font-bold rounded-lg text-[10px]">
                      {index + 1}
                    </span>
                    <span className="font-semibold text-slate-800 truncate">{item.title}</span>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-full">
                    {item.count} Okuma
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">Henüz okuma hareketi bulunmuyor</p>
            )}
          </div>
        </div>

        {/* Leaderboard 2: Top readers */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4 shadow-sm">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-primary-600 font-bold text-xs uppercase tracking-wider">
            <Users size={16} />
            <span>En Aktif Üyeler</span>
          </div>

          <div className="space-y-3">
            {topReaders.length > 0 ? (
              topReaders.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="w-5 h-5 flex items-center justify-center bg-primary-50 text-primary-600 font-bold rounded-lg text-[10px]">
                      {index + 1}
                    </span>
                    <span className="font-semibold text-slate-800 truncate">{item.name}</span>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 bg-teal-50 text-teal-700 border border-teal-100 rounded-full">
                    {item.count} Kitap
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">Henüz aktif üye hareketi bulunmuyor</p>
            )}
          </div>
        </div>

        {/* Audit 3: Fines and debts */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4 shadow-sm">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-rose-600 font-bold text-xs uppercase tracking-wider">
            <AlertCircle size={16} />
            <span>Aktif Borç & Cezalı Üyeler</span>
          </div>

          <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
            {activeFines.length > 0 ? (
              activeFines.map((item, index) => (
                <div key={index} className="flex flex-col gap-1.5 p-2.5 bg-rose-50/50 border border-rose-100 rounded-xl text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">{item.memberName}</span>
                    <span className="font-bold text-rose-600">{formatCurrency(item.fine)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>Kitap: {item.bookTitle}</span>
                    <span>Gecikme: {Math.round(item.fine / 5)} gün</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-10 text-slate-400">
                <ShieldCheck size={28} className="text-emerald-500 mb-2" />
                <p className="text-[11px] font-semibold text-slate-600">Ceza Borcu Temiz</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Logs section */}
      {showLogs && (
        <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3 justify-between sm:items-center pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <FileText size={16} className="text-slate-400" />
              Otomasyon Sistem İşlem Günlüğü (Audit Logs)
            </h3>
            
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <input
                type="text"
                placeholder="Log Arama..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-100 border-none rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
              <select
                value={logFilter}
                onChange={(e) => setLogFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-100 border-none rounded-lg text-xs text-slate-600 cursor-pointer"
              >
                {logActions.map(action => (
                  <option key={action} value={action}>
                    {action === 'All' ? 'Tüm İşlemler' : action}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Logs visual list */}
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {filteredLogs.map(log => (
              <div key={log.id} className="flex flex-col sm:flex-row justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs font-mono gap-1 sm:gap-4 hover:border-primary-200 hover:bg-white transition-colors text-slate-700">
                <div className="flex flex-col sm:flex-row gap-1 sm:gap-3 items-start">
                  <span className="text-primary-600 shrink-0 font-semibold">[{log.timestamp}]</span>
                  <span className="px-1.5 py-0.5 bg-slate-200/60 rounded text-[10px] text-primary-700 font-bold uppercase tracking-wider shrink-0">
                    {log.action}
                  </span>
                  <span className="text-slate-600">{log.details}</span>
                </div>
                <div className="text-slate-400 text-right shrink-0">
                  Yapan: {log.user}
                </div>
              </div>
            ))}

            {filteredLogs.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8">Arama kriterlerinize uyan işlem kaydı bulunamadı.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
