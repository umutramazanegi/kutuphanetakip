/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Barcode as BarcodeIcon, Search, CheckCircle2, AlertTriangle, BookOpen, MapPin, 
  Layers, Check, Volume2
} from 'lucide-react';
import { Book, Member, Borrow } from '../types';
import { formatCurrency, formatDate, getDaysDifference } from '../utils/libraryHelpers';

interface ScannerProps {
  books: Book[];
  members: Member[];
  borrows: Borrow[];
  onBorrow: (bookId: string, memberId: string, dueDate: string) => void;
  onReturn: (borrowId: string) => void;
  onNavigate: (tab: string) => void;
}

// Synthesis function for realistic beep sound
function playBeep() {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(1200, audioCtx.currentTime); // High pitch beep
    gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.15);
    setTimeout(() => {
      audioCtx.close();
    }, 200);
  } catch (e) {
    console.log('Audio feedback not triggered:', e);
  }
}

export default function Scanner({ books, members, borrows, onBorrow, onReturn }: ScannerProps) {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scannedBook, setScannedBook] = useState<Book | null>(null);
  const [scannedBorrow, setScannedBorrow] = useState<Borrow | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // Quick transaction states
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 14);
    return today.toISOString().split('T')[0];
  });

  const handleBarcodeSearch = (isbnToSearch: string) => {
    setScanError(null);
    const cleanIsbn = isbnToSearch.replace(/[^0-9-]/g, '').trim();
    if (!cleanIsbn) return;

    // Search book by ISBN
    const book = books.find(b => b.isbn.replace(/[^0-9-]/g, '') === cleanIsbn || b.isbn === cleanIsbn);
    
    if (book) {
      playBeep();
      setScannedBook(book);
      
      // Check if this book is currently borrowed (active)
      const borrow = borrows.find(b => b.bookId === book.id && b.returnDate === null);
      setScannedBorrow(borrow || null);
      setBarcodeInput(book.isbn);
    } else {
      setScannedBook(null);
      setScannedBorrow(null);
      setScanError('Barkod/ISBN bulunamadı. Lütfen barkodu tekrar okutun veya doğru girdiğinizden emin olun.');
      setTimeout(() => setScanError(null), 4000);
    }
  };

  const handleBorrow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedBook || !selectedMemberId || !dueDate) return;

    onBorrow(scannedBook.id, selectedMemberId, dueDate);
    
    // Refresh scanned stats
    setTimeout(() => {
      handleBarcodeSearch(scannedBook.isbn);
      setSelectedMemberId('');
    }, 200);
  };

  const handleReturn = () => {
    if (!scannedBorrow || !scannedBook) return;

    onReturn(scannedBorrow.id);
    
    // Refresh scanned stats
    setTimeout(() => {
      handleBarcodeSearch(scannedBook.isbn);
    }, 200);
  };

  return (
    <div id="scanner-wrapper" className="space-y-6">
      {/* Intro and Info Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <BarcodeIcon className="text-primary-600" />
          Barkod Tarama ve İşlem Terminali
        </h1>
        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
          Kütüphanedeki kitapların ISBN barkodlarını tarayarak anında envanter kaydına, raf konumuna ulaşabilir; hızlıca ödünç verme veya iade alma işlemlerini başlatabilirsiniz.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Section (Lg: 7 Cols) - Scanning Viewport */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Scanner Box */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-500 to-primary-700" />
            
            {/* Scanner Controls */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 size={15} className="text-primary-600 animate-pulse" />
                Tarayıcı Girişi
              </h3>
            </div>

            {/* Offline Scanner Visualizer */}
            <div className="w-full aspect-video bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center p-6 relative overflow-hidden group">
              <div className="p-4 bg-white rounded-full border border-slate-200 shadow-sm mb-3 text-slate-400 group-hover:text-primary-600 group-hover:border-primary-200 transition-all duration-300">
                <BarcodeIcon size={36} />
              </div>
              <h4 className="text-xs font-bold text-slate-700">Fiziksel Barkod Tarayıcı Hazır</h4>
              <p className="text-[11px] text-slate-500 max-w-xs mt-1 leading-normal">
                Lütfen fiziksel barkod okuyucunuzu bilgisayara bağlayın ve imleç bu alandayken kitabın barkodunu okutun ya da barkod numarasını manuel yazıp sorgulayın.
              </p>
            </div>

            {/* Manual Entry Form */}
            <div className="mt-4 flex flex-col gap-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <BarcodeIcon size={16} className="absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    placeholder="ISBN veya Barkod Numarası Yazın (Örn: 9789751601247)"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none text-xs text-slate-800 font-mono"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleBarcodeSearch(barcodeInput);
                    }}
                    autoFocus
                  />
                </div>
                <button
                  onClick={() => handleBarcodeSearch(barcodeInput)}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Search size={14} /> Sorgula
                </button>
              </div>
              
              {scanError && (
                <div className="mt-1 p-2 bg-rose-50 border border-rose-100 rounded-lg flex gap-2 text-xs text-rose-700 animate-fade-in">
                  <AlertTriangle size={14} className="shrink-0 text-rose-500" />
                  <span>{scanError}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Section (Lg: 5 Cols) - Scan Results & Fast transaction */}
        <div className="lg:col-span-5">
          {scannedBook ? (
            <div className="bg-white border border-primary-200 rounded-2xl p-5 space-y-4 shadow-md relative overflow-hidden animate-fade-in">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/5 rounded-full blur-2xl pointer-events-none" />
              
              {/* Scan Success Header */}
              <div className="flex items-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-wider pb-2 border-b border-slate-100">
                <CheckCircle2 size={16} />
                <span>Barkod Eşleşti / Kitap Tespit Edildi</span>
              </div>

              {/* Book Info Panel */}
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-primary-50 border border-primary-100 rounded-xl text-primary-600 text-xs shrink-0 mt-0.5">
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 leading-tight">{scannedBook.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">Yazar: {scannedBook.author}</p>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">ISBN: {scannedBook.isbn}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg">
                    <div className="text-[9px] text-slate-400 uppercase">Raf Konumu</div>
                    <div className="font-semibold text-slate-700 flex items-center gap-1 mt-0.5">
                      <MapPin size={12} className="text-primary-500" /> {scannedBook.shelf}
                    </div>
                  </div>
                  <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg">
                    <div className="text-[9px] text-slate-400 uppercase">Mevcut Stok</div>
                    <div className="font-semibold text-slate-700 flex items-center gap-1 mt-0.5">
                      <Layers size={12} className="text-primary-500" /> {scannedBook.availableStock} / {scannedBook.totalStock}
                    </div>
                  </div>
                </div>
              </div>

              {/* Borrow / Return Fast Action Panels */}
              <div className="pt-2 border-t border-slate-100 space-y-4">
                {scannedBorrow ? (
                  /* Book is currently BORROWED - Fast Return Panel */
                  <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-bold text-rose-700 flex items-center gap-1">
                          <AlertTriangle size={14} className="text-rose-500 animate-pulse" />
                          Kitap Şu Anda Ödünçtedir
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1">
                          Ödünç Alan: <span className="text-primary-600 font-bold">{scannedBorrow.memberName}</span>
                        </p>
                      </div>
                      <span className="text-xs font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                        Ceza: {formatCurrency(scannedBorrow.fine)}
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-500 space-y-0.5 border-t border-rose-100 pt-2 flex justify-between">
                      <span>Son Teslim Tarihi: {formatDate(scannedBorrow.dueDate)}</span>
                      {scannedBorrow.fine > 0 && <span className="text-rose-600 font-medium">Gecikme mevcut</span>}
                    </div>

                    <button
                      onClick={handleReturn}
                      className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                    >
                      <CheckCircle2 size={14} />
                      Kitap İadesini Al ve Stoğu Arttır
                    </button>
                  </div>
                ) : (
                  /* Book is AVAILABLE - Fast Borrow Panel */
                  <div className="p-4 bg-primary-50/50 border border-primary-100 rounded-xl space-y-3">
                    <div className="text-xs font-bold text-primary-700 flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-primary-600" />
                      Kitap Stokta / Ödünç Verilebilir
                    </div>

                    {scannedBook.availableStock > 0 ? (
                      <form onSubmit={handleBorrow} className="space-y-3 pt-1">
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-slate-500 mb-1 font-semibold">Ödünç Alacak Üye Seçimi *</label>
                          <select
                            required
                            value={selectedMemberId}
                            onChange={(e) => setSelectedMemberId(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-primary-500 cursor-pointer"
                          >
                            <option value="">-- Üye Seçin --</option>
                            {members.filter(m => m.status === 'Active').map(m => (
                              <option key={m.id} value={m.id}>
                                {m.name} {m.surname} - TC: {m.tcNo}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-slate-500 mb-1 font-semibold">Geri Getirme Tarihi *</label>
                          <input
                            type="date"
                            required
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 font-mono"
                          />
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {[
                              { label: '7G', days: 7 },
                              { label: '14G', days: 14 },
                              { label: '21G', days: 21 },
                              { label: '30G', days: 30 },
                            ].map(preset => (
                              <button
                                key={preset.days}
                                type="button"
                                onClick={() => {
                                  const d = new Date();
                                  d.setDate(d.getDate() + preset.days);
                                  setDueDate(d.toISOString().split('T')[0]);
                                }}
                                className={`px-2 py-0.5 rounded text-[9px] font-semibold border transition-all cursor-pointer ${
                                  getDaysDifference(new Date().toISOString().split('T')[0], dueDate) === preset.days
                                    ? 'bg-primary-600 text-white border-primary-600 shadow-xs'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-800'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={!selectedMemberId}
                          className={`w-full py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
                            !selectedMemberId 
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                              : 'bg-primary-600 hover:bg-primary-700 text-white shadow-sm'
                          }`}
                        >
                          <Check size={14} />
                          Hızlı Ödünç Verme İşlemi Yap
                        </button>
                      </form>
                    ) : (
                      <p className="text-[11px] text-rose-600">Üzgünüz, kitabın fiziki stoğu kalmamıştır!</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Blank Scan Result Panel */
            <div className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center h-full min-h-[350px] text-slate-400 shadow-sm">
              <BarcodeIcon size={44} className="text-slate-300 mb-3 animate-pulse" />
              <p className="text-xs font-bold text-slate-600">Bekleyen Tarama Sonucu</p>
              <p className="text-[11px] text-slate-400 mt-1.5 max-w-xs leading-normal">
                Sanal tarama listesinden bir kitaba dokunun ya da sol tarafa bir barkod numarası yazıp sorgulayın. Tarama eşleştiğinde kitap detayları ve hızlı ödünç/iade paneli burada açılacaktır.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
