/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Barcode as BarcodeIcon, Search, CheckCircle2, AlertTriangle, BookOpen, MapPin, 
  Layers, Check, Sparkles, Camera, CameraOff, Volume2, RefreshCw 
} from 'lucide-react';
import { Book, Member, Borrow } from '../types';
import { formatCurrency, formatDate } from '../utils/libraryHelpers';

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

export default function Scanner({ books, members, borrows, onBorrow, onReturn, onNavigate }: ScannerProps) {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scannedBook, setScannedBook] = useState<Book | null>(null);
  const [scannedBorrow, setScannedBorrow] = useState<Borrow | null>(null);
  
  // Camera view state
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Quick transaction states
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 14);
    return today.toISOString().split('T')[0];
  });

  // Camera activation controller
  useEffect(() => {
    if (cameraActive) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(stream => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            streamRef.current = stream;
          }
        })
        .catch(err => {
          console.error("Camera access error:", err);
          setCameraError("Kamera bağlantısı kurulamadı. Lütfen kamera izinlerini kontrol edin veya fiziksel okuyucu kullanın.");
          setCameraActive(false);
        });
    } else {
      stopCamera();
    }

    return () => stopCamera();
  }, [cameraActive]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const handleBarcodeSearch = (isbnToSearch: string) => {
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
      alert('Barkod/ISBN bulunamadı. Lütfen barkodu tekrar okutun veya doğru girdiğinizden emin olun.');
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
        {/* Left Section (Lg: 7 Cols) - Scanning Viewport & Sim list */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Scanner Box */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-500 to-primary-700" />
            
            {/* Scanner Controls */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 size={15} className="text-primary-600 animate-pulse" />
                Tarayıcı Girişi ve Vizör
              </h3>
              
              <button
                onClick={() => {
                  setCameraError(null);
                  setCameraActive(!cameraActive);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  cameraActive 
                    ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                    : 'bg-primary-50 text-primary-700 border border-primary-100 hover:bg-primary-100/50'
                }`}
              >
                {cameraActive ? (
                  <>
                    <CameraOff size={14} /> Vizörü Kapat
                  </>
                ) : (
                  <>
                    <Camera size={14} /> Canlı Kamerayı Aç
                  </>
                )}
              </button>
            </div>

            {/* Simulated viewfinder or actual camera stream */}
            {cameraActive ? (
              <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-slate-700 shadow-inner flex items-center justify-center">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="absolute inset-0 w-full h-full object-cover"
                />
                
                {/* Visual HUD Scanner overlay */}
                <div className="absolute inset-0 border-2 border-primary-500/20 pointer-events-none flex items-center justify-center">
                  {/* Laser line animation */}
                  <div className="absolute left-0 right-0 h-0.5 bg-primary-600 shadow-[0_0_12px_#4f46e5] animate-[bounce_2.5s_infinite]" />
                  
                  {/* Corners */}
                  <div className="absolute top-6 left-6 w-8 h-8 border-t-4 border-l-4 border-primary-500 rounded-tl" />
                  <div className="absolute top-6 right-6 w-8 h-8 border-t-4 border-r-4 border-primary-500 rounded-tr" />
                  <div className="absolute bottom-6 left-6 w-8 h-8 border-b-4 border-l-4 border-primary-500 rounded-bl" />
                  <div className="absolute bottom-6 right-6 w-8 h-8 border-b-4 border-r-4 border-primary-500 rounded-br" />
                  
                  {/* Overlay text */}
                  <div className="absolute bottom-8 text-center bg-slate-900/80 px-4 py-1.5 rounded-full border border-slate-800 text-[10px] text-primary-300 font-mono tracking-wider animate-pulse">
                    BARKODU MERKEZ KAREYE HİZALAYIN
                  </div>
                </div>
              </div>
            ) : (
              /* Offline Scanner Visualizer */
              <div className="w-full aspect-video bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center p-6 relative overflow-hidden group">
                {cameraError ? (
                  <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl max-w-sm mb-4">
                    <AlertTriangle size={24} className="text-rose-500 mx-auto mb-2" />
                    <p className="text-xs text-rose-700">{cameraError}</p>
                  </div>
                ) : (
                  <div className="p-4 bg-white rounded-full border border-slate-200 shadow-sm mb-3 text-slate-400 group-hover:text-primary-600 group-hover:border-primary-200 transition-all duration-300">
                    <BarcodeIcon size={36} />
                  </div>
                )}
                <h4 className="text-xs font-bold text-slate-700">Fiziksel Barkod Tarayıcı Hazır</h4>
                <p className="text-[11px] text-slate-500 max-w-xs mt-1 leading-normal">
                  Lütfen fiziksel barkod okuyucunuzu bilgisayara bağlayın ve imleç bu alandayken kitabın barkodunu okutun ya da barkod numarasını manuel yazıp sorgulayın.
                </p>
              </div>
            )}

            {/* Manual Entry Form */}
            <div className="mt-4 flex gap-2">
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
                Sanal tarama listesinden bir kitaba dokunun ya da sol tarafa bir barkod numarası yazıp sorgulayın. Tarama eşleştiğinde kitap detayları ve hızlı ödünç/iade sihirbazı burada açılacaktır.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
