/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Plus, Search, ArrowRight, CheckCircle2, AlertTriangle, Clock, Calendar, Check, X, BookOpen, Users, DollarSign,
  Trash2, Edit2, FileSpreadsheet, Square, CheckSquare, List, LayoutGrid
} from 'lucide-react';
import { Book, Member, Borrow } from '../types';
import { formatCurrency, formatDate, getDaysDifference } from '../utils/libraryHelpers';
import { exportExcelStyled } from '../utils/excelExport';

interface BorrowManagerProps {
  borrows: Borrow[];
  books: Book[];
  members: Member[];
  onBorrow: (bookId: string, memberId: string, dueDate: string) => void;
  onReturn: (borrowId: string) => void;
  onEditBorrow: (updatedBorrow: Borrow) => void;
  onDeleteBorrows: (borrowIds: string[]) => void;
}

export default function BorrowManager({ 
  borrows, 
  books, 
  members, 
  onBorrow, 
  onReturn,
  onEditBorrow,
  onDeleteBorrows
}: BorrowManagerProps) {
  // Navigation inside tab
  const [activeTab, setActiveTab] = useState<'list' | 'new'>('list');
  
  // View Toggle: 'table' or 'grid'
  const [viewType, setViewType] = useState<'table' | 'grid'>('table');

  // Selection states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Filtering & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Delayed' | 'Returned'>('All');

  // Form states
  const [selectedBookId, setSelectedBookId] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  
  // Editing states
  const [editingBorrow, setEditingBorrow] = useState<Borrow | null>(null);
  const [editBookId, setEditBookId] = useState('');
  const [editMemberId, setEditMemberId] = useState('');
  const [editBorrowDate, setEditBorrowDate] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editReturnDate, setEditReturnDate] = useState('');
  const [editStatus, setEditStatus] = useState<'Active' | 'Returned' | 'Delayed'>('Active');
  const [editFine, setEditFine] = useState(0);

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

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

  // Bulk Selection Handlers
  const isAllSelected = filteredBorrows.length > 0 && filteredBorrows.every(b => selectedIds.includes(b.id));
  
  const handleSelectAllToggle = () => {
    if (isAllSelected) {
      setSelectedIds(prev => prev.filter(id => !filteredBorrows.some(b => b.id === id)));
    } else {
      const newSelected = [...selectedIds];
      filteredBorrows.forEach(b => {
        if (!newSelected.includes(b.id)) {
          newSelected.push(b.id);
        }
      });
      setSelectedIds(newSelected);
    }
  };

  const handleSelectToggle = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setShowBulkDeleteConfirm(true);
  };

  const confirmBulkDelete = () => {
    onDeleteBorrows([...selectedIds]);
    setSelectedIds([]);
    setShowBulkDeleteConfirm(false);
  };

  const handleSingleDelete = (id: string) => {
    setDeleteConfirmId(id);
  };

  const confirmSingleDelete = () => {
    if (deleteConfirmId) {
      onDeleteBorrows([deleteConfirmId]);
      setSelectedIds(prev => prev.filter(item => item !== deleteConfirmId));
      setDeleteConfirmId(null);
    }
  };

  // Editing handlers
  const startEdit = (b: Borrow) => {
    setEditingBorrow(b);
    setEditBookId(b.bookId);
    setEditMemberId(b.memberId);
    setEditBorrowDate(b.borrowDate);
    setEditDueDate(b.dueDate);
    setEditReturnDate(b.returnDate || '');
    setEditStatus(b.status);
    setEditFine(b.fine);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBorrow) return;

    const selectedBook = books.find(bk => bk.id === editBookId);
    const selectedMember = members.find(m => m.id === editMemberId);

    const updated: Borrow = {
      ...editingBorrow,
      bookId: editBookId,
      bookTitle: selectedBook ? selectedBook.title : editingBorrow.bookTitle,
      memberId: editMemberId,
      memberName: selectedMember ? `${selectedMember.name} ${selectedMember.surname}` : editingBorrow.memberName,
      borrowDate: editBorrowDate,
      dueDate: editDueDate,
      returnDate: editReturnDate || null,
      status: editReturnDate ? 'Returned' : editStatus,
      fine: Number(editFine)
    };

    onEditBorrow(updated);
    setEditingBorrow(null);
  };

  // Excel Styled export
  const handleExportExcel = () => {
    const headers = [
      'İşlem Kodu',
      'Kitap Adı',
      'Üye Adı',
      'Veriliş Tarihi',
      'Son İade Tarihi',
      'İade Tarihi',
      'Durum',
      'Gecikme Süresi (Gün)',
      'Ceza Tutarı (TL)'
    ];

    const rows = filteredBorrows.map(b => {
      const daysOverdue = b.returnDate === null && b.status === 'Delayed'
        ? Math.max(0, getDaysDifference(b.dueDate, new Date().toISOString().split('T')[0]))
        : 0;

      return [
        b.id,
        b.bookTitle,
        b.memberName,
        formatDate(b.borrowDate),
        formatDate(b.dueDate),
        b.returnDate ? formatDate(b.returnDate) : 'Teslim Edilmedi',
        b.returnDate !== null ? 'İade Edildi' : b.status === 'Delayed' ? 'Gecikmede' : 'Ödünçte',
        daysOverdue > 0 ? `${daysOverdue} Gün` : 'Gecikme Yok',
        b.fine > 0 ? `${b.fine} TL` : 'Ceza Yok'
      ];
    });

    exportExcelStyled(
      'Kitap Ödünç ve İade Kayıtları Raporu',
      headers,
      rows,
      `Odunc_Kayıtları_${new Date().toISOString().split('T')[0]}`
    );
  };

  return (
    <div id="borrow-manager-wrapper" className="space-y-6">
      {/* Tab Switcher & Excel Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => {
              setFormError(null);
              setActiveTab('list');
            }}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
              activeTab === 'list' 
                ? 'bg-primary-50 text-primary-700 border border-primary-100 font-bold' 
                : 'text-slate-500 hover:text-slate-800 font-semibold'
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
                ? 'bg-primary-50 text-primary-700 border border-primary-100 font-bold' 
                : 'text-slate-500 hover:text-slate-800 font-semibold'
            }`}
          >
            Yeni Kitap Ödünç Ver
          </button>
        </div>

        {activeTab === 'list' && (
          <div className="flex items-center gap-2">
            {/* View Type Toggle */}
            <div className="bg-slate-100 p-0.5 rounded-lg flex items-center border border-slate-200">
              <button
                type="button"
                onClick={() => setViewType('table')}
                className={`p-1.5 rounded-md cursor-pointer transition-all ${
                  viewType === 'table' ? 'bg-white shadow-xs text-primary-600' : 'text-slate-500 hover:text-slate-700'
                }`}
                title="Tablo Görünümü"
              >
                <List size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewType('grid')}
                className={`p-1.5 rounded-md cursor-pointer transition-all ${
                  viewType === 'grid' ? 'bg-white shadow-xs text-primary-600' : 'text-slate-500 hover:text-slate-700'
                }`}
                title="Kart Görünümü"
              >
                <LayoutGrid size={15} />
              </button>
            </div>

            {/* Custom Styled Excel Export */}
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg transition-all cursor-pointer shadow-xs flex items-center gap-1.5 active:scale-95"
            >
              <FileSpreadsheet size={14} />
              Excel Indir
            </button>
          </div>
        )}
      </div>

      {activeTab === 'list' ? (
        <div className="space-y-4">
          {/* Controls */}
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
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
            <div className="flex gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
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

          {/* Bulk Selection Actions Info bar */}
          {selectedIds.length > 0 && (
            <div className="bg-primary-50 border border-primary-200 p-3.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-primary-100 rounded-lg text-primary-700">
                  <CheckSquare size={16} />
                </div>
                <p className="text-xs text-primary-800 font-semibold">
                  {selectedIds.length} adet ödünç kaydı seçildi.
                </p>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={handleBulkDelete}
                  className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1 active:scale-95"
                >
                  <Trash2 size={13} />
                  Seçilenleri Sil
                </button>
                <button
                  onClick={() => setSelectedIds([])}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Seçimi Temizle
                </button>
              </div>
            </div>
          )}

          {/* List Display (Table View) */}
          {viewType === 'table' ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] font-semibold uppercase tracking-wider">
                    <th className="px-4 py-3.5 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={handleSelectAllToggle}
                        className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                      />
                    </th>
                    <th className="px-4 py-3.5">Kitap Bilgisi</th>
                    <th className="px-4 py-3.5">Üye Bilgisi</th>
                    <th className="px-4 py-3.5">Veriliş Tarihi</th>
                    <th className="px-4 py-3.5">Son İade Tarihi</th>
                    <th className="px-4 py-3.5">Durum / Gecikme</th>
                    <th className="px-4 py-3.5 text-right pr-6">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {filteredBorrows.map(b => {
                    const isSelected = selectedIds.includes(b.id);
                    return (
                      <tr 
                        key={b.id}
                        className={`hover:bg-slate-50 transition-colors ${
                          isSelected ? 'bg-primary-50/30' : ''
                        } ${b.returnDate !== null ? 'opacity-70' : ''}`}
                      >
                        <td className="px-4 py-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleSelectToggle(b.id)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-800 line-clamp-1">{b.bookTitle}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">İşlem No: {b.id}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-800">{b.memberName}</div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-500">
                          {formatDate(b.borrowDate)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-500">
                          {formatDate(b.dueDate)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-1">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold w-fit ${
                              b.returnDate !== null 
                                ? 'bg-slate-100 text-slate-500' 
                                : b.status === 'Delayed'
                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-primary-50 text-primary-700 border border-primary-100'
                            }`}>
                              {b.returnDate !== null ? 'İade Edildi' : b.status === 'Delayed' ? 'Gecikti' : 'Ödünçte'}
                            </span>
                            {b.returnDate === null && b.status === 'Delayed' && (
                              <div className="text-[10px] font-bold text-rose-600">
                                Ceza: {formatCurrency(b.fine)}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            {b.returnDate === null && (
                              <button
                                onClick={() => onReturn(b.id)}
                                className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg transition-all cursor-pointer"
                                title="İade Al"
                              >
                                <CheckCircle2 size={15} />
                              </button>
                            )}
                            <button
                              onClick={() => startEdit(b)}
                              className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-all cursor-pointer"
                              title="Kaydı Düzenle"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => handleSingleDelete(b.id)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                              title="Kayıt Sil"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filteredBorrows.length === 0 && (
                <div className="py-16 flex flex-col items-center justify-center text-slate-400">
                  <Clock size={48} className="text-slate-300 mb-3" />
                  <p className="text-sm font-semibold text-slate-600">Ödünç Kaydı Bulunmuyor</p>
                  <p className="text-xs text-slate-400 mt-1">Belirttiğiniz filtreye uygun ödünç/teslim kaydı bulunamadı.</p>
                </div>
              )}
            </div>
          ) : (
            /* Grid Layout */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBorrows.map(b => {
                const isSelected = selectedIds.includes(b.id);
                return (
                  <div 
                    key={b.id} 
                    className={`p-4 bg-white rounded-2xl border transition-all flex flex-col justify-between gap-4 shadow-sm hover:shadow-md relative ${
                      isSelected ? 'border-primary-400 bg-primary-50/5' : ''
                    } ${
                      b.returnDate !== null 
                        ? 'border-slate-100 opacity-60 bg-slate-50' 
                        : b.status === 'Delayed'
                        ? 'border-rose-200 bg-rose-50/20'
                        : 'border-slate-200 hover:border-primary-300'
                    }`}
                  >
                    <div className="absolute top-4 left-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectToggle(b.id)}
                        className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                      />
                    </div>

                    <div className="pl-7 flex items-start justify-between">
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
                            <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-200 rounded text-[10px] font-bold">
                              Ceza Birikti
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-800 line-clamp-1">{b.bookTitle}</h3>
                        <p className="text-xs text-slate-500">Ödünç Alan: <span className="text-primary-600 font-bold">{b.memberName}</span></p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {b.returnDate === null && (
                          <button
                            onClick={() => onReturn(b.id)}
                            className="p-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-all cursor-pointer shadow-sm"
                            title="İade Al"
                          >
                            <CheckCircle2 size={13} />
                          </button>
                        )}
                        <button
                          onClick={() => startEdit(b)}
                          className="p-1.5 bg-amber-50 text-amber-600 hover:bg-amber-100 border border-amber-100 rounded-lg transition-all cursor-pointer"
                          title="Kaydı Düzenle"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleSingleDelete(b.id)}
                          className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100 rounded-lg transition-all cursor-pointer"
                          title="Kayıt Sil"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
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
                          <AlertTriangle size={14} className="text-rose-500" />
                          Gecikme Cezası
                        </span>
                        <span className="font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                          {formatCurrency(b.fine)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredBorrows.length === 0 && (
                <div className="col-span-full py-16 flex flex-col items-center justify-center text-slate-400">
                  <Clock size={48} className="text-slate-300 mb-3" />
                  <p className="text-sm font-semibold text-slate-600">Ödünç Kaydı Bulunmuyor</p>
                  <p className="text-xs text-slate-400 mt-1">Belirttiğiniz filtreye uygun ödünç/teslim kaydı bulunamadı.</p>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* New Borrow Form */
        <div className="bg-white border border-slate-200 p-6 rounded-2xl max-w-2xl mx-auto space-y-6 shadow-sm">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <BookOpen size={20} className="text-primary-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Ödünç Verme</h2>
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
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  { label: '7 Gün', days: 7 },
                  { label: '14 Gün', days: 14 },
                  { label: '21 Gün', days: 21 },
                  { label: '30 Gün (1 Ay)', days: 30 },
                  { label: '45 Gün', days: 45 },
                ].map(preset => (
                  <button
                    key={preset.days}
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      d.setDate(d.getDate() + preset.days);
                      setDueDate(d.toISOString().split('T')[0]);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
                      getDaysDifference(new Date().toISOString().split('T')[0], dueDate) === preset.days
                        ? 'bg-primary-600 text-white border-primary-600 shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5">Standart 14 gün atanmıştır. İade tarihini hızlı butonlarla belirleyebilir veya takvimden tamamen kendiniz özel bir tarih seçebilirsiniz.</p>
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

      {/* Edit Borrow Modal */}
      {editingBorrow && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 w-full max-w-lg shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Edit2 size={16} className="text-primary-600" />
                Ödünç İşlemini Düzenle
              </h3>
              <button
                onClick={() => setEditingBorrow(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Kitap *</label>
                <select
                  required
                  value={editBookId}
                  onChange={(e) => setEditBookId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 cursor-pointer"
                >
                  {books.map(bk => (
                    <option key={bk.id} value={bk.id}>{bk.title} (Yazar: {bk.author})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Üye *</label>
                <select
                  required
                  value={editMemberId}
                  onChange={(e) => setEditMemberId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 cursor-pointer"
                >
                  {members.map(m => (
                    <option key={m.id} value={m.id}>{m.name} {m.surname} (TC: {m.tcNo})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Veriliş Tarihi *</label>
                  <input
                    type="date"
                    required
                    value={editBorrowDate}
                    onChange={(e) => setEditBorrowDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Son İade Tarihi *</label>
                  <input
                    type="date"
                    required
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">İade Edildiği Tarih</label>
                  <input
                    type="date"
                    value={editReturnDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditReturnDate(val);
                      if (val) {
                        setEditStatus('Returned');
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Durum *</label>
                  <select
                    value={editStatus}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setEditStatus(val);
                      if (val !== 'Returned') {
                        setEditReturnDate('');
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 cursor-pointer"
                  >
                    <option value="Active">Ödünçte (Aktif)</option>
                    <option value="Delayed">Teslim Gecikti</option>
                    <option value="Returned">İade Edildi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Cezalı Borç Tutarı (TL)</label>
                <input
                  type="number"
                  min="0"
                  value={editFine}
                  onChange={(e) => setEditFine(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 font-mono"
                />
              </div>

              <div className="pt-3 flex gap-2 justify-end border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingBorrow(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Kapat
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1"
                >
                  <Check size={14} />
                  Değişiklikleri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Delete Confirm Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl border border-slate-100 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center mb-4">
              <AlertTriangle className="text-rose-600" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Kaydı Sil</h3>
            <p className="text-sm text-slate-500 mb-6">
              Bu ödünç kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
            </p>
            <div className="flex w-full gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                onClick={confirmSingleDelete}
                className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl shadow-md transition-colors cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirm Modal */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl border border-slate-100 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center mb-4">
              <AlertTriangle className="text-rose-600" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Kayıtları Sil</h3>
            <p className="text-sm text-slate-500 mb-6">
              Seçilen {selectedIds.length} ödünç kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
            </p>
            <div className="flex w-full gap-3">
              <button
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                onClick={confirmBulkDelete}
                className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl shadow-md transition-colors cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
