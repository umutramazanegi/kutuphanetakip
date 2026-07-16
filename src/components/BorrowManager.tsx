/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Plus, Search, ArrowRight, CheckCircle2, AlertTriangle, Clock, Calendar, Check, X, BookOpen, Users, DollarSign 
} from 'lucide-react';
import { Book, Member, Borrow } from '../types';
import { formatCurrency, formatDate } from '../utils/libraryHelpers';

interface BorrowManagerProps {
  borrows: Borrow[];
  books: Book[];
  members: Member[];
  onBorrow: (bookId: string, memberId: string, dueDate: string) => void;
  onReturn: (borrowId: string) => void;
}

export default function BorrowManager({ borrows, books, members, onBorrow, onReturn }: BorrowManagerProps) {
  // Navigation inside tab
  const [activeTab, setActiveTab] = useState<'list' | 'new'>('list');
  
  // Filtering & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Delayed' | 'Returned'>('All');

  // Form states
  const [selectedBookId, setSelectedBookId] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  
  // Set default due date to 14 days in the future
  const getDefaultDueDate = () => {
    const today = new Date();
    today.setDate(today.getDate() + 14);
    return today.toISOString().split('T')[0];
  };
  const [dueDate, setDueDate] = useState(getDefaultDueDate());

  // Books with available stock for select
  const availableBooks = books.filter(b => b.availableStock > 0);
  
  // Active members who are not suspended for select
  const activeMembers = members.filter(m => m.status === 'Active');

  const handleBorrowSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedBookId || !selectedMemberId || !dueDate) {
      setFormError('Lütfen tüm alanları doldurun.');
      return;
    }

    // Safety check member status again
    const member = members.find(m => m.id === selectedMemberId);
    if (!member || member.status === 'Suspended') {
      setFormError('Seçilen üyenin hesabı askıdadır! Askıdaki üyelere kitap ödünç verilemez.');
      return;
    }

    // Safety check stock
    const book = books.find(b => b.id === selectedBookId);
    if (!book || book.availableStock <= 0) {
      setFormError('Seçilen kitabın mevcut stoğu kalmamıştır!');
      return;
    }

    setFormError(null);
    onBorrow(selectedBookId, selectedMemberId, dueDate);
    
    // Reset states
    setSelectedBookId('');
    setSelectedMemberId('');
    setDueDate(getDefaultDueDate());
    setActiveTab('list');
  };

  // Filter borrows
  const filteredBorrows = borrows.filter(b => {
    const matchesSearch = 
      b.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.memberName.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesStatus = true;
    if (statusFilter === 'Active') matchesStatus = b.returnDate === null && b.status !== 'Delayed';
    else if (statusFilter === 'Delayed') matchesStatus = b.status === 'Delayed';
    else if (statusFilter === 'Returned') matchesStatus = b.returnDate !== null;

    return matchesSearch && matchesStatus;
  });

  return (
    <div id="borrow-manager-wrapper" className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex border-b border-slate-200 pb-1 gap-2">
        <button
          onClick={() => {
            setFormError(null);
            setActiveTab('list');
          }}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
            activeTab === 'list' 
              ? 'bg-primary-50 text-primary-700 border border-primary-100' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Ödünç Kayıtları
        </button>
        <button
          onClick={() => {
            setFormError(null);
            setActiveTab('new');
          }}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
            activeTab === 'new' 
              ? 'bg-primary-50 text-primary-700 border border-primary-100' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Yeni Kitap Ödünç Ver
        </button>
      </div>

      {activeTab === 'list' ? (
        <div className="space-y-4">
          {/* Controls */}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="relative flex-1 w-full max-w-md">
              <Search size={18} className="absolute left-3.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Kitap veya Üye Adı ile Kayıt Ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm outline-none focus:ring-2 focus:ring-primary-500 text-slate-800"
              />
            </div>

            {/* Status Select filter */}
            <div className="flex gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              {(['All', 'Active', 'Delayed', 'Returned'] as const).map(filter => (
                <button
                  key={filter}
                  onClick={() => setStatusFilter(filter)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    statusFilter === filter
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  {filter === 'All' ? 'Tümü' : filter === 'Active' ? 'Ödünçte' : filter === 'Delayed' ? 'Gecikenler' : 'Teslim Edilenler'}
                </button>
              ))}
            </div>
          </div>

          {/* Records Table or Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBorrows.map(b => (
              <div 
                key={b.id} 
                className={`p-4 bg-white rounded-2xl border transition-all flex flex-col justify-between gap-4 shadow-sm hover:shadow-md ${
                  b.returnDate !== null 
                    ? 'border-slate-100 opacity-60 bg-slate-50' 
                    : b.status === 'Delayed'
                    ? 'border-rose-200 bg-rose-50/20'
                    : 'border-slate-200 hover:border-primary-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        b.returnDate !== null 
                          ? 'bg-slate-100 text-slate-500' 
                          : b.status === 'Delayed'
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : 'bg-primary-50 text-primary-700 border border-primary-100'
                      }`}>
                        {b.returnDate !== null ? 'İade Edildi' : b.status === 'Delayed' ? 'Teslim Gecikti' : 'Ödünçte'}
                      </span>
                      {b.fine > 0 && b.returnDate === null && (
                        <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-200 rounded text-[10px] font-bold animate-pulse">
                          Ceza Birikti
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 line-clamp-1">{b.bookTitle}</h3>
                    <p className="text-xs text-slate-500">Ödünç Alan: <span className="text-primary-600 font-bold">{b.memberName}</span></p>
                  </div>

                  {b.returnDate === null && (
                    <button
                      onClick={() => onReturn(b.id)}
                      className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white text-[11px] font-bold rounded-lg transition-all cursor-pointer shadow-sm flex items-center gap-1 active:scale-95"
                    >
                      <CheckCircle2 size={13} />
                      İade Al
                    </button>
                  )}
                </div>

                {/* Timeline */}
                <div className="grid grid-cols-3 gap-2 py-2.5 bg-slate-50 rounded-xl border border-slate-100 text-[10px] text-slate-500 text-center">
                  <div>
                    <div className="text-slate-400">Veriliş Tarihi</div>
                    <div className="font-semibold text-slate-700 mt-0.5">{formatDate(b.borrowDate)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Son İade Tarihi</div>
                    <div className="font-semibold text-slate-700 mt-0.5">{formatDate(b.dueDate)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">İade Edilen Tarih</div>
                    <div className="font-semibold text-slate-700 mt-0.5">
                      {b.returnDate ? formatDate(b.returnDate) : '-'}
                    </div>
                  </div>
                </div>

                {/* Overdue / Fine Status */}
                {b.returnDate === null && b.status === 'Delayed' && (
                  <div className="flex items-center justify-between p-2.5 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700">
                    <span className="flex items-center gap-1.5 font-medium">
                      <AlertTriangle size={14} className="text-rose-500 animate-bounce" />
                      Gecikme Süresi: {Math.round(b.fine / 5)} gün
                    </span>
                    <span className="font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                      Cezalı Borç: {formatCurrency(b.fine)}
                    </span>
                  </div>
                )}
              </div>
            ))}

            {filteredBorrows.length === 0 && (
              <div className="col-span-full py-16 flex flex-col items-center justify-center text-slate-400">
                <Clock size={48} className="text-slate-300 mb-3" />
                <p className="text-sm font-semibold text-slate-600">Ödünç Kaydı Bulunmuyor</p>
                <p className="text-xs text-slate-400 mt-1">Belirttiğiniz filtreye uygun ödünç/teslim kaydı bulunamadı.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* New Borrow Form */
        <div className="bg-white border border-slate-200 p-6 rounded-2xl max-w-2xl mx-auto space-y-6 shadow-sm">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <BookOpen size={20} className="text-primary-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Ödünç Verme Sihirbazı</h2>
          </div>

          <form onSubmit={handleBorrowSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 text-xs text-rose-700 animate-fade-in">
                <AlertTriangle size={16} className="shrink-0 text-rose-500" />
                <span>{formError}</span>
              </div>
            )}
            {/* Book Selection */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
                <BookOpen size={14} className="text-primary-600" />
                Ödünç Verilecek Kitap Seçimi *
              </label>
              <select
                required
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 text-xs text-slate-700 cursor-pointer appearance-none"
              >
                <option value="">-- Kitap Seçin (Sadece Mevcut Stokta Olanlar) --</option>
                {availableBooks.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.title} - Yazar: {b.author} (Mevcut Stok: {b.availableStock} adet, Raf: {b.shelf})
                  </option>
                ))}
              </select>
              {availableBooks.length === 0 && (
                <p className="text-[11px] text-rose-500 mt-1">Kütüphanede ödünç verilebilecek (mümkün stoklu) kitap kalmamıştır!</p>
              )}
            </div>

            {/* Member Selection */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
                <Users size={14} className="text-primary-600" />
                Ödünç Alacak Üye Seçimi *
              </label>
              <select
                required
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 text-xs text-slate-700 cursor-pointer appearance-none"
              >
                <option value="">-- Üye Seçin (Sadece Aktif Durumdakiler) --</option>
                {activeMembers.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.surname} - TC: {m.tcNo} (Durum: Aktif)
                  </option>
                ))}
              </select>
              {activeMembers.length === 0 && (
                <p className="text-[11px] text-rose-500 mt-1">Sistemde kayıtlı veya aktif durumda üye bulunmuyor.</p>
              )}
            </div>

            {/* Return Deadline Date */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
                <Calendar size={14} className="text-primary-600" />
                Son Teslim İade Tarihi *
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 text-xs text-slate-700 font-mono"
              />
              <p className="text-[10px] text-slate-400 mt-1">Otomatik olarak bugünden itibaren 14 günlük standart süre atanmıştır. Dilerseniz değiştirebilirsiniz.</p>
            </div>

            <div className="pt-4 flex gap-3 justify-end border-t border-slate-100 mt-6">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                İptal Et
              </button>
              <button
                type="submit"
                disabled={!selectedBookId || !selectedMemberId}
                className={`px-5 py-2 text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center gap-1 cursor-pointer ${
                  (!selectedBookId || !selectedMemberId) 
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                    : 'bg-primary-600 hover:bg-primary-700'
                }`}
              >
                <Check size={14} />
                Ödünç İşlemini Tamamla
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
